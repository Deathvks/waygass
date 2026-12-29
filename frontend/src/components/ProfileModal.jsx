import React from 'react';
import { Button } from 'glisse';

export default function ProfileModal({ isOpen, onClose, user, planTier, onLogout, openSub, openSettings, openGarage, openFleet, openAlerts }) {
 if (!isOpen || !user) return null;

 const resolvedTier = planTier || (user.subscription === 'fleet' ? 'fleet' : (user.subscription === 'pro' || user.subscription === 'premium' || user.isPro) ? 'pro' : 'free');
 const isPro = resolvedTier === 'pro' || resolvedTier === 'fleet';
 const planLabel = resolvedTier === 'fleet' ? 'Flota' : resolvedTier === 'pro' ? 'Pro' : 'Gratis';

 return (
 <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
 {/* Fondo borroso y oscuro */}
 <div 
 className="absolute inset-0 bg-black/60 transition-opacity"
 onClick={onClose}
 ></div>

 {/* Contenido del modal */}
 <div style={{ contain: 'layout paint', transform: 'translateZ(0)' }} className="relative w-full max-w-sm bg-white dark:bg-[#16171c] rounded-[28px] border border-black/10 dark:border-white/[0.1] p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
 
 {/* Decoración superior Dusk Violet */}
 <div className="dimension-violet-line absolute top-0 left-0 w-full"></div>

 <div className="absolute top-4 right-4 z-10">
   <Button
     type="button"
     variant="glass"
     size="sm"
     onClick={onClose}
     className="!w-8 !h-8 !min-w-0 !p-0"
     aria-label="Cerrar perfil"
     title="Cerrar perfil"
     icon={<i className="fa-solid fa-xmark text-xs"></i>}
   />
 </div>

 <div className="flex flex-col items-center mt-2">
 {/* Avatar inicial */}
 <div className="w-20 h-20 bg-gradient-to-tr from-primary/20 to-rose-100 rounded-full flex items-center justify-center mb-4 border-4 border-white dark:border-slate-900 relative">
 <span className="text-3xl font-black text-primary">{user.name.charAt(0).toUpperCase()}</span>
 {isPro && (
 <div className="absolute -bottom-1 -right-1 bg-slate-900 text-amber-300 w-7 h-7 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900">
 <i className="fa-solid fa-crown text-[11px] text-amber-300"></i>
 </div>
 )}
 </div>

 <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-0.5">
 {user.name} {user.lastName}
 </h3>
 
 <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
 {user.email}
 </p>

 <div className="w-full space-y-3">
 {/* Estado de Suscripción */}
 <div className="bg-slate-50 dark:bg-white/[0.04] rounded-2xl p-4 flex items-center justify-between border border-slate-100 dark:border-white/[0.08]">
 <div>
 <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Plan Actual</p>
 <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{planLabel}</p>
 </div>
 {resolvedTier !== 'fleet' && (
 <button 
 onClick={() => { onClose(); openSub(resolvedTier === 'pro' ? 'fleet' : 'pro'); }}
 className="bg-slate-900 dark:bg-white hover:opacity-90 text-amber-300 dark:text-[#14151a] font-bold text-[11px] px-3 py-1.5 rounded-full transition active:scale-95"
 >
 <i className="fa-solid fa-crown mr-1.5 text-amber-400"></i>{resolvedTier === 'pro' ? 'Mejorar a Flota' : 'Mejorar a PRO'}
 </button>
 )}
 </div>

 
        {/* Mi Garaje */}
        {openGarage && (
          <button
            type="button"
            onClick={() => { onClose(); openGarage(); }}
            className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors flex items-center justify-center gap-2 border border-slate-100 dark:border-white/[0.08]"
          >
            <i className="fa-solid fa-car text-base text-slate-500 dark:text-slate-400"></i>
            Mi Garaje
          </button>
        )}

        {/* Alertas de precio */}
        {openAlerts && (
          <button
            type="button"
            onClick={() => { onClose(); openAlerts(); }}
            className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors flex items-center justify-center gap-2 border border-slate-100 dark:border-white/[0.08]"
          >
            <i className="fa-solid fa-bell text-base text-indigo-500 dark:text-indigo-300"></i>
            <span>Alertas de precio</span>
            {!isPro && (
              <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-1">
                <i className="fa-solid fa-lock text-[7px]"></i>
                PRO
              </span>
            )}
          </button>
        )}

        {/* Flota & En ruta */}
        {openFleet && (
          <button
            type="button"
            onClick={() => { onClose(); openFleet(); }}
            className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors flex items-center justify-center gap-2 border border-slate-100 dark:border-white/[0.08]"
          >
            <i className="fa-solid fa-route text-base text-amber-500"></i>
            <span>Flota & En ruta</span>
            {resolvedTier !== 'fleet' && (
              <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 inline-flex items-center gap-1">
                <i className="fa-solid fa-lock text-[7px]"></i>
                FLOTA
              </span>
            )}
          </button>
        )}

        {/* Ajustes */}
        <button
          onClick={() => { onClose(); openSettings(); }}
          className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors flex items-center justify-center gap-2 border border-slate-100 dark:border-white/[0.08]"
        >
          <i className="fa-solid fa-gear text-base text-slate-500 dark:text-slate-400"></i>
          Ajustes de la App
        </button>

        {/* Cerrar Sesión */}
 <button
 onClick={() => {
 onClose();
 onLogout();
 }}
 className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-rose-500 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors flex items-center justify-center gap-2"
 >
 <i className="fa-solid fa-arrow-right-from-bracket text-sm"></i>
 Cerrar Sesión
 </button>
 </div>
 </div>
 </div>
 </div>
 );
}



