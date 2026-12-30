import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Select from 'react-select';
import { Button, SegmentedControl, Switch } from 'glisse';

export const FUELS = [
  { id: 'g95', label: 'Gasolina 95' },
  { id: 'g98', label: 'Gasolina 98' },
  { id: 'diesel', label: 'Diésel A' },
  { id: 'dieselPremium', label: 'Diésel +' },
  { id: 'glp', label: 'GLP' },
  { id: 'gnc', label: 'GNC' }
];

export const BRAND_OPTIONS = [
  { value: 'all', label: 'Todas las marcas' },
  { value: 'REPSOL', label: 'Repsol' },
  { value: 'CEPSA', label: 'Cepsa / Moeve' },
  { value: 'BP', label: 'BP' },
  { value: 'GALP', label: 'Galp' },
  { value: 'SHELL', label: 'Shell' },
  { value: 'PLENOIL', label: 'Plenoil / Plenergy' },
  { value: 'PETROPRIX', label: 'Petroprix' },
  { value: 'BALLENOIL', label: 'Ballenoil' },
  { value: 'AVIA', label: 'Avia' },
  { value: 'DISA', label: 'Disa' },
  { value: 'CANARY OIL', label: 'Canary Oil' },
  { value: 'CAMPSA', label: 'Campsa' },
  { value: 'PETRONOR', label: 'Petronor' },
  { value: 'BONAREA', label: 'BonÀrea' },
  { value: 'ESCLATOIL', label: 'EsclatOil' },
  { value: 'Q8', label: 'Q8' },
  { value: 'CARREFOUR', label: 'Carrefour' },
  { value: 'ALCAMPO', label: 'Alcampo' },
  { value: 'EROSKI', label: 'Eroski' },
  { value: 'Otras', label: 'Otras marcas independientes' }
];

export default React.memo(function Filters({ filters, setFilters, isPro = false, openSub, servicesStatus = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const { fuelType, province, radius, sortBy, priceCategory, openNow, brand, brands } = filters;

  // Gesto Swipe-Down estilo iOS exclusivo para móvil (< 640px)
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartY = useRef(0);
  const currentDrag = useRef(0);
  const sheetRef = useRef(null);

  const isMobile = () => typeof window !== 'undefined' && window.innerWidth < 640;

  const openModal = () => {
    setIsOpen(true);
    setDragY(0);
    currentDrag.current = 0;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsAnimating(true);
      });
    });
  };

  const closeModal = () => {
    setIsAnimating(false);
    setTimeout(() => {
      setIsOpen(false);
      setDragY(0);
      currentDrag.current = 0;
      setIsDragging(false);
    }, 280);
  };

  const handleDragStart = (clientY) => {
    // En PC no se activa el arrastre para cerrar: la X y el backdrop son suficientes
    if (!isMobile()) return;
    touchStartY.current = clientY;
    currentDrag.current = 0;
    setIsDragging(true);
  };

  const handleDragMove = (clientY) => {
    if (!isDragging || !isMobile()) return;
    const delta = clientY - touchStartY.current;
    if (delta > 0) {
      currentDrag.current = delta;
      setDragY(delta);
    } else {
      currentDrag.current = 0;
      setDragY(0);
    }
  };

  const handleDragEnd = () => {
    if (!isDragging || !isMobile()) return;
    setIsDragging(false);
    if (currentDrag.current > 80) {
      closeModal();
    } else {
      setDragY(0);
      currentDrag.current = 0;
    }
  };

  const handleChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (!isOpen) return;
    const syncDark = () => setIsDark(document.documentElement.classList.contains('dark'));
    syncDark();
    const observer = new MutationObserver(syncDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [isOpen]);

  // Múltiples marcas seleccionadas
  const selectedBrands = Array.isArray(brands)
    ? brands
    : (brand && brand !== 'all' && brand !== 'multi' ? [brand] : []);

  const toggleBrand = (bVal) => {
    if (bVal === 'all') {
      setFilters(prev => ({ ...prev, brands: [], brand: 'all' }));
      return;
    }
    const exists = selectedBrands.includes(bVal);
    const updated = exists ? selectedBrands.filter(b => b !== bVal) : [...selectedBrands, bVal];
    setFilters(prev => ({
      ...prev,
      brands: updated,
      brand: updated.length === 1 ? updated[0] : (updated.length === 0 ? 'all' : 'multi')
    }));
  };

  const removeBrand = (bVal) => {
    const updated = selectedBrands.filter(b => b !== bVal);
    setFilters(prev => ({
      ...prev,
      brands: updated,
      brand: updated.length === 1 ? updated[0] : (updated.length === 0 ? 'all' : 'multi')
    }));
  };

  const clearAllBrands = () => {
    setFilters(prev => ({ ...prev, brands: [], brand: 'all' }));
  };

  const getBrandLabel = (val) => {
    const found = BRAND_OPTIONS.find(b => b.value === val);
    return found ? found.label : val;
  };

  const provinceOptions = [
    { value: 'auto', label: 'Detectar por GPS' },
    { value: 'all', label: 'Toda España' },
    { value: '01', label: 'Álava' }, { value: '02', label: 'Albacete' }, { value: '03', label: 'Alicante' },
    { value: '04', label: 'Almería' }, { value: '33', label: 'Asturias' }, { value: '05', label: 'Ávila' },
    { value: '06', label: 'Badajoz' }, { value: '07', label: 'Baleares' }, { value: '08', label: 'Barcelona' },
    { value: '09', label: 'Burgos' }, { value: '10', label: 'Cáceres' }, { value: '11', label: 'Cádiz' },
    { value: '39', label: 'Cantabria' }, { value: '12', label: 'Castellón' }, { value: '51', label: 'Ceuta' },
    { value: '13', label: 'Ciudad Real' }, { value: '14', label: 'Córdoba' }, { value: '15', label: 'A Coruña' },
    { value: '16', label: 'Cuenca' }, { value: '17', label: 'Girona' }, { value: '18', label: 'Granada' },
    { value: '19', label: 'Guadalajara' }, { value: '20', label: 'Guipúzcoa' }, { value: '21', label: 'Huelva' },
    { value: '22', label: 'Huesca' }, { value: '23', label: 'Jaén' }, { value: '24', label: 'León' },
    { value: '25', label: 'Lleida' }, { value: '27', label: 'Lugo' }, { value: '28', label: 'Madrid' },
    { value: '29', label: 'Málaga' }, { value: '52', label: 'Melilla' }, { value: '30', label: 'Murcia' },
    { value: '31', label: 'Navarra' }, { value: '32', label: 'Ourense' }, { value: '34', label: 'Palencia' },
    { value: '35', label: 'Las Palmas' }, { value: '36', label: 'Pontevedra' }, { value: '26', label: 'La Rioja' },
    { value: '37', label: 'Salamanca' }, { value: '38', label: 'S.C. de Tenerife' }, { value: '40', label: 'Segovia' },
    { value: '41', label: 'Sevilla' }, { value: '42', label: 'Soria' }, { value: '43', label: 'Tarragona' },
    { value: '44', label: 'Teruel' }, { value: '45', label: 'Toledo' }, { value: '46', label: 'Valencia' },
    { value: '47', label: 'Valladolid' }, { value: '49', label: 'Zamora' }, { value: '50', label: 'Zaragoza' }
  ];
  const radiusOptions = [
    { value: 5, label: '5 km' },
    { value: 10, label: '10 km' },
    { value: 20, label: '20 km' },
    { value: 50, label: '50 km' },
    { value: 0, label: 'Sin límite' }
  ];
  const sortOptions = [
    { value: 'realCost', label: 'Mejor coste real' },
    { value: 'price', label: 'Más baratas' },
    { value: 'distance', label: 'Más cercanas' }
  ];
  const priceCategoryOptions = [
    { value: 'all', label: 'Todas' },
    { value: 'cheap', label: 'Solo Económicas' },
    { value: 'cheap_avg', label: 'Económicas y Medias' }
  ];

  const customStyles = {
    control: (base, state) => ({
      ...base,
      backgroundColor: isDark ? '#1b1c22' : '#fff',
      border: state.isFocused ? `1px solid ${isDark ? 'rgba(255,255,255,0.35)' : '#161616'}` : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
      borderRadius: '10px',
      boxShadow: 'none',
      minHeight: '40px',
      fontSize: '0.875rem',
      fontWeight: 500,
      cursor: 'pointer',
      color: isDark ? '#f4f4f5' : '#161616',
    }),
    placeholder: (base) => ({
      ...base,
      color: isDark ? '#64748b' : '#94a3b8',
      fontSize: '0.875rem'
    }),
    menuList: (base) => ({
      ...base,
      padding: '4px',
      maxHeight: '220px',
      '::-webkit-scrollbar': { display: 'none' },
      scrollbarWidth: 'none',
      msOverflowStyle: 'none'
    }),
    option: (base, { isFocused, isSelected }) => ({
      ...base,
      backgroundColor: isSelected
        ? (isDark ? 'rgba(107, 98, 242, 0.22)' : 'rgba(107, 98, 242, 0.12)')
        : isFocused
          ? (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)')
          : 'transparent',
      color: isSelected
        ? (isDark ? '#e0e7ff' : '#3730a3')
        : (isDark ? '#e4e4e7' : '#0f172a'),
      fontSize: '0.875rem',
      fontWeight: isSelected ? 600 : 500,
      cursor: 'pointer',
      padding: '10px 14px',
      borderRadius: '0.5rem',
      marginBottom: '2px',
      '&:active': {
        backgroundColor: isDark ? 'rgba(107, 98, 242, 0.28)' : 'rgba(107, 98, 242, 0.16)'
      }
    }),
    input: (base) => ({
      ...base,
      color: isDark ? '#f4f4f5' : '#161616'
    }),
    singleValue: (base) => ({
      ...base,
      color: isDark ? '#fff' : '#0f172a',
      fontWeight: 600
    }),
    menuPortal: base => ({ ...base, zIndex: 9999999 }),
    menu: (base) => ({
      ...base,
      backgroundColor: isDark ? '#16171c' : '#fff',
      borderRadius: '14px',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'}`,
      boxShadow: '0 14px 40px -10px rgba(0,0,0,0.55)',
      overflow: 'hidden',
      zIndex: 99999
    })
  };

  // Bloqueo total del scroll de fondo
  useEffect(() => {
    if (isOpen) {
      const scrollY = window.scrollY;
      const originalPosition = document.body.style.position;
      const originalTop = document.body.style.top;
      const originalWidth = document.body.style.width;
      const originalOverflow = document.body.style.overflow;
      const originalTouchAction = document.body.style.touchAction;

      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
      document.documentElement.style.overflow = 'hidden';

      return () => {
        document.body.style.position = originalPosition;
        document.body.style.top = originalTop;
        document.body.style.width = originalWidth;
        document.body.style.overflow = originalOverflow;
        document.body.style.touchAction = originalTouchAction;
        document.documentElement.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isOpen]);

  // Cálculos dinámicos de opacidad y escala según arrastre (solo móvil)
  const dragProgress = Math.min(1, dragY / 300);
  const dynamicBackdropOpacity = isAnimating ? Math.max(0, 1 - dragProgress * 0.8) : 0;
  const dynamicScale = isAnimating ? Math.max(0.92, 1 - (dragY / 1800)) : 0.95;

  const SERVICE_META = {
    lavado: { label: 'Lavado', icon: 'fa-soap' },
    aguaAire: { label: 'Agua y aire', icon: 'fa-wind' },
    tienda: { label: 'Tienda', icon: 'fa-store' },
    cafeteria: { label: 'Cafetería', icon: 'fa-mug-hot' }
  };
  const selectedServices = isPro && Array.isArray(filters.services) ? filters.services : [];

  const removeService = (sVal) => {
    setFilters(prev => ({
      ...prev,
      services: (Array.isArray(prev.services) ? prev.services : []).filter(x => x !== sVal)
    }));
  };

  const clearAllServices = () => {
    setFilters(prev => ({ ...prev, services: [] }));
  };

  const activeFilterCount = selectedBrands.length + selectedServices.length + (openNow ? 1 : 0);

  const FUEL_SHORT_LABELS = {
    g95: '95',
    g98: '98',
    diesel: 'Diésel',
    dieselPremium: 'Diésel+',
    glp: 'GLP',
    gnc: 'GNC'
  };

  return (
    <div className="flex flex-col gap-2">
      {/* DIMENSION + GLISSE FUEL SEGMENTED CONTROL — centrado en PC, deslizable en móvil */}
      <div className="relative z-20 has-[[data-lifted]]:z-40 has-[[data-lensing]]:z-40 overflow-x-auto lg:overflow-visible no-scrollbar -mx-3 px-3 py-4 -my-3 flex pointer-events-none">
        <SegmentedControl
          size="md"
          className="mx-auto shrink-0 pointer-events-auto"
          style={{ '--lg-tab-width': '62px' }}
          value={fuelType}
          onValueChange={(val) => handleChange('fuelType', val)}
          items={FUELS.map(fuel => ({
            value: fuel.id,
            label: FUEL_SHORT_LABELS[fuel.id] || fuel.label
          }))}
        />
      </div>

      {/* ACCIÓN RÁPIDA + BOTÓN FILTROS (ligeros para evitar lag por múltiples filtros SVG) */}
      <div className="relative z-10 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => handleChange('sortBy', sortBy === 'realCost' ? 'price' : 'realCost')}
          className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full font-medium text-[12px] transition-colors cursor-pointer border active:scale-[0.98] ${
            sortBy === 'realCost'
              ? 'bg-emerald-600 text-white border-transparent dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/35'
              : 'bg-white/70 dark:bg-[#16171c] text-emerald-700 dark:text-[#d4d4d8] border-emerald-500/25 dark:border-white/[0.08] hover:bg-emerald-500/10 dark:hover:bg-[#1d1e26]'
          }`}
          title="Ordenar por coste total real: precio × depósito + ida y vuelta (6,5 L/100 km)"
        >
          <i className="fa-solid fa-route text-[10px]"></i>
          <span className="truncate">Más rentable</span>
        </button>

        <button 
          type="button"
          onClick={openModal}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full font-medium text-[12px] transition-colors bg-white/70 dark:bg-[#16171c] text-slate-700 dark:text-[#d4d4d8] border border-black/10 dark:border-white/[0.08] hover:bg-black/5 dark:hover:bg-[#1d1e26] cursor-pointer active:scale-[0.98]"
        >
          <i className="fa-solid fa-sliders text-[10px] text-slate-500 dark:text-[#c2c2c2]"></i>
          <span className="truncate">Filtros</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-900 text-white dark:bg-white dark:text-[#161616] shrink-0">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* CHIPS DE GASOLINERAS SELECCIONADAS FUERA DEL MODAL */}
      {selectedBrands.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 py-0.5 animate-in fade-in duration-200">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
            <i className="fa-solid fa-gas-pump text-[10px] text-primary"></i>
            <span>Marcas:</span>
          </span>
          {selectedBrands.map(bVal => (
            <span
              key={bVal}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 transition-transform hover:scale-105"
            >
              <span>{getBrandLabel(bVal)}</span>
              <button
                type="button"
                onClick={() => removeBrand(bVal)}
                className="w-3.5 h-3.5 rounded-full hover:bg-primary/20 flex items-center justify-center text-[9px] transition-colors cursor-pointer"
                title={`Quitar ${getBrandLabel(bVal)}`}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={clearAllBrands}
            className="text-[10px] font-bold text-slate-400 hover:text-rose-500 underline ml-1 cursor-pointer transition-colors"
          >
            Limpiar
          </button>
        </div>
      )}

      {/* CHIPS DE SERVICIOS Y ABIERTO AHORA ACTIVOS */}
      {(selectedServices.length > 0 || openNow) && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 py-0.5 animate-in fade-in duration-200">
          {openNow && (
            <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>Abierto ahora</span>
              <button
                type="button"
                onClick={() => handleChange('openNow', false)}
                className="w-3.5 h-3.5 rounded-full hover:bg-emerald-500/20 flex items-center justify-center text-[9px] transition-colors cursor-pointer"
                title="Quitar filtro Abierto ahora"
                aria-label="Quitar filtro Abierto ahora"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </span>
          )}
          {selectedServices.length > 0 && (
            <>
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                <i className="fa-solid fa-soap text-[10px] text-indigo-400"></i>
                <span>Servicios:</span>
              </span>
              {selectedServices.map(sVal => (
                <span
                  key={sVal}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/12 text-indigo-700 dark:text-indigo-200 border border-indigo-500/25"
                >
                  <span>{SERVICE_META[sVal]?.label || sVal}</span>
                  <button
                    type="button"
                    onClick={() => removeService(sVal)}
                    className="w-3.5 h-3.5 rounded-full hover:bg-indigo-500/20 flex items-center justify-center text-[9px] transition-colors cursor-pointer"
                    title={`Quitar ${SERVICE_META[sVal]?.label || sVal}`}
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAllServices}
                className="text-[10px] font-bold text-slate-400 hover:text-rose-500 underline ml-1 cursor-pointer transition-colors"
              >
                Limpiar
              </button>
            </>
          )}
        </div>
      )}

      {/* MODAL RESPONSIVE: BOTTOM-SHEET EN MÓVIL / POPUP ELEGANTE EN PC */}
      {isOpen && createPortal(
        <div 
          className="fixed inset-0 z-[99999] flex flex-col justify-end sm:justify-center sm:items-center select-none"
          style={{ overscrollBehavior: 'none' }}
        >
          {/* BACKDROP LIGERO (120 FPS sobre WebGL) */}
          <div 
            className="absolute inset-0 bg-black/65 transition-opacity duration-300"
            style={{ 
              opacity: dynamicBackdropOpacity,
              transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)'
            }}
            onClick={closeModal}
            onTouchMove={(e) => e.preventDefault()}
          />

          {/* CONTENEDOR DE LA VENTANA MODAL */}
          <div 
            ref={sheetRef}
            style={{
              transform: isMobile()
                ? `translateY(${isAnimating ? dragY : '100%'}) scale(${dynamicScale})`
                : (isAnimating ? 'scale(1)' : 'scale(0.95)'),
              opacity: isAnimating ? 1 : 0,
              transition: (isMobile() && isDragging)
                ? 'none' 
                : 'transform 0.3s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.25s cubic-bezier(0.32, 0.72, 0, 1)',
              transformOrigin: isMobile() ? 'bottom center' : 'center',
              overscrollBehavior: 'contain'
            }}
            className="relative bg-[#f5f5f7] dark:bg-[#14151a] w-full sm:w-[520px] rounded-t-[32px] sm:rounded-[28px] p-5 pt-3 sm:pt-6 border-t sm:border border-black/10 dark:border-white/[0.1] flex flex-col max-h-[88vh] overflow-y-auto overscroll-contain shadow-2xl"
          >
            {/* TIRADOR ESTILO IPHONE (SOLO VISIBLE Y DESLIZABLE EN MÓVIL) */}
            <div 
              className="w-full flex flex-col items-center justify-center py-2 -mt-1 touch-none select-none group sm:hidden cursor-grab active:cursor-grabbing"
              onTouchStart={(e) => handleDragStart(e.touches[0].clientY)}
              onTouchMove={(e) => {
                if (e.cancelable) e.preventDefault();
                handleDragMove(e.touches[0].clientY);
              }}
              onTouchEnd={handleDragEnd}
              title="Desliza hacia abajo para cerrar"
            >
              <div 
                style={{
                  width: isDragging ? Math.min(80, 48 + dragY * 0.25) + 'px' : undefined
                }}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  isDragging 
                    ? 'bg-primary shadow-sm shadow-primary/40' 
                    : 'w-12 bg-slate-300 dark:bg-zinc-700'
                }`}
              ></div>
            </div>
            
            <div className="dimension-violet-line mb-3 hidden sm:block" />
            {/* CABECERA DEL MODAL */}
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-lg font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2 tracking-[-0.02em]">
                <i className="fa-solid fa-sliders text-slate-500 dark:text-[#c2c2c2] text-sm"></i>
                <span>Opciones de Búsqueda</span>
              </h2>
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={closeModal}
                className="!w-8 !h-8 !min-w-0 !p-0"
                aria-label="Cerrar opciones"
                title="Cerrar opciones"
                icon={<i className="fa-solid fa-xmark text-xs"></i>}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-50">
              
              {/* SELECTOR MÚLTIPLE DE MARCAS / GASOLINERAS */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-slate-700 dark:text-slate-300 font-bold text-sm flex items-center gap-1.5">
                    <i className="fa-solid fa-gas-pump text-primary text-xs"></i>
                    <span>Gasolineras / Marcas</span>
                  </label>
                  {selectedBrands.length > 0 && (
                    <span className="text-[11px] font-semibold text-slate-400 animate-in fade-in">
                      {selectedBrands.length} {selectedBrands.length === 1 ? 'seleccionada' : 'seleccionadas'}
                    </span>
                  )}
                </div>

                {/* CHIPS ARRIBA CON NOMBRE Y BOTÓN X PARA QUITAR CADA UNA */}
                {selectedBrands.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5 p-2.5 rounded-2xl bg-slate-200/60 dark:bg-white/5 border border-slate-300/50 dark:border-white/10 animate-in fade-in zoom-in-95 duration-200">
                    {selectedBrands.map(bVal => (
                      <span
                        key={bVal}
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-[#14151a] shadow-sm transition-all hover:scale-105 active:scale-95 animate-in zoom-in-90 duration-150"
                      >
                        <span>{getBrandLabel(bVal)}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeBrand(bVal);
                          }}
                          className="w-4 h-4 rounded-full bg-white/20 hover:bg-white/30 dark:bg-black/15 dark:hover:bg-black/25 flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                          title={`Quitar ${getBrandLabel(bVal)}`}
                        >
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={clearAllBrands}
                      className="ml-auto text-[11px] font-bold text-slate-500 hover:text-rose-500 px-2 py-0.5 rounded-md hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      Limpiar todas
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-2 font-medium">
                    Todas las marcas activas (selecciona abajo una o varias para filtrar)
                  </p>
                )}

                <Select
                  styles={customStyles}
                  options={BRAND_OPTIONS}
                  value={null}
                  placeholder={
                    selectedBrands.length === 0
                      ? "Seleccionar gasolineras (pulsa para añadir)..."
                      : `Añadir más marcas (${selectedBrands.length} activas)...`
                  }
                  onChange={(s) => {
                    if (s) toggleBrand(s.value);
                  }}
                  formatOptionLabel={(option) => {
                    if (option.value === 'all') {
                      return (
                        <div className="flex items-center justify-between w-full">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{option.label}</span>
                          {selectedBrands.length === 0 && <i className="fa-solid fa-check text-indigo-600 dark:text-indigo-300 text-xs"></i>}
                        </div>
                      );
                    }
                    const isSelected = selectedBrands.includes(option.value);
                    return (
                      <div className="flex items-center justify-between w-full">
                        <span className={isSelected ? 'font-semibold text-indigo-700 dark:text-indigo-200' : 'text-slate-800 dark:text-slate-100'}>
                          {option.label}
                        </span>
                        {isSelected && (
                          <span className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-300 font-bold">
                            <i className="fa-solid fa-check"></i>
                          </span>
                        )}
                      </div>
                    );
                  }}
                  closeMenuOnSelect={false}
                  isSearchable={true}
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  classNamePrefix="rs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-2 font-bold text-sm">Provincia</label>
                <Select styles={customStyles} options={provinceOptions} value={provinceOptions.find(o => o.value === province) || provinceOptions[0]} onChange={(s) => handleChange('province', s.value)} isSearchable={false} menuPortalTarget={document.body} menuPosition="fixed" classNamePrefix="rs" />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-2 font-bold text-sm">Radio Máximo</label>
                <Select styles={customStyles} options={radiusOptions} value={radiusOptions.find(o => o.value === radius) || radiusOptions[1]} onChange={(s) => handleChange('radius', s.value)} isSearchable={false} menuPortalTarget={document.body} menuPosition="fixed" classNamePrefix="rs" />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-2 font-bold text-sm">Categoría</label>
                <Select styles={customStyles} options={priceCategoryOptions} value={priceCategoryOptions.find(o => o.value === priceCategory) || priceCategoryOptions[0]} onChange={(s) => handleChange('priceCategory', s.value)} isSearchable={false} menuPortalTarget={document.body} menuPosition="fixed" classNamePrefix="rs" />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-2 font-bold text-sm">Ordenación</label>
                <Select styles={customStyles} options={sortOptions} value={sortOptions.find(o => o.value === sortBy) || sortOptions[0]} onChange={(s) => handleChange('sortBy', s.value)} isSearchable={false} menuPortalTarget={document.body} menuPosition="fixed" classNamePrefix="rs" />
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-black/10 dark:border-white/10 flex flex-col gap-3">
               {/* Filtro por Servicios (PRO) */}
               <div className="bg-black/[0.04] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] px-4 py-3 rounded-[20px]">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-900 dark:text-[#f4f4f5] text-sm flex items-center gap-2">
                        <span>Servicios de estación</span>
                        {!isPro && (
                          <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-1">
                            <i className="fa-solid fa-lock text-[7px]"></i>
                            PRO
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[#8e8f98]">
                        {!isPro
                          ? 'Filtra gasolineras con lavado, agua y aire o tienda'
                          : servicesStatus?.warming
                            ? `Indexando provincia: ${servicesStatus.cached || 0}/${servicesStatus.total || 0} estaciones...`
                            : servicesStatus?.unavailable
                              ? 'Servicios no disponibles temporalmente'
                              : selectedServices.length > 0 && servicesStatus?.total > 0
                                ? `Filtrando sobre ${servicesStatus.cached}/${servicesStatus.total} estaciones cacheadas`
                                : 'Filtra toda la provincia por servicios disponibles'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'lavado', label: 'Lavado', icon: 'fa-soap' },
                      { id: 'aguaAire', label: 'Agua y aire', icon: 'fa-wind' },
                      { id: 'tienda', label: 'Tienda', icon: 'fa-store' },
                      { id: 'cafeteria', label: 'Cafetería', icon: 'fa-mug-hot' }
                    ].map((srv) => {
                      const activeServices = Array.isArray(filters.services) ? filters.services : [];
                      const isActive = isPro && activeServices.includes(srv.id);
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => {
                            if (!isPro) {
                              closeModal();
                              if (openSub) openSub('pro');
                              return;
                            }
                            const next = isActive
                              ? activeServices.filter((x) => x !== srv.id)
                              : [...activeServices, srv.id];
                            handleChange('services', next);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-slate-900 text-white border-transparent dark:bg-white dark:text-[#14151a]'
                              : 'bg-white/70 dark:bg-[#1b1c22] text-slate-600 dark:text-[#d4d4d8] border-black/[0.08] dark:border-white/[0.1] hover:border-black/20 dark:hover:border-white/25'
                          }`}
                        >
                          <i className={`fa-solid ${srv.icon} text-[10px]`}></i>
                          <span>{srv.label}</span>
                          {!isPro && <i className="fa-solid fa-lock text-[8px] opacity-55 ml-0.5"></i>}
                        </button>
                      );
                    })}
                  </div>
               </div>

               <div className="flex items-center justify-between bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] px-4 py-3 rounded-[20px]">
                  <div className="flex flex-col">
                     <span className="font-medium text-slate-900 dark:text-[#ededed] text-sm">Abierto Ahora</span>
                     <span className="text-xs text-slate-500 dark:text-[#686868]">Filtrar solo estaciones abiertas en este momento</span>
                  </div>
                  <Switch
                    checked={Boolean(openNow)}
                    onCheckedChange={(checked) => handleChange('openNow', checked)}
                    aria-label="Filtrar solo abiertas ahora"
                  />
               </div>
            </div>

            <button 
              onClick={closeModal} 
              className="mt-6 w-full py-3.5 bg-slate-900 dark:bg-white text-white dark:text-[#161616] rounded-full font-medium active:scale-[0.98] transition-all text-[14px] cursor-pointer flex items-center justify-center gap-2 group hover:opacity-90"
            >
              <span>Ver Resultados</span>
              <i className="fa-solid fa-arrow-right text-xs group-hover:translate-x-1 transition-transform"></i>
            </button>
          </div>
        </div>
      , document.body)}
    </div>
  );
});