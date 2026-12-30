import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button, SegmentedControl } from 'glisse';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const pointToSegmentKm = (pLat, pLng, aLat, aLng, bLat, bLng) => {
  const cosLat = Math.cos((pLat * Math.PI) / 180);
  const kx = 111.32 * cosLat;
  const ky = 110.574;

  const px = pLng * kx;
  const py = pLat * ky;
  const ax = aLng * kx;
  const ay = aLat * ky;
  const bx = bLng * kx;
  const by = bLat * ky;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  }
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
};

export default function FleetView({
  stations = [],
  userLocation,
  settings,
  activeFuelLabel = 'Gasolina 95',
  getGpsUrl,
  authToken,
  prefillExpense,
  onClearPrefill,
  onClose,
  onRouteSelectStation
}) {
  const [tab, setTab] = useState(prefillExpense ? 'expenses' : 'route');

  // --- Comparador en ruta ---
  const [originText, setOriginText] = useState('Mi ubicación');
  const [destText, setDestText] = useState('');
  const [maxDetourKm, setMaxDetourKm] = useState(2);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeStations, setRouteStations] = useState([]);

  // --- Gastos / CSV / PDF ---
  const [expenses, setExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);

  const garage = Array.isArray(settings?.garage) ? settings.garage : [];
  const activeCar = garage.find(c => c.id === settings?.activeGarageId) || garage[0];
  const tankLiters = activeCar?.tankSize || settings?.tankSize || 50;
  const consumptionL100 = Number(activeCar?.consumption) > 0 ? Number(activeCar.consumption) : 6.5;

  const [form, setForm] = useState(() => ({
    date: new Date().toISOString().slice(0, 10),
    vehicleName: activeCar?.name || settings?.vehicleName || 'Vehículo principal',
    stationName: prefillExpense?.stationName || '',
    fuelType: prefillExpense?.fuelType || activeFuelLabel,
    pricePerLiter: prefillExpense?.pricePerLiter ? String(prefillExpense.pricePerLiter) : '',
    liters: '',
    totalCost: settings?.refuelAmount ? String(settings.refuelAmount) : '',
    odometer: '',
    note: ''
  }));

  useEffect(() => {
    if (prefillExpense) {
      setTab('expenses');
      setForm(prev => ({
        ...prev,
        stationName: prefillExpense.stationName || prev.stationName,
        fuelType: prefillExpense.fuelType || activeFuelLabel,
        pricePerLiter: prefillExpense.pricePerLiter ? Number(prefillExpense.pricePerLiter).toFixed(3) : prev.pricePerLiter,
        vehicleName: activeCar?.name || settings?.vehicleName || prev.vehicleName
      }));
      if (onClearPrefill) onClearPrefill();
    }
  }, [prefillExpense, activeFuelLabel, activeCar?.name, settings?.vehicleName, onClearPrefill]);

  const fetchExpenses = useCallback(async () => {
    if (!authToken) return;
    setLoadingExpenses(true);
    try {
      const res = await axios.get('/api/fleet/expenses', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setExpenses(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error cargando gastos');
    } finally {
      setLoadingExpenses(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (tab === 'expenses') {
      fetchExpenses();
    }
  }, [tab, fetchExpenses]);

  const geocodePlace = async (query) => {
    const trimmed = query.trim();
    if (!trimmed) return null;
    if (trimmed.toLowerCase() === 'mi ubicación' || trimmed.toLowerCase() === 'mi ubicacion') {
      if (userLocation?.lat && userLocation?.lng) {
        return { lat: userLocation.lat, lng: userLocation.lng, label: 'Mi ubicación' };
      }
      return null;
    }
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&bbox=-18.16,27.63,4.32,43.79&limit=1`;
    const res = await fetch(url);
    const data = await res.json();
    const feat = data?.features?.[0];
    if (!feat?.geometry?.coordinates) return null;
    const [lng, lat] = feat.geometry.coordinates;
    const props = feat.properties || {};
    const label = [props.name, props.city || props.county || props.state].filter(Boolean).join(', ') || trimmed;
    return { lat, lng, label };
  };

  const handleCalculateRoute = async (e) => {
    e.preventDefault();
    if (!destText.trim()) {
      toast.error('Escribe un destino para comparar en ruta.');
      return;
    }
    setRouteLoading(true);
    setRouteInfo(null);
    setRouteStations([]);
    try {
      const [origin, dest] = await Promise.all([
        geocodePlace(originText || 'Mi ubicación'),
        geocodePlace(destText)
      ]);
      if (!origin || !dest) {
        toast.error('No se pudo localizar el origen o el destino.');
        setRouteLoading(false);
        return;
      }

      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=simplified&geometries=geojson`;
      const osrmRes = await fetch(osrmUrl);
      const osrmData = await osrmRes.json();
      const route = osrmData?.routes?.[0];
      const coords = route?.geometry?.coordinates;
      if (!route || !Array.isArray(coords) || coords.length < 2) {
        toast.error('No se pudo trazar la ruta por carretera.');
        setRouteLoading(false);
        return;
      }

      // Reducir puntos si la ruta es muy larga para mantener el cálculo instantáneo
      const step = Math.max(1, Math.floor(coords.length / 80));
      const sampled = [];
      for (let i = 0; i < coords.length; i += step) {
        sampled.push(coords[i]);
      }
      if (sampled[sampled.length - 1] !== coords[coords.length - 1]) {
        sampled.push(coords[coords.length - 1]);
      }

      let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
      for (const [lng, lat] of sampled) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
      const latPad = maxDetourKm / 100;
      const lngPad = maxDetourKm / 75;

      const matched = [];
      for (let i = 0; i < stations.length; i++) {
        const s = stations[i];
        if (!s?.lat || !s?.lng || !s?.price) continue;
        if (
          s.lat < minLat - latPad || s.lat > maxLat + latPad ||
          s.lng < minLng - lngPad || s.lng > maxLng + lngPad
        ) {
          continue;
        }
        let bestDist = Infinity;
        for (let j = 0; j < sampled.length - 1; j++) {
          const [lngA, latA] = sampled[j];
          const [lngB, latB] = sampled[j + 1];
          const d = pointToSegmentKm(s.lat, s.lng, latA, lngA, latB, lngB);
          if (d < bestDist) bestDist = d;
        }
        if (bestDist <= maxDetourKm) {
          const detourRoundTrip = bestDist * 2;
          const detourCost = detourRoundTrip * (consumptionL100 / 100) * s.price;
          const fullCost = tankLiters * s.price + detourCost;
          matched.push({
            ...s,
            detourKm: bestDist,
            detourCost,
            fullCost
          });
        }
      }

      matched.sort((a, b) => a.fullCost - b.fullCost);
      setRouteInfo({
        originLabel: origin.label,
        destLabel: dest.label,
        distanceKm: (route.distance || 0) / 1000,
        durationMin: Math.round((route.duration || 0) / 60)
      });
      setRouteStations(matched.slice(0, 8));
      if (matched.length === 0) {
        toast.info(`No hay gasolineras cargadas a menos de ${maxDetourKm} km del trayecto. Prueba a ampliar el desvío o cambiar a "Toda España".`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Error calculando la ruta. Inténtalo de nuevo.');
    } finally {
      setRouteLoading(false);
    }
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!form.stationName.trim() || !form.pricePerLiter) {
      toast.error('Completa la gasolinera y el precio por litro.');
      return;
    }
    setSavingExpense(true);
    try {
      const payload = {
        ...form,
        pricePerLiter: Number(String(form.pricePerLiter).replace(',', '.')),
        liters: form.liters ? Number(String(form.liters).replace(',', '.')) : undefined,
        totalCost: form.totalCost ? Number(String(form.totalCost).replace(',', '.')) : undefined,
        odometer: form.odometer ? Number(form.odometer) : undefined
      };
      const res = await axios.post('/api/fleet/expenses', payload, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setExpenses(prev => [res.data, ...prev]);
      setForm(prev => ({ ...prev, stationName: '', liters: '', odometer: '', note: '' }));
      toast.success('Repostaje guardado');
    } catch (e2) {
      toast.error(e2.response?.data?.error || 'Error guardando repostaje');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await axios.delete(`/api/fleet/expenses/${id}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setExpenses(prev => prev.filter(item => item.id !== id));
      toast.success('Registro eliminado');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error eliminando registro');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await axios.get('/api/fleet/expenses/export.csv', {
        headers: { Authorization: `Bearer ${authToken}` },
        responseType: 'blob'
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waygass-gastos-flota-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV exportado');
    } catch (e) {
      toast.error('Error exportando CSV');
    }
  };

  const handleExportPdf = () => {
    if (!expenses.length) {
      toast.info('No hay repostajes registrados todavía.');
      return;
    }
    const totalEur = expenses.reduce((a, b) => a + Number(b.totalCost || 0), 0);
    const totalLit = expenses.reduce((a, b) => a + Number(b.liters || 0), 0);
    const rowsHtml = expenses
      .map(
        (r) => `<tr>
          <td>${escapeHtml(r.date)}</td>
          <td>${escapeHtml(r.vehicleName)}</td>
          <td>${escapeHtml(r.stationName)}</td>
          <td>${escapeHtml(r.fuelType)}</td>
          <td style="text-align:right">${Number(r.liters).toFixed(2)} L</td>
          <td style="text-align:right">${Number(r.pricePerLiter).toFixed(3)} €</td>
          <td style="text-align:right"><strong>${Number(r.totalCost).toFixed(2)} €</strong></td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe Gastos Flota - WayGass</title>
      <style>
        body{font-family:system-ui,-apple-system,sans-serif;padding:32px;color:#14151a}
        h1{margin:0 0 4px;font-size:22px}
        .meta{color:#64748b;font-size:12px;margin-bottom:20px}
        .kpis{display:flex;gap:16px;margin-bottom:20px}
        .kpi{border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;min-width:140px}
        .kpi .l{font-size:11px;color:#64748b;text-transform:uppercase}
        .kpi .v{font-size:20px;font-weight:600;margin-top:4px;font-variant-numeric:tabular-nums}
        table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}
        th,td{border-bottom:1px solid #e2e8f0;padding:8px 10px;text-align:left}
        th{background:#f8fafc;font-weight:600;color:#475569}
      </style></head><body>
      <h1>WayGass Flota — Informe de gastos de carburante</h1>
      <div class="meta">Generado el ${escapeHtml(new Date().toLocaleString('es-ES'))} · ${expenses.length} registros</div>
      <div class="kpis">
        <div class="kpi"><div class="l">Gasto total</div><div class="v">${totalEur.toFixed(2)} €</div></div>
        <div class="kpi"><div class="l">Litros totales</div><div class="v">${totalLit.toFixed(2)} L</div></div>
        <div class="kpi"><div class="l">Media €/L</div><div class="v">${totalLit > 0 ? (totalEur / totalLit).toFixed(3) : '0.000'} €</div></div>
      </div>
      <table><thead><tr><th>Fecha</th><th>Vehículo</th><th>Gasolinera</th><th>Carburante</th><th style="text-align:right">Litros</th><th style="text-align:right">€/L</th><th style="text-align:right">Total</th></tr></thead>
      <tbody>${rowsHtml}</tbody></table>
      </body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const win = window.open(blobUrl, '_blank', 'width=900,height=700');
    if (!win) {
      URL.revokeObjectURL(blobUrl);
      toast.error('Permite las ventanas emergentes para imprimir el informe PDF.');
      return;
    }
    try { win.opener = null; } catch {}

    let printed = false;
    const triggerPrint = () => {
      if (printed || win.closed) return;
      printed = true;
      win.focus();
      win.print();
    };
    win.addEventListener('load', () => setTimeout(triggerPrint, 150), { once: true });
    win.addEventListener('afterprint', () => URL.revokeObjectURL(blobUrl), { once: true });
    setTimeout(() => {
      triggerPrint();
      URL.revokeObjectURL(blobUrl);
    }, 60_000);
    win.focus();
  };

  const expenseStats = useMemo(() => {
    const totalCost = expenses.reduce((acc, r) => acc + Number(r.totalCost || 0), 0);
    const totalLiters = expenses.reduce((acc, r) => acc + Number(r.liters || 0), 0);
    return {
      totalCost,
      totalLiters,
      avgPrice: totalLiters > 0 ? totalCost / totalLiters : 0
    };
  }, [expenses]);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      {/* Cabecera */}
      <div
        className="shrink-0 px-5 pb-3 border-b border-black/[0.06] dark:border-white/[0.07]"
        style={{ paddingTop: 'max(1.25rem, calc(env(safe-area-inset-top, 0px) + 0.75rem))' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display text-xl font-medium tracking-[-0.025em] text-slate-900 dark:text-[#f4f4f5] flex items-center gap-2">
              <span>Panel Flota</span>
              <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                FLOTA
              </span>
            </h2>
            <p className="text-[12px] text-slate-500 dark:text-[#8e8f98] mt-0.5">
              {activeCar?.name || 'Vehículo'} · {tankLiters} L · {consumptionL100.toFixed(1).replace('.', ',')} L/100 km
            </p>
          </div>
          {onClose && (
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={onClose}
              className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
              aria-label="Cerrar panel Flota"
              title="Volver a la lista"
              icon={<i className="fa-solid fa-xmark text-xs"></i>}
            />
          )}
        </div>

        <div className="flex justify-center">
          <SegmentedControl
            size="md"
            style={{ '--lg-tab-width': '104px' }}
            value={tab}
            onValueChange={setTab}
            items={[
              { value: 'route', label: 'En ruta' },
              { value: 'expenses', label: 'Gastos' },
              { value: 'support', label: 'Soporte' }
            ]}
          />
        </div>
      </div>

      {/* Cuerpo scrollable */}
      <div className="fast-scroll-surface flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar p-4 pb-24 flex flex-col gap-4">
        {tab === 'route' && (
          <>
            <form onSubmit={handleCalculateRoute} className="native-card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-slate-900 dark:text-[#f4f4f5] flex items-center gap-2">
                  <i className="fa-solid fa-route text-amber-500 text-xs"></i>
                  Comparador en ruta
                </span>
                <span className="text-[10px] text-slate-500 dark:text-[#8e8f98]">{activeFuelLabel}</span>
              </div>

              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={originText}
                  onChange={(e) => setOriginText(e.target.value)}
                  placeholder="Origen (o 'Mi ubicación')"
                  className="w-full bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[12px] px-3 py-2 text-[13px] text-slate-900 dark:text-[#f4f4f5] placeholder-slate-400 focus:outline-none focus:border-amber-400/60"
                />
                <input
                  type="text"
                  value={destText}
                  onChange={(e) => setDestText(e.target.value)}
                  placeholder="Destino (ciudad, dirección...)"
                  className="w-full bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[12px] px-3 py-2 text-[13px] text-slate-900 dark:text-[#f4f4f5] placeholder-slate-400 focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-[#8e8f98]">Desvío máx.</span>
                <div className="flex gap-1.5">
                  {[1, 2, 5].map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() => setMaxDetourKm(km)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                        maxDetourKm === km
                          ? 'bg-amber-400 text-[#14151a] border-transparent'
                          : 'bg-transparent border-black/10 dark:border-white/[0.1] text-slate-600 dark:text-[#d4d4d8]'
                      }`}
                    >
                      {km} km
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                variant="filled"
                size="md"
                loading={routeLoading}
                tint="#d97706"
                className="w-full !font-medium !text-[13px]"
              >
                {routeLoading ? 'Calculando ruta...' : 'Buscar gasolineras en ruta'}
              </Button>
            </form>

            {routeInfo && (
              <div className="text-[11px] text-slate-500 dark:text-[#a1a1aa] px-1 flex items-center justify-between gap-2">
                <span className="truncate">{routeInfo.originLabel} → {routeInfo.destLabel}</span>
                <span className="shrink-0 font-mono tabular-nums">{routeInfo.distanceKm.toFixed(0)} km · {routeInfo.durationMin} min</span>
              </div>
            )}

            {routeStations.length > 0 && (
              <div className="flex flex-col gap-2.5">
                {routeStations.map((s, idx) => (
                  <div key={s.id} className="native-card p-3.5 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 dark:text-[#8e8f98]">{String(idx + 1).padStart(2, '0')}</span>
                          <h4 className="text-[13px] font-medium text-slate-900 dark:text-[#f4f4f5] truncate">{s.brand}</h4>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[#8e8f98] truncate pl-5">{s.address}, {s.town}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display text-[17px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums leading-none">
                          {s.price.toFixed(3)}€
                        </div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                          +{s.detourKm.toFixed(1).replace('.', ',')} km desvío
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
                      <span className="text-[11px] text-slate-500 dark:text-[#a1a1aa] tabular-nums">
                        Llenado ({tankLiters} L + desvío): <strong className="text-slate-900 dark:text-[#f4f4f5]">{s.fullCost.toFixed(2)} €</strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {onRouteSelectStation && (
                          <Button
                            type="button"
                            variant="glass"
                            size="sm"
                            onClick={() => onRouteSelectStation(s.id)}
                            className="!h-7 !px-2.5 !text-[11px]"
                          >
                            Ver
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="filled"
                          size="sm"
                          onClick={() => window.open(getGpsUrl(s.lat, s.lng), '_blank', 'noopener,noreferrer')}
                          className="!h-7 !px-2.5 !text-[11px] !gap-1"
                        >
                          <span>GPS</span>
                          <i className="fa-solid fa-location-arrow text-[9px]"></i>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'expenses' && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-3 gap-2">
              <div className="native-card p-3 text-center">
                <div className="text-[10px] text-slate-400 dark:text-[#8e8f98] uppercase">Total</div>
                <div className="font-display text-[16px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums mt-0.5">
                  {expenseStats.totalCost.toFixed(2)}€
                </div>
              </div>
              <div className="native-card p-3 text-center">
                <div className="text-[10px] text-slate-400 dark:text-[#8e8f98] uppercase">Litros</div>
                <div className="font-display text-[16px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums mt-0.5">
                  {expenseStats.totalLiters.toFixed(1)} L
                </div>
              </div>
              <div className="native-card p-3 text-center">
                <div className="text-[10px] text-slate-400 dark:text-[#8e8f98] uppercase">Media</div>
                <div className="font-display text-[16px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                  {expenseStats.avgPrice > 0 ? `${expenseStats.avgPrice.toFixed(3)}€` : '-'}
                </div>
              </div>
            </div>

            {/* Botones Exportar CSV / PDF */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={handleExportCsv}
                className="w-full !h-9 !text-[12px] !font-medium !gap-1.5"
              >
                <i className="fa-solid fa-file-csv text-emerald-500 text-xs"></i>
                <span>Exportar CSV</span>
              </Button>
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={handleExportPdf}
                className="w-full !h-9 !text-[12px] !font-medium !gap-1.5"
              >
                <i className="fa-solid fa-file-pdf text-rose-400 text-xs"></i>
                <span>Exportar PDF</span>
              </Button>
            </div>

            {/* Formulario de nuevo ticket */}
            <form onSubmit={handleSaveExpense} className="native-card p-4 flex flex-col gap-2.5">
              <div className="text-[13px] font-medium text-slate-900 dark:text-[#f4f4f5]">Registrar repostaje</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5]"
                />
                {garage.length > 0 ? (
                  <select
                    value={form.vehicleName}
                    onChange={(e) => setForm({ ...form, vehicleName: e.target.value })}
                    className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5]"
                  >
                    {garage.map(car => (
                      <option key={car.id} value={car.name}>{car.name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.vehicleName}
                    onChange={(e) => setForm({ ...form, vehicleName: e.target.value })}
                    placeholder="Vehículo"
                    className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5]"
                  />
                )}
              </div>
              <input
                type="text"
                value={form.stationName}
                onChange={(e) => setForm({ ...form, stationName: e.target.value })}
                placeholder="Gasolinera (ej. Plenergy Teror)"
                className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-3 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5]"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.001"
                  value={form.pricePerLiter}
                  onChange={(e) => setForm({ ...form, pricePerLiter: e.target.value })}
                  placeholder="€/L"
                  className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5] tabular-nums"
                />
                <input
                  type="number"
                  step="0.01"
                  value={form.totalCost}
                  onChange={(e) => setForm({ ...form, totalCost: e.target.value })}
                  placeholder="Total €"
                  className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5] tabular-nums"
                />
                <input
                  type="number"
                  step="0.01"
                  value={form.liters}
                  onChange={(e) => setForm({ ...form, liters: e.target.value })}
                  placeholder="Litros (opc.)"
                  className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5] tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={form.odometer}
                  onChange={(e) => setForm({ ...form, odometer: e.target.value })}
                  placeholder="Km (opcional)"
                  className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5] tabular-nums"
                />
                <input
                  type="text"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Nota (factura, ruta...)"
                  className="bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-2.5 py-2 text-[12px] text-slate-900 dark:text-[#f4f4f5]"
                />
              </div>
              <Button
                type="submit"
                variant="filled"
                size="md"
                loading={savingExpense}
                tint="#d97706"
                className="w-full !font-medium !text-[13px]"
              >
                Guardar repostaje
              </Button>
            </form>

            {/* Lista de tickets */}
            {loadingExpenses ? (
              <div className="flex justify-center py-6">
                <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : expenses.length === 0 ? (
              <div className="text-center text-[12px] text-slate-500 dark:text-[#8e8f98] py-4">
                Aún no tienes repostajes registrados.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {expenses.map((r) => (
                  <div key={r.id} className="native-card p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium text-slate-900 dark:text-[#f4f4f5] truncate">{r.stationName}</div>
                      <div className="text-[10px] text-slate-500 dark:text-[#8e8f98] truncate">
                        {r.date} · {r.vehicleName} · {Number(r.liters).toFixed(2)} L @ {Number(r.pricePerLiter).toFixed(3)}€
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-display text-[14px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums">
                        {Number(r.totalCost).toFixed(2)}€
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(r.id)}
                        className="w-6 h-6 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                        title="Eliminar registro"
                      >
                        <i className="fa-solid fa-trash-can text-[10px]"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'support' && (
          <div className="native-card p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-[14px] bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center">
                <i className="fa-solid fa-headset text-lg"></i>
              </div>
              <div>
                <h3 className="text-[15px] font-medium text-slate-900 dark:text-[#f4f4f5]">Soporte prioritario Flota</h3>
                <p className="text-[11px] text-slate-500 dark:text-[#8e8f98]">Atención directa para autónomos y empresas</p>
              </div>
            </div>
            <ul className="flex flex-col gap-2 text-[12px] text-slate-600 dark:text-[#d4d4d8]">
              <li className="flex items-center gap-2"><i className="fa-solid fa-circle-check text-emerald-500 text-xs"></i>Hasta 10 vehículos con consumo real (L/100 km)</li>
              <li className="flex items-center gap-2"><i className="fa-solid fa-circle-check text-emerald-500 text-xs"></i>Comparador en ruta sin desvíos</li>
              <li className="flex items-center gap-2"><i className="fa-solid fa-circle-check text-emerald-500 text-xs"></i>Exportación de gastos en CSV (Excel) y PDF</li>
              <li className="flex items-center gap-2"><i className="fa-solid fa-circle-check text-emerald-500 text-xs"></i>Acceso anticipado a nuevas funciones</li>
            </ul>
            <a
              href="mailto:soporte@waygass.es?subject=Soporte%20Prioritario%20WayGass%20Flota"
              className="w-full py-2.5 rounded-full bg-amber-400 text-[#14151a] font-medium text-[13px] text-center hover:opacity-90 transition-opacity"
            >
              Contactar con soporte prioritario
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
