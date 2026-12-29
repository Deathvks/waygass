import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { Button } from 'glisse';

const StationHistoryChart = lazy(() => import('./StationHistoryChart'));

const getHistoryFuelKey = (label) => {
  const normalized = String(label || '').trim().toLowerCase();
  if (normalized === 'gasolina 95') return 'price95';
  if (normalized === 'gasolina 98') return 'price98';
  if (normalized === 'diésel a' || normalized === 'diesel a') return 'priceDiesel';
  if (normalized === 'diésel +' || normalized === 'diesel +' || normalized === 'diésel+' || normalized === 'diesel+') return 'priceDieselPremium';
  if (normalized === 'glp') return 'priceGlp';
  if (normalized === 'gnc') return 'priceGnc';
  return null;
};

const StationCard = React.memo(function StationCard({
  s,
  idx,
  minPrice,
  avgPrice,
  tankSize,
  refuelAmount,
  sortBy,
  activeFuelLabel,
  priceUnit,
  historyFuelKey,
  isRecommended,
  isExpanded,
  isFav,
  isSelected,
  isPro,
  planTier,
  openSub,
  onLogExpense,
  onOpenAlert,
  stationAlert,
  validation,
  userVote,
  details,
  isLoadingDetails,
  historyRows,
  loadingHistory,
  getGpsUrl,
  onSelectStation,
  onDeselect,
  onToggleFavorite,
  onToggleExpand,
  onRetryDetails,
  onValidate,
  registerCardRef
}) {
  const diff = s.price - minPrice;
  const category = diff <= 0.03 ? 'cheap' : diff > 0.08 ? 'expensive' : 'avg';
  const rowNum = String(idx + 1).padStart(2, '0');

  let dotColor = 'bg-amber-400';
  let strokeColor = '#f59e0b';
  if (category === 'cheap') {
    dotColor = 'bg-emerald-400';
    strokeColor = '#10b981';
  } else if (category === 'expensive') {
    dotColor = 'bg-rose-400';
    strokeColor = '#f43f5e';
  }

  const stationLiters = refuelAmount / s.price;
  const avgLiters = avgPrice ? (refuelAmount / avgPrice) : 0;
  const diffLiters = avgLiters > 0 ? (stationLiters - avgLiters) : 0;

  const historyData = useMemo(() => {
    if (!isExpanded || !historyFuelKey || !historyRows?.length) return [];
    return historyRows
      .map(d => {
        const dateObj = new Date(d.date);
        const day = dateObj.getDate();
        const month = dateObj.toLocaleString('es-ES', { month: 'short' });
        return { name: `${day} ${month}`, precio: d[historyFuelKey] };
      })
      .filter(d => d.precio != null)
      .reverse();
  }, [isExpanded, historyFuelKey, historyRows]);

  const services = isExpanded ? details?.services : null;
  const serviceItems = useMemo(() => {
    if (!services) return [];
    return [
      { key: 'lavado', label: 'Lavado', icon: 'fa-soap', active: services.lavado, activeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30' },
      { key: 'aguaAire', label: 'Agua y aire', icon: 'fa-wind', active: services.aguaAire, activeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
      { key: 'tienda', label: 'Tienda', icon: 'fa-store', active: services.tienda, activeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
      { key: 'cafeteria', label: 'Cafetería', icon: 'fa-mug-hot', active: services.cafeteria, activeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30' }
    ];
  }, [services]);

  return (
    <div
      ref={el => registerCardRef(s.id, el)}
      onClick={() => onSelectStation && onSelectStation(s.id)}
      className={`native-card relative flex flex-col overflow-hidden cursor-pointer ${
        isSelected
          ? '!border-slate-900 dark:!border-white/40 dark:!bg-[#1d1e26]'
          : isRecommended
            ? '!border-slate-900/30 dark:!border-white/[0.2]'
            : ''
      }`}
    >
      {isRecommended && !isSelected && (
        <div className="absolute top-0 right-0 bg-slate-900 dark:bg-white text-white dark:text-[#161616] text-[10px] font-medium px-3 py-1 rounded-bl-[14px] z-10 flex items-center gap-1.5">
          <i className="fa-solid fa-circle-check text-[9px] opacity-85"></i>
          <span className="tracking-[0.02em]">Recomendada</span>
        </div>
      )}

      {isSelected && (
        <div className="flex items-center justify-between px-4 pt-2.5 pb-0">
          <span className="text-[10px] font-medium text-primary uppercase tracking-widest">Seleccionada</span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDeselect(); }}
            className="w-5 h-5 flex items-center justify-center bg-slate-200 text-slate-500 rounded-lg hover:bg-slate-300 transition"
          >
            <i className="fa-solid fa-xmark text-xs"></i>
          </button>
        </div>
      )}

      {/* Cabecera compacta — Dimension numbered row */}
      <div className={`px-4 py-3.5 flex flex-col gap-2.5 ${isRecommended && !isSelected ? 'pt-7' : ''}`}>
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-[11px] leading-none text-slate-400 dark:text-[#8e8f98] tabular-nums shrink-0 w-4 text-left">{rowNum}</span>
              <div className="flex items-center gap-1 min-w-0 flex-1">
                <h3 className="font-medium text-slate-900 dark:text-[#f4f4f5] text-[14px] leading-snug py-[1px] truncate tracking-[-0.015em]">{s.brand}</h3>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onToggleFavorite && onToggleFavorite(s.id); }}
                  className="shrink-0 w-6 h-6 inline-flex items-center justify-center rounded-full transition-transform active:scale-75 cursor-pointer relative z-10 touch-manipulation"
                >
                  <i className={`text-[11px] leading-none transition-colors ${isFav ? 'fa-solid fa-heart text-rose-400' : 'fa-regular fa-heart text-slate-300 dark:text-[#6e707a] hover:text-rose-400'}`}></i>
                </button>
                {stationAlert && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenAlert && onOpenAlert(s); }}
                    className={`shrink-0 w-5 h-5 inline-flex items-center justify-center rounded-full transition-transform active:scale-75 cursor-pointer relative z-10 ${
                      stationAlert.isTriggered
                        ? 'text-emerald-500 dark:text-emerald-300'
                        : 'text-indigo-500 dark:text-indigo-300'
                    }`}
                    title={stationAlert.isTriggered ? `¡Alerta alcanzada! ≤ ${Number(stationAlert.targetPrice).toFixed(3)} €` : `Alerta activa ≤ ${Number(stationAlert.targetPrice).toFixed(3)} €`}
                  >
                    <i className="fa-solid fa-bell text-[10px]"></i>
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#a1a1aa] pl-6 leading-snug truncate">{s.address}, {s.town}</p>
          </div>

          <div className="text-right shrink-0 min-w-0">
            <div className="inline-flex items-center gap-1.5 justify-end h-5">
              <span className={`w-1.5 h-1.5 rounded-full ${dotColor} shrink-0`}></span>
              <span className="font-display text-[19px] font-medium tracking-[-0.03em] text-slate-900 dark:text-[#f4f4f5] leading-none tabular-nums">
                {s.price.toFixed(3)}
              </span>
              <span className="text-[10px] leading-none text-slate-400 dark:text-[#8e8f98] font-normal">€</span>
            </div>
            <p className="text-[10px] text-slate-400 dark:text-[#8e8f98] mt-1 font-normal whitespace-nowrap tabular-nums">{s.distance.toFixed(1)} km</p>
          </div>
        </div>

        {(validation?.CLOSED > 0 || validation?.WRONG_PRICE > 0) && !isExpanded && (
          <div className="flex flex-wrap gap-1.5 pl-6">
            {validation?.CLOSED > 0 && (
              <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                <i className="fa-solid fa-ban text-[9px]"></i>
                Posiblemente cerrada ({validation.CLOSED})
              </span>
            )}
            {validation?.WRONG_PRICE > 0 && (
              <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                <i className="fa-solid fa-triangle-exclamation text-[9px]"></i>
                Precio reportado ({validation.WRONG_PRICE})
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full shrink-0 ${
              s.isOpen === true
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : s.isOpen === false
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'bg-black/[0.04] dark:bg-white/[0.06] text-slate-500 dark:text-[#b2b2b2]'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                s.isOpen === true ? 'bg-emerald-500' : s.isOpen === false ? 'bg-rose-500' : 'bg-slate-400'
              }`}></span>
              <span className="truncate max-w-[110px]">
                {s.isOpen === null ? 'Sin horario' : s.isOpen ? 'Abierto' : 'Cerrado'}
              </span>
            </span>

            {(isRecommended || (sortBy === 'realCost' && s.netSavingsVsNearest >= 0.15)) &&
              typeof s.netSavingsVsNearest === 'number' &&
              s.netSavingsVsNearest >= 0.10 &&
              !s.isNearest && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full whitespace-nowrap">
                  <i className="fa-solid fa-route text-[9px]"></i>
                  −{s.netSavingsVsNearest.toFixed(2).replace('.', ',')} €
                </span>
              )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={(e) => { e.stopPropagation(); onToggleExpand(s); }}
              className="!h-7 !px-2.5 !text-[11px] !font-medium !gap-1"
              title="Ver servicios, ahorro, histórico y comunidad"
            >
              <span>{isExpanded ? 'Menos' : 'Detalles'}</span>
              <i className={`fa-solid fa-chevron-down text-[9px] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}></i>
            </Button>
            <Button
              type="button"
              variant="filled"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                window.open(getGpsUrl(s.lat, s.lng), '_blank', 'noopener,noreferrer');
              }}
              className="!h-7 !px-3 !text-[11px] !font-medium !gap-1"
            >
              <span>GPS</span>
              <i className="fa-solid fa-location-arrow text-[9px]"></i>
            </Button>
          </div>
        </div>
      </div>

      {/* Zona Expandida: Servicios y Gráfica de Histórico */}
      {isExpanded && (
        <div className="bg-transparent dark:bg-transparent border-t border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] px-4 pb-4 pt-3 flex flex-col gap-3 animate-in slide-in-from-top-2 fade-in duration-200">
          <div className="flex flex-col gap-2 pb-3 border-b border-black/[0.05] dark:border-[rgba(229,229,229,0.09)]">
            <div className="flex items-center justify-between gap-2 text-[12px] text-slate-600 dark:text-[#c2c2c2]">
              <span>Con {refuelAmount}€ repostas <span className="font-medium text-slate-900 dark:text-[#ededed] tabular-nums">{stationLiters.toFixed(2)} L</span> ({activeFuelLabel})</span>
              {diffLiters > 0 && <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">+{diffLiters.toFixed(2)} L vs media</span>}
              {diffLiters < 0 && <span className="text-[11px] font-medium text-rose-500 dark:text-rose-400 shrink-0 tabular-nums">{diffLiters.toFixed(2)} L vs media</span>}
            </div>

            {(isRecommended || (sortBy === 'realCost' && s.netSavingsVsNearest >= 0.15)) &&
              typeof s.netSavingsVsNearest === 'number' &&
              typeof s.extraKmVsNearest === 'number' &&
              s.netSavingsVsNearest >= 0.10 &&
              !s.isNearest && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2 flex items-start gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 leading-snug">
                  <i className="fa-solid fa-route text-[10px] mt-[2px] shrink-0 text-emerald-600 dark:text-emerald-400"></i>
                  <div>
                    <span className="font-medium">
                      {s.extraKmVsNearest > 0.2
                        ? `Aunque está ${s.extraKmVsNearest.toFixed(1).replace('.', ',')} km más lejos, te ahorras ${s.netSavingsVsNearest.toFixed(2).replace('.', ',')} €`
                        : `Te ahorras ${s.netSavingsVsNearest.toFixed(2).replace('.', ',')} € frente a la más cercana`}
                    </span>
                    <span className="block text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
                      Llenado de {tankSize || 50} L + ida y vuelta (~6,5 L/100 km)
                    </span>
                  </div>
                </div>
              )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] text-slate-500 dark:text-[#b2b2b2] flex items-center gap-1.5 min-w-0 truncate">
                <i className="fa-regular fa-clock text-[10px] shrink-0"></i>
                <span className="truncate">{s.schedule || 'Horario no disponible'}</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenAlert && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenAlert(s); }}
                    className={`shrink-0 bg-transparent border px-2.5 py-1 rounded-full transition text-[11px] inline-flex items-center gap-1 font-medium cursor-pointer ${
                      stationAlert?.isTriggered
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : stationAlert
                          ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                          : 'border-indigo-500/25 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/10'
                    }`}
                    title={isPro ? 'Crear o editar alerta de precio' : 'Alertas de precio (WayGass Pro)'}
                  >
                    <i className={`fa-solid ${isPro ? 'fa-bell' : 'fa-lock'} text-[9px]`}></i>
                    <span>{stationAlert ? `${Number(stationAlert.targetPrice).toFixed(2)}€` : 'Alerta'}</span>
                  </button>
                )}
                {onLogExpense && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onLogExpense(s); }}
                    className="shrink-0 bg-transparent border border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 px-2.5 py-1 rounded-full transition text-[11px] inline-flex items-center gap-1 font-medium cursor-pointer"
                    title={planTier === 'fleet' ? 'Guardar repostaje en gastos Flota' : 'Exclusivo del plan Flota'}
                  >
                    <i className={`fa-solid ${planTier === 'fleet' ? 'fa-receipt' : 'fa-lock'} text-[9px]`}></i>
                    <span>Ticket</span>
                  </button>
                )}
                <a
                  href={"https://api.whatsapp.com/send?text=" + encodeURIComponent(`¡Mira esta gasolinera barata en WayGass! ${s.brand} a ${s.priceFormatted || (s.price !== undefined ? Number(s.price).toFixed(3) : '')} €/L en ${s.address}${(s.town || s.city) ? ` (${s.town || s.city})` : ''}. Consulta más en https://waygass.es`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 bg-transparent border border-black/10 dark:border-[rgba(229,229,229,0.18)] text-slate-700 dark:text-[#ededed] hover:bg-emerald-500/15 hover:border-emerald-500/30 hover:text-emerald-600 dark:hover:text-emerald-300 px-2.5 py-1 rounded-full transition text-[11px] inline-flex items-center gap-1 font-medium cursor-pointer"
                >
                  <i className="fa-brands fa-whatsapp text-xs"></i>
                  <span>Compartir</span>
                </a>
              </div>
            </div>
          </div>

          {!isPro ? (
            <div
              onClick={(e) => { e.stopPropagation(); if (openSub) openSub('pro'); }}
              className="pb-3 border-b border-black/[0.05] dark:border-white/[0.07] cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-medium text-slate-400 dark:text-[#8e8f98] uppercase tracking-[0.08em] flex items-center gap-1.5">
                  <span>Servicios de la estación</span>
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-1 normal-case tracking-normal">
                    <i className="fa-solid fa-lock text-[7px]"></i>
                    PRO
                  </span>
                </span>
                <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300 group-hover:underline">
                  Ver planes
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { icon: 'fa-soap', label: 'Lavado' },
                  { icon: 'fa-wind', label: 'Agua y aire' },
                  { icon: 'fa-store', label: 'Tienda' },
                  { icon: 'fa-mug-hot', label: 'Cafetería' }
                ].map(item => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium whitespace-nowrap bg-black/[0.03] text-slate-400 border-black/[0.07] dark:bg-white/[0.04] dark:text-[#8e8f98] dark:border-white/[0.08]"
                  >
                    <i className={`fa-solid ${item.icon} text-[10px] shrink-0 opacity-60`}></i>
                    <span>{item.label}</span>
                    <i className="fa-solid fa-lock text-[8px] opacity-55"></i>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <>
              {isLoadingDetails && (
                <div className="mb-3 pb-3 border-b border-slate-100 dark:border-white/[0.07] flex items-center gap-2 text-[11px] text-slate-400">
                  <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <span>Comprobando servicios disponibles...</span>
                </div>
              )}

              {!isLoadingDetails && details && !services && (
                <div className="mb-3 pb-3 border-b border-slate-100 dark:border-white/[0.07] flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <i className="fa-solid fa-circle-info text-slate-400 shrink-0"></i>
                    <span className="truncate">Servicios no disponibles ahora mismo.</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onRetryDetails(s.id); }}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 font-semibold transition-colors cursor-pointer active:scale-95"
                  >
                    <i className="fa-solid fa-rotate-right text-[10px]"></i>
                    <span>Reintentar</span>
                  </button>
                </div>
              )}

              {services && (
                <div className="pb-3 border-b border-black/[0.05] dark:border-white/[0.07]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-medium text-slate-400 dark:text-[#8e8f98] uppercase tracking-[0.08em]">Servicios de la estación</span>
                    {details?.officialName && (
                      <span className="text-[10px] text-slate-400 dark:text-[#8e8f98] truncate max-w-[55%]" title={details.officialName}>
                        {details.officialName}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {serviceItems.map(item => (
                      <div
                        key={item.key}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium whitespace-nowrap transition-colors ${
                          item.active
                            ? item.activeClass
                            : 'bg-black/[0.02] text-slate-400 border-black/[0.07] dark:bg-white/[0.04] dark:text-[#686868] dark:border-[rgba(229,229,229,0.1)] line-through opacity-65'
                        }`}
                        title={`${item.label}: ${item.active ? 'Disponible' : 'No disponible'}`}
                      >
                        <i className={`fa-solid ${item.icon} text-[10px] shrink-0`}></i>
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                  {details?.schedule && s.schedule === 'Horario no disponible' && (
                    <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5 leading-snug">
                      <i className="fa-regular fa-clock text-[10px] mt-[1px] shrink-0"></i>
                      <span>Horario oficial: {details.schedule}</span>
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-medium text-slate-500 dark:text-[#a1a1aa] uppercase tracking-widest flex items-center gap-1.5">
              <span>Histórico de Precios &bull; {activeFuelLabel}</span>
              {!isPro && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-1 normal-case tracking-normal">
                  <i className="fa-solid fa-lock text-[7px]"></i>
                  PRO
                </span>
              )}
            </span>
            <span className="text-[9px] font-medium text-slate-400 dark:text-[#8e8f98]">Últimos 30 días</span>
          </div>

          <div className="h-32 w-full">
            {!isPro ? (
              <div
                onClick={(e) => { e.stopPropagation(); if (openSub) openSub('pro'); }}
                className="relative w-full h-full rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.02] dark:bg-white/[0.03] overflow-hidden flex flex-col items-center justify-center gap-2 px-4 text-center cursor-pointer group hover:border-indigo-400/50 transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 240 60" className="absolute inset-0 w-full h-full opacity-20 dark:opacity-25 pointer-events-none">
                  <path d="M0 44 Q 35 38, 65 42 T 135 28 T 195 34 T 240 16" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-indigo-400" />
                </svg>
                <div className="relative flex flex-col items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-700 dark:text-[#e4e4e7]">
                    Evolución y tendencia de precios ({activeFuelLabel})
                  </span>
                  <Button
                    type="button"
                    variant="filled"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); if (openSub) openSub('pro'); }}
                    className="!h-7 !px-3 !text-[11px] !font-medium !gap-1.5"
                    tint="#6366f1"
                  >
                    <i className="fa-solid fa-lock-open text-[9px]"></i>
                    <span>Desbloquear con Pro</span>
                  </Button>
                </div>
              </div>
            ) : !historyFuelKey ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-center px-3 gap-1">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Histórico aún no disponible para {activeFuelLabel}.
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  Selecciona un combustible compatible para ver su evolución.
                </span>
              </div>
            ) : loadingHistory ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-lg animate-spin"></div>
              </div>
            ) : historyData.length > 0 ? (
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-lg animate-spin"></div>
                  </div>
                }
              >
                <StationHistoryChart data={historyData} strokeColor={strokeColor} priceUnit={priceUnit} />
              </Suspense>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-center px-3 gap-1">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sin registros históricos de {activeFuelLabel} todavía.
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  Se irán guardando con cada actualización diaria.
                </span>
              </div>
            )}
          </div>

          {/* Botones de Validación (Comunidad) dentro del desplegable */}
          <div className="pt-3 border-t border-black/[0.05] dark:border-[rgba(229,229,229,0.09)] bg-transparent">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-medium text-slate-400 dark:text-[#686868] uppercase tracking-[0.08em]">Comunidad</span>
              {validation?.PRICE_CORRECT > 0 && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
                  {validation.PRICE_CORRECT} confirman el precio
                </span>
              )}
            </div>
            <div className="flex gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onValidate(s.id, 'PRICE_CORRECT'); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-medium transition-all border ${
                  userVote === 'PRICE_CORRECT'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-transparent border-black/10 dark:border-[rgba(229,229,229,0.14)] text-slate-500 dark:text-[#b2b2b2] hover:text-emerald-600 dark:hover:text-[#ededed] hover:border-emerald-500/30'
                }`}
                title={userVote === 'PRICE_CORRECT' ? "Cancelar validación" : "El precio es correcto"}
              >
                <i className="fa-solid fa-thumbs-up text-[10px]"></i>
                <span>Correcto</span>
              </button>

              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onValidate(s.id, 'WRONG_PRICE'); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-medium transition-all border ${
                  userVote === 'WRONG_PRICE'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                    : 'bg-transparent border-black/10 dark:border-[rgba(229,229,229,0.14)] text-slate-500 dark:text-[#b2b2b2] hover:text-amber-600 dark:hover:text-[#ededed] hover:border-amber-500/30'
                }`}
                title={userVote === 'WRONG_PRICE' ? "Cancelar reporte" : "El precio está mal"}
              >
                <i className="fa-solid fa-triangle-exclamation text-[10px]"></i>
                <span>Mal precio</span>
              </button>

              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onValidate(s.id, 'CLOSED'); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-medium transition-all border ${
                  userVote === 'CLOSED'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                    : 'bg-transparent border-black/10 dark:border-[rgba(229,229,229,0.14)] text-slate-500 dark:text-[#b2b2b2] hover:text-rose-600 dark:hover:text-[#ededed] hover:border-rose-500/30'
                }`}
                title={userVote === 'CLOSED' ? "Cancelar reporte" : "La gasolinera está cerrada"}
              >
                <i className="fa-solid fa-ban text-[10px]"></i>
                <span>Cerrada</span>
              </button>
            </div>

            {(validation?.CLOSED > 0 || validation?.WRONG_PRICE > 0) && (
              <div className="mt-3 flex flex-col gap-1.5">
                {validation?.WRONG_PRICE > 0 && (
                  <div className="text-[10px] sm:text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-1.5 rounded-lg border border-amber-500/20">
                    <i className="fa-solid fa-triangle-exclamation text-xs shrink-0"></i>
                    {validation.WRONG_PRICE} usuario(s) indican que el precio no es correcto.
                  </div>
                )}
                {validation?.CLOSED > 0 && (
                  <div className="text-[10px] sm:text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5 bg-rose-500/10 px-2.5 py-1.5 rounded-lg border border-rose-500/20">
                    <i className="fa-solid fa-ban text-xs shrink-0"></i>
                    {validation.CLOSED} usuario(s) indican que está cerrada.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default React.memo(function StationList({
  stations,
  totalStations,
  minPrice,
  avgPrice,
  tankSize,
  getGpsUrl,
  activeFuelLabel,
  favoriteIds = [],
  onToggleFavorite,
  selectedStationId,
  onSelectStation,
  isPro = false,
  planTier = 'free',
  openSub,
  onLogExpense,
  onOpenAlert,
  alertsByStation = {},
  servicesStatus = null,
  activeServicesFilter = [],
  onClearServiceFilters,
  lastUpdate,
  dataSource,
  refuelAmount = 20,
  sortBy
}) {
  const cardRefs = useRef({});
  const detailsMapRef = useRef({});
  const historyRowsMapRef = useRef({});
  const userVotesRef = useRef({});

  const [expandedId, setExpandedId] = useState(null);
  const [historyRowsMap, setHistoryRowsMap] = useState({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [detailsMap, setDetailsMap] = useState({});
  const [loadingDetailsId, setLoadingDetailsId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const [globalValidations, setGlobalValidations] = useState({});
  const [userVotes, setUserVotes] = useState({});

  detailsMapRef.current = detailsMap;
  historyRowsMapRef.current = historyRowsMap;
  userVotesRef.current = userVotes;

  const historyFuelKey = useMemo(() => getHistoryFuelKey(activeFuelLabel), [activeFuelLabel]);
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  useEffect(() => {
    const fetchValidations = async () => {
      try {
        const res = await axios.get(`/api/validations/all`);
        setGlobalValidations(res.data);
      } catch (e) {
        console.error("Error cargando validaciones globales", e);
      }
    };

    const fetchMyVotes = async () => {
      try {
        const token = (localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
        const res = await axios.get(`/api/validations/me`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const myVotesMap = {};
        res.data.forEach(v => {
          myVotesMap[v.stationId] = v.type;
        });
        setUserVotes(myVotesMap);
      } catch (e) {
        console.error("Error cargando mis votos", e);
      }
    };

    fetchValidations();
    fetchMyVotes();
  }, []);

  const fetchHistoryForStation = useCallback(async (stationId) => {
    setLoadingHistory(true);
    try {
      const token = (localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
      const res = await axios.get(`/api/history/${stationId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const rows = Array.isArray(res.data) ? res.data : [];
      setHistoryRowsMap(prev => ({ ...prev, [stationId]: rows }));
    } catch (error) {
      if (error.response?.status !== 403) {
        console.error("Error cargando histórico", error);
      }
      setHistoryRowsMap(prev => ({ ...prev, [stationId]: [] }));
    }
    setLoadingHistory(false);
  }, []);

  const fetchDetailsForStation = useCallback(async (stationId) => {
    setLoadingDetailsId(stationId);
    try {
      const token = (localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
      const res = await axios.get(`/api/stations/${stationId}/details`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setDetailsMap(prev => ({ ...prev, [stationId]: res.data || { available: false, services: null } }));
    } catch {
      setDetailsMap(prev => ({ ...prev, [stationId]: { available: false, services: null } }));
    } finally {
      setLoadingDetailsId(prev => (prev === stationId ? null : prev));
    }
  }, []);

  useEffect(() => {
    if (isPro && expandedId && detailsMapRef.current[expandedId] === undefined) {
      fetchDetailsForStation(expandedId);
    }
    if (isPro && expandedId && historyFuelKey && historyRowsMapRef.current[expandedId] === undefined) {
      fetchHistoryForStation(expandedId);
    }
  }, [isPro, expandedId, historyFuelKey, fetchDetailsForStation, fetchHistoryForStation]);

  const toggleExpand = useCallback(async (station) => {
    setExpandedId(prev => {
      if (prev === station.id) return null;
      if (isPro && detailsMapRef.current[station.id] === undefined) {
        fetchDetailsForStation(station.id);
      }
      if (isPro && historyFuelKey && historyRowsMapRef.current[station.id] === undefined) {
        fetchHistoryForStation(station.id);
      }
      return station.id;
    });
  }, [isPro, fetchDetailsForStation, fetchHistoryForStation, historyFuelKey]);

  const listRootRef = useRef(null);
  const scrollHostRef = useRef(null);
  const [panelEl, setPanelEl] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const el = listRootRef.current;
    if (!el) return undefined;

    setPanelEl(el.closest('.dimension-panel') || null);

    let node = el.parentElement;
    let host = window;
    while (node) {
      const style = window.getComputedStyle(node);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        host = node;
        break;
      }
      node = node.parentElement;
    }
    scrollHostRef.current = host;

    let raf = 0;
    const update = () => {
      raf = 0;
      const top = host === window ? window.scrollY : host.scrollTop;
      setShowScrollTop(prev => {
        const next = top > 360;
        return prev === next ? prev : next;
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    host.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      host.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [stations.length]);

  const handleScrollToTop = useCallback((e) => {
    e.stopPropagation();
    const host = scrollHostRef.current || window;
    host.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const prevSelectedRef = useRef(selectedStationId);
  useEffect(() => {
    if (selectedStationId) {
      const index = stations.findIndex(s => s.id === selectedStationId);
      if (index !== -1 && index >= visibleCount) {
        setVisibleCount(index + 10);
      }
      const timer = setTimeout(() => {
        if (cardRefs.current[selectedStationId]) {
          cardRefs.current[selectedStationId].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 150);
      prevSelectedRef.current = selectedStationId;
      return () => clearTimeout(timer);
    } else if (prevSelectedRef.current && !selectedStationId) {
      const container = document.querySelector('.no-scrollbar');
      if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
      prevSelectedRef.current = null;
    }
  }, [selectedStationId, stations, visibleCount]);

  const handleDeselect = useCallback(() => {
    if (onSelectStation) onSelectStation(null);
  }, [onSelectStation]);

  const handleValidate = useCallback(async (stationId, type) => {
    try {
      const token = (localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
      const currentVote = userVotesRef.current[stationId];
      const isCancelling = currentVote === type;
      const targetType = isCancelling ? 'CANCEL' : type;

      await axios.post(`/api/stations/${stationId}/validate`, { type: targetType }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      setGlobalValidations(prev => {
        const stationVals = prev[stationId] || { PRICE_CORRECT: 0, WRONG_PRICE: 0, CLOSED: 0 };
        const updatedVals = { ...stationVals };

        if (currentVote && currentVote !== 'CANCEL') {
          updatedVals[currentVote] = Math.max(0, (updatedVals[currentVote] || 0) - 1);
        }
        if (!isCancelling) {
          updatedVals[type] = (updatedVals[type] || 0) + 1;
        }
        return { ...prev, [stationId]: updatedVals };
      });

      setUserVotes(prev => {
        const newVotes = { ...prev };
        if (isCancelling) {
          delete newVotes[stationId];
        } else {
          newVotes[stationId] = type;
        }
        return newVotes;
      });
    } catch (error) {
      console.error("Error enviando validación", error);
    }
  }, []);

  const registerCardRef = useCallback((id, el) => {
    if (el) cardRefs.current[id] = el;
    else delete cardRefs.current[id];
  }, []);

  const recommendedId = useMemo(() => {
    if (stations.length === 0) return null;
    const capacity = tankSize || 50;
    let bestId = null;
    let bestScore = Infinity;
    for (let i = 0; i < stations.length; i++) {
      const s = stations[i];
      if (!(s.price > 0 && typeof s.distance === 'number')) continue;
      const score = typeof s.realCost === 'number'
        ? s.realCost
        : (capacity * s.price) + ((s.distance * 2) * 0.065 * s.price);
      if (score < bestScore) {
        bestScore = score;
        bestId = s.id;
      }
    }
    return bestId;
  }, [stations, tankSize]);

  const sortedStations = useMemo(() => {
    if (!stations || stations.length === 0) return [];
    if (sortBy === 'distance' || sortBy === 'price' || sortBy === 'realCost' || !recommendedId) {
      return stations;
    }
    const rec = stations.find(s => s.id === recommendedId);
    if (!rec) return stations;
    return [rec, ...stations.filter(s => s.id !== recommendedId)];
  }, [stations, recommendedId, sortBy]);

  const priceUnit = String(activeFuelLabel || '').trim().toUpperCase() === 'GNC' ? '€/kg' : '€/L';

  if (!stations || stations.length === 0) {
    const hasServiceFilter = isPro && Array.isArray(activeServicesFilter) && activeServicesFilter.length > 0;
    return (
      <div className="mt-8 lg:mt-16 mb-auto flex flex-col items-center justify-center text-center p-8 text-slate-500 dark:text-slate-400">
        {hasServiceFilter && servicesStatus?.warming ? (
          <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mb-4"></div>
        ) : (
          <i className="fa-solid fa-gas-pump text-5xl text-slate-300 dark:text-slate-700 mb-4"></i>
        )}
        <h3 className="text-xl font-medium text-slate-800 dark:text-slate-200 mb-2">
          {hasServiceFilter && servicesStatus?.warming ? 'Indexando servicios...' : 'No hay estaciones'}
        </h3>
        <p className="text-sm">
          {hasServiceFilter && servicesStatus?.warming
            ? `Consultando servicios de la provincia (${servicesStatus.cached || 0}/${servicesStatus.total || 0}). Aparecerán en unos segundos.`
            : hasServiceFilter && servicesStatus?.unavailable
              ? 'El Geoportal de servicios no responde ahora mismo. Prueba a quitar el filtro de servicios.'
              : 'Prueba a ampliar el radio de búsqueda o cambiar los filtros.'}
        </p>
        {hasServiceFilter && onClearServiceFilters && (
          <button
            type="button"
            onClick={onClearServiceFilters}
            className="mt-4 px-4 py-2 rounded-full text-xs font-medium bg-slate-900 dark:bg-white text-white dark:text-[#14151a] hover:opacity-90 transition-opacity cursor-pointer"
          >
            Quitar filtro de servicios
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={listRootRef} className="relative flex flex-col gap-2.5 pb-14 lg:pb-12">
      <div className="flex items-center justify-between px-2 -mb-1">
        {lastUpdate ? (
          <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
            <i className="fa-regular fa-clock text-xs"></i>
            Actualizado: {lastUpdate}
          </div>
        ) : <div></div>}

        {totalStations !== undefined && totalStations > 0 && (
          <div className="text-[10px] text-slate-500 dark:text-[#a1a1aa] font-medium bg-transparent border border-black/[0.08] dark:border-white/[0.09] px-2 py-0.5 rounded-full">
            {stations.length < totalStations ? `Mostrando ${stations.length} de ` : ''}{totalStations} gasolineras
          </div>
        )}
      </div>

      {dataSource === 'preciosgasolina.es' && (
        <div className="px-2 text-[10px] text-slate-400 dark:text-slate-500 leading-snug">
          Respaldo activo · Fuente: <a href="https://preciosgasolina.es/datos/" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">Gasolina hoy (preciosgasolina.es)</a>, con datos oficiales de MITECO (CC BY 4.0).
        </div>
      )}

      {isPro && Array.isArray(activeServicesFilter) && activeServicesFilter.length > 0 && servicesStatus?.warming && (
        <div className="px-3 py-2 rounded-[14px] bg-indigo-500/[0.08] border border-indigo-500/20 flex items-center gap-2 text-[11px] text-indigo-700 dark:text-indigo-200">
          <div className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin shrink-0"></div>
          <span>Indexando servicios de la provincia ({servicesStatus.cached || 0}/{servicesStatus.total || 0})...</span>
        </div>
      )}

      {isPro && Array.isArray(activeServicesFilter) && activeServicesFilter.length > 0 && servicesStatus?.unavailable && (
        <div className="px-3 py-2 rounded-[14px] bg-amber-500/[0.08] border border-amber-500/25 flex items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
          <span>Geoportal de servicios no disponible temporalmente.</span>
          {onClearServiceFilters && (
            <button type="button" onClick={onClearServiceFilters} className="underline font-medium shrink-0 cursor-pointer">
              Quitar filtro
            </button>
          )}
        </div>
      )}

      {sortedStations.slice(0, visibleCount).map((s, idx) => (
        <StationCard
          key={s.id}
          s={s}
          idx={idx}
          minPrice={minPrice}
          avgPrice={avgPrice}
          tankSize={tankSize}
          refuelAmount={refuelAmount}
          sortBy={sortBy}
          activeFuelLabel={activeFuelLabel}
          priceUnit={priceUnit}
          historyFuelKey={historyFuelKey}
          isRecommended={s.id === recommendedId}
          isExpanded={expandedId === s.id}
          isFav={favoriteSet.has(s.id)}
          isSelected={s.id === selectedStationId}
          isPro={isPro}
          planTier={planTier}
          openSub={openSub}
          onLogExpense={onLogExpense}
          onOpenAlert={onOpenAlert}
          stationAlert={alertsByStation[s.id] || null}
          validation={globalValidations[s.id]}
          userVote={userVotes[s.id]}
          details={detailsMap[s.id]}
          isLoadingDetails={loadingDetailsId === s.id}
          historyRows={historyRowsMap[s.id]}
          loadingHistory={expandedId === s.id && loadingHistory}
          getGpsUrl={getGpsUrl}
          onSelectStation={onSelectStation}
          onDeselect={handleDeselect}
          onToggleFavorite={onToggleFavorite}
          onToggleExpand={toggleExpand}
          onRetryDetails={fetchDetailsForStation}
          onValidate={handleValidate}
          registerCardRef={registerCardRef}
        />
      ))}

      {visibleCount < stations.length && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setVisibleCount(v => v + 10); }}
          className="w-full py-2.5 bg-transparent border border-black/10 dark:border-[rgba(229,229,229,0.18)] text-slate-700 dark:text-[#ededed] text-[13px] font-medium rounded-full mt-2 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          Mostrar más gasolineras
        </button>
      )}

      {/* Botón flotante volver arriba (anclado al panel de lista sin solapar nunca "Mostrar más") */}
      {panelEl && createPortal(
        <div
          className={`absolute right-4 bottom-[86px] lg:bottom-4 z-40 pointer-events-none transition-[opacity,transform] duration-200 will-change-transform ${
            showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={handleScrollToTop}
            tabIndex={showScrollTop ? 0 : -1}
            aria-hidden={!showScrollTop}
            aria-label="Volver arriba"
            style={{
              backdropFilter: 'blur(12px) saturate(160%)',
              WebkitBackdropFilter: 'blur(12px) saturate(160%)',
            }}
            className={`!h-8 !px-3.5 !text-[12px] !font-semibold !gap-1.5 !bg-white/92 dark:!bg-[#1c1d26]/92 !border !border-black/12 dark:!border-white/18 !text-slate-900 dark:!text-white !shadow-[0_10px_24px_-8px_rgba(0,0,0,0.28)] dark:!shadow-[0_12px_28px_-8px_rgba(0,0,0,0.7)] ${
              showScrollTop ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <i className="fa-solid fa-arrow-up text-[10px]" aria-hidden="true"></i>
            <span>Arriba</span>
          </Button>
        </div>,
        panelEl
      )}
    </div>
  );
});
