import React from 'react';

export default function CookiesBanner({ onAccept, onReject }) {
  return (
    <div style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }} className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md bg-white/95 dark:bg-[#161616]/95 rounded-[24px] border border-black/10 dark:border-[rgba(229,229,229,0.16)] p-5 sm:p-6 z-[99999] flex flex-col gap-4 backdrop-blur-xl">
      
      <div>
        <h3 className="font-display text-base font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2 mb-2 tracking-[-0.02em]">
          <i className="fa-solid fa-cookie-bite text-sm text-slate-500 dark:text-[#c2c2c2]"></i> Privacidad y Cookies
        </h3>
        <p className="text-[13px] text-slate-600 dark:text-[#c2c2c2] leading-relaxed">
          Utilizamos almacenamiento local para recordar tu ubicación, mantener tus filtros favoritos y mejorar tu experiencia. 
          Si rechazas, tus ajustes como el <strong className="font-medium text-slate-900 dark:text-[#ededed]">tema oscuro</strong> no se guardarán al salir.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mt-1">
        <button onClick={onReject} className="w-full px-5 py-2.5 rounded-full border border-black/10 dark:border-[rgba(229,229,229,0.18)] text-slate-700 dark:text-[#ededed] font-medium text-[13px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors active:scale-95">
          Rechazar
        </button>
        <button onClick={onAccept} className="w-full px-5 py-2.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#161616] font-medium text-[13px] hover:opacity-90 transition-all active:scale-95">
          Aceptar Todo
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 mt-1 text-[11px] font-normal text-slate-400 dark:text-[#686868]">
        <a href="/privacidad" className="hover:text-slate-900 dark:hover:text-[#ededed] transition-colors">Privacidad</a>
        <a href="/legal" className="hover:text-slate-900 dark:hover:text-[#ededed] transition-colors">Términos</a>
        <a href="/cookies" className="hover:text-slate-900 dark:hover:text-[#ededed] transition-colors">Cookies</a>
      </div>

    </div>
  );
}
