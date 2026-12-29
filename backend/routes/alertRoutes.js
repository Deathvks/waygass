const express = require('express');
const router = express.Router();
const db = require('../models');
const { PriceAlert } = db;
const User = db.users;
const { verifyToken } = require('../middlewares/authMiddleware');
const { getAllStations } = require('../services/fuelDataService');
const { getFuelPriceFromStation, FUEL_LABELS } = require('../services/alertService');

const ALLOWED_FUELS = Object.keys(FUEL_LABELS);

const requireProWithTier = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ['id', 'subscription', 'isPro'] });
    const sub = String(user?.subscription || '').toLowerCase();
    const isFleet = sub === 'fleet';
    const isPro = isFleet || sub === 'pro' || sub === 'premium' || user?.isPro === true;
    if (!isPro) {
      return res.status(403).json({
        code: 'PRO_REQUIRED',
        requiredPlan: 'pro',
        error: 'Las alertas de precio son exclusivas de WayGass Pro.'
      });
    }
    req.planTier = isFleet ? 'fleet' : 'pro';
    return next();
  } catch (e) {
    return res.status(500).json({ error: 'Error verificando suscripción.' });
  }
};

router.get('/alerts', verifyToken, requireProWithTier, async (req, res) => {
  try {
    const alerts = await PriceAlert.findAll({
      where: { userId: req.user.id },
      order: [['active', 'DESC'], ['updatedAt', 'DESC']],
      limit: 100
    });

    let stationsById = new Map();
    if (alerts.length > 0) {
      try {
        const allData = await getAllStations();
        for (const st of allData?.ListaEESSPrecio || []) {
          if (st?.IDEESS) stationsById.set(String(st.IDEESS), st);
        }
      } catch (_) {}
    }

    const enriched = alerts.map((a) => {
      const json = a.toJSON();
      const station = stationsById.get(String(json.stationId));
      const currentPrice = station ? getFuelPriceFromStation(station, json.fuelType) : null;
      const isTriggered = Boolean(json.active && currentPrice !== null && currentPrice <= json.targetPrice);
      return {
        ...json,
        currentPrice,
        isTriggered,
        fuelLabel: FUEL_LABELS[json.fuelType] || json.fuelType,
        distanceDiff: currentPrice !== null ? Number((currentPrice - json.targetPrice).toFixed(3)) : null
      };
    });

    return res.json(enriched);
  } catch (e) {
    console.error('Error listando alertas:', e);
    return res.status(500).json({ error: 'Error obteniendo alertas de precio.' });
  }
});

router.post('/alerts', verifyToken, requireProWithTier, async (req, res) => {
  try {
    const { stationId, stationName, stationAddress, provinceCode, fuelType, targetPrice, notifyEmail } = req.body || {};

    const cleanStationId = String(stationId || '').replace(/\D/g, '');
    if (!cleanStationId) {
      return res.status(400).json({ error: 'Identificador de gasolinera inválido.' });
    }

    const cleanName = typeof stationName === 'string' && stationName.trim()
      ? stationName.trim().slice(0, 120)
      : `Estación ${cleanStationId}`;

    const cleanAddress = typeof stationAddress === 'string' && stationAddress.trim()
      ? stationAddress.trim().slice(0, 180)
      : null;

    const cleanFuel = ALLOWED_FUELS.includes(fuelType) ? fuelType : 'g95';
    const parsedTarget = Number(String(targetPrice ?? '').replace(',', '.'));
    if (!Number.isFinite(parsedTarget) || parsedTarget < 0.2 || parsedTarget > 5.0) {
      return res.status(400).json({ error: 'El precio objetivo debe estar entre 0,200 y 5,000 €.' });
    }
    const cleanTarget = Number(parsedTarget.toFixed(3));
    const cleanNotifyEmail = notifyEmail !== undefined ? Boolean(notifyEmail) : true;
    const cleanProv = typeof provinceCode === 'string' ? provinceCode.replace(/\D/g, '').slice(0, 2) || null : null;

    const existing = await PriceAlert.findOne({
      where: { userId: req.user.id, stationId: cleanStationId, fuelType: cleanFuel }
    });

    if (existing) {
      await existing.update({
        stationName: cleanName,
        stationAddress: cleanAddress,
        provinceCode: cleanProv || existing.provinceCode,
        targetPrice: cleanTarget,
        active: true,
        notifyEmail: cleanNotifyEmail,
        lastNotifiedPrice: null,
        lastNotifiedAt: null
      });
      return res.json(existing);
    }

    const maxAlerts = req.planTier === 'fleet' ? 100 : 25;
    const count = await PriceAlert.count({ where: { userId: req.user.id } });
    if (count >= maxAlerts) {
      return res.status(400).json({
        error: `Has alcanzado el límite de ${maxAlerts} alertas de precio.`
      });
    }

    const created = await PriceAlert.create({
      userId: req.user.id,
      stationId: cleanStationId,
      stationName: cleanName,
      stationAddress: cleanAddress,
      provinceCode: cleanProv,
      fuelType: cleanFuel,
      targetPrice: cleanTarget,
      active: true,
      notifyEmail: cleanNotifyEmail
    });

    return res.status(201).json(created);
  } catch (e) {
    console.error('Error creando alerta:', e);
    return res.status(500).json({ error: 'Error guardando la alerta de precio.' });
  }
});

router.patch('/alerts/:id', verifyToken, requireProWithTier, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido.' });

    const alert = await PriceAlert.findOne({ where: { id, userId: req.user.id } });
    if (!alert) return res.status(404).json({ error: 'Alerta no encontrada.' });

    const updates = {};
    if (typeof req.body?.active === 'boolean') updates.active = req.body.active;
    if (typeof req.body?.notifyEmail === 'boolean') updates.notifyEmail = req.body.notifyEmail;
    if (req.body?.targetPrice !== undefined) {
      const parsed = Number(String(req.body.targetPrice).replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0.2 || parsed > 5.0) {
        return res.status(400).json({ error: 'El precio objetivo debe estar entre 0,200 y 5,000 €.' });
      }
      updates.targetPrice = Number(parsed.toFixed(3));
      updates.lastNotifiedPrice = null;
      updates.lastNotifiedAt = null;
    }

    await alert.update(updates);
    return res.json(alert);
  } catch (e) {
    console.error('Error actualizando alerta:', e);
    return res.status(500).json({ error: 'Error actualizando la alerta.' });
  }
});

router.delete('/alerts/:id', verifyToken, requireProWithTier, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido.' });

    const deleted = await PriceAlert.destroy({ where: { id, userId: req.user.id } });
    if (!deleted) return res.status(404).json({ error: 'Alerta no encontrada.' });
    return res.json({ deleted: true, id });
  } catch (e) {
    console.error('Error eliminando alerta:', e);
    return res.status(500).json({ error: 'Error eliminando la alerta.' });
  }
});

module.exports = router;
