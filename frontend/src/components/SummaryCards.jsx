import React from 'react';

export default function SummaryCards({ stats, tankSize, isPro }) {
  const { min, avg, maxSavings } = stats;

  return (
    <section className="grid grid-cols-3 gap-2">
      <div className="bg-white dark:bg-[rgba(212,212,212,0.06)] dark:backdrop-blur-sm rounded-[20px] p-3.5 flex flex-col justify-between border border-black/[0.08] dark:border-[rgba(229,229,229,0.14)]">
        <span className="text-[10px] font-medium text-slate-500 dark:text-[#c2c2c2] uppercase tracking-[0.06em] flex items-center gap-1">
          <i className="fa-solid fa-arrow-trend-down text-[9px] text-emerald-500"></i>
          Mínimo
        </span>
        <p className="font-display text-base sm:text-lg font-medium tracking-[-0.02em] text-slate-900 dark:text-[#ededed] mt-1">
          {min > 0 ? `${min.toFixed(3)} €` : '-'}
        </p>
      </div>

      <div className="bg-white dark:bg-[rgba(212,212,212,0.06)] dark:backdrop-blur-sm rounded-[20px] p-3.5 flex flex-col justify-between border border-black/[0.08] dark:border-[rgba(229,229,229,0.14)]">
        <span className="text-[10px] font-medium text-slate-500 dark:text-[#c2c2c2] uppercase tracking-[0.06em] flex items-center gap-1">
          <i className="fa-solid fa-calculator text-[9px] dark:text-[#686868]"></i>
          Media
        </span>
        <p className="font-display text-base sm:text-lg font-medium tracking-[-0.02em] text-slate-900 dark:text-[#ededed] mt-1">
          {avg > 0 ? `${avg.toFixed(3)} €` : '-'}
        </p>
      </div>

      <div className="bg-white dark:bg-[rgba(212,212,212,0.06)] dark:backdrop-blur-sm rounded-[20px] p-3.5 flex flex-col justify-between border border-black/[0.08] dark:border-[rgba(229,229,229,0.14)]">
        <span className="text-[10px] font-medium text-slate-500 dark:text-[#c2c2c2] uppercase tracking-[0.06em] flex items-center gap-1">
          <i className="fa-solid fa-piggy-bank text-[9px] text-emerald-500"></i>
          Ahorro
        </span>
        <p className="font-display text-base sm:text-lg font-medium tracking-[-0.02em] text-slate-900 dark:text-[#ededed] mt-1 flex items-center gap-1">
          {isPro ? (
            maxSavings > 0 ? `+${maxSavings.toFixed(2)} €` : '-'
          ) : (
            <span className="text-[10px] bg-black/[0.06] dark:bg-white/10 px-2 py-0.5 rounded-full flex items-center gap-1 border border-black/10 dark:border-[rgba(229,229,229,0.18)] text-slate-600 dark:text-[#c2c2c2] font-medium">
              <i className="fa-solid fa-lock text-[8px]"></i>
              PRO
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
