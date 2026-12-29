const express = require('express');
const router = express.Router();
const db = require('../models');
const jwt = require('jsonwebtoken');
const { Favorite, Validation } = db;
const User = db.users;
const { verifyToken } = require('../middlewares/authMiddleware');
const JWT_SECRET = require('../config/jwtSecret');
const { getAllStations } = require('../services/fuelDataService');


router.get('/ranking', async (req, res) => {
  try {
    const [results] = await db.sequelize.query(`
      SELECT u.id, u.name, u.lastName, COUNT(v.id) as score
      FROM users u
      JOIN Validations v ON u.id = v.userId
      GROUP BY u.id
      ORDER BY score DESC
      LIMIT 10
    `);
    res.json(results);
  } catch (e) {
    console.error("Error obteniendo ranking:", e);
    res.status(500).json({ error: "Error obteniendo ranking" });
  }
});

// Obtener recuento de validaciones para todas las gasolineras (bulk)
router.get('/validations/all', async (req, res) => {
  try {
    const validations = await Validation.findAll();
    const result = {};
    validations.forEach(v => {
      if (!result[v.stationId]) {
        result[v.stationId] = { PRICE_CORRECT: 0, WRONG_PRICE: 0, CLOSED: 0 };
      }
      if (result[v.stationId][v.type] !== undefined) {
        result[v.stationId][v.type]++;
      }
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Error obteniendo validaciones globales." });
  }
});

// Obtener recuento de validaciones para una gasolinera
router.get('/stations/:id/validations', async (req, res) => {
  try {
    const { id } = req.params;
    const validations = await Validation.findAll({ where: { stationId: id.toString() } });
    
    const counts = { PRICE_CORRECT: 0, WRONG_PRICE: 0, CLOSED: 0 };
    validations.forEach(v => {
      if (counts[v.type] !== undefined) counts[v.type]++;
    });
    
    res.json(counts);
  } catch (error) {
    res.status(500).json({ error: "Error obteniendo validaciones." });
  }
});

  // Obtener mis validaciones (Anónima o Logueada)
  router.get('/validations/me', async (req, res) => {
    try {
      const ipAddress = req.clientIP;
      
      let userId = null;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.split(' ')[1];
          const decoded = jwt.verify(token, JWT_SECRET);
          userId = decoded.id;
        } catch (e) {} 
      }

      const whereClause = userId ? { userId } : { ipAddress };
      const myValidations = await Validation.findAll({ where: whereClause });
      
      res.json(myValidations);
    } catch (error) {
      res.status(500).json({ error: "Error obteniendo mis validaciones." });
    }
  });

// Enviar una validación (Anónima o Logueada)
router.post('/stations/:id/validate', async (req, res) => {
  try {
    const { id } = req.params;
    const { type } = req.body; // 'PRICE_CORRECT', 'WRONG_PRICE', 'CLOSED'
    const ipAddress = req.clientIP;
    
    // Check if token exists to get userId, but don't require it
    let userId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.id;
      } catch (e) {} // Ignorar token inválido aquí, permitimos voto anónimo
    }

    // Regla anti-spam: 1 voto por IP o usuario por gasolinera por día. Para el prototipo, lo simplificamos a 1 voto total.
    const whereClause = userId ? { userId, stationId: id.toString() } : { ipAddress, stationId: id.toString() };
    const existing = await Validation.findOne({ where: whereClause });
    
    if (existing) {
      if (type === 'CANCEL') {
        await existing.destroy();
      } else {
        // Si ya votó, actualizamos su voto
        existing.type = type;
        await existing.save();
      }
    } else if (type !== 'CANCEL') {
      await Validation.create({
        stationId: id.toString(),
        userId,
        ipAddress,
        type
      });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Error guardando validación." });
  }
});

// Obtener favoritos del usuario
router.get('/favorites', verifyToken, async (req, res) => {
  try {
    const uid = parseInt(req.user.id, 10);
    const favorites = await Favorite.findAll({ where: { userId: uid } });
    const favoriteIds = favorites.map(f => String(f.stationId));
    res.json(favoriteIds);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo favoritos.' });
  }
});

// Obtener datos completos de las gasolineras favoritas (cualquier provincia)
router.get('/favorites/stations', verifyToken, async (req, res) => {
  try {
    const uid = parseInt(req.user.id, 10);
    const favorites = await Favorite.findAll({ where: { userId: uid } });
    const favSet = new Set(favorites.map(f => String(f.stationId).trim()));
    if (favSet.size === 0) return res.json([]);

    const payload = await getAllStations();
    const list = Array.isArray(payload) ? payload : (payload?.ListaEESSPrecio || payload?.data?.ListaEESSPrecio || []);
    const matched = list.filter(s => s && s['IDEESS'] !== undefined && favSet.has(String(s['IDEESS']).trim()));
    res.json(matched);
  } catch (error) {
    console.error('Error obteniendo estaciones favoritas:', error);
    res.status(500).json({ error: 'Error obteniendo estaciones favoritas.' });
  }
});

const getUserPlanTier = (user) => {
  const sub = String(user?.subscription || '').toLowerCase();
  if (sub === 'fleet') return 'fleet';
  if (sub === 'pro' || sub === 'premium' || user?.isPro === true) return 'pro';
  return 'free';
};

const FREE_MAX_FAVORITES = 3;
const PLAN_MAX_VEHICLES = { free: 1, pro: 3, fleet: 10 };

// Añadir/Quitar favorito
router.post('/favorites/toggle', verifyToken, async (req, res) => {
  try {
    const { stationId } = req.body;
    if (!stationId) return res.status(400).json({ error: "stationId requerido" });

    const uid = parseInt(req.user.id, 10);
      const sid = stationId.toString().trim();
      const sidInt = parseInt(sid, 10);

      // Attempt to delete both string and int versions to bypass SQLite dynamic typing bugs
      let deleted = await Favorite.destroy({ where: { userId: uid, stationId: sid } });
      if (!isNaN(sidInt)) {
        deleted += await Favorite.destroy({ where: { userId: uid, stationId: sidInt } });
      }

      if (deleted > 0) {
        res.json({ action: 'removed', stationId: sid });
      } else {
        const currentUser = await User.findByPk(uid, { attributes: ['id', 'subscription', 'isPro'] });
        const planTier = getUserPlanTier(currentUser);
        if (planTier === 'free') {
          const favCount = await Favorite.count({ where: { userId: uid } });
          if (favCount >= FREE_MAX_FAVORITES) {
            return res.status(403).json({
              code: 'PRO_REQUIRED',
              limit: FREE_MAX_FAVORITES,
              error: `Con el plan Gratis puedes guardar hasta ${FREE_MAX_FAVORITES} favoritas. Pásate a Pro para favoritas ilimitadas.`
            });
          }
        }
        try {
          await Favorite.create({ userId: uid, stationId: sid });
          res.json({ action: 'added', stationId: sid });
        } catch (err) {
          if (err.name === 'SequelizeUniqueConstraintError') {
            return res.json({ action: 'added', stationId: sid });
          }
          throw err;
        }
      }
  } catch (error) {
    console.error("Error BD Favoritos:", error);
    res.status(500).json({ error: "Error actualizando favoritos." });
  }
});

// Obtener configuración del usuario logueado
router.get('/settings', verifyToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    if (user && user.email !== req.user.email) return res.status(401).json({ error: 'Token inválido por cambio de DB' });
    if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
    res.json(user);
  } catch (error) {
    console.error("Error obteniendo configuración:", error);
    res.status(500).json({ error: "Error obteniendo configuración." });
  }
});

const ALLOWED_THEMES = new Set(['light', 'dark', 'system']);
const ALLOWED_GPS_APPS = new Set(['gmaps', 'waze', 'apple']);
const ALLOWED_FUEL_TYPES = new Set(['g95', 'g98', 'diesel', 'dieselPremium', 'glp', 'gnc']);
const MAX_GARAGE_ITEMS = 10;
const MAX_GARAGE_BYTES = 4096;

const parseStrictIntInRange = (value, min, max) => {
  if (typeof value === 'boolean' || value === null || value === '') return null;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) return null;
  if (num < min || num > max) return null;
  return num;
};

const validateGarage = (rawGarage) => {
  if (rawGarage === null) return { value: null };

  let parsed = rawGarage;
  if (typeof rawGarage === 'string') {
    if (Buffer.byteLength(rawGarage, 'utf8') > MAX_GARAGE_BYTES) {
      return { error: 'garage excede el tamaño máximo permitido.' };
    }
    try {
      parsed = JSON.parse(rawGarage);
    } catch (_) {
      return { error: 'garage debe ser un array JSON válido.' };
    }
  }

  if (!Array.isArray(parsed)) {
    return { error: 'garage debe ser un array de vehículos.' };
  }
  if (parsed.length > MAX_GARAGE_ITEMS) {
    return { error: `garage no puede contener más de ${MAX_GARAGE_ITEMS} vehículos.` };
  }

  const sanitized = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { error: 'Cada vehículo en garage debe ser un objeto válido.' };
    }
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const tankSize = parseStrictIntInRange(item.tankSize, 10, 200);

    if (!id || id.length > 64) {
      return { error: 'id de vehículo en garage inválido.' };
    }
    if (!name || name.length > 100) {
      return { error: 'name de vehículo en garage inválido.' };
    }
    if (tankSize === null) {
      return { error: 'tankSize de vehículo en garage debe ser un entero entre 10 y 200.' };
    }

    const cleanItem = { id, name, tankSize };
    if (item.originalTankSize !== undefined && item.originalTankSize !== null) {
      const originalTankSize = parseStrictIntInRange(item.originalTankSize, 10, 200);
      if (originalTankSize === null) {
        return { error: 'originalTankSize de vehículo en garage inválido.' };
      }
      cleanItem.originalTankSize = originalTankSize;
    }
    if (item.consumption !== undefined && item.consumption !== null && item.consumption !== '') {
      const cons = Number(item.consumption);
      if (!Number.isFinite(cons) || cons < 2 || cons > 30) {
        return { error: 'consumption de vehículo debe estar entre 2 y 30 L/100 km.' };
      }
      cleanItem.consumption = Number(cons.toFixed(1));
    }
    sanitized.push(cleanItem);
  }

  const serialized = JSON.stringify(sanitized);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_GARAGE_BYTES) {
    return { error: 'garage excede el tamaño máximo permitido.' };
  }
  return { value: serialized };
};

// Actualizar configuración del usuario logueado
router.put('/settings', verifyToken, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Cuerpo de la petición inválido.' });
    }

    const currentUser = await User.findByPk(req.user.id, {
      attributes: ['id', 'subscription', 'isPro', 'garage']
    });
    if (!currentUser) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    const planTier = getUserPlanTier(currentUser);
    const maxVehiclesForPlan = PLAN_MAX_VEHICLES[planTier] || 1;

    // VULNERABILIDAD CORREGIDA: Solo permitimos actualizar campos específicos (Whitelisting)
    // y validamos estrictamente tipo, rango y tamaño de cada campo.
    const { name, lastName, garage, activeGarageId, vehicleName, theme, tankSize, refuelAmount, gpsApp, cardWaylet, cardCepsa, fuelType, radius } = req.body;

    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
        return res.status(400).json({ error: 'name debe ser un texto entre 1 y 80 caracteres.' });
      }
      updateData.name = name.trim();
    }

    if (lastName !== undefined) {
      if (lastName === null) {
        updateData.lastName = null;
      } else if (typeof lastName !== 'string' || lastName.trim().length > 80) {
        return res.status(400).json({ error: 'lastName debe ser un texto de máximo 80 caracteres.' });
      } else {
        updateData.lastName = lastName.trim();
      }
    }

    if (garage !== undefined) {
      const garageResult = validateGarage(garage);
      if (garageResult.error) {
        return res.status(400).json({ error: garageResult.error });
      }
      if (garageResult.value) {
        const nextList = JSON.parse(garageResult.value);
        let prevCount = 0;
        try {
          const prevParsed = currentUser.garage ? JSON.parse(currentUser.garage) : [];
          if (Array.isArray(prevParsed)) prevCount = prevParsed.length;
        } catch (_) {}
        if (nextList.length > maxVehiclesForPlan && nextList.length > prevCount) {
          return res.status(403).json({
            code: 'PRO_REQUIRED',
            requiredPlan: planTier === 'free' ? 'pro' : 'fleet',
            error: planTier === 'free'
              ? 'El plan Gratis permite 1 vehículo. Pásate a Pro para guardar hasta 3.'
              : 'El plan Pro permite hasta 3 vehículos. Pásate a Flota para guardar hasta 10.'
          });
        }
      }
      updateData.garage = garageResult.value;
    }

    if (activeGarageId !== undefined) {
      if (activeGarageId === null) {
        updateData.activeGarageId = null;
      } else if (typeof activeGarageId !== 'string' || activeGarageId.trim().length > 64) {
        return res.status(400).json({ error: 'activeGarageId debe ser un texto de máximo 64 caracteres.' });
      } else {
        updateData.activeGarageId = activeGarageId.trim();
      }
    }

    if (vehicleName !== undefined) {
      if (vehicleName === null) {
        updateData.vehicleName = null;
      } else if (typeof vehicleName !== 'string' || vehicleName.trim().length > 100) {
        return res.status(400).json({ error: 'vehicleName debe ser un texto de máximo 100 caracteres.' });
      } else {
        updateData.vehicleName = vehicleName.trim();
      }
    }

    if (theme !== undefined) {
      if (typeof theme !== 'string' || !ALLOWED_THEMES.has(theme)) {
        return res.status(400).json({ error: 'theme inválido.' });
      }
      updateData.theme = theme;
    }

    if (tankSize !== undefined) {
      const parsedTank = parseStrictIntInRange(tankSize, 10, 200);
      if (parsedTank === null) {
        return res.status(400).json({ error: 'tankSize debe ser un número entero entre 10 y 200.' });
      }
      updateData.tankSize = parsedTank;
    }

    if (refuelAmount !== undefined) {
      const parsedRefuel = parseStrictIntInRange(refuelAmount, 1, 500);
      if (parsedRefuel === null) {
        return res.status(400).json({ error: 'refuelAmount debe ser un número entero entre 1 y 500.' });
      }
      updateData.refuelAmount = parsedRefuel;
    }

    if (gpsApp !== undefined) {
      if (typeof gpsApp !== 'string' || !ALLOWED_GPS_APPS.has(gpsApp)) {
        return res.status(400).json({ error: 'gpsApp inválido.' });
      }
      updateData.gpsApp = gpsApp;
    }

    if (cardWaylet !== undefined) {
      if (typeof cardWaylet !== 'boolean') {
        return res.status(400).json({ error: 'cardWaylet debe ser booleano.' });
      }
      updateData.cardWaylet = planTier === 'free' ? false : cardWaylet;
    }

    if (cardCepsa !== undefined) {
      if (typeof cardCepsa !== 'boolean') {
        return res.status(400).json({ error: 'cardCepsa debe ser booleano.' });
      }
      updateData.cardCepsa = planTier === 'free' ? false : cardCepsa;
    }

    if (fuelType !== undefined) {
      if (typeof fuelType !== 'string' || !ALLOWED_FUEL_TYPES.has(fuelType)) {
        return res.status(400).json({ error: 'fuelType inválido.' });
      }
      updateData.fuelType = fuelType;
    }

    if (radius !== undefined) {
      const parsedRadius = parseStrictIntInRange(radius, 0, 200);
      if (parsedRadius === null) {
        return res.status(400).json({ error: 'radius debe ser un entero entre 0 y 200.' });
      }
      updateData.radius = parsedRadius;
    }

    if (Object.keys(updateData).length > 0) {
      await User.update(updateData, {
        where: { id: req.user.id }
      });
    }

    const updatedUser = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });
    res.json(updatedUser);
  } catch (error) {
    console.error("Error actualizando configuración:", error);
    res.status(500).json({ error: "Error actualizando configuración." });
  }
});

module.exports = router;
