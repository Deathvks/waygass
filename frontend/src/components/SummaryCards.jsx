import React from 'react';

export default function SummaryCards({ stats, tankSize, isPro, onSavingsClick }) {
  const { min, avg, maxSavings } = stats;

  return (
    <section className="flex items-center justify-between gap-2 bg-white dark:bg-[rgba(212,212,212,0.06)] dark:backdrop-blur-sm rounded-full px-3.5 py-2 border border-black/[0.08] dark:border-[rgba(229,229,229,0.14)] text-[11px] sm:text-[12px]">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-slate-400 dark:text-[#686868] font-normal">Mín</span>
        <span className="font-display font-medium text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
          {min > 0 ? `${min.toFixed(3)}€` : '-'}
        </span>
      </div>

      <span className="w-px h-3.5 bg-black/10 dark:bg-white/15 shrink-0" aria-hidden="true" />

      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-slate-400 dark:text-[#686868] font-normal">Media</span>
        <span className="font-display font-medium text-slate-900 dark:text-[#ededed] tabular-nums whitespace-nowrap">
          {avg > 0 ? `${avg.toFixed(3)}€` : '-'}
        </span>
      </div>

      <span className="w-px h-3.5 bg-black/10 dark:bg-white/15 shrink-0" aria-hidden="true" />

      <button
        type="button"
        onClick={() => { if (onSavingsClick) onSavingsClick(); }}
        className="flex items-center gap-1.5 min-w-0 rounded-full -my-1 -mr-1.5 px-1.5 py-1 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer active:scale-95"
        title={isPro ? 'Ver tu ahorro estimado' : 'Ver ventajas de WayGass Pro'}
      >
        <span className="text-slate-400 dark:text-[#686868] font-normal">Ahorro</span>
        {isPro ? (
          <span className="font-display font-medium text-slate-900 dark:text-[#ededed] tabular-nums whitespace-nowrap">
            {maxSavings > 0 ? `+${maxSavings.toFixed(2)}€` : '-'}
          </span>
        ) : (
          <span className="text-[9px] bg-black/[0.06] dark:bg-white/10 px-1.5 py-0.5 rounded-full inline-flex items-center gap-1 border border-black/10 dark:border-[rgba(229,229,229,0.18)] text-slate-600 dark:text-[#c2c2c2] font-medium whitespace-nowrap">
            <i className="fa-solid fa-lock text-[7px]"></i>
            <span>PRO</span>
          </span>
        )}
      </button>
    </section>
  );
}
