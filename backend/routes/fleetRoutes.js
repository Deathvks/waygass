const express = require('express');
const router = express.Router();
const db = require('../models');
const { FuelExpense } = db;
const User = db.users;
const { verifyToken } = require('../middlewares/authMiddleware');

const requireFleet = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ['id', 'subscription'] });
    const sub = String(user?.subscription || '').toLowerCase();
    if (sub !== 'fleet') {
      return res.status(403).json({
        code: 'FLEET_REQUIRED',
        requiredPlan: 'fleet',
        error: 'Función exclusiva del plan Flota.'
      });
    }
    return next();
  } catch (e) {
    return res.status(500).json({ error: 'Error verificando suscripción Flota.' });
  }
};

const csvCell = (val) => {
  let s = val === null || val === undefined ? '' : String(val);
  // Previene inyección de fórmulas en Excel/Sheets
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

const toPositiveFloat = (val, min, max) => {
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
};

router.get('/fleet/expenses', verifyToken, requireFleet, async (req, res) => {
  try {
    const expenses = await FuelExpense.findAll({
      where: { userId: req.user.id },
      order: [['date', 'DESC'], ['id', 'DESC']],
      limit: 500
    });
    res.json(expenses);
  } catch (e) {
    console.error('Error listando gastos de flota:', e);
    res.status(500).json({ error: 'Error obteniendo gastos.' });
  }
});

router.post('/fleet/expenses', verifyToken, requireFleet, async (req, res) => {
  try {
    const { date, vehicleName, stationName, fuelType, liters, pricePerLiter, totalCost, odometer, note } = req.body || {};

    const cleanDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
      ? date.trim()
      : new Date().toISOString().slice(0, 10);

    const cleanVehicle = typeof vehicleName === 'string' && vehicleName.trim()
      ? vehicleName.trim().slice(0, 80)
      : 'Vehículo principal';

    const cleanStation = typeof stationName === 'string' ? stationName.trim().slice(0, 120) : '';
    if (!cleanStation) {
      return res.status(400).json({ error: 'Indica el nombre de la gasolinera.' });
    }

    const cleanFuel = typeof fuelType === 'string' && fuelType.trim()
      ? fuelType.trim().slice(0, 30)
      : 'Gasolina 95';

    const cleanPrice = toPositiveFloat(pricePerLiter, 0.1, 10);
    if (cleanPrice === null) {
      return res.status(400).json({ error: 'Precio por litro inválido (0,10–10,00).' });
    }

    let cleanLiters = liters !== undefined && liters !== '' ? toPositiveFloat(liters, 0.5, 500) : null;
    let cleanTotal = totalCost !== undefined && totalCost !== '' ? toPositiveFloat(totalCost, 0.5, 5000) : null;

    if (cleanLiters === null && cleanTotal === null) {
      return res.status(400).json({ error: 'Indica los litros o el importe total.' });
    }
    if (cleanLiters === null) cleanLiters = cleanTotal / cleanPrice;
    if (cleanTotal === null) cleanTotal = cleanLiters * cleanPrice;

    let cleanOdometer = null;
    if (odometer !== undefined && odometer !== null && odometer !== '') {
      const odo = Number(odometer);
      if (!Number.isFinite(odo) || odo < 0 || odo > 2000000) {
        return res.status(400).json({ error: 'Kilometraje inválido.' });
      }
      cleanOdometer = Math.round(odo);
    }

    const cleanNote = typeof note === 'string' && note.trim() ? note.trim().slice(0, 200) : null;

    const created = await FuelExpense.create({
      userId: req.user.id,
      date: cleanDate,
      vehicleName: cleanVehicle,
      stationName: cleanStation,
      fuelType: cleanFuel,
      liters: Number(cleanLiters.toFixed(2)),
      pricePerLiter: Number(cleanPrice.toFixed(3)),
      totalCost: Number(cleanTotal.toFixed(2)),
      odometer: cleanOdometer,
      note: cleanNote
    });

    res.status(201).json(created);
  } catch (e) {
    console.error('Error creando gasto de flota:', e);
    res.status(500).json({ error: 'Error guardando el repostaje.' });
  }
});

router.delete('/fleet/expenses/:id', verifyToken, requireFleet, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido.' });

    const deleted = await FuelExpense.destroy({ where: { id, userId: req.user.id } });
    if (!deleted) return res.status(404).json({ error: 'Registro no encontrado.' });
    res.json({ success: true, id });
  } catch (e) {
    console.error('Error borrando gasto de flota:', e);
    res.status(500).json({ error: 'Error eliminando el registro.' });
  }
});

router.get('/fleet/expenses/export.csv', verifyToken, requireFleet, async (req, res) => {
  try {
    const rows = await FuelExpense.findAll({
      where: { userId: req.user.id },
      order: [['date', 'DESC'], ['id', 'DESC']],
      limit: 2000
    });

    const header = ['Fecha', 'Vehículo', 'Gasolinera', 'Carburante', 'Litros', 'Precio (€/L)', 'Total (€)', 'Kilómetros', 'Nota'];
    const lines = [header.map(csvCell).join(';')];
    for (const r of rows) {
      lines.push([
        r.date,
        r.vehicleName,
        r.stationName,
        r.fuelType,
        String(r.liters).replace('.', ','),
        String(r.pricePerLiter).replace('.', ','),
        String(r.totalCost).replace('.', ','),
        r.odometer ?? '',
        r.note ?? ''
      ].map(csvCell).join(';'));
    }

    const csv = '\uFEFF' + lines.join('\r\n');
    const filename = `waygass-gastos-flota-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (e) {
    console.error('Error exportando CSV de flota:', e);
    res.status(500).json({ error: 'Error exportando CSV.' });
  }
});

module.exports = router;
