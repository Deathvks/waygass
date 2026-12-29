import React from 'react';
import { Button } from 'glisse';

const TIER_STYLES = {
  free: {
    label: 'Gratis',
    badge: 'FREE',
    topLine: 'linear-gradient(90deg, transparent 8%, rgba(226,232,240,0.65) 50%, transparent 92%)',
    glow: 'rgba(148,163,184,0.2)',
    pill: 'bg-white/10 text-white/85 border-white/20',
    avatarBg: 'linear-gradient(145deg, #2d3140 0%, #151720 100%)',
    upgradeTitle: 'Pásate a WayGass Pro',
    upgradeDesc: 'Alertas, servicios, descuentos y favoritas ilimitadas.',
    upgradeCta: 'Ver Pro',
    upgradeTarget: 'pro',
  },
  pro: {
    label: 'Pro',
    badge: 'PRO',
    topLine: 'linear-gradient(90deg, transparent 8%, rgba(129,122,255,0.95) 50%, transparent 92%)',
    glow: 'rgba(107,98,242,0.34)',
    pill: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/35',
    avatarBg: 'linear-gradient(145deg, #4b46b5 0%, #1e1d4a 100%)',
    upgradeTitle: 'Pásate al plan Flota',
    upgradeDesc: 'Hasta 10 vehículos, comparador en ruta y CSV/PDF.',
    upgradeCta: 'Ver Flota',
    upgradeTarget: 'fleet',
  },
  fleet: {
    label: 'Flota',
    badge: 'FLOTA',
    topLine: 'linear-gradient(90deg, transparent 8%, rgba(245,196,105,0.95) 50%, transparent 92%)',
    glow: 'rgba(245,180,75,0.26)',
    pill: 'bg-amber-400/18 text-amber-200 border-amber-300/35',
    avatarBg: 'linear-gradient(145deg, #b58429 0%, #3d2c0e 100%)',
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
      <div className="absolute inset-0 bg-black/65 transition-opacity" onClick={onClose} />

      <div
        style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
        className="relative w-full sm:max-w-[400px] bg-[#f5f5f7] dark:bg-[#111218] rounded-t-[28px] sm:rounded-[28px] border-t sm:border border-black/10 dark:border-white/[0.11] p-4 sm:p-5 overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 space-y-3.5"
      >
        {/* Obsidian Member Header Card */}
        <div
          className="relative rounded-[22px] p-4 text-white border border-white/[0.12] overflow-hidden"
          style={{
            background: 'linear-gradient(148deg, #1b1d28 0%, #0e0f15 56%, #141620 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
            style={{ background: tier.topLine }}
          />
          <div
            aria-hidden="true"
            className="absolute -top-12 -right-8 w-44 h-44 rounded-full pointer-events-none"
            style={{ background: `radial-gradient(circle, ${tier.glow} 0%, transparent 72%)` }}
          />

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Crisp Metallic Squircle Avatar */}
              <div
                className="relative w-13 h-13 rounded-[16px] border border-white/20 flex items-center justify-center shrink-0 shadow-lg"
                style={{ background: tier.avatarBg }}
              >
                <span className="font-display text-lg font-medium tracking-[-0.02em] text-white">
                  {initials}
                </span>
                {isPro && (
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#111218] border border-white/20 flex items-center justify-center">
                    <i className="fa-solid fa-crown text-[8px] text-amber-300" aria-hidden="true"></i>
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`font-mono text-[8.5px] font-semibold tracking-[0.1em] uppercase px-2 py-0.5 rounded-full border ${tier.pill}`}>
                    {tier.badge}
                  </span>
                  {user.role === 'admin' && (
                    <span className="font-mono text-[8.5px] font-semibold tracking-[0.08em] uppercase px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30">
                      ADMIN
                    </span>
                  )}
                </div>
                <h3 className="font-display text-[16px] font-medium text-white truncate tracking-[-0.02em] mt-1 leading-tight">
                  {fullName}
                </h3>
                <p className="text-[11.5px] text-white/55 truncate mt-0.5">
                  {user.email}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={onClose}
              className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
              style={{
                '--lg-foreground': '#ffffff',
                '--lg-glass': 'rgba(255,255,255,0.1)',
                '--lg-field-glass': 'rgba(255,255,255,0.1)',
                '--lg-field-outline': 'rgba(255,255,255,0.16)',
              }}
              aria-label="Cerrar perfil"
              title="Cerrar perfil"
              icon={<i className="fa-solid fa-xmark text-xs"></i>}
            />
          </div>

          {/* Live Account Summary Strip */}
          <div className="relative mt-4 pt-3 border-t border-white/[0.09] grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[12px] py-1.5 bg-white/[0.04]">
              <div className="font-display text-[15px] font-medium text-white tabular-nums leading-tight">
                {favoriteCount}{!isPro ? <span className="text-[10.5px] text-white/45">/3</span> : null}
              </div>
              <div className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-white/45 mt-0.5">Favoritas</div>
            </div>
            <div className="rounded-[12px] py-1.5 bg-white/[0.04]">
              <div className="font-display text-[15px] font-medium text-white tabular-nums leading-tight">
                {garageCount}<span className="text-[10.5px] text-white/45">/{maxVehicles}</span>
              </div>
              <div className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-white/45 mt-0.5">Garaje</div>
            </div>
            <div className="rounded-[12px] py-1.5 bg-white/[0.04]">
              <div className="font-display text-[15px] font-medium text-white tabular-nums leading-tight inline-flex items-center gap-1">
                {isPro ? alertsCount : '—'}
                {isPro && triggeredAlertsCount > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </div>
              <div className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-white/45 mt-0.5">Alertas</div>
            </div>
          </div>
        </div>

        {/* Plan Upgrade Strip (hidden for Fleet) */}
        {resolvedTier !== 'fleet' && (
          <div className="rounded-[18px] px-3.5 py-3 bg-white dark:bg-[#191b23] border border-black/[0.07] dark:border-white/[0.09] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium text-slate-900 dark:text-[#f4f4f5] flex items-center gap-1.5">
                <i className="fa-solid fa-crown text-[10px] text-amber-500"></i>
                <span className="truncate">{tier.upgradeTitle}</span>
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-[#8e8f98] truncate mt-0.5">
                {tier.upgradeDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => { onClose(); openSub(tier.upgradeTarget); }}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#111217] text-[11px] font-semibold hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer"
            >
              {tier.upgradeCta}
            </button>
          </div>
        )}

        {/* Grouped Navigation Menu (iOS / Linear style) */}
        <div className="rounded-[20px] bg-white dark:bg-[#191b23] border border-black/[0.07] dark:border-white/[0.09] divide-y divide-black/[0.05] dark:divide-white/[0.07] overflow-hidden">
          {menuRows.map((row) => (
            <button
              key={row.key}
              type="button"
              onClick={row.onClick}
              className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors cursor-pointer group"
            >
              <div className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 ${row.iconWrap}`}>
                <i className={`fa-solid ${row.icon} text-[13px]`}></i>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-medium text-slate-900 dark:text-[#f4f4f5] flex items-center gap-1.5 leading-tight">
                  <span>{row.title}</span>
                  {row.pulseDot && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  )}
                  {row.lockBadge && (
                    <span className={`text-[8.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border inline-flex items-center gap-1 ${row.lockClass}`}>
                      <i className="fa-solid fa-lock text-[7px]"></i>
                      {row.lockBadge}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-[#8e8f98] truncate mt-0.5">
                  {row.subtitle}
                </div>
              </div>
              <i className="fa-solid fa-chevron-right text-[10px] text-slate-300 dark:text-[#525563] group-hover:translate-x-0.5 transition-transform shrink-0"></i>
            </button>
          ))}
        </div>

        {/* Footer Logout */}
        <button
          type="button"
          onClick={() => { onClose(); onLogout(); }}
          className="w-full py-2.5 rounded-full text-[12.5px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/[0.08] hover:bg-rose-500/[0.14] border border-rose-500/15 transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <i className="fa-solid fa-arrow-right-from-bracket text-[11px]"></i>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );
}
