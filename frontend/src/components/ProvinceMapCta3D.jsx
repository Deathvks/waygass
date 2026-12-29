import React, { useEffect, useRef } from 'react';

export default React.memo(function ProvinceMapCta3D({
  provinceId,
  provinceName,
  totalCount,
  cheapestPrice,
  avgPrice,
}) {
  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const pinsRef = useRef(null);
  const glareRef = useRef(null);
  const isTouchRef = useRef(
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  );
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 2, ry: -2, ty: 0, gx: 50, gy: 50, gAlpha: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let visible = true;
    const start = performance.now();
    let prev = start;

    const tick = (now) => {
      if (!visible) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const t = (now - start) / 1000;
      const tgt = targetRef.current;
      const cur = currentRef.current;

      const idleRx = reduced || isTouchRef.current ? 0 : 1.5 + Math.sin(t * 0.65) * 1.1;
      const idleRy = reduced || isTouchRef.current ? 0 : -1.5 + Math.cos(t * 0.5) * 2.2;
      const idleTy = reduced || isTouchRef.current ? 0 : Math.sin(t * 1.0) * 2.0;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? 0 : idleTy;
      const goalAlpha = tgt.active ? 1 : 0;

      const ease = 1 - Math.exp(-(tgt.active ? 7.5 : 3.2) * dt);
      const alphaEase = 1 - Math.exp(-5.0 * dt);
      const glareEase = 1 - Math.exp(-9.0 * dt);

      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.gAlpha += (goalAlpha - cur.gAlpha) * alphaEase;
      if (tgt.active) {
        cur.gx += (tgt.gx - cur.gx) * glareEase;
        cur.gy += (tgt.gy - cur.gy) * glareEase;
      }

      if (cardRef.current) {
        cardRef.current.style.transform = `perspective(1050px) translate3d(0, ${cur.ty.toFixed(2)}px, 0) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      if (pinsRef.current) {
        pinsRef.current.style.transform = `translate3d(${(cur.ry * 0.9).toFixed(1)}px, ${(-cur.rx * 0.8).toFixed(1)}px, 24px)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.transform = `translate3d(${((cur.gx - 50) * 2.8).toFixed(1)}px, ${((cur.gy - 50) * 1.2).toFixed(1)}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !rafId) {
              prev = performance.now();
              rafId = requestAnimationFrame(tick);
            }
          },
          { threshold: 0.05 }
        )
      : null;

    if (observer) observer.observe(el);
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, []);

  const handleMove = (clientX, clientY) => {
    if (isTouchRef.current) return;
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    targetRef.current = {
      active: true,
      ry: (px - 0.5) * 7,
      rx: (0.5 - py) * 5,
      gx: px * 100,
      gy: py * 100,
    };
  };

  const resetTilt = () => {
    targetRef.current.active = false;
  };

  const pLow = cheapestPrice && Number(cheapestPrice) > 0 ? Number(cheapestPrice) : null;
  const pAvg = avgPrice && Number(avgPrice) > 0 ? Number(avgPrice) : null;
  const pin1 = pLow ? `${pLow.toFixed(3)}€` : 'TOP';
  const pin2 = pAvg ? `${pAvg.toFixed(3)}€` : 'MEDIA';
  const pin3 = pLow ? `${(pLow + 0.03).toFixed(3)}€` : 'CERCA';

  return (
    <div
      ref={wrapRef}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      className="relative mb-10 select-none"
      style={{ contain: 'layout' }}
    >
      <div
        ref={cardRef}
        className="relative rounded-[28px] overflow-hidden border border-white/[0.14] shadow-2xl will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          background: 'linear-gradient(135deg, #171923 0%, #0d0e14 54%, #151722 100%)',
          boxShadow: '0 22px 48px -20px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.2)',
        }}
      >
        {/* Top horizon accent line */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent 6%, rgba(129,122,255,0.92) 42%, rgba(52,211,153,0.8) 72%, transparent 94%)' }}
        />

        {/* Ambient glow */}
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-14 w-[320px] h-[240px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at center, rgba(107,98,242,0.26) 0%, rgba(52,211,153,0.1) 42%, transparent 72%)' }}
        />

        {/* GPU-only sweeping glare */}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -ml-[180px] -mt-[120px] w-[360px] h-[240px] rounded-full pointer-events-none will-change-transform"
          style={{
            opacity: 0,
            background: 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 45%, transparent 72%)',
          }}
        />

        <div className="relative z-10 p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left copy + high-contrast CTA */}
          <div className="flex-1 min-w-0 text-center md:text-left space-y-2.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/[0.12] text-[10px] font-mono uppercase tracking-[0.1em] text-emerald-300">
              <i className="fa-solid fa-map-location-dot text-[10px] text-emerald-400" aria-hidden="true"></i>
              <span>Mapa en tiempo real</span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-medium tracking-[-0.025em] text-white leading-tight">
              ¿Quieres verlas en el mapa interactivo?
            </h2>

            <p className="text-[#c4c6d0] text-xs sm:text-sm max-w-lg mx-auto md:mx-0 leading-relaxed">
              Explora las {totalCount || ''} estaciones de {provinceName} con filtros por radio, marcas favoritas y rutas personalizadas.
            </p>

            <div className="pt-1.5 flex justify-center md:justify-start">
              <a
                href={`/?provincia=${provinceId}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white text-[#111217] font-semibold text-sm hover:bg-[#ededf2] active:scale-[0.98] transition-all shadow-lg cursor-pointer"
              >
                <i className="fa-solid fa-location-arrow text-xs text-[#111217]" aria-hidden="true"></i>
                <span>Abrir Mapa de {provinceName}</span>
                <i className="fa-solid fa-arrow-right text-[11px] text-[#111217]/70" aria-hidden="true"></i>
              </a>
            </div>
          </div>

          {/* Right 3D Floating Mini-Map Diorama */}
          <div
            aria-hidden="true"
            className="hidden sm:flex relative w-[240px] h-[142px] shrink-0 items-center justify-center"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Tilted 3D Map Grid Plate */}
            <div
              className="absolute inset-x-2 bottom-2 h-[108px] rounded-[18px] border border-white/[0.14] overflow-hidden"
              style={{
                transform: 'perspective(520px) rotateX(48deg) rotateZ(-8deg)',
                background: 'linear-gradient(155deg, rgba(40,45,66,0.92) 0%, rgba(16,18,27,0.96) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 16px 26px -10px rgba(0,0,0,0.6)',
              }}
            >
              {/* Crisp street grid */}
              <div
                className="absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                }}
              />
              {/* Highlighted diagonal route line */}
              <svg viewBox="0 0 220 110" className="absolute inset-0 w-full h-full">
                <path
                  d="M 24 88 Q 84 62 114 48 T 192 24"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="6 5"
                  opacity="0.85"
                />
                <circle cx="114" cy="48" r="18" fill="rgba(52,211,153,0.16)" />
                <circle cx="114" cy="48" r="6" fill="#34d399" />
              </svg>
            </div>

            {/* Floating 3D Price Pin Tags */}
            <div
              ref={pinsRef}
              className="relative w-full h-full pointer-events-none will-change-transform"
              style={{ transform: 'translateZ(24px)' }}
            >
              {/* Cheapest pin (emerald hero) */}
              <div className="absolute left-1/2 -translate-x-1/2 top-[24px] flex flex-col items-center">
                <span className="px-2.5 py-1 rounded-full bg-emerald-400 text-[#052e22] font-mono text-[10.5px] font-bold shadow-lg tabular-nums">
                  {pin1}
                </span>
                <span className="w-[2px] h-5 bg-emerald-400/75 rounded-full" />
              </div>

              {/* Nearby pin */}
              <div className="absolute left-[18px] top-[52px] flex flex-col items-center">
                <span className="px-2 py-0.5 rounded-full bg-[#1e2130] border border-indigo-400/45 text-indigo-100 font-mono text-[9.5px] font-semibold shadow-md tabular-nums">
                  {pin3}
                </span>
                <span className="w-[1.5px] h-4 bg-indigo-400/65 rounded-full" />
              </div>

              {/* Average pin */}
              <div className="absolute right-[14px] top-[14px] flex flex-col items-center">
                <span className="px-2 py-0.5 rounded-full bg-[#1e2130] border border-white/25 text-white/90 font-mono text-[9.5px] font-semibold shadow-md tabular-nums">
                  {pin2}
                </span>
                <span className="w-[1.5px] h-4 bg-white/45 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
