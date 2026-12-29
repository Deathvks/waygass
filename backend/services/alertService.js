const axios = require('axios');
const nodemailer = require('nodemailer');
const db = require('../models');
const { getAllStations } = require('./fuelDataService');

const sendTelegramAlert = async (message) => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    console.log('[AlertService] Notificación omitida porque TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID no están configurados. Mensaje:', message);
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    await axios.post(url, {
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML'
    });
    return true;
  } catch (error) {
    console.error('[AlertService] Error enviando alerta de Telegram:', error.message);
    return false;
  }
};

const { PriceAlert } = db;
const User = db.users;

const FUEL_LABELS = {
  g95: 'Gasolina 95',
  g98: 'Gasolina 98',
  diesel: 'Diésel A',
  dieselPremium: 'Diésel +',
  glp: 'GLP',
  gnc: 'GNC'
};

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const parsePrice = (val) => {
  if (!val) return null;
  const parsed = parseFloat(String(val).replace(',', '.').trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

function getFuelPriceFromStation(station, fuelType) {
  if (!station) return null;
  for (const [key, val] of Object.entries(station)) {
    if (!key.toLowerCase().startsWith('precio') || !val) continue;
    const k = key.toLowerCase();
    const p = parsePrice(val);
    if (!p) continue;
    if (fuelType === 'g95' && k.includes('95')) return p;
    if (fuelType === 'g98' && k.includes('98')) return p;
    if (fuelType === 'diesel' && k.includes('gasoleo a') && !k.includes('premium') && !k.includes('+')) return p;
    if (fuelType === 'dieselPremium' && (k.includes('gasoleo premium') || k.includes('+'))) return p;
    if (fuelType === 'glp' && (k.includes('glp') || k.includes('licuados'))) return p;
    if (fuelType === 'gnc' && (k.includes('gnc') || k.includes('comprimido'))) return p;
  }
  return null;
}

function getMailTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.dondominio.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

async function evaluatePriceAlerts(allStationsData = null) {
  try {
    const activeAlerts = await PriceAlert.findAll({ where: { active: true } });
    if (!activeAlerts.length) return { checked: 0, triggered: 0, emailed: 0 };

    const data = allStationsData || await getAllStations();
    const stationsList = data?.ListaEESSPrecio || [];
    if (!stationsList.length) return { checked: activeAlerts.length, triggered: 0, emailed: 0 };

    const byId = new Map();
    for (const st of stationsList) {
      if (st?.IDEESS) byId.set(String(st.IDEESS), st);
    }

    const transporter = getMailTransporter();
    const appUrl = process.env.NODE_ENV === 'production' ? 'https://waygass.es' : 'http://localhost:5173';
    const now = Date.now();
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

    let triggered = 0;
    let emailed = 0;
    const userCache = new Map();

    for (const alert of activeAlerts) {
      const station = byId.get(String(alert.stationId));
      if (!station) continue;
      const currentPrice = getFuelPriceFromStation(station, alert.fuelType);
      if (currentPrice === null || currentPrice > alert.targetPrice) continue;

      triggered++;
      const lastTime = alert.lastNotifiedAt ? new Date(alert.lastNotifiedAt).getTime() : 0;
      const droppedMore = alert.lastNotifiedPrice == null || currentPrice < alert.lastNotifiedPrice - 0.001;
      const shouldNotify = !lastTime || (now - lastTime) >= TWELVE_HOURS_MS || droppedMore;

      if (!shouldNotify) continue;

      let sent = false;
      if (alert.notifyEmail && transporter) {
        let user = userCache.get(alert.userId);
        if (user === undefined) {
          user = await User.findByPk(alert.userId, { attributes: ['id', 'email', 'name', 'subscription', 'isPro'] });
          userCache.set(alert.userId, user || null);
        }
        const sub = String(user?.subscription || '').toLowerCase();
        const isPro = sub === 'pro' || sub === 'premium' || sub === 'fleet' || user?.isPro === true;
        if (user?.email && isPro) {
          const fuelLabel = FUEL_LABELS[alert.fuelType] || alert.fuelType;
          const unit = alert.fuelType === 'gnc' ? '€/kg' : '€/L';
          try {
            await transporter.sendMail({
              from: process.env.SMTP_USER || 'info@waygass.es',
              to: user.email,
              subject: `Alerta de precio: ${alert.stationName} a ${currentPrice.toFixed(3)} ${unit}`,
              html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 18px; background: #ffffff; color: #111827;">
                  <div style="font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #6b62f2; margin-bottom: 8px;">WayGass Pro · Alerta de precio</div>
                  <h2 style="margin: 0 0 8px 0; font-size: 20px;">${escapeHtml(alert.stationName)} bajó a ${currentPrice.toFixed(3)} ${unit}</h2>
                  <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px;">
                    Hola ${escapeHtml(user.name || '')}, <strong>${escapeHtml(fuelLabel)}</strong> ha alcanzado tu objetivo de <strong>${Number(alert.targetPrice).toFixed(3)} ${unit}</strong>${alert.stationAddress ? ` (${escapeHtml(alert.stationAddress)})` : ''}.
                  </p>
                  <a href="${escapeHtml(appUrl)}" style="display: inline-block; padding: 11px 22px; background: #14151a; color: #ffffff; text-decoration: none; border-radius: 9999px; font-weight: 600; font-size: 14px;">Abrir WayGass</a>
                </div>
              `
            });
            sent = true;
            emailed++;
          } catch (mailErr) {
            console.warn(`[Alerts] No se pudo enviar email de alerta #${alert.id}:`, mailErr.message);
          }
        }
      }

      if (sent || !transporter) {
        await alert.update({
          lastNotifiedPrice: currentPrice,
          lastNotifiedAt: new Date(now)
        });
      }
    }

    return { checked: activeAlerts.length, triggered, emailed };
  } catch (err) {
    console.error('[Alerts] Error evaluando alertas de precio:', err.message);
    return { checked: 0, triggered: 0, emailed: 0 };
  }
}

module.exports = {
  sendTelegramAlert,
  FUEL_LABELS,
  getFuelPriceFromStation,
  evaluatePriceAlerts
};
