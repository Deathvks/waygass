import React, { useEffect, useRef, useState } from 'react';
import { Button, Slider } from 'glisse';
import { BLOG_POSTS } from '../data/blogData.js';
import WayGassLogo from './WayGassLogo';
import SpainAtlas3D from './SpainAtlas3D';
import { GoogleMapsLogo, AppleMapsLogo, WazeLogo } from './BrandLogos';

const LANDING_FAQS = [
  {
    q: '¿De dónde salen los precios de las gasolineras?',
    a: 'Todos los datos mostrados en WayGass se obtienen en tiempo real del portal oficial de datos abiertos del Ministerio para la Transición Ecológica (MITECO). Las propias estaciones de servicio están obligadas por ley a reportar sus cambios de precio al ministerio diariamente.',
  },
  {
    q: '¿Cuánto dinero puedo ahorrar usando la app?',
    a: 'Depende mucho de tu zona y tu consumo, pero en una misma ciudad puede haber diferencias de hasta 25 céntimos por litro entre la gasolinera más cara y la más barata (low-cost). Para un depósito de 50 litros, eso supone un ahorro directo de 12,50 € cada vez que vas a repostar. Si repostas dos veces al mes, hablamos de más de 300 € al año.',
  },
  {
    q: '¿Es 100% gratuita?',
    a: 'Sí. El acceso al mapa interactivo, la consulta de precios de Diésel y Gasolina, y la geolocalización de estaciones cercanas es una herramienta totalmente gratuita para todos los conductores en España peninsular e islas.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Abre el mapa en tu zona',
    desc: 'Localizamos automáticamente las gasolineras más cercanas en Península, Baleares y Canarias con precios oficiales.',
  },
  {
    num: '02',
    title: 'Compara el coste real',
    desc: 'Filtra por 95, 98, Diésel, Diésel+, GLP o GNC. Calculamos el gasto de ida y vuelta para que veas el ahorro neto real.',
  },
  {
    num: '03',
    title: 'Elige y navega en un toque',
    desc: 'Abre la ruta en Google Maps, Apple Maps o Waze, guarda tus favoritas y activa alertas cuando baje el precio.',
  },
];

// One-shot GPU-safe IntersectionObserver reveal wrapper
function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible && delay ? `${delay}ms` : '0ms' }}
      className={`wg-reveal ${visible ? 'wg-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

// Smooth 120 FPS numeric interpolation for the savings calculator
function AnimatedValue({ value, decimals = 0, suffix = '' }) {
  const [display, setDisplay] = useState(value);
  const curRef = useRef(value);
  const tgtRef = useRef(value);
  const rafRef = useRef(0);

  useEffect(() => {
    tgtRef.current = value;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      curRef.current = value;
      setDisplay(value);
      return undefined;
    }

    let prev = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const diff = tgtRef.current - curRef.current;
      if (Math.abs(diff) < (decimals > 0 ? 0.01 : 0.15)) {
        curRef.current = tgtRef.current;
        setDisplay(tgtRef.current);
        rafRef.current = 0;
        return;
      }
      curRef.current += diff * (1 - Math.exp(-12 * dt));
      setDisplay(curRef.current);
      rafRef.current = requestAnimationFrame(step);
    };

    if (!rafRef.current) rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [value, decimals]);

  const formatted = decimals > 0
    ? display.toFixed(decimals).replace('.', ',')
    : Math.round(display).toString();

  return <>{formatted}{suffix}</>;
}

export default function LandingPage({ onEnterApp }) {
  const [liters, setLiters] = useState(50);
  const [fillsPerMonth, setFillsPerMonth] = useState(2);
  const [openFaq, setOpenFaq] = useState(0);
  const progressBarRef = useRef(null);
  const pageRef = useRef(null);

  useEffect(() => {
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3243042902219004';
      script.async = true;
      script.crossOrigin = 'anonymous';
      document.head.appendChild(script);
    }
  }, []);

  // Scroll progress hairline (supports both window and OverlayScrollbars container)
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return undefined;

    const findScrollHost = () => {
      let node = el.parentElement;
      while (node) {
        const overflowY = window.getComputedStyle(node).overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 20) {
          return node;
        }
        node = node.parentElement;
      }
      return window;
    };

    const host = findScrollHost();
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!progressBarRef.current) return;
      const scrollTop = host === window ? window.scrollY : host.scrollTop;
      const max = host === window
        ? Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        : Math.max(1, host.scrollHeight - host.clientHeight);
      const ratio = Math.max(0, Math.min(1, scrollTop / max));
      progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    host.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      host.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Diferencia media conservadora (~0,16 €/L) entre estaciones caras y más baratas en España
  const AVG_DIFF_PER_LITER = 0.16;
  const savePerFill = liters * AVG_DIFF_PER_LITER;
  const savePerMonth = savePerFill * fillsPerMonth;
  const savePerYear = savePerMonth * 12;

  return (
    <div
      ref={pageRef}
      className="min-h-screen bg-[#f5f6fa] dark:bg-[#0b0c10] text-slate-900 dark:text-[#ededed] flex flex-col font-body selection:bg-slate-900 selection:text-white dark:selection:bg-white dark:selection:text-[#0b0c10]"
    >
      {/* Top GPU Scroll Progress Hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[2px] origin-left z-[60] pointer-events-none will-change-transform"
        style={{
          transform: 'scaleX(0)',
          background: 'linear-gradient(90deg, #6b62f2 0%, #8e87ff 50%, #34d399 100%)',
        }}
      />

      {/* HEADER NAVBAR — Floating frosted glass pill */}
      <div
        className="sticky top-0 z-50 px-3 sm:px-6 flex justify-center pointer-events-none"
        style={{ paddingTop: 'max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.5rem))' }}
      >
        <header className="wg-hero-in relative pointer-events-auto mx-auto w-full max-w-[1160px] pl-3.5 pr-2 sm:pl-4 sm:pr-2.5 py-2 rounded-full bg-white/85 dark:bg-[#14151b]/88 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_34px_-14px_rgba(0,0,0,0.65)] flex items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-10 h-[1px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(129,122,255,0.65), rgba(52,211,153,0.5), transparent)' }}
          />

          <a href="/" className="flex items-center gap-2.5 group shrink-0">
            <WayGassLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-[9px] group-hover:scale-105 transition-transform duration-300" />
            <span className="font-display text-[17px] sm:text-lg font-medium tracking-[-0.03em] leading-none">
              Way<span className="text-slate-500 dark:text-[#a1a1aa]">Gass</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 font-mono text-[9px] uppercase tracking-[0.08em] text-emerald-700 dark:text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 text-emerald-400 wg-live-ping"></span>
              Live
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1" aria-label="Navegación principal">
            <a href="/gasolineras" className="px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-600 dark:text-[#b4b6c2] hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors">
              Provincias
            </a>
            <a href="/blog" className="px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-600 dark:text-[#b4b6c2] hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors">
              Blog
            </a>
            <a href="/sobre-nosotros" className="px-3.5 py-1.5 rounded-full text-[13px] font-medium text-slate-600 dark:text-[#b4b6c2] hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors">
              Sobre nosotros
            </a>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href="/blog"
              className="md:hidden px-3 py-1.5 rounded-full text-[12.5px] font-medium text-slate-600 dark:text-[#d4d4d8] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            >
              Blog
            </a>
            <Button
              type="button"
              variant="filled"
              size="sm"
              onClick={onEnterApp}
              className="!h-8 sm:!h-9 !px-3.5 sm:!px-4 !text-[12.5px] sm:!text-[13px] !font-medium !gap-1.5 shrink-0"
            >
              <span>Acceder</span>
              <i className="fa-solid fa-arrow-right text-[10px]"></i>
            </Button>
          </div>
        </header>
      </div>

      <main className="flex-1 flex flex-col">
        {/* SPLIT HERO WITH INTERACTIVE 3D SPAIN ATLAS */}
        <section className="relative px-4 sm:px-6 pt-8 pb-14 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20 overflow-hidden dimension-hero-gradient">
          <div className="relative z-10 max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy (choreographed staggered rise) */}
            <div className="lg:col-span-7 text-center lg:text-left space-y-5">
              <div
                className="wg-hero-in inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/75 dark:bg-[#16171f]/80 border border-black/[0.09] dark:border-white/[0.14] text-slate-700 dark:text-[#e4e4e7] text-[12px] font-medium"
                style={{ animationDelay: '40ms' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 text-emerald-400 wg-live-ping"></span>
                <span>Precios oficiales actualizados hoy · MITECO</span>
              </div>

              <h1
                className="wg-hero-in font-display text-4xl sm:text-5xl lg:text-[62px] font-medium tracking-[-0.035em] leading-[1.03] text-slate-900 dark:text-white"
                style={{ animationDelay: '100ms' }}
              >
                Reposta barato,{' '}
                <span className="text-slate-500 dark:text-[#a1a1aa]">calculando el coste real.</span>
              </h1>

              <p
                className="wg-hero-in text-base sm:text-lg text-slate-600 dark:text-[#b4b6c2] font-normal max-w-xl mx-auto lg:mx-0 leading-relaxed"
                style={{ animationDelay: '170ms' }}
              >
                Compara gasolineras en tiempo real en toda España, descuenta tus tarjetas de fidelización y elige la estación más rentable contando ida y vuelta.
              </p>

              <div
                className="wg-hero-in pt-2 flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3"
                style={{ animationDelay: '230ms' }}
              >
                <button
                  onClick={onEnterApp}
                  className="wg-cta-sheen w-full sm:w-auto px-6 py-3.5 bg-slate-900 dark:bg-white text-white dark:text-[#111217] text-[15px] font-medium rounded-full hover:opacity-92 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer group"
                >
                  <span>Abrir mapa interactivo</span>
                  <i className="fa-solid fa-arrow-right text-xs transition-transform duration-200 group-hover:translate-x-0.5"></i>
                </button>
                <a
                  href="/gasolineras"
                  className="w-full sm:w-auto px-6 py-3.5 bg-white/70 dark:bg-white/[0.04] text-slate-800 dark:text-white/90 text-[15px] font-medium rounded-full border border-black/[0.12] dark:border-white/[0.16] hover:bg-white dark:hover:bg-white/[0.09] active:scale-[0.98] transition-all flex items-center justify-center"
                >
                  Ver provincias
                </a>
              </div>

              {/* Compact Key Metrics */}
              <div
                className="wg-hero-in pt-5 grid grid-cols-3 gap-4 max-w-md mx-auto lg:mx-0 border-t border-black/[0.07] dark:border-white/[0.1]"
                style={{ animationDelay: '290ms' }}
              >
                <div>
                  <div className="font-display text-xl sm:text-2xl font-medium tracking-[-0.025em] text-slate-900 dark:text-white tabular-nums">11.000+</div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8e8f98]">Estaciones</div>
                </div>
                <div>
                  <div className="font-display text-xl sm:text-2xl font-medium tracking-[-0.025em] text-slate-900 dark:text-white tabular-nums">52</div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8e8f98]">Provincias</div>
                </div>
                <div>
                  <div className="font-display text-xl sm:text-2xl font-medium tracking-[-0.025em] text-emerald-600 dark:text-emerald-400 tabular-nums">~250€</div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8e8f98]">Ahorro/año</div>
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Spain Atlas */}
            <div className="wg-hero-in lg:col-span-5" style={{ animationDelay: '160ms' }}>
              <SpainAtlas3D />
            </div>
          </div>
        </section>

        {/* COMPATIBILITY STRIP */}
        <section className="px-6 py-6 bg-white/80 dark:bg-[#0f1015] border-y border-black/[0.06] dark:border-white/[0.07]">
          <Reveal className="max-w-[1160px] mx-auto flex flex-wrap justify-center items-center gap-x-7 sm:gap-x-10 gap-y-3 text-[13px] font-medium text-slate-700 dark:text-[#c7c9d1]">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400 dark:text-[#7c7e88]">Compatible con</span>
            <span className="inline-flex items-center gap-2">
              <GoogleMapsLogo className="w-[15px] h-[19px] shrink-0" />
              Google Maps
            </span>
            <span className="inline-flex items-center gap-2">
              <AppleMapsLogo className="w-[19px] h-[19px] shrink-0 rounded-[4.5px]" />
              Apple Maps
            </span>
            <span className="inline-flex items-center gap-2">
              <WazeLogo className="w-[19px] h-[19px] shrink-0 rounded-[4.5px]" />
              Waze
            </span>
            <span className="hidden sm:inline-block h-4 w-px bg-black/[0.09] dark:bg-white/[0.1]" aria-hidden="true" />
            <span className="inline-flex items-center gap-2 text-slate-500 dark:text-[#9ca0ad]">
              <i className="fa-solid fa-map-location-dot text-slate-400 dark:text-[#6e717c]"></i>
              Península y Baleares
            </span>
            <span className="inline-flex items-center gap-2 text-slate-500 dark:text-[#9ca0ad]">
              <i className="fa-solid fa-compass text-slate-400 dark:text-[#6e717c]"></i>
              Incluye Canarias
            </span>
          </Reveal>
        </section>

        {/* BENTO FEATURE GRID */}
        <section className="px-4 sm:px-6 py-16 sm:py-24 max-w-[1160px] w-full mx-auto">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-300">Por qué WayGass</span>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-slate-900 dark:text-white mt-1.5">
                Todo lo que necesitas antes de repostar.
              </h2>
            </div>
            <p className="text-sm text-slate-500 dark:text-[#8e8f98] max-w-sm">
              Diseñado para ahorrar tiempo y dinero real en cada depósito, sin anuncios invasivos.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Wide Bento Card 1 */}
            <Reveal delay={40} className="md:col-span-7">
              <div className="h-full rounded-[26px] p-6 sm:p-7 bg-white dark:bg-[#16171c] border border-black/[0.07] dark:border-white/[0.08] flex flex-col justify-between gap-6 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-black/[0.14] dark:hover:border-white/[0.16] hover:shadow-[0_20px_44px_-22px_rgba(107,98,242,0.22)]">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-[11px] bg-emerald-500/12 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <i className="fa-solid fa-route text-sm"></i>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-slate-900 dark:text-white">
                    Coste real con ida y vuelta
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-[#a1a1aa] max-w-lg leading-relaxed">
                    No siempre gana la más barata ni la más cercana. WayGass combina litros de tu depósito, consumo real del coche y kilómetros extra para decirte exactamente cuánto te ahorras neto.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[18px] p-4 bg-black/[0.03] dark:bg-[#111218] border border-black/[0.06] dark:border-white/[0.07]">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#8e8f98]">
                      <span>Más cercana · 0,8 km</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                    </div>
                    <div className="font-display text-2xl font-medium text-slate-900 dark:text-white mt-1.5 tabular-nums">1.389 €<span className="text-xs font-normal text-slate-400">/L</span></div>
                    <div className="text-[11px] text-slate-500 dark:text-[#8e8f98] mt-1 tabular-nums">50 L + viaje ≈ 70,17 €</div>
                  </div>

                  <div className="rounded-[18px] p-4 bg-emerald-500/[0.09] border border-emerald-500/30">
                    <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                      <span>Recomendada · 4,0 km</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-[9px] font-mono uppercase">−7,90 €</span>
                    </div>
                    <div className="font-display text-2xl font-medium text-slate-900 dark:text-white mt-1.5 tabular-nums">1.199 €<span className="text-xs font-normal text-slate-400">/L</span></div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">50 L + viaje ≈ 62,27 €</div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Bento Card 2 */}
            <Reveal delay={100} className="md:col-span-5">
              <div className="h-full rounded-[26px] p-6 sm:p-7 bg-[#121319] border border-white/[0.1] text-white flex flex-col justify-between gap-6 relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-indigo-400/35 hover:shadow-[0_20px_44px_-22px_rgba(107,98,242,0.38)]">
                <div
                  aria-hidden="true"
                  className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none"
                  style={{ background: 'radial-gradient(circle, rgba(107,98,242,0.28) 0%, transparent 70%)' }}
                />
                <div className="relative space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-[11px] bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                      <i className="fa-solid fa-bell text-sm"></i>
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-[0.08em] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">PRO</span>
                  </div>
                  <h3 className="font-display text-xl font-medium tracking-[-0.02em]">Alertas de precio</h3>
                  <p className="text-sm text-[#a6a8b6] leading-relaxed">
                    Marca un precio objetivo en tus gasolineras favoritas y recibe aviso en la app y por correo en cuanto baje.
                  </p>
                </div>
                <div className="relative rounded-[16px] p-3.5 bg-white/[0.06] border border-white/[0.12] flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 text-emerald-400 wg-live-ping shrink-0"></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-white truncate">Estación favorita · 1,179 €/L</div>
                    <div className="text-[10.5px] text-emerald-300 truncate">Por debajo de tu objetivo (1,200 €)</div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Bento Card 3 */}
            <Reveal delay={60} className="md:col-span-5">
              <div className="h-full rounded-[26px] p-6 sm:p-7 bg-white dark:bg-[#16171c] border border-black/[0.07] dark:border-white/[0.08] flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 hover:border-black/[0.14] dark:hover:border-white/[0.16] hover:shadow-[0_20px_44px_-22px_rgba(0,0,0,0.22)]">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-[11px] bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.07] dark:border-white/[0.1] flex items-center justify-center text-slate-700 dark:text-white">
                    <i className="fa-solid fa-soap text-sm"></i>
                  </div>
                  <h3 className="font-display text-xl font-medium tracking-[-0.02em] text-slate-900 dark:text-white">
                    Servicios de toda la provincia
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-[#a1a1aa] leading-relaxed">
                    Filtra con un toque las estaciones que tienen lavado, agua y aire, tienda o cafetería con datos del Geoportal oficial.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { icon: 'fa-soap', label: 'Lavado' },
                    { icon: 'fa-wind', label: 'Agua y aire' },
                    { icon: 'fa-store', label: 'Tienda' },
                    { icon: 'fa-mug-hot', label: 'Cafetería' },
                  ].map((srv) => (
                    <span key={srv.label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.09] text-slate-700 dark:text-[#d4d4d8]">
                      <i className={`fa-solid ${srv.icon} text-[10px] opacity-75`}></i>
                      <span>{srv.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* Wide Bento Card 4 */}
            <Reveal delay={120} className="md:col-span-7">
              <div className="h-full rounded-[26px] p-6 sm:p-7 bg-white dark:bg-[#16171c] border border-black/[0.07] dark:border-white/[0.08] flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-1 hover:border-black/[0.14] dark:hover:border-white/[0.16] hover:shadow-[0_20px_44px_-22px_rgba(245,180,75,0.22)]">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-[11px] bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-300">
                    <i className="fa-solid fa-car-side text-sm"></i>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-slate-900 dark:text-white">
                    Mi Garaje, descuentos y control de Flota
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-[#a1a1aa] max-w-lg leading-relaxed">
                    Configura tu depósito y consumo real (L/100), aplica automáticamente Waylet o Moeve/Cepsa, compara gasolineras en ruta y exporta tus repostajes a CSV o PDF.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: 'Consumo real', value: 'L/100 km', icon: 'fa-gauge-high' },
                    { label: 'En ruta', value: 'OSRM', icon: 'fa-map-pin' },
                    { label: 'Contabilidad', value: 'CSV / PDF', icon: 'fa-file-csv' },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-[15px] p-3 bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.07]">
                      <i className={`fa-solid ${stat.icon} text-[11px] text-slate-400 dark:text-[#8e8f98] mb-1.5 block`}></i>
                      <div className="font-display text-sm font-medium text-slate-900 dark:text-white">{stat.value}</div>
                      <div className="text-[10.5px] text-slate-500 dark:text-[#8e8f98]">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* INTERACTIVE SAVINGS CALCULATOR (Glisse Sliders + Animated Counters) */}
        <section className="px-4 sm:px-6 pb-16 sm:pb-24 max-w-[1160px] w-full mx-auto">
          <Reveal>
            <div className="relative rounded-[30px] p-6 sm:p-10 bg-[#111218] border border-white/[0.11] text-white overflow-hidden shadow-2xl">
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
                style={{ background: 'linear-gradient(90deg, transparent 10%, rgba(129,122,255,0.9) 46%, rgba(52,211,153,0.8) 72%, transparent 90%)' }}
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-24 right-0 w-[380px] h-[260px] rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(ellipse at center, rgba(52,211,153,0.16) 0%, transparent 70%)' }}
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">Calculadora rápida</span>
                    <h2 className="font-display text-2xl sm:text-4xl font-medium tracking-[-0.03em] mt-1">
                      ¿Cuánto podrías ahorrar?
                    </h2>
                    <p className="text-sm text-[#a6a8b6] mt-1.5">
                      Basado en una diferencia media conservadora de 0,16 €/L entre estaciones caras y más baratas.
                    </p>
                  </div>

                  <div
                    className="space-y-5"
                    style={{
                      '--lg-track': 'rgba(255, 255, 255, 0.22)',
                      '--lg-rail': 'rgba(255, 255, 255, 0.18)',
                      '--lg-fill': '#34d399',
                      '--lg-on': '#34d399',
                      '--lg-foreground': '#f4f4f5',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-[#c4c6d0]">Capacidad de tu depósito</span>
                        <span className="font-display text-lg font-medium text-white tabular-nums">{liters} L</span>
                      </div>
                      <div className="py-1.5 px-1">
                        <Slider
                          min={20}
                          max={100}
                          step={5}
                          value={liters}
                          onValueChange={(v) => setLiters(Math.round(v))}
                          aria-label="Capacidad del depósito en litros"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-[#c4c6d0]">Repostajes al mes</span>
                        <span className="font-display text-lg font-medium text-white tabular-nums">{fillsPerMonth}×</span>
                      </div>
                      <div className="py-1.5 px-1">
                        <Slider
                          min={1}
                          max={8}
                          step={1}
                          value={fillsPerMonth}
                          onValueChange={(v) => setFillsPerMonth(Math.round(v))}
                          aria-label="Número de repostajes al mes"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                  <div className="rounded-[22px] p-5 bg-emerald-500/[0.12] border border-emerald-400/30 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-300 block">Ahorro anual estimado</span>
                      <span className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.035em] text-white tabular-nums block mt-1">
                        <AnimatedValue value={savePerYear} suffix=" €" />
                      </span>
                    </div>
                    <button
                      onClick={onEnterApp}
                      className="wg-cta-sheen hidden sm:inline-flex lg:inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#111217] text-xs font-semibold hover:bg-[#ededf2] active:scale-[0.97] transition-all cursor-pointer shrink-0"
                    >
                      <span>Empezar</span>
                      <i className="fa-solid fa-arrow-right text-[10px]"></i>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
                    <div className="rounded-[18px] p-4 bg-white/[0.05] border border-white/[0.09]">
                      <span className="text-[11px] text-[#a1a1aa] block">Por depósito</span>
                      <span className="font-display text-2xl font-medium text-white tabular-nums mt-0.5 block">
                        <AnimatedValue value={savePerFill} decimals={2} suffix=" €" />
                      </span>
                    </div>
                    <div className="rounded-[18px] p-4 bg-white/[0.05] border border-white/[0.09]">
                      <span className="text-[11px] text-[#a1a1aa] block">Al mes</span>
                      <span className="font-display text-2xl font-medium text-white tabular-nums mt-0.5 block">
                        <AnimatedValue value={savePerMonth} suffix=" €" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* NUMBERED EDITORIAL STEPS */}
        <section className="px-4 sm:px-6 py-16 sm:py-24 bg-white dark:bg-[#0f1015] border-y border-black/[0.06] dark:border-white/[0.07]">
          <div className="max-w-[1000px] mx-auto">
            <Reveal className="mb-10 sm:mb-12">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-400 dark:text-[#8e8f98]">Cómo funciona</span>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-slate-900 dark:text-white mt-1.5">
                Ahorrar es así de directo.
              </h2>
            </Reveal>

            <div className="divide-y divide-black/[0.07] dark:divide-white/[0.08]">
              {STEPS.map((step, idx) => (
                <Reveal key={step.num} delay={idx * 70}>
                  <div className="py-6 sm:py-8 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline group">
                    <span className="md:col-span-2 font-mono text-sm text-indigo-600 dark:text-indigo-300 tabular-nums transition-transform duration-300 group-hover:translate-x-1">
                      {step.num}
                    </span>
                    <h3 className="md:col-span-4 font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                    <p className="md:col-span-6 text-sm sm:text-[15px] text-slate-600 dark:text-[#a1a1aa] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION (smooth grid-template-rows expand) */}
        <section className="px-4 sm:px-6 py-16 sm:py-24 max-w-[880px] w-full mx-auto">
          <Reveal className="text-center mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-slate-900 dark:text-white">
              Preguntas frecuentes
            </h2>
          </Reveal>

          <Reveal delay={60}>
            <div className="divide-y divide-black/[0.08] dark:divide-white/[0.09] border-y border-black/[0.08] dark:border-white/[0.09]">
              {LANDING_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                      aria-expanded={isOpen}
                    >
                      <span className="font-display text-base sm:text-lg font-medium text-slate-900 dark:text-[#f4f4f5] group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                        {item.q}
                      </span>
                      <i className={`fa-solid fa-chevron-down text-xs text-slate-400 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180' : ''}`}></i>
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="pb-5 text-sm text-slate-600 dark:text-[#a1a1aa] leading-relaxed pr-8">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </section>

        {/* LATEST NEWS & GUIDES SECTION */}
        <section className="px-4 sm:px-6 py-16 sm:py-24 bg-white/70 dark:bg-[#0f1015] border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="max-w-[1160px] mx-auto">
            <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-slate-900 dark:text-white">
                  Guías y actualidad
                </h2>
                <p className="text-sm sm:text-base text-slate-500 dark:text-[#a1a1aa] mt-1">
                  Consejos prácticos para gastar menos en cada kilómetro.
                </p>
              </div>
              <a href="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-white hover:opacity-75 transition-opacity">
                <span>Ver todos los artículos</span>
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </a>
            </Reveal>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              {BLOG_POSTS.slice(0, 4).map((post, idx) => (
                <Reveal key={post.slug} delay={idx * 65}>
                  <article
                    className="h-full bg-white dark:bg-[#16171c] rounded-[24px] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden flex flex-col cursor-pointer hover:-translate-y-1 hover:border-black/[0.14] dark:hover:border-white/[0.16] hover:shadow-[0_18px_36px_-22px_rgba(0,0,0,0.28)] transition-all duration-300 group"
                    onClick={() => {
                      if (window.spaNavigate) window.spaNavigate(`/blog/${post.slug}`);
                      else window.location.href = `/blog/${post.slug}`;
                    }}
                  >
                    <div className="aspect-[16/9] relative overflow-hidden bg-black">
                      <img
                        src={post.image}
                        alt={post.imageAlt || post.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute bottom-2.5 left-2.5 font-mono text-[9px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-full bg-black/75 text-white border border-white/15">
                        {post.category}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-2">
                          <span>{post.date}</span>
                          <span>&bull;</span>
                          <span>{post.readTime}</span>
                        </div>
                        <h3 className="font-display text-[15.5px] font-medium mb-2 leading-snug text-slate-900 dark:text-[#f4f4f5] group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-slate-600 dark:text-[#8e8f98] text-xs line-clamp-3 leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-slate-700 dark:text-[#d4d4d8]">
                        <span>Leer reportaje</span>
                        <i className="fa-solid fa-arrow-right text-[10px] group-hover:translate-x-1 transition-transform"></i>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* BOTTOM CTA — Obsidian horizon section */}
        <section className="px-6 py-24 sm:py-28 bg-[#0b0c10] text-white text-center relative overflow-hidden border-t border-white/[0.08]">
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent 10%, rgba(129,122,255,0.85) 45%, rgba(52,211,153,0.7) 70%, transparent 90%)' }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 -top-24 h-[340px] pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 60% 70% at 50% 0%, rgba(107,98,242,0.22) 0%, rgba(52,211,153,0.06) 46%, transparent 76%)' }}
          />
          <Reveal className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.08] text-white">
              Deja de pagar de más por la gasolina.
            </h2>
            <p className="text-base sm:text-lg text-[#b6b8c4] max-w-xl mx-auto leading-relaxed">
              Únete a los conductores que ya usan WayGass para encontrar el mejor precio real de combustible en España.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={onEnterApp}
                className="wg-cta-sheen px-7 py-3.5 bg-white text-[#111217] hover:bg-[#ededf2] active:scale-[0.98] text-[15px] font-semibold rounded-full shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer group"
              >
                <span>Comenzar a ahorrar ahora</span>
                <i className="fa-solid fa-arrow-right text-xs text-[#111217]/75 transition-transform duration-200 group-hover:translate-x-0.5"></i>
              </button>
              <a
                href="/gasolineras"
                className="px-6 py-3.5 rounded-full text-[14px] font-medium text-white/85 border border-white/[0.18] hover:bg-white/[0.08] transition-colors inline-flex items-center gap-2"
              >
                <span>Explorar provincias</span>
              </a>
            </div>
          </Reveal>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="py-8 px-6 border-t border-black/[0.06] dark:border-white/[0.07] bg-[#f5f6fa] dark:bg-[#0b0c10] text-center text-sm text-slate-500">
        <p className="font-medium">&copy; {new Date().getFullYear()} WayGass. Todos los derechos reservados.</p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-4 text-xs sm:text-sm">
          <a href="/gasolineras" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">Provincias</a>
          <a href="/blog" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">Blog</a>
          <a href="/sobre-nosotros" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">Sobre Nosotros & FAQ</a>
          <a href="/legal" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">Aviso Legal</a>
          <a href="/privacidad" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">Privacidad</a>
          <a href="/cookies" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap">Cookies</a>
        </div>
      </footer>
    </div>
  );
}
