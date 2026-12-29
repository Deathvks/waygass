const express = require('express');
const router = express.Router();
const db = require('../models');
const { PriceHistory } = db;
const { getAllStations, getStationsByProvince, getStationDetails } = require('../services/fuelDataService');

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

router.get('/stations/:id/details', async (req, res) => {
  try {
    const details = await getStationDetails(req.params.id);
    if (details?.available) {
      res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    }
    return res.json(details);
  } catch (error) {
    return res.json({ available: false, services: null });
  }
});

router.get('/history/:stationId', async (req, res) => {
  try {
    const history = await PriceHistory.findAll({
      where: { stationId: req.params.stationId },
      order: [['date', 'DESC']],
      limit: 30
    });
    res.set('Cache-Control', 'public, max-age=300');
    res.json(history);
  } catch (error) {
    console.error('Error obteniendo historial de precios:', error);
    res.status(500).json({ error: 'Error obteniendo el historial de precios.' });
  }
});

module.exports = router;
