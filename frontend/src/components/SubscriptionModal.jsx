import React from 'react';

export default function SubscriptionModal({ isOpen, onClose, onActivatePro }) {
 React.useEffect(() => {
 if (isOpen) {
 document.body.style.overflow = 'hidden';
 } else {
 document.body.style.overflow = 'unset';
 }
 return () => {
 document.body.style.overflow = 'unset';
 };
 }, [isOpen]);

 if (!isOpen) return null;

 return (
 <div className="fixed inset-0 z-[110] bg-slate-950/50 backdrop-blur-md flex items-end sm:items-center justify-center">
 <div className="bg-white/95 backdrop-blur-2xl dark:bg-[#161616]/95 text-slate-900 dark:text-[#ededed] w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] overflow-y-auto sheet-scroll p-6 flex flex-col gap-5 border border-black/10 dark:border-[rgba(229,229,229,0.16)] relative">
 <div className="dimension-violet-line absolute top-0 left-0 w-full"></div>
 
 <div className="w-9 h-1 rounded-full bg-slate-200 dark:bg-white/15 mx-auto -mt-2 mb-1 sm:hidden"></div>

 <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 rounded-full border border-transparent dark:border-[rgba(229,229,229,0.14)] flex items-center justify-center text-slate-400 dark:text-[#c2c2c2] hover:text-slate-900 dark:hover:text-[#ededed]">
 <i className="fa-solid fa-xmark text-xs"></i>
 </button>

 <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
 
 <div className="relative mb-7 mt-3">
 <div className="absolute inset-0 bg-[#6b62f2]/40 blur-2xl rounded-full"></div>
 <div className="w-16 h-16 rounded-[18px] bg-slate-900 dark:bg-white text-white dark:text-[#161616] flex items-center justify-center relative z-10 border border-black/10 dark:border-white/20">
 <i className="fa-solid fa-bolt text-2xl"></i>
 </div>
 </div>

 <h2 className="font-display font-medium text-3xl sm:text-4xl tracking-[-0.03em] mb-3">
 <span className="text-slate-900 dark:text-[#ededed]">WayGass </span>
 <span className="text-slate-500 dark:text-[#c2c2c2]">Pro</span>
 </h2>
 
 <div className="inline-flex items-center gap-2 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-[rgba(229,229,229,0.2)] text-slate-800 dark:text-[#ededed] px-3.5 py-1 rounded-full font-medium text-[11px] tracking-[0.06em] uppercase mb-5">
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
 Próximamente
 </div>

 <p className="text-[14px] text-slate-500 dark:text-[#c2c2c2] max-w-[280px] leading-relaxed font-normal">
 Ahorro inteligente, alertas de precio y tendencias sin publicidad.
 </p>

 </div>

 </div>
 </div>
 );
}

