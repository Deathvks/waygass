import React, { useRef, useEffect } from 'react';

export default function UpgradePass3D({
  target = 'pro',
  title,
  desc,
  cta,
  footnote,
  compact = false,
  onClick,
}) {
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

    if (cardRef.current) {
      cardRef.current.style.transform = `perspective(${compact ? 680 : 820}px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateZ(0)`;
    }
    if (sheenRef.current) {
      sheenRef.current.style.transform = `translate3d(${s.sx.toFixed(1)}%, 0, 0) skewX(-18deg)`;
      sheenRef.current.style.opacity = s.so.toFixed(3);
    }
    if (emblemRef.current) {
      const mult = compact ? 0.45 : 0.55;
      emblemRef.current.style.transform = `translate3d(${(s.ry * mult).toFixed(2)}px, ${(-s.rx * mult).toFixed(2)}px, ${compact ? 18 : 24}px)`;
    }
    if (ctaRef.current) {
      const mult = compact ? 0.25 : 0.35;
      ctaRef.current.style.transform = `translate3d(${(s.ry * mult).toFixed(2)}px, ${(-s.rx * mult).toFixed(2)}px, ${compact ? 14 : 18}px)`;
    }

    const done =
      Math.abs(s.trx - s.rx) < 0.03 &&
      Math.abs(s.try - s.ry) < 0.03 &&
      Math.abs(s.tsx - s.sx) < 0.15 &&
      Math.abs(s.tso - s.so) < 0.01;

    if (done) {
      s.raf = 0;
      if (s.trx === 0 && s.try === 0 && cardRef.current) {
        cardRef.current.style.transform = `perspective(${compact ? 680 : 820}px) rotateX(0deg) rotateY(0deg) translateZ(0)`;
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
    s.try = (px - 0.5) * (compact ? 16 : 14);
    s.trx = (0.5 - py) * (compact ? 12 : 11);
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

  const resolvedTitle = title || (isFleet ? 'Pásate al plan Flota' : 'Hazte WayGass Pro');
  const resolvedDesc =
    desc ||
    (isFleet
      ? 'Hasta 10 vehículos, comparador en ruta y CSV/PDF.'
      : 'Desbloquea alertas, servicios, descuentos y favoritas sin límite.');
  const resolvedCta = cta || (isFleet ? 'Ver Flota' : 'Ver Pro');
  const resolvedFootnote =
    footnote ||
    (isFleet
      ? 'Control total para equipos y viajes'
      : 'Desbloquea todo el potencial de WayGass');

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative"
      style={{ perspective: compact ? '680px' : '820px' }}
    >
      <div
        ref={cardRef}
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform',
          background: isFleet
            ? 'linear-gradient(138deg, #2b2110 0%, #13110e 52%, #2c200d 100%)'
            : 'linear-gradient(138deg, #1d193a 0%, #10111a 52%, #1d183b 100%)',
          boxShadow: isFleet
            ? '0 14px 28px -14px rgba(180,120,25,0.45), inset 0 1px 0 rgba(252,211,77,0.38)'
            : '0 14px 28px -14px rgba(107,98,242,0.5), inset 0 1px 0 rgba(165,160,255,0.38)',
        }}
        className={`relative w-full text-left border overflow-visible cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 ${
          compact ? 'rounded-[18px] p-3' : 'rounded-[22px] p-4'
        } ${
          isFleet
            ? 'border-amber-300/25 focus-visible:ring-amber-400/60'
            : 'border-indigo-300/25 focus-visible:ring-indigo-400/60'
        }`}
      >
        {/* Clipped decorative layers */}
        <div
          className={`absolute inset-0 overflow-hidden pointer-events-none ${
            compact ? 'rounded-[18px]' : 'rounded-[22px]'
          }`}
          aria-hidden="true"
        >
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
                : 'radial-gradient(circle, rgba(107,98,242,0.38) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute -bottom-12 -left-8 w-36 h-36 rounded-full"
            style={{
              background: isFleet
                ? 'radial-gradient(circle, rgba(217,119,6,0.16) 0%, transparent 72%)'
                : 'radial-gradient(circle, rgba(52,211,153,0.16) 0%, transparent 72%)',
            }}
          />
          <div
            ref={sheenRef}
            className="absolute inset-y-[-20%] w-[52%] will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(-60%, 0, 0) skewX(-18deg)',
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 50%, transparent 100%)',
            }}
          />
        </div>

        {/* Main row */}
        <div
          className={`relative flex items-center ${compact ? 'gap-2.5' : 'gap-3.5'}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Layered 3D Metallic Emblem */}
          <div
            ref={emblemRef}
            className={`relative shrink-0 will-change-transform ${
              compact ? 'w-10 h-10' : 'w-12 h-12'
            }`}
            style={{
              transform: `translate3d(0, 0, ${compact ? 18 : 24}px)`,
              transformStyle: 'preserve-3d',
            }}
            aria-hidden="true"
          >
            <div
              className={`absolute inset-0 rotate-[-8deg] opacity-60 ${
                compact ? 'rounded-[12px]' : 'rounded-[15px]'
              }`}
              style={{
                background: isFleet
                  ? 'linear-gradient(145deg, rgba(252,211,77,0.35), rgba(120,75,10,0.2))'
                  : 'linear-gradient(145deg, rgba(129,122,255,0.42), rgba(52,211,153,0.2))',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            />
            <div
              className={`absolute inset-0 flex items-center justify-center border border-white/30 ${
                compact ? 'rounded-[12px]' : 'rounded-[15px]'
              }`}
              style={{
                background: isFleet
                  ? 'linear-gradient(145deg, #f5b947 0%, #9a6310 100%)'
                  : 'linear-gradient(145deg, #7c73ff 0%, #3d35a3 100%)',
                boxShadow:
                  'inset 0 1.5px 1px rgba(255,255,255,0.45), 0 8px 16px -6px rgba(0,0,0,0.55)',
              }}
            >
              <i
                className={`fa-solid ${isFleet ? 'fa-route' : 'fa-crown'} text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)] ${
                  compact ? 'text-[14px]' : 'text-[18px]'
                }`}
              ></i>
            </div>
          </div>

          {/* Crisp untruncated text */}
          <div className="min-w-0 flex-1" style={{ transform: 'translateZ(12px)' }}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`font-display font-semibold text-white tracking-[-0.015em] leading-snug ${
                  compact ? 'text-[13px]' : 'text-[14.5px]'
                }`}
              >
                {resolvedTitle}
              </span>
              <span
                className={`font-mono text-[8px] font-semibold uppercase tracking-[0.1em] px-1.5 py-0.5 rounded-full border leading-none ${
                  isFleet
                    ? 'bg-amber-400/20 text-amber-200 border-amber-300/35'
                    : 'bg-indigo-400/20 text-indigo-200 border-indigo-300/35'
                }`}
              >
                {isFleet ? 'Flota' : 'Pro'}
              </span>
            </div>
            <p
              className={`text-white/75 leading-snug mt-0.5 ${
                compact ? 'text-[10.5px]' : 'text-[11.5px]'
              }`}
            >
              {resolvedDesc}
            </p>
          </div>

          {compact && (
            <span
              ref={ctaRef}
              className="shrink-0 w-7 h-7 rounded-full bg-white text-[#111217] flex items-center justify-center shadow-[0_6px_14px_-5px_rgba(0,0,0,0.5)] will-change-transform"
              style={{ transform: 'translate3d(0, 0, 14px)' }}
              aria-hidden="true"
            >
              <i className="fa-solid fa-arrow-right text-[10px]"></i>
            </span>
          )}
        </div>

        {/* Full-width footer action bar (non-compact variant) */}
        {!compact && (
          <div
            ref={ctaRef}
            className="relative mt-3.5 pt-3 border-t border-white/[0.1] flex items-center justify-between gap-2 will-change-transform"
            style={{ transform: 'translate3d(0, 0, 18px)' }}
          >
            <span className="text-[10.5px] text-white/55 font-medium">
              {resolvedFootnote}
            </span>
            <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#111217] text-[11.5px] font-semibold shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]">
              <span>{resolvedCta}</span>
              <i className="fa-solid fa-arrow-right text-[9.5px]" aria-hidden="true"></i>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
