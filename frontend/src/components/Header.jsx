import React, { useState, useRef, useEffect } from 'react';
import { Button } from 'glisse';

export default React.memo(function Header({ isPro, planTier = 'free', openSettings, openSub, openGarage, openFleet, openAlerts, triggeredAlertsCount = 0, user, openProfile, openSecurity }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Cerrar el menú al hacer clic fuera o pulsar Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="flex items-center justify-between w-full relative">
      {/* Izquierda: Logotipo y Marca */}
      <div className="flex items-center gap-2">
        <a href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-[10px] bg-slate-900 dark:bg-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <i className="fa-solid fa-gas-pump text-white dark:text-[#0a0a0a] text-xs"></i>
          </div>
          <span className="font-display text-lg sm:text-xl font-medium tracking-[-0.03em] text-slate-900 dark:text-[#ededed] leading-none">
            Way<span className="text-slate-500 dark:text-[#c2c2c2]">Gass</span>
          </span>
        </a>

        {isPro && (
          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm shrink-0 ${
            planTier === 'fleet'
              ? 'bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950'
              : 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 border border-indigo-500/35'
          }`}>
            <i className="fa-solid fa-crown text-[8px]"></i>
            {planTier === 'fleet' ? 'FLOTA' : 'PRO'}
          </span>
        )}
      </div>

      {/* Derecha: Acciones Compactas y Menú */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Botón PRO destacado solo si no es PRO */}
        {!isPro && (
          <Button
            type="button"
            variant="glass"
            size="sm"
            tint="#d97706"
            onClick={openSub}
            className="!h-8 !px-2.5 !text-[11px] !font-semibold !gap-1 shrink-0"
            title="Hazte PRO"
          >
            <i className="fa-solid fa-crown text-[9px] text-amber-500"></i>
            <span className="text-amber-700 dark:text-amber-400">PRO</span>
          </Button>
        )}

        {/* Perfil de Usuario */}
        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={openProfile}
          className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
          aria-label={user?.name ? `Perfil de ${user.name}` : "Mi Perfil"}
          title={user?.name ? `Perfil de ${user.name}` : "Mi Perfil"}
          icon={
            user?.name
              ? <span className="font-medium text-xs leading-none">{user.name.charAt(0).toUpperCase()}</span>
              : <i className="fa-regular fa-user text-[11px]"></i>
          }
        />

        {/* Ajustes de la App */}
        <Button
          type="button"
          variant="glass"
          size="sm"
          onClick={openSettings}
          className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
          aria-label="Ajustes de la aplicación"
          title="Ajustes de la aplicación"
          icon={<i className="fa-solid fa-gear text-xs"></i>}
        />

        {/* Menú Desplegable con Provincias, Blog y Enlaces */}
        <div className="relative" ref={menuRef}>
          <Button
            type="button"
            variant={menuOpen ? 'filled' : 'glass'}
            size="sm"
            onClick={() => setMenuOpen(!menuOpen)}
            className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
            aria-label="Más opciones y navegación"
            title="Más opciones y navegación"
            aria-expanded={menuOpen}
            icon={<i className="fa-solid fa-ellipsis-vertical text-xs"></i>}
          />

          {/* Popover desplegable con estilo limpio */}
          {menuOpen && (
            <div className="absolute right-0 top-10 w-60 rounded-[20px] bg-white dark:bg-[#16171c] border border-black/10 dark:border-white/[0.1] shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-white/5 mb-1">
                Navegación WayGass
              </div>

              {openGarage && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openGarage();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-300 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <i className="fa-solid fa-car text-xs"></i>
                  </div>
                  <div>
                    <div className="leading-tight">Mi Garaje</div>
                    <div className="text-[10px] text-slate-400 font-normal">Vehículos y tamaño de depósito</div>
                  </div>
                </button>
              )}

              {openAlerts && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openAlerts();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-300 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform relative">
                    <i className="fa-solid fa-bell text-xs"></i>
                    {triggeredAlertsCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-bold flex items-center justify-center">
                        {triggeredAlertsCount > 9 ? '9+' : triggeredAlertsCount}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="leading-tight flex items-center gap-1.5">
                      <span>Alertas de precio</span>
                      {!isPro && (
                        <span className="text-[8px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-0.5">
                          <i className="fa-solid fa-lock text-[7px]"></i>
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-normal">
                      {triggeredAlertsCount > 0 ? `${triggeredAlertsCount} objetivo${triggeredAlertsCount === 1 ? '' : 's'} alcanzado${triggeredAlertsCount === 1 ? '' : 's'}` : 'Avisos cuando baje el precio'}
                    </div>
                  </div>
                </button>
              )}

              {openFleet && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openFleet();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <i className="fa-solid fa-route text-xs"></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="leading-tight flex items-center gap-1.5">
                      <span>Flota & En ruta</span>
                      {planTier !== 'fleet' && (
                        <span className="text-[8px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 inline-flex items-center gap-0.5">
                          <i className="fa-solid fa-lock text-[7px]"></i>
                          FLOTA
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-normal">Ruta, tickets CSV/PDF y soporte</div>
                  </div>
                </button>
              )}

              <a 
                href="/gasolineras"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 group"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <i className="fa-solid fa-map-location-dot text-xs"></i>
                </div>
                <div>
                  <div className="leading-tight">Provincias de España</div>
                  <div className="text-[10px] text-slate-400 font-normal">Directorio de gasolineras</div>
                </div>
              </a>

              <a 
                href="/blog"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 group"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <i className="fa-solid fa-newspaper text-xs"></i>
                </div>
                <div>
                  <div className="leading-tight">Blog & Guías</div>
                  <div className="text-[10px] text-slate-400 font-normal">Ahorro y actualidad motor</div>
                </div>
              </a>

              <a 
                href="/sobre-nosotros"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <i className="fa-solid fa-circle-info text-xs"></i>
                </div>
                <div>
                  <div className="leading-tight">Sobre Nosotros & FAQ</div>
                  <div className="text-[10px] text-slate-400 font-normal">Metodología MITECO y dudas</div>
                </div>
              </a>

              {user?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openSecurity();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition text-xs font-bold text-slate-700 dark:text-slate-200 text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <i className="fa-solid fa-shield-halved text-xs"></i>
                  </div>
                  <div>
                    <div className="leading-tight">Ciberseguridad & Admin</div>
                    <div className="text-[10px] text-slate-400 font-normal">Panel de control del sistema</div>
                  </div>
                </button>
              )}

              {!isPro && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openSub();
                  }}
                  className="w-full mt-1 flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-yellow-500/10 hover:from-amber-500/20 hover:to-yellow-500/20 border border-amber-500/20 text-xs font-bold text-amber-800 dark:text-amber-300 text-left transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <i className="fa-solid fa-crown text-xs"></i>
                  </div>
                  <div>
                    <div className="leading-tight">Hazte WayGass PRO</div>
                    <div className="text-[10px] text-amber-600/80 dark:text-amber-400/80 font-normal">Desbloquea todas las funciones</div>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
