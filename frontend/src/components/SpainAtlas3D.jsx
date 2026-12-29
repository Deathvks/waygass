import React, { useEffect, useId, useRef, useState } from 'react';

// Natural Earth 50m simplified real geographic contours (projected to viewBox 0 0 286 184)
const SPAIN_PATHS = [
  'M 155.5 22.6 L 155.5 23.3 L 156.2 24.3 L 162.2 25.9 L 160.9 29.2 L 161.3 29.6 L 161.8 29.9 L 164.1 28.6 L 173.5 31.8 L 173.9 32.4 L 176.6 34.6 L 181.6 34 L 186.1 36.7 L 197.8 36.7 L 198 36.5 L 198.2 34.5 L 198.5 33.8 L 199 33.7 L 200.2 33.8 L 210.4 36.7 L 212.1 41.6 L 216.6 40.4 L 221.5 43.2 L 222.3 43.3 L 223.4 42.7 L 225.2 42 L 228.3 42.6 L 231.7 43.4 L 233.1 43.5 L 237.3 41.3 L 242.9 41.8 L 243.4 43 L 244.2 43.5 L 244.6 44.6 L 243 45.1 L 242.1 45.2 L 241.8 47 L 243.5 51.3 L 223.2 64.2 L 214.2 66 L 207.9 67.9 L 204.8 68.6 L 201.1 71.9 L 199.3 73.3 L 200.7 73.7 L 202.4 75.3 L 197.2 77.4 L 181.1 98.8 L 181.1 100.8 L 183.2 107.8 L 190.3 113.7 L 177.7 122.4 L 172.6 133.1 L 172.4 134.3 L 174.2 135.9 L 163.6 137.2 L 158.1 140.6 L 155.4 143.7 L 152.9 149.3 L 149.9 152.6 L 148.6 153.2 L 146.5 151.8 L 144 151.5 L 141.5 152 L 140.2 153.2 L 138.1 153.8 L 110.5 153.7 L 109.3 154.1 L 108.2 155.5 L 105.2 157.9 L 100.6 158 L 96.5 159.5 L 95.4 160.5 L 93.7 163.2 L 93.2 165.2 L 92.8 165.2 L 92.4 164.7 L 91.7 164.9 L 91.4 166.4 L 89.8 167.1 L 81.3 164.1 L 74.8 153.5 L 76.3 151.2 L 77.5 150.2 L 78.2 149.9 L 76.4 150 L 75.1 151.5 L 73.4 149.1 L 66.6 144.4 L 67 143.3 L 66.9 142.8 L 65.8 144 L 65 144.3 L 61.5 144.1 L 57.4 144.7 L 56.4 139.8 L 55.9 138 L 55.7 136.7 L 56.8 133.9 L 57.9 132.8 L 59.4 130.5 L 61.3 128.5 L 63.3 128 L 64.1 127.7 L 64.9 126.2 L 65.3 124.9 L 65 124.8 L 62.7 125.1 L 58.5 119.7 L 59.6 114.6 L 60.7 113.5 L 62.3 112.4 L 63.7 110.8 L 64.4 109.3 L 64.6 107.9 L 63.8 106.9 L 61.5 106.4 L 59.2 102.4 L 58.7 99.9 L 55.2 96.1 L 56.6 95.7 L 62.5 95.7 L 63.7 95.2 L 63.9 95 L 65 93.4 L 66.1 90.7 L 66.4 89 L 66 88.3 L 64.1 86.6 L 64 86.1 L 67.9 82.7 L 65.8 69.6 L 76.9 60.9 L 77.8 58 L 72.5 56.6 L 71.2 51.3 L 62 50.6 L 57.5 53.5 L 48.5 52.5 L 47.2 53.1 L 45.4 53.9 L 44.4 53.9 L 44 53.7 L 43.9 53.4 L 43.1 52.3 L 43.3 51.6 L 44.8 49.9 L 42.4 47.5 L 32.2 51.7 L 31.7 51.3 L 31.6 48.2 L 33.6 46.1 L 35 44.8 L 34.3 44.6 L 32.8 44.6 L 32.9 43.7 L 33.6 43.2 L 34.3 42.2 L 33.5 41.7 L 32.9 41 L 32.9 39.2 L 33.1 38.5 L 32.9 37.7 L 29.8 38.7 L 29 38.6 L 29 37.2 L 30.7 35.2 L 30.9 34.6 L 25.5 31.1 L 25.5 29.9 L 26.5 27.2 L 27.9 26.4 L 29.2 25.9 L 31.8 24.1 L 35.4 24.4 L 37.7 24 L 39.7 23.1 L 40.9 22.8 L 42.7 22 L 42.7 20.9 L 42 20 L 42.6 19.3 L 52.3 15.6 L 63.5 19.8 L 84.7 18 L 107.8 22.5 L 123.8 20.4 L 125.3 20.6 L 127.1 21.8 L 133.6 23.3 L 135.3 22 L 136.6 21.7 L 141.3 22.5 L 146 24.2 L 155.5 22.6 Z',
  'M 214.6 115.4 L 214.2 115.7 L 213.1 115.5 L 211.4 115.5 L 211.3 114.7 L 211.6 114.1 L 211.9 113.6 L 212.9 114.7 L 214.6 114.9 L 214.6 115.4 Z',
  'M 241.7 93.5 L 243.4 94.2 L 245.2 93.6 L 246.1 93.8 L 247 94.1 L 247.3 95.3 L 243.5 101.4 L 241.9 102.5 L 240.5 103.1 L 237.5 101.8 L 235.7 101.5 L 235.2 101 L 234.8 99 L 234 98.4 L 232.8 98.1 L 231.8 98.6 L 230.5 99.7 L 229.7 98.6 L 228.6 98.4 L 228.2 97.8 L 228.2 97 L 235.4 92.3 L 237.5 91.2 L 242 90 L 242.6 90.2 L 242.1 90.9 L 242.1 91.2 L 242.7 91.6 L 242.5 92.1 L 242 92.6 L 241.7 93.5 Z',
  'M 261.8 92.5 L 261.5 92.7 L 256.1 90.5 L 254.3 90.2 L 253.9 89.9 L 254 88.7 L 254.1 88.2 L 257.7 87.9 L 260.6 88.8 L 262.2 91 L 262.3 91.4 L 261.8 92.5 Z',
  'M 212 110.6 L 211.4 111.8 L 208.8 111.4 L 208.2 110.9 L 210.4 107.4 L 214.1 106.6 L 215 107.3 L 215.2 108.3 L 212.9 110.3 L 212 110.6 Z',
];

const PRT_PATH =
  'M 33.5 51.4 L 42.4 47.5 L 44.8 49.9 L 43.3 51.6 L 43.1 52.3 L 43.9 53.4 L 44 53.7 L 44.4 53.9 L 45.4 53.9 L 47.2 53.1 L 48.5 52.5 L 57.5 53.5 L 62 50.6 L 71.2 51.3 L 72.5 56.6 L 73.5 56.8 L 75.2 56.8 L 76.6 57.2 L 77.8 58 L 78.1 58.8 L 78.3 59.4 L 65.8 69.6 L 67.9 82.7 L 64 86.1 L 64.1 86.6 L 66 88.3 L 66.4 89 L 66.1 90.7 L 65 93.4 L 63.9 95 L 63.7 95.2 L 62.5 95.7 L 56.6 95.7 L 55.2 96.1 L 58.7 99.9 L 59.2 102.4 L 61.5 106.4 L 63.8 106.9 L 64.6 107.9 L 64.4 109.3 L 63.7 110.8 L 62.3 112.4 L 60.7 113.5 L 59.6 114.6 L 58.5 119.7 L 62.7 125.1 L 65 124.8 L 65.3 124.9 L 64.9 126.2 L 64.1 127.7 L 63.3 128 L 61.3 128.5 L 59.4 130.5 L 57.9 132.8 L 56.8 133.9 L 55.7 136.7 L 55.9 138 L 56.4 139.8 L 57.4 144.7 L 55.9 144.9 L 50 148.1 L 36.6 145.8 L 29.6 147.6 L 30.9 145 L 32.9 139.8 L 32.8 136.6 L 33.2 133.9 L 32.7 131.1 L 31.7 129.4 L 33.1 125 L 32.9 122.7 L 31.7 119.9 L 35.4 120.3 L 34.3 119.2 L 33.1 118.5 L 26.3 120 L 25.9 119.8 L 26.1 118.1 L 25.2 115.7 L 26.5 115.1 L 28 115 L 29.2 114 L 30 112.9 L 29.6 110.9 L 30.7 109.1 L 33.2 107.5 L 31.9 107.7 L 30.4 108.7 L 28 112.3 L 27.2 114.1 L 21.3 114.3 L 23.1 102.4 L 24 101.4 L 25.2 100.7 L 27 98.4 L 29.5 92.9 L 32.4 87.2 L 32.2 86.4 L 31.6 85.9 L 31.8 84.3 L 33.6 77.5 L 34.3 76.7 L 35.1 74.7 L 35.3 71.5 L 35.6 69.2 L 35.5 68.1 L 35.3 66.8 L 34.2 64.2 L 33 58.8 L 32.9 57 L 33.9 56.1 L 32.3 56 L 31.6 54.8 L 31.7 53.5 L 33.5 51.4 Z';

// Canary Islands rendered inside a neat bottom-right inset (shifted +182, -7 from raw coords)
const CANARY_OFFSET_X = 182;
const CANARY_OFFSET_Y = -7;
const CANARY_PATHS = [
  'M 42 164.6 L 40.7 168.1 L 39.5 169.5 L 38.8 170 L 37 170.4 L 34.9 168.2 L 33.8 165.9 L 33.2 165.2 L 34.1 164.6 L 35.5 164.7 L 38.5 164.3 L 39.2 164.1 L 42.2 161.8 L 45.2 161.5 L 45.3 162.3 L 42 164.6 Z',
  'M 82.3 156.4 L 81.3 157.4 L 80.1 157 L 80.7 154.8 L 81.2 154.1 L 83.3 153.1 L 85.1 152.7 L 85.6 151.7 L 86.2 151.3 L 86.8 151.9 L 86.4 152.6 L 86 154.9 L 84.8 155.6 L 82.3 156.4 Z',
  'M 74.9 167.9 L 72.8 169.6 L 70.7 169.2 L 70.4 168.9 L 72.5 168.5 L 74.4 167.1 L 75.6 164.2 L 77.5 160.9 L 77.9 159.5 L 78.7 159 L 79.7 158.9 L 80.1 159 L 80.6 159.8 L 80.6 161.4 L 80.1 164.1 L 79.1 166.5 L 74.9 167.9 Z',
  'M 56.4 168.2 L 56.3 169.4 L 56.6 170.6 L 56.5 172.4 L 55.8 173.4 L 53.9 174.4 L 52.4 174.2 L 51.6 173.8 L 50.1 172.2 L 50.1 170.6 L 51.4 169.5 L 52 168.1 L 56.4 168.2 Z',
  'M 28.9 170.1 L 28.2 170.3 L 27.5 169.9 L 26.7 168.7 L 27.2 167.7 L 27.7 167.3 L 28.4 167.4 L 29.7 168.1 L 30.1 168.8 L 30.2 169.2 L 28.9 170.1 Z',
  'M 18 173.4 L 16.5 176 L 14.7 175 L 14.2 174.7 L 13.8 174.2 L 15.6 174.1 L 17.5 172.8 L 18 173.4 Z',
  'M 18.9 162.8 L 18.5 162.9 L 18.1 161.7 L 16.3 158.7 L 17.4 157.4 L 19.4 157.3 L 20.2 158.3 L 20.5 159.2 L 20.1 159.8 L 20.2 160.9 L 20 161.7 L 18.9 162.8 Z',
];

const HUBS = [
  { name: 'Madrid', slug: 'madrid', x: 122.1, y: 81.3 },
  { name: 'Barcelona', slug: 'barcelona', x: 224.8, y: 62.2 },
  { name: 'Valencia', slug: 'valencia', x: 180.2, y: 99.8 },
  { name: 'Sevilla', slug: 'sevilla', x: 82.3, y: 140.6 },
  { name: 'Bilbao', slug: 'vizcaya', x: 135.5, y: 25.5 },
  { name: 'Zaragoza', slug: 'zaragoza', x: 171.3, y: 57.1 },
  { name: 'Málaga', slug: 'malaga', x: 109.6, y: 153.7 },
  { name: 'A Coruña', slug: 'a-coruna', x: 39.9, y: 23.5 },
  { name: 'Palma', slug: 'baleares', x: 233.1, y: 97.9 },
  { name: 'Las Palmas', slug: 'las-palmas', x: 55.9 + CANARY_OFFSET_X, y: 168.6 + CANARY_OFFSET_Y },
  { name: 'Tenerife', slug: 'santa-cruz-de-tenerife', x: 43.3 + CANARY_OFFSET_X, y: 163.3 + CANARY_OFFSET_Y },
];

const EXTRUSION_SLICES = [-12, -8, -5, -2, 1, 4];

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
  const currentRef = useRef({ rx: 7, ry: -7, ty: 0, gx: 50, gy: 50, gAlpha: 0 });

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

      const idleRx = reduced ? 6 : 6 + Math.sin(t * 0.7) * 3.0;
      const idleRy = reduced ? -6 : -6 + Math.cos(t * 0.5) * 7.5;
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
        mapRef.current.style.transform = `translateZ(18px) rotateX(${(12 + cur.rx * 0.35).toFixed(2)}deg) rotateY(${(cur.ry * 0.25).toFixed(2)}deg)`;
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
        className="relative w-full h-[292px] sm:h-[308px] will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: 'perspective(960px) rotateX(7deg) rotateY(-7deg)',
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

          {/* 3D Extruded Real Natural Earth Map of Spain */}
          <div className="relative flex-1 flex items-center justify-center my-1" style={{ transformStyle: 'preserve-3d' }}>
            <div
              ref={mapRef}
              className="relative w-full max-w-[330px] h-[196px] will-change-transform"
              style={{
                transformStyle: 'preserve-3d',
                transform: 'translateZ(18px) rotateX(12deg)',
              }}
            >
              {EXTRUSION_SLICES.map((z, idx) => {
                const isTop = idx === EXTRUSION_SLICES.length - 1;
                const fillTone = isTop
                  ? `url(#${mapGradId})`
                  : idx === 0
                    ? '#07080c'
                    : `rgb(${20 + idx * 7}, ${23 + idx * 8}, ${34 + idx * 10})`;
                return (
                  <svg
                    key={z}
                    viewBox="0 0 286 184"
                    className="absolute inset-0 w-full h-full overflow-visible"
                    style={{ transform: `translateZ(${z}px)` }}
                  >
                    {isTop && (
                      <defs>
                        <linearGradient id={mapGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#3c4362" />
                          <stop offset="52%" stopColor="#23283d" />
                          <stop offset="100%" stopColor="#141827" />
                        </linearGradient>
                        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
                          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                    )}

                    {/* Subtle Portugal silhouette for instant Iberian recognition */}
                    {isTop && (
                      <path
                        d={PRT_PATH}
                        fill="rgba(10,12,18,0.55)"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="0.7"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Real Spain Peninsula + Balearic Islands */}
                    {SPAIN_PATHS.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill={fillTone}
                        stroke={isTop ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.05)'}
                        strokeWidth={isTop ? 0.95 : 0.45}
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Canary Islands inset box */}
                    {isTop && (
                      <rect
                        x="189"
                        y="139"
                        width="87"
                        height="37"
                        rx="6"
                        fill="rgba(255,255,255,0.03)"
                        stroke="rgba(255,255,255,0.18)"
                        strokeWidth="0.7"
                        strokeDasharray="2.5 2.5"
                      />
                    )}
                    <g transform={`translate(${CANARY_OFFSET_X}, ${CANARY_OFFSET_Y})`}>
                      {CANARY_PATHS.map((d, i) => (
                        <path
                          key={i}
                          d={d}
                          fill={fillTone}
                          stroke={isTop ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.05)'}
                          strokeWidth={isTop ? 0.8 : 0.4}
                          strokeLinejoin="round"
                        />
                      ))}
                    </g>

                    {/* Connection arcs from Madrid hub on top layer */}
                    {isTop &&
                      HUBS.slice(1, 9).map((h) => (
                        <line
                          key={h.slug}
                          x1={HUBS[0].x}
                          y1={HUBS[0].y}
                          x2={h.x}
                          y2={h.y}
                          stroke={activeHub?.slug === h.slug ? '#34d399' : '#818cf8'}
                          strokeOpacity={activeHub?.slug === h.slug ? 0.78 : 0.25}
                          strokeWidth={activeHub?.slug === h.slug ? 1.1 : 0.6}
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
                              <circle cx={hub.x} cy={hub.y} r="10.5" fill={`url(#${glowGradId})`} />
                            )}
                            <circle
                              cx={hub.x}
                              cy={hub.y}
                              r={isActive ? 4.2 : 2.6}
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
