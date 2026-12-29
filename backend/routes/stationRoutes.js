const express = require('express');
const router = express.Router();
const db = require('../models');
const { PriceHistory } = db;
const User = db.users;
const { verifyToken } = require('../middlewares/authMiddleware');
const { getAllStations, getStationsByProvince, getStationDetails, getProvinceServicesSnapshot } = require('../services/fuelDataService');

const requirePro = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ['id', 'subscription', 'isPro'] });
    const sub = String(user?.subscription || '').toLowerCase();
    const isPro = sub === 'pro' || sub === 'premium' || sub === 'fleet' || user?.isPro === true;
    if (!isPro) {
      return res.status(403).json({
        code: 'PRO_REQUIRED',
        error: 'Función exclusiva de WayGass Pro.'
      });
    }
    return next();
  } catch (e) {
    return res.status(500).json({ error: 'Error verificando suscripción.' });
  }
};

global.cronProgress = { status: 'idle', percent: 100, message: 'Descarga finalizada' };

// Endpoint con filtro por provincia (MITECO -> respaldo preciosgasolina.es -> caché en disco)
router.get('/gas/FiltroProvincia/:provincia', async (req, res) => {
  const { provincia } = req.params;
  try {
    const data = await getStationsByProvince(provincia);
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    return res.json(data);
  } catch (error) {
    console.error(`Error obteniendo datos para provincia ${provincia}:`, error.message);
    return res.status(503).json({
      error: "Servicio de precios de carburantes temporalmente no disponible",
      ListaEESSPrecio: []
    });
  }
});

// Endpoint para toda España (MITECO -> respaldo preciosgasolina.es -> caché en disco)
router.get(['/gas', '/gas/'], async (req, res) => {
  try {
    const data = await getAllStations();
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    return res.json(data);
  } catch (error) {
    console.error("Error obteniendo datos de Toda España:", error.message);
    return res.status(503).json({
      error: "Servicio de precios de carburantes temporalmente no disponible",
      ListaEESSPrecio: []
    });
  }
});

router.get('/services/province/:provincia', verifyToken, requirePro, async (req, res) => {
  try {
    const snapshot = await getProvinceServicesSnapshot(req.params.provincia);
    res.set('Cache-Control', 'private, no-cache');
    return res.json(snapshot);
  } catch (error) {
    console.error(`Error obteniendo servicios para provincia ${req.params.provincia}:`, error.message);
    return res.status(503).json({
      province: req.params.provincia,
      total: 0,
      cached: 0,
      warming: false,
      unavailable: true,
      servicesById: {}
    });
  }
});

router.get('/stations/:id/details', verifyToken, requirePro, async (req, res) => {
  try {
    const details = await getStationDetails(req.params.id);
    if (details?.available) {
      res.set('Cache-Control', 'private, max-age=300, stale-while-revalidate=600');
    }
    return res.json(details);
  } catch (error) {
    return res.json({ available: false, services: null });
  }
});

router.get('/history/:stationId', verifyToken, requirePro, async (req, res) => {
  try {
    const history = await PriceHistory.findAll({
      where: { stationId: req.params.stationId },
      order: [['date', 'DESC']],
      limit: 30
    });
    res.set('Cache-Control', 'private, max-age=300');
    res.json(history);
  } catch (error) {
    console.error('Error obteniendo historial de precios:', error);
    res.status(500).json({ error: 'Error obteniendo el historial de precios.' });
  }
});

module.exports = router;
