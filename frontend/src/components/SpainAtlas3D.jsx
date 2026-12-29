import React, { useEffect, useId, useRef, useState } from 'react';

// Stylized clean geometric Iberian Peninsula + Balearics + Canary Islands inset (viewBox 0 0 280 176)
const IBERIA_PATH =
  'M 54 34 L 78 26 L 106 24 L 136 28 L 166 28 L 194 38 L 214 34 L 222 44 L 212 60 L 198 70 L 188 84 L 186 100 L 178 118 L 160 132 L 138 140 L 114 146 L 94 142 L 80 134 L 68 128 L 62 110 L 58 92 L 54 74 L 46 58 L 46 42 Z';
const PORTUGAL_CUT =
  'M 54 58 L 66 58 L 68 78 L 66 96 L 68 118 L 62 110 L 58 92 L 54 74 Z';
const BALEARICS_PATHS = [
  'M 218 82 L 232 79 L 236 88 L 224 94 Z',
  'M 242 74 L 250 75 L 250 82 L 243 81 Z',
  'M 206 94 L 213 94 L 212 101 L 205 99 Z',
];
const CANARY_PATHS = [
  'M 22 146 L 28 145 L 27 151 L 21 151 Z',
  'M 34 147 L 42 144 L 46 150 L 38 153 Z',
  'M 52 150 L 60 147 L 63 153 L 54 155 Z',
  'M 68 144 L 73 142 L 74 150 L 69 152 Z',
];

const HUBS = [
  { name: 'Madrid', slug: 'madrid', x: 122, y: 74 },
  { name: 'Barcelona', slug: 'barcelona', x: 204, y: 50 },
  { name: 'Valencia', slug: 'valencia', x: 174, y: 86 },
  { name: 'Sevilla', slug: 'sevilla', x: 90, y: 122 },
  { name: 'Bilbao', slug: 'vizcaya', x: 132, y: 31 },
  { name: 'Zaragoza', slug: 'zaragoza', x: 162, y: 52 },
  { name: 'Málaga', slug: 'malaga', x: 112, y: 133 },
  { name: 'A Coruña', slug: 'a-coruna', x: 58, y: 34 },
  { name: 'Palma', slug: 'baleares', x: 227, y: 86 },
  { name: 'Las Palmas', slug: 'las-palmas', x: 57, y: 151 },
  { name: 'Tenerife', slug: 'santa-cruz-de-tenerife', x: 40, y: 148 },
];

const EXTRUSION_SLICES = [-10, -7, -4, -1, 2];

export default function SpainAtlas3D({ totalProvinces = 52 }) {
  const uid = useId().replace(/:/g, '');
  const mapGradId = `wg-atlas-map-${uid}`;
  const glowGradId = `wg-atlas-glow-${uid}`;

  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const mapRef = useRef(null);
  const glareRef = useRef(null);
  const shadowRef = useRef(null);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 8, ry: -8, ty: 0, gx: 50, gy: 50, gAlpha: 0 });

  const [activeHub, setActiveHub] = useState(HUBS[0]);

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

      const idleRx = reduced ? 7 : 7 + Math.sin(t * 0.7) * 3.2;
      const idleRy = reduced ? -7 : -7 + Math.cos(t * 0.5) * 7.5;
      const idleTy = reduced ? 0 : Math.sin(t * 1.1) * 3.5;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.2 : idleTy;
      const goalAlpha = tgt.active ? 1 : 0;

      const ease = 1 - Math.exp(-(tgt.active ? 8.0 : 3.2) * dt);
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
      if (mapRef.current) {
        mapRef.current.style.transform = `translateZ(18px) rotateX(${(14 + cur.rx * 0.35).toFixed(2)}deg) rotateY(${(cur.ry * 0.25).toFixed(2)}deg)`;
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

  const goToProvince = (slug) => {
    if (window.spaNavigate) window.spaNavigate(`/gasolineras/${slug}`);
    else window.location.href = `/gasolineras/${slug}`;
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
      className="relative w-full max-w-[460px] mx-auto py-3 select-none"
      style={{ contain: 'layout', touchAction: 'pan-y' }}
      aria-label="Mapa 3D interactivo de provincias de España"
    >
      {/* Pre-blurred ambient ground shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="w-[86%] h-7 rounded-full pointer-events-none will-change-transform absolute bottom-0 left-1/2 -ml-[43%]"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.42) 0%, rgba(107,98,242,0.22) 44%, transparent 74%)',
        }}
      />

      {/* 3D Extruded Obsidian Atlas Card */}
      <div
        ref={cardRef}
        className="relative w-full h-[272px] sm:h-[292px] will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'perspective(960px) rotateX(8deg) rotateY(-8deg)',
        }}
      >
        {/* Solid metallic back depth layers */}
        {[-6, -3].map((z, idx) => (
          <div
            key={z}
            aria-hidden="true"
            className="absolute inset-0 rounded-[26px] pointer-events-none"
            style={{
              transform: `translateZ(${z}px)`,
              background: idx === 0 ? '#07080b' : '#161822',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          />
        ))}

        {/* Front Glass Surface */}
        <div
          className="absolute inset-0 rounded-[26px] overflow-hidden border border-white/[0.15] p-4 sm:p-5 flex flex-col justify-between"
          style={{
            transform: 'translateZ(0px)',
            background: 'linear-gradient(148deg, #1b1d28 0%, #0e0f15 54%, #151722 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
          }}
        >
          {/* Top hairline highlight */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent 8%, rgba(129,122,255,0.92) 45%, rgba(52,211,153,0.75) 70%, transparent 92%)' }}
          />

          {/* Subtle ambient radial glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 52% 46%, rgba(107,98,242,0.24) 0%, rgba(52,211,153,0.07) 40%, transparent 72%)' }}
          />

          {/* Perspective grid backdrop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-[0.09]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
              maskImage: 'radial-gradient(ellipse at 50% 50%, black 20%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 50% 50%, black 20%, transparent 80%)',
            }}
          />

          {/* GPU-only sweeping glare */}
          <div
            ref={glareRef}
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 -ml-[160px] -mt-[130px] w-[320px] h-[260px] rounded-full pointer-events-none will-change-transform z-10"
            style={{
              opacity: 0,
              background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.04) 44%, transparent 72%)',
            }}
          />

          {/* Top HUD */}
          <div className="relative z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="font-mono text-[9.5px] tracking-[0.14em] uppercase text-white/65 truncate">
                ATLAS 3D · {totalProvinces} PROVINCIAS
              </span>
            </div>
            <span className="font-mono text-[9px] tracking-[0.08em] uppercase px-2 py-0.5 rounded-full border border-indigo-400/35 bg-indigo-500/15 text-indigo-200 shrink-0">
              MITECO · LIVE
            </span>
          </div>

          {/* 3D Extruded Floating Map of Spain */}
          <div className="relative flex-1 flex items-center justify-center my-1" style={{ transformStyle: 'preserve-3d' }}>
            <div
              ref={mapRef}
              className="relative w-full max-w-[300px] h-[168px] will-change-transform"
              style={{
                transformStyle: 'preserve-3d',
                transform: 'translateZ(18px) rotateX(14deg)',
              }}
            >
              {EXTRUSION_SLICES.map((z, idx) => {
                const isTop = idx === EXTRUSION_SLICES.length - 1;
                const fillTone = isTop
                  ? `url(#${mapGradId})`
                  : idx === 0
                    ? '#090a0e'
                    : `rgb(${22 + idx * 7}, ${25 + idx * 7}, ${36 + idx * 9})`;
                return (
                  <svg
                    key={z}
                    viewBox="0 0 280 176"
                    className="absolute inset-0 w-full h-full overflow-visible"
                    style={{ transform: `translateZ(${z}px)` }}
                  >
                    {isTop && (
                      <defs>
                        <linearGradient id={mapGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#353b54" />
                          <stop offset="52%" stopColor="#202436" />
                          <stop offset="100%" stopColor="#141724" />
                        </linearGradient>
                        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
                          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                    )}

                    {/* Peninsula */}
                    <path
                      d={IBERIA_PATH}
                      fill={fillTone}
                      stroke={isTop ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.05)'}
                      strokeWidth={isTop ? 1.15 : 0.6}
                      strokeLinejoin="round"
                    />
                    {isTop && (
                      <path
                        d={PORTUGAL_CUT}
                        fill="rgba(7,8,12,0.45)"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="0.8"
                      />
                    )}

                    {/* Balearic Islands */}
                    {BALEARICS_PATHS.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill={fillTone}
                        stroke={isTop ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.05)'}
                        strokeWidth={isTop ? 0.95 : 0.5}
                      />
                    ))}

                    {/* Canary Islands inset box */}
                    {isTop && (
                      <rect
                        x="14"
                        y="134"
                        width="68"
                        height="30"
                        rx="6"
                        fill="rgba(255,255,255,0.03)"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="0.7"
                        strokeDasharray="2.5 2.5"
                      />
                    )}
                    {CANARY_PATHS.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill={fillTone}
                        stroke={isTop ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.05)'}
                        strokeWidth={isTop ? 0.85 : 0.5}
                      />
                    ))}

                    {/* Subtle connection arcs from Madrid hub on top layer */}
                    {isTop &&
                      HUBS.slice(1, 8).map((h) => (
                        <line
                          key={h.slug}
                          x1={HUBS[0].x}
                          y1={HUBS[0].y}
                          x2={h.x}
                          y2={h.y}
                          stroke={activeHub?.slug === h.slug ? '#34d399' : '#818cf8'}
                          strokeOpacity={activeHub?.slug === h.slug ? 0.72 : 0.24}
                          strokeWidth={activeHub?.slug === h.slug ? 1.1 : 0.65}
                          strokeDasharray="2 3"
                        />
                      ))}

                    {/* Interactive Province Beacon Pins */}
                    {isTop &&
                      HUBS.map((hub) => {
                        const isActive = activeHub?.slug === hub.slug;
                        return (
                          <g
                            key={hub.slug}
                            onMouseEnter={() => setActiveHub(hub)}
                            onClick={() => goToProvince(hub.slug)}
                            className="cursor-pointer"
                          >
                            {isActive && (
                              <circle cx={hub.x} cy={hub.y} r="10" fill={`url(#${glowGradId})`} />
                            )}
                            <circle
                              cx={hub.x}
                              cy={hub.y}
                              r={isActive ? 4.2 : 2.7}
                              fill={isActive ? '#34d399' : '#a5a0ff'}
                              stroke="#0b0c12"
                              strokeWidth="1.2"
                            />
                            <circle cx={hub.x} cy={hub.y} r="9" fill="transparent" />
                          </g>
                        );
                      })}
                  </svg>
                );
              })}
            </div>
          </div>

          {/* Bottom Interactive Hub Strip */}
          <div className="relative z-20 flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => goToProvince(activeHub.slug)}
              className="flex items-center gap-2 min-w-0 text-left group cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <div className="min-w-0 leading-tight">
                <span className="font-display text-[13px] font-medium text-white group-hover:text-emerald-300 transition-colors block truncate">
                  {activeHub.name}
                </span>
                <span className="font-mono text-[9px] text-white/45 uppercase tracking-[0.06em]">
                  Abrir comparador →
                </span>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {HUBS.slice(0, 3).map((hub) => (
                <button
                  key={hub.slug}
                  type="button"
                  onMouseEnter={() => setActiveHub(hub)}
                  onClick={() => goToProvince(hub.slug)}
                  className={`px-2 py-1 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                    activeHub?.slug === hub.slug
                      ? 'bg-white text-[#111217]'
                      : 'bg-white/[0.07] text-white/75 hover:bg-white/[0.14]'
                  }`}
                >
                  {hub.name === 'Barcelona' ? 'BCN' : hub.name === 'Valencia' ? 'VLC' : 'MAD'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
