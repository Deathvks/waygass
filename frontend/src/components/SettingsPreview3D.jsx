import React, { useRef, useEffect, useState } from 'react';

const ACCENT_MAP = {
  mono: {
    label: 'Mono',
    light: '#16161a',
    dark: '#f4f4f5',
    lightText: '#ffffff',
    darkText: '#111217',
    softLight: 'rgba(22,22,26,0.08)',
    softDark: 'rgba(255,255,255,0.12)',
  },
  blue: {
    label: 'Azul',
    light: '#007aff',
    dark: '#3898ff',
    lightText: '#ffffff',
    darkText: '#ffffff',
    softLight: 'rgba(0,122,255,0.12)',
    softDark: 'rgba(56,152,255,0.2)',
  },
  green: {
    label: 'Verde',
    light: '#22a34a',
    dark: '#34d399',
    lightText: '#ffffff',
    darkText: '#0b1913',
    softLight: 'rgba(34,163,74,0.12)',
    softDark: 'rgba(52,211,153,0.18)',
  },
  purple: {
    label: 'Violeta',
    light: '#6b62f2',
    dark: '#8d86ff',
    lightText: '#ffffff',
    darkText: '#ffffff',
    softLight: 'rgba(107,98,242,0.12)',
    softDark: 'rgba(141,134,255,0.22)',
  },
  orange: {
    label: 'Naranja',
    light: '#ea580c',
    dark: '#fb923c',
    lightText: '#ffffff',
    darkText: '#1a1106',
    softLight: 'rgba(234,88,12,0.12)',
    softDark: 'rgba(251,146,60,0.2)',
  },
};

export default function SettingsPreview3D({ draft = {}, isProPlan = false }) {
  const frameRef = useRef(null);
  const sheenRef = useRef(null);
  const [sysDark, setSysDark] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const rest = { rx: 9, ry: -7 };
  const stateRef = useRef({
    rx: rest.rx,
    ry: rest.ry,
    trx: rest.rx,
    try: rest.ry,
    sx: -55,
    tsx: -55,
    so: 0.25,
    tso: 0.25,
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
    const ease = 0.12;
    s.rx += (s.trx - s.rx) * ease;
    s.ry += (s.try - s.ry) * ease;
    s.sx += (s.tsx - s.sx) * ease;
    s.so += (s.tso - s.so) * ease;

    if (frameRef.current) {
      frameRef.current.style.transform = `perspective(760px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateZ(0)`;
    }
    if (sheenRef.current) {
      sheenRef.current.style.transform = `translate3d(${s.sx.toFixed(1)}%, 0, 0) skewX(-18deg)`;
      sheenRef.current.style.opacity = s.so.toFixed(3);
    }

    const done =
      Math.abs(s.trx - s.rx) < 0.04 &&
      Math.abs(s.try - s.ry) < 0.04 &&
      Math.abs(s.tsx - s.sx) < 0.2 &&
      Math.abs(s.tso - s.so) < 0.01;

    if (done) {
      s.raf = 0;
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
    if (!s.finePointer || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    s.try = (px - 0.5) * 20;
    s.trx = (0.5 - py) * 16;
    s.tsx = px * 170 - 35;
    s.tso = 0.7;
    ensureRaf();
  };

  const handlePointerLeave = () => {
    const s = stateRef.current;
    s.trx = rest.rx;
    s.try = rest.ry;
    s.tsx = -55;
    s.tso = 0.25;
    ensureRaf();
  };

  const themeVal = draft.theme || 'light';
  const isDarkPreview = themeVal === 'dark' || (themeVal === 'system' && sysDark);
  const accentKey =
    !draft.appColor || draft.appColor === 'red' || !ACCENT_MAP[draft.appColor]
      ? 'mono'
      : draft.appColor;
  const accent = ACCENT_MAP[accentKey];
  const accentBg = isDarkPreview ? accent.dark : accent.light;
  const accentText = isDarkPreview ? accent.darkText : accent.lightText;
  const accentSoft = isDarkPreview ? accent.softDark : accent.softLight;

  const isMap = draft.viewMode === 'map';
  const isSatellite = draft.mapStyle === 'satellite';
  const hasCard = isProPlan && (draft.cardWaylet || draft.cardCepsa);
  const themeLabel =
    themeVal === 'system' ? 'Sistema' : themeVal === 'dark' ? 'Oscuro' : 'Claro';

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex flex-col items-center py-2"
      style={{ perspective: '760px' }}
    >
      {/* 3D Floating Mini App Stage */}
      <div
        ref={frameRef}
        style={{
          transform: `perspective(760px) rotateX(${rest.rx}deg) rotateY(${rest.ry}deg) translateZ(0)`,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
          background: isDarkPreview
            ? 'linear-gradient(155deg, #161822 0%, #0d0e14 100%)'
            : 'linear-gradient(155deg, #ffffff 0%, #f1f2f7 100%)',
          boxShadow: isDarkPreview
            ? '0 18px 34px -16px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.16)'
            : '0 18px 32px -18px rgba(15,23,42,0.28), 0 0 0 1px rgba(15,23,42,0.09), inset 0 1px 0 rgba(255,255,255,0.9)',
        }}
        className="relative w-full max-w-[292px] rounded-[20px] p-2.5 overflow-hidden select-none transition-[background,box-shadow] duration-300"
      >
        {/* Subtle specular glass sweep */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="absolute inset-y-[-20%] w-[45%] pointer-events-none will-change-transform z-20"
          style={{
            opacity: 0.25,
            transform: 'translate3d(-55%, 0, 0) skewX(-18deg)',
            background: isDarkPreview
              ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)'
              : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), transparent)',
          }}
        />

        {/* Mini App Header Bar */}
        <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
          <div className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full transition-colors duration-200"
              style={{ backgroundColor: accentBg }}
            />
            <span
              className={`font-display text-[10px] font-semibold tracking-[-0.02em] ${
                isDarkPreview ? 'text-[#f4f4f5]' : 'text-slate-900'
              }`}
            >
              WayGass
            </span>
          </div>

          <div
            className={`inline-flex items-center rounded-full p-0.5 text-[8px] font-semibold ${
              isDarkPreview ? 'bg-white/[0.08]' : 'bg-black/[0.06]'
            }`}
          >
            <span
              className="px-2 py-0.5 rounded-full transition-all duration-200"
              style={
                !isMap
                  ? { backgroundColor: accentBg, color: accentText }
                  : { color: isDarkPreview ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.5)' }
              }
            >
              Lista
            </span>
            <span
              className="px-2 py-0.5 rounded-full transition-all duration-200"
              style={
                isMap
                  ? { backgroundColor: accentBg, color: accentText }
                  : { color: isDarkPreview ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.5)' }
              }
            >
              Mapa
            </span>
          </div>
        </div>

        {/* Mini Body: List vs Map */}
        {isMap ? (
          <div
            className="relative h-[86px] rounded-[13px] overflow-hidden border"
            style={{
              borderColor: isDarkPreview ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
              background: isSatellite
                ? 'linear-gradient(135deg, #1b3129 0%, #142522 50%, #101c1d 100%)'
                : 'linear-gradient(135deg, #eaece6 0%, #e4e9ee 55%, #dce5eb 100%)',
            }}
          >
            {/* Stylized road lines */}
            <svg
              viewBox="0 0 260 90"
              className="absolute inset-0 w-full h-full opacity-80"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M-10 62 C 60 54, 120 28, 270 34"
                fill="none"
                stroke={isSatellite ? 'rgba(255,255,255,0.22)' : '#ffffff'}
                strokeWidth="6"
              />
              <path
                d="M78 -10 C 86 35, 118 52, 134 100"
                fill="none"
                stroke={isSatellite ? 'rgba(255,255,255,0.16)' : '#ffffff'}
                strokeWidth="4"
              />
              <path
                d="M180 -10 L 166 95"
                fill="none"
                stroke={isSatellite ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.8)'}
                strokeWidth="2.5"
              />
              {!isSatellite && (
                <path
                  d="M10 10 L 58 10 L 48 44 L 6 38 Z"
                  fill="#cde6c4"
                  opacity="0.7"
                />
              )}
            </svg>

            {/* Price Pins */}
            <div
              className="absolute left-[26%] top-[34%] px-2 py-0.5 rounded-full text-[8.5px] font-bold tabular-nums shadow-md transition-colors duration-200"
              style={{ backgroundColor: '#10b981', color: '#ffffff' }}
            >
              1.189€
            </div>
            <div
              className="absolute left-[56%] top-[16%] px-2 py-0.5 rounded-full text-[8.5px] font-bold tabular-nums shadow-md transition-colors duration-200"
              style={{ backgroundColor: accentBg, color: accentText }}
            >
              1.249€
            </div>
            <div
              className="absolute right-[14%] bottom-[22%] px-1.5 py-0.5 rounded-full text-[8px] font-semibold tabular-nums shadow-sm bg-white/95 text-slate-800"
            >
              1.319€
            </div>

            <span className="absolute left-2 bottom-1.5 px-1.5 py-0.5 rounded-full bg-black/55 text-[7.5px] font-mono uppercase tracking-wider text-white/90">
              {isSatellite ? 'Satélite' : 'Normal'}
            </span>
          </div>
        ) : (
          <div className="space-y-1.5">
            {/* Row 1 (cheapest) */}
            <div
              className={`h-[40px] rounded-[12px] px-2.5 flex items-center justify-between gap-2 border ${
                isDarkPreview
                  ? 'bg-[#1c1e28] border-white/[0.08]'
                  : 'bg-white border-black/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <div
                    className={`text-[9.5px] font-semibold leading-tight truncate ${
                      isDarkPreview ? 'text-[#f4f4f5]' : 'text-slate-900'
                    }`}
                  >
                    Estación Low Cost
                  </div>
                  <div
                    className={`text-[7.5px] leading-tight mt-0.5 ${
                      isDarkPreview ? 'text-white/45' : 'text-slate-400'
                    }`}
                  >
                    1,2 km · Abierta
                  </div>
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-bold tabular-nums shrink-0 transition-colors duration-200"
                style={{ backgroundColor: accentBg, color: accentText }}
              >
                1.189€
              </span>
            </div>

            {/* Row 2 (second station) */}
            <div
              className={`h-[40px] rounded-[12px] px-2.5 flex items-center justify-between gap-2 border ${
                isDarkPreview
                  ? 'bg-[#171921] border-white/[0.06]'
                  : 'bg-white/75 border-black/[0.05]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0 transition-colors duration-200"
                  style={{ backgroundColor: hasCard ? '#ff8a00' : '#f59e0b' }}
                />
                <div className="min-w-0">
                  <div
                    className={`text-[9.5px] font-semibold leading-tight truncate flex items-center gap-1 ${
                      isDarkPreview ? 'text-[#d4d4d8]' : 'text-slate-700'
                    }`}
                  >
                    <span>Repsol Centro</span>
                    {hasCard && (
                      <span className="text-[7px] px-1 py-px rounded bg-orange-500/20 text-orange-500 font-semibold">
                        −0,05
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[7.5px] leading-tight mt-0.5 ${
                      isDarkPreview ? 'text-white/40' : 'text-slate-400'
                    }`}
                  >
                    2,4 km · Llenado {draft.refuelAmount || 20} €
                  </div>
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-semibold tabular-nums shrink-0 transition-colors duration-200"
                style={{
                  backgroundColor: accentSoft,
                  color: isDarkPreview ? '#f4f4f5' : '#0f172a',
                }}
              >
                1.249€
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Live summary pill under stage */}
      <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-slate-400 dark:text-[#787b86]">
        <span>{themeLabel}</span>
        <span>·</span>
        <span>{accent.label}</span>
        <span>·</span>
        <span>{isMap ? (isSatellite ? 'Satélite' : 'Mapa') : 'Lista'}</span>
      </div>
    </div>
  );
}
