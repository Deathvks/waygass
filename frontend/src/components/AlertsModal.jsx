import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button, Switch } from 'glisse';
import { toast } from 'sonner';

const FUEL_OPTIONS = [
  { id: 'g95', label: 'Gasolina 95' },
  { id: 'g98', label: 'Gasolina 98' },
  { id: 'diesel', label: 'Diésel A' },
  { id: 'dieselPremium', label: 'Diésel +' },
  { id: 'glp', label: 'GLP' },
  { id: 'gnc', label: 'GNC' }
];

export default function AlertsModal({
  isOpen,
  onClose,
  authToken,
  alerts = [],
  onAlertsChange,
  prefillStation = null,
  activeFuelType = 'g95',
  provinceCode = '28',
  planTier = 'pro',
  onJumpToStation
}) {
  const [saving, setSaving] = useState(false);
  const [targetPrice, setTargetPrice] = useState('');
  const [fuelType, setFuelType] = useState(activeFuelType || 'g95');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [editingStation, setEditingStation] = useState(prefillStation);

  useEffect(() => {
    setEditingStation(prefillStation);
    const nextFuel = prefillStation?.fuelType || activeFuelType || 'g95';
    setFuelType(nextFuel);
    if (prefillStation?.price) {
      const existing = alerts.find(
        (a) => String(a.stationId) === String(prefillStation.id) && a.fuelType === nextFuel
      );
      if (existing) {
        setTargetPrice(Number(existing.targetPrice).toFixed(3));
        setNotifyEmail(Boolean(existing.notifyEmail));
      } else {
        const suggested = Math.max(0.2, Number(prefillStation.price) - 0.03);
        setTargetPrice(suggested.toFixed(3));
        setNotifyEmail(true);
      }
    }
  }, [prefillStation, activeFuelType, alerts]);

  if (!isOpen) return null;

  const maxAlerts = planTier === 'fleet' ? 100 : 25;
  const unit = fuelType === 'gnc' ? '€/kg' : '€/L';
  const currentPrice = editingStation?.price ? Number(editingStation.price) : null;

  const refreshAlerts = async () => {
    if (!authToken || !onAlertsChange) return;
    try {
      const res = await axios.get('/api/alerts', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      onAlertsChange(Array.isArray(res.data) ? res.data : []);
    } catch (_) {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingStation || !authToken) return;
    const parsed = Number(String(targetPrice).replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 0.2 || parsed > 5) {
      toast.error('Introduce un precio objetivo válido (0,200–5,000 €).');
      return;
    }

    setSaving(true);
    try {
      await axios.post(
        '/api/alerts',
        {
          stationId: editingStation.id,
          stationName: editingStation.brand,
          stationAddress: [editingStation.address, editingStation.town].filter(Boolean).join(', '),
          provinceCode: provinceCode || undefined,
          fuelType,
          targetPrice: Number(parsed.toFixed(3)),
          notifyEmail
        },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      toast.success(`Alerta guardada: ${editingStation.brand} ≤ ${parsed.toFixed(3)} ${unit}`);
      await refreshAlerts();
      setEditingStation(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'No se pudo guardar la alerta.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (alert) => {
    try {
      await axios.patch(
        `/api/alerts/${alert.id}`,
        { active: !alert.active },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      await refreshAlerts();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error actualizando la alerta.');
    }
  };

  const handleDelete = async (alertId) => {
    try {
      await axios.delete(`/api/alerts/${alertId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      toast.success('Alerta eliminada');
      await refreshAlerts();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error eliminando la alerta.');
    }
  };

  const applyDelta = (delta) => {
    if (!currentPrice) return;
    const next = Math.max(0.2, Math.min(5, currentPrice - delta));
    setTargetPrice(next.toFixed(3));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/65 transition-opacity" onClick={onClose} />

      <div
        style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
        className="relative w-full sm:max-w-md max-h-[88vh] flex flex-col bg-[#f5f5f7] dark:bg-[#14151a] rounded-t-[28px] sm:rounded-[28px] border-t sm:border border-black/10 dark:border-white/[0.1] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="dimension-violet-line shrink-0" />

        {/* Header fijo */}
        <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-medium text-slate-900 dark:text-[#f4f4f5] flex items-center gap-2 tracking-[-0.02em]">
              <i className="fa-solid fa-bell text-indigo-500 dark:text-indigo-300 text-sm"></i>
              <span>{editingStation ? 'Nueva alerta de precio' : 'Alertas de precio'}</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-[#8e8f98] mt-0.5">
              {alerts.length}/{maxAlerts} alertas · Aviso en la app y por correo
            </p>
          </div>
          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={onClose}
            className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
            aria-label="Cerrar alertas"
            icon={<i className="fa-solid fa-xmark text-xs"></i>}
          />
        </div>

        {/* Body con scroll independiente */}
        <div className="p-5 overflow-y-auto overscroll-contain space-y-4 flex-1">
          {editingStation && (
            <form onSubmit={handleSave} className="bg-white dark:bg-[#1a1c24] border border-black/[0.08] dark:border-white/[0.1] rounded-[22px] p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[14px] font-medium text-slate-900 dark:text-[#f4f4f5] truncate">
                    {editingStation.brand}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#8e8f98] truncate mt-0.5">
                    {[editingStation.address, editingStation.town].filter(Boolean).join(', ')}
                  </p>
                </div>
                {currentPrice !== null && (
                  <div className="text-right shrink-0">
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400">Actual</span>
                    <span className="font-display text-[15px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums">
                      {currentPrice.toFixed(3)} <span className="text-[10px] font-normal text-slate-400">{unit}</span>
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-[#a1a1aa] mb-1.5">
                  Carburante
                </label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="w-full h-10 px-3 rounded-[12px] text-sm bg-black/[0.03] dark:bg-[#121318] border border-black/[0.08] dark:border-white/[0.1] text-slate-900 dark:text-[#f4f4f5] outline-none"
                >
                  {FUEL_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-[#a1a1aa]">
                    Avísame cuando baje de ({unit})
                  </label>
                  {currentPrice !== null && (
                    <div className="flex items-center gap-1">
                      {[0.02, 0.05, 0.1].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => applyDelta(delta)}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.07] text-slate-600 dark:text-[#d4d4d8] hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer tabular-nums"
                        >
                          −{delta.toFixed(2).replace('.', ',')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  min="0.2"
                  max="5"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="1.299"
                  required
                  className="w-full h-11 px-3.5 rounded-[12px] font-display text-lg font-medium tabular-nums bg-black/[0.03] dark:bg-[#121318] border border-black/[0.08] dark:border-white/[0.1] text-slate-900 dark:text-[#f4f4f5] outline-none focus:border-indigo-500/60"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <span className="text-[12px] font-medium text-slate-800 dark:text-[#e4e4e7] block">Aviso por correo</span>
                  <span className="text-[10.5px] text-slate-500 dark:text-[#8e8f98]">Al actualizarse precios diarios</span>
                </div>
                <Switch
                  checked={notifyEmail}
                  onCheckedChange={setNotifyEmail}
                  aria-label="Enviar aviso por correo"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingStation(null)}
                  className="px-4 py-2.5 rounded-full text-[12px] font-medium bg-black/[0.05] dark:bg-white/[0.07] text-slate-700 dark:text-[#d4d4d8] hover:opacity-85 transition-opacity cursor-pointer"
                >
                  Ver todas
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-full text-[13px] font-medium bg-slate-900 dark:bg-white text-white dark:text-[#14151a] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar alerta'}
                </button>
              </div>
            </form>
          )}

          {/* Lista de alertas guardadas */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-medium uppercase tracking-[0.07em] text-slate-500 dark:text-[#8e8f98] px-1">
              Tus alertas guardadas ({alerts.length})
            </h4>

            {alerts.length === 0 ? (
              <div className="text-center py-8 px-4 rounded-[20px] bg-white/70 dark:bg-[#1a1c24]/60 border border-dashed border-black/[0.1] dark:border-white/[0.1]">
                <i className="fa-regular fa-bell text-2xl text-slate-300 dark:text-[#4b4d58] mb-2"></i>
                <p className="text-[13px] font-medium text-slate-700 dark:text-[#d4d4d8]">Sin alertas todavía</p>
                <p className="text-[11.5px] text-slate-500 dark:text-[#8e8f98] mt-1">
                  Abre los detalles de cualquier gasolinera y pulsa <span className="font-medium">Alerta</span> para fijar tu precio objetivo.
                </p>
              </div>
            ) : (
              alerts.map((alert) => {
                const aUnit = alert.fuelType === 'gnc' ? '€/kg' : '€/L';
                const triggered = Boolean(alert.isTriggered);
                return (
                  <div
                    key={alert.id}
                    className={`rounded-[20px] p-3.5 border transition-colors ${
                      triggered
                        ? 'bg-emerald-500/[0.08] border-emerald-500/30 dark:bg-emerald-500/[0.1]'
                        : 'bg-white dark:bg-[#1a1c24] border-black/[0.07] dark:border-white/[0.08]'
                    } ${!alert.active ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (onJumpToStation) {
                            onJumpToStation(alert.stationId);
                            onClose();
                          }
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {triggered && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="Objetivo alcanzado" />
                          )}
                          <span className="text-[13px] font-medium text-slate-900 dark:text-[#f4f4f5] truncate">
                            {alert.stationName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[#8e8f98] mt-0.5 truncate">
                          {alert.fuelLabel || alert.fuelType} · Objetivo ≤ <span className="font-medium tabular-nums text-slate-700 dark:text-[#d4d4d8]">{Number(alert.targetPrice).toFixed(3)} {aUnit}</span>
                        </p>
                        {alert.currentPrice !== null && alert.currentPrice !== undefined && (
                          <p className={`text-[10.5px] mt-1 font-medium tabular-nums ${triggered ? 'text-emerald-600 dark:text-emerald-300' : 'text-slate-500 dark:text-[#8e8f98]'}`}>
                            {triggered
                              ? `¡Alcanzada! Ahora a ${Number(alert.currentPrice).toFixed(3)} ${aUnit}`
                              : `Ahora a ${Number(alert.currentPrice).toFixed(3)} ${aUnit} (${alert.distanceDiff > 0 ? '+' : ''}${Number(alert.distanceDiff).toFixed(3)})`}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <Switch
                          checked={Boolean(alert.active)}
                          onCheckedChange={() => handleToggleActive(alert)}
                          aria-label={alert.active ? 'Pausar alerta' : 'Activar alerta'}
                        />
                        <button
                          type="button"
                          onClick={() => handleDelete(alert.id)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Eliminar alerta"
                        >
                          <i className="fa-solid fa-trash-can text-[11px]"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
