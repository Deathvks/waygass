import React, { useRef, useEffect } from 'react';
import { Button } from 'glisse';

function UpgradePass3D({ target, title, desc, cta, onClick }) {
  const isFleet = target === 'fleet';
  const cardRef = useRef(null);
  const sheenRef = useRef(null);
  const emblemRef = useRef(null);
  const ctaRef = useRef(null);
  const stateRef = useRef({
    rx: 0,
    ry: 0,
    trx: 0,
    try: 0,
    sx: -60,
    tsx: -60,
    so: 0,
    tso: 0,
    raf: 0,
    finePointer: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fine = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
    s.finePointer = Boolean(fine && !reduced);

    return () => {
      if (s.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
    };
  }, []);

  const tick = () => {
    const s = stateRef.current;
    const ease = 0.12;
    s.rx += (s.trx - s.rx) * ease;
    s.ry += (s.try - s.ry) * ease;
    s.sx += (s.tsx - s.sx) * ease;
    s.so += (s.tso - s.so) * ease;

    if (cardRef.current) {
      cardRef.current.style.transform = `perspective(820px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateZ(0)`;
    }
    if (sheenRef.current) {
      sheenRef.current.style.transform = `translate3d(${s.sx.toFixed(1)}%, 0, 0) skewX(-18deg)`;
      sheenRef.current.style.opacity = s.so.toFixed(3);
    }
    if (emblemRef.current) {
      emblemRef.current.style.transform = `translate3d(${(s.ry * 0.55).toFixed(2)}px, ${(-s.rx * 0.55).toFixed(2)}px, 24px)`;
    }
    if (ctaRef.current) {
      ctaRef.current.style.transform = `translate3d(${(s.ry * 0.35).toFixed(2)}px, ${(-s.rx * 0.35).toFixed(2)}px, 18px)`;
    }

    const done =
      Math.abs(s.trx - s.rx) < 0.03 &&
      Math.abs(s.try - s.ry) < 0.03 &&
      Math.abs(s.tsx - s.sx) < 0.15 &&
      Math.abs(s.tso - s.so) < 0.01;

    if (done) {
      s.raf = 0;
      if (s.trx === 0 && s.try === 0 && cardRef.current) {
        cardRef.current.style.transform = 'perspective(820px) rotateX(0deg) rotateY(0deg) translateZ(0)';
      }
      if (s.tso === 0 && sheenRef.current) {
        sheenRef.current.style.opacity = '0';
      }
      return;
    }

    s.raf = requestAnimationFrame(tick);
  };

  const ensureRaf = () => {
    const s = stateRef.current;
    if (!s.raf) s.raf = requestAnimationFrame(tick);
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.finePointer || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    s.try = (px - 0.5) * 14;
    s.trx = (0.5 - py) * 11;
    s.tsx = px * 170 - 35;
    s.tso = 1;
    ensureRaf();
  };

  const handlePointerLeave = () => {
    const s = stateRef.current;
    s.trx = 0;
    s.try = 0;
    s.tsx = -60;
    s.tso = 0;
    ensureRaf();
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative"
      style={{ perspective: '820px' }}
    >
      <div
        ref={cardRef}
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform',
          background: isFleet
            ? 'linear-gradient(138deg, #2b2110 0%, #13110e 52%, #2c200d 100%)'
            : 'linear-gradient(138deg, #1d193a 0%, #10111a 52%, #1d183b 100%)',
          boxShadow: isFleet
            ? '0 14px 30px -14px rgba(180,120,25,0.45), inset 0 1px 0 rgba(252,211,77,0.38)'
            : '0 14px 30px -14px rgba(107,98,242,0.5), inset 0 1px 0 rgba(165,160,255,0.38)',
        }}
        className={`relative w-full rounded-[22px] p-4 text-left border overflow-visible cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 ${
          isFleet
            ? 'border-amber-300/25 focus-visible:ring-amber-400/60'
            : 'border-indigo-300/25 focus-visible:ring-indigo-400/60'
        }`}
      >
        {/* Clipped decorative layers (edge sheen + moving specular beam) */}
        <div className="absolute inset-0 rounded-[22px] overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute top-0 inset-x-0 h-[1.5px]"
            style={{
              background: isFleet
                ? 'linear-gradient(90deg, transparent 8%, rgba(252,211,77,0.9) 50%, transparent 92%)'
                : 'linear-gradient(90deg, transparent 8%, rgba(165,160,255,0.95) 50%, transparent 92%)',
            }}
          />
          <div
            className="absolute -top-10 -right-8 w-36 h-36 rounded-full"
            style={{
              background: isFleet
                ? 'radial-gradient(circle, rgba(245,180,75,0.28) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(107,98,242,0.36) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute -bottom-12 -left-8 w-36 h-36 rounded-full"
            style={{
              background: isFleet
                ? 'radial-gradient(circle, rgba(217,119,6,0.16) 0%, transparent 72%)'
                : 'radial-gradient(circle, rgba(52,211,153,0.14) 0%, transparent 72%)',
            }}
          />
          <div
            ref={sheenRef}
            className="absolute inset-y-[-20%] w-[52%] will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(-60%, 0, 0) skewX(-18deg)',
              background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 50%, transparent 100%)',
            }}
          />
        </div>

        {/* Content row */}
        <div className="relative flex items-center gap-3.5" style={{ transformStyle: 'preserve-3d' }}>
          {/* Layered 3D Metallic Emblem */}
          <div
            ref={emblemRef}
            className="relative w-12 h-12 shrink-0 will-change-transform"
            style={{ transform: 'translate3d(0, 0, 24px)', transformStyle: 'preserve-3d' }}
            aria-hidden="true"
          >
            <div
              className="absolute inset-0 rounded-[15px] rotate-[-8deg] opacity-60"
              style={{
                background: isFleet
                  ? 'linear-gradient(145deg, rgba(252,211,77,0.35), rgba(120,75,10,0.2))'
                  : 'linear-gradient(145deg, rgba(129,122,255,0.4), rgba(52,211,153,0.18))',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            />
            <div
              className="absolute inset-0 rounded-[15px] flex items-center justify-center border border-white/30"
              style={{
                background: isFleet
                  ? 'linear-gradient(145deg, #f5b947 0%, #9a6310 100%)'
                  : 'linear-gradient(145deg, #7c73ff 0%, #3d35a3 100%)',
                boxShadow: 'inset 0 1.5px 1px rgba(255,255,255,0.45), 0 8px 16px -6px rgba(0,0,0,0.55)',
              }}
            >
              <i
                className={`fa-solid ${isFleet ? 'fa-route' : 'fa-crown'} text-[18px] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]`}
              ></i>
            </div>
          </div>

          {/* Untruncated crisp copy */}
          <div className="min-w-0 flex-1" style={{ transform: 'translateZ(12px)' }}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-[14.5px] font-semibold text-white tracking-[-0.015em] leading-snug">
                {title}
              </span>
              <span
                className={`font-mono text-[8.5px] font-semibold uppercase tracking-[0.1em] px-1.5 py-0.5 rounded-full border leading-none ${
                  isFleet
                    ? 'bg-amber-400/20 text-amber-200 border-amber-300/35'
                    : 'bg-indigo-400/20 text-indigo-200 border-indigo-300/35'
                }`}
              >
                {isFleet ? 'Flota' : 'Pro'}
              </span>
            </div>
            <p className="text-[11.5px] text-white/75 leading-relaxed mt-1">
              {desc}
            </p>
          </div>
        </div>

        {/* Bottom action bar (full width, clean separation, lifted in 3D) */}
        <div
          ref={ctaRef}
          className="relative mt-3.5 pt-3 border-t border-white/[0.1] flex items-center justify-between gap-2 will-change-transform"
          style={{ transform: 'translate3d(0, 0, 18px)' }}
        >
          <span className="text-[10.5px] text-white/55 font-medium">
            {isFleet ? 'Control total para equipos y viajes' : 'Desbloquea todo el potencial de WayGass'}
          </span>
          <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#111217] text-[11.5px] font-semibold shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]">
            <span>{cta}</span>
            <i className="fa-solid fa-arrow-right text-[9.5px]" aria-hidden="true"></i>
          </span>
        </div>
      </div>
    </div>
  );
}

const TIER_STYLES = {
  free: {
    label: 'Plan Gratis',
    badge: 'Gratis',
    pill: 'bg-black/[0.05] dark:bg-white/[0.08] text-slate-600 dark:text-[#c7c9d1] border-black/[0.08] dark:border-white/[0.1]',
    avatarStyle: { background: 'linear-gradient(145deg, #272935 0%, #14151b 100%)' },
    avatarRing: 'ring-black/[0.08] dark:ring-white/[0.14]',
    upgradeIconWrap: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300',
    upgradeBorder: 'border-indigo-500/20 dark:border-indigo-400/25',
    upgradeTitle: 'Pásate a WayGass Pro',
    upgradeDesc: 'Alertas, servicios, descuentos y favoritas ilimitadas.',
    upgradeCta: 'Ver Pro',
    upgradeTarget: 'pro',
  },
  pro: {
    label: 'Plan Pro',
    badge: 'Pro',
    pill: 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 border-indigo-500/20 dark:border-indigo-400/30',
    avatarStyle: { background: 'linear-gradient(145deg, #5e56e8 0%, #2f2a7a 100%)' },
    avatarRing: 'ring-indigo-500/25 dark:ring-indigo-400/35',
    upgradeIconWrap: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
    upgradeBorder: 'border-amber-500/25 dark:border-amber-400/25',
    upgradeTitle: 'Pásate al plan Flota',
    upgradeDesc: 'Hasta 10 vehículos, comparador en ruta y CSV/PDF.',
    upgradeCta: 'Ver Flota',
    upgradeTarget: 'fleet',
  },
  fleet: {
    label: 'Plan Flota',
    badge: 'Flota',
    pill: 'bg-amber-500/12 dark:bg-amber-400/18 text-amber-800 dark:text-amber-200 border-amber-500/25 dark:border-amber-300/30',
    avatarStyle: { background: 'linear-gradient(145deg, #cf9430 0%, #6f4b10 100%)' },
    avatarRing: 'ring-amber-500/30 dark:ring-amber-300/35',
  },
};

export default function ProfileModal({
  isOpen,
  onClose,
  user,
  planTier,
  onLogout,
  openSub,
  openSettings,
  openGarage,
  openFleet,
  openAlerts,
  favoriteCount = 0,
  garageCount = 0,
  activeCarName = '',
  alertsCount = 0,
  triggeredAlertsCount = 0,
}) {
  if (!isOpen || !user) return null;

  const resolvedTier =
    planTier ||
    (user.subscription === 'fleet'
      ? 'fleet'
      : user.subscription === 'pro' || user.subscription === 'premium' || user.isPro
        ? 'pro'
        : 'free');
  const isPro = resolvedTier === 'pro' || resolvedTier === 'fleet';
  const tier = TIER_STYLES[resolvedTier] || TIER_STYLES.free;
  const maxVehicles = resolvedTier === 'fleet' ? 10 : resolvedTier === 'pro' ? 3 : 1;

  const firstInitial = (user.name || '?').trim().charAt(0).toUpperCase();
  const secondInitial = (user.lastName || '').trim().charAt(0).toUpperCase();
  const initials = `${firstInitial}${secondInitial}`;
  const fullName = [user.name, user.lastName].filter(Boolean).join(' ') || 'Conductor WayGass';

  const menuRows = [
    openGarage && {
      key: 'garage',
      icon: 'fa-car-side',
      iconWrap: 'bg-slate-900/[0.06] dark:bg-white/[0.08] text-slate-800 dark:text-white',
      title: 'Mi Garaje',
      subtitle: activeCarName
        ? `${activeCarName} · ${garageCount}/${maxVehicles} plaza${maxVehicles === 1 ? '' : 's'}`
        : `${garageCount}/${maxVehicles} vehículo${maxVehicles === 1 ? '' : 's'} configurado${maxVehicles === 1 ? '' : 's'}`,
      onClick: () => { onClose(); openGarage(); },
    },
    openAlerts && {
      key: 'alerts',
      icon: 'fa-bell',
      iconWrap: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300',
      title: 'Alertas de precio',
      subtitle: !isPro
        ? 'Avisos automáticos cuando baje el precio'
        : triggeredAlertsCount > 0
          ? `${triggeredAlertsCount} objetivo${triggeredAlertsCount === 1 ? '' : 's'} alcanzado${triggeredAlertsCount === 1 ? '' : 's'}`
          : alertsCount > 0
            ? `${alertsCount} alerta${alertsCount === 1 ? '' : 's'} guardada${alertsCount === 1 ? '' : 's'}`
            : 'Crea alertas en tus favoritas',
      lockBadge: !isPro ? 'PRO' : null,
      lockClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25',
      pulseDot: isPro && triggeredAlertsCount > 0,
      onClick: () => { onClose(); openAlerts(); },
    },
    openFleet && {
      key: 'fleet',
      icon: 'fa-route',
      iconWrap: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
      title: 'Flota & En ruta',
      subtitle: 'Comparador OSRM y exportación CSV/PDF',
      lockBadge: resolvedTier !== 'fleet' ? 'FLOTA' : null,
      lockClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
      onClick: () => { onClose(); openFleet(); },
    },
    {
      key: 'settings',
      icon: 'fa-gear',
      iconWrap: 'bg-black/[0.05] dark:bg-white/[0.08] text-slate-600 dark:text-[#d4d4d8]',
      title: 'Ajustes de la app',
      subtitle: 'Tema, tarjetas de descuento y GPS',
      onClick: () => { onClose(); openSettings(); },
    },
  ].filter(Boolean);

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity" onClick={onClose} />

      <div
        style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
        className="relative w-full sm:max-w-[400px] bg-[#f5f5f7] dark:bg-[#14151a] rounded-t-[28px] sm:rounded-[28px] border-t sm:border border-black/10 dark:border-white/[0.1] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="dimension-violet-line shrink-0" />

        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <span className="w-9 h-1 rounded-full bg-black/15 dark:bg-white/20" aria-hidden="true" />
        </div>

        <div className="p-5 pt-4 space-y-4">
          {/* Identity Header (adapts cleanly to light & dark modes) */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="relative shrink-0">
                <div
                  className={`w-14 h-14 rounded-full ring-1 ${tier.avatarRing} flex items-center justify-center shadow-sm`}
                  style={tier.avatarStyle}
                >
                  <span className="font-display text-[19px] font-medium tracking-[-0.02em] text-white leading-none select-none">
                    {initials}
                  </span>
                </div>
                {isPro && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-400 ring-2 ring-[#f5f5f7] dark:ring-[#14151a] flex items-center justify-center shadow-sm">
                    <i className="fa-solid fa-crown text-[8.5px] text-[#1a1406]" aria-hidden="true"></i>
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-display text-[17px] font-semibold text-slate-900 dark:text-[#f4f4f5] tracking-[-0.02em] leading-snug truncate">
                  {fullName}
                </h3>
                <p className="text-[12.5px] text-slate-500 dark:text-[#8e8f98] truncate leading-snug">
                  {user.email}
                </p>
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border leading-tight ${tier.pill}`}>
                    {isPro && <i className="fa-solid fa-crown text-[8px]" aria-hidden="true"></i>}
                    {tier.label}
                  </span>
                  {user.role === 'admin' && (
                    <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-300 border border-rose-500/20 leading-tight">
                      Admin
                    </span>
                  )}
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={onClose}
              className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
              aria-label="Cerrar perfil"
              title="Cerrar perfil"
              icon={<i className="fa-solid fa-xmark text-xs"></i>}
            />
          </div>

          {/* Unified Hairline Metrics Strip */}
          <div className="rounded-[20px] bg-white dark:bg-[#1a1c24] border border-black/[0.06] dark:border-white/[0.08] grid grid-cols-3 divide-x divide-black/[0.06] dark:divide-white/[0.08] overflow-hidden">
            <div className="py-3 px-2 flex flex-col items-center justify-center text-center">
              <div className="h-[22px] flex items-center justify-center font-display text-[16px] font-semibold text-slate-900 dark:text-[#f4f4f5] tabular-nums leading-none">
                {favoriteCount}
                {!isPro && (
                  <span className="text-[11.5px] font-normal text-slate-400 dark:text-[#6e717c] ml-0.5">/3</span>
                )}
              </div>
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-[#8e8f98] mt-1 leading-none">
                Favoritas
              </span>
            </div>

            <button
              type="button"
              onClick={openGarage ? () => { onClose(); openGarage(); } : undefined}
              className={`py-3 px-2 flex flex-col items-center justify-center text-center transition-colors ${openGarage ? 'hover:bg-black/[0.025] dark:hover:bg-white/[0.04] cursor-pointer' : ''}`}
            >
              <div className="h-[22px] flex items-center justify-center font-display text-[16px] font-semibold text-slate-900 dark:text-[#f4f4f5] tabular-nums leading-none">
                {garageCount}
                <span className="text-[11.5px] font-normal text-slate-400 dark:text-[#6e717c] ml-0.5">/{maxVehicles}</span>
              </div>
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-[#8e8f98] mt-1 leading-none">
                Garaje
              </span>
            </button>

            <button
              type="button"
              onClick={openAlerts ? () => { onClose(); openAlerts(); } : undefined}
              className={`py-3 px-2 flex flex-col items-center justify-center text-center transition-colors ${openAlerts ? 'hover:bg-black/[0.025] dark:hover:bg-white/[0.04] cursor-pointer' : ''}`}
            >
              <div className="h-[22px] flex items-center justify-center gap-1.5 font-display text-[16px] font-semibold text-slate-900 dark:text-[#f4f4f5] tabular-nums leading-none">
                {isPro ? (
                  <>
                    <span>{alertsCount}</span>
                    {triggeredAlertsCount > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    )}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-[#787b86]">
                    <i className="fa-solid fa-lock text-[9.5px]" aria-hidden="true"></i>
                    Pro
                  </span>
                )}
              </div>
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-[#8e8f98] mt-1 leading-none">
                Alertas
              </span>
            </button>
          </div>

          {/* 3D Upgrade Pass Card (hidden for Fleet) */}
          {resolvedTier !== 'fleet' && (
            <UpgradePass3D
              target={tier.upgradeTarget}
              title={tier.upgradeTitle}
              desc={tier.upgradeDesc}
              cta={tier.upgradeCta}
              onClick={() => {
                onClose();
                openSub(tier.upgradeTarget);
              }}
            />
          )}

          {/* Grouped Navigation Menu */}
          <div className="rounded-[20px] bg-white dark:bg-[#1a1c24] border border-black/[0.06] dark:border-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.07] overflow-hidden">
            {menuRows.map((row) => (
              <button
                key={row.key}
                type="button"
                onClick={row.onClick}
                className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors cursor-pointer group"
              >
                <div className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 ${row.iconWrap}`}>
                  <i className={`fa-solid ${row.icon} text-[13px]`} aria-hidden="true"></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-medium text-slate-900 dark:text-[#f4f4f5] flex items-center gap-1.5 leading-tight">
                    <span>{row.title}</span>
                    {row.pulseDot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                    )}
                    {row.lockBadge && (
                      <span className={`text-[8.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border inline-flex items-center gap-1 ${row.lockClass}`}>
                        <i className="fa-solid fa-lock text-[7px]" aria-hidden="true"></i>
                        {row.lockBadge}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8e8f98] truncate mt-0.5 leading-tight">
                    {row.subtitle}
                  </div>
                </div>
                <i className="fa-solid fa-chevron-right text-[10px] text-slate-300 dark:text-[#525563] group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true"></i>
              </button>
            ))}
          </div>

          {/* Footer Logout */}
          <button
            type="button"
            onClick={() => { onClose(); onLogout(); }}
            className="w-full py-2.5 rounded-full text-[12.5px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/[0.07] hover:bg-rose-500/[0.13] border border-rose-500/15 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <i className="fa-solid fa-arrow-right-from-bracket text-[11px]" aria-hidden="true"></i>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  );
}
