import React, { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const getHistoryFuelKey = (label) => {
 const normalized = String(label || '').trim().toLowerCase();
 if (normalized === 'gasolina 95') return 'price95';
 if (normalized === 'gasolina 98') return 'price98';
 if (normalized === 'diésel a' || normalized === 'diesel a') return 'priceDiesel';
 if (normalized === 'diésel +' || normalized === 'diesel +' || normalized === 'diésel+' || normalized === 'diesel+') return 'priceDieselPremium';
 if (normalized === 'glp') return 'priceGlp';
 if (normalized === 'gnc') return 'priceGnc';
 return null;
};

export default function StationList({ stations, totalStations, minPrice, avgPrice, tankSize, radius, getGpsUrl, activeFuelLabel, favoriteIds = [], onToggleFavorite, selectedStationId, onSelectStation, lastUpdate, dataSource, refuelAmount = 20, sortBy }) {
 const cardRefs = useRef({});
 const loadMoreRef = useRef(null);

 const [expandedId, setExpandedId] = useState(null);
 const [historyRowsMap, setHistoryRowsMap] = useState({});
 const [loadingHistory, setLoadingHistory] = useState(false);
 const [detailsMap, setDetailsMap] = useState({});
 const [loadingDetailsId, setLoadingDetailsId] = useState(null);
 const [visibleCount, setVisibleCount] = useState(10);

 const historyFuelKey = useMemo(() => getHistoryFuelKey(activeFuelLabel), [activeFuelLabel]);

 
 
 // Validaciones Globales
 const [globalValidations, setGlobalValidations] = useState({});
 const [userVotes, setUserVotes] = useState({});

 // Cargar validaciones de todas las estaciones al montar
 useEffect(() => {
 const fetchValidations = async () => {
 try {
 const res = await axios.get(`/api/validations/all`);
 setGlobalValidations(res.data);
 } catch (e) {
 console.error("Error cargando validaciones globales", e);
 }
 };
 
 const fetchMyVotes = async () => {
 try {
 const token = (localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
 const res = await axios.get(`/api/validations/me`, {
 headers: token ? { Authorization: `Bearer ${token}` } : {}
 });
 const myVotesMap = {};
 res.data.forEach(v => {
 myVotesMap[v.stationId] = v.type;
 });
 setUserVotes(myVotesMap);
 } catch (e) {
 console.error("Error cargando mis votos", e);
 }
 };

 fetchValidations();
 fetchMyVotes();
 }, [stations]); // Recargar si cambian las estaciones

 const fetchHistoryForStation = async (stationId) => {
 setLoadingHistory(true);
 try {
 const res = await axios.get(`/api/history/${stationId}`);
 const rows = Array.isArray(res.data) ? res.data : [];
 setHistoryRowsMap(prev => ({ ...prev, [stationId]: rows }));
 } catch (error) {
 console.error("Error cargando histórico", error);
 setHistoryRowsMap(prev => ({ ...prev, [stationId]: [] }));
 }
 setLoadingHistory(false);
 };

 useEffect(() => {
 if (expandedId && historyFuelKey && historyRowsMap[expandedId] === undefined) {
   fetchHistoryForStation(expandedId);
 }
 }, [expandedId, historyFuelKey, historyRowsMap]);

 const fetchDetailsForStation = async (stationId) => {
   setLoadingDetailsId(stationId);
   try {
     const res = await axios.get(`/api/stations/${stationId}/details`);
     setDetailsMap(prev => ({ ...prev, [stationId]: res.data || { available: false, services: null } }));
   } catch {
     setDetailsMap(prev => ({ ...prev, [stationId]: { available: false, services: null } }));
   } finally {
     setLoadingDetailsId(prev => (prev === stationId ? null : prev));
   }
 };

 const toggleExpand = async (station) => {
 if (expandedId === station.id) {
 setExpandedId(null);
 return;
 }

 setExpandedId(station.id);

 if (detailsMap[station.id] === undefined) {
   fetchDetailsForStation(station.id);
 }

 if (historyFuelKey && historyRowsMap[station.id] === undefined) {
   await fetchHistoryForStation(station.id);
 }
 };

 useEffect(() => {
 if (selectedStationId) {
   const index = stations.findIndex(s => s.id === selectedStationId);
   if (index !== -1 && index >= visibleCount) {
     setVisibleCount(index + 10);
   }
   
   setTimeout(() => {
     if (cardRefs.current[selectedStationId]) {
       cardRefs.current[selectedStationId].scrollIntoView({ behavior: 'smooth', block: 'center' });
     }
   }, 150);
 } else if (!selectedStationId) {
   const container = document.querySelector('.no-scrollbar');
   if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
 }
 }, [selectedStationId, stations, visibleCount]);

 const handleDeselect = () => {
 if (onSelectStation) onSelectStation(null);
 };

 const handleValidate = async (stationId, type) => {
 try {
 const token = (localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
 
 const currentVote = userVotes[stationId];
 const isCancelling = currentVote === type;
 const targetType = isCancelling ? 'CANCEL' : type;

 await axios.post(`/api/stations/${stationId}/validate`, { type: targetType }, {
 headers: token ? { Authorization: `Bearer ${token}` } : {}
 });
 
 // Actualizar estado local para reflejar el voto inmediatamente
 setGlobalValidations(prev => {
 const stationVals = prev[stationId] || { PRICE_CORRECT: 0, WRONG_PRICE: 0, CLOSED: 0 };
 const updatedVals = { ...stationVals };
 
 if (currentVote && currentVote !== 'CANCEL') {
 updatedVals[currentVote] = Math.max(0, (updatedVals[currentVote] || 0) - 1);
 }
 
 if (!isCancelling) {
 updatedVals[type] = (updatedVals[type] || 0) + 1;
 }

 return { ...prev, [stationId]: updatedVals };
 });
 
 setUserVotes(prev => {
 const newVotes = { ...prev };
 if (isCancelling) {
 delete newVotes[stationId];
 } else {
 newVotes[stationId] = type;
 }
 return newVotes;
 });
 
 } catch (error) {
 console.error("Error enviando validación", error);
 }
 };

 // Calcular la gasolinera recomendada (menor coste real ida y vuelta)
 const recommendedIds = useMemo(() => {
 if (stations.length === 0) return [];
 const validStations = stations.filter(s => s.price > 0 && typeof s.distance === 'number');
 if (validStations.length === 0) return [];

 const capacity = tankSize || 50;
 const scored = validStations.map(s => {
 const trueCost = typeof s.realCost === 'number'
   ? s.realCost
   : (capacity * s.price) + ((s.distance * 2) * 0.065 * s.price);
 return { id: s.id, score: trueCost };
 });

 scored.sort((a, b) => a.score - b.score);
 return [scored[0].id];
 }, [stations, tankSize]);

 const sortedStations = React.useMemo(() => {
    if (!stations || stations.length === 0) return [];
    if (sortBy === 'distance' || sortBy === 'price' || sortBy === 'realCost') {
      return stations;
    }
    const recommended = stations.filter(s => recommendedIds.includes(s.id));
    const others = stations.filter(s => !recommendedIds.includes(s.id));
    return [...recommended, ...others];
 }, [stations, recommendedIds, sortBy]);

 const priceUnit = String(activeFuelLabel || '').trim().toUpperCase() === 'GNC' ? '€/kg' : '€/L';

 const CustomTooltip = ({ active, payload, label }) => {
 if (active && payload && payload.length) {
 return (
 <div className="bg-slate-900 text-white text-[10px] py-1 px-2 rounded-lg font-medium">
 <p>{label}</p>
 <p className="text-amber-300">{payload[0].value.toFixed(3)} {priceUnit}</p>
 </div>
 );
 }
 return null;
 };

 if (!stations || stations.length === 0) {
 return (
 <div className="mt-8 lg:mt-16 mb-auto flex flex-col items-center justify-center text-center p-8 text-slate-500 dark:text-slate-400">
 <i className="fa-solid fa-gas-pump text-5xl text-slate-300 dark:text-slate-700 mb-4"></i>
 <h3 className="text-xl font-medium text-slate-800 dark:text-slate-200 mb-2">No hay estaciones</h3>
 <p>Prueba a ampliar el radio de búsqueda o cambiar los filtros.</p>
 </div>
 );
 }

  return (
    <div className="flex flex-col gap-2.5 pb-4">
 <div className="flex items-center justify-between px-2 -mb-1">
 {lastUpdate ? (
 <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
 <i className="fa-regular fa-clock text-xs"></i>
 Actualizado: {lastUpdate}
 </div>
 ) : <div></div>}
 
 {totalStations !== undefined && totalStations > 0 && (
 <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold bg-transparent border border-slate-200 dark:bg-transparent dark:border-white/10 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 ">
 {stations.length < totalStations ? `Mostrando ${stations.length} de ` : ''}{totalStations} gasolineras
 </div>
 )}
 </div>
 {dataSource === 'preciosgasolina.es' && (
 <div className="px-2 text-[10px] text-slate-400 dark:text-slate-500 leading-snug">
 Respaldo activo · Fuente: <a href="https://preciosgasolina.es/datos/" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">Gasolina hoy (preciosgasolina.es)</a>, con datos oficiales de MITECO (CC BY 4.0).
 </div>
 )}
 {sortedStations.slice(0, visibleCount).map(s => {
 const diff = s.price - minPrice;
 const category = diff <= 0.03 ? 'cheap' : diff > 0.08 ? 'expensive' : 'avg';
 
 const isRecommended = recommendedIds.includes(s.id);
 const isExpanded = expandedId === s.id;
 const isFav = favoriteIds.includes(s.id);
 const isSelected = s.id === selectedStationId;

 let badgeClass = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-400/25';
 let strokeColor = '#f59e0b'; // amber
 
 if (category === 'cheap') {
 badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-400/25';
 strokeColor = '#10b981'; // emerald
 } else if (category === 'expensive') {
 badgeClass = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-400/25';
 strokeColor = '#f43f5e'; // rose
 }

 const stationLiters = refuelAmount / s.price;
  const avgLiters = avgPrice ? (refuelAmount / avgPrice) : 0;
  const diffLiters = avgLiters > 0 ? (stationLiters - avgLiters) : 0;

 return (
 <div 
 key={s.id} 
 ref={el => cardRefs.current[s.id] = el}
 onClick={() => onSelectStation && onSelectStation(s.id)}
 className={`native-card relative flex flex-col transition-all overflow-hidden cursor-pointer ${
 isSelected 
 ? '!border-slate-900 dark:!border-white/70 bg-white dark:bg-[rgba(212,212,212,0.12)]' 
 : isRecommended
 ? '!border-slate-900/30 dark:!border-[rgba(229,229,229,0.3)]'
 : ''
 }`}
 >
 {isRecommended && !isSelected && (
 <div className="absolute top-0 right-0 bg-slate-900 dark:bg-white text-white dark:text-[#161616] text-[10px] font-medium px-3 py-1 rounded-bl-[14px] z-10 flex items-center gap-1.5">
 <i className="fa-solid fa-star text-[9px] opacity-80"></i>
 <span className="tracking-[0.02em]">Recomendada</span>
 </div>
 )}
 {/* Barra de seleccionado con X */}
 {isSelected && (
 <div className="flex items-center justify-between px-4 pt-2.5 pb-0">
 <span className="text-[10px] font-medium text-primary uppercase tracking-widest">Seleccionada</span>
 <button 
 onClick={(e) => { e.stopPropagation(); handleDeselect(); }}
 className="w-5 h-5 flex items-center justify-center bg-slate-200 text-slate-500 rounded-lg hover:bg-slate-300 transition"
 >
 <i className="fa-solid fa-xmark text-xs"></i>
 </button>
 </div>
 )}
 {/* Cabecera de la Tarjeta */}
 <div className={`p-4 flex flex-col gap-3 ${isRecommended && !isSelected ? 'pt-8' : ''}`}>
 <div className="flex items-start justify-between gap-3">
 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-1.5">
 <h3 className="font-medium text-slate-900 dark:text-[#ededed] text-[15px] leading-tight truncate tracking-[-0.01em]">{s.brand}</h3>
 <button 
 onClick={(e) => { e.stopPropagation(); onToggleFavorite && onToggleFavorite(s.id); }}
 className="shrink-0 p-1 rounded-full transition-transform active:scale-75 cursor-pointer relative z-10 touch-manipulation"
 >
 <i className={`text-sm transition-colors ${isFav ? 'fa-solid fa-heart text-rose-400' : 'fa-regular fa-heart text-slate-300 dark:text-[#686868] hover:text-rose-400'}`}></i>
 </button>
 </div>
 <p className="text-[12px] text-slate-500 dark:text-[#c2c2c2] mt-0.5">{s.address}, {s.town}</p>
 </div>

 <div className="text-right shrink-0 min-w-0">
 <span className={`inline-block px-2.5 py-0.5 rounded-full text-[13px] font-medium border ${badgeClass} whitespace-nowrap`}>
 {s.price.toFixed(3)} €/L
 </span>
 <p className="text-[10px] text-slate-500 dark:text-[#c2c2c2] font-normal mt-1 whitespace-nowrap truncate">{activeFuelLabel}</p>
 <p className="text-[10px] text-slate-400 dark:text-[#686868] mt-0.5 font-normal whitespace-nowrap">{s.distance.toFixed(1)} km</p>
 </div>
 </div>

 <div className="bg-black/[0.02] dark:bg-[rgba(22,22,22,0.55)] border border-black/[0.07] dark:border-[rgba(229,229,229,0.12)] rounded-[14px] px-3 py-2 flex flex-col gap-0.5 text-xs text-slate-700 dark:text-[#c2c2c2]">
          <div className="flex justify-between items-center">
            <span className="text-[12px]">Con {refuelAmount}€ repostas:</span>
            <span className="font-medium text-slate-900 dark:text-[#ededed]">{stationLiters.toFixed(2)} L</span>
          </div>
          {diffLiters > 0 && (
            <div className="flex justify-between items-center mt-0.5">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400">vs media zona:</span>
              <span className="font-bold text-[10px] text-emerald-600 dark:text-emerald-400">+{diffLiters.toFixed(2)} L</span>
            </div>
          )}
          {diffLiters < 0 && (
            <div className="flex justify-between items-center mt-0.5">
              <span className="text-[10px] text-rose-600 dark:text-rose-400">vs media zona:</span>
              <span className="font-bold text-[10px] text-rose-600 dark:text-rose-400">{diffLiters.toFixed(2)} L</span>
            </div>
          )}
        </div>

        {(isRecommended || (sortBy === 'realCost' && s.netSavingsVsNearest >= 0.15)) &&
          typeof s.netSavingsVsNearest === 'number' &&
          typeof s.extraKmVsNearest === 'number' &&
          s.netSavingsVsNearest >= 0.10 &&
          !s.isNearest && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-2 flex items-start gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 leading-snug">
            <i className="fa-solid fa-route text-[11px] mt-[2px] shrink-0 text-emerald-600 dark:text-emerald-400"></i>
            <div>
              <span className="font-bold">
                {s.extraKmVsNearest > 0.2
                  ? `Aunque está ${s.extraKmVsNearest.toFixed(1).replace('.', ',')} km más lejos, te ahorras ${s.netSavingsVsNearest.toFixed(2).replace('.', ',')} €`
                  : `Te ahorras ${s.netSavingsVsNearest.toFixed(2).replace('.', ',')} € frente a la más cercana`}
              </span>
              <span className="block text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
                Llenado de {tankSize || 50} L + ida y vuelta (~6,5 L/100 km)
              </span>
            </div>
          </div>
        )}

 {/* Botón de Histórico y Servicios */}
 <button 
 onClick={(e) => { e.stopPropagation(); toggleExpand(s); }}
 className={`w-full flex items-center justify-center gap-2 py-2 mt-1 transition-colors rounded-full text-[12px] font-medium border ${
 isExpanded
   ? 'bg-black/[0.06] text-slate-900 border-black/15 dark:bg-white/10 dark:text-[#ededed] dark:border-[rgba(229,229,229,0.28)]'
   : 'bg-transparent border-black/10 dark:border-[rgba(229,229,229,0.16)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-slate-600 dark:text-[#c2c2c2]'
 }`}
 >
 <i className={`fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}></i>
 {isExpanded ? 'Ocultar Detalles' : 'Ver Servicios e Histórico (30d)'}
 </button>

 <div className="flex items-center justify-between text-xs text-slate-400 dark:text-[#686868] pt-3 border-t border-black/[0.06] dark:border-[rgba(229,229,229,0.1)]">
 <div className={`flex items-start sm:items-center gap-1.5 text-[11px] font-medium px-2 py-1.5 rounded-md mr-3 ${
 s.isOpen === true
   ? 'bg-emerald-50 dark:bg-emerald-500/10 backdrop-blur-md text-emerald-600 dark:text-emerald-400'
   : s.isOpen === false
     ? 'bg-red-50 dark:bg-red-500/10 backdrop-blur-md text-red-600 dark:text-red-400'
     : 'bg-slate-100 dark:bg-white/5 backdrop-blur-md text-slate-500 dark:text-slate-400'
 }`}>
 <i className={`fa-regular fa-clock text-xs shrink-0 mt-[1px] ${
 s.isOpen === true ? 'text-emerald-500' : s.isOpen === false ? 'text-red-500' : 'text-slate-400'
 }`}></i>
 <span className="leading-relaxed">
    {s.isOpen === null ? (
      <span>{s.schedule || 'Horario no disponible'}</span>
    ) : (
      <>
        <span className="font-bold">
          {s.isOpen ? 'Abierto' : 'Cerrado'}
        </span> &bull; {s.schedule}
      </>
    )}
  </span>
 </div>
 <div className="flex items-center gap-1.5 shrink-0">
   <a 
     href={"https://api.whatsapp.com/send?text=" + encodeURIComponent(`¡Mira esta gasolinera barata en WayGass! ${s.brand} a ${s.priceFormatted || (s.price !== undefined ? Number(s.price).toFixed(3) : '')} €/L en ${s.address}${(s.town || s.city) ? ` (${s.town || s.city})` : ''}. Consulta más en https://waygass.es`)}
     target="_blank" 
     rel="noopener noreferrer" 
     className="bg-transparent border border-black/10 dark:border-[rgba(229,229,229,0.18)] text-slate-700 dark:text-[#ededed] hover:bg-emerald-500/15 hover:border-emerald-500/30 hover:text-emerald-600 dark:hover:text-emerald-300 px-2.5 py-1.5 rounded-full transition text-[11px] flex items-center gap-1 font-medium cursor-pointer"
     title="Compartir por WhatsApp"
   >
     <i className="fa-brands fa-whatsapp text-xs"></i>
     <span className="hidden sm:inline">Compartir</span>
   </a>
   <a 
     href={getGpsUrl(s.lat, s.lng)} 
     target="_blank" 
     rel="noopener noreferrer" 
     className="bg-slate-900 dark:bg-white text-white dark:text-[#161616] font-medium px-3.5 py-1.5 rounded-full transition text-[12px] flex items-center gap-1.5 hover:opacity-90"
   >
     <span>Ir al GPS</span>
     <i className="fa-solid fa-location-arrow text-[10px]"></i>
   </a>
 </div>
 </div>
 </div>

 {/* Zona Expandida: Servicios y Gráfica de Histórico */}
 {isExpanded && (() => {
 const details = detailsMap[s.id];
 const services = details?.services;
 const serviceItems = services ? [
   { key: 'lavado', label: 'Lavado', icon: 'fa-soap', active: services.lavado, activeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30' },
   { key: 'aguaAire', label: 'Agua y aire', icon: 'fa-wind', active: services.aguaAire, activeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
   { key: 'tienda', label: 'Tienda', icon: 'fa-store', active: services.tienda, activeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
   { key: 'cafeteria', label: 'Cafetería', icon: 'fa-mug-hot', active: services.cafeteria, activeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30' }
 ] : [];
 const stationHistoryRows = historyRowsMap[s.id] || [];
 const historyData = historyFuelKey
   ? stationHistoryRows
       .map(d => {
         const dateObj = new Date(d.date);
         const day = dateObj.getDate();
         const month = dateObj.toLocaleString('es-ES', { month: 'short' });
         return { name: `${day} ${month}`, precio: d[historyFuelKey] };
       })
       .filter(d => d.precio != null)
       .reverse()
   : [];
 return (
 <div className="bg-transparent dark:bg-transparent dark:border-white/10 border-t border-slate-100 dark:border-slate-800 p-4 animate-in slide-in-from-top-2 fade-in duration-200">
 {loadingDetailsId === s.id && (
   <div className="mb-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-400">
     <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
     <span>Comprobando servicios disponibles...</span>
   </div>
 )}
 {loadingDetailsId !== s.id && details && !services && (
   <div className="mb-3 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500">
     <span className="flex items-center gap-1.5 min-w-0">
       <i className="fa-solid fa-circle-info text-slate-400 shrink-0"></i>
       <span className="truncate">Servicios no disponibles ahora mismo.</span>
     </span>
     <button
       type="button"
       onClick={(e) => { e.stopPropagation(); fetchDetailsForStation(s.id); }}
       className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 font-semibold transition-colors cursor-pointer active:scale-95"
     >
       <i className="fa-solid fa-rotate-right text-[10px]"></i>
       <span>Reintentar</span>
     </button>
   </div>
 )}
 {services && (
   <div className="mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
     <div className="flex items-center justify-between gap-2 mb-2">
       <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Servicios de la estación</span>
       {details?.officialName && (
         <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[55%]" title={details.officialName}>
           {details.officialName}
         </span>
       )}
     </div>
     <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
       {serviceItems.map(item => (
         <div
           key={item.key}
           className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
             item.active
               ? item.activeClass
               : 'bg-slate-50/70 text-slate-400 border-slate-200/60 dark:bg-white/5 dark:text-slate-500 dark:border-white/10 line-through opacity-60'
           }`}
           title={`${item.label}: ${item.active ? 'Disponible' : 'No disponible'}`}
         >
           <i className={`fa-solid ${item.icon} text-[10px] shrink-0`}></i>
           <span className="truncate">{item.label}</span>
         </div>
       ))}
     </div>
     {details?.schedule && s.schedule === 'Horario no disponible' && (
       <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5 leading-snug">
         <i className="fa-regular fa-clock text-[10px] mt-[1px] shrink-0"></i>
         <span>Horario oficial: {details.schedule}</span>
       </p>
     )}
   </div>
 )}
 <div className="flex items-center justify-between mb-3">
 <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Histórico de Precios &bull; {activeFuelLabel}</span>
 <span className="text-[9px] font-medium text-slate-400 dark:text-slate-500">Últimos 30 días</span>
 </div>
 
 <div className="h-32 w-full">
 {!historyFuelKey ? (
 <div className="w-full h-full flex flex-col items-center justify-center text-center px-3 gap-1">
 <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
 Histórico aún no disponible para {activeFuelLabel}.
 </span>
 <span className="text-[10px] text-slate-400 dark:text-slate-500">
 Selecciona un combustible compatible para ver su evolución.
 </span>
 </div>
 ) : loadingHistory ? (
 <div className="w-full h-full flex items-center justify-center">
 <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-lg animate-spin"></div>
 </div>
 ) : historyData.length > 0 ? (
 <ResponsiveContainer width="100%" height="100%">
 <LineChart data={historyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
 <XAxis 
 dataKey="name" 
 axisLine={false} 
 tickLine={false} 
 tick={{fontSize: 9, fill: '#94a3b8'}} 
 minTickGap={15}
 />
 <YAxis 
 domain={['auto', 'auto']} 
 axisLine={false} 
 tickLine={false} 
 tick={{fontSize: 9, fill: '#94a3b8'}}
 tickFormatter={(val) => val.toFixed(2)}
 />
 <Tooltip content={<CustomTooltip />} />
 <Line 
 type="monotone" 
 dataKey="precio" 
 stroke={strokeColor} 
 strokeWidth={3} 
 dot={false}
 activeDot={{ r: 4, strokeWidth: 0, fill: strokeColor }}
 />
 </LineChart>
 </ResponsiveContainer>
 ) : (
 <div className="w-full h-full flex flex-col items-center justify-center text-center px-3 gap-1">
 <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
 Sin registros históricos de {activeFuelLabel} todavía.
 </span>
 <span className="text-[10px] text-slate-400 dark:text-slate-500">
 Se irán guardando con cada actualización diaria.
 </span>
 </div>
 )}
 </div>
 </div>
 );
 })()}
 
 {/* Botones de Validación (Comunidad) - Siempre visibles */}
 <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-white/10 bg-transparent rounded-b-xl">
 <div className="flex items-center justify-between mb-2">
 <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest">Comunidad Waygass</span>
 {globalValidations[s.id]?.PRICE_CORRECT > 0 && (
 <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
 {globalValidations[s.id].PRICE_CORRECT} {globalValidations[s.id].PRICE_CORRECT === 1 ? 'persona' : 'personas'} dicen que el precio es correcto
 </span>
 )}
 </div>
 <div className="flex gap-1.5 sm:gap-2">
 <button 
 onClick={(e) => { e.stopPropagation(); handleValidate(s.id, 'PRICE_CORRECT'); }}
 className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${
 userVotes[s.id] === 'PRICE_CORRECT'
 ? 'bg-emerald-500/10 backdrop-blur-md text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 ' 
 : 'bg-slate-50/50 dark:bg-white/5 backdrop-blur-lg border border-slate-200/50 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-emerald-500/10 backdrop-blur-md hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-500/30 '
 }`}
 title={userVotes[s.id] === 'PRICE_CORRECT' ? "Cancelar validación" : "El precio es correcto"}
 >
 <i className="fa-solid fa-thumbs-up text-xs"></i>
 <span className="hidden sm:inline">Correcto</span>
 </button>

 <button 
 onClick={(e) => { e.stopPropagation(); handleValidate(s.id, 'WRONG_PRICE'); }}
 className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${
 userVotes[s.id] === 'WRONG_PRICE'
 ? 'bg-primary/10 backdrop-blur-md text-primary border-primary/30 text-primary border border-amber-500/30 ' 
 : 'bg-slate-50/50 dark:bg-white/5 backdrop-blur-lg border border-slate-200/50 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-primary/10 backdrop-blur-md text-primary border-primary/30 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-500/30 '
 }`}
 title={userVotes[s.id] === 'WRONG_PRICE' ? "Cancelar reporte" : "El precio está mal"}
 >
 <i className="fa-solid fa-triangle-exclamation text-xs"></i>
 <span className="hidden sm:inline">Mal precio</span>
 </button>
 
 <button 
 onClick={(e) => { e.stopPropagation(); handleValidate(s.id, 'CLOSED'); }}
 className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all ${
 userVotes[s.id] === 'CLOSED'
 ? 'bg-rose-500/10 backdrop-blur-md text-rose-700 dark:text-rose-400 border border-rose-500/30 ' 
 : 'bg-slate-50/50 dark:bg-white/5 backdrop-blur-lg border border-slate-200/50 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-rose-500/10 backdrop-blur-md hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 '
 }`}
 title={userVotes[s.id] === 'CLOSED' ? "Cancelar reporte" : "La gasolinera está cerrada"}
 >
 <i className="fa-solid fa-ban text-xs"></i>
 <span className="hidden sm:inline">Cerrada</span>
 </button>
 </div>
 
 {(globalValidations[s.id]?.CLOSED > 0 || globalValidations[s.id]?.WRONG_PRICE > 0) && (
 <div className="mt-3 flex flex-col gap-1.5">
 {globalValidations[s.id]?.WRONG_PRICE > 0 && (
 <div className="text-[10px] sm:text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5 bg-amber-50 dark:bg-primary/10 backdrop-blur-md text-primary border-primary/30 px-2.5 py-1.5 rounded-lg border border-amber-100 dark:border-amber-500/20">
 <i className="fa-solid fa-triangle-exclamation text-xs shrink-0"></i>
 {globalValidations[s.id].WRONG_PRICE} usuario(s) indican que el precio no es correcto.
 </div>
 )}
 {globalValidations[s.id]?.CLOSED > 0 && (
 <div className="text-[10px] sm:text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5 bg-rose-50 dark:bg-rose-500/10 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-rose-100 dark:border-rose-500/20">
 <i className="fa-solid fa-ban text-xs shrink-0"></i>
 {globalValidations[s.id].CLOSED} usuario(s) indican que está cerrada.
 </div>
 )}
 </div>
 )}
 </div>
 
 </div>
 );
 })}
 
 {visibleCount < stations.length && (
 <button 
 onClick={(e) => { e.stopPropagation(); setVisibleCount(v => v + 10); }}
 className="w-full py-3 bg-slate-50/50 dark:bg-white/5 backdrop-blur-lg border border-slate-200/50 dark:border-white/10 text-slate-700 dark:text-slate-300 font-semibold rounded-lg mt-2 hover:bg-transparent dark:hover:bg-slate-700 transition-colors"
 >
 Mostrar más gasolineras
 </button>
 )}
 </div>
 );
}


