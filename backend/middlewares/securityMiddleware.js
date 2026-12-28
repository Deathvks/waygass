const db = require('../models');
const { SecurityLog, BlockedIP } = db;
const { sendTelegramAlert } = require('../services/alertService');

// Cach\u00e9 de IPs bloqueadas
const blockedIPsCache = new Set();

// Tracker de peticiones para Rate Limiting en memoria
// Estructura: { "ip": { count: number, resetAt: number } }
const rateLimitTracker = new Map();

// Configuraci\u00f3n de Rate Limit (ej. max 150 peticiones por minuto)
const RATE_LIMIT_MAX = 150;
const RATE_LIMIT_WINDOW_MS = 60000;

// Patrones típicos y avanzados de escaneo de vulnerabilidades
const BAD_PATTERNS = [
  // 1. Lenguajes y CMS ajenos a nuestro stack
  /\.php$/i,
  /\.asp$/i,
  /\.aspx$/i,
  /\.jsp$/i,
  /\.cgi$/i,
  /wp-admin/i,
  /wp-login/i,
  /wp-content/i,
  /phpmyadmin/i,
  /magento/i,

  // 2. Archivos de Entorno y Credenciales
  /\.env.*/i,            // .env, .env.backup, .env.production
  /\.git/i,              // /.git/, .gitignore
  /\.aws/i,              // AWS credentials
  /\.ssh/i,              // SSH keys
  /\.npmrc/i,            // NPM config

  // 3. Sistema Operativo y Servidor
  /\/etc\/passwd/i,
  /\/etc\/shadow/i,
  /\.htpasswd/i,
  /\.htaccess/i,
  /nginx\.conf/i,
  /httpd\.conf/i,
  /web\.config/i,

  // 4. Bases de Datos y Backups
  /\.sql$/i,
  /\.sql\.gz$/i,
  /\.db$/i,
  /\.sqlite$/i,
  /\.bak$/i,
  /\.tar\.gz$/i,
  /\.zip$/i,
  /dump\.sql/i,

  // 5. Entorno Node.js
  /package\.json/i,
  /node_modules/i,

  // 6. Path Traversal (Intentos de escapar de directorios)
  /\.\.\//i,             // ../
  /%2e%2e%2f/i,          // ../ codificado en URL

  // 7. Herramientas de depuración
  /\/actuator/i,         // Spring Boot
  /server-status/i       // Apache status
];

const loadBlockedIPs = async () => {
  try {
    const ips = await BlockedIP.findAll();
    ips.forEach(r => blockedIPsCache.add(r.ip));
    console.log(`[Security] Loaded ${blockedIPsCache.size} blocked IPs into cache.`);
  } catch (error) {
    console.error('[Security] Failed to load blocked IPs:', error.message);
  }
};

const autoBlockIp = async (ip, reason, req) => {
  if (blockedIPsCache.has(ip)) return;
  
  blockedIPsCache.add(ip);
  
  try {
    await BlockedIP.findOrCreate({
      where: { ip },
      defaults: { ip, reason, blockedBy: 0 } // 0 = Sistema autom\u00e1tico
    });

    await SecurityLog.create({ 
      ip, 
      method: req.method, 
      path: req.path, 
      statusCode: 403, 
      userAgent: req.headers['user-agent'] || '', 
      eventType: 'AUTO_BLOCKED',
      detail: reason
    });

    // Alertar por Telegram
    const alertMessage = `\uD83D\uDEA8 <b>ALERTA DE SEGURIDAD</b> \uD83D\uDEA8\n\n<b>IP:</b> <code>${ip}</code>\n<b>Ruta:</b> ${req.method} ${req.path}\n<b>Motivo:</b> ${reason}\n\n\uD83D\uDEE1\uFE0F <i>La IP ha sido bloqueada permanentemente.</i>`;
    await sendTelegramAlert(alertMessage);
    console.log(`[Security] IP ${ip} auto-bloqueada. Motivo: ${reason}`);
  } catch(e) {
    console.error('[Security] Error en autoBlockIp:', e.message);
  }
};

const getClientIp = (req) => {
  const raw = req.ip || req.socket?.remoteAddress || 'unknown';
  return raw.startsWith('::ffff:') ? raw.slice(7) : raw;
};

const securityMiddleware = async (req, res, next) => {
  const ip = getClientIp(req);
  req.clientIP = ip;

  // 1. Rechazar IPs bloqueadas inmediatamente
  if (blockedIPsCache.has(ip)) {
    SecurityLog.create({ 
      ip, 
      method: req.method, 
      path: req.path, 
      statusCode: 403, 
      userAgent: req.headers['user-agent'] || '', 
      eventType: 'BLOCKED' 
    }).catch(() => {});
    return res.status(403).json({ error: 'Acceso denegado por pol\u00edticas de seguridad.' });
  }
  
  const now = Date.now();

  // 2. Esc\u00e1ner de Rutas Maliciosas
  for (const pattern of BAD_PATTERNS) {
    if (pattern.test(req.path)) {
      await autoBlockIp(ip, `Escaneo de vulnerabilidad detectado: ${req.path}`, req);
      return res.status(403).json({ error: 'Acceso denegado por pol\u00edticas de seguridad.' });
    }
  }

  // 3. Rate Limiting Agresivo
  if (!rateLimitTracker.has(ip)) {
    rateLimitTracker.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    const tracker = rateLimitTracker.get(ip);
    if (now > tracker.resetAt) {
      // Expir\u00f3 la ventana, resetear
      tracker.count = 1;
      tracker.resetAt = now + RATE_LIMIT_WINDOW_MS;
    } else {
      tracker.count++;
      if (tracker.count > RATE_LIMIT_MAX) {
        // Bloquear
        await autoBlockIp(ip, `Ataque DDoS / Spam detectado: m\u00e1s de ${RATE_LIMIT_MAX} reqs por minuto`, req);
        return res.status(429).json({ error: 'Demasiadas peticiones. Acceso denegado.' });
      }
    }
  }
  
  next();
};

// Limpieza periódica del mapa de rate limiting para evitar memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [ip, tracker] of rateLimitTracker.entries()) {
    if (now > tracker.resetAt) {
      rateLimitTracker.delete(ip);
    }
  }
  for (const [ip, record] of loginAttemptsTracker.entries()) {
    if (now > record.resetAt) {
      loginAttemptsTracker.delete(ip);
    }
  }
  for (const trackerMap of emailLimiterMaps) {
    for (const [key, record] of trackerMap.entries()) {
      if (now > record.resetAt) {
        trackerMap.delete(key);
      }
    }
  }
}, 60000);

// --- Rate Limiting Específico para Registro y Reenvío de Verificación ---
const emailLimiterMaps = [];

const checkAndBumpWindow = (map, key, max, windowMs, now) => {
  const existing = map.get(key);
  if (!existing || now > existing.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remainingMs: 0 };
  }
  if (existing.count >= max) {
    return { allowed: false, remainingMs: existing.resetAt - now };
  }
  existing.count += 1;
  return { allowed: true, remainingMs: 0 };
};

const createEmailRateLimiter = ({ name, maxPerIp, maxPerEmail, windowMs }) => {
  const ipMap = new Map();
  const emailMap = new Map();
  emailLimiterMaps.push(ipMap, emailMap);

  return (req, res, next) => {
    const ip = getClientIp(req);
    req.clientIP = ip;
    const now = Date.now();

    const ipResult = checkAndBumpWindow(ipMap, ip, maxPerIp, windowMs, now);
    const rawEmail = req.body && typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const emailResult = rawEmail
      ? checkAndBumpWindow(emailMap, rawEmail, maxPerEmail, windowMs, now)
      : { allowed: true, remainingMs: 0 };

    if (!ipResult.allowed || !emailResult.allowed) {
      const remainingMs = Math.max(ipResult.remainingMs, emailResult.remainingMs);
      const remainingMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
      SecurityLog.create({
        ip,
        method: req.method,
        path: req.path,
        statusCode: 429,
        userAgent: req.headers['user-agent'] || '',
        eventType: 'RATE_LIMITED',
        detail: `${name} limitado por frecuencia`
      }).catch(() => {});

      return res.status(429).json({
        error: `Demasiadas solicitudes. Inténtalo de nuevo en ${remainingMinutes} minuto${remainingMinutes > 1 ? 's' : ''}.`
      });
    }

    next();
  };
};

const registerRateLimiter = createEmailRateLimiter({
  name: 'Registro',
  maxPerIp: 5,
  maxPerEmail: 3,
  windowMs: 15 * 60 * 1000
});

const resendVerificationRateLimiter = createEmailRateLimiter({
  name: 'Reenvío de verificación',
  maxPerIp: 3,
  maxPerEmail: 3,
  windowMs: 15 * 60 * 1000
});

// --- Rate Limiting Específico para Login (Anti Fuerza Bruta) ---
const loginAttemptsTracker = new Map();
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_BLOCK_TIME_MS = 5 * 60 * 1000; // 5 minutos de bloqueo

const loginRateLimiter = (req, res, next) => {
  const ip = getClientIp(req);
  req.clientIP = ip;

  const now = Date.now();
  if (loginAttemptsTracker.has(ip)) {
    const record = loginAttemptsTracker.get(ip);
    if (record.count >= LOGIN_MAX_ATTEMPTS) {
      const remainingMs = record.resetAt - now;
      if (remainingMs > 0) {
        const remainingMinutes = Math.ceil(remainingMs / 60000);
        SecurityLog.create({
          ip,
          method: req.method,
          path: req.path,
          statusCode: 429,
          userAgent: req.headers['user-agent'] || '',
          eventType: 'BRUTE_FORCE_BLOCKED',
          detail: `Login bloqueado: superó ${LOGIN_MAX_ATTEMPTS} intentos fallidos`
        }).catch(() => {});

        return res.status(429).json({
          error: `Demasiados intentos fallidos. Por seguridad, el acceso está bloqueado temporalmente. Inténtalo de nuevo en ${remainingMinutes} minuto${remainingMinutes > 1 ? 's' : ''}.`
        });
      } else {
        loginAttemptsTracker.delete(ip);
      }
    }
  }
  next();
};

const recordFailedLogin = async (ip, req) => {
  const now = Date.now();
  if (!loginAttemptsTracker.has(ip)) {
    loginAttemptsTracker.set(ip, { count: 1, resetAt: now + LOGIN_BLOCK_TIME_MS });
  } else {
    const record = loginAttemptsTracker.get(ip);
    if (now > record.resetAt) {
      record.count = 1;
      record.resetAt = now + LOGIN_BLOCK_TIME_MS;
    } else {
      record.count += 1;
      if (record.count >= LOGIN_MAX_ATTEMPTS) {
        record.resetAt = now + LOGIN_BLOCK_TIME_MS;
        try {
          const alertMessage = `⚠️ <b>INTENTO DE FUERZA BRUTA EN LOGIN</b> ⚠️\n\n<b>IP:</b> <code>${ip}</code>\n<b>Detalle:</b> 5 intentos fallidos consecutivos.\n\n🔒 <i>La IP ha sido bloqueada temporalmente durante 5 minutos para login.</i>`;
          await sendTelegramAlert(alertMessage);
        } catch (_) {}
      }
    }
  }
};

const clearLoginAttempts = (ip) => {
  loginAttemptsTracker.delete(ip);
};

const blockIP = (ip) => blockedIPsCache.add(ip);
const unblockIP = (ip) => blockedIPsCache.delete(ip);

module.exports = {
  securityMiddleware,
  loadBlockedIPs,
  blockIP,
  unblockIP,
  loginRateLimiter,
  recordFailedLogin,
  clearLoginAttempts,
  registerRateLimiter,
  resendVerificationRateLimiter
};
