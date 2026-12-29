import React, { useEffect, useRef, useState } from 'react';
import { Button, SegmentedControl } from 'glisse';
import { toast } from 'sonner';

const PLANS = [
  {
    id: 'free',
    name: 'Gratis',
    badge: 'FREE',
    subtitle: 'Para consultar precios cada día sin pagar nada.',
    monthlyPrice: '0',
    annualMonthlyPrice: '0',
    annualTotal: '0 €',
    priceNoteMonthly: 'Gratis para siempre',
    priceNoteAnnual: 'Gratis para siempre',
    cta: 'Plan actual',
    cardFinish: {
      bg: 'linear-gradient(135deg, #272930 0%, #15161b 52%, #202229 100%)',
      edge: '#181a20',
      edgeDeep: '#0a0b0e',
      topLine: 'linear-gradient(90deg, transparent 12%, rgba(255,255,255,0.45) 50%, transparent 88%)',
      ambientTint: 'rgba(200,205,220,0.12)',
      badgeClass: 'text-white/80 border-white/20 bg-white/10',
      chipBg: 'linear-gradient(135deg, rgba(210,214,224,0.32) 0%, rgba(120,124,136,0.14) 50%, rgba(210,214,224,0.25) 100%)',
      dotColor: 'bg-slate-300',
      tagline: 'Acceso Básico'
    },
    features: [
      { icon: 'fa-map-location-dot', title: 'Mapa y lista en tiempo real', desc: 'Precios oficiales en toda España con GPS y búsqueda.' },
      { icon: 'fa-clock', title: 'Horarios y comunidad', desc: 'Estado abierto/cerrado y avisos de otros conductores.' },
      { icon: 'fa-soap', title: 'Servicios en cada ficha', desc: 'Consulta lavado, agua y aire, tienda o cafetería al abrir Detalles.' },
      { icon: 'fa-car', title: '1 vehículo y 3 favoritas', desc: 'Lo justo para controlar tu coche habitual.' }
    ]
  },
  {
    id: 'pro',
    name: 'Pro',
    badge: 'PRO',
    highlight: 'Más popular',
    subtitle: 'Se paga solo en 2 depósitos eligiendo dónde llenar.',
    monthlyPrice: '2,49',
    annualMonthlyPrice: '1,66',
    annualTotal: '19,99 €/año',
    monthlyOriginal: '2,49 €',
    priceNoteMonthly: 'Sin permanencia · cancela cuando quieras',
    priceNoteAnnual: '≈ 0,05 €/día · ahorras 4 meses al año',
    cta: 'Unirme a la lista Pro',
    cardFinish: {
      bg: 'linear-gradient(135deg, #21222d 0%, #0d0e14 48%, #1a1b27 100%)',
      edge: '#1e1f29',
      edgeDeep: '#06070a',
      topLine: 'linear-gradient(90deg, transparent 10%, rgba(129,122,255,0.9) 50%, transparent 90%)',
      ambientTint: 'rgba(107,98,242,0.2)',
      badgeClass: 'text-white border-white/30 bg-white/12',
      chipBg: 'linear-gradient(135deg, rgba(240,240,248,0.45) 0%, rgba(160,164,185,0.2) 50%, rgba(240,240,248,0.34) 100%)',
      dotColor: 'bg-emerald-400',
      tagline: 'Ahorro Inteligente'
    },
    features: [
      { icon: 'fa-ban', title: 'Sin anuncios', desc: 'Navega limpio por la app, el blog y todas las provincias.' },
      { icon: 'fa-bell', title: 'Alertas de precio', desc: 'Aviso automático cuando una favorita baje del precio que marques.' },
      { icon: 'fa-id-card', title: 'Descuentos de fidelización', desc: 'Aplica Waylet, Moeve/Cepsa Gow y más directo al precio real.' },
      { icon: 'fa-filter', title: 'Filtro por servicios', desc: 'Encuentra al instante gasolineras baratas con lavado, aire o tienda.' },
      { icon: 'fa-chart-line', title: 'Ahorro y tendencia (30–90 días)', desc: 'Sabe si conviene llenar hoy y cuánto llevas ahorrado este mes.' },
      { icon: 'fa-heart', title: 'Favoritas ilimitadas y 3 coches', desc: 'Con tu consumo real (L/100 km) en vez de la estimación fija.' }
    ]
  },
  {
    id: 'fleet',
    name: 'Flota',
    badge: 'FLOTA',
    highlight: 'Autónomos',
    subtitle: 'Pensado para repartidores, comerciales y familias.',
    monthlyPrice: '4,99',
    annualMonthlyPrice: '3,33',
    annualTotal: '39,99 €/año',
    monthlyOriginal: '4,99 €',
    priceNoteMonthly: 'Sin permanencia · flexible cada mes',
    priceNoteAnnual: 'Menos que un café al mes por todo tu equipo',
    cta: 'Reservar plan Flota',
    cardFinish: {
      bg: 'linear-gradient(135deg, #2b2419 0%, #110f0b 48%, #221c13 100%)',
      edge: '#282116',
      edgeDeep: '#090705',
      topLine: 'linear-gradient(90deg, transparent 10%, rgba(245,196,105,0.85) 50%, transparent 90%)',
      ambientTint: 'rgba(245,180,75,0.16)',
      badgeClass: 'text-amber-200 border-amber-300/35 bg-amber-300/10',
      chipBg: 'linear-gradient(135deg, rgba(245,212,140,0.5) 0%, rgba(180,140,70,0.22) 50%, rgba(245,212,140,0.38) 100%)',
      dotColor: 'bg-amber-300',
      tagline: 'Autónomos & Flota'
    },
    features: [
      { icon: 'fa-check-double', title: 'Todo lo incluido en Pro', desc: 'Sin anuncios, alertas, fidelización, filtros e históricos.' },
      { icon: 'fa-car-side', title: 'Hasta 10 vehículos', desc: 'Cada uno con su combustible, depósito y consumo real.' },
      { icon: 'fa-route', title: 'Comparador en ruta', desc: 'Marca origen y destino para repostar barato sin desviarte.' },
      { icon: 'fa-file-csv', title: 'Exportar gastos (CSV / PDF)', desc: 'Listo para contabilidad, facturas o control de empresa.' },
      { icon: 'fa-headset', title: 'Soporte prioritario', desc: 'Atención rápida y acceso anticipado a nuevas funciones.' }
    ]
  }
];

function MembershipCard3D({ plan }) {
  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const ambientGlareRef = useRef(null);
  const shadowRef = useRef(null);
  const tintRef = useRef(plan.cardFinish.ambientTint);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 6, ry: -10, ty: 0, scale: 1, gx: 50, gy: 50, gAlpha: 0 });

  tintRef.current = plan.cardFinish.ambientTint;

  useEffect(() => {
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

      const idleRx = reduced ? 4 : 5 + Math.sin(t * 0.9) * 5;
      const idleRy = reduced ? -6 : -8 + Math.cos(t * 0.65) * 11;
      const idleTy = reduced ? 0 : Math.sin(t * 1.15) * 6;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.25 : idleTy;
      const goalScale = tgt.active ? 1.035 : 1;
      const goalAlpha = tgt.active ? 1 : 0;

      // Suavizado exponencial independiente de Hz (idéntico en 60/120/144/240 fps)
      const ease = 1 - Math.exp(-(tgt.active ? 7.5 : 3.6) * dt);
      const alphaEase = 1 - Math.exp(-5.0 * dt);
      const glareEase = 1 - Math.exp(-8.5 * dt);

      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.scale += (goalScale - cur.scale) * ease;
      cur.gAlpha += (goalAlpha - cur.gAlpha) * alphaEase;
      if (tgt.active) {
        cur.gx += (tgt.gx - cur.gx) * glareEase;
        cur.gy += (tgt.gy - cur.gy) * glareEase;
      }

      const ambOffsetX = Math.sin(t * 0.65) * 76;
      const ambOffsetY = Math.cos(t * 0.5) * 32 - 14;
      const ptrOffsetX = (cur.gx - 50) * 2.7;
      const ptrOffsetY = (cur.gy - 50) * 1.65;

      if (cardRef.current) {
        cardRef.current.style.transform = `perspective(1000px) translate3d(0, ${cur.ty.toFixed(2)}px, 0) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg) scale3d(${cur.scale.toFixed(4)}, ${cur.scale.toFixed(4)}, 1)`;
      }
      if (ambientGlareRef.current) {
        ambientGlareRef.current.style.transform = `translate3d(${ambOffsetX.toFixed(1)}px, ${ambOffsetY.toFixed(1)}px, 0)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.transform = `translate3d(${ptrOffsetX.toFixed(1)}px, ${ptrOffsetY.toFixed(1)}px, 0)`;
      }
      if (shadowRef.current) {
        const s = 1 - cur.ty * 0.012;
        shadowRef.current.style.transform = `translate3d(${(-cur.ry * 0.9).toFixed(1)}px, 0, 0) scale(${s.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && visible) {
        prev = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    let observer;
    if (typeof IntersectionObserver !== 'undefined' && wrapRef.current) {
      observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) startLoop();
        },
        { threshold: 0.01 }
      );
      observer.observe(wrapRef.current);
    }

    startLoop();
    return () => {
      visible = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, []);

  const handleMove = (clientX, clientY) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    targetRef.current = {
      active: true,
      ry: (px - 0.5) * 34,
      rx: (0.5 - py) * 24,
      gx: px * 100,
      gy: py * 100
    };
  };

  const resetTilt = () => {
    targetRef.current.active = false;
  };

  const f = plan.cardFinish;

  return (
    <div
      ref={wrapRef}
      className="relative flex flex-col items-center justify-center px-8 py-5 -mx-8 -my-2 select-none"
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={resetTilt}
    >
      <div
        ref={cardRef}
        className="relative w-[256px] sm:w-[272px] h-[156px] sm:h-[164px] cursor-grab active:cursor-grabbing"
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform'
        }}
      >
        {/* Capas de canto metálico 3D real (2 placas ligeras = mismo grosor, 60% menos capas GPU) */}
        {[2, 5].map((z) => (
          <div
            key={z}
            aria-hidden="true"
            className="absolute inset-0 rounded-[20px] pointer-events-none transition-colors duration-300"
            style={{
              transform: `translateZ(-${z}px)`,
              background: z === 5 ? f.edgeDeep : f.edge,
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          />
        ))}

        {/* Cara frontal metálica cepillada */}
        <div
          className="absolute inset-0 rounded-[20px] overflow-hidden border border-white/20 flex flex-col justify-between p-5 text-left transition-all duration-500"
          style={{
            transform: 'translateZ(0px)',
            background: f.bg,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(255,255,255,0.06)'
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(115deg, rgba(255,255,255,0.9) 0px, rgba(255,255,255,0.9) 1px, transparent 1px, transparent 4px)'
            }}
          />

          <div
            ref={ambientGlareRef}
            aria-hidden="true"
            className="absolute -inset-[65%] pointer-events-none"
            style={{
              background: `radial-gradient(circle 210px at 50% 50%, rgba(255,255,255,0.16) 0%, ${f.ambientTint} 40%, transparent 72%)`,
              willChange: 'transform'
            }}
          />
          <div
            ref={glareRef}
            aria-hidden="true"
            className="absolute -inset-[65%] pointer-events-none"
            style={{
              opacity: 0,
              background: `radial-gradient(circle 190px at 50% 50%, rgba(255,255,255,0.24) 0%, ${f.ambientTint} 38%, transparent 70%)`,
              willChange: 'transform, opacity'
            }}
          />

          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1px] pointer-events-none transition-all duration-500"
            style={{ background: f.topLine }}
          />

          {/* Chip + NFC + Plan Badge */}
          <div className="relative flex items-center justify-between" style={{ transform: 'translateZ(14px)' }}>
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-6 rounded-[5px] border border-white/25 relative overflow-hidden transition-all duration-500"
                style={{ background: f.chipBg }}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-black/30" />
                <div className="absolute inset-y-0 right-1/3 w-px bg-black/30" />
                <div className="absolute inset-x-0 top-1/2 h-px bg-black/30" />
              </div>
              <i className="fa-solid fa-wifi rotate-90 text-white/40 text-xs"></i>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium tracking-[0.14em] border transition-colors duration-300 ${f.badgeClass}`}>
              {plan.badge}
            </span>
          </div>

          {/* Emblema WayGass en relieve */}
          <div className="relative flex items-center gap-2.5" style={{ transform: 'translateZ(22px)' }}>
            <div className="w-8 h-8 rounded-[9px] bg-white text-[#0d0e11] flex items-center justify-center shadow-md">
              <i className="fa-solid fa-gas-pump text-sm"></i>
            </div>
            <span className="font-display text-[20px] font-medium tracking-[-0.03em] text-white leading-none">
              Way<span className="text-white/60">Gass</span>
            </span>
          </div>

          {/* Pie */}
          <div className="relative flex items-end justify-between" style={{ transform: 'translateZ(10px)' }}>
            <div>
              <div className="font-mono text-[9px] tracking-[0.16em] text-white/45 uppercase">
                {f.tagline}
              </div>
              <div className="font-mono text-[11px] tracking-[0.12em] text-white/80 mt-0.5 tabular-nums">
                •••• 2026
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${f.dotColor} transition-colors duration-300`}></span>
              <span className="font-mono text-[9px] tracking-[0.1em] text-white/60 uppercase">
                Member
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sombra de contacto pre-difuminada (sin filter: blur animado) */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="w-[240px] h-7 mt-3 rounded-full opacity-35 dark:opacity-65 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(10,10,14,0.65) 0%, rgba(10,10,14,0.22) 42%, transparent 72%)',
          willChange: 'transform'
        }}
      />
    </div>
  );
}

function TiltPlanCard({ plan, billing, isSelected, onSelect, onAction, currentPlan }) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const isAnnual = billing === 'annual';
  const displayPrice = isAnnual ? plan.annualMonthlyPrice : plan.monthlyPrice;
  const isCurrent = plan.id === currentPlan;
  const isFeatured = plan.id === 'pro';
  const isFleet = plan.id === 'fleet';

  const handleEnter = () => {
    if (cardRef.current) cardRef.current.style.transition = 'border-color 200ms ease, box-shadow 200ms ease';
  };

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el || window.innerWidth < 768) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7;
    const ry = (px - 0.5) * 9;
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, ${isFeatured ? -6 : -3}px, 0)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.transform = `translate3d(${((px - 0.5) * rect.width).toFixed(1)}px, ${((py - 0.5) * rect.height).toFixed(1)}px, 0)`;
    }
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease, box-shadow 200ms ease';
    el.style.transform = '';
    if (glareRef.current) glareRef.current.style.opacity = '0';
  };

  const orderClass = plan.id === 'pro' ? 'order-1 md:order-2' : plan.id === 'free' ? 'order-2 md:order-1' : 'order-3';

  return (
    <div
      ref={cardRef}
      onClick={() => onSelect(plan.id)}
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ willChange: 'transform', contain: 'layout style' }}
      className={`${orderClass} plan-card-3d relative flex flex-col rounded-[24px] p-5 border text-left cursor-pointer overflow-hidden ${
        isFeatured
          ? `md:-translate-y-1.5 bg-white dark:bg-[#1c1d26] ${
              isSelected
                ? 'border-indigo-500/60 dark:border-indigo-400/60 shadow-[0_20px_50px_-20px_rgba(107,98,242,0.45)]'
                : 'border-indigo-500/35 dark:border-indigo-400/30 shadow-[0_14px_38px_-18px_rgba(107,98,242,0.28)]'
            }`
          : isFleet
            ? `bg-white/90 dark:bg-[#191714] ${
                isSelected
                  ? 'border-amber-500/60 dark:border-amber-400/55 shadow-[0_18px_44px_-20px_rgba(245,180,75,0.35)]'
                  : 'border-black/[0.08] dark:border-amber-300/[0.16]'
              }`
            : `bg-white/80 dark:bg-[#16171c] ${
                isSelected
                  ? 'border-slate-900/35 dark:border-white/30'
                  : 'border-black/[0.08] dark:border-white/[0.08]'
              }`
      }`}
    >
      {/* Brillo 3D dinámico en capa GPU sin repintado */}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="absolute -inset-[55%] pointer-events-none transition-opacity duration-200"
        style={{
          opacity: 0,
          background: `radial-gradient(circle 210px at 50% 50%, ${
            isFleet ? 'rgba(245,196,105,0.16)' : isFeatured ? 'rgba(129,122,255,0.18)' : 'rgba(255,255,255,0.12)'
          } 0%, transparent 70%)`,
          willChange: 'transform, opacity'
        }}
      />

      {/* Borde superior cromático para Pro y Flota */}
      {isFeatured && (
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-6 h-[1px]"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(129,122,255,0.9), transparent)' }}
        />
      )}
      {isFleet && (
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-6 h-[1px]"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(245,196,105,0.8), transparent)' }}
        />
      )}

      {/* Cabecera */}
      <div className="relative flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-lg font-medium tracking-[-0.02em] text-slate-900 dark:text-[#f4f4f5]">
            {plan.name}
          </h3>
          {plan.highlight && (
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${
                isFeatured
                  ? 'bg-indigo-500/12 text-indigo-700 border-indigo-500/25 dark:bg-indigo-400/15 dark:text-indigo-200 dark:border-indigo-400/30'
                  : 'bg-amber-500/12 text-amber-800 border-amber-500/25 dark:bg-amber-400/15 dark:text-amber-200 dark:border-amber-400/30'
              }`}
            >
              {plan.highlight}
            </span>
          )}
        </div>
        <span
          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
            isSelected
              ? isFleet
                ? 'border-amber-400 bg-amber-400 text-[#14151a]'
                : isFeatured
                  ? 'border-indigo-400 bg-indigo-500 text-white'
                  : 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-[#14151a]'
              : 'border-black/15 dark:border-white/20'
          }`}
        >
          {isSelected && <i className="fa-solid fa-check text-[8px]"></i>}
        </span>
      </div>

      {/* Precio psicológico */}
      <div className="relative mb-1 flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-medium tracking-[-0.035em] text-slate-900 dark:text-[#f4f4f5] tabular-nums">
          {displayPrice}€
        </span>
        <span className="text-[12px] text-slate-500 dark:text-[#8e8f98]">
          {plan.id === 'free' ? 'siempre' : '/mes'}
        </span>
        {isAnnual && plan.monthlyOriginal && (
          <span className="text-[11px] text-slate-400 dark:text-[#6e707a] line-through ml-1 tabular-nums">
            {plan.monthlyOriginal}
          </span>
        )}
      </div>

      <p className="relative text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mb-1 min-h-[16px]">
        {plan.id === 'free'
          ? 'Sin tarjeta ni registros extra'
          : isAnnual
            ? `${plan.annualTotal} · ${plan.priceNoteAnnual}`
            : plan.priceNoteMonthly}
      </p>

      <p className="relative text-[12px] text-slate-500 dark:text-[#a1a1aa] leading-snug mb-4">
        {plan.subtitle}
      </p>

      {/* Ventajas explicadas */}
      <ul className="relative flex flex-col gap-2.5 flex-1 mb-5">
        {plan.features.map((feat) => (
          <li key={feat.title} className="flex items-start gap-2.5">
            <span
              className={`w-5 h-5 rounded-[6px] flex items-center justify-center shrink-0 mt-0.5 text-[10px] ${
                isFeatured
                  ? 'bg-indigo-500/12 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300'
                  : isFleet
                    ? 'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
                    : 'bg-black/[0.05] text-slate-600 dark:bg-white/[0.07] dark:text-[#d4d4d8]'
              }`}
            >
              <i className={`fa-solid ${feat.icon}`}></i>
            </span>
            <div className="min-w-0 leading-snug">
              <div className="text-[12px] font-medium text-slate-900 dark:text-[#f4f4f5]">
                {feat.title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-[#8e8f98]">
                {feat.desc}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* CTA */}
      <div className="relative mt-auto" onClick={(e) => e.stopPropagation()}>
        <Button
          type="button"
          variant={isFeatured || (isFleet && isSelected) ? 'filled' : 'glass'}
          size="md"
          disabled={isCurrent}
          onClick={() => onAction(plan)}
          className="w-full !font-medium !text-[13px]"
          tint={isFleet && isSelected ? '#d97706' : isFeatured ? '#6366f1' : undefined}
        >
          {isCurrent ? 'Tu plan actual' : plan.cta}
        </Button>
      </div>
    </div>
  );
}

export default function SubscriptionModal({ isOpen, onClose, isPro = false, currentPlan, initialPlan = 'pro' }) {
  const resolvedCurrentPlan = currentPlan || (isPro ? 'pro' : 'free');
  const [billing, setBilling] = useState('annual');
  const [selectedPlanId, setSelectedPlanId] = useState(initialPlan || 'pro');

  useEffect(() => {
    if (isOpen) {
      setSelectedPlanId(initialPlan || 'pro');
    }
  }, [isOpen, initialPlan]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedPlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[1];

  const handlePlanAction = (plan) => {
    if (plan.id === 'free') return;
    const priceLabel = billing === 'annual' ? `${plan.annualMonthlyPrice} €/mes (${plan.annualTotal})` : `${plan.monthlyPrice} €/mes`;
    toast.info(`WayGass ${plan.name} (${priceLabel}) abrirá muy pronto. ¡Gracias por tu interés!`);
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
        className="bg-white dark:bg-[#14151a] text-slate-900 dark:text-[#f4f4f5] w-full sm:max-w-4xl rounded-t-[28px] sm:rounded-[28px] max-h-[92vh] flex flex-col overflow-hidden border border-black/10 dark:border-white/[0.1] relative shadow-2xl"
      >
        <div className="dimension-violet-line shrink-0"></div>

        <div className="absolute top-4 right-4 sm:top-5 sm:right-5 z-20">
          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={onClose}
            className="!w-8 !h-8 !min-w-0 !p-0"
            aria-label="Cerrar"
            title="Cerrar"
            icon={<i className="fa-solid fa-xmark text-xs"></i>}
          />
        </div>

        <div
          style={{ willChange: 'scroll-position', WebkitOverflowScrolling: 'touch' }}
          className="fast-scroll-surface flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar p-5 sm:p-7 flex flex-col gap-5"
        >
        <div className="w-9 h-1 rounded-full bg-slate-200 dark:bg-white/15 mx-auto -mt-1 mb-0 sm:hidden"></div>

        {/* Cabecera con tarjeta 3D que cambia de acabado según el plan elegido */}
        <div className="flex flex-col items-center text-center pt-1">
          <MembershipCard3D plan={selectedPlan} />

          <h2 className="font-display font-medium text-2xl sm:text-3xl tracking-[-0.03em] mt-1">
            <span className="text-slate-900 dark:text-[#f4f4f5]">Elige tu plan </span>
            <span className="text-slate-500 dark:text-[#a1a1aa]">WayGass</span>
          </h2>
          <p className="text-[13px] text-slate-500 dark:text-[#8e8f98] mt-1.5 max-w-md leading-relaxed">
            Empieza gratis o desbloquea el ahorro completo. Pulsa cualquier plan para previsualizar su tarjeta en 3D.
          </p>

          {/* Selector Mensual / Anual con glisse */}
          <div className="relative z-20 has-[[data-lifted]]:z-40 has-[[data-lensing]]:z-40 flex flex-wrap items-center justify-center gap-2.5 mt-4 py-2 -my-1">
            <SegmentedControl
              size="md"
              style={{ '--lg-tab-width': '118px' }}
              value={billing}
              onValueChange={(val) => setBilling(val)}
              items={[
                { value: 'monthly', label: 'Mensual' },
                { value: 'annual', label: 'Anual' }
              ]}
            />
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              Anual: −33% (4 meses gratis)
            </span>
          </div>
        </div>

        {/* Tarjetas de suscripción con efecto 3D sutil */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch pt-1">
          {PLANS.map((plan) => (
            <TiltPlanCard
              key={plan.id}
              plan={plan}
              billing={billing}
              isSelected={selectedPlanId === plan.id}
              onSelect={setSelectedPlanId}
              onAction={handlePlanAction}
              currentPlan={resolvedCurrentPlan}
            />
          ))}
        </div>

        {/* Pie de confianza */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-slate-500 dark:text-[#8e8f98] pt-1 border-t border-black/[0.06] dark:border-white/[0.07]">
          <span className="inline-flex items-center gap-1.5">
            <i className="fa-solid fa-shield-halved text-[10px] text-emerald-500"></i>
            Sin permanencia · cancelas en 1 clic
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="fa-solid fa-rotate-left text-[10px] text-indigo-400"></i>
            Próximamente · sin cobro ahora
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="fa-solid fa-database text-[10px] text-slate-400"></i>
            Datos oficiales en tiempo real
          </span>
        </div>
        </div>
      </div>
    </div>
  );
}
