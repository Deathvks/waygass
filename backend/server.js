require('dotenv').config({ path: require('path').join(__dirname, '.env') });
require('./config/jwtSecret'); // Validar JWT_SECRET obligatorio antes de arrancar
const express = require('express');
const zlib = require('zlib');
const cors = require('cors');
const helmet = require('helmet');
const cron = require('node-cron');
const db = require('./models');
const { securityMiddleware, loadBlockedIPs } = require('./middlewares/securityMiddleware');
const { fetchAndStoreDailyPrices } = require('./services/cronService');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const stationRoutes = require('./routes/stationRoutes');
const userRoutes = require('./routes/userRoutes');
const blogRoutes = require('./routes/blogRoutes');
const fleetRoutes = require('./routes/fleetRoutes');
const alertRoutes = require('./routes/alertRoutes');
const blogAutomationService = require('./services/blogAutomationService');

const app = express();
const PORT = process.env.PORT || 3002;

// Confiar únicamente en el primer proxy inverso (Nginx) en producción para evitar IP spoofing
const trustProxySetting = process.env.TRUST_PROXY !== undefined
  ? (process.env.TRUST_PROXY === 'false' ? false : (Number.isNaN(Number(process.env.TRUST_PROXY)) ? process.env.TRUST_PROXY : Number(process.env.TRUST_PROXY)))
  : (process.env.NODE_ENV === 'production' ? 1 : false);
app.set('trust proxy', trustProxySetting);

// --- Configuración Segura de CORS ---
const allowedOrigins = [
  'https://waygass.es',
  'https://www.waygass.es',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173'
];

if (process.env.FRONTEND_URL && !allowedOrigins.includes(process.env.FRONTEND_URL)) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}
if (process.env.ALLOWED_ORIGINS) {
  process.env.ALLOWED_ORIGINS.split(',').forEach(o => {
    const trimmed = o.trim();
    if (trimmed && !allowedOrigins.includes(trimmed)) allowedOrigins.push(trimmed);
  });
}

const isProduction = process.env.NODE_ENV === 'production';

const isNgrokDevOrigin = (origin) => {
  if (isProduction) return false;
  try {
    const { hostname } = new URL(origin);
    return hostname.endsWith('.ngrok-free.app') || hostname.endsWith('.ngrok.io');
  } catch (_) {
    return false;
  }
};

const corsOptions = {
  origin: (origin, callback) => {
    // Permitir peticiones sin header 'Origin' (como apps móviles nativas, PWAs, curl, cron)
    if (!origin) return callback(null, true);

    // Permitir orígenes autorizados y túneles ngrok solo fuera de producción
    if (allowedOrigins.includes(origin) || isNgrokDevOrigin(origin)) {
      return callback(null, true);
    }

    // Origen no autorizado: no se emite header CORS
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning']
};

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());

// Compresión Gzip ligera para respuestas JSON grandes (reduce /api/gas hasta un ~85%)
app.use((req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) return next();

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    try {
      const str = JSON.stringify(body);
      if (!str || Buffer.byteLength(str, 'utf8') < 1536) {
        return originalJson(body);
      }
      zlib.gzip(str, { level: 6 }, (err, compressed) => {
        if (err || res.headersSent) {
          return originalJson(body);
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', compressed.length);
        res.end(compressed);
      });
      return res;
    } catch (_) {
      return originalJson(body);
    }
  };
  next();
});

// Sincronizar Base de Datos
db.sequelize.sync().then(async () => {
  console.log("Conectado a la base de datos SQLite.");

  // Migración segura para añadir refuelAmount, fuelType y radius si no existen en BD existente
  try {
    const [cols] = await db.sequelize.query("PRAGMA table_info(users);");
    if (!cols.some(c => c.name === 'refuelAmount')) {
      await db.sequelize.query("ALTER TABLE users ADD COLUMN refuelAmount INTEGER DEFAULT 20;");
      console.log("[INIT] Columna 'refuelAmount' añadida a la tabla users.");
    }
    if (!cols.some(c => c.name === 'fuelType')) {
      await db.sequelize.query("ALTER TABLE users ADD COLUMN fuelType TEXT DEFAULT 'g95';");
      console.log("[INIT] Columna 'fuelType' añadida a la tabla users.");
    }
    if (!cols.some(c => c.name === 'radius')) {
      await db.sequelize.query("ALTER TABLE users ADD COLUMN radius INTEGER DEFAULT 10;");
      console.log("[INIT] Columna 'radius' añadida a la tabla users.");
    }
  } catch (e) {
    console.error("Error asegurando columnas de preferencias en users:", e.message);
  }

  // Migración segura para añadir nuevos combustibles en PriceHistories
  try {
    const [histCols] = await db.sequelize.query("PRAGMA table_info(PriceHistories);");
    const extraFuelCols = ['price98', 'priceDieselPremium', 'priceGlp', 'priceGnc'];
    for (const colName of extraFuelCols) {
      if (!histCols.some(c => c.name === colName)) {
        await db.sequelize.query(`ALTER TABLE PriceHistories ADD COLUMN ${colName} FLOAT;`);
        console.log(`[INIT] Columna '${colName}' añadida a la tabla PriceHistories.`);
      }
    }
  } catch (e) {
    console.error("Error asegurando columnas en PriceHistories:", e.message);
  }
  
  // Cargar IPs bloqueadas al inicio
  await loadBlockedIPs();
  
  try {
    const count = await db.PriceHistory.count();
    if (count === 0) {
      console.log("[INIT] Base de datos de histórico vacía. Ejecutando primera sincronización en segundo plano...");
      fetchAndStoreDailyPrices();
    }
  } catch(e) {
    console.error("Error al comprobar el histórico en el arranque:", e.message);
  }

  // Sincronizar archivo de artículos editoriales IA
  try {
    await blogAutomationService.syncAiArticlesFile();
  } catch(e) {
    console.error("Error al sincronizar artículos editoriales:", e.message);
  }
}).catch(err => {
  console.error("Error al conectar con la base de datos: ", err.message);
});

// Middleware Global de Seguridad
app.use(securityMiddleware);

// Rutas
app.use('/api', authRoutes);
app.use('/api', stationRoutes); // includes /api/gas/FiltroProvincia and /api/history/:id
app.use('/api', userRoutes);    // includes /api/ranking, /api/validations, /api/favorites, /api/settings
app.use('/api', fleetRoutes);   // includes /api/fleet/expenses and CSV export
app.use('/api', alertRoutes);   // includes /api/alerts price alert CRUD
app.use('/api', blogRoutes);     // includes /api/blog, /api/blog/:slug, /api/admin/blog/*
app.use('/api/admin', adminRoutes);

// Ejecutar todos los días a las 03:00 AM (Precios de combustible)
cron.schedule('0 3 * * *', () => {
  fetchAndStoreDailyPrices();
});

// Generación editorial automática diaria (Gemini 3.6 Flash) a las 06:00 AM
cron.schedule('0 6 * * *', () => {
  console.log("[CRON] Ejecutando generación automática diaria de noticia editorial con IA (Gemini 3.6 Flash)...");
  blogAutomationService.generateDailyArticle();
});

app.listen(PORT, () => {
  console.log(`Servidor Backend corriendo en el puerto ${PORT}.`);
});

