import React, { useRef, useEffect } from 'react';

const BRANDS = {
  waylet: {
    name: 'Waylet',
    partner: 'Repsol',
    monogram: 'W',
    discount: '−0,05 €/L',
    activeBg: 'linear-gradient(138deg, #ff8a00 0%, #e04f00 56%, #8f2400 100%)',
    activeShadow:
      '0 14px 26px -12px rgba(234,88,12,0.58), inset 0 1px 0 rgba(255,228,181,0.58)',
    activeTopLine:
      'linear-gradient(90deg, transparent 6%, rgba(255,235,190,0.9) 50%, transparent 94%)',
    activeBorder: 'border-orange-200/40',
    glowColor: 'rgba(255,205,120,0.34)',
    inactiveAccent: 'rgba(255,130,0,0.65)',
  },
  cepsa: {
    name: 'Moeve',
    partner: 'Cepsa Gow',
    monogram: 'M',
    discount: '−0,05 €/L',
    activeBg: 'linear-gradient(138deg, #e61c41 0%, #a80024 58%, #5c0013 100%)',
    activeShadow:
      '0 14px 26px -12px rgba(225,29,72,0.55), inset 0 1px 0 rgba(255,196,210,0.52)',
    activeTopLine:
      'linear-gradient(90deg, transparent 6%, rgba(255,210,220,0.9) 50%, transparent 94%)',
    activeBorder: 'border-rose-200/40',
    glowColor: 'rgba(255,150,175,0.3)',
    inactiveAccent: 'rgba(228,0,43,0.65)',
  },
};

export default function LoyaltyCard3D({
  brand = 'waylet',
  active = false,
  locked = false,
  onToggle,
}) {
  const cfg = BRANDS[brand] || BRANDS.waylet;
  const cardRef = useRef(null);
  const sheenRef = useRef(null);
  const badgeRef = useRef(null);
  const stateRef = useRef({
    rx: 0,
    ry: 0,
    trx: 0,
    try: 0,
    sx: -70,
    tsx: -70,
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

    if (cardRef.current) {
      cardRef.current.style.transform = `perspective(620px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateZ(0)`;
    }
    if (sheenRef.current) {
      sheenRef.current.style.transform = `translate3d(${s.sx.toFixed(1)}%, 0, 0) skewX(-20deg)`;
      sheenRef.current.style.opacity = s.so.toFixed(3);
    }
    if (badgeRef.current) {
      badgeRef.current.style.transform = `translate3d(${(s.ry * 0.35).toFixed(2)}px, ${(-s.rx * 0.35).toFixed(2)}px, 16px)`;
    }

    const done =
      Math.abs(s.trx - s.rx) < 0.03 &&
      Math.abs(s.try - s.ry) < 0.03 &&
      Math.abs(s.tsx - s.sx) < 0.15 &&
      Math.abs(s.tso - s.so) < 0.01;

    if (done) {
      s.raf = 0;
      if (s.trx === 0 && s.try === 0 && cardRef.current) {
        cardRef.current.style.transform =
          'perspective(620px) rotateX(0deg) rotateY(0deg) translateZ(0)';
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
    s.try = (px - 0.5) * 18;
    s.trx = (0.5 - py) * 14;
    s.tsx = px * 175 - 40;
    s.tso = active ? 1 : 0.6;
    ensureRaf();
  };

  const handlePointerLeave = () => {
    const s = stateRef.current;
    s.trx = 0;
    s.try = 0;
    s.tsx = -70;
    s.tso = 0;
    ensureRaf();
  };

  const isLit = active && !locked;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative"
      style={{ perspective: '620px' }}
    >
      <button
        ref={cardRef}
        type="button"
        role="switch"
        aria-checked={isLit}
        aria-label={`${cfg.name} (${cfg.partner})`}
        onClick={onToggle}
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform',
          background: isLit
            ? cfg.activeBg
            : 'linear-gradient(145deg, #272a34 0%, #161820 62%, #1d1f28 100%)',
          boxShadow: isLit
            ? cfg.activeShadow
            : '0 8px 18px -12px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.14)',
        }}
        className={`relative w-full min-h-[118px] rounded-[18px] p-3 text-left border flex flex-col justify-between cursor-pointer select-none active:scale-[0.98] transition-[box-shadow,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 ${
          isLit ? cfg.activeBorder : 'border-white/[0.1]'
        }`}
      >
        {/* Clipped metallic background accents & moving sheen */}
        <div
          className="absolute inset-0 rounded-[18px] overflow-hidden pointer-events-none"
          aria-hidden="true"
        >
          <div
            className="absolute top-0 inset-x-0 h-[1.5px]"
            style={{
              background: isLit
                ? cfg.activeTopLine
                : `linear-gradient(90deg, transparent 10%, ${cfg.inactiveAccent} 50%, transparent 90%)`,
              opacity: isLit ? 1 : 0.45,
            }}
          />
          {isLit && (
            <div
              className="absolute -top-8 -right-6 w-28 h-28 rounded-full"
              style={{
                background: `radial-gradient(circle, ${cfg.glowColor} 0%, transparent 72%)`,
              }}
            />
          )}
          <div
            className="absolute -bottom-10 -left-8 w-28 h-28 rounded-full"
            style={{
              background: isLit
                ? 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)',
            }}
          />
          {/* Subtle diagonal hairline card texture */}
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(135deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 10px)',
            }}
          />
          {/* Specular light sweep */}
          <div
            ref={sheenRef}
            className="absolute inset-y-[-25%] w-[56%] will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(-70%, 0, 0) skewX(-20deg)',
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
            }}
          />
        </div>

        {/* Top row: Brand chip + status pill */}
        <div
          className="relative flex items-start justify-between gap-1.5"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            className={`w-7 h-7 rounded-[9px] flex items-center justify-center border font-display text-[12px] font-semibold tracking-tight ${
              isLit
                ? 'bg-white/20 border-white/35 text-white shadow-sm'
                : 'bg-white/[0.08] border-white/[0.12] text-white/65'
            }`}
            style={{ transform: 'translateZ(12px)' }}
          >
            {cfg.monogram}
          </div>

          <div
            ref={badgeRef}
            className="will-change-transform"
            style={{ transform: 'translate3d(0, 0, 16px)' }}
          >
            {locked ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-300/35 text-[8.5px] font-mono font-semibold uppercase tracking-[0.08em] text-indigo-100 leading-none">
                <i className="fa-solid fa-lock text-[7px]" aria-hidden="true"></i>
                Pro
              </span>
            ) : isLit ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white text-[#111217] text-[8.5px] font-semibold leading-none shadow-sm">
                <i className="fa-solid fa-check text-[7.5px]" aria-hidden="true"></i>
                Activa
              </span>
            ) : (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.12] text-[8.5px] font-medium text-white/60 leading-none">
                Off
              </span>
            )}
          </div>
        </div>

        {/* Bottom row: Card name + discount */}
        <div
          className="relative flex items-end justify-between gap-1.5 mt-4"
          style={{ transform: 'translateZ(10px)' }}
        >
          <div className="min-w-0">
            <div
              className={`font-display text-[13.5px] font-semibold tracking-[-0.015em] leading-none ${
                isLit ? 'text-white' : 'text-white/80'
              }`}
            >
              {cfg.name}
            </div>
            <div
              className={`text-[10px] leading-tight mt-1 ${
                isLit ? 'text-white/80' : 'text-white/45'
              }`}
            >
              {cfg.partner}
            </div>
          </div>

          <span
            className={`shrink-0 font-mono text-[9.5px] font-semibold tabular-nums leading-none ${
              isLit ? 'text-white' : 'text-white/50'
            }`}
          >
            {cfg.discount}
          </span>
        </div>
      </button>
    </div>
  );
}
