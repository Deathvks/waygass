const fs = require('fs');
const path = require('path');
const axios = require('axios');

const MITECO_BASE = 'https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/';
const PRECIOS_GASOLINA_CSV_URL = 'https://preciosgasolina.es/datos/gasolineras-hoy.csv';
const PRECIOS_GASOLINA_ATTRIBUTION = 'Fuente: Gasolina hoy (preciosgasolina.es), con datos del Ministerio para la Transición Ecológica y el Reto Demográfico (Geoportal de Gasolineras).';

const CACHE_DIR = path.resolve(__dirname, '../cache');
const ALL_SPAIN_CACHE_FILE = path.join(CACHE_DIR, 'miteco_all.json');
const DETAILS_CACHE_FILE = path.join(CACHE_DIR, 'station_details.json');

const CACHE_TTL_MS = 30 * 60 * 1000;          // 30 minutos
const MITECO_COOLDOWN_MS = 10 * 60 * 1000;    // 10 minutos sin reintentar MITECO tras fallo
const FALLBACK_COOLDOWN_MS = 5 * 60 * 1000;   // 5 minutos sin reintentar fallback tras fallo
const DETAILS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días para servicios (lavado, tienda, etc.)
const GEOPORTAL_COOLDOWN_MS = 5 * 60 * 1000;  // 5 minutos de cooldown si geoportal da 503

const BROWSER_HEADERS = {
  'Accept': 'application/json',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
};

// Caché en memoria
const memoryCache = {
  all_spain: null,      // { data, timestamp }
  provinces: {}         // { [provCode]: { data, timestamp } }
};

// Circuit breakers (evitan bloquear cada petición esperando timeouts)
let mitecoDownUntil = 0;
let fallbackDownUntil = 0;
let geoportalDownUntil = 0;

// Caché de detalles/servicios por estación (lavado, agua/aire, tienda, cafetería)
let detailsCache = null; // lazy load from disk
let detailsDirty = false;
let detailsSaveTimer = null;

function loadDetailsCache() {
  if (detailsCache !== null) return detailsCache;
  try {
    if (fs.existsSync(DETAILS_CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DETAILS_CACHE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        detailsCache = parsed;
        return detailsCache;
      }
    }
  } catch (e) {
    console.warn('[FuelData] No se pudo leer caché de servicios:', e.message);
  }
  detailsCache = {};
  return detailsCache;
}

function scheduleDetailsSave() {
  detailsDirty = true;
  if (detailsSaveTimer) return;
  detailsSaveTimer = setTimeout(() => {
    detailsSaveTimer = null;
    if (!detailsDirty || !detailsCache) return;
    detailsDirty = false;
    try {
      ensureCacheDir();
      const tmpPath = `${DETAILS_CACHE_FILE}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(detailsCache), 'utf8');
      fs.renameSync(tmpPath, DETAILS_CACHE_FILE);
    } catch (e) {
      console.warn('[FuelData] No se pudo guardar caché de servicios:', e.message);
    }
  }, 1500);
}

function extractXmlTag(xml, tag) {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : null;
}

function parseGeoportalStationXml(xml) {
  if (!xml || typeof xml !== 'string' || !xml.includes('<EstacionVO>')) return null;
  const serviciosBlock = extractXmlTag(xml, 'servicios');
  const parseBool = (val) => val === 'true';

  const services = serviciosBlock ? {
    lavado: parseBool(extractXmlTag(serviciosBlock, 'lavado')),
    aguaAire: parseBool(extractXmlTag(serviciosBlock, 'aguaAire')),
    tienda: parseBool(extractXmlTag(serviciosBlock, 'tienda')),
    cafeteria: parseBool(extractXmlTag(serviciosBlock, 'cafeteria'))
  } : null;

  return {
    officialName: extractXmlTag(xml, 'rotulo') || null,
    schedule: extractXmlTag(xml, 'horario') || null,
    operator: extractXmlTag(xml, 'operador') || null,
    services,
    updatedAt: Date.now()
  };
}

async function getStationDetails(stationId) {
  const id = String(stationId || '').replace(/\D/g, '');
  if (!id) return { available: false, services: null };

  const cache = loadDetailsCache();
  const cached = cache[id];
  if (cached && (Date.now() - (cached.updatedAt || 0) < DETAILS_TTL_MS)) {
    return { available: Boolean(cached.services), ...cached };
  }

  if (Date.now() < geoportalDownUntil) {
    return cached ? { available: Boolean(cached.services), ...cached, stale: true } : { available: false, services: null };
  }

  try {
    const res = await axios.get(`https://geoportalgasolineras.es/rest/${encodeURIComponent(id)}/busquedaEstacion`, {
      headers: {
        'Accept': 'application/xml,text/xml,*/*',
        'User-Agent': BROWSER_HEADERS['User-Agent']
      },
      responseType: 'text',
      timeout: 6000
    });

    const parsed = parseGeoportalStationXml(res.data);
    if (parsed) {
      cache[id] = parsed;
      scheduleDetailsSave();
      geoportalDownUntil = 0;
      return { available: Boolean(parsed.services), ...parsed };
    }
    return cached ? { available: Boolean(cached.services), ...cached, stale: true } : { available: false, services: null };
  } catch (err) {
    geoportalDownUntil = Date.now() + GEOPORTAL_COOLDOWN_MS;
    console.warn(`[FuelData] Geoportal detalles (${id}) no disponible (${err.message}). Cooldown 5 min.`);
    return cached ? { available: Boolean(cached.services), ...cached, stale: true } : { available: false, services: null };
  }
}

const provinceWarmWorkers = {}; // { [provCode]: { running, attempted: Set, resetAt } }

async function warmProvinceServices(provCode, stationIds) {
  const now = Date.now();
  let state = provinceWarmWorkers[provCode];
  if (!state || now >= (state.resetAt || 0)) {
    state = { running: false, attempted: new Set(), resetAt: now + 30 * 60 * 1000, lastError: null };
    provinceWarmWorkers[provCode] = state;
  }
  if (state.running) return;
  if (now < geoportalDownUntil) return;

  const cache = loadDetailsCache();
  const missingIds = stationIds.filter((id) => {
    if (state.attempted.has(id)) return false;
    const entry = cache[id];
    return !entry || (now - (entry.updatedAt || 0) >= DETAILS_TTL_MS);
  });

  if (missingIds.length === 0) return;

  state.running = true;
  console.log(`[FuelData] Indexando servicios en segundo plano para provincia ${provCode}: ${missingIds.length} estaciones pendientes.`);

  (async () => {
    const CONCURRENCY = 5;
    let consecutiveErrors = 0;

    try {
      for (let i = 0; i < missingIds.length; i += CONCURRENCY) {
        if (Date.now() < geoportalDownUntil) {
          state.lastError = 'cooldown';
          break;
        }
        const batch = missingIds.slice(i, i + CONCURRENCY);
        batch.forEach((id) => state.attempted.add(id));
        const results = await Promise.all(
          batch.map(async (id) => {
            try {
              const res = await getStationDetails(id);
              return res && res.services ? 'ok' : (res?.stale ? 'stale' : 'empty');
            } catch (_) {
              return 'err';
            }
          })
        );

        const batchOk = results.some((r) => r === 'ok' || r === 'empty');
        if (batchOk) {
          consecutiveErrors = 0;
        } else {
          consecutiveErrors++;
          if (consecutiveErrors >= 3) {
            state.lastError = 'geoportal_unavailable';
            break;
          }
        }

        // Pausa cortés para no saturar geoportalgasolineras.es
        await new Promise((resolve) => setTimeout(resolve, 90));
      }
    } finally {
      state.running = false;
    }
  })();
}

async function getProvinceServicesSnapshot(provincia) {
  const provCode = normalizeProvCode(provincia);
  const provData = await getStationsByProvince(provCode);
  const list = Array.isArray(provData?.ListaEESSPrecio) ? provData.ListaEESSPrecio : [];
  const stationIds = list
    .map((s) => String(s?.IDEESS || '').replace(/\D/g, ''))
    .filter(Boolean);

  const cache = loadDetailsCache();
  const now = Date.now();
  const servicesById = {};
  let cachedCount = 0;

  for (const id of stationIds) {
    const entry = cache[id];
    if (entry && entry.services) {
      servicesById[id] = entry.services;
      if (now - (entry.updatedAt || 0) < DETAILS_TTL_MS) {
        cachedCount++;
      }
    }
  }

  const unavailable = Date.now() < geoportalDownUntil;
  const missingCount = Math.max(0, stationIds.length - cachedCount);
  if (missingCount > 0 && !unavailable) {
    warmProvinceServices(provCode, stationIds);
  }

  return {
    province: provCode,
    total: stationIds.length,
    cached: cachedCount,
    warming: Boolean(provinceWarmWorkers[provCode]?.running),
    unavailable: unavailable && cachedCount === 0,
    servicesById
  };
}

// Deduplicación de peticiones en vuelo
const inFlight = {
  all_spain: null,
  fallback_csv: null,
  provinces: {}
};

function ensureCacheDir() {
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
  } catch (e) {
    console.warn('[FuelData] No se pudo crear directorio de caché:', e.message);
  }
}

function getProvinceCacheFile(provCode) {
  return path.join(CACHE_DIR, `miteco_prov_${provCode}.json`);
}

function writeDiskCache(filePath, data) {
  try {
    ensureCacheDir();
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify({ savedAt: Date.now(), data }), 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (e) {
    console.warn('[FuelData] No se pudo guardar caché en disco:', e.message);
  }
}

function readDiskCache(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && Array.isArray(parsed.data.ListaEESSPrecio) && parsed.data.ListaEESSPrecio.length > 0) {
      return parsed;
    }
    return null;
  } catch (e) {
    console.warn('[FuelData] No se pudo leer caché en disco:', e.message);
    return null;
  }
}

function normalizeProvCode(provincia) {
  const digits = String(provincia || '').replace(/\D/g, '');
  if (!digits) return String(provincia || '').trim();
  return digits.padStart(2, '0');
}

function dotToComma(val) {
  if (val === undefined || val === null) return '';
  const s = String(val).trim();
  if (!s) return '';
  return s.replace('.', ',');
}

function formatMadridDateTime(isoStr) {
  const date = isoStr ? new Date(isoStr) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(date);

  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second}`;
}

// Parser CSV RFC-4180 (soporta comillas y comas dentro de campos)
function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function parsePreciosGasolinaCsv(csvText) {
  const lines = csvText.split(/\r?\n/);
  let updatedIso = null;
  let headerIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      const m = line.match(/Actualizado:\s*([^\s·]+)/i);
      if (m) updatedIso = m[1].trim();
      continue;
    }
    headerIdx = i;
    break;
  }

  if (headerIdx === -1) {
    throw new Error('CSV de preciosgasolina.es sin cabecera válida');
  }

  const headers = parseCsvLine(lines[headerIdx]).map(h => h.trim());
  const idx = {};
  headers.forEach((h, i) => { idx[h] = i; });

  const get = (cols, key) => {
    const i = idx[key];
    return i !== undefined && cols[i] !== undefined ? cols[i].trim() : '';
  };

  const stations = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!rawLine || !rawLine.trim()) continue;
    const cols = parseCsvLine(rawLine);
    const id = get(cols, 'id_ministerio');
    const lat = get(cols, 'latitud');
    const lon = get(cols, 'longitud');
    if (!id || !lat || !lon) continue;

    const provCode = normalizeProvCode(get(cols, 'codigo_ine_provincia'));
    const rotulo = get(cols, 'rotulo') || get(cols, 'marca') || 'Gasolinera';
    const is24h = get(cols, 'abierta_24h').toLowerCase() === 'si' || get(cols, 'abierta_24h').toLowerCase() === 'sí';

    stations.push({
      'IDEESS': id,
      'Rótulo': rotulo,
      'Dirección': get(cols, 'direccion'),
      'Municipio': get(cols, 'municipio'),
      'Localidad': get(cols, 'municipio'),
      'Provincia': get(cols, 'provincia'),
      'IDProvincia': provCode,
      'Latitud': dotToComma(lat),
      'Longitud (WGS84)': dotToComma(lon),
      'Horario': is24h ? 'L-D: 24H' : '',
      'Tipo Venta': 'P',
      'Precio Gasolina 95 E5': dotToComma(get(cols, 'gasolina_95_eur_l')),
      'Precio Gasolina 95 E10': dotToComma(get(cols, 'gasolina_95_e10_eur_l')),
      'Precio Gasolina 98 E5': dotToComma(get(cols, 'gasolina_98_eur_l')),
      'Precio Gasolina 98 E10': dotToComma(get(cols, 'gasolina_98_e10_eur_l')),
      'Precio Gasoleo A': dotToComma(get(cols, 'gasoleo_a_eur_l')),
      'Precio Gasoleo B': dotToComma(get(cols, 'gasoleo_b_eur_l')),
      'Precio Gasoleo Premium': dotToComma(get(cols, 'gasoleo_premium_eur_l')),
      'Precio Gases licuados del petróleo': dotToComma(get(cols, 'glp_eur_l')),
      'Precio Gas Natural Comprimido': dotToComma(get(cols, 'gnc_eur_kg')),
      'Precio Gas Natural Licuado': dotToComma(get(cols, 'gnl_eur_kg')),
      'Precio Adblue': dotToComma(get(cols, 'adblue_eur_l')),
      'Precio Diésel Renovable': dotToComma(get(cols, 'hvo_eur_l'))
    });
  }

  if (stations.length === 0) {
    throw new Error('CSV de preciosgasolina.es sin estaciones válidas');
  }

  return {
    Fecha: formatMadridDateTime(updatedIso),
    ListaEESSPrecio: stations,
    _source: 'preciosgasolina.es',
    _attribution: PRECIOS_GASOLINA_ATTRIBUTION,
    _stale: false
  };
}

async function fetchFromFallbackCsv() {
  if (Date.now() < fallbackDownUntil) {
    throw new Error('Fallback preciosgasolina.es en cooldown temporal');
  }
  if (inFlight.fallback_csv) return inFlight.fallback_csv;

  inFlight.fallback_csv = (async () => {
    try {
      console.log('[FuelData] Descargando respaldo desde preciosgasolina.es (CC BY 4.0)...');
      const res = await axios.get(PRECIOS_GASOLINA_CSV_URL, {
        headers: {
          'Accept': 'text/csv,text/plain,*/*',
          'User-Agent': BROWSER_HEADERS['User-Agent']
        },
        responseType: 'text',
        timeout: 15000,
        maxContentLength: 20 * 1024 * 1024
      });

      const payload = parsePreciosGasolinaCsv(res.data);
      const now = Date.now();
      memoryCache.all_spain = { data: payload, timestamp: now };
      writeDiskCache(ALL_SPAIN_CACHE_FILE, payload);
      fallbackDownUntil = 0;
      console.log(`[FuelData] Respaldo preciosgasolina.es cargado: ${payload.ListaEESSPrecio.length} gasolineras (Fecha: ${payload.Fecha}).`);
      return payload;
    } catch (err) {
      fallbackDownUntil = Date.now() + FALLBACK_COOLDOWN_MS;
      console.error('[FuelData] Fallo en respaldo preciosgasolina.es:', err.message);
      throw err;
    } finally {
      inFlight.fallback_csv = null;
    }
  })();

  return inFlight.fallback_csv;
}

function buildProvincePayload(allData, provCode, extraFlags = {}) {
  const filtered = allData.ListaEESSPrecio.filter(
    s => normalizeProvCode(s.IDProvincia) === provCode
  );
  return {
    Fecha: allData.Fecha,
    ListaEESSPrecio: filtered,
    _source: allData._source || 'miteco',
    _attribution: allData._attribution || null,
    _stale: Boolean(allData._stale || extraFlags._stale)
  };
}

async function fetchAllFromMiteco() {
  if (Date.now() < mitecoDownUntil) {
    throw new Error('MITECO en cooldown temporal');
  }
  try {
    const res = await axios.get(MITECO_BASE, {
      headers: BROWSER_HEADERS,
      timeout: 15000
    });
    if (res.data && Array.isArray(res.data.ListaEESSPrecio) && res.data.ListaEESSPrecio.length > 0) {
      const payload = {
        ...res.data,
        _source: 'miteco',
        _attribution: null,
        _stale: false
      };
      memoryCache.all_spain = { data: payload, timestamp: Date.now() };
      writeDiskCache(ALL_SPAIN_CACHE_FILE, payload);
      mitecoDownUntil = 0;
      return payload;
    }
    throw new Error('MITECO devolvió lista vacía');
  } catch (err) {
    mitecoDownUntil = Date.now() + MITECO_COOLDOWN_MS;
    console.warn(`[FuelData] MITECO (Toda España) no disponible (${err.message}). Activando cooldown de 10 min.`);
    throw err;
  }
}

async function getAllStations({ forceRefresh = false } = {}) {
  const now = Date.now();

  if (!forceRefresh && memoryCache.all_spain && (now - memoryCache.all_spain.timestamp < CACHE_TTL_MS)) {
    return memoryCache.all_spain.data;
  }

  if (inFlight.all_spain) return inFlight.all_spain;

  inFlight.all_spain = (async () => {
    // 1. Fuente principal: MITECO tiempo real
    try {
      return await fetchAllFromMiteco();
    } catch (_) {}

    // 2. Fuente de respaldo: preciosgasolina.es (CSV oficial normalizado, CC BY 4.0)
    try {
      return await fetchFromFallbackCsv();
    } catch (_) {}

    // 3. Último recurso: caché en memoria antigua o disco
    if (memoryCache.all_spain?.data?.ListaEESSPrecio?.length > 0) {
      return { ...memoryCache.all_spain.data, _stale: true };
    }
    const disk = readDiskCache(ALL_SPAIN_CACHE_FILE);
    if (disk) {
      memoryCache.all_spain = { data: disk.data, timestamp: 0 };
      return { ...disk.data, _stale: true };
    }

    throw new Error('No se pudieron obtener datos de gasolineras de ninguna fuente ni caché local.');
  })();

  try {
    return await inFlight.all_spain;
  } finally {
    inFlight.all_spain = null;
  }
}

async function getStationsByProvince(provincia) {
  const provCode = normalizeProvCode(provincia);
  const now = Date.now();

  // Caché en memoria de esta provincia aún vigente
  const cachedProv = memoryCache.provinces[provCode];
  if (cachedProv && (now - cachedProv.timestamp < CACHE_TTL_MS) && cachedProv.data?.ListaEESSPrecio?.length > 0) {
    return cachedProv.data;
  }

  // Si tenemos el listado completo de España fresco (p.ej. del respaldo CSV o /api/gas), filtrar al instante
  if (memoryCache.all_spain && (now - memoryCache.all_spain.timestamp < CACHE_TTL_MS) && memoryCache.all_spain.data?.ListaEESSPrecio?.length > 0) {
    const payload = buildProvincePayload(memoryCache.all_spain.data, provCode);
    if (payload.ListaEESSPrecio.length > 0) {
      memoryCache.provinces[provCode] = { data: payload, timestamp: memoryCache.all_spain.timestamp };
      return payload;
    }
  }

  if (inFlight.provinces[provCode]) return inFlight.provinces[provCode];

  inFlight.provinces[provCode] = (async () => {
    // 1. Fuente principal: MITECO por provincia
    if (Date.now() >= mitecoDownUntil) {
      try {
        const res = await axios.get(`${MITECO_BASE}FiltroProvincia/${encodeURIComponent(provCode)}`, {
          headers: BROWSER_HEADERS,
          timeout: 8000
        });
        if (res.data && Array.isArray(res.data.ListaEESSPrecio) && res.data.ListaEESSPrecio.length > 0) {
          const payload = {
            ...res.data,
            _source: 'miteco',
            _attribution: null,
            _stale: false
          };
          memoryCache.provinces[provCode] = { data: payload, timestamp: Date.now() };
          writeDiskCache(getProvinceCacheFile(provCode), payload);
          mitecoDownUntil = 0;
          return payload;
        }
        throw new Error('MITECO devolvió lista vacía para la provincia');
      } catch (err) {
        mitecoDownUntil = Date.now() + MITECO_COOLDOWN_MS;
        console.warn(`[FuelData] MITECO (prov ${provCode}) no disponible (${err.message}). Activando cooldown de 10 min.`);
      }
    }

    // 2. Fuente de respaldo: preciosgasolina.es (CSV completo de España)
    try {
      const allData = await fetchFromFallbackCsv();
      const payload = buildProvincePayload(allData, provCode);
      if (payload.ListaEESSPrecio.length > 0) {
        memoryCache.provinces[provCode] = { data: payload, timestamp: Date.now() };
        writeDiskCache(getProvinceCacheFile(provCode), payload);
        return payload;
      }
    } catch (_) {}

    // 3. Último recurso: caché antigua en memoria o disco
    if (cachedProv?.data?.ListaEESSPrecio?.length > 0) {
      return { ...cachedProv.data, _stale: true };
    }

    const diskProv = readDiskCache(getProvinceCacheFile(provCode));
    if (diskProv) {
      return { ...diskProv.data, _stale: true };
    }

    const diskAll = readDiskCache(ALL_SPAIN_CACHE_FILE);
    if (diskAll) {
      const payload = buildProvincePayload(diskAll.data, provCode, { _stale: true });
      if (payload.ListaEESSPrecio.length > 0) {
        return payload;
      }
    }

    throw new Error(`No se pudieron obtener datos de gasolineras para la provincia ${provCode}.`);
  })();

  try {
    return await inFlight.provinces[provCode];
  } finally {
    delete inFlight.provinces[provCode];
  }
}

module.exports = {
  getAllStations,
  getStationsByProvince,
  getStationDetails,
  getProvinceServicesSnapshot,
  normalizeProvCode
};
