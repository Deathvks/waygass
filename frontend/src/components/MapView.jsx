import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, ZoomControl } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import L from 'leaflet';
import '@maplibre/maplibre-gl-leaflet';
import { Glass } from 'glisse';

function OpenFreeMapLayer({ styleUrl }) {
  const map = useMap();
  useEffect(() => {
    let glLayer = null;
    try {
      glLayer = L.maplibreGL({
        style: styleUrl,
        interactive: false,
        pane: 'tilePane',
        antialias: false,
        fadeDuration: 100
      }).addTo(map);
    } catch (_) {}
    return () => {
      if (!glLayer) return;
      try {
        map.removeLayer(glLayer);
      } catch (_) {}
    };
  }, [map, styleUrl]);
  return null;
}

function CustomMapEvents({ onMapMoveEnd, onMapClick, onBoundsChange }) {
 const map = useMap();
 useEffect(() => {
   if (onBoundsChange) onBoundsChange(map.getBounds());
 }, [map, onBoundsChange]);

 useMapEvents({
 moveend: () => {
   if (onBoundsChange) onBoundsChange(map.getBounds());
   onMapMoveEnd(true);
 },
 click: () => { if (onMapClick) onMapClick(); },
 });
 return null;
}


const getDesktopSidebarInset = () => {
  if (typeof window === 'undefined') return 0;
  if (window.innerWidth >= 1280) return 484; // left-3 (12) + xl:w-[460] + 12 gap
  if (window.innerWidth >= 1024) return 444; // left-3 (12) + lg:w-[420] + 12 gap
  return 0;
};

const isValidLatLng = (latlng) => {
  if (!latlng) return false;
  const lat = Array.isArray(latlng) ? latlng[0] : latlng.lat;
  const lng = Array.isArray(latlng) ? latlng[1] : latlng.lng;
  return Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
};

const getOffsetCenter = (map, latlng, zoom) => {
  if (!isValidLatLng(latlng)) return latlng;
  const inset = getDesktopSidebarInset();
  const size = map?.getSize?.();
  if (!inset || !size || size.x <= inset + 80 || size.y <= 0 || !Number.isFinite(zoom)) {
    return latlng;
  }
  try {
    const targetPoint = map.project(latlng, zoom);
    if (!Number.isFinite(targetPoint.x) || !Number.isFinite(targetPoint.y)) return latlng;
    const shifted = map.unproject(L.point(targetPoint.x - inset / 2, targetPoint.y), zoom);
    return isValidLatLng(shifted) ? shifted : latlng;
  } catch {
    return latlng;
  }
};

const getVisibleCenter = (map) => {
  const center = map.getCenter();
  const inset = getDesktopSidebarInset();
  const size = map?.getSize?.();
  if (!inset || !size || size.x <= inset + 80 || size.y <= 0) return center;
  try {
    const zoom = map.getZoom();
    const centerPoint = map.project(center, zoom);
    const shifted = map.unproject(L.point(centerPoint.x + inset / 2, centerPoint.y), zoom);
    return isValidLatLng(shifted) ? shifted : center;
  } catch {
    return center;
  }
};

const getFitBoundsOptions = (map) => {
  const inset = getDesktopSidebarInset();
  const size = map?.getSize?.();
  const canApplyInset = inset > 0 && size && size.x > inset + 120 && size.y > 120;
  return {
    paddingTopLeft: canApplyInset ? [inset + 24, 30] : [24, 24],
    paddingBottomRight: [30, 30],
    maxZoom: 14
  };
};

function FlyToUser({ center, trigger }) {
  const map = useMap();
  useEffect(() => {
    if (trigger > 0 && isValidLatLng(center)) {
      const size = map?.getSize?.();
      if (!size || size.x <= 0 || size.y <= 0) return;
      try {
        map.flyTo(getOffsetCenter(map, center, 15), 15, { animate: true, duration: 1 });
      } catch (_) {}
    }
  }, [trigger, map]); // Only run when trigger changes
  return null;
}

const USER_ICON = L.divIcon({ className: 'user-marker', iconSize: [16, 16], iconAnchor: [8, 8] });

function MapUpdater({ center, zoom, bounds, activeTab }) {
 const map = useMap();
 const boundsRef = useRef(bounds);
 const activeTabRef = useRef(activeTab);
 boundsRef.current = bounds;
 activeTabRef.current = activeTab;

 useEffect(() => {
 const container = map.getContainer();
 if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
 try {
   if (bounds && bounds.length > 0) {
     const validBounds = bounds.filter(isValidLatLng);
     if (validBounds.length > 0) {
       map.fitBounds(validBounds, getFitBoundsOptions(map));
     }
   } else if (isValidLatLng(center)) {
     map.setView(getOffsetCenter(map, center, zoom), zoom);
   }
 } catch (_) {}
 }, [center?.[0], center?.[1], zoom, bounds, map]);

 useEffect(() => {
 const container = map.getContainer();
 if (!container) return;
 
 const resizeObserver = new ResizeObserver(() => {
   if (container.clientWidth === 0 || container.clientHeight === 0) return;
   try {
     map.invalidateSize();
     if (boundsRef.current && boundsRef.current.length > 0 && activeTabRef.current === 'map') {
       const validBounds = boundsRef.current.filter(isValidLatLng);
       if (validBounds.length > 0) {
         map.fitBounds(validBounds, getFitBoundsOptions(map));
       }
     }
   } catch (_) {}
 });
 
 resizeObserver.observe(container);
 
 return () => resizeObserver.disconnect();
 }, [map]);

 return null;
}

// Componente que vuela al pin seleccionado desde la lista
function FlyToSelected({ selectedStation, activeTab }) {
 const map = useMap();
 useEffect(() => {
 if (!selectedStation) return;
 if (!selectedStation.lat || !selectedStation.lng) return;
 if (isNaN(selectedStation.lat) || isNaN(selectedStation.lng)) return;

 // Add a slight delay so the DOM has time to update if the tab was just switched
 const timer = setTimeout(() => {
   const target = getOffsetCenter(map, [selectedStation.lat, selectedStation.lng], 15);
   try {
     map.flyTo(target, 15, { duration: 0.6 });
   } catch (e) {
     try { map.setView(target, 15); } catch (_) {}
   }
 }, 150);
 
 return () => clearTimeout(timer);
 }, [selectedStation, map, activeTab]);
 return null;
}

const MemoizedStationMarker = React.memo(({ s, minPrice, isSelected, activeFuelLabel, onSelectStation }) => {
 const diff = s.price - minPrice;
 let colorClass = 'bg-avg';
 if (diff <= 0.03) colorClass = 'bg-cheap';
 else if (diff > 0.08) colorClass = 'bg-expensive';

 const customIcon = useMemo(() => L.divIcon({
 className: '',
 html: `<div class="custom-pin ${colorClass}" style="${isSelected ? 'transform: scale(1.3); box-shadow: 0 0 0 3px var(--app-primary, #ff3b30), 0 6px 16px rgba(0,0,0,0.35); z-index: 9999;' : ''}"><span>${s.price.toFixed(3)}€</span></div>`,
 iconSize: isSelected ? [58, 24] : [48, 20],
 iconAnchor: isSelected ? [29, 12] : [24, 10]
 }), [colorClass, isSelected, s.price]);

 return (
 <Marker 
 position={[s.lat, s.lng]} 
 icon={customIcon}
 zIndexOffset={isSelected ? 1000 : 0}
 eventHandlers={{
 click: () => {
 try { if ('vibrate' in navigator) navigator.vibrate(10); } catch (_) {}
 if (onSelectStation) onSelectStation(s.id);
 },
 popupclose: () => {
 if (onSelectStation) onSelectStation(null);
 }
 }}
 >
 <Popup maxWidth={260} className="custom-station-popup">
 <div className="p-1 max-w-[240px] break-words text-slate-900 dark:text-white">
 <strong className="text-[13px] font-bold block leading-tight">{s.brand}</strong>
 <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5 leading-snug">{s.address}</span>
 <div className="mt-2 font-black text-[15px] flex items-center gap-1.5 text-primary">
 {s.price.toFixed(3)} €/L
 <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">({activeFuelLabel})</span>
 </div>
 </div>
 </Popup>
 </Marker>
 );
}, (prevProps, nextProps) => {
 return prevProps.isSelected === nextProps.isSelected && 
 prevProps.minPrice === nextProps.minPrice && 
 prevProps.activeFuelLabel === nextProps.activeFuelLabel &&
 prevProps.s.id === nextProps.s.id;
});

export default React.memo(function MapView({
 mapStyle = 'light',
 userLocation, 
 stations, 
 minPrice, 
 activeFuelLabel,
  selectedStationId,
  recenterTrigger,
 onSelectStation,
 activeTab,
 onSearchArea 
}) {
 const [showSearchBtn, setShowSearchBtn] = useState(false);
 const mapRef = useRef(null);
 const [mapBounds, setMapBounds] = useState(null);

const handleMapMove = useCallback((isUserAction) => {
 if (isUserAction) setShowSearchBtn(true);
 }, []);

 const executeSearch = () => {
 setShowSearchBtn(false);
 if (mapRef.current) {
 const center = getVisibleCenter(mapRef.current);
 onSearchArea({ lat: center.lat, lng: center.lng });
 }
 };

 const visibleStations = useMemo(() => {
 if (!mapBounds || stations.length === 0) return stations.slice(0, 50); // Fallback inicial seguro
 
 const padLat = (mapBounds.getNorth() - mapBounds.getSouth()) * 0.2;
 const padLng = (mapBounds.getEast() - mapBounds.getWest()) * 0.2;
 
 const expandedBounds = {
   north: mapBounds.getNorth() + padLat,
   south: mapBounds.getSouth() - padLat,
   east: mapBounds.getEast() + padLng,
   west: mapBounds.getWest() - padLng,
 };

 let visible = stations.filter(s => 
   s.lat <= expandedBounds.north && 
   s.lat >= expandedBounds.south && 
   s.lng <= expandedBounds.east && 
   s.lng >= expandedBounds.west
 );

 if (visible.length > 80) {
   visible = visible.slice(0, 80);
 }
 
 if (selectedStationId && !visible.find(s => s.id === selectedStationId)) {
    const sel = stations.find(s => s.id === selectedStationId);
    if (sel) visible.push(sel);
 }
 
 return visible;
}, [stations, mapBounds, selectedStationId]);

 const bounds = useMemo(() => {
 if (stations.length > 0) {
 return [...stations.map(s => [s.lat, s.lng]), [userLocation.lat, userLocation.lng]];
 }
 return null;
 }, [stations, userLocation]);

 const selectedStation = useMemo(
   () => (selectedStationId ? stations.find(s => s.id === selectedStationId) : null),
   [stations, selectedStationId]
 );

 const handleMapClick = useCallback(() => {
   if (onSelectStation) onSelectStation(null);
 }, [onSelectStation]);

 const mapTilerKey = import.meta.env.VITE_MAPTILER_KEY;
 const isSatellite = mapStyle === 'satellite';
 const useVectorOpenFreeMap = !mapTilerKey && !isSatellite;
 const tileConfig = mapTilerKey
   ? (isSatellite
       ? {
           key: 'maptiler-satellite',
           url: `https://api.maptiler.com/maps/hybrid/{z}/{x}/{y}.jpg?key=${mapTilerKey}`,
           subdomains: undefined,
           maxNativeZoom: 20,
           maxZoom: 20,
           className: 'satellite-tiles',
           attribution: '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener noreferrer">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
         }
       : {
           key: 'maptiler-roadmap',
           url: `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${mapTilerKey}`,
           subdomains: undefined,
           maxNativeZoom: 20,
           maxZoom: 20,
           className: 'roadmap-tiles',
           attribution: '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener noreferrer">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
         })
   : {
       key: 'esri-satellite',
       url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
       subdomains: undefined,
       maxNativeZoom: 18,
       maxZoom: 20,
       className: 'satellite-tiles',
       attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>'
     };

 return (
 <div className="relative w-full h-full overflow-hidden z-0">
 <MapContainer 
 center={[userLocation.lat, userLocation.lng]} 
 zoom={13} 
 maxZoom={20}
 minZoom={3}
 style={{ height: '100%', width: '100%', zIndex: 1 }}
 ref={mapRef}
 zoomControl={false}
 >
 <ZoomControl position="bottomright" />
 {useVectorOpenFreeMap ? (
   <OpenFreeMapLayer styleUrl="https://tiles.openfreemap.org/styles/liberty" />
 ) : (
   <TileLayer 
     key={tileConfig.key}
     url={tileConfig.url}
     {...(tileConfig.subdomains ? { subdomains: tileConfig.subdomains } : {})}
     {...(tileConfig.maxNativeZoom ? { maxNativeZoom: tileConfig.maxNativeZoom } : {})}
     maxZoom={tileConfig.maxZoom}
     className={tileConfig.className}
     attribution={tileConfig.attribution}
   />
 )}
 <CustomMapEvents onMapMoveEnd={handleMapMove} onMapClick={handleMapClick} onBoundsChange={setMapBounds} />
 <FlyToUser center={[userLocation.lat, userLocation.lng]} trigger={recenterTrigger} />
        <MapUpdater center={[userLocation.lat, userLocation.lng]} zoom={13} bounds={bounds} activeTab={activeTab} />
 <FlyToSelected selectedStation={selectedStation} activeTab={activeTab} />
 
 <Marker position={[userLocation.lat, userLocation.lng]} icon={USER_ICON} />

 <MarkerClusterGroup chunkedLoading maxClusterRadius={40}>
 {visibleStations.map(s => (
 <MemoizedStationMarker 
 key={s.id}
 s={s}
 minPrice={minPrice}
 isSelected={s.id === selectedStationId}
 activeFuelLabel={activeFuelLabel}
 onSelectStation={onSelectStation}
 />
 ))}
 </MarkerClusterGroup>
 </MapContainer>

 {showSearchBtn && (
 <Glass
   variant="regular"
   interactive
   className="map-search-btn absolute top-24 lg:top-6 left-1/2 lg:left-[calc(50%+222px)] xl:left-[calc(50%+242px)] -translate-x-1/2 z-[500] rounded-full"
 >
 <button 
 onClick={executeSearch}
 className="text-slate-900 dark:text-white text-[13px] font-medium px-5 py-2.5 rounded-full whitespace-nowrap cursor-pointer bg-transparent border-none"
 >
 Buscar en esta zona
 </button>
 </Glass>
 )}
 </div>
 );
});



