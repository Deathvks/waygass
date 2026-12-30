import React, { Suspense, lazy, useState, useEffect, useCallback, useDeferredValue, useId, useRef, startTransition } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button, SegmentedControl } from 'glisse';
import LoyaltyCard3D from './LoyaltyCard3D';
import SettingsPreview3D from './SettingsPreview3D';
import { GoogleMapsLogo, AppleMapsLogo, WazeLogo } from './BrandLogos';
import ModalDialog from './ModalDialog';

const SniffingPanel = lazy(() => import('./SniffingPanel'));

export default React.memo(function SettingsModal({ 
  isOpen, 
  onClose, 
  settings, 
  setSettings, 
  onSave, 
  openSub,
  user,
  planTier = 'free',
  onSelfSubscriptionChange,
  openCookies
}) {
  const isProPlan = planTier === 'pro' || planTier === 'fleet';
  const titleId = useId();
  const roleTitleId = useId();
  const deleteTitleId = useId();
  const deleteCancelRef = useRef(null);
  const [draft, setDraft] = useState(settings);
  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updateSetting = useCallback((patch) => {
    setDraft(prev => ({ ...prev, ...patch }));
    startTransition(() => {
      setSettings(prev => ({ ...prev, ...patch }));
    });
  }, [setSettings]);

  const handleClose = () => {
    if (onSave) onSave(draft);
    onClose();
  };

  const [activeTab, setActiveTab] = useState('settings');
  const deferredTab = useDeferredValue(activeTab);
  const [adminSubTab, setAdminSubTab] = React.useState('sniffing');
  const [adminStats, setAdminStats] = React.useState(null);
  const [usersList, setUsersList] = React.useState([]);
  const [loadingStats, setLoadingStats] = React.useState(false);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [syncProgress, setSyncProgress] = React.useState({ percent: 0, message: '' });
  const [roleModalUser, setRoleModalUser] = React.useState(null);
  const [deleteModalUser, setDeleteModalUser] = React.useState(null);
  const [selectedRole, setSelectedRole] = React.useState('user');
  const [updatingRole, setUpdatingRole] = React.useState(false);

  React.useEffect(() => {
    if (roleModalUser) {
      setSelectedRole(roleModalUser.role || 'user');
    }
  }, [roleModalUser]);
  
  const [rankingData, setRankingData] = React.useState([]);
  const [loadingRanking, setLoadingRanking] = React.useState(false);

  React.useEffect(() => {
    if (activeTab === 'ranking') {
      const fetchRanking = async () => {
        setLoadingRanking(true);
        try {
          const res = await axios.get('/api/ranking');
          setRankingData(res.data);
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingRanking(false);
        }
      };
      fetchRanking();
    } else if (activeTab === 'admin') {
      const fetchAdminStats = async () => {
        setLoadingStats(true);
        try {
          const token = localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token');
          const [statsRes, usersRes] = await Promise.all([
            axios.get('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } }),
            axios.get('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } })
          ]);
          setAdminStats(statsRes.data);
          setUsersList(usersRes.data);
        } catch(e) {
          console.error(e);
          toast.error("Error cargando panel de admin");
        } finally {
          setLoadingStats(false);
        }
      };
      fetchAdminStats();
    }
  }, [activeTab]);


  const handleTriggerCron = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncProgress({ percent: 0, message: 'Iniciando...' });
    
    const token = localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token');
    
    const pollInterval = setInterval(async () => {
      try {
        const pRes = await axios.get('/api/admin/cron-status', { headers: { Authorization: `Bearer ${token}` } });
        if (pRes.data) setSyncProgress({ percent: pRes.data.percent, message: pRes.data.message });
      } catch(e) {}
    }, 2000);

    try {
      await axios.post('/api/admin/trigger-cron', {}, { headers: { Authorization: `Bearer ${token}` } });
      
      let done = false;
      while(!done) {
        await new Promise(r => setTimeout(r, 2500));
        try {
          const check = await axios.get('/api/admin/cron-status', { headers: { Authorization: `Bearer ${token}` } });
          if (check.data.status !== 'running') done = true;
        } catch(e) { done = true; }
      }
      
      clearInterval(pollInterval);
      toast.success("Gasolineras descargadas con éxito");
      const statsRes = await axios.get('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      setAdminStats(statsRes.data);
    } catch (e) {
      clearInterval(pollInterval);
      toast.error(e.response?.data?.error || "Error iniciando descarga");
    } finally {
      clearInterval(pollInterval);
      setIsSyncing(false);
    }
  };

  const handleApplyRole = async () => {
    if (!roleModalUser || !selectedRole) return;
    if (selectedRole === roleModalUser.role) {
      setRoleModalUser(null);
      return;
    }
    setUpdatingRole(true);
    try {
      const token = localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token');
      await axios.patch(`/api/admin/users/${roleModalUser.id}/role`, { role: selectedRole }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Rol cambiado a ${selectedRole === 'admin' ? 'Administrador' : 'Usuario'}`);
      setUsersList(usersList.map(u => u.id === roleModalUser.id ? { ...u, role: selectedRole } : u));
      setRoleModalUser(null);
    } catch(e) {
      toast.error(e.response?.data?.error || "Error actualizando rol");
    } finally {
      setUpdatingRole(false);
    }
  };

  const handleChangeUserSubscription = async (targetUser, nextSub) => {
    try {
      const token = localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token');
      await axios.patch(`/api/admin/users/${targetUser.id}/subscription`, { subscription: nextSub }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const label = nextSub === 'fleet' ? 'Flota' : nextSub === 'pro' ? 'Pro' : 'Gratis';
      toast.success(`Plan de ${targetUser.name} cambiado a ${label}`);
      setUsersList(prev => prev.map(u => u.id === targetUser.id ? { ...u, subscription: nextSub } : u));
      if (user && targetUser.id === user.id && onSelfSubscriptionChange) {
        onSelfSubscriptionChange(nextSub);
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error cambiando el plan');
    }
  };

  const confirmDeleteUser = async () => {
    try {
      const token = localStorage.getItem('waygas_token') || sessionStorage.getItem('waygas_token');
      await axios.delete(`/api/admin/users/${deleteModalUser.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Usuario eliminado");
      setUsersList(usersList.filter(u => u.id !== deleteModalUser.id));
      setDeleteModalUser(null);
    } catch(e) {
      toast.error("Error eliminando usuario");
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <ModalDialog
        isOpen={isOpen}
        onClose={handleClose}
        labelledBy={titleId}
        style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
        className={`m-auto w-[calc(100%-2rem)] ${activeTab === 'admin' ? (adminSubTab === 'sniffing' ? 'max-w-4xl' : 'max-w-2xl') : 'max-w-[390px] sm:max-w-md'} bg-[#f5f5f7] dark:bg-[#14151a] rounded-[28px] border border-black/10 dark:border-white/[0.1] overflow-hidden max-h-[78dvh] sm:max-h-[82vh] animate-in fade-in zoom-in-95 duration-200 shadow-2xl`}
      >
        <div className="dimension-violet-line shrink-0" />
        <div className="shrink-0 relative z-20 bg-[#f5f5f7] dark:bg-[#14151a] px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center justify-between mb-3">
            <h1 id={titleId} className="font-display text-lg font-medium text-slate-900 dark:text-[#ededed] tracking-[-0.02em] flex items-center gap-2">
              {activeTab === 'settings' ? 'Ajustes' : activeTab === 'ranking' ? 'Comunidad' : 'Administración'}
            </h1>
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={handleClose}
              className="!w-8 !h-8 !min-w-0 !p-0"
              aria-label="Cerrar ajustes"
              title="Cerrar ajustes"
              icon={<i className="fa-solid fa-xmark text-xs"></i>}
            />
          </div>
          
          <div className="flex justify-center">
            <SegmentedControl
              size="md"
              style={{ '--lg-tab-width': user?.role === 'admin' ? '96px' : '124px' }}
              value={activeTab}
              onValueChange={(val) => setActiveTab(val)}
              items={[
                { value: 'settings', label: 'General' },
                { value: 'ranking', label: 'Ranking' },
                ...(user?.role === 'admin' ? [{ value: 'admin', label: 'Admin' }] : [])
              ]}
            />
          </div>
        </div>

        <div
          style={{ willChange: 'scroll-position', WebkitOverflowScrolling: 'touch' }}
          className="fast-scroll-surface flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar p-3 sm:p-5 pt-3 pb-5"
        >
          {deferredTab === 'settings' && (
            <div className="border border-black/[0.08] dark:border-white/[0.08] rounded-[22px] overflow-visible flex flex-col bg-white/60 dark:bg-white/[0.03]">
              
              {/* Refuel Amount Row */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2">
                    <i className="fa-solid fa-euro-sign text-xs text-slate-400 dark:text-[#c2c2c2]"></i>
                    Gasto Habitual (€)
                  </label>
                  <span className="text-[11px] font-medium text-slate-900 dark:text-[#ededed] bg-black/[0.06] dark:bg-white/10 px-2.5 py-0.5 rounded-full tabular-nums">
                    {draft.refuelAmount || 20} €
                  </span>
                </div>
                <p className="text-[11px] leading-tight text-slate-500 dark:text-[#686868]">Calcularemos cuántos litros te caben y cuánto más echas frente a la media.</p>
                <div className="flex items-center gap-3">
                  <input 
                    type="number" 
                    min="1" 
                    max="500" 
                    value={draft.refuelAmount !== undefined ? draft.refuelAmount : 20} 
                    onChange={(e) => updateSetting({ refuelAmount: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full bg-white dark:bg-[#1b1c22] border border-black/10 dark:border-white/[0.1] rounded-[10px] px-3.5 py-2 text-sm font-medium text-slate-900 dark:text-[#f4f4f5] focus:outline-none focus:border-slate-900 dark:focus:border-white/40 tabular-nums"
                  />
                </div>
              </div>

              {/* Live 3D Appearance Preview */}
              <div className="px-4 pt-3 pb-2 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)]">
                <SettingsPreview3D draft={draft} isProPlan={isProPlan} />
              </div>

              {/* Theme Row */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] gap-2">
                <label className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2">
                  <i className="fa-solid fa-circle-half-stroke text-xs text-slate-400 dark:text-[#c2c2c2]"></i>
                  Apariencia (Interfaz)
                </label>
                <div className="flex justify-center">
                  <SegmentedControl
                    size="md"
                    style={{ '--lg-tab-width': '98px' }}
                    value={draft.theme || 'dark'}
                    onValueChange={(val) => updateSetting({ theme: val })}
                    items={[
                      { value: 'light', label: <span className="inline-flex items-center gap-1.5"><i className="fa-solid fa-sun text-[10px]"></i>Claro</span> },
                      { value: 'dark', label: <span className="inline-flex items-center gap-1.5"><i className="fa-solid fa-moon text-[10px]"></i>Oscuro</span> },
                      { value: 'system', label: <span className="inline-flex items-center gap-1.5"><i className="fa-solid fa-display text-[10px]"></i>Sistema</span> }
                    ]}
                  />
                </div>
                <p className="text-[10px] leading-tight text-slate-400 dark:text-[#686868]">Se aplica a la lista, paneles y menús. El mapa conserva siempre su estilo normal o satélite.</p>
              </div>

              {/* Color Row */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] gap-2">
                <label className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2">
                  <i className="fa-solid fa-palette text-xs text-slate-400 dark:text-[#c2c2c2]"></i>
                  Color de Acento
                </label>
                <div className="flex justify-between px-2 py-1">
                  {[
                    { id: 'mono', color: '#ededed', border: true },
                    { id: 'blue', color: '#007aff' },
                    { id: 'green', color: '#34c759' },
                    { id: 'purple', color: '#6b62f2' },
                    { id: 'orange', color: '#ff9500' }
                  ].map(c => (
                    <button 
                      key={c.id} 
                      onClick={() => updateSetting({ appColor: c.id })}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform ${c.border ? 'border border-black/20 dark:border-white/30' : ''} ${((!draft.appColor || draft.appColor === 'red' || draft.appColor === 'mono') && c.id === 'mono') || draft.appColor === c.id ? 'ring-2 ring-offset-2 dark:ring-offset-[#161616] ring-slate-900 dark:ring-white scale-110' : 'hover:scale-110 opacity-60 hover:opacity-100'}`}
                      style={{ backgroundColor: c.color }}
                      title={c.id === 'mono' ? 'Monocromo (Dimension)' : c.id}
                    >
                      {(((!draft.appColor || draft.appColor === 'red' || draft.appColor === 'mono') && c.id === 'mono') || draft.appColor === c.id) && (
                        <i className={`fa-solid fa-check text-[10px] ${c.id === 'mono' ? 'text-[#161616]' : 'text-white'}`}></i>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* GPS App Row */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] gap-2">
                <label className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2">
                  <i className="fa-solid fa-location-arrow text-xs text-slate-400 dark:text-[#c2c2c2]"></i>
                  Navegador Predeterminado
                </label>
                <div className="flex justify-center">
                  <SegmentedControl
                    size="md"
                    style={{ '--lg-tab-width': '102px' }}
                    value={draft.gpsApp || 'gmaps'}
                    onValueChange={(val) => updateSetting({ gpsApp: val })}
                    items={[
                      {
                        value: 'gmaps',
                        label: (
                          <span className="inline-flex h-full items-center justify-center gap-1.5 leading-none" title="Google Maps">
                            <GoogleMapsLogo className="block w-[12px] h-[16px] shrink-0" />
                            <span className="leading-none">Maps</span>
                          </span>
                        ),
                      },
                      {
                        value: 'waze',
                        label: (
                          <span className="inline-flex h-full items-center justify-center gap-1.5 leading-none" title="Waze">
                            <WazeLogo className="block w-[16px] h-[16px] shrink-0 rounded-[4px]" />
                            <span className="leading-none">Waze</span>
                          </span>
                        ),
                      },
                      {
                        value: 'apple',
                        label: (
                          <span className="inline-flex h-full items-center justify-center gap-1.5 leading-none" title="Apple Maps">
                            <AppleMapsLogo className="block w-[16px] h-[16px] shrink-0 rounded-[4px]" />
                            <span className="leading-none">Apple</span>
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              {/* View Mode Row */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] gap-2">
                <label className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2">
                  <i className="fa-solid fa-table-cells-large text-xs text-slate-400 dark:text-[#c2c2c2]"></i>
                  Vista Inicial
                </label>
                <div className="flex justify-center">
                  <SegmentedControl
                    size="md"
                    style={{ '--lg-tab-width': '132px' }}
                    value={draft.viewMode || 'list'}
                    onValueChange={(val) => updateSetting({ viewMode: val })}
                    items={[
                      { value: 'list', label: 'Lista' },
                      { value: 'map', label: 'Mapa' }
                    ]}
                  />
                </div>
              </div>

              
              {/* Map Style Row */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-[rgba(229,229,229,0.1)] gap-2">
                <label className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] flex items-center gap-2">
                  <i className="fa-solid fa-map text-xs text-slate-400 dark:text-[#c2c2c2]"></i>
                  Estilo de Mapa
                </label>
                <div className="flex justify-center">
                  <SegmentedControl
                    size="md"
                    style={{ '--lg-tab-width': '132px' }}
                    value={draft.mapStyle === 'satellite' ? 'satellite' : 'light'}
                    onValueChange={(val) => updateSetting({ mapStyle: val })}
                    items={[
                      { value: 'light', label: 'Normal' },
                      { value: 'satellite', label: 'Satélite' }
                    ]}
                  />
                </div>
              </div>

              {/* Tarjetas Row — visible para todos: funcional en PRO/Flota, abre suscripción en Gratis */}
              <div className="flex flex-col p-4 border-b border-black/[0.06] dark:border-white/[0.08] gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[13px] font-medium text-slate-900 dark:text-[#f4f4f5] flex items-center gap-2">
                    <i className="fa-solid fa-id-card text-xs text-slate-400 dark:text-[#a1a1aa]"></i>
                    Tarjetas de Fidelización
                  </label>
                  {!isProPlan && (
                    <button
                      type="button"
                      onClick={() => { handleClose(); if (openSub) openSub('pro'); }}
                      className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-1 hover:bg-indigo-500/25 transition-colors cursor-pointer"
                    >
                      <i className="fa-solid fa-lock text-[7px]"></i>
                      <span>PRO</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] leading-tight text-slate-500 dark:text-[#8e8f98]">
                  Aplica automáticamente tus descuentos (−0,05 €/L) en Repsol y Cepsa/Moeve.
                </p>

                <div className="grid grid-cols-2 gap-2.5 mt-1">
                  <LoyaltyCard3D
                    brand="waylet"
                    active={Boolean(draft.cardWaylet)}
                    locked={!isProPlan}
                    onToggle={() => {
                      if (!isProPlan) {
                        handleClose();
                        if (openSub) openSub('pro');
                        return;
                      }
                      updateSetting({ cardWaylet: !draft.cardWaylet });
                    }}
                  />
                  <LoyaltyCard3D
                    brand="cepsa"
                    active={Boolean(draft.cardCepsa)}
                    locked={!isProPlan}
                    onToggle={() => {
                      if (!isProPlan) {
                        handleClose();
                        if (openSub) openSub('pro');
                        return;
                      }
                      updateSetting({ cardCepsa: !draft.cardCepsa });
                    }}
                  />
                </div>
              </div>

              {/* Legal Row */}
              <div className="p-3 sm:p-4 flex flex-col items-center justify-center gap-1">
                <button onClick={() => { handleClose(); if (openCookies) openCookies(); }} className="text-xs font-bold text-primary hover:underline transition-colors">
                  Gestionar Cookies
                </button>
                <div className="text-[10px] text-slate-400 dark:text-slate-600 font-medium text-center">
                  WayGass v1.2.0 &copy; 2026
                </div>
              </div>
            </div>
          )}

          {deferredTab === 'ranking' && (
            <div className="flex flex-col gap-4">
              <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 flex gap-3 items-start">
                <div className="shrink-0 mt-0.5">
                  <i className="fa-solid fa-circle-question text-base text-primary"></i>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-1">¿Cómo funciona el ranking?</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Gana puntos reportando precios incorrectos y validando las estaciones. 
                    ¡Aparecerás aquí automáticamente en cuanto empieces a contribuir a la comunidad WayGass!
                  </p>
                </div>
              </div>

              {loadingRanking ? (
                <div className="flex justify-center p-8"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div></div>
              ) : rankingData.length > 0 ? (
                <div className="border border-slate-200/50 dark:border-white/5 rounded-2xl overflow-hidden flex flex-col">
                  {rankingData.map((u, index) => (
                    <div key={u.id} className="flex items-center p-4 border-b border-slate-200/50 dark:border-white/5 last:border-0 gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black ${index === 0 ? 'bg-primary text-white' : index === 1 ? 'bg-slate-300 text-slate-700' : index === 2 ? 'bg-primary/20 text-primary' : 'bg-slate-100/50 dark:bg-white/5 text-slate-500'}`}>
                        {index + 1}
                      </div>
                      <div className="flex-1 flex flex-col justify-center">
                        <span className="font-bold text-sm text-slate-800 dark:text-white leading-tight">{u.name} {u.lastName}</span>
                        {u.score >= 7 && (
                          <span className="text-[9px] font-bold text-primary mt-0.5 uppercase tracking-wider">Top Contribuidor</span>
                        )}
                      </div>
                      <div className="font-black text-primary">{u.score} pts</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-slate-200/50 dark:border-white/5 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-3">
                    <i className="fa-solid fa-trophy text-2xl text-slate-400"></i>
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-1">Aún no hay contribuciones</h4>
                  <p className="text-xs text-slate-500">Sé el primero en ganar puntos reportando precios.</p>
            </div>
          )}
            </div>
          )}

          {deferredTab === 'admin' && (
            <div className="flex flex-col gap-5">
              {/* SUBTABS ADMINISTRACIÓN */}
              <div className="flex bg-slate-200/60 dark:bg-white/10 p-1 rounded-xl">
                <button
                  onClick={() => setAdminSubTab('sniffing')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    adminSubTab === 'sniffing'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <i className="fa-solid fa-chart-line text-xs"></i>
                  <span>Sniffing (Tráfico)</span>
                </button>
                <button
                  onClick={() => setAdminSubTab('general')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    adminSubTab === 'general'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <i className="fa-solid fa-users-gear text-xs"></i>
                  <span>Usuarios & Sistema</span>
                </button>
              </div>

              {adminSubTab === 'sniffing' ? (
                <Suspense fallback={<div className="flex justify-center p-8"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div></div>}>
                  <SniffingPanel />
                </Suspense>
              ) : (
                <div className="flex flex-col gap-6">
                  {loadingStats ? (
                    <div className="flex justify-center p-8"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div></div>
                  ) : adminStats && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                          <div className="border border-slate-200/50 dark:border-white/5 p-4 rounded-2xl">
                            <div className="text-2xl font-black text-slate-800 dark:text-white">{adminStats.totalUsers}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Usuarios Totales</div>
                          </div>
                          <div className="border border-primary/20 bg-primary/5 p-4 rounded-2xl">
                            <div className="text-2xl font-black text-primary">{adminStats.proUsers}</div>
                            <div className="text-[10px] font-bold text-primary uppercase tracking-widest mt-1">Usuarios Pro</div>
                          </div>
                          <div className="border border-slate-200/50 dark:border-white/5 p-4 rounded-2xl col-span-2 flex flex-col gap-3">
                              <div className="flex justify-between items-center">
                                <div>
                                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Gasolineras Descargadas</div>
                                  <div className="text-2xl font-black text-slate-800 dark:text-white">{adminStats.totalStations}</div>
                                  {adminStats.lastStationUpdate && (
                                    <div className="text-[10px] font-mono text-slate-500 mt-1 font-bold">
                                      Última act: {new Date(adminStats.lastStationUpdate).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                                    </div>
                                  )}
                                </div>
                                <button onClick={handleTriggerCron} disabled={isSyncing} className="bg-primary text-white text-[10px] font-bold px-3 py-1.5 rounded-lg hover:bg-primary-dark transition-colors shrink-0 flex items-center justify-center min-w-[110px] disabled:opacity-50">
                                  {isSyncing ? <div className="flex gap-1.5 items-center"><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div><span>{syncProgress.percent}%</span></div> : 'Descargar Ahora'}
                                </button>
                              </div>
                              
                              {isSyncing && (
                                <div className="w-full mt-1">
                                  <div className="w-full bg-slate-200 dark:bg-white/10 rounded-full h-1.5 mb-1 overflow-hidden">
                                    <div className="bg-primary h-1.5 rounded-full transition-all duration-300" style={{ width: `${syncProgress.percent}%` }}></div>
                                  </div>
                                  <div className="text-[9px] text-slate-500 dark:text-slate-400 font-medium mt-1 text-right">{syncProgress.message}</div>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 px-1">Gestión de Usuarios ({usersList.length})</h3>
                        <div className="flex flex-col gap-3">
                          {usersList.map((u, i) => (
                            <div key={u.id} className="relative group bg-white dark:bg-[#1b1c22] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-4 flex flex-col gap-4 hover:border-primary/40 transition-all hover:shadow-lg hover:shadow-primary/5">
                              <div className="flex items-start gap-3">
                                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-white font-black text-sm shrink-0 shadow-inner">
                                  {((u.name || '').charAt(0) + (u.lastName || '').charAt(0)).toUpperCase() || '?'}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="font-bold text-[13px] text-slate-800 dark:text-white truncate">{u.name} {u.lastName}</div>
                                  <div className="text-[11px] text-slate-500 truncate mt-0.5" title={u.email}>{u.email}</div>
                                  <div className="text-[9px] text-slate-400 mt-1 font-medium">Desde {new Date(u.createdAt).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })}</div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-200/50 dark:border-white/5">
                                <div className="flex flex-wrap gap-1.5">
                                  {u.authProvider === 'google' ? (
                                    <span className="bg-white dark:bg-[#14151a] border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 text-[9px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 shadow-sm" title="Google"><i className="fa-brands fa-google text-blue-500 text-[10px]"></i> Google</span>
                                  ) : (
                                    <span className="bg-white dark:bg-[#14151a] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-[9px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 shadow-sm" title="Email/Contraseña"><i className="fa-solid fa-envelope text-slate-400 text-[10px]"></i> Email</span>
                                  )}
                                  {u.role === 'admin' && <span className="bg-primary text-white text-[9px] px-2 py-0.5 rounded-full font-black flex items-center shadow-sm">ADMIN</span>}
                                  {(u.subscription === 'pro' || u.subscription === 'premium') && <span className="bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 text-[9px] px-2 py-0.5 rounded-full font-semibold flex items-center">PRO</span>}
                                  {u.subscription === 'fleet' && <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[9px] px-2 py-0.5 rounded-full font-semibold flex items-center">FLOTA</span>}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <div className="inline-flex items-center rounded-full border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] p-0.5 text-[10px]">
                                    {[
                                      { id: 'free', label: 'Free' },
                                      { id: 'pro', label: 'Pro' },
                                      { id: 'fleet', label: 'Flota' }
                                    ].map((opt) => {
                                      const currentSub = u.subscription === 'fleet' ? 'fleet' : (u.subscription === 'pro' || u.subscription === 'premium') ? 'pro' : 'free';
                                      const active = currentSub === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => !active && handleChangeUserSubscription(u, opt.id)}
                                          className={`px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                                            active
                                              ? opt.id === 'fleet'
                                                ? 'bg-amber-400 text-[#14151a]'
                                                : opt.id === 'pro'
                                                  ? 'bg-indigo-500 text-white'
                                                  : 'bg-slate-900 text-white dark:bg-white dark:text-[#14151a]'
                                              : 'text-slate-500 dark:text-[#8e8f98] hover:text-slate-900 dark:hover:text-white'
                                          }`}
                                          title={`Cambiar plan a ${opt.label}`}
                                        >
                                          {opt.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <button onClick={() => setRoleModalUser(u)} className="w-7 h-7 rounded-full bg-slate-200/50 dark:bg-white/10 flex items-center justify-center text-slate-500 hover:text-primary transition" title="Cambiar Rol">
                                    <i className="fa-solid fa-user-gear text-xs"></i>
                                  </button>
                                  <button onClick={() => setDeleteModalUser(u)} className="w-7 h-7 rounded-full bg-slate-200/50 dark:bg-white/10 flex items-center justify-center text-slate-500 hover:text-red-500 transition" title="Eliminar Usuario">
                                    <i className="fa-solid fa-trash-can text-xs"></i>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </ModalDialog>

      {roleModalUser && (
        <ModalDialog
          isOpen={Boolean(roleModalUser)}
          onClose={() => !updatingRole && setRoleModalUser(null)}
          dismissable={!updatingRole}
          labelledBy={roleTitleId}
          style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
          className="m-auto w-[calc(100%-2rem)] max-w-sm bg-white dark:bg-[#16171c] rounded-[32px] border border-slate-200/70 dark:border-white/[0.1] p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200 shadow-2xl"
        >
            
            {/* Cabecera con Icono Apple Style */}
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-3 text-primary shadow-sm">
                <i className="fa-solid fa-shield-halved text-2xl text-primary"></i>
              </div>

              <h1 id={roleTitleId} className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Cambiar Rol
              </h1>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Configura los permisos de acceso del usuario
              </p>

              {/* Ficha compacta del usuario */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 w-full mb-4 text-left">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-black text-xs shadow-sm shrink-0">
                  {((roleModalUser.name || '').charAt(0) + (roleModalUser.lastName || '').charAt(0)).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-xs text-slate-800 dark:text-white truncate">
                    {roleModalUser.name} {roleModalUser.lastName}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {roleModalUser.email}
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                  {roleModalUser.role}
                </span>
              </div>
            </div>

            {/* Opciones de Roles */}
            <div className="flex flex-col gap-2.5 mb-5">
              
              {/* Opción Administrador */}
              <div 
                onClick={() => setSelectedRole('admin')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                  selectedRole === 'admin'
                    ? 'border-primary bg-primary/5 text-primary shadow-sm shadow-primary/10'
                    : 'border-slate-200/50 dark:border-white/5 bg-slate-50/50 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedRole === 'admin' ? 'bg-primary text-white shadow-sm' : 'bg-slate-200/60 dark:bg-white/10 text-slate-500'
                  }`}>
                    <i className="fa-solid fa-user-shield text-sm"></i>
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Administrador</span>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-primary/20 text-primary">ADMIN</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Acceso total a métricas, descargas y panel
                    </div>
                  </div>
                </div>

                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                  selectedRole === 'admin'
                    ? 'border-primary bg-primary text-white'
                    : 'border-slate-300 dark:border-white/20'
                }`}>
                  {selectedRole === 'admin' && (
                    <i className="fa-solid fa-check text-xs"></i>
                  )}
                </div>
              </div>

              {/* Opción Usuario Estándar */}
              <div 
                onClick={() => setSelectedRole('user')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                  selectedRole === 'user'
                    ? 'border-primary bg-primary/5 text-primary shadow-sm shadow-primary/10'
                    : 'border-slate-200/50 dark:border-white/5 bg-slate-50/50 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedRole === 'user' ? 'bg-primary text-white shadow-sm' : 'bg-slate-200/60 dark:bg-white/10 text-slate-500'
                  }`}>
                    <i className="fa-solid fa-user text-sm"></i>
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Usuario Estándar</span>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-400">USER</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Acceso al mapa, filtros, ahorro y favoritos
                    </div>
                  </div>
                </div>

                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                  selectedRole === 'user'
                    ? 'border-primary bg-primary text-white'
                    : 'border-slate-300 dark:border-white/20'
                }`}>
                  {selectedRole === 'user' && (
                    <i className="fa-solid fa-check text-xs"></i>
                  )}
                </div>
              </div>

            </div>

            {/* Botones de Acción */}
            <div className="flex flex-col gap-2">
              <button
                onClick={handleApplyRole}
                disabled={updatingRole}
                className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-white bg-primary hover:bg-primary-dark transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
              >
                {updatingRole ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Guardando cambios...</span>
                  </>
                ) : (
                  <span>Guardar Rol</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setRoleModalUser(null)}
                disabled={updatingRole}
                className="w-full px-4 py-3 rounded-2xl font-bold text-xs text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 border border-slate-200/50 dark:border-white/5 transition-all"
              >
                Cancelar
              </button>
            </div>

        </ModalDialog>
      )}

      {deleteModalUser && (
        <ModalDialog
          isOpen={Boolean(deleteModalUser)}
          onClose={() => setDeleteModalUser(null)}
          labelledBy={deleteTitleId}
          initialFocusRef={deleteCancelRef}
          style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
          className="m-auto w-[calc(100%-2rem)] max-w-sm bg-white dark:bg-[#16171c] rounded-[32px] border border-slate-200/70 dark:border-white/[0.1] p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200 shadow-2xl"
        >
            
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-rose-50 dark:bg-rose-500/10 rounded-2xl flex items-center justify-center mb-3 border border-rose-100 dark:border-rose-500/20 text-rose-500">
                <i className="fa-solid fa-trash-can text-2xl text-rose-500"></i>
              </div>

              <h1 id={deleteTitleId} className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                ¿Eliminar Usuario?
              </h1>
              
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Esta acción no se puede deshacer. Se eliminarán sus favoritos y datos de cuenta.
              </p>

              {/* Ficha del usuario a eliminar */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-rose-50/50 dark:bg-rose-500/5 border border-rose-100/70 dark:border-rose-500/10 w-full mb-6 text-left">
                <div className="w-9 h-9 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center font-black text-xs shrink-0">
                  {((deleteModalUser.name || '').charAt(0) + (deleteModalUser.lastName || '').charAt(0)).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                    {deleteModalUser.name} {deleteModalUser.lastName}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {deleteModalUser.email}
                  </div>
                </div>
              </div>

              <div className="flex flex-col w-full gap-2">
                <button
                  type="button"
                  onClick={confirmDeleteUser}
                  className="w-full px-4 py-3.5 rounded-2xl font-bold text-sm text-rose-600 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200/80 dark:border-rose-500/20 transition-all active:scale-98"
                >
                  Sí, eliminar cuenta
                </button>
                <button
                  ref={deleteCancelRef}
                  type="button"
                  onClick={() => setDeleteModalUser(null)}
                  className="w-full px-4 py-3 rounded-2xl font-bold text-xs text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 border border-slate-200/50 dark:border-white/5 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </div>

        </ModalDialog>
      )}
    </>
  );
});





