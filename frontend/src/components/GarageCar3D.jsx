import React, { useEffect, useRef } from 'react';
import compactImg from '../assets/garage/compact.jpg';
import touringImg from '../assets/garage/touring.jpg';

const TIER_THEMES = {
  free: {
    edge: '#191b22',
    edgeDeep: '#090a0d',
    topLine: 'linear-gradient(90deg, transparent 10%, rgba(226,232,240,0.68) 50%, transparent 90%)',
    ambientGlow: 'rgba(148,163,184,0.22)',
    barGrad: 'linear-gradient(90deg, #94a3b8 0%, #f1f5f9 100%)',
    dotClass: 'bg-emerald-400',
    badgeClass: 'text-white/90 border-white/20 bg-black/45',
    pillBg: 'bg-white text-[#111217]',
  },
  pro: {
    edge: '#1e1f30',
    edgeDeep: '#06070c',
    topLine: 'linear-gradient(90deg, transparent 8%, rgba(129,122,255,0.95) 50%, transparent 92%)',
    ambientGlow: 'rgba(107,98,242,0.34)',
    barGrad: 'linear-gradient(90deg, #6b62f2 0%, #34d399 100%)',
    dotClass: 'bg-emerald-400',
    badgeClass: 'text-indigo-100 border-indigo-400/40 bg-indigo-950/55',
    pillBg: 'bg-emerald-400 text-[#052e22]',
  },
  fleet: {
    edge: '#292115',
    edgeDeep: '#080604',
    topLine: 'linear-gradient(90deg, transparent 8%, rgba(245,196,105,0.95) 50%, transparent 92%)',
    ambientGlow: 'rgba(245,180,75,0.28)',
    barGrad: 'linear-gradient(90deg, #d97706 0%, #fde68a 100%)',
    dotClass: 'bg-amber-300',
    badgeClass: 'text-amber-100 border-amber-300/40 bg-amber-950/55',
    pillBg: 'bg-amber-300 text-[#291b06]',
  },
};

function getVehicleMeta(tankSize) {
  if (tankSize <= 43) return { label: 'COMPACTO', img: compactImg, pos: 'object-[center_64%]' };
  if (tankSize >= 63) return { label: 'GRAN DEPÓSITO', img: touringImg, pos: 'object-[center_68%]' };
  return { label: 'TURISMO', img: touringImg, pos: 'object-[center_68%]' };
}

export default function GarageCar3D({
  carName,
  tankSize = 50,
  consumption = 6.5,
  planTier = 'free',
  garageCount = 0,
  maxVehicles = 1,
  activeIndex = 0,
  isEmpty = false,
  onEditClick,
  onAddClick,
  onUpgradeClick,
}) {
  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const imgLayerRef = useRef(null);
  const glareRef = useRef(null);
  const shadowRef = useRef(null);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 5, ry: -8, ty: 0, gx: 50, gy: 50, gAlpha: 0 });

  const tier = TIER_THEMES[planTier] || TIER_THEMES.free;
  const safeTank = Math.max(20, Math.min(120, Math.round(Number(tankSize) || 50)));
  const safeConsumption = Math.max(2, Math.min(30, Number(consumption) || 6.5));
  const meta = getVehicleMeta(safeTank);

  const tankScaleX = isEmpty ? 0 : Math.max(0.18, Math.min(1, (safeTank - 12) / 108));
  const autonomyKm = Math.round((safeTank / safeConsumption) * 100);
  const bayCode = String(Math.max(1, activeIndex + 1)).padStart(2, '0');
  const displayName = isEmpty ? 'Plaza disponible' : (carName || 'Mi vehículo');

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

      const idleRx = reduced ? 4.5 : 4.5 + Math.sin(t * 0.72) * 2.8;
      const idleRy = reduced ? -6.5 : -6.5 + Math.cos(t * 0.52) * 7.5;
      const idleTy = reduced ? 0 : Math.sin(t * 1.1) * 3.5;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.2 : idleTy;
      const goalAlpha = tgt.active ? 1 : 0;

      const ease = 1 - Math.exp(-(tgt.active ? 8.2 : 3.4) * dt);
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
        cardRef.current.style.transform = `perspective(960px) translate3d(0, ${cur.ty.toFixed(2)}px, 0) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      if (imgLayerRef.current) {
        imgLayerRef.current.style.transform = `translate3d(${(-cur.ry * 0.65).toFixed(2)}px, ${(cur.rx * 0.45).toFixed(2)}px, 0) scale(1.13)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.transform = `translate3d(${(-cur.ry * 0.85).toFixed(1)}px, ${(cur.ty * 0.55).toFixed(1)}px, 0) scale(${(1 - cur.ty * 0.012).toFixed(3)})`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.transform = `translate3d(${((cur.gx - 50) * 2.2).toFixed(1)}px, ${((cur.gy - 50) * 1.5).toFixed(1)}px, 0)`;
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
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    targetRef.current = {
      active: true,
      ry: (px - 0.5) * 22,
      rx: (0.5 - py) * 16,
      gx: px * 100,
      gy: py * 100,
    };
  };

  const resetTilt = () => {
    targetRef.current.active = false;
  };

  const handlePrimaryClick = () => {
    if (isEmpty && onAddClick) onAddClick();
    else if (onEditClick) onEditClick();
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={resetTilt}
      className="relative w-full py-3 flex flex-col items-center justify-center select-none overflow-visible"
      style={{ contain: 'layout', touchAction: 'pan-y' }}
      aria-label={`Escaparate 3D de ${displayName}`}
    >
      {/* Pre-blurred static ambient ground shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="w-[88%] h-7 rounded-full pointer-events-none will-change-transform absolute bottom-0"
        style={{
          background: `radial-gradient(ellipse at center, rgba(0,0,0,0.44) 0%, ${tier.ambientGlow} 42%, transparent 74%)`,
        }}
      />

      {/* 3D Extruded Showroom Card */}
      <div
        ref={cardRef}
        onClick={handlePrimaryClick}
        className="relative w-full h-[228px] will-change-transform cursor-pointer"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'perspective(960px) rotateX(5deg) rotateY(-8deg)',
        }}
      >
        {/* Solid metallic thickness back layers */}
        {[-6, -3].map((z, idx) => (
          <div
            key={z}
            aria-hidden="true"
            className="absolute inset-0 rounded-[24px] pointer-events-none"
            style={{
              transform: `translateZ(${z}px)`,
              background: idx === 0 ? tier.edgeDeep : tier.edge,
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          />
        ))}

        {/* Front Glass Frame containing the Photorealistic Studio Render */}
        <div
          className="absolute inset-0 rounded-[24px] overflow-hidden border border-white/[0.16] bg-[#0b0c10] flex flex-col justify-between p-4"
          style={{
            transform: 'translateZ(0px)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
          }}
        >
          {/* Parallax Studio 3D Car Render Layer */}
          <div
            ref={imgLayerRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none will-change-transform"
            style={{ transform: 'scale(1.13)' }}
          >
            <img
              src={isEmpty ? touringImg : meta.img}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className={`w-full h-full object-cover ${isEmpty ? 'object-[center_68%] opacity-[0.34] saturate-[0.35]' : `${meta.pos} opacity-100`} transition-opacity duration-300`}
            />
          </div>

          {/* Top obsidian studio vignette (blends top softbox seamlessly into card edge) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[56%] pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, #0a0b0f 0%, rgba(10,11,15,0.88) 26%, rgba(10,11,15,0.28) 64%, transparent 100%)',
            }}
          />

          {/* Bottom dark gradient grounding the telemetry strip */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[52%] pointer-events-none"
            style={{
              background: 'linear-gradient(0deg, rgba(8,9,13,0.96) 0%, rgba(8,9,13,0.72) 48%, transparent 100%)',
            }}
          />

          {/* Tier Top Hairline Highlight */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none z-10"
            style={{ background: tier.topLine }}
          />

          {/* Subtle tier color rim glow */}
          <div
            aria-hidden="true"
            className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-[260px] h-[110px] rounded-full pointer-events-none opacity-80"
            style={{ background: `radial-gradient(ellipse at center, ${tier.ambientGlow} 0%, transparent 70%)` }}
          />

          {/* GPU-only sweeping glare */}
          <div
            ref={glareRef}
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 -ml-[150px] -mt-[120px] w-[300px] h-[240px] rounded-full pointer-events-none will-change-transform z-10"
            style={{
              opacity: 0,
              background: 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 45%, transparent 72%)',
            }}
          />

          {/* Top Floating HUD */}
          <div className="relative z-20 flex items-start justify-between gap-2">
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isEmpty ? 'bg-white/45' : tier.dotClass}`} />
                <span className="font-mono text-[9.5px] tracking-[0.12em] uppercase text-white/60">
                  BOX {bayCode} · {isEmpty ? 'VACÍO' : meta.label}
                </span>
              </div>
              <h3 className="font-display text-[17px] font-medium text-white tracking-[-0.02em] truncate">
                {displayName}
              </h3>
            </div>

            <span className={`font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] px-2.5 py-0.5 rounded-full border shrink-0 ${tier.badgeClass}`}>
              {garageCount}/{maxVehicles} plazas
            </span>
          </div>

          {/* Bottom Floating Telemetry Strip */}
          <div className="relative z-20 flex items-end justify-between gap-3">
            {isEmpty ? (
              <div className="w-full flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-white/90 truncate">
                    Añade tu vehículo al box
                  </p>
                  <p className="text-[10.5px] text-white/55 truncate">
                    Litros exactos, consumo real y autonomía
                  </p>
                </div>
                <span className={`px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0 ${tier.pillBg}`}>
                  + Añadir
                </span>
              </div>
            ) : (
              <>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span className="font-display text-[20px] font-medium text-white leading-none tabular-nums tracking-[-0.03em]">
                      {safeTank}
                      <span className="text-[11px] font-normal text-white/60 ml-0.5">L</span>
                    </span>
                    <span className="font-mono text-[10px] text-white/70 tabular-nums">
                      ~{autonomyKm} km
                    </span>
                  </div>
                  <div className="w-full h-[4.5px] rounded-full bg-white/[0.16] overflow-hidden">
                    <div
                      className="h-full w-full origin-left rounded-full transition-transform duration-300"
                      style={{
                        transform: `scaleX(${tankScaleX.toFixed(3)})`,
                        background: tier.barGrad,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (planTier === 'free' && onUpgradeClick) onUpgradeClick();
                    else if (onEditClick) onEditClick();
                  }}
                  className="shrink-0 text-right pl-3 border-l border-white/15 cursor-pointer group"
                >
                  <span className="font-mono text-[8.5px] tracking-[0.1em] uppercase text-white/50 flex items-center justify-end gap-1">
                    <span>Consumo</span>
                    {planTier === 'free' && <i className="fa-solid fa-lock text-[7px] text-indigo-300" aria-hidden="true" />}
                  </span>
                  <span className="font-display text-[14px] font-medium text-white tabular-nums block leading-tight mt-0.5 group-hover:text-emerald-300 transition-colors">
                    {safeConsumption.toFixed(1).replace('.', ',')}
                    <span className="text-[10px] font-normal text-white/55 ml-0.5">L/100</span>
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
