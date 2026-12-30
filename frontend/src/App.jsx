import React, { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue, lazy, Suspense } from 'react';
import axios from 'axios';
import Header from './components/Header';

import SummaryCards from './components/SummaryCards';
import SearchBar from './components/SearchBar';
import Filters, { FUELS } from './components/Filters';
import StationList from './components/StationList';
import NavigationDock from './components/NavigationDock';
import { Button, Glass, SegmentedControl } from 'glisse';
import { toast } from 'sonner';
import TopLayerToaster from './components/TopLayerToaster';

const MapView = lazy(() => import('./components/MapView'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
const GarageView = lazy(() => import('./components/GarageView'));
const FleetView = lazy(() => import('./components/FleetView'));
const AlertsModal = lazy(() => import('./components/AlertsModal'));
const SecurityPanel = lazy(() => import('./components/SecurityPanel'));
const SubscriptionModal = lazy(() => import('./components/SubscriptionModal'));
const SavingsProModal = lazy(() => import('./components/SavingsProModal'));
const LandingPage = lazy(() => import('./components/LandingPage'));
const AuthScreen = lazy(() => import('./components/AuthScreen'));
const LogoutModal = lazy(() => import('./components/LogoutModal'));
const ProfileModal = lazy(() => import('./components/ProfileModal'));
const LegalModal = lazy(() => import('./components/LegalModal'));
const VerifyEmail = lazy(() => import('./components/VerifyEmail'));

const PanelLoader = () => (
  <div className="w-full h-full flex items-center justify-center bg-[#f5f5f7] dark:bg-black">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
  </div>
);

const API_BASE = '/api/gas';
const SETTINGS_API = '/api/settings';

// Coordenadas aproximadas del centro de cada provincia para usar como fallback
const PROVINCE_CENTERS = {
 '01': {lat: 42.85, lng: -2.68}, '02': {lat: 38.99, lng: -1.85}, '03': {lat: 38.34, lng: -0.49},
 '04': {lat: 36.83, lng: -2.40}, '05': {lat: 40.65, lng: -4.69}, '06': {lat: 38.87, lng: -6.97},
 '07': {lat: 39.56, lng: 2.65}, '08': {lat: 41.38, lng: 2.17}, '09': {lat: 42.34, lng: -3.70},
 '10': {lat: 39.47, lng: -6.37}, '11': {lat: 36.52, lng: -6.29}, '12': {lat: 39.98, lng: -0.04},
 '13': {lat: 38.98, lng: -3.92}, '14': {lat: 37.88, lng: -4.77}, '15': {lat: 43.36, lng: -8.41},
 '16': {lat: 40.07, lng: -2.13}, '17': {lat: 41.98, lng: 2.82}, '18': {lat: 37.17, lng: -3.59},
 '19': {lat: 40.63, lng: -3.16}, '20': {lat: 43.31, lng: -1.98}, '21': {lat: 37.26, lng: -6.95},
 '22': {lat: 42.14, lng: -0.40}, '23': {lat: 37.77, lng: -3.78}, '24': {lat: 42.59, lng: -5.56},
 '25': {lat: 41.61, lng: 0.62}, '26': {lat: 42.46, lng: -2.44}, '27': {lat: 43.01, lng: -7.55},
 '28': {lat: 40.41, lng: -3.70}, '29': {lat: 36.72, lng: -4.42}, '30': {lat: 37.99, lng: -1.13},
 '31': {lat: 42.81, lng: -1.64}, '32': {lat: 42.33, lng: -7.86}, '33': {lat: 43.36, lng: -5.84},
 '34': {lat: 42.01, lng: -4.53}, '35': {lat: 28.12, lng: -15.43}, '36': {lat: 42.43, lng: -8.64},
 '37': {lat: 40.97, lng: -5.66}, '38': {lat: 28.46, lng: -16.25}, '39': {lat: 43.46, lng: -3.80},
 '40': {lat: 40.94, lng: -4.11}, '41': {lat: 37.38, lng: -5.98}, '42': {lat: 41.76, lng: -2.46},
 '43': {lat: 41.11, lng: 1.25}, '44': {lat: 40.34, lng: -1.10}, '45': {lat: 39.86, lng: -4.02},
 '46': {lat: 39.46, lng: -0.37}, '47': {lat: 41.65, lng: -4.72}, '48': {lat: 43.26, lng: -2.93},
 '49': {lat: 41.50, lng: -5.74}, '50': {lat: 41.64, lng: -0.88}, '51': {lat: 35.88, lng: -5.32},
 '52': {lat: 35.29, lng: -2.93}
};

const PROVINCE_MAP = {
 // Andalucía
 'almería': '04', 'almeria': '04',
 'cádiz': '11', 'cadiz': '11', 'jerez': '11',
 'córdoba': '14', 'cordoba': '14',
 'granada': '18',
 'huelva': '21',
 'jaén': '23', 'jaen': '23',
 'málaga': '29', 'malaga': '29', 'marbella': '29',
 'sevilla': '41',
 // Aragón
 'huesca': '22',
 'teruel': '44',
 'zaragoza': '50',
 // Asturias
 'asturias': '33', 'oviedo': '33', 'gijón': '33', 'gijon': '33',
 // Baleares
 'baleares': '07', 'balears': '07', 'mallorca': '07', 'menorca': '07', 'ibiza': '07', 'palma': '07',
 // Canarias
 'las palmas': '35', 'gran canaria': '35', 'lanzarote': '35', 'fuerteventura': '35',
 'santa cruz de tenerife': '38', 'tenerife': '38', 'la palma': '38', 'la gomera': '38', 'el hierro': '38',
 // Cantabria
 'cantabria': '39', 'santander': '39',
 // Castilla-La Mancha
 'albacete': '02',
 'ciudad real': '13',
 'cuenca': '16',
 'guadalajara': '19',
 'toledo': '45',
 // Castilla y León
 'ávila': '05', 'avila': '05',
 'burgos': '09',
 'león': '24', 'leon': '24',
 'palencia': '34',
 'salamanca': '37',
 'segovia': '40',
 'soria': '42',
 'valladolid': '47',
 'zamora': '49',
 // Cataluña
 'barcelona': '08',
 'girona': '17', 'gerona': '17',
 'lleida': '25', 'lérida': '25', 'lerida': '25',
 'tarragona': '43',
 // Comunidad Valenciana
 'alicante': '03', 'alacant': '03',
 'castellón': '12', 'castellon': '12',
 'valencia': '46', 'valència': '46',
 // Extremadura
 'badajoz': '06',
 'cáceres': '10', 'caceres': '10',
 // Galicia
 'a coruña': '15', 'la coruña': '15', 'coruña': '15',
 'lugo': '27',
 'ourense': '32', 'orense': '32',
 'pontevedra': '36', 'vigo': '36',
 // La Rioja
 'la rioja': '26', 'rioja': '26', 'logroño': '26', 'logrono': '26',
 // Madrid
 'madrid': '28',
 // Murcia
 'murcia': '30', 'cartagena': '30',
 // Navarra
 'navarra': '31', 'pamplona': '31', 'iruña': '31',
 // País Vasco
 'álava': '01', 'alava': '01', 'vitoria': '01', 'gasteiz': '01',
 'guipúzcoa': '20', 'gipuzkoa': '20', 'san sebastián': '20', 'donostia': '20',
 'vizcaya': '48', 'bizkaia': '48', 'bilbao': '48',
 // Ceuta y Melilla
 'ceuta': '51',
 'melilla': '52'
};

function App({ initialAuth = false }) {

 const [cookieConsent, setCookieConsent] = useState(() => localStorage.getItem('waygass_cookie_consent_v2'));
 const [showCookiesBanner, setShowCookiesBanner] = useState(!localStorage.getItem('waygass_cookie_consent_v2'));
 const [legalType, setLegalType] = useState(null);

  useEffect(() => {
    const updateConsent = () => setCookieConsent(localStorage.getItem('waygass_cookie_consent_v2'));
    const handleClear = () => {
      setSettings({ tankSize: 50, refuelAmount: 20, gpsApp: 'gmaps', isPro: false, cardWaylet: false, cardCepsa: false, theme: 'light', appColor: 'red' });
    };
    window.addEventListener('cookieConsentUpdated', updateConsent);
    window.addEventListener('preferencesCleared', handleClear);
    return () => {
      window.removeEventListener('cookieConsentUpdated', updateConsent);
      window.removeEventListener('preferencesCleared', handleClear);
    };
  }, []);


 const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (_) {}
};

 const handleRejectCookies = () => {
 setCookieConsent('rejected');
 setShowCookiesBanner(false);
 };

 const handleAcceptCookies = () => {
 setCookieConsent('accepted');
 setShowCookiesBanner(false);
 };

 const [authToken, setAuthToken] = useState(localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token'));
  const [showAuth, setShowAuth] = useState(initialAuth);
 const [authUser, setAuthUser] = useState(() => {
 try {
 const stored = localStorage.getItem('waygas_user') || sessionStorage.getItem('waygas_user');
 if (!stored || stored === 'undefined') return null;
 return JSON.parse(stored);
 } catch (e) {
 localStorage.removeItem('waygas_user');
 sessionStorage.removeItem('waygas_user');
 return null;
 }
 });
 
 const [settings, setSettings] = useState(() => {
    const base = { tankSize: 50, refuelAmount: 20, gpsApp: 'gmaps', isPro: false, cardWaylet: false, cardCepsa: false, theme: 'light', appColor: 'mono' };
    const saved = localStorage.getItem('waygas_settings');
    if (!saved) return base;
    try {
      const parsed = JSON.parse(saved);
      return {
        ...base,
        ...parsed,
        theme: ['light', 'dark', 'system'].includes(parsed.theme) ? parsed.theme : 'light',
        appColor: !parsed.appColor || parsed.appColor === 'red' ? 'mono' : parsed.appColor
      };
    } catch {
      return base;
    }
  });

 useEffect(() => {
    const theme = settings.theme || 'light';
    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const apply = () => {
      const shouldBeDark = theme === 'dark' || (theme === 'system' && Boolean(media?.matches));
      document.documentElement.classList.toggle('dark', shouldBeDark);
      document.documentElement.dataset.theme = shouldBeDark ? 'dark' : 'light';
      let schemeMeta = document.querySelector('meta[name="color-scheme"]');
      if (!schemeMeta) {
        schemeMeta = document.createElement('meta');
        schemeMeta.setAttribute('name', 'color-scheme');
        document.head.appendChild(schemeMeta);
      }
      schemeMeta.setAttribute('content', theme === 'dark' || theme === 'light' ? theme : 'light dark');
    };
    apply();
    if (theme === 'system' && media?.addEventListener) {
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }
  }, [settings.theme]);
    useEffect(() => {
    const isApple = typeof navigator !== 'undefined' && (
      /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
    if (isApple) {
      document.documentElement.classList.add('is-apple');
    }
  }, []);

  useEffect(() => {
    const shouldBeDark = document.documentElement.classList.contains('dark');
    const colorKey = !settings.appColor || settings.appColor === 'red' ? 'mono' : settings.appColor;
    document.documentElement.classList.toggle('theme-mono', colorKey === 'mono');
    const colors = {
      mono: shouldBeDark
        ? { primary: '#ffffff', dark: '#ededed', container: '#d4d4d4', secondary: '#c2c2c2' }
        : { primary: '#161616', dark: '#0a0a0a', container: '#404040', secondary: '#6b62f2' },
      red: { primary: '#ff3b30', dark: '#c71a10', container: '#ff6961', secondary: '#ff2d55' },
      blue: { primary: '#007aff', dark: '#0056b3', container: '#4aa0ff', secondary: '#5856d6' },
      green: { primary: '#34c759', dark: '#248a3d', container: '#65d581', secondary: '#32ade6' },
      purple: { primary: '#6b62f2', dark: '#544cd6', container: '#8e87f7', secondary: '#6b62f2' },
      orange: { primary: '#ff9500', dark: '#cc7700', container: '#ffad33', secondary: '#ffcc00' }
    };
    const c = colors[colorKey] || colors.mono;
    document.documentElement.style.setProperty('--app-primary', c.primary);
    document.documentElement.style.setProperty('--app-primary-dark', c.dark);
    document.documentElement.style.setProperty('--app-primary-container', c.container);
    document.documentElement.style.setProperty('--app-secondary', c.secondary);
  }, [settings.appColor, settings.theme]);

  const profileLoadedRef = useRef(false);
  const skipNextSyncRef = useRef(false);

  // Persistir ajustes localmente y en la cuenta del usuario si ha iniciado sesión
 useEffect(() => {
    safeSetItem('waygas_settings', JSON.stringify(settings));
    if (authToken && profileLoadedRef.current) {
      if (skipNextSyncRef.current) {
        skipNextSyncRef.current = false;
        return;
      }
      const parsedRefuel = Number(settings.refuelAmount);
      const payload = {
        ...settings,
        refuelAmount: Number.isFinite(parsedRefuel) && parsedRefuel >= 1 ? Math.min(500, Math.round(parsedRefuel)) : undefined
      };
      const timeout = setTimeout(() => {
        axios.put(SETTINGS_API, payload, { headers: { Authorization: `Bearer ${authToken}` } }).catch(e => console.error("Sync error", e));
      }, 1000);
      return () => clearTimeout(timeout);
    }
  }, [settings, cookieConsent, authToken]);

 const queryParamProvince = typeof window !== 'undefined'
   ? (new URLSearchParams(window.location.search).get('provincia') || new URLSearchParams(window.location.search).get('province'))
   : null;

 const defaultFilters = {
   fuelType: 'g95', 
   province: queryParamProvince || 'auto', 
   radius: queryParamProvince ? 0 : 10, 
   sortBy: 'price',
   priceCategory: 'all',
   openNow: false,
   brand: 'all',
   brands: []
 };

 const [filters, setFilters] = useState(() => {
   if (queryParamProvince) {
     return defaultFilters;
   }
   try {
     const saved = localStorage.getItem('waygas_filters');
     if (saved) {
       const parsed = JSON.parse(saved);
       const savedBrands = Array.isArray(parsed.brands) ? parsed.brands : [];
       return { 
         ...defaultFilters, 
         fuelType: parsed.fuelType || defaultFilters.fuelType,
         radius: parsed.radius !== undefined ? parsed.radius : defaultFilters.radius,
         openNow: Boolean(parsed.openNow),
         brands: savedBrands,
         brand: savedBrands.length === 1 ? savedBrands[0] : (savedBrands.length === 0 ? 'all' : 'multi')
       };
     }
     return defaultFilters;
   } catch { return defaultFilters; }
 });

 const [currentProvince, setCurrentProvince] = useState(() => {
   if (queryParamProvince && PROVINCE_CENTERS[queryParamProvince]) return queryParamProvince;
   return localStorage.getItem('waygas_province') || '28';
 });

 const [userLocation, setUserLocation] = useState(() => {
   if (queryParamProvince && PROVINCE_CENTERS[queryParamProvince]) {
     return PROVINCE_CENTERS[queryParamProvince];
   }
   try {
     const saved = localStorage.getItem('waygas_location');
     return saved ? JSON.parse(saved) : { lat: 40.4168, lng: -3.7038 }; // Default Madrid
   } catch { return { lat: 40.4168, lng: -3.7038 }; }
 });

  const [isUsingGps, setIsUsingGps] = useState(!queryParamProvince);
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const prevProvinceRef = useRef(filters.province);
  const [gpsModal, setGpsModal] = useState(null);
 
 const [stationsData, setStationsData] = useState([]);
 const [loading, setLoading] = useState(false);
 const [lastUpdate, setLastUpdate] = useState(null);
 const [dataSource, setDataSource] = useState(null);
 
 const [isSettingsOpen, setSettingsOpen] = useState(false);
 const [isSubOpen, setSubOpen] = useState(false);
 const [subInitialPlan, setSubInitialPlan] = useState('pro');
 const [fleetPrefill, setFleetPrefill] = useState(null);
 const [isAlertsOpen, setAlertsOpen] = useState(false);
 const [alertPrefill, setAlertPrefill] = useState(null);
 const [priceAlerts, setPriceAlerts] = useState([]);
 const [dismissedAlertBanner, setDismissedAlertBanner] = useState(false);
 const [servicesMap, setServicesMap] = useState({});
 const [servicesStatus, setServicesStatus] = useState({ total: 0, cached: 0, warming: false, unavailable: false, province: null });
 const [isSavingsProOpen, setSavingsProOpen] = useState(false);
 const [isLogoutOpen, setLogoutOpen] = useState(false);
 const [isProfileOpen, setProfileOpen] = useState(false);

 const planTier = authUser?.subscription === 'fleet'
   ? 'fleet'
   : (authUser?.subscription === 'pro' || authUser?.subscription === 'premium' || authUser?.isPro === true)
     ? 'pro'
     : 'free';
 const isProUser = planTier === 'pro' || planTier === 'fleet';
 
 const [activeTab, setActiveTab] = useState(() => localStorage.getItem('waygas_activeTab') || 'list');
 const [previewDismissed, setPreviewDismissed] = useState(false);
  
  useEffect(() => {
    localStorage.setItem('waygas_activeTab', activeTab);
  }, [activeTab]);
 const [viewMode, setViewMode] = useState(() => localStorage.getItem('waygas_viewMode') || 'explore');
 const [favoriteIds, setFavoriteIds] = useState([]);
 const [favoriteStations, setFavoriteStations] = useState([]);
 const [selectedStationId, setSelectedStationId] = useState(null);
 const skipNextFilterSyncRef = useRef(false);

 // Persistir estado (siempre en almacenamiento funcional local)
 useEffect(() => { 
 safeSetItem('waygas_filters', JSON.stringify({
 fuelType: filters.fuelType,
 radius: filters.radius,
 openNow: Boolean(filters.openNow),
 brands: Array.isArray(filters.brands) ? filters.brands : []
 })); 
 }, [filters.fuelType, filters.radius, filters.openNow, filters.brands]);

 // Sincronizar combustible y radio con la cuenta en backend
 useEffect(() => {
   if (!authToken || !profileLoadedRef.current) return;
   if (skipNextFilterSyncRef.current) {
     skipNextFilterSyncRef.current = false;
     return;
   }
   const timer = setTimeout(() => {
     const payload = { fuelType: filters.fuelType };
     if (filters.province === 'auto' && !queryParamProvince) {
       payload.radius = filters.radius;
     }
     axios.put(SETTINGS_API, payload, {
       headers: { Authorization: `Bearer ${authToken}` }
     }).catch(() => {});
   }, 400);
   return () => clearTimeout(timer);
 }, [filters.fuelType, filters.radius, filters.province, authToken]);

 useEffect(() => { safeSetItem('waygas_viewMode', viewMode); }, [viewMode]);
 useEffect(() => { safeSetItem('waygas_province', currentProvince); }, [currentProvince]);
 useEffect(() => { safeSetItem('waygas_location', JSON.stringify(userLocation)); }, [userLocation]);

 // Fetch Favoritos (IDs + estaciones completas de cualquier provincia)
 const fetchFavorites = async () => {
 if (!authToken) return;
 try {
   const [idsRes, stRes] = await Promise.all([
     axios.get('/api/favorites', { headers: { Authorization: `Bearer ${authToken}` } }),
     axios.get('/api/favorites/stations', { headers: { Authorization: `Bearer ${authToken}` } }).catch(() => ({ data: [] }))
   ]);
   setFavoriteIds(Array.isArray(idsRes.data) ? idsRes.data.map(String) : []);
   if (Array.isArray(stRes.data)) setFavoriteStations(stRes.data);
 } catch (e) {
   console.error(e);
 }
 };

  const openSub = useCallback((plan = 'pro') => {
    setSubInitialPlan(typeof plan === 'string' ? plan : 'pro');
    setSubOpen(true);
  }, []);

  const toggleFavorite = useCallback(async (stationId) => {
    if (!authToken) {
      toast.error("Inicia sesión desde tu perfil para guardar favoritos.");
      return;
    }
    const sid = stationId.toString();
    const alreadyFav = favoriteIds.includes(sid);
    if (!alreadyFav && !isProUser && favoriteIds.length >= 3) {
      toast.info("Con el plan Gratis puedes guardar hasta 3 favoritas. Pásate a Pro para favoritas ilimitadas.");
      openSub('pro');
      return;
    }
    try {
      const res = await axios.post('/api/favorites/toggle', { stationId }, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.data.action === 'added') {
        setFavoriteIds(prev => (prev.includes(sid) ? prev : [...prev, sid]));
        const addedRaw = stationsData.find(s => String(s['IDEESS']) === sid);
        if (addedRaw) {
          setFavoriteStations(prev => (prev.some(s => String(s['IDEESS']) === sid) ? prev : [...prev, addedRaw]));
        } else {
          axios.get('/api/favorites/stations', { headers: { Authorization: `Bearer ${authToken}` } })
            .then(r => { if (Array.isArray(r.data)) setFavoriteStations(r.data); })
            .catch(() => {});
        }
        toast.success("Gasolinera añadida a favoritos");
      } else {
        setFavoriteIds(prev => prev.filter(id => id !== sid));
        setFavoriteStations(prev => prev.filter(s => String(s['IDEESS']) !== sid));
        toast.success("Gasolinera eliminada de favoritos");
      }
    } catch (e) {
      console.error(e);
      if (e.response?.status === 403 && e.response?.data?.code === 'PRO_REQUIRED') {
        toast.info(e.response.data.error || "Función disponible con WayGass Pro.");
        openSub('pro');
        return;
      }
      const errorMsg = e.response?.data?.error || e.message || "Error de red al guardar.";
      toast.error(e.response?.status === 401 ? "Sesión expirada. Vuelve a iniciar sesión." : errorMsg);
    }
  }, [authToken, favoriteIds, isProUser, openSub]);

 // Cargar Perfil (antes fetchSettings)
 const fetchProfile = async () => {
 if (!authToken) return;
 try {
 const res = await axios.get(SETTINGS_API, {
 headers: { Authorization: `Bearer ${authToken}` }
 });
 if (res.data) {
      setAuthUser(res.data);
      localStorage.setItem('waygas_user', JSON.stringify(res.data));

      let parsedGarage;
      if (Array.isArray(res.data.garage)) {
        parsedGarage = res.data.garage;
      } else if (typeof res.data.garage === 'string' && res.data.garage.trim()) {
        try {
          const tmp = JSON.parse(res.data.garage);
          if (Array.isArray(tmp)) parsedGarage = tmp;
        } catch (_) {}
      }

      skipNextSyncRef.current = true;
      profileLoadedRef.current = true;
      setSettings(prev => ({
        ...prev,
        tankSize: res.data.tankSize || prev.tankSize,
        refuelAmount: res.data.refuelAmount || prev.refuelAmount,
        gpsApp: res.data.gpsApp || prev.gpsApp,
        theme: res.data.theme || prev.theme,
        appColor: res.data.appColor || prev.appColor,
        garage: parsedGarage !== undefined ? parsedGarage : prev.garage,
        activeGarageId: res.data.activeGarageId !== undefined && res.data.activeGarageId !== null
          ? res.data.activeGarageId
          : (parsedGarage !== undefined ? (parsedGarage[0]?.id ?? null) : prev.activeGarageId),
        vehicleName: res.data.vehicleName !== undefined && res.data.vehicleName !== null
          ? res.data.vehicleName
          : prev.vehicleName,
        cardWaylet: typeof res.data.cardWaylet === 'boolean' ? res.data.cardWaylet : prev.cardWaylet,
        cardCepsa: typeof res.data.cardCepsa === 'boolean' ? res.data.cardCepsa : prev.cardCepsa
      }));

      if (res.data.fuelType || (typeof res.data.radius === 'number' && !queryParamProvince)) {
        skipNextFilterSyncRef.current = true;
        setFilters(prev => ({
          ...prev,
          fuelType: res.data.fuelType || prev.fuelType,
          radius: !queryParamProvince && typeof res.data.radius === 'number' && res.data.radius >= 0
            ? res.data.radius
            : prev.radius
        }));
      }
    }
 } catch (e) {
 console.error("Error cargando perfil", e);
 if (e.response && (e.response.status === 401 || e.response.status === 404)) {
 handleLogout();
 }
 }
 };

 const saveSettings = async (newSettings) => {
    try {
      const parsedRefuel = Number(newSettings.refuelAmount);
      const cleanSettings = {
        ...newSettings,
        refuelAmount: Number.isFinite(parsedRefuel) && parsedRefuel >= 1 ? Math.min(500, Math.round(parsedRefuel)) : 20
      };
      if (authToken) {
        await axios.put(SETTINGS_API, cleanSettings, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
      }
      setSettings(cleanSettings);
    } catch (e) {
      console.error(e);
    }
 };

 // Geolocalización
 const detectProvince = async (lat, lng) => {
 let detectedCode = null;
 try {
 // Usar email para cumplir con la política de Nominatim y evitar bloqueos (rate limit)
 const res = { data: await (await fetch(`https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`)).json() };
 const text = JSON.stringify(res.data).toLowerCase();
 
 // Ordenar las claves por longitud (de mayor a menor) para evitar que "palma" (Baleares) pise a "las palmas" (Canarias)
 const sortedKeys = Object.keys(PROVINCE_MAP).sort((a, b) => b.length - a.length);
 
 for (const key of sortedKeys) {
 if (text.includes(key)) {
 detectedCode = PROVINCE_MAP[key];
 break;
 }
 }
 } catch (e) {
 console.warn("Nominatim fallback activado por error/rate limit:", e.message);
 }

 // Fallback matemático si Nominatim falla, da error o es océano
 if (!detectedCode) {
 let minD = Infinity;
 for (const [code, center] of Object.entries(PROVINCE_CENTERS)) {
 const d = Math.pow(lat - center.lat, 2) + Math.pow(lng - center.lng, 2);
 if (d < minD) {
 minD = d;
 detectedCode = code;
 }
 }
 }

 if (detectedCode) {
 setCurrentProvince(detectedCode);
 return detectedCode;
 }
 return currentProvince;
 };

  const getClosestProvince = (lat, lng) => {
    let minD = Infinity;
    let closest = '28';
    for (const [code, center] of Object.entries(PROVINCE_CENTERS)) {
      const d = Math.pow(lat - center.lat, 2) + Math.pow(lng - center.lng, 2);
      if (d < minD) {
        minD = d;
        closest = code;
      }
    }
    return closest;
  };

  const getUserGPS = (isManual = false) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          setIsUsingGps(true);
          setRecenterTrigger(prev => prev + 1);

          // Asignar provincia inmediatamente por cercanía matemática (0ms de latencia)
          const quickCode = getClosestProvince(loc.lat, loc.lng);
          setCurrentProvince(quickCode);
          prevProvinceRef.current = 'auto';

          // Resetear filtro de provincia a 'auto' y restaurar radio si estaba a 0
          setFilters(prev => ({
            ...prev,
            province: 'auto',
            radius: prev.radius === 0 ? 10 : prev.radius
          }));

          // Limpiar parámetros de consulta de la URL si venía de ?provincia=XX
          if (typeof window !== 'undefined' && window.location.search) {
            const url = new URL(window.location.href);
            if (url.searchParams.has('provincia') || url.searchParams.has('province')) {
              url.searchParams.delete('provincia');
              url.searchParams.delete('province');
              window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
            }
          }

          // Disparar recarga de gasolineras para la ubicación real del usuario
          setRefreshTrigger(prev => prev + 1);

          if (isManual) {
            toast.success("Ubicación GPS actualizada");
          }

          await detectProvince(loc.lat, loc.lng);
        },
        (err) => {
          if (isManual && err.code === 1) {
            setGpsModal({ title: "Permiso bloqueado", message: "Para usar tu GPS, debes tocar el icono del candado en la barra de direcciones de tu navegador y permitir el acceso a la ubicación." });
          } else if (isManual && err.code === 2) {
            setGpsModal({ title: "Sin señal GPS", message: "No se ha podido determinar tu ubicación. Verifica que tienes activado el GPS en tu dispositivo." });
          } else if (isManual && err.code === 3) {
            setGpsModal({ title: "Tiempo agotado", message: "Tiempo de espera agotado al intentar buscar tu ubicación." });
          }
          detectProvince(userLocation.lat, userLocation.lng);
        },
        { timeout: 8000 }
      );
    }
  };

  // Sincronizar selección manual de provincia con el centro del mapa y radio
  useEffect(() => {
    if (prevProvinceRef.current === filters.province) return;
    prevProvinceRef.current = filters.province;

    if (filters.province === 'auto') {
      getUserGPS(true);
    } else if (filters.province === 'all') {
      setUserLocation({ lat: 40.4168, lng: -3.7038 });
      setIsUsingGps(false);
      setRecenterTrigger(prev => prev + 1);
      setFilters(f => ({ ...f, radius: 0 }));
    } else if (PROVINCE_CENTERS[filters.province]) {
      const center = PROVINCE_CENTERS[filters.province];
      setUserLocation(center);
      setIsUsingGps(false);
      setCurrentProvince(filters.province);
      setRecenterTrigger(prev => prev + 1);
      setFilters(f => ({ ...f, radius: 0 }));
    }
  }, [filters.province]);

 useEffect(() => {
 if (!queryParamProvince) {
   getUserGPS();
 }
 profileLoadedRef.current = false;
 skipNextSyncRef.current = false;
 if (authToken) {
 fetchProfile();
 fetchFavorites();
 }
 }, [authToken]);

 // Cargar alertas de precio (Pro / Flota)
 useEffect(() => {
   if (!authToken || !isProUser) {
     setPriceAlerts([]);
     return;
   }
   let cancelled = false;
   axios.get('/api/alerts', { headers: { Authorization: `Bearer ${authToken}` } })
     .then((res) => {
       if (!cancelled) setPriceAlerts(Array.isArray(res.data) ? res.data : []);
     })
     .catch(() => {
       if (!cancelled) setPriceAlerts([]);
     });
   return () => { cancelled = true; };
 }, [authToken, isProUser]);

 // Cachear y consultar servicios de toda la provincia (solo Pro cuando hay filtro de servicios activo)
 const activeServicesFilterKey = Array.isArray(filters.services) ? filters.services.toSorted().join(',') : '';
 const serviceProvCode = (filters.province !== 'auto' && filters.province !== 'all') ? filters.province : currentProvince;
 useEffect(() => {
   if (!authToken || !isProUser || !activeServicesFilterKey || !serviceProvCode) {
     setServicesStatus(prev => (prev.warming ? { ...prev, warming: false } : prev));
     return;
   }
   let cancelled = false;
   let pollTimer = null;

   const fetchSnapshot = async () => {
     try {
       const res = await axios.get(`/api/services/province/${serviceProvCode}`, {
         headers: { Authorization: `Bearer ${authToken}` }
       });
       if (cancelled || !res.data) return;
       setServicesMap(res.data.servicesById || {});
       setServicesStatus({
         province: res.data.province || serviceProvCode,
         total: Number(res.data.total) || 0,
         cached: Number(res.data.cached) || 0,
         warming: Boolean(res.data.warming),
         unavailable: Boolean(res.data.unavailable)
       });
       if (res.data.warming) {
         pollTimer = setTimeout(fetchSnapshot, 2500);
       }
     } catch (_) {
       if (cancelled) return;
       setServicesStatus({
         province: serviceProvCode,
         total: 0,
         cached: 0,
         warming: false,
         unavailable: true
       });
     }
   };

   fetchSnapshot();
   return () => {
     cancelled = true;
     if (pollTimer) clearTimeout(pollTimer);
   };
 }, [authToken, isProUser, activeServicesFilterKey, serviceProvCode]);

  const handleSearch = async (query) => {
  setLoading(true);
  try {
  // Si el usuario busca manualmente, asegurarnos de que el radio sea amplio para que vea resultados (ej: islas enteras)
  prevProvinceRef.current = 'auto';
  setFilters(prev => ({ ...prev, radius: 10, province: 'auto' }));
 
 const res = { data: await (await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&bbox=-18.16,27.63,4.32,43.79&limit=5`)).json() };
      if (res.data && res.data.features && res.data.features.length > 0) {
        const esFeatures = res.data.features.filter(f => f.properties.countrycode === 'ES');
        if(esFeatures.length > 0) {
          const first = esFeatures[0];
          const loc = { lat: parseFloat(first.geometry.coordinates[1]), lng: parseFloat(first.geometry.coordinates[0]) };
        setUserLocation(loc);
        setIsUsingGps(false);
        await detectProvince(loc.lat, loc.lng);
        }
      }
 } catch (e) { console.error(e); }
 setLoading(false);
 };

 useEffect(() => {
 const controller = new AbortController();
 const fetchGasStations = async () => {
 const code = (filters.province !== 'auto' && filters.province !== 'all') ? filters.province : currentProvince;
 const endpoint = filters.province === 'all' ? '' : `FiltroProvincia/${code}`;
 
 setLoading(true);
 setStationsData([]); // Clear previous stations
 try {
 const res = await axios.get(`${API_BASE}/${endpoint}`, { signal: controller.signal });
 if (res.data && res.data.ListaEESSPrecio) {
 setStationsData(res.data.ListaEESSPrecio);
 setDataSource(res.data._source || null);
 // Convertir la fecha del API (hora peninsular Europe/Madrid) a la hora local del usuario
 if (res.data.Fecha) {
 try {
 const parts = res.data.Fecha.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{1,2})/);
 if (parts) {
 const [, dd, mm, yyyy, hh, min, ss] = parts;
 // 1. Tratar la hora de Madrid como si fuera UTC para tener un punto de referencia
 const asUtcMs = Date.UTC(yyyy, mm - 1, dd, hh, min, ss);
 // 2. Calcular el offset real de Madrid respecto a UTC en ese instante
 const madridRendered = new Date(new Date(asUtcMs).toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
 const utcRendered = new Date(new Date(asUtcMs).toLocaleString('en-US', { timeZone: 'UTC' }));
 const madridOffsetMs = madridRendered.getTime() - utcRendered.getTime();
 // 3. La hora real UTC = hora Madrid - offset de Madrid
 const realUtcMs = asUtcMs - madridOffsetMs;
 // 4. Formatear en la zona horaria local del dispositivo del usuario
 const localStr = new Date(realUtcMs).toLocaleString('es-ES', {
 day: '2-digit', month: '2-digit', year: 'numeric',
 hour: '2-digit', minute: '2-digit', second: '2-digit'
 });
 setLastUpdate(localStr);
 } else {
 setLastUpdate(res.data.Fecha);
 }
 } catch {
 setLastUpdate(res.data.Fecha);
 }
 } else {
 setLastUpdate(null);
 }
 } else {
 setStationsData([]);
 setLastUpdate(null);
 setDataSource(null);
 }
 } catch (e) {
 if (!axios.isCancel(e)) {
 console.error(`Error fetching data:`, e);
 setStationsData([]);
 }
 } finally {
 if (!controller.signal.aborted) {
 setLoading(false);
 }
 }
 };

 fetchGasStations();

  return () => controller.abort();
  }, [filters.province, currentProvince, refreshTrigger]);

 // Procesamiento de datos
 const parsePrice = (str) => {
 if (!str) return null;
 const val = parseFloat(str.toString().replace(',', '.').trim());
 return isNaN(val) || val <= 0 ? null : val;
 };

 const parseCoord = (str) => {
 if (!str) return null;
 const val = parseFloat(str.toString().replace(',', '.').trim());
 return isNaN(val) ? null : val;
 };

 const getFuelPrice = (s, fuelType) => {
 for (const [key, val] of Object.entries(s)) {
 if (!key.toLowerCase().startsWith('precio') || !val) continue;
 const k = key.toLowerCase();
 const p = parsePrice(val);
 if (!p) continue;

 if (fuelType === 'g95' && k.includes('95')) return p;
 if (fuelType === 'g98' && k.includes('98')) return p;
 if (fuelType === 'diesel' && k.includes('gasoleo a') && !k.includes('premium') && !k.includes('+')) return p;
 if (fuelType === 'dieselPremium' && (k.includes('gasoleo premium') || k.includes('+'))) return p;
 if (fuelType === 'glp' && (k.includes('glp') || k.includes('licuados'))) return p;
 if (fuelType === 'gnc' && (k.includes('gnc') || k.includes('comprimido'))) return p;
 }
 return null;
 };

 const calculateDistance = (lat1, lon1, lat2, lon2) => {
 const R = 6371;
 const dLat = (lat2 - lat1) * Math.PI / 180;
 const dLon = (lon2 - lon1) * Math.PI / 180;
 const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
 // Factor de rodeo (1.35x) para aproximar la distancia real por carretera en vez de línea recta
   return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) * 1.35;
 };

 const DAY_MAP = { l: 0, m: 1, x: 2, j: 3, v: 4, s: 5, d: 6 };

 const getMadridNow = () => {
 try {
 const parts = new Intl.DateTimeFormat('en-US', {
 timeZone: 'Europe/Madrid',
 weekday: 'short',
 hour: '2-digit',
 minute: '2-digit',
 hour12: false
 }).formatToParts(new Date());
 const get = (type) => parts.find(p => p.type === type)?.value;
 const wk = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[get('weekday')];
 const hour = parseInt(get('hour'), 10) % 24;
 const minute = parseInt(get('minute'), 10);
 if (wk !== undefined && !Number.isNaN(hour) && !Number.isNaN(minute)) {
 return { dayIdx: wk, currentMinutes: hour * 60 + minute };
 }
 } catch (_) {}
 const now = new Date();
 return { dayIdx: (now.getDay() + 6) % 7, currentMinutes: now.getHours() * 60 + now.getMinutes() };
 };

 const expandDayToken = (token) => {
 const clean = token.toLowerCase().replace(/\s+/g, '');
 const result = new Set();
 const pieces = clean.split(',').filter(Boolean);
 for (const piece of pieces) {
 const rangeMatch = piece.match(/^([lmxjvds])-([lmxjvds])$/);
 if (rangeMatch) {
 const start = DAY_MAP[rangeMatch[1]];
 const end = DAY_MAP[rangeMatch[2]];
 let idx = start;
 for (let i = 0; i < 7; i++) {
 result.add(idx);
 if (idx === end) break;
 idx = (idx + 1) % 7;
 }
 } else if (DAY_MAP[piece] !== undefined) {
 result.add(DAY_MAP[piece]);
 }
 }
 return result;
 };

 const isOpenNow = (scheduleStr, nowOverride) => {
 if (!scheduleStr || typeof scheduleStr !== 'string') return null;
 const raw = scheduleStr.trim();
 if (!raw || raw.toLowerCase() === 'horario no disponible') return null;

 const { dayIdx: todayIdx, currentMinutes } = nowOverride || getMadridNow();
 const prevDayIdx = (todayIdx + 6) % 7;

 const segments = raw.split(';').map(seg => seg.trim()).filter(Boolean);
 let parsedAnyRule = false;
 let hasDayHeaders = false;
 let matchedToday = false;
 let openNow = false;

 for (const seg of segments) {
 const colonIdx = seg.indexOf(':');
 let days = null;
 let body = seg;

 if (colonIdx !== -1) {
 const header = seg.slice(0, colonIdx).trim();
 const expanded = expandDayToken(header);
 if (expanded.size > 0) {
 days = expanded;
 hasDayHeaders = true;
 body = seg.slice(colonIdx + 1).trim();
 }
 }

 const bodyLower = body.toLowerCase();
 const appliesToday = days === null || days.has(todayIdx);
 const appliesPrevDay = days === null || days.has(prevDayIdx);

 if (bodyLower.includes('24h') || bodyLower.includes('00:00-23:59')) {
 parsedAnyRule = true;
 if (appliesToday) {
 matchedToday = true;
 openNow = true;
 }
 continue;
 }

 if (bodyLower.includes('cerrado')) {
 parsedAnyRule = true;
 if (appliesToday) matchedToday = true;
 continue;
 }

 const regex = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g;
 let match;
 let foundRange = false;
 while ((match = regex.exec(bodyLower)) !== null) {
 foundRange = true;
 parsedAnyRule = true;
 const startMinutes = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
 const endMinutes = parseInt(match[3], 10) * 60 + parseInt(match[4], 10);

 if (endMinutes < startMinutes) {
 // Cruza medianoche (ej. 22:00-06:00)
 if (appliesToday) {
 matchedToday = true;
 if (currentMinutes >= startMinutes) openNow = true;
 }
 if (appliesPrevDay && currentMinutes <= endMinutes) {
 matchedToday = true;
 openNow = true;
 }
 } else if (startMinutes === 0 && endMinutes === 0) {
 if (appliesToday) {
 matchedToday = true;
 openNow = true;
 }
 } else if (appliesToday) {
 matchedToday = true;
 if (currentMinutes >= startMinutes && currentMinutes <= endMinutes) {
 openNow = true;
 }
 }
 }

 if (!foundRange && bodyLower.length === 0) continue;
 }

 if (!parsedAnyRule) return null;
 if (matchedToday) return openNow;
 return hasDayHeaders ? false : null;
 };

 const getGpsUrl = useCallback((lat, lng) => {
 if (settings.gpsApp === 'waze') return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
 if (settings.gpsApp === 'apple') return `https://maps.apple.com/?daddr=${lat},${lng}`;
 return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
 }, [settings.gpsApp]);

 const processedStations = useMemo(() => {
 if (!stationsData || stationsData.length === 0) return [];

 // Calcular la hora actual de Madrid UNA sola vez y cachear horarios repetidos (evita miles de Intl.DateTimeFormat)
 const madridNow = getMadridNow();
 const openCache = new Map();
 const getCachedOpen = (sched) => {
   if (openCache.has(sched)) return openCache.get(sched);
   const val = isOpenNow(sched, madridNow);
   openCache.set(sched, val);
   return val;
 };

 const userLat = userLocation.lat;
 const userLng = userLocation.lng;
 const applyWaylet = Boolean(isProUser && settings.cardWaylet);
 const applyCepsa = Boolean(isProUser && settings.cardCepsa);

 let minP = Infinity;
 let processed = [];
 for (let i = 0; i < stationsData.length; i++) {
   const s = stationsData[i];
   const lat = parseCoord(s['Latitud']);
   const lng = parseCoord(s['Longitud (WGS84)']);
   let price = getFuelPrice(s, filters.fuelType);

   if (lat === null || lng === null || price === null) continue;

   if (applyWaylet || applyCepsa) {
     const brandLower = (s['Rótulo'] || '').toLowerCase();
     if (applyWaylet && brandLower.includes('repsol')) price = Math.max(0.1, price - 0.05);
     if (applyCepsa && (brandLower.includes('cepsa') || brandLower.includes('moeve'))) price = Math.max(0.1, price - 0.05);
   }

   if (price < minP) minP = price;

   const schedule = s['Horario'] || 'Horario no disponible';
   const distance = calculateDistance(userLat, userLng, lat, lng);

   processed.push({
     id: s['IDEESS'].toString(),
     brand: s['Rótulo'] || 'Gasolinera',
     address: s['Dirección'],
     town: s['Municipio'],
     city: s['Municipio'],
     priceFormatted: price ? price.toFixed(3) : '',
     schedule,
     lat,
     lng,
     price,
     distance,
     isOpen: getCachedOpen(schedule)
   });
 }

 if (minP === Infinity) minP = 0;

 // Filtrar por favoritos si estamos en la vista de favoritos (incluye favoritas de otras provincias)
 if (viewMode === 'favorites') {
   const favSet = new Set(favoriteIds.map(String));
   processed = processed.filter(s => favSet.has(String(s.id)));
   const presentIds = new Set(processed.map(s => String(s.id)));
   for (let i = 0; i < favoriteStations.length; i++) {
     const s = favoriteStations[i];
     const sid = String(s['IDEESS']);
     if (!favSet.has(sid) || presentIds.has(sid)) continue;
     const lat = parseCoord(s['Latitud']);
     const lng = parseCoord(s['Longitud (WGS84)']);
     let price = getFuelPrice(s, filters.fuelType);
     if (lat === null || lng === null || price === null) continue;
     if (applyWaylet || applyCepsa) {
       const brandLower = (s['Rótulo'] || '').toLowerCase();
       if (applyWaylet && brandLower.includes('repsol')) price = Math.max(0.1, price - 0.05);
       if (applyCepsa && (brandLower.includes('cepsa') || brandLower.includes('moeve'))) price = Math.max(0.1, price - 0.05);
     }
     const schedule = s['Horario'] || 'Horario no disponible';
     processed.push({
       id: sid,
       brand: s['Rótulo'] || 'Gasolinera',
       address: s['Dirección'],
       town: s['Municipio'],
       city: s['Municipio'],
       priceFormatted: price ? price.toFixed(3) : '',
       schedule,
       lat,
       lng,
       price,
       distance: calculateDistance(userLat, userLng, lat, lng),
       isOpen: getCachedOpen(schedule)
     });
     presentIds.add(sid);
   }
 } else {
   // Estos filtros solo aplican en modo explorar
   if (filters.radius > 0) {
     const withinRadius = processed.filter(s => s.distance <= filters.radius);
     if (withinRadius.length > 0) {
       processed = withinRadius;
     }
   }

   if (filters.openNow) {
     processed = processed.filter(s => s.isOpen === true);
   }

   if (isProUser && Array.isArray(filters.services) && filters.services.length > 0) {
     processed = processed.filter(s => {
       const srv = servicesMap[s.id];
       if (!srv) return false;
       return filters.services.every(key => srv[key] === true);
     });
   }

   if (filters.priceCategory === 'cheap') {
     processed = processed.filter(s => s.price - minP <= 0.03);
   } else if (filters.priceCategory === 'cheap_avg') {
     processed = processed.filter(s => s.price - minP <= 0.08);
   }

   const selectedBrands = Array.isArray(filters.brands) && filters.brands.length > 0
     ? filters.brands
     : (filters.brand && filters.brand !== 'all' && filters.brand !== 'multi' ? [filters.brand] : []);

   if (selectedBrands.length > 0 && !selectedBrands.includes('all')) {
     const BRAND_ALIASES = {
       PLENOIL: ['PLENOIL', 'PLENERGY'],
       PLENERGY: ['PLENOIL', 'PLENERGY'],
       CEPSA: ['CEPSA', 'MOEVE'],
       MOEVE: ['CEPSA', 'MOEVE']
     };
     const mains = ['REPSOL', 'CEPSA', 'MOEVE', 'BP', 'GALP', 'SHELL', 'PLENOIL', 'PLENERGY', 'PETROPRIX', 'BALLENOIL', 'AVIA', 'DISA', 'CANARY OIL', 'BONAREA', 'ESCLATOIL', 'Q8', 'CARREFOUR', 'ALCAMPO', 'EROSKI', 'CAMPSA', 'PETRONOR'];
     processed = processed.filter(s => {
       const b = (s.brand || '').toUpperCase();
       return selectedBrands.some(brandKey => {
         if (brandKey === 'Otras') {
           return !mains.some(m => b.includes(m));
         }
         const upper = brandKey.toUpperCase();
         const aliases = BRAND_ALIASES[upper] || [upper];
         return aliases.some(alias => b.includes(alias));
       });
     });
   }
 }

 const activeVehicle = Array.isArray(settings.garage)
   ? (settings.garage.find(c => c.id === settings.activeGarageId) || settings.garage[0])
   : null;
 const activeConsumptionL100 = isProUser && Number(activeVehicle?.consumption) > 0
   ? Number(activeVehicle.consumption)
   : 6.5;
 const CONSUMPTION_L_PER_KM = activeConsumptionL100 / 100;
 const tankLiters = settings.tankSize || 50;
 let nearestStation = null;
 for (let i = 0; i < processed.length; i++) {
   const s = processed[i];
   const travelCost = (s.distance * 2) * CONSUMPTION_L_PER_KM * s.price;
   s.travelCost = travelCost;
   s.realCost = (tankLiters * s.price) + travelCost;
   if (!nearestStation || s.distance < nearestStation.distance) {
     nearestStation = s;
   }
 }

 if (nearestStation) {
   for (let i = 0; i < processed.length; i++) {
     const s = processed[i];
     s.extraKmVsNearest = s.distance - nearestStation.distance;
     s.netSavingsVsNearest = nearestStation.realCost - s.realCost;
     s.isNearest = s.id === nearestStation.id;
   }
 }

 if (filters.sortBy === 'realCost') processed.sort((a, b) => a.realCost - b.realCost);
 else if (filters.sortBy === 'price') processed.sort((a, b) => a.price - b.price);
 else if (filters.sortBy === 'distance') processed.sort((a, b) => a.distance - b.distance);

 return processed;
 }, [stationsData, filters, servicesMap, userLocation.lat, userLocation.lng, settings.tankSize, settings.garage, settings.activeGarageId, isProUser, settings.cardWaylet, settings.cardCepsa, viewMode, favoriteIds, favoriteStations]);

 const deferredMapStations = useDeferredValue(processedStations);

 const { minPrice, avgPrice, stats } = useMemo(() => {
   if (!processedStations.length) {
     return { minPrice: 0, avgPrice: 0, stats: { min: 0, avg: 0, maxSavings: 0 } };
   }
   let min = Infinity;
   let sum = 0;
   for (let i = 0; i < processedStations.length; i++) {
     const p = processedStations[i].price;
     if (p < min) min = p;
     sum += p;
   }
   const avg = sum / processedStations.length;
   return {
     minPrice: min,
     avgPrice: avg,
     stats: {
       min,
       avg,
       maxSavings: (avg - min) * (settings.tankSize || 50)
     }
   };
 }, [processedStations, settings.tankSize]);

 const handleListSelectStation = useCallback((id) => {
   setSelectedStationId(id);
   if (id && window.innerWidth < 1024) setActiveTab('list');
 }, []);

 const handleMapSelectStation = useCallback((id) => {
   setSelectedStationId(id);
   setPreviewDismissed(false);
 }, []);

 const handleSearchArea = useCallback(async (center) => {
   setIsUsingGps(false);
   setUserLocation(center);
   prevProvinceRef.current = 'auto';
   setFilters(prev => ({ ...prev, province: 'auto' }));
   await detectProvince(center.lat, center.lng);
 }, []);
 const openSecurity = useCallback(() => setActiveTab('security'), []);
 const openGarage = useCallback(() => setActiveTab('garage'), []);
 const openFleet = useCallback((prefill = null) => {
   if (planTier !== 'fleet') {
     openSub('fleet');
     return;
   }
   setFleetPrefill(prefill);
   setActiveTab('fleet');
 }, [planTier, openSub]);
 const openAlerts = useCallback((station = null) => {
   if (!isProUser) {
     openSub('pro');
     return;
   }
   setAlertPrefill(station ? { ...station, fuelType: filters.fuelType } : null);
   setAlertsOpen(true);
 }, [isProUser, openSub, filters.fuelType]);
 const clearServiceFilters = useCallback(() => {
   setFilters(prev => ({ ...prev, services: [] }));
 }, []);
 const alertsByStation = useMemo(() => {
   const map = {};
   for (const a of priceAlerts) {
     const sid = String(a.stationId);
     if (!map[sid] || a.fuelType === filters.fuelType) {
       map[sid] = a;
     }
   }
   return map;
 }, [priceAlerts, filters.fuelType]);
 const triggeredAlerts = useMemo(() => (
   priceAlerts.filter(a => a.active && a.isTriggered)
 ), [priceAlerts]);
 const openSettings = useCallback(() => setSettingsOpen(true), []);
 const openProfile = useCallback(() => setProfileOpen(true), []);
 const openSavingsPro = useCallback(() => setSavingsProOpen(true), []);

 const handleSelfSubscriptionChange = useCallback((nextSub) => {
   setAuthUser(prev => {
     if (!prev) return prev;
     const updated = { ...prev, subscription: nextSub, isPro: nextSub === 'pro' || nextSub === 'fleet' };
     try { localStorage.setItem('waygas_user', JSON.stringify(updated)); } catch (_) {}
     return updated;
   });
 }, []);

 const activeFuelLabel = FUELS.find(f => f.id === filters.fuelType)?.label || 'Carburante';
 const bestStation = useMemo(() => {
   if (!processedStations.length) return null;
   let best = processedStations[0];
   let bestCost = best.realCost ?? Infinity;
   for (let i = 1; i < processedStations.length; i++) {
     const c = processedStations[i].realCost ?? Infinity;
     if (c < bestCost) {
       best = processedStations[i];
       bestCost = c;
     }
   }
   return best;
 }, [processedStations]);
 const mobilePreviewStation = useMemo(() => {
   if (activeTab !== 'map') return null;
   if (selectedStationId) {
     const found = processedStations.find(s => s.id === selectedStationId);
     if (found) return { station: found, isBest: found.id === bestStation?.id };
   }
   if (!previewDismissed && bestStation) {
     return { station: bestStation, isBest: true };
   }
   return null;
 }, [activeTab, selectedStationId, processedStations, bestStation, previewDismissed]);

 const handleLoginSuccess = (token, user, rememberMe) => {
 if (rememberMe) {
 localStorage.setItem('waygas_token', token);
 localStorage.setItem('waygas_user', JSON.stringify(user));
 } else {
 sessionStorage.setItem('waygas_token', token);
 sessionStorage.setItem('waygas_user', JSON.stringify(user));
 }
 setAuthToken(token);
 setAuthUser(user);
 if (typeof window !== 'undefined' && window.location.pathname === '/login') {
   window.history.replaceState({}, '', '/');
   window.dispatchEvent(new PopStateEvent('popstate'));
 }
 };

 useEffect(() => {
   if (authToken && typeof window !== 'undefined' && window.location.pathname === '/login') {
     window.history.replaceState({}, '', '/');
     window.dispatchEvent(new PopStateEvent('popstate'));
   }
 }, [authToken]);

 const handleLogout = () => {
 // Auth data
 localStorage.removeItem('waygas_token');
 localStorage.removeItem('waygas_user');
 sessionStorage.removeItem('waygas_token');
 sessionStorage.removeItem('waygas_user');
 
 // Hard reload to completely wipe React memory state for the next user
 // Functional preferences remain saved and sync with the next account on login
 window.location.reload();
 };

 if (window.location.pathname === '/verify') {
 return <Suspense fallback={<PanelLoader />}><VerifyEmail /></Suspense>;
 }

 if (!authToken) {
  if (showAuth) {
    return <Suspense fallback={<PanelLoader />}><AuthScreen onLoginSuccess={handleLoginSuccess} /></Suspense>;
  }
  return <Suspense fallback={<PanelLoader />}><LandingPage onEnterApp={() => window.location.href = '/login'} /></Suspense>;
 }

 return (
 <div className="min-h-[100dvh] lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row antialiased text-slate-900 dark:text-slate-100 relative">
 <div className="liquid-bg"></div>

      {/* MOBILE FLOATING SEARCH BAR (Only on Map) */}
      {activeTab === 'map' && (
        <div 
          className="lg:hidden fixed left-3 right-3 z-30"
          style={{ top: 'max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.5rem))' }}
        >
          <SearchBar onSearch={handleSearch} onGps={() => getUserGPS(true)} loadingSearch={loading} isUsingGps={isUsingGps} />
        </div>
      )}

      


 <TopLayerToaster 
          position="bottom-center"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#000000',
              color: '#ffffff',
              borderRadius: '16px',
              padding: '12px 20px',
              fontWeight: '600',
              fontSize: '14px',
              border: '1px solid rgba(255,255,255,0.1)'
            }
          }}
        />

 {isSettingsOpen && (
 <Suspense fallback={null}>
 <SettingsModal
   isOpen={true}
   settings={settings}
   setSettings={setSettings}
   onSave={saveSettings}
   onClose={() => setSettingsOpen(false)}
   onLogout={() => setLogoutOpen(true)}
   openSub={openSub}
   user={authUser}
   planTier={planTier}
   onSelfSubscriptionChange={handleSelfSubscriptionChange}
   openCookies={() => window.dispatchEvent(new Event('openCookiesBanner'))}
 />
 </Suspense>
 )}
 {isSubOpen && (
 <Suspense fallback={null}>
 <SubscriptionModal isOpen={true} 
 onClose={() => setSubOpen(false)} 
 isPro={isProUser}
 currentPlan={planTier}
 initialPlan={subInitialPlan}
 />
 </Suspense>
 )}
 {isSavingsProOpen && (
 <Suspense fallback={null}>
 <SavingsProModal
 isOpen={true}
 onClose={() => setSavingsProOpen(false)}
 stats={stats}
 tankSize={settings.tankSize}
 onOpenPro={() => openSub('pro')}
 />
 </Suspense>
 )}
 {isAlertsOpen && (
 <Suspense fallback={null}>
 <AlertsModal
   isOpen={true}
   onClose={() => { setAlertsOpen(false); setAlertPrefill(null); }}
   authToken={authToken}
   alerts={priceAlerts}
   onAlertsChange={(next) => { setPriceAlerts(next); setDismissedAlertBanner(false); }}
   prefillStation={alertPrefill}
   activeFuelType={filters.fuelType}
   provinceCode={serviceProvCode}
   planTier={planTier}
   onJumpToStation={(sid) => {
     setSelectedStationId(String(sid));
     setActiveTab('list');
   }}
 />
 </Suspense>
 )}
 {isProfileOpen && (
 <Suspense fallback={null}>
 <ProfileModal isOpen={true} 
          user={authUser} 
          planTier={planTier}
          onClose={() => setProfileOpen(false)}
          onLogout={() => { setProfileOpen(false); setLogoutOpen(true); }}
          openSub={openSub}
          openSettings={openSettings}
          openGarage={openGarage}
          openFleet={openFleet}
          openAlerts={() => openAlerts(null)}
          favoriteCount={favoriteIds.length}
          garageCount={Array.isArray(settings.garage) ? settings.garage.length : 0}
          activeCarName={
            Array.isArray(settings.garage)
              ? (settings.garage.find(c => c.id === settings.activeGarageId)?.name || settings.garage[0]?.name || '')
              : (settings.vehicleName || '')
          }
          alertsCount={priceAlerts.length}
          triggeredAlertsCount={triggeredAlerts.length}
        />
 </Suspense>
 )}

 {/* MOBILE HEADER (Floating Search Pill) */}
 <div className="lg:hidden fixed top-[max(env(safe-area-inset-top),0.75rem)] left-3 right-3 z-40 pointer-events-none">
 
 </div>

 
      
      {/* SECURITY PANEL (Admin Only) */}
      {authUser?.role === 'admin' && activeTab === 'security' && (
        <div className="fixed inset-x-0 bottom-0 top-0 z-40 dimension-panel lg:absolute lg:top-3 lg:bottom-3 lg:left-3 lg:w-[480px] xl:w-[540px] lg:rounded-[24px] overflow-hidden">
          <div className="dimension-violet-line" />
          <Suspense fallback={<PanelLoader />}>
            <SecurityPanel onClose={() => setActiveTab("list")} />
          </Suspense>
        </div>
      )}

      {/* FLEET PANEL (Flota) */}
      {planTier === 'fleet' && activeTab === 'fleet' && (
        <div className="fixed inset-x-0 bottom-0 top-0 z-40 dimension-panel lg:absolute lg:top-3 lg:bottom-3 lg:left-3 lg:w-[440px] xl:w-[480px] lg:rounded-[24px] overflow-hidden">
          <div className="dimension-violet-line" />
          <Suspense fallback={<PanelLoader />}>
            <FleetView
              stations={processedStations}
              userLocation={userLocation}
              settings={settings}
              activeFuelLabel={activeFuelLabel}
              getGpsUrl={getGpsUrl}
              authToken={authToken}
              prefillExpense={fleetPrefill}
              onClearPrefill={() => setFleetPrefill(null)}
              onClose={() => setActiveTab('list')}
              onRouteSelectStation={(id) => {
                setSelectedStationId(id);
                setActiveTab('list');
              }}
            />
          </Suspense>
        </div>
      )}

      {/* GARAGE PANEL */}
      {activeTab === 'garage' && (
        <div className="fixed inset-x-0 bottom-0 top-0 z-40 dimension-panel lg:absolute lg:top-3 lg:bottom-3 lg:left-3 lg:w-[420px] xl:w-[460px] lg:rounded-[24px] overflow-hidden">
          <div className="dimension-violet-line" />
          <Suspense fallback={<PanelLoader />}>
            <GarageView settings={settings} setSettings={setSettings} planTier={planTier} openSub={openSub} onClose={() => setActiveTab('list')} />
          </Suspense>
        </div>
      )}

      {/* DESKTOP LIST PANEL / MOBILE LIST VIEW — en móvil usa display:none fuera de Lista para liberar el 100% de la GPU */}
 <div className={`
 flex-col z-30 dimension-panel
 lg:absolute lg:top-3 lg:bottom-3 lg:left-3 lg:w-[420px] xl:w-[460px] lg:flex lg:rounded-[24px] overflow-hidden
 ${activeTab === 'list' 
 ? 'fixed inset-x-0 bottom-0 top-0 flex' 
 : 'hidden'
 }
 `}>
 <div className="dimension-violet-line shrink-0" />
 {/* HEADER (Inside List Panel for both Mobile & Desktop) */}
   <div 
     className="px-4 lg:px-5 pb-3 border-b border-black/[0.06] dark:border-white/[0.07]"
     style={{ paddingTop: 'max(0.75rem, calc(env(safe-area-inset-top, 0px) + 0.5rem))' }}
   >
     <Header openSecurity={openSecurity} isPro={isProUser} planTier={planTier}
       openSettings={openSettings} 
       openSub={openSub}
       openGarage={openGarage}
       openFleet={openFleet}
       openAlerts={() => openAlerts(null)}
       triggeredAlertsCount={triggeredAlerts.length}
       user={authUser}
       openProfile={openProfile}
     />
     <div className="mt-3">
       <SearchBar onSearch={handleSearch} onGps={() => getUserGPS(true)} loadingSearch={loading} isUsingGps={isUsingGps} />
     </div>
   </div>

   <div
     style={{ willChange: 'scroll-position', WebkitOverflowScrolling: 'touch' }}
     className="fast-scroll-surface p-3.5 pb-24 lg:p-4 lg:pb-6 flex-1 overflow-y-auto overscroll-contain no-scrollbar flex flex-col gap-3"
   >
 <SummaryCards
   stats={stats}
   tankSize={settings.tankSize}
   refuelAmount={settings.refuelAmount || 20}
   isPro={isProUser}
   onSavingsClick={openSavingsPro}
 />
 <Filters filters={filters} setFilters={setFilters} isPro={isProUser} openSub={openSub} servicesStatus={servicesStatus} />
 {isProUser && triggeredAlerts.length > 0 && !dismissedAlertBanner && (
   <div className="rounded-[18px] px-3.5 py-2.5 bg-emerald-500/[0.1] border border-emerald-500/30 flex items-center justify-between gap-2.5">
     <button
       type="button"
       onClick={() => openAlerts(null)}
       className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
     >
       <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
       <span className="text-[11.5px] font-medium text-emerald-800 dark:text-emerald-200 truncate">
         {triggeredAlerts.length === 1
           ? `¡Alerta! ${triggeredAlerts[0].stationName} bajó a ${Number(triggeredAlerts[0].currentPrice).toFixed(3)} €`
           : `${triggeredAlerts.length} alertas de precio han alcanzado tu objetivo`}
       </span>
     </button>
     <button
       type="button"
       onClick={() => setDismissedAlertBanner(true)}
       className="w-6 h-6 rounded-full flex items-center justify-center text-emerald-700/70 dark:text-emerald-300/70 hover:bg-emerald-500/15 shrink-0 cursor-pointer"
       aria-label="Ocultar aviso"
     >
       <i className="fa-solid fa-xmark text-[10px]"></i>
     </button>
   </div>
 )}
 <div className="relative z-20 has-[[data-lifted]]:z-40 has-[[data-lensing]]:z-40 flex justify-center">
 <SegmentedControl
   style={{ '--lg-tab-width': '140px' }}
   size="md"
   value={viewMode}
   onValueChange={(val) => setViewMode(val)}
   items={[
     { value: 'explore', label: <span className="inline-flex items-center gap-1.5"><i className="fa-solid fa-compass text-[10px]"></i>Explorar</span> },
     { value: 'favorites', label: <span className="inline-flex items-center gap-1.5"><i className="fa-solid fa-heart text-[10px]"></i>Favoritas</span> }
   ]}
 />
 </div>
 
 {loading ? (
 <div className="flex flex-col gap-4">
 {[1,2,3].map(i => <div key={i} className="bg-slate-200 dark:bg-white/5 rounded-2xl h-32 animate-pulse "></div>)}
 </div>
 ) : (
 <StationList 
 stations={processedStations} 
 totalStations={processedStations.length}
 minPrice={minPrice} 
 avgPrice={avgPrice} 
 tankSize={settings.tankSize} refuelAmount={settings.refuelAmount || 20}
 sortBy={filters.sortBy}
 radius={filters.radius}
 getGpsUrl={getGpsUrl}
 activeFuelLabel={activeFuelLabel}
 favoriteIds={favoriteIds}
 onToggleFavorite={toggleFavorite}
 selectedStationId={selectedStationId}
 onSelectStation={handleListSelectStation}
 isPro={isProUser}
 planTier={planTier}
 openSub={openSub}
 onOpenAlert={openAlerts}
 alertsByStation={alertsByStation}
 servicesStatus={servicesStatus}
 activeServicesFilter={Array.isArray(filters.services) ? filters.services : []}
 onClearServiceFilters={clearServiceFilters}
 onLogExpense={(station) => openFleet({
   stationName: station.brand,
   fuelType: activeFuelLabel,
   pricePerLiter: station.price
 })}
 lastUpdate={lastUpdate}
 dataSource={dataSource}
 />
 )}
 </div>
 </div>
 {/* MAP AREA — display:none en móvil cuando no estás en Mapa para frenar al 100% WebGL + GPS pulse */}
 <div className={`absolute inset-0 z-0 ${activeTab === 'map' ? 'block' : 'hidden lg:block'}`}>
 <Suspense fallback={<PanelLoader />}>
 <MapView mapStyle={settings.mapStyle || 'light'} userLocation={userLocation} activeFuelLabel={activeFuelLabel} recenterTrigger={recenterTrigger} 
 stations={deferredMapStations} 
 minPrice={minPrice} 
 selectedStationId={selectedStationId}
 onSelectStation={handleMapSelectStation}
   onSearchArea={handleSearchArea}
 />
 </Suspense>
 </div>

 {/* MOBILE MAP PREVIEW CARD (punto medio mapa + info sin tapar el mapa) */}
 {mobilePreviewStation && (() => {
   const st = mobilePreviewStation.station;
   const diff = st.price - minPrice;
   const dotClass = diff <= 0.03 ? 'bg-emerald-400' : diff > 0.08 ? 'bg-rose-400' : 'bg-amber-400';
   return (
     <div className="lg:hidden fixed left-3 right-3 bottom-[88px] z-40 animate-in fade-in slide-in-from-bottom-3 duration-200">
       <Glass variant="regular" className="mobile-preview-glass rounded-[24px] p-3.5 overflow-hidden">
         <div className="flex items-start justify-between gap-2.5">
           <div className="min-w-0 flex-1">
             <div className="flex items-center gap-1.5">
               {mobilePreviewStation.isBest && (
                 <span className="text-[9px] font-medium uppercase tracking-[0.06em] px-1.5 py-0.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#161616] shrink-0">
                   Top ahorro
                 </span>
               )}
               <h3 className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] truncate tracking-[-0.01em]">{st.brand}</h3>
             </div>
             <p className="text-[11px] text-slate-500 dark:text-[#c2c2c2]/80 truncate mt-0.5">{st.address} &middot; {st.distance.toFixed(1)} km</p>
           </div>

           <div className="flex items-center gap-2 shrink-0">
             <div className="inline-flex items-center gap-1">
               <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`}></span>
               <span className="font-display text-[18px] font-medium tracking-[-0.03em] text-slate-900 dark:text-[#ededed] leading-none tabular-nums">
                 {st.price.toFixed(3)}
               </span>
               <span className="text-[10px] text-slate-400 dark:text-[#686868]">€</span>
             </div>
             <Button
               type="button"
               variant="glass"
               size="sm"
               onClick={() => {
                 setSelectedStationId(null);
                 setPreviewDismissed(true);
               }}
               className="!w-6 !h-6 !min-w-0 !p-0 shrink-0"
               aria-label="Ocultar tarjeta"
               title="Ocultar tarjeta"
               icon={<i className="fa-solid fa-xmark text-[10px]"></i>}
             />
           </div>
         </div>

         <div className="flex items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-black/[0.06] dark:border-[rgba(229,229,229,0.1)]">
           <div className="flex items-center gap-1.5 min-w-0">
             <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
               st.isOpen === true
                 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                 : st.isOpen === false
                   ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                   : 'bg-black/[0.04] dark:bg-white/[0.06] text-slate-500 dark:text-[#b2b2b2]'
             }`}>
               <span className={`w-1.5 h-1.5 rounded-full ${st.isOpen === true ? 'bg-emerald-500' : st.isOpen === false ? 'bg-rose-500' : 'bg-slate-400'}`}></span>
               {st.isOpen === null ? 'Sin horario' : st.isOpen ? 'Abierto' : 'Cerrado'}
             </span>
             {typeof st.netSavingsVsNearest === 'number' && st.netSavingsVsNearest >= 0.10 && !st.isNearest && (
               <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                 −{st.netSavingsVsNearest.toFixed(2).replace('.', ',')} €
               </span>
             )}
           </div>

           <div className="flex items-center gap-1.5 shrink-0">
             <Button
               type="button"
               variant="glass"
               size="sm"
               onClick={() => {
                 setSelectedStationId(st.id);
                 setActiveTab('list');
               }}
               className="!h-7 !px-2.5 !text-[11px] !font-medium"
             >
               Detalles
             </Button>
             <Button
               type="button"
               variant="filled"
               size="sm"
               onClick={() => window.open(getGpsUrl(st.lat, st.lng), '_blank', 'noopener,noreferrer')}
               className="!h-7 !px-3 !text-[11px] !font-medium !gap-1"
             >
               <span>GPS</span>
               <i className="fa-solid fa-location-arrow text-[9px]"></i>
             </Button>
           </div>
         </div>
       </Glass>
     </div>
   );
 })()}

 {/* MOBILE BOTTOM TAB BAR — se oculta mientras haya un modal abierto para no componer filtros SVG detrás */}
 <div className={`mobile-dock-wrap lg:hidden fixed bottom-6 left-0 right-0 z-50 flex justify-center pointer-events-none ${isSettingsOpen || isSubOpen || isSavingsProOpen || isAlertsOpen || isProfileOpen || isLogoutOpen ? 'hidden' : 'flex'}`}>
 <div className="pointer-events-auto w-full flex justify-center">
 <NavigationDock activeTab={activeTab} setActiveTab={setActiveTab} isAdmin={authUser?.role === 'admin'} />
 </div>
 </div>

      {isLogoutOpen && (
        <Suspense fallback={null}>
          <LogoutModal 
            isOpen={isLogoutOpen} 
            onClose={() => setLogoutOpen(false)} 
            onConfirm={handleLogout} 
          />
        </Suspense>
      )}

      {gpsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 transition-opacity" onClick={() => setGpsModal(null)}></div>
          <div className="relative w-full max-w-sm bg-white dark:bg-[#16171c] rounded-[28px] border border-black/10 dark:border-white/[0.1] p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-amber-500/10 rounded-[14px] flex items-center justify-center mb-3 text-amber-400">
                <i className="fa-solid fa-triangle-exclamation text-xl"></i>
              </div>
              <h3 className="font-display text-lg font-medium text-slate-900 dark:text-[#ededed] tracking-[-0.02em]">{gpsModal.title}</h3>
              <p className="text-[13px] text-slate-500 dark:text-[#c2c2c2] mt-2 mb-6 leading-relaxed">{gpsModal.message}</p>
              <button
                onClick={() => setGpsModal(null)}
                className="w-full py-3 rounded-full font-medium text-[14px] bg-slate-900 dark:bg-white text-white dark:text-[#161616] hover:opacity-90 transition-opacity"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;







