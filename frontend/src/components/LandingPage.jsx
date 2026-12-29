import React, { useEffect } from 'react';
import { Button } from 'glisse';
import { BLOG_POSTS } from '../data/blogData.js';
import WayGassLogo from './WayGassLogo';

export default function LandingPage({ onEnterApp }) {
  useEffect(() => {
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      const script = document.createElement("script");
      script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3243042902219004";
      script.async = true;
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0a0a0a] text-slate-900 dark:text-[#ededed] flex flex-col font-body selection:bg-white selection:text-[#0a0a0a]">
      
      {/* HEADER NAVBAR — Floating frosted glass pill */}
      <div 
        className="sticky top-0 z-50 px-3 sm:px-6 flex justify-center pointer-events-none"
        style={{
          paddingTop: 'max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.5rem))'
        }}
      >
        <header className="relative pointer-events-auto mx-auto w-full max-w-[1120px] pl-3.5 pr-2 sm:pl-4 sm:pr-2.5 py-2 rounded-full bg-white/80 dark:bg-[#14151b]/85 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_34px_-14px_rgba(0,0,0,0.65)] flex items-center justify-between gap-3">
          {/* Subtle top horizon hairline sheen */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-10 h-[1px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(129,122,255,0.65), rgba(52,211,153,0.5), transparent)' }}
          />

          {/* Left: Brand mark + wordmark + live indicator */}
          <a href="/" className="flex items-center gap-2.5 group shrink-0">
            <WayGassLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-[9px] group-hover:scale-105 transition-transform" />
            <span className="font-display text-[17px] sm:text-lg font-medium tracking-[-0.03em] leading-none">
              Way<span className="text-slate-500 dark:text-[#a1a1aa]">Gass</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 font-mono text-[9px] uppercase tracking-[0.08em] text-emerald-700 dark:text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Live
            </span>
          </a>

          {/* Center: Clean desktop navigation */}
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

          {/* Right: Actions */}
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

      {/* HERO SECTION — Dimension warm amber -> cobalt gradient */}
      <main className="flex-1 flex flex-col">
        <section className="relative px-6 pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24 flex flex-col items-center justify-center text-center overflow-hidden dimension-hero-gradient">
          <div className="relative z-10 max-w-3xl mx-auto space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/[0.04] dark:bg-[rgba(22,22,22,0.75)] border border-black/10 dark:border-[rgba(229,229,229,0.22)] text-slate-700 dark:text-[#ededed] text-[13px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Precios oficiales actualizados hoy</span>
              <i className="fa-solid fa-arrow-right text-[10px] opacity-70"></i>
            </div>
            
            <h1 className="font-display text-4xl sm:text-6xl lg:text-[72px] font-medium tracking-[-0.035em] leading-[1.02] text-slate-900 dark:text-white">
              Encuentra la gasolina <br />
              más barata de España.
            </h1>
            
            <p className="text-base sm:text-lg text-slate-600 dark:text-[#ededed]/85 font-normal max-w-xl mx-auto leading-relaxed">
              Compara precios reales en tiempo real, calcula el ahorro teniendo en cuenta ida y vuelta y elige la estación más rentable.
            </p>
            
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button 
                onClick={onEnterApp}
                className="w-full sm:w-auto px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-[#161616] text-[15px] font-normal rounded-full hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                Abrir Mapa Interactivo
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </button>
              <a
                href="/gasolineras"
                className="w-full sm:w-auto px-6 py-3 bg-transparent text-slate-700 dark:text-white/90 text-[15px] font-normal rounded-full border border-black/15 dark:border-[rgba(229,229,229,0.3)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex items-center justify-center"
              >
                Ver provincias
              </a>
            </div>
            
            {/* COMPATIBILITY BANNER */}
            <div className="pt-12 mt-12 border-t border-slate-200 dark:border-white/10 flex flex-col items-center">
              <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-6">Integrado y funcionando con</p>
              <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-80 hover:opacity-100 transition-all duration-500">
                
                {/* Spain */}
                <div className="flex items-center gap-3 font-bold text-lg text-slate-800 dark:text-white">
                  <div className="w-8 h-6 rounded-sm overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col">
                    <div className="h-[25%] bg-[#c60b1e]"></div>
                    <div className="h-[50%] bg-[#ffc400]"></div>
                    <div className="h-[25%] bg-[#c60b1e]"></div>
                  </div>
                  Toda España
                </div>

                {/* Canarias */}
                <div className="flex items-center gap-3 font-bold text-lg text-slate-800 dark:text-white">
                  <div className="w-8 h-6 rounded-sm overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800 flex flex-row">
                    <div className="w-[33.3%] bg-white"></div>
                    <div className="w-[33.3%] bg-[#155BE3]"></div>
                    <div className="w-[33.3%] bg-[#FFD100]"></div>
                  </div>
                  Incluye Canarias
                </div>

                {/* Google Maps */}
                <div className="flex items-center gap-3 font-bold text-lg text-slate-800 dark:text-white">
                  <i className="fa-brands fa-google text-2xl text-[#4285F4]"></i>
                  Google Maps
                </div>

                {/* Apple Maps */}
                <div className="flex items-center gap-3 font-bold text-lg text-slate-800 dark:text-white">
                  <i className="fa-brands fa-apple text-2xl text-black dark:text-white"></i>
                  Apple Maps
                </div>
                
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES / SEO CONTENT */}
        <section className="px-6 py-20 bg-white dark:bg-[#0a0a0a] border-y border-slate-200 dark:border-white/5">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-3 gap-12 text-center md:text-left">
              
              <div className="space-y-4">
                <div className="w-14 h-14 mx-auto md:mx-0 rounded-2xl bg-blue-100 dark:bg-blue-500/10 flex items-center justify-center">
                  <i className="fa-solid fa-chart-column text-2xl text-blue-600 dark:text-blue-400"></i>
                </div>
                <h3 className="text-xl font-bold">Datos Oficiales MITECO</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-sm">
                  Todos nuestros precios provienen directamente del Ministerio para la Transición Ecológica y el Reto Demográfico. Analizamos más de 11.000 estaciones de servicio en la Península, Baleares y Canarias para ofrecerte datos 100% reales y actualizados diariamente.
                </p>
              </div>

              <div className="space-y-4">
                <div className="w-14 h-14 mx-auto md:mx-0 rounded-2xl bg-green-100 dark:bg-green-500/10 flex items-center justify-center">
                  <i className="fa-solid fa-piggy-bank text-2xl text-green-600 dark:text-green-400"></i>
                </div>
                <h3 className="text-xl font-bold">Ahorro Inteligente</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-sm">
                  ¿Gasolina 95, 98 o Diésel? Sea cual sea tu vehículo, el precio del combustible es uno de los mayores gastos anuales. Utilizar nuestra herramienta comparadora antes de repostar puede suponer un ahorro de hasta 250€ al año. Añade tus gasolineras favoritas para tenerlas siempre a mano.
                </p>
              </div>

              <div className="space-y-4">
                <div className="w-14 h-14 mx-auto md:mx-0 rounded-2xl bg-purple-100 dark:bg-purple-500/10 flex items-center justify-center">
                  <i className="fa-solid fa-shield-halved text-2xl text-purple-600 dark:text-purple-400"></i>
                </div>
                <h3 className="text-xl font-bold">Sin Publicidad Invasiva</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-sm">
                  Creemos en una experiencia de usuario limpia. Navega por el mapa de forma fluida, filtra por tipo de combustible y encuentra tu ruta óptima. Para los usuarios más exigentes, disponemos de funciones avanzadas de gestión de garaje y cálculo de depósitos.
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* HOW IT WORKS SECTION */}
        <section className="px-6 py-24 bg-[#f8fafc] dark:bg-[#000000]">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-black mb-4">Ahorrar es así de fácil</h2>
              <p className="text-slate-600 dark:text-slate-400 text-lg">Tu bolsillo te lo agradecerá en solo 3 pasos.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8 relative">
              {/* Line connecting steps (hidden on mobile) */}
              <div className="hidden md:block absolute top-12 left-1/6 right-1/6 h-0.5 bg-gradient-to-r from-transparent via-primary/30 to-transparent z-0"></div>
              
              <div className="relative z-10 flex flex-col items-center text-center space-y-4">
                <div className="w-24 h-24 rounded-full bg-white dark:bg-slate-900 border-4 border-primary/20 flex items-center justify-center text-3xl font-black text-primary shadow-xl">1</div>
                <h3 className="text-xl font-bold">Abre el Mapa</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm px-4">Localiza automáticamente las gasolineras a tu alrededor usando el GPS integrado.</p>
              </div>
              
              <div className="relative z-10 flex flex-col items-center text-center space-y-4 mt-8 md:mt-0">
                <div className="w-24 h-24 rounded-full bg-white dark:bg-slate-900 border-4 border-primary/50 flex items-center justify-center text-3xl font-black text-primary shadow-xl">2</div>
                <h3 className="text-xl font-bold">Filtra por Combustible</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm px-4">Selecciona Diésel, Gasolina 95 o 98. Te mostramos los precios exactos actualizados al minuto.</p>
              </div>
              
              <div className="relative z-10 flex flex-col items-center text-center space-y-4 mt-8 md:mt-0">
                <div className="w-24 h-24 rounded-full bg-primary flex items-center justify-center text-3xl font-black text-white shadow-xl shadow-primary/40">3</div>
                <h3 className="text-xl font-bold">Elige y Navega</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm px-4">Toca la estación más barata y deja que Google Maps te guíe hasta el surtidor.</p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ SECTION (Great for SEO / AdSense) */}
        <section className="px-6 py-24 bg-white dark:bg-[#0a0a0a] border-y border-slate-200 dark:border-white/5">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl md:text-5xl font-black mb-12 text-center">Preguntas Frecuentes</h2>
            
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-white/5">
                <h4 className="text-lg font-bold mb-2">¿De dónde salen los precios de las gasolineras?</h4>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Todos los datos mostrados en WayGass se obtienen en tiempo real del portal oficial de datos abiertos del Ministerio para la Transición Ecológica (MITECO). Las propias estaciones de servicio están obligadas por ley a reportar sus cambios de precio al ministerio diariamente.
                </p>
              </div>
              
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-white/5">
                <h4 className="text-lg font-bold mb-2">¿Cuánto dinero puedo ahorrar usando la app?</h4>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Depende mucho de tu zona y tu consumo, pero en una misma ciudad puede haber diferencias de hasta 25 céntimos por litro entre la gasolinera más cara y la más barata (low-cost). Para un depósito de 50 litros, eso supone un ahorro directo de 12,50€ cada vez que vas a repostar. Si repostas dos veces al mes, hablamos de más de 300€ al año.
                </p>
              </div>
              
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-white/5">
                <h4 className="text-lg font-bold mb-2">¿Es 100% gratuita?</h4>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                  Sí. El acceso al mapa interactivo, la consulta de precios de Diésel y Gasolina, y la geolocalización de estaciones cercanas es una herramienta totalmente gratuita para todos los conductores en España peninsular e islas.
                </p>
              </div>
            </div>
          </div>
        
        </section>
        {/* LATEST NEWS & GUIDES SECTION (AdSense Content) */}
        <section className="px-6 py-24 bg-[#f8fafc] dark:bg-[#000000]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-black mb-4">Guías y Actualidad</h2>
              <p className="text-slate-600 dark:text-slate-400 text-lg">Consejos prácticos para el conductor inteligente.</p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {BLOG_POSTS.slice(0, 4).map(post => (
                <article 
                  key={post.slug}
                  className="bg-white dark:bg-[#16171c] rounded-3xl border border-slate-200 dark:border-white/[0.08] overflow-hidden shadow-sm hover:shadow-lg flex flex-col cursor-pointer hover:-translate-y-1 transition-all group" 
                  onClick={() => window.location.href = `/blog/${post.slug}`}
                >
                  <div className="aspect-[16/9] relative overflow-hidden bg-black">
                    <img 
                      src={post.image} 
                      alt={post.imageAlt || post.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <span className="absolute bottom-2.5 left-2.5 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-black/75 text-white backdrop-blur-sm border border-white/10">
                      {post.category}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] text-slate-400 font-semibold mb-1.5 flex items-center gap-2">
                        <span>{post.date}</span>
                        <span>&bull;</span>
                        <span>{post.readTime}</span>
                      </div>
                      <h3 className="text-base font-black mb-2 leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-slate-600 dark:text-slate-400 text-xs line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs font-bold text-primary">
                      <span>Leer reportaje</span>
                      <i className="fa-solid fa-arrow-right text-[10px] group-hover:translate-x-1 transition-transform"></i>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            
            <div className="mt-12 text-center">
              <a href="/blog" className="inline-flex items-center gap-2 text-primary font-bold hover:text-primary-dark transition-colors">
                Ver todos los artículos
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </a>
            </div>
          </div>
        </section>

        {/* BOTTOM CTA — Dimension obsidian horizon section */}
        <section className="px-6 py-24 sm:py-28 bg-[#0b0c10] text-white text-center relative overflow-hidden border-t border-white/[0.08]">
          {/* Subtle violet-to-emerald horizon hairline */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent 10%, rgba(129,122,255,0.85) 45%, rgba(52,211,153,0.7) 70%, transparent 90%)' }}
          />
          {/* Static ambient radial wash (no heavy animated blur) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 -top-24 h-[340px] pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 60% 70% at 50% 0%, rgba(107,98,242,0.22) 0%, rgba(52,211,153,0.06) 46%, transparent 76%)' }}
          />
          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h2 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.08] text-white">
              Deja de pagar de más por la gasolina.
            </h2>
            <p className="text-base sm:text-lg text-[#b6b8c4] max-w-xl mx-auto leading-relaxed">
              Únete a los conductores que ya usan WayGass para encontrar el mejor precio real de combustible en España.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button 
                onClick={onEnterApp}
                className="px-7 py-3.5 bg-white text-[#111217] hover:bg-[#ededf2] active:scale-[0.98] text-[15px] font-semibold rounded-full shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Comenzar a ahorrar ahora</span>
                <i className="fa-solid fa-arrow-right text-xs text-[#111217]/75"></i>
              </button>
              <a
                href="/gasolineras"
                className="px-6 py-3.5 rounded-full text-[14px] font-medium text-white/85 border border-white/[0.18] hover:bg-white/[0.08] transition-colors inline-flex items-center gap-2"
              >
                <span>Explorar provincias</span>
              </a>
            </div>
          </div>
        </section>
      </main>


      {/* FOOTER */}
      <footer className="py-8 px-6 border-t border-slate-200 dark:border-white/5 text-center text-sm text-slate-500">
        <p className="font-medium">&copy; {new Date().getFullYear()} WayGass. Todos los derechos reservados.</p>
        <div className="flex items-center justify-center gap-3 sm:gap-6 mt-4 text-xs sm:text-sm">
            <a href="/gasolineras" className="hover:text-primary transition-colors whitespace-nowrap">Provincias</a>
            <a href="/blog" className="hover:text-primary transition-colors whitespace-nowrap">Blog</a>
            <a href="/sobre-nosotros" className="hover:text-primary transition-colors whitespace-nowrap">Sobre Nosotros & FAQ</a>
            <a href="/legal" className="hover:text-primary transition-colors whitespace-nowrap">Aviso Legal</a>
            <a href="/privacidad" className="hover:text-primary transition-colors whitespace-nowrap">Privacidad</a>
            <a href="/cookies" className="hover:text-primary transition-colors whitespace-nowrap">Cookies</a>
          </div>
      </footer>
    </div>
  );
}
