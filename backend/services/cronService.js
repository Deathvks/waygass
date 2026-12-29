const db = require('../models');
const { getAllStations } = require('./fuelDataService');
const { evaluatePriceAlerts } = require('./alertService');

let lastCronError = null;

const parsePrice = (priceStr) => {
  if (!priceStr) return null;
  const parsed = parseFloat(String(priceStr).replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const fetchAndStoreDailyPrices = async () => {
  let success = false;
  let message = "";
  try {
    global.cronProgress = { status: 'running', percent: 10, message: 'Descargando datos de carburantes...' };
    console.log("[CRON] Iniciando descarga diaria de precios para el histórico...");

    const allData = await getAllStations({ forceRefresh: true });

    if (allData && Array.isArray(allData.ListaEESSPrecio) && allData.ListaEESSPrecio.length > 0) {
      const stations = allData.ListaEESSPrecio;
      const today = new Date().toISOString().split('T')[0];
      const records = [];
      for (const s of stations) {
        const id = s['IDEESS'];
        const p95 = parsePrice(s['Precio Gasolina 95 E5']) ?? parsePrice(s['Precio Gasolina 95 E10']);
        const p98 = parsePrice(s['Precio Gasolina 98 E5']) ?? parsePrice(s['Precio Gasolina 98 E10']);
        const pdiesel = parsePrice(s['Precio Gasoleo A']);
        const pdieselPremium = parsePrice(s['Precio Gasoleo Premium']);
        const pglp = parsePrice(s['Precio Gases licuados del petróleo']);
        const pgnc = parsePrice(s['Precio Gas Natural Comprimido']);

        if (id && (p95 || p98 || pdiesel || pdieselPremium || pglp || pgnc)) {
          records.push({
            stationId: id.toString(),
            date: today,
            price95: p95,
            price98: p98,
            priceDiesel: pdiesel,
            priceDieselPremium: pdieselPremium,
            priceGlp: pglp,
            priceGnc: pgnc
          });
        }
      }

      // Upsert masivo (muchísimo más rápido en SQLite que insertar uno a uno)
      // Eliminar duplicados en el mismo array por si la fuente devuelve la misma gasolinera 2 veces hoy
      global.cronProgress = { status: 'running', percent: 50, message: 'Procesando datos en memoria...' };
      const seen = new Set();
      const uniqueRecords = [];
      for (const r of records) {
        const key = r.stationId + '_' + r.date;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueRecords.push(r);
        }
      }

      global.cronProgress = { status: 'running', percent: 60, message: 'Guardando en base de datos...' };
      const batchSize = 2000;
      let inserted = 0;
      for (let i = 0; i < uniqueRecords.length; i += batchSize) {
        const batch = uniqueRecords.slice(i, i + batchSize);
        await db.PriceHistory.bulkCreate(batch, {
          ignoreDuplicates: true,
          validate: false
        });
        inserted += batch.length;
        global.cronProgress = {
          status: 'running',
          percent: 60 + Math.floor((inserted / uniqueRecords.length) * 40),
          message: `Guardando en base de datos (${inserted}/${uniqueRecords.length})...`
        };
      }

      global.cronProgress = { status: 'idle', percent: 100, message: 'Descarga finalizada' };
      lastCronError = null;

      console.log(`[CRON] Histórico guardado (${allData._source || 'miteco'}). ${inserted} gasolineras procesadas.`);

      try {
        const alertRes = await evaluatePriceAlerts(allData);
        if (alertRes.checked > 0) {
          console.log(`[CRON] Alertas evaluadas: ${alertRes.checked} activas, ${alertRes.triggered} alcanzadas, ${alertRes.emailed} emails enviados.`);
        }
      } catch (alertErr) {
        console.warn('[CRON] Error evaluando alertas tras actualizar precios:', alertErr.message);
      }

      success = true;
      message = `${inserted} gasolineras guardadas (${allData._source || 'miteco'}).`;
    } else {
      const errorMsg = "No se recibió la lista esperada de estaciones de servicio.";
      console.error("[CRON]", errorMsg);
      lastCronError = errorMsg;
      message = errorMsg;
      global.cronProgress = { status: 'error', percent: 0, message: 'Error obteniendo datos de carburantes' };
    }
    return { success, message };
  } catch (error) {
    global.cronProgress = { status: 'error', percent: 0, message: 'Error descargando datos' };
    lastCronError = error.message;
    console.error("[CRON] Error descargando precios diarios:", error.name, error.message, "PARENT:", error.parent ? error.parent.message : "No parent", "SQL:", error.sql || "No SQL");
    return { success: false, message: error.message };
  }
};

module.exports = { fetchAndStoreDailyPrices };
