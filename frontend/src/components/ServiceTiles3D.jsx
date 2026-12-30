import React, { useRef, useEffect } from 'react';

const SERVICES = [
  {
    id: 'lavado',
    label: 'Lavado',
    hint: 'Túnel y boxes',
    icon: 'fa-soap',
    accentDark: 'linear-gradient(145deg, #132836 0%, #0e1319 55%, #112230 100%)',
    accentLight: 'linear-gradient(145deg, #f0f9ff 0%, #ffffff 60%, #e0f2fe 100%)',
    borderActive: 'border-sky-400/60 dark:border-sky-400/55',
    badgeBg: 'linear-gradient(145deg, #38bdf8 0%, #0284c7 100%)',
    glow: 'rgba(56, 189, 248, 0.34)',
    topLine: 'linear-gradient(90deg, transparent 10%, rgba(56, 189, 248, 0.9) 50%, transparent 90%)',
    shadowActive: '0 10px 22px -12px rgba(14, 165, 233, 0.55)',
    checkClass: 'bg-sky-500 text-white border-sky-400/50',
  },
  {
    id: 'aguaAire',
    label: 'Agua y aire',
    hint: 'Presión y agua',
    icon: 'fa-wind',
    accentDark: 'linear-gradient(145deg, #0f2a22 0%, #0e1319 55%, #0e241d 100%)',
    accentLight: 'linear-gradient(145deg, #ecfdf5 0%, #ffffff 60%, #d1fae5 100%)',
    borderActive: 'border-emerald-400/60 dark:border-emerald-400/55',
    badgeBg: 'linear-gradient(145deg, #34d399 0%, #059669 100%)',
    glow: 'rgba(52, 211, 153, 0.32)',
    topLine: 'linear-gradient(90deg, transparent 10%, rgba(52, 211, 153, 0.9) 50%, transparent 90%)',
    shadowActive: '0 10px 22px -12px rgba(16, 185, 129, 0.55)',
    checkClass: 'bg-emerald-500 text-white border-emerald-400/50',
  },
  {
    id: 'tienda',
    label: 'Tienda',
    hint: 'Snacks y básicos',
    icon: 'fa-store',
    accentDark: 'linear-gradient(145deg, #1f1b38 0%, #0f1018 55%, #1c1833 100%)',
    accentLight: 'linear-gradient(145deg, #f5f3ff 0%, #ffffff 60%, #ede9fe 100%)',
    borderActive: 'border-indigo-400/60 dark:border-indigo-400/55',
    badgeBg: 'linear-gradient(145deg, #818cf8 0%, #4f46e5 100%)',
    glow: 'rgba(129, 140, 248, 0.34)',
    topLine: 'linear-gradient(90deg, transparent 10%, rgba(165, 160, 255, 0.9) 50%, transparent 90%)',
    shadowActive: '0 10px 22px -12px rgba(107, 98, 242, 0.55)',
    checkClass: 'bg-indigo-500 text-white border-indigo-400/50',
  },
  {
    id: 'cafeteria',
    label: 'Cafetería',
    hint: 'Café y descanso',
    icon: 'fa-mug-hot',
    accentDark: 'linear-gradient(145deg, #2b2010 0%, #101016 55%, #261b0e 100%)',
    accentLight: 'linear-gradient(145deg, #fffbeb 0%, #ffffff 60%, #fef3c7 100%)',
    borderActive: 'border-amber-400/60 dark:border-amber-400/55',
    badgeBg: 'linear-gradient(145deg, #fbbf24 0%, #d97706 100%)',
    glow: 'rgba(251, 191, 36, 0.32)',
    topLine: 'linear-gradient(90deg, transparent 10%, rgba(251, 191, 36, 0.9) 50%, transparent 90%)',
    shadowActive: '0 10px 22px -12px rgba(217, 119, 6, 0.55)',
    checkClass: 'bg-amber-500 text-[#14151a] border-amber-300/60',
  },
];

function ServiceTile3D({ service, active, locked, onToggle, isDark }) {
  const tileRef = useRef(null);
  const sheenRef = useRef(null);
  const iconRef = useRef(null);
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
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fine =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches;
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
    const ease = 0.14;
    s.rx += (s.trx - s.rx) * ease;
    s.ry += (s.try - s.ry) * ease;
    s.sx += (s.tsx - s.sx) * ease;
    s.so += (s.tso - s.so) * ease;

    if (tileRef.current) {
      tileRef.current.style.transform = `perspective(520px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translate3d(0, 0, 0)`;
    }
    if (sheenRef.current) {
      sheenRef.current.style.transform = `translate3d(${s.sx.toFixed(1)}%, 0, 0) skewX(-18deg)`;
      sheenRef.current.style.opacity = s.so.toFixed(3);
    }
    if (iconRef.current) {
      iconRef.current.style.transform = `translate3d(${(s.ry * 0.22).toFixed(2)}px, ${(-s.rx * 0.22).toFixed(2)}px, 0)`;
    }

    const done =
      Math.abs(s.trx - s.rx) < 0.04 &&
      Math.abs(s.try - s.ry) < 0.04 &&
      Math.abs(s.tsx - s.sx) < 0.2 &&
      Math.abs(s.tso - s.so) < 0.01;

    if (done) {
      s.raf = 0;
      if (s.trx === 0 && s.try === 0 && tileRef.current) {
        tileRef.current.style.transform = 'perspective(520px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
      }
      if (s.tso === 0 && sheenRef.current) {
        sheenRef.current.style.opacity = '0';
      }
      return;
    }

    s.raf = requestAnimationFrame(tick);
  };

  const ensureRaf = () => {
    if (!stateRef.current.raf) {
      stateRef.current.raf = requestAnimationFrame(tick);
    }
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.finePointer || !tileRef.current) return;
    const rect = tileRef.current.getBoundingClientRect();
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

  const bg = active
    ? (isDark ? service.accentDark : service.accentLight)
    : (isDark
        ? 'linear-gradient(145deg, #1b1d25 0%, #14151b 100%)'
        : 'linear-gradient(145deg, #ffffff 0%, #f4f5f8 100%)');

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative"
      style={{ perspective: '520px' }}
    >
      <button
        ref={tileRef}
        type="button"
        onClick={onToggle}
        aria-pressed={active}
        style={{
          background: bg,
          willChange: 'transform',
          boxShadow: active
            ? `${service.shadowActive}, inset 0 1px 0 rgba(255,255,255,${isDark ? '0.18' : '0.9'})`
            : isDark
              ? '0 6px 14px -10px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.08)'
              : '0 6px 14px -10px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.95)',
        }}
        className={`relative w-full text-left rounded-[16px] p-2.5 border overflow-hidden isolate cursor-pointer select-none transition-colors active:scale-[0.97] ${
          active
            ? service.borderActive
            : 'border-black/[0.08] dark:border-white/[0.09] hover:border-black/20 dark:hover:border-white/20'
        }`}
      >
        {/* Top metallic highlight & ambient corner glow */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none transition-opacity duration-200"
          style={{
            background: service.topLine,
            opacity: active ? 1 : 0.35,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-6 -right-6 w-20 h-20 rounded-full pointer-events-none transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle, ${service.glow} 0%, transparent 72%)`,
            opacity: active ? 1 : locked ? 0.32 : 0.45,
          }}
        />

        {/* Specular pointer sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="absolute inset-y-[-20%] w-[52%] pointer-events-none will-change-transform"
          style={{
            opacity: 0,
            transform: 'translate3d(-60%, 0, 0) skewX(-18deg)',
            background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,${isDark ? '0.16' : '0.48'}) 50%, transparent 100%)`,
          }}
        />

        <div className="relative flex items-center gap-2.5">
          {/* Raised 3D icon keycap */}
          <div
            ref={iconRef}
            aria-hidden="true"
            className={`relative w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 will-change-transform border border-white/25 transition-opacity ${
              locked ? 'opacity-80' : 'opacity-100'
            }`}
            style={{
              background: service.badgeBg,
              boxShadow: 'inset 0 1.5px 1px rgba(255,255,255,0.4), 0 6px 12px -6px rgba(0,0,0,0.45)',
            }}
          >
            <i className={`fa-solid ${service.icon} text-[12px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]`}></i>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12px] font-semibold text-slate-900 dark:text-[#f4f4f5] leading-tight truncate">
                {service.label}
              </span>
              {active ? (
                <span className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${service.checkClass}`}>
                  <i className="fa-solid fa-check text-[7.5px]" aria-hidden="true"></i>
                </span>
              ) : locked ? (
                <span className="w-4 h-4 rounded-full bg-black/[0.06] dark:bg-white/[0.09] border border-black/[0.06] dark:border-white/[0.1] flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-lock text-[7px] text-slate-500 dark:text-[#9a9ca8]" aria-hidden="true"></i>
                </span>
              ) : null}
            </div>
            <span className="block text-[10px] text-slate-500 dark:text-[#8e8f98] leading-tight truncate mt-0.5">
              {service.hint}
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}

export default function ServiceTiles3D({
  activeServices = [],
  isPro = false,
  isDark = true,
  onToggleService,
  onLockedClick,
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {SERVICES.map((srv) => {
        const isActive = isPro && activeServices.includes(srv.id);
        return (
          <ServiceTile3D
            key={srv.id}
            service={srv}
            active={isActive}
            locked={!isPro}
            isDark={isDark}
            onToggle={() => {
              if (!isPro) {
                onLockedClick?.();
                return;
              }
              onToggleService?.(srv.id, isActive);
            }}
          />
        );
      })}
    </div>
  );
}
