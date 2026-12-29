import React, { useEffect, useId, useRef } from 'react';

const VEHICLE_PROFILES = {
  compact: {
    label: 'Compacto',
    wheels: [58, 182],
    wheelR: 15,
    body: 'M 222 69 L 225 56 Q 225 46 214 42 L 196 22 Q 190 17 176 17 L 116 17 Q 104 17 94 25 L 64 42 Q 34 45 20 53 Q 14 57 14 64 L 16 69 L 39.5 69 A 18.5 18.5 0 0 1 76.5 69 L 163.5 69 A 18.5 18.5 0 0 1 200.5 69 Z',
    glass: 'M 74 41 L 98 25 Q 105 21 117 21 L 172 21 Q 182 21 187 27 L 201 41 Z',
    pillars: ['M 134 21 L 130 41'],
    crease: 'M 42 53 Q 120 48 216 49',
    headlight: 'M 19 54 L 35 51 L 31 56 L 17 57 Z',
    taillight: 'M 213 46 L 224 48 L 224 52 L 214 50 Z',
    glassFloor: 'M 39 43 L 208 43',
  },
  touring: {
    label: 'Turismo',
    wheels: [56, 186],
    wheelR: 15.5,
    body: 'M 226 69 L 228 54 Q 228 45 215 41 L 194 34 L 162 19 Q 152 16 138 16 L 106 16 Q 94 16 84 24 L 58 41 Q 30 43 16 52 Q 11 56 12 64 L 15 69 L 37 69 A 19 19 0 0 1 75 69 L 167 69 A 19 19 0 0 1 205 69 Z',
    glass: 'M 69 40 L 90 25 Q 98 21 109 21 L 138 21 Q 150 21 160 25 L 184 37 L 181 40 Z',
    pillars: ['M 128 21 L 125 40'],
    crease: 'M 34 53 Q 122 46 218 47',
    headlight: 'M 17 53 L 36 50 L 32 55 L 15 56 Z',
    taillight: 'M 212 43 L 227 46 L 227 50 L 214 48 Z',
    glassFloor: 'M 34 42 L 210 41',
  },
  van: {
    label: 'Furgón / SUV',
    wheels: [56, 188],
    wheelR: 15.5,
    body: 'M 226 69 L 226 24 Q 226 14 214 14 L 96 14 Q 82 14 72 24 L 50 42 Q 26 44 16 53 Q 12 57 12 64 L 15 69 L 37 69 A 19 19 0 0 1 75 69 L 169 69 A 19 19 0 0 1 207 69 Z',
    glass: 'M 60 40 L 78 24 Q 84 20 96 20 L 210 20 Q 216 20 216 26 L 216 38 Q 216 40 212 40 Z',
    pillars: ['M 116 20 L 116 40', 'M 164 20 L 164 40'],
    crease: 'M 34 53 Q 124 47 222 47',
    headlight: 'M 17 54 L 34 51 L 31 56 L 15 57 Z',
    taillight: 'M 219 36 L 226 36 L 226 54 L 219 52 Z',
    glassFloor: 'M 34 42 L 220 42',
  },
};

const TIER_THEMES = {
  free: {
    accent: '#475569',
    accentBright: '#e2e8f0',
    wireLight: '#1e293b',
    wireDark: '#e2e8f0',
    glow: 'rgba(100, 116, 139, 0.24)',
    rimLine: 'rgba(148, 163, 184, 0.72)',
    barGrad: 'linear-gradient(90deg, #334155 0%, #64748b 100%)',
    dotClass: 'bg-slate-500 dark:bg-slate-300',
    badgeText: 'FREE',
    badgeClass: 'text-slate-700 dark:text-slate-200 border-slate-400/40 bg-slate-500/12',
  },
  pro: {
    accent: '#6b62f2',
    accentBright: '#a5a0ff',
    wireLight: '#4f46e5',
    wireDark: '#a5a0ff',
    glow: 'rgba(107, 98, 242, 0.30)',
    rimLine: 'rgba(129, 122, 255, 0.90)',
    barGrad: 'linear-gradient(90deg, #6b62f2 0%, #34d399 100%)',
    dotClass: 'bg-indigo-500 dark:bg-indigo-400',
    badgeText: 'PRO',
    badgeClass: 'text-indigo-700 dark:text-indigo-200 border-indigo-500/35 bg-indigo-500/15',
  },
  fleet: {
    accent: '#d97706',
    accentBright: '#fde0a0',
    wireLight: '#b45309',
    wireDark: '#fde0a0',
    glow: 'rgba(245, 180, 75, 0.26)',
    rimLine: 'rgba(245, 196, 105, 0.90)',
    barGrad: 'linear-gradient(90deg, #d97706 0%, #fcd34d 100%)',
    dotClass: 'bg-amber-500 dark:bg-amber-300',
    badgeText: 'FLOTA',
    badgeClass: 'text-amber-800 dark:text-amber-200 border-amber-400/40 bg-amber-400/15',
  },
};

const EXTRUSION_SLICES = [-13, -9, -5, -1, 3, 7, 11, 14];

function getProfileKey(tankSize) {
  if (tankSize <= 41) return 'compact';
  if (tankSize >= 63) return 'van';
  return 'touring';
}

function WheelSvg({ cx, cy = 69, r, accent, isFrontSlice }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={isFrontSlice ? '#121318' : '#090a0e'} stroke={isFrontSlice ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)'} strokeWidth={isFrontSlice ? 1.2 : 0.7} />
      {isFrontSlice && (
        <>
          <circle cx={cx} cy={cy} r={r * 0.66} fill="#1f222d" stroke="rgba(255,255,255,0.42)" strokeWidth="1" />
          {[0, 72, 144, 216, 288].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x2 = cx + Math.cos(rad) * r * 0.62;
            const y2 = cy + Math.sin(rad) * r * 0.62;
            return (
              <line
                key={deg}
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke="rgba(226,232,240,0.65)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}
          <circle cx={cx} cy={cy} r={r * 0.22} fill={accent} />
          <circle cx={cx} cy={cy} r={r * 0.11} fill="#0e0f14" />
        </>
      )}
    </g>
  );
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
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const bodyGradId = `wg-body-${uid}`;
  const glassGradId = `wg-glass-${uid}`;
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const glareRef = useRef(null);
  const hudLeftRef = useRef(null);
  const hudRightRef = useRef(null);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 14, ry: -14, ty: 0, gx: 50, gy: 50, gAlpha: 0 });

  const tier = TIER_THEMES[planTier] || TIER_THEMES.free;
  const safeTank = Math.max(20, Math.min(120, Math.round(Number(tankSize) || 50)));
  const safeConsumption = Math.max(2, Math.min(30, Number(consumption) || 6.5));
  const profileKey = getProfileKey(safeTank);
  const profile = VEHICLE_PROFILES[profileKey];
  const tankPct = Math.max(0.14, Math.min(1, (safeTank - 15) / 105));
  const autonomyKm = Math.round((safeTank / safeConsumption) * 100);
  const displayName = isEmpty ? 'Plaza disponible' : (carName || 'Mi vehículo');
  const bayCode = String(Math.max(1, activeIndex + 1)).padStart(2, '0');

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

      const idleRx = reduced ? 6 : 6 + Math.sin(t * 0.72) * 2.2;
      const idleRy = reduced ? -14 : -12 + Math.cos(t * 0.52) * 14;
      const idleTy = reduced ? 0 : Math.sin(t * 1.1) * 3.5;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.25 : idleTy;
      const goalAlpha = tgt.active ? 1 : 0;

      const ease = 1 - Math.exp(-(tgt.active ? 7.2 : 3.2) * dt);
      const alphaEase = 1 - Math.exp(-5.0 * dt);
      const glareEase = 1 - Math.exp(-8.5 * dt);

      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.gAlpha += (goalAlpha - cur.gAlpha) * alphaEase;
      if (tgt.active) {
        cur.gx += (tgt.gx - cur.gx) * glareEase;
        cur.gy += (tgt.gy - cur.gy) * glareEase;
      }

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(920px) translate3d(0, ${cur.ty.toFixed(2)}px, 0) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.transform = `translate3d(${((cur.gx - 50) * 2.2).toFixed(1)}px, ${((cur.gy - 50) * 1.5).toFixed(1)}px, 0)`;
      }
      if (hudLeftRef.current) {
        hudLeftRef.current.style.transform = `translate3d(${(cur.ry * 0.22).toFixed(2)}px, ${(-cur.rx * 0.16).toFixed(2)}px, 0)`;
      }
      if (hudRightRef.current) {
        hudRightRef.current.style.transform = `translate3d(${(cur.ry * 0.26).toFixed(2)}px, ${(-cur.rx * 0.18).toFixed(2)}px, 0)`;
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
      ry: (px - 0.5) * 46,
      rx: 6 + (0.5 - py) * 12,
      gx: px * 100,
      gy: py * 100,
    };
  };

  const resetTilt = () => {
    targetRef.current.active = false;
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
      className="relative w-full h-[238px] rounded-[24px] overflow-hidden select-none border border-black/[0.08] dark:border-white/[0.11] bg-gradient-to-b from-[#edf0f6] via-[#e4e8f1] to-[#d9dfea] dark:from-[#171923] dark:via-[#111218] dark:to-[#0b0c11]"
      style={{ contain: 'layout paint', touchAction: 'pan-y' }}
      aria-label={`Vista 3D de ${displayName}`}
    >
      {/* Top studio accent hairline */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
        style={{ background: `linear-gradient(90deg, transparent 10%, ${tier.rimLine} 50%, transparent 90%)` }}
      />

      {/* Static pre-blurred studio spotlight */}
      <div
        aria-hidden="true"
        className="absolute -top-16 left-1/2 -translate-x-1/2 w-[320px] h-[180px] rounded-full pointer-events-none opacity-80"
        style={{ background: `radial-gradient(ellipse at center, ${tier.glow} 0%, transparent 72%)` }}
      />

      {/* Subtle architectural floor perspective grid */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[92px] pointer-events-none text-slate-500/70 dark:text-white/60 opacity-[0.22] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to top, currentColor 1px, transparent 1px)',
          backgroundSize: '28px 20px',
          transform: 'perspective(260px) rotateX(62deg)',
          transformOrigin: 'bottom center',
          maskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
        }}
      />

      {/* GPU-only glare layer moved solely with translate3d + opacity */}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -ml-[120px] -mt-[120px] w-[240px] h-[240px] rounded-full pointer-events-none will-change-transform"
        style={{
          opacity: 0,
          background: 'radial-gradient(circle, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.08) 42%, transparent 72%)',
        }}
      />

      {/* Top HUD Bar */}
      <div className="absolute top-3 inset-x-3.5 flex items-center justify-between gap-2 z-20 pointer-events-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tier.dotClass}`} />
          <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-slate-600 dark:text-[#a1a1aa] shrink-0">
            BOX {bayCode}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-white/25">·</span>
          <span className="text-[11px] font-medium text-slate-700 dark:text-[#e4e4e7] truncate">
            {isEmpty ? 'Sin vehículo' : profile.label}
          </span>
        </div>

        <span className={`font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] px-2 py-0.5 rounded-full border shrink-0 ${tier.badgeClass}`}>
          {garageCount}/{maxVehicles} plazas
        </span>
      </div>

      {/* 3D Interactive Showroom Stage */}
      <div className="absolute inset-0 flex items-center justify-center pt-1 pb-12 pointer-events-none">
        <div
          ref={stageRef}
          className="relative w-[248px] h-[132px] will-change-transform"
          style={{
            transformStyle: 'preserve-3d',
            transform: 'perspective(920px) rotateX(6deg) rotateY(-12deg)',
          }}
        >
          {/* Solid Machined 3D Turntable Plinth (layered vertically so it never collapses edge-on) */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 -bottom-[10px] -ml-[124px] w-[248px] h-[54px] rounded-full"
            style={{
              transform: 'rotateX(52deg) translateZ(-26px)',
              background: 'radial-gradient(ellipse at center, rgba(15,23,42,0.42) 0%, transparent 72%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute left-1/2 bottom-[0px] -ml-[116px] w-[232px] h-[48px] rounded-full"
            style={{
              transform: 'rotateX(52deg) translateZ(-22px)',
              background: 'linear-gradient(180deg, #0b0d12 0%, #050608 100%)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute left-1/2 bottom-[4px] -ml-[116px] w-[232px] h-[48px] rounded-full"
            style={{
              transform: 'rotateX(52deg) translateZ(-18px)',
              background: 'linear-gradient(180deg, #1b1f29 0%, #0e1016 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute left-1/2 bottom-[8px] -ml-[114px] w-[228px] h-[46px] rounded-full border"
            style={{
              transform: 'rotateX(52deg) translateZ(-14px)',
              borderColor: tier.rimLine,
              background: 'radial-gradient(ellipse at 50% 35%, #373e4f 0%, #1d212b 58%, #0f1117 100%)',
              boxShadow: `inset 0 0 18px ${tier.glow}`,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute left-1/2 bottom-[16px] -ml-[86px] w-[172px] h-[30px] rounded-full border border-dashed border-white/30"
            style={{ transform: 'rotateX(52deg) translateZ(-12px)' }}
          />
          {/* Subtle contact glow/shadow right beneath tires */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 bottom-[19px] -ml-[92px] w-[184px] h-[24px] rounded-full"
            style={{
              transform: 'rotateX(52deg) translateZ(-10px)',
              background: isEmpty
                ? `radial-gradient(ellipse at center, ${tier.glow} 0%, transparent 72%)`
                : 'radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, transparent 72%)',
            }}
          />

          {/* Volumetric 3D Vehicle Extrusion Slices */}
          {isEmpty ? (
            <>
              {[-10, -4, 2, 8, 12].map((z, idx) => {
                const isFront = idx === 4;
                const isBack = idx === 0;
                return (
                  <svg
                    key={z}
                    viewBox="0 0 240 96"
                    className="absolute inset-x-0 bottom-[22px] w-full h-[98px] overflow-visible"
                    style={{ transform: `translateZ(${z}px)` }}
                  >
                    <path
                      d={VEHICLE_PROFILES.touring.body}
                      className={
                        isFront
                          ? 'fill-slate-900/20 dark:fill-white/10 stroke-slate-800 dark:stroke-slate-200'
                          : isBack
                            ? 'fill-slate-900/10 dark:fill-white/5 stroke-slate-600/50 dark:stroke-white/25'
                            : 'fill-slate-900/5 dark:fill-white/[0.03] stroke-slate-500/25 dark:stroke-white/15'
                      }
                      strokeWidth={isFront ? 1.6 : 0.9}
                      strokeDasharray={isFront ? '5 3.5' : '2 4'}
                      strokeLinejoin="round"
                    />
                    {isFront && (
                      <>
                        <path
                          d={VEHICLE_PROFILES.touring.glass}
                          className="fill-slate-900/15 dark:fill-indigo-400/15 stroke-slate-700/80 dark:stroke-white/55"
                          strokeWidth="1.05"
                          strokeDasharray="4 3"
                        />
                        <path
                          d={VEHICLE_PROFILES.touring.crease}
                          fill="none"
                          className="stroke-slate-700/50 dark:stroke-white/35"
                          strokeWidth="0.9"
                          strokeLinecap="round"
                        />
                        {/* Subtle blueprint DRL headlight & tail */}
                        <path d={VEHICLE_PROFILES.touring.headlight} fill={planTier === 'fleet' ? '#fbbf24' : planTier === 'pro' ? '#818cf8' : '#38bdf8'} opacity="0.95" />
                        <path d={VEHICLE_PROFILES.touring.taillight} fill="#f43f5e" opacity="0.9" />
                      </>
                    )}
                    {(isFront || isBack) &&
                      VEHICLE_PROFILES.touring.wheels.map((wx) => (
                        <g key={wx}>
                          <circle
                            cx={wx}
                            cy="69"
                            r="15"
                            className="fill-slate-900/25 dark:fill-black/45 stroke-slate-800/80 dark:stroke-white/70"
                            strokeWidth={isFront ? 1.4 : 0.9}
                            strokeDasharray="4 3"
                          />
                          {isFront && (
                            <circle
                              cx={wx}
                              cy="69"
                              r="7.5"
                              fill="none"
                              className="stroke-slate-700/75 dark:stroke-white/50"
                              strokeWidth="1.1"
                            />
                          )}
                        </g>
                      ))}
                  </svg>
                );
              })}
            </>
          ) : (
            EXTRUSION_SLICES.map((z, idx) => {
              const isFront = idx === EXTRUSION_SLICES.length - 1;
              const isBack = idx === 0;
              const shade = 20 + Math.round((idx / (EXTRUSION_SLICES.length - 1)) * 22);
              const bodyFill = isFront
                ? `url(#${bodyGradId})`
                : `rgb(${shade}, ${shade + 2}, ${shade + 10})`;
              return (
                <svg
                  key={z}
                  viewBox="0 0 240 96"
                  className="absolute inset-x-0 bottom-[22px] w-full h-[98px] overflow-visible"
                  style={{ transform: `translateZ(${z}px)` }}
                >
                  {isFront && (
                    <defs>
                      <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#4c5266" />
                        <stop offset="46%" stopColor="#262936" />
                        <stop offset="100%" stopColor="#12141c" />
                      </linearGradient>
                      <linearGradient id={glassGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={tier.accentBright} stopOpacity="0.48" />
                        <stop offset="45%" stopColor="#0f172a" stopOpacity="0.88" />
                        <stop offset="100%" stopColor="#06070c" stopOpacity="0.96" />
                      </linearGradient>
                    </defs>
                  )}

                  {/* Body shell */}
                  <path
                    d={profile.body}
                    fill={bodyFill}
                    stroke={isFront ? 'rgba(255,255,255,0.28)' : isBack ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)'}
                    strokeWidth={isFront ? 1.15 : 0.6}
                    strokeLinejoin="round"
                  />

                  {/* Sculpted highlights & lights on outer face */}
                  {isFront && (
                    <>
                      <path
                        d={profile.glass}
                        fill={`url(#${glassGradId})`}
                        stroke="rgba(255,255,255,0.32)"
                        strokeWidth="0.9"
                      />
                      {profile.pillars.map((p, pIdx) => (
                        <path key={pIdx} d={p} stroke="#191b24" strokeWidth="2.8" />
                      ))}
                      <path
                        d={profile.crease}
                        fill="none"
                        stroke="rgba(255,255,255,0.26)"
                        strokeWidth="0.9"
                        strokeLinecap="round"
                      />
                      <path
                        d={profile.glassFloor}
                        fill="none"
                        stroke={tier.rimLine}
                        strokeWidth="0.7"
                        strokeOpacity="0.5"
                      />
                      {/* Front LED DRL */}
                      <path d={profile.headlight} fill="#f8fafc" />
                      {/* Rear taillight */}
                      <path d={profile.taillight} fill="#fb7185" />
                    </>
                  )}

                  {/* Wheels on both outer faces */}
                  {(isFront || isBack) &&
                    profile.wheels.map((wx) => (
                      <WheelSvg
                        key={wx}
                        cx={wx}
                        r={profile.wheelR}
                        accent={tier.accentBright}
                        isFrontSlice={isFront}
                      />
                    ))}
                </svg>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Floating Parallax Telemetry HUD */}
      <div className="absolute bottom-3 inset-x-3.5 flex items-end justify-between gap-2 z-20">
        {isEmpty ? (
          <div className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[16px] bg-white/80 dark:bg-[#1a1c25]/85 border border-black/[0.08] dark:border-white/[0.11]">
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-slate-900 dark:text-[#f4f4f5] truncate">
                Garaje listo para tu coche
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-[#a1a1aa]">
                Calcula llenados y autonomía exacta
              </div>
            </div>
            {onAddClick && (
              <button
                type="button"
                onClick={onAddClick}
                className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-medium bg-slate-900 dark:bg-white text-white dark:text-[#14151a] hover:opacity-90 transition-opacity cursor-pointer"
              >
                + Añadir
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Left chip: Tank Capacity + live scaleX fuel level */}
            <button
              type="button"
              ref={hudLeftRef}
              onClick={onEditClick}
              disabled={!onEditClick}
              className="flex-1 min-w-0 text-left px-3 py-2 rounded-[15px] bg-white/85 dark:bg-[#1a1c25]/90 border border-black/[0.08] dark:border-white/[0.11] will-change-transform cursor-pointer disabled:cursor-default hover:border-black/20 dark:hover:border-white/25 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-slate-500 dark:text-[#8e8f98] truncate">
                  {displayName}
                </span>
                <span className="font-display text-[13px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums shrink-0">
                  {safeTank}L
                </span>
              </div>
              <div className="w-full h-[5px] rounded-full bg-black/[0.08] dark:bg-white/[0.1] overflow-hidden">
                <div
                  className="h-full w-full origin-left rounded-full transition-transform duration-300"
                  style={{
                    transform: `scaleX(${tankPct.toFixed(3)})`,
                    background: tier.barGrad,
                  }}
                />
              </div>
            </button>

            {/* Right chip: Real Consumption & Autonomy */}
            <button
              type="button"
              ref={hudRightRef}
              onClick={() => {
                if (planTier === 'free' && onUpgradeClick) onUpgradeClick();
                else if (onEditClick) onEditClick();
              }}
              className="shrink-0 px-3 py-2 rounded-[15px] bg-white/85 dark:bg-[#1a1c25]/90 border border-black/[0.08] dark:border-white/[0.11] will-change-transform text-right cursor-pointer hover:border-black/20 dark:hover:border-white/25 transition-colors"
            >
              <div className="flex items-center justify-end gap-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-slate-500 dark:text-[#8e8f98]">
                  ~{autonomyKm} km
                </span>
                {planTier === 'free' && (
                  <i className="fa-solid fa-lock text-[8px] text-indigo-500 dark:text-indigo-300" aria-hidden="true" />
                )}
              </div>
              <div className="font-display text-[12.5px] font-medium text-slate-900 dark:text-[#f4f4f5] tabular-nums leading-tight mt-0.5">
                {safeConsumption.toFixed(1).replace('.', ',')} <span className="text-[10px] font-normal text-slate-500 dark:text-[#8e8f98]">L/100</span>
              </div>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
