import React, { useEffect, useRef, useState } from 'react';

const FUEL_SAMPLES = [
  { code: 'G95', price: '1.179', unit: '€/L', dot: '#34d399' },
  { code: 'Diésel A', price: '1.149', unit: '€/L', dot: '#fbbf24' },
  { code: 'GLP', price: '0.899', unit: '€/L', dot: '#60a5fa' }
];

export default function GasStation3D() {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const sheenRef = useRef(null);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 40, gy: 30 });
  const currentRef = useRef({ rx: 6, ry: -14, ty: 0, gx: 40, gy: 30 });
  const [fuelIdx, setFuelIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFuelIdx((i) => (i + 1) % FUEL_SAMPLES.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId;
    const start = performance.now();

    const tick = (now) => {
      const t = (now - start) / 1000;
      const tgt = targetRef.current;
      const cur = currentRef.current;

      const idleRx = reduced ? 6 : 6 + Math.sin(t * 0.75) * 4;
      const idleRy = reduced ? -16 : -16 + Math.cos(t * 0.55) * 9;
      const idleTy = reduced ? 0 : Math.sin(t * 1.1) * 7;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.35 : idleTy;
      const goalGx = tgt.active ? tgt.gx : 35 + Math.sin(t * 0.6) * 18;
      const goalGy = tgt.active ? tgt.gy : 28 + Math.cos(t * 0.5) * 12;

      const ease = tgt.active ? 0.1 : 0.045;
      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.gx += (goalGx - cur.gx) * ease;
      cur.gy += (goalGy - cur.gy) * ease;

      if (sceneRef.current) {
        sceneRef.current.style.transform = `perspective(1100px) translateY(${cur.ty.toFixed(2)}px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      if (sheenRef.current) {
        sheenRef.current.style.background = `radial-gradient(circle 180px at ${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%, rgba(255,255,255,0.22) 0%, rgba(107,98,242,0.16) 40%, transparent 72%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    targetRef.current = {
      active: true,
      ry: (px - 0.5) * 40 - 12,
      rx: (0.5 - py) * 24 + 4,
      gx: px * 100,
      gy: py * 100
    };
  };

  const handleLeave = () => {
    targetRef.current.active = false;
  };

  const fuel = FUEL_SAMPLES[fuelIdx];

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative w-full h-[270px] flex items-center justify-center select-none mt-8"
    >
      {/* Suelo / sombra radial suave */}
      <div
        aria-hidden="true"
        className="absolute bottom-2 w-[230px] h-8 rounded-full blur-2xl opacity-55 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.9) 0%, transparent 72%)' }}
      />

      {/* Escena 3D principal */}
      <div
        ref={sceneRef}
        className="relative w-[170px] h-[220px]"
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* Base / peana 3D */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[156px] h-[16px] rounded-[6px] border border-white/15"
          style={{
            transform: 'translateZ(0px)',
            background: 'linear-gradient(180deg, #252730 0%, #0c0d10 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2)'
          }}
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[156px] h-[16px] rounded-[6px]"
          style={{
            transform: 'translateZ(-18px)',
            background: '#050507'
          }}
        />

        {/* Grosor lateral derecho del surtidor */}
        <div
          aria-hidden="true"
          className="absolute bottom-[14px] right-[18px] w-[26px] h-[182px] rounded-r-[14px] border border-white/10"
          style={{
            transformOrigin: 'left center',
            transform: 'translateZ(-2px) rotateY(90deg)',
            background: 'linear-gradient(180deg, #1b1d24 0%, #08090c 100%)'
          }}
        />

        {/* Grosor lateral izquierdo del surtidor */}
        <div
          aria-hidden="true"
          className="absolute bottom-[14px] left-[18px] w-[26px] h-[182px] rounded-l-[14px] border border-white/10"
          style={{
            transformOrigin: 'right center',
            transform: 'translateZ(-2px) rotateY(-90deg)',
            background: 'linear-gradient(180deg, #232530 0%, #0c0d11 100%)'
          }}
        />

        {/* Cara trasera del surtidor (cierre de profundidad) */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 bottom-[14px] -translate-x-1/2 w-[124px] h-[182px] rounded-[18px] border border-white/5"
          style={{
            transform: 'translateZ(-26px)',
            background: '#090a0d'
          }}
        />

        {/* Cara frontal principal del surtidor */}
        <div
          className="absolute left-1/2 bottom-[14px] -translate-x-1/2 w-[124px] h-[182px] rounded-[18px] border border-white/20 overflow-hidden flex flex-col p-3.5 justify-between"
          style={{
            transform: 'translateZ(0px)',
            background: 'linear-gradient(145deg, #1f2129 0%, #0e0f14 55%, #171922 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)'
          }}
        >
          {/* Brillo reactivo al ratón */}
          <div ref={sheenRef} aria-hidden="true" className="absolute inset-0 pointer-events-none" />

          {/* Línea Dusk Violet superior */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[2px]"
            style={{
              background: 'linear-gradient(90deg, transparent 5%, rgba(107,98,242,0.85) 50%, transparent 95%)'
            }}
          />

          {/* Pantalla digital de precio */}
          <div
            className="relative rounded-[11px] bg-[#07080b] border border-white/15 px-2.5 py-2.5 flex flex-col gap-1"
            style={{ transform: 'translateZ(6px)' }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/55">{fuel.code}</span>
              <span
                className="w-1.5 h-1.5 rounded-full transition-colors duration-300"
                style={{ backgroundColor: fuel.dot, boxShadow: `0 0 8px ${fuel.dot}` }}
              />
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-display text-[22px] font-medium tracking-[-0.03em] text-white leading-none tabular-nums">
                {fuel.price}
              </span>
              <span className="font-mono text-[9px] text-white/45">{fuel.unit}</span>
            </div>
          </div>

          {/* Emblema central grabado */}
          <div className="relative flex flex-col items-center gap-1.5 my-1">
            <div className="w-9 h-9 rounded-[11px] bg-white text-[#0d0e11] flex items-center justify-center">
              <i className="fa-solid fa-gas-pump text-sm"></i>
            </div>
            <span className="font-display text-[11px] font-medium tracking-[0.04em] text-white/75">
              WayGass
            </span>
          </div>

          {/* Ranuras decorativas inferiores */}
          <div className="relative flex flex-col gap-1 px-1">
            <div className="h-[2px] rounded-full bg-white/15 w-full" />
            <div className="h-[2px] rounded-full bg-white/10 w-2/3 mx-auto" />
          </div>
        </div>

        {/* Marquesina / visera superior 3D */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[6px] -translate-x-1/2 w-[158px] h-[22px] rounded-[9px] border border-white/25 flex items-center justify-center"
          style={{
            transform: 'translateZ(10px)',
            background: 'linear-gradient(180deg, #2b2d38 0%, #14161d 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.32)'
          }}
        >
          <div className="w-16 h-[3px] rounded-full bg-white/80" style={{ boxShadow: '0 0 12px rgba(255,255,255,0.65)' }} />
        </div>

        {/* Manguera y boquilla lateral */}
        <svg
          aria-hidden="true"
          viewBox="0 0 56 140"
          className="absolute right-[-18px] bottom-[34px] w-[52px] h-[126px] pointer-events-none"
          style={{ transform: 'translateZ(4px)' }}
        >
          <path
            d="M 10 18 C 44 20, 48 92, 26 116 C 16 126, 6 124, 4 114"
            fill="none"
            stroke="rgba(237,237,237,0.55)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="6" y="10" width="12" height="22" rx="4" fill="#ededed" />
          <path d="M 12 8 L 22 4 L 24 8 L 14 13 Z" fill="#c2c2c2" />
        </svg>

        {/* Tarjeta flotante de ahorro (primer plano 3D) */}
        <div
          className="absolute -left-[92px] top-[52px] px-3 py-2 rounded-[14px] bg-[#161616]/85 backdrop-blur-md border border-white/20 flex items-center gap-2 whitespace-nowrap"
          style={{ transform: 'translateZ(38px)' }}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" style={{ boxShadow: '0 0 8px #34d399' }} />
          <div className="leading-tight">
            <div className="text-[11px] font-medium text-white tabular-nums">-6,40 €</div>
            <div className="text-[9px] text-white/55">Ahorro estimado</div>
          </div>
        </div>

        {/* Tarjeta flotante de estación (profundidad opuesta) */}
        <div
          className="absolute -right-[94px] bottom-[56px] px-3 py-2 rounded-[14px] bg-[#161616]/80 backdrop-blur-md border border-white/15 flex items-center gap-2 whitespace-nowrap"
          style={{ transform: 'translateZ(26px)' }}
        >
          <i className="fa-solid fa-location-dot text-[10px] text-white/70"></i>
          <div className="leading-tight">
            <div className="text-[11px] font-medium text-white tabular-nums">1.179 €/L</div>
            <div className="text-[9px] text-white/55">A 1,4 km · 24H</div>
          </div>
        </div>
      </div>
    </div>
  );
}
