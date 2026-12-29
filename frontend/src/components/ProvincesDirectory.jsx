import React, { useState, useMemo, startTransition } from 'react';
import { Button, SegmentedControl } from 'glisse';
import SEOHead from './SEOHead.jsx';
import WayGassLogo from './WayGassLogo';
import SpainAtlas3D from './SpainAtlas3D';
import { PROVINCES_DATA } from '../data/provincesData.js';

const ZONE_ITEMS = [
  { value: 'all', label: 'Todas' },
  { value: 'peninsula', label: 'Península' },
  { value: 'canarias', label: 'Canarias' },
  { value: 'baleares', label: 'Baleares' },
  { value: 'ceuta_melilla', label: 'Ceuta/Melilla' }
];

const matchesZone = (p, zone) => {
  if (zone === 'all') return true;
  if (zone === 'canarias') return p.id === '35' || p.id === '38';
  if (zone === 'baleares') return p.id === '07';
  if (zone === 'ceuta_melilla') return p.id === '51' || p.id === '52';
  return p.id !== '35' && p.id !== '38' && p.id !== '07' && p.id !== '51' && p.id !== '52';
};

export default function ProvincesDirectory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [zone, setZone] = useState('all');

  const filteredProvinces = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return PROVINCES_DATA.filter(p => {
      if (!matchesZone(p, zone)) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.region.toLowerCase().includes(term) ||
        p.capital.toLowerCase().includes(term)
      );
    });
  }, [searchTerm, zone]);

  // Agrupar por Comunidad Autónoma
  const groupedByRegion = useMemo(() => {
    const map = {};
    filteredProvinces.forEach(p => {
      if (!map[p.region]) map[p.region] = [];
      map[p.region].push(p);
    });
    return map;
  }, [filteredProvinces]);

  const pageTitle = "Gasolineras Baratas por Provincia en España - Directorio Oficial | WayGass";
  const pageDescription = "Directorio de gasolineras más baratas de España por provincias y comunidades autónomas. Compara precios actualizados hoy de Gasolina 95, Diésel y GLP.";
  const canonicalUrl = "https://waygass.es/gasolineras";

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b0c10] text-slate-900 dark:text-white font-sans selection:bg-primary selection:text-white">
      <SEOHead 
        title={pageTitle}
        description={pageDescription}
        canonical={canonicalUrl}
        breadcrumbs={[
          { name: 'Inicio', url: 'https://waygass.es/' },
          { name: 'Gasolineras', url: canonicalUrl }
        ]}
      />

      {/* HEADER */}
      <header 
        className="px-6 pb-4 border-b border-slate-200 dark:border-white/[0.08] bg-[#f8fafc]/90 dark:bg-[#0f1014]/90 backdrop-blur-xl sticky top-0 z-50 flex items-center justify-between"
        style={{
          paddingTop: 'max(1rem, calc(env(safe-area-inset-top, 0px) + 0.65rem))'
        }}
      >
        <a href="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <WayGassLogo className="w-8 h-8 rounded-[9px] shrink-0" />
          <span className="text-xl font-black tracking-tight">Way<span className="text-primary">Gass</span></span>
        </a>
        <Button
          type="button"
          variant="filled"
          size="sm"
          onClick={() => {
            if (window.spaNavigate) window.spaNavigate('/');
            else window.location.href = '/';
          }}
          className="!h-9 !px-4 !text-xs sm:!text-sm !font-medium !gap-1.5 shrink-0"
        >
          <i className="fa-solid fa-map-location-dot text-xs"></i>
          <span>Ir al mapa</span>
        </Button>
      </header>

      {/* HERO SECTION */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs sm:text-sm text-slate-500 font-medium">
          <a href="/" className="hover:text-primary transition-colors">Inicio</a>
          <i className="fa-solid fa-chevron-right text-[10px] opacity-60"></i>
          <span className="text-slate-900 dark:text-white font-bold">Gasolineras por Provincia</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-center mb-8 sm:mb-12">
          <div className="lg:col-span-7 text-center lg:text-left space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-black uppercase tracking-wider border border-primary/20">
              <i className="fa-solid fa-location-crosshairs"></i>
              Directorio Nacional Completo
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.08]">
              Gasolineras Baratas en España por <span className="text-primary">Provincia</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl mx-auto lg:mx-0">
              Selecciona tu provincia para consultar en tiempo real las estaciones de servicio más baratas, el precio medio y los mejores lugares para repostar Gasolina 95, Diésel y GLP.
            </p>

            {/* BUSCADOR RÁPIDO */}
            <div className="pt-2 max-w-md mx-auto lg:mx-0">
              <div className="relative">
                <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input 
                  type="text"
                  placeholder="Buscar tu provincia o ciudad..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1b1c22] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
                />
                {searchTerm && (
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                    <Button
                      type="button"
                      variant="glass"
                      size="sm"
                      onClick={() => setSearchTerm('')}
                      className="!w-7 !h-7 !min-w-0 !p-0"
                      aria-label="Limpiar búsqueda"
                      icon={<i className="fa-solid fa-xmark text-[10px]"></i>}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SpainAtlas3D
              matchedSlugs={filteredProvinces.map((p) => p.slug)}
              hasSearch={Boolean(searchTerm.trim()) || zone !== 'all'}
            />
          </div>
        </div>

        {/* FILTRO POR ZONA (Glisse liquid glass + startTransition 120 FPS) */}
        <div className="relative z-20 has-[[data-lifted]]:z-40 has-[[data-lensing]]:z-40 mb-8 overflow-x-auto sm:overflow-visible no-scrollbar -mx-2 px-2 py-4 -my-3 flex">
          <SegmentedControl
            size="md"
            className="shrink-0"
            style={{ '--lg-tab-width': '104px' }}
            value={zone}
            onValueChange={(val) => {
              startTransition(() => {
                setZone(val);
              });
            }}
            items={ZONE_ITEMS}
          />
        </div>

        {/* LISTADO POR COMUNIDADES */}
        <div className="space-y-10">
          {Object.keys(groupedByRegion).length === 0 ? (
            <div className="text-center py-12 text-slate-500 bg-white dark:bg-[#16171c] rounded-3xl border border-slate-200 dark:border-white/[0.08]">
              No hemos encontrado ninguna provincia que coincida con "{searchTerm}".
            </div>
          ) : (
            Object.entries(groupedByRegion).map(([region, provinces]) => (
              <section key={region} className="space-y-4">
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-2 h-5 rounded-full bg-primary inline-block"></span>
                  <span>{region}</span>
                  <span className="text-xs font-semibold text-slate-400 font-normal">({provinces.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {provinces.map(p => (
                    <a
                      key={p.slug}
                      href={`/gasolineras/${p.slug}`}
                      className="p-4 rounded-2xl bg-white dark:bg-[#16171c] border border-slate-200 dark:border-white/[0.08] hover:border-primary/40 hover:shadow-md transition-all group flex items-center justify-between"
                    >
                      <div>
                        <div className="font-black text-base text-slate-900 dark:text-white group-hover:text-primary transition-colors">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {p.capital}
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/5 group-hover:bg-primary group-hover:text-white text-slate-400 flex items-center justify-center transition-colors">
                        <i className="fa-solid fa-chevron-right text-xs"></i>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="py-8 px-6 border-t border-slate-200 dark:border-white/[0.08] text-center text-sm text-slate-500 mt-20">
        <p className="font-medium">&copy; {new Date().getFullYear()} WayGass. Comparador oficial de precios de gasolineras en España.</p>
        <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-xs">
          <a href="/" className="hover:text-primary transition-colors">Inicio</a>
          <a href="/blog" className="hover:text-primary transition-colors">Blog</a>
          <a href="/sobre-nosotros" className="hover:text-primary transition-colors">Sobre Nosotros & FAQ</a>
          <a href="/legal" className="hover:text-primary transition-colors">Aviso Legal</a>
          <a href="/privacidad" className="hover:text-primary transition-colors">Privacidad</a>
          <a href="/cookies" className="hover:text-primary transition-colors">Cookies</a>
        </div>
      </footer>
    </div>
  );
}
