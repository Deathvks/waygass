import React, { useState, useEffect } from 'react';
import { Button, Slider } from 'glisse';
import GarageCar3D from './GarageCar3D';

const POPULAR_BRANDS = [
  { id: 'seat', name: 'SEAT', logo: 'https://unpkg.com/simple-icons@11.12.0/icons/seat.svg', models: [{name: 'Ibiza', tank: 40}, {name: 'León', tank: 50}, {name: 'Arona', tank: 40}] },
  { id: 'vw', name: 'Volkswagen', logo: 'https://unpkg.com/simple-icons@11.12.0/icons/volkswagen.svg', models: [{name: 'Golf', tank: 50}, {name: 'Polo', tank: 40}, {name: 'T-Roc', tank: 50}] },
  { id: 'peugeot', name: 'Peugeot', logo: 'https://unpkg.com/simple-icons@11.12.0/icons/peugeot.svg', models: [{name: '208', tank: 44}, {name: '308', tank: 52}, {name: '3008', tank: 53}] },
  { id: 'toyota', name: 'Toyota', logo: 'https://unpkg.com/simple-icons@11.12.0/icons/toyota.svg', models: [{name: 'Corolla', tank: 43}, {name: 'Yaris', tank: 36}, {name: 'C-HR', tank: 43}] },
  { id: 'renault', name: 'Renault', logo: 'https://unpkg.com/simple-icons@11.12.0/icons/renault.svg', models: [{name: 'Clio', tank: 42}, {name: 'Megane', tank: 50}, {name: 'Captur', tank: 48}] },
  { id: 'dacia', name: 'Dacia', logo: 'https://unpkg.com/simple-icons@11.12.0/icons/dacia.svg', models: [{name: 'Sandero', tank: 50}, {name: 'Duster', tank: 50}] },
];

function AddManualView({ onBack, onSave, planTier, garageCount, maxVehicles }) {
  const [tank, setTank] = useState(50);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 px-1 mb-1">
        <button onClick={onBack} className="p-1 text-slate-400 hover:text-primary transition">
          <i className="fa-solid fa-chevron-left text-sm"></i>
        </button>
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Ajuste Manual</h4>
      </div>

      <GarageCar3D
        carName={`Personalizado (${tank}L)`}
        tankSize={tank}
        consumption={6.5}
        planTier={planTier}
        garageCount={garageCount}
        maxVehicles={maxVehicles}
        activeIndex={garageCount}
      />

      <div className="bg-white dark:bg-[rgba(212,212,212,0.06)] border border-black/[0.08] dark:border-[rgba(229,229,229,0.14)] p-5 rounded-[24px]">
        <div className="flex justify-between items-end mb-4">
          <label className="text-sm font-medium text-slate-700 dark:text-[#c2c2c2]">Capacidad del depósito</label>
          <span className="font-display text-2xl font-medium text-slate-900 dark:text-[#ededed] tabular-nums">{tank}L</span>
        </div>
        <div className="py-2">
          <Slider
            min={20}
            max={120}
            step={1}
            value={tank}
            onValueChange={(val) => setTank(Math.round(val))}
            aria-label="Capacidad del depósito en litros"
          />
        </div>
        <div className="flex justify-between text-xs font-normal text-slate-400 dark:text-[#686868] mt-2 mb-6">
          <span>20L (Moto/Híbrido)</span>
          <span>120L (Furgoneta)</span>
        </div>
        
        <button onClick={() => onSave(tank)} className="w-full bg-slate-900 dark:bg-white text-white dark:text-[#161616] font-medium py-3 rounded-full hover:opacity-90 transition-opacity">
          Guardar Vehículo
        </button>
      </div>
    </div>
  );
}

export default function GarageView({ settings, setSettings, planTier = 'free', openSub, onClose }) {
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [mode, setMode] = useState('list'); // 'list', 'add_catalog', 'add_manual', 'edit_manual'
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const maxVehicles = planTier === 'fleet' ? 10 : planTier === 'pro' ? 3 : 1;
  const garage = settings.garage || [];
  const activeGarageId = settings.activeGarageId || (garage.length > 0 ? garage[0].id : null);

  // Sync backwards compatibility
  useEffect(() => {
    if (activeGarageId) {
      const activeCar = garage.find(c => c.id === activeGarageId);
  const activeIndex = activeCar ? garage.findIndex(c => c.id === activeCar.id) : 0;
      if (activeCar && (activeCar.name !== settings.vehicleName || activeCar.tankSize !== settings.tankSize)) {
        setSettings(prev => ({
          ...prev,
          vehicleName: activeCar.name,
          tankSize: activeCar.tankSize
        }));
      }
    }
  }, [activeGarageId, garage, settings.vehicleName, settings.tankSize, setSettings]);

  // Ensure default state
  useEffect(() => {
    if (garage.length === 0 && settings.vehicleName && !settings.garage) {
      // Migrate old single car to garage array
      setSettings(prev => ({
        ...prev,
        garage: [{ id: Date.now().toString(), name: prev.vehicleName, tankSize: prev.tankSize }],
        activeGarageId: Date.now().toString()
      }));
    }
  }, []);

  const handleSelectModel = (brandName, model) => {
    if (garage.length >= maxVehicles) {
      setSelectedBrand(null);
      setMode('list');
      if (openSub) openSub(planTier === 'free' ? 'pro' : 'fleet');
      return;
    }
    const newCar = {
      id: Date.now().toString(),
      name: `${brandName} ${model.name}`,
      tankSize: model.tank,
      originalTankSize: model.tank
    };
    setSettings(prev => ({
      ...prev,
      garage: [...(prev.garage || []), newCar],
      activeGarageId: newCar.id
    }));
    setSelectedBrand(null);
    setMode('list');
  };

  const handleAddManual = (val) => {
    if (garage.length >= maxVehicles) {
      setMode('list');
      if (openSub) openSub(planTier === 'free' ? 'pro' : 'fleet');
      return;
    }
    const newCar = {
      id: Date.now().toString(),
      name: `Personalizado (${val}L)`,
      tankSize: val
    };
    setSettings(prev => ({
      ...prev,
      garage: [...(prev.garage || []), newCar],
      activeGarageId: newCar.id
    }));
    setMode('list');
  };

  const handleEditTank = (id, newTankSize) => {
    setSettings(prev => ({
      ...prev,
      garage: (prev.garage || []).map(c => 
        c.id === id ? { ...c, tankSize: newTankSize, name: c.name.includes('Personalizado') ? `Personalizado (${newTankSize}L)` : c.name } : c
      )
    }));
  };

  const handleEditConsumption = (id, consumption) => {
    setSettings(prev => ({
      ...prev,
      garage: (prev.garage || []).map(c =>
        c.id === id ? { ...c, consumption } : c
      )
    }));
  };

  const handleDelete = (id) => {
    setSettings(prev => {
      const newGarage = (prev.garage || []).filter(c => c.id !== id);
      return {
        ...prev,
        garage: newGarage,
        activeGarageId: newGarage.length > 0 ? newGarage[0].id : null,
        vehicleName: newGarage.length === 0 ? '' : prev.vehicleName,
        tankSize: newGarage.length === 0 ? 50 : prev.tankSize
      };
    });
  };

  const activeCar = garage.find(c => c.id === activeGarageId);
  const activeIndex = activeCar ? garage.findIndex(c => c.id === activeCar.id) : 0;

  return (
    <div className="flex flex-col h-full w-full overflow-y-auto no-scrollbar pb-24">
      <div 
        className="p-6 pb-3 border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between sticky top-0 bg-[#f5f5f7]/95 dark:bg-[#0f1014]/95 z-10"
        style={{
          paddingTop: 'max(1.5rem, calc(env(safe-area-inset-top, 0px) + 0.75rem))'
        }}
      >
        <div>
          <h2 className="font-display text-2xl font-medium tracking-[-0.025em] text-slate-900 dark:text-[#ededed]">Mi Garaje</h2>
          <p className="text-[13px] font-normal text-slate-500 dark:text-[#c2c2c2] mt-1">
            {garage.length} / {maxVehicles} {maxVehicles === 1 ? 'vehículo configurado' : 'vehículos configurados'}.
          </p>
        </div>
        {onClose && (
          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={onClose}
            className="!w-8 !h-8 !min-w-0 !p-0 shrink-0"
            aria-label="Cerrar garaje"
            title="Volver a la lista"
            icon={<i className="fa-solid fa-xmark text-xs"></i>}
          />
        )}
      </div>

      <div className="p-6 space-y-6 flex-1">
        
        {/* VIEW: LIST GARAGE */}
        {mode === 'list' && (
          <>
            <GarageCar3D
              carName={activeCar?.name}
              tankSize={activeCar?.tankSize || 50}
              consumption={Number(activeCar?.consumption) > 0 ? Number(activeCar.consumption) : 6.5}
              planTier={planTier}
              garageCount={garage.length}
              maxVehicles={maxVehicles}
              activeIndex={activeIndex}
              isEmpty={garage.length === 0}
              onEditClick={activeCar ? () => setMode('edit_manual') : undefined}
              onAddClick={() => setMode('add_catalog')}
              onUpgradeClick={openSub ? () => openSub('pro') : undefined}
            />

            {garage.length > 0 ? (
              <div className="space-y-4">
                <h4 className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500 dark:text-[#686868] px-1">Tus Vehículos</h4>
                <div className="flex flex-col gap-3">
                  {garage.map(car => (
                    <div 
                      key={car.id} 
                      onClick={() => setSettings(prev => ({...prev, activeGarageId: car.id}))}
                      className={`p-5 rounded-[24px] cursor-pointer transition-all border ${
                        activeGarageId === car.id 
                        ? 'bg-white dark:bg-[#1d1e26] border-slate-900/30 dark:border-white/[0.22]' 
                        : 'bg-white/70 dark:bg-[#16171c] border-black/[0.06] dark:border-white/[0.07] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div>
                          {activeGarageId === car.id && <p className="text-[10px] font-medium text-slate-900 dark:text-white uppercase tracking-[0.08em] mb-1">Activo</p>}
                          <h3 className={`text-base font-medium tracking-[-0.015em] ${activeGarageId === car.id ? 'text-slate-900 dark:text-[#ededed]' : 'text-slate-600 dark:text-[#c2c2c2]'}`}>
                            {car.name}
                          </h3>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(car.id); }}
                          className="w-8 h-8 rounded-full bg-slate-200/50 dark:bg-white/10 flex items-center justify-center text-slate-500 hover:text-red-500 transition-colors"
                        >
                          <i className="fa-solid fa-trash-can text-xs"></i>
                        </button>
                      </div>

                      <div className="flex justify-between items-end">
                        <div>
                          <label className="text-xs font-bold text-slate-500">Capacidad (Litros)</label>
                          <p className="text-xl font-black text-slate-800 dark:text-white">{car.tankSize}L</p>
                        </div>
                        {activeGarageId === car.id && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); setMode('edit_manual'); }}
                            className="text-xs font-bold bg-white/50 dark:bg-white/10 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-primary transition-colors text-slate-700 dark:text-slate-300"
                          >
                            Ajustar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {garage.length < maxVehicles ? (
                  <button 
                    onClick={() => setMode('add_catalog')}
                    className="w-full py-4 mt-2 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold text-sm hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2"
                  >
                    <i className="fa-solid fa-plus text-sm"></i>
                    Añadir otro vehículo
                  </button>
                ) : maxVehicles < 10 && (
                  <button 
                    type="button"
                    onClick={() => openSub && openSub(planTier === 'free' ? 'pro' : 'fleet')}
                    className="w-full py-4 mt-2 rounded-2xl border border-dashed border-indigo-400/40 dark:border-indigo-400/30 bg-indigo-500/[0.04] dark:bg-indigo-400/[0.06] text-slate-700 dark:text-[#e4e4e7] font-medium text-sm hover:border-indigo-400 transition-colors flex items-center justify-center gap-2"
                  >
                    <i className="fa-solid fa-lock text-xs text-indigo-500 dark:text-indigo-300"></i>
                    <span>{planTier === 'free' ? 'Añadir hasta 3 vehículos' : 'Añadir hasta 10 vehículos'}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 border border-indigo-500/25">
                      {planTier === 'free' ? 'PRO' : 'FLOTA'}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/5 mx-auto flex items-center justify-center mb-4">
                  <i className="fa-solid fa-warehouse text-2xl text-slate-400"></i>
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Garaje vacío</h3>
                <p className="text-sm text-slate-500 mb-6">Añade tu coche para calcular llenados exactos.</p>
                <button 
                  onClick={() => setMode('add_catalog')}
                  className="bg-slate-900 dark:bg-white text-white dark:text-[#161616] font-medium px-6 py-3 rounded-full hover:opacity-90 transition-opacity"
                >
                  Añadir Vehículo
                </button>
              </div>
            )}
          </>
        )}

        {/* VIEW: ADD CATALOG */}
        {mode === 'add_catalog' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-1 mb-2">
              <button onClick={() => { setMode('list'); setSelectedBrand(null); }} className="p-1 text-slate-400 hover:text-primary transition">
                <i className="fa-solid fa-chevron-left text-sm"></i>
              </button>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{selectedBrand ? `Modelos ${selectedBrand.name}` : 'Selecciona marca'}</h4>
            </div>

            {!selectedBrand ? (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {POPULAR_BRANDS.map(brand => (
                    <button
                      key={brand.id}
                      onClick={() => setSelectedBrand(brand)}
                      className="bg-white dark:bg-[#16171c] border border-slate-200/50 dark:border-white/[0.08] p-4 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-slate-100 dark:hover:bg-[#1d1e26] transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center">
                        <img src={brand.logo} alt={brand.name} loading="lazy" decoding="async" className="w-6 h-6 object-contain dark:invert" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{brand.name}</span>
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setMode('add_manual')}
                  className="w-full mt-4 py-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold text-sm hover:border-primary hover:text-primary transition-colors"
                >
                  Mi coche no está aquí (Ajuste Manual)
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                {selectedBrand.models.map((model, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelectModel(selectedBrand.name, model)}
                    className="bg-white dark:bg-[#16171c] border border-slate-200/50 dark:border-white/[0.08] p-4 rounded-xl flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#1d1e26] transition-colors text-left"
                  >
                    <span className="font-bold text-slate-800 dark:text-white">{model.name}</span>
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-1 rounded-md">{model.tank} L</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW: ADD MANUAL */}
        {mode === 'add_manual' && (
          <AddManualView
            onBack={() => setMode('add_catalog')}
            onSave={handleAddManual}
            planTier={planTier}
            garageCount={garage.length}
            maxVehicles={maxVehicles}
          />
        )}

        {/* VIEW: EDIT MANUAL */}
        {mode === 'edit_manual' && activeCar && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 px-1 mb-1">
              <button onClick={() => setMode('list')} className="p-1 text-slate-400 hover:text-primary transition">
                <i className="fa-solid fa-chevron-left text-sm"></i>
              </button>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Ajustar {activeCar.name}</h4>
            </div>

            <GarageCar3D
              carName={activeCar.name}
              tankSize={activeCar.tankSize}
              consumption={Number(activeCar.consumption) > 0 ? Number(activeCar.consumption) : 6.5}
              planTier={planTier}
              garageCount={garage.length}
              maxVehicles={maxVehicles}
              activeIndex={activeIndex}
              onUpgradeClick={openSub ? () => openSub('pro') : undefined}
            />

            <div className="bg-white dark:bg-[rgba(212,212,212,0.06)] border border-black/[0.08] dark:border-[rgba(229,229,229,0.14)] p-5 rounded-[24px]">
              <div className="flex justify-between items-end mb-4">
                <label className="text-sm font-medium text-slate-700 dark:text-[#c2c2c2]">Capacidad real (L)</label>
                <span className="font-display text-2xl font-medium text-slate-900 dark:text-[#ededed] tabular-nums">{activeCar.tankSize}L</span>
              </div>
              <div className="py-2">
                <Slider
                  min={20}
                  max={120}
                  step={1}
                  value={activeCar.tankSize}
                  onValueChange={(val) => handleEditTank(activeCar.id, Math.round(val))}
                  aria-label="Capacidad real del depósito en litros"
                />
              </div>
              <div className="flex justify-between text-xs font-normal text-slate-400 dark:text-[#686868] mt-2 mb-5">
                <span>20L</span>
                <span>120L</span>
              </div>

              <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] mb-4">
                <div className="flex justify-between items-end mb-3">
                  <label className="text-sm font-medium text-slate-700 dark:text-[#c2c2c2] flex items-center gap-2">
                    <span>Consumo real</span>
                    {planTier === 'free' && (
                      <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 inline-flex items-center gap-1">
                        <i className="fa-solid fa-lock text-[7px]"></i>
                        PRO
                      </span>
                    )}
                  </label>
                  <span className="font-display text-xl font-medium text-slate-900 dark:text-[#ededed] tabular-nums">
                    {(Number(activeCar.consumption) > 0 ? Number(activeCar.consumption) : 6.5).toFixed(1).replace('.', ',')} <span className="text-xs font-normal text-slate-400">L/100</span>
                  </span>
                </div>
                {planTier === 'free' ? (
                  <button
                    type="button"
                    onClick={() => openSub && openSub('pro')}
                    className="w-full py-2.5 rounded-full border border-dashed border-indigo-400/40 bg-indigo-500/[0.05] text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:border-indigo-400 transition-colors cursor-pointer"
                  >
                    Desbloquear consumo real con Pro / Flota
                  </button>
                ) : (
                  <>
                    <div className="py-2">
                      <Slider
                        min={3}
                        max={20}
                        step={0.1}
                        value={Number(activeCar.consumption) > 0 ? Number(activeCar.consumption) : 6.5}
                        onValueChange={(val) => handleEditConsumption(activeCar.id, Number(Number(val).toFixed(1)))}
                        aria-label="Consumo real en litros por 100 km"
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 dark:text-[#8e8f98]">
                      <span>3,0 L (Híbrido)</span>
                      <span>20,0 L (Furgón)</span>
                    </div>
                  </>
                )}
              </div>
              
              {activeCar.originalTankSize && activeCar.tankSize !== activeCar.originalTankSize && (
                <button 
                  onClick={() => handleEditTank(activeCar.id, activeCar.originalTankSize)}
                  className="w-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-bold py-3 rounded-xl hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-rotate-left text-xs"></i>
                  Restaurar a original ({activeCar.originalTankSize}L)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmId && (() => {
        const carToDelete = garage.find(c => c.id === deleteConfirmId);
        if (!carToDelete) return null;
        return (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6" onClick={() => setDeleteConfirmId(null)}>
            <div className="absolute inset-0 bg-black/65" />
            <div 
              className="relative bg-[#f5f5f7] dark:bg-[#1c1c1e] rounded-2xl p-6 w-full max-w-sm border border-slate-200/50 dark:border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-5">
                <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-500/20 mx-auto flex items-center justify-center mb-4">
                  <i className="fa-solid fa-trash-can text-2xl text-red-500"></i>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">¿Eliminar vehículo?</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Estás a punto de eliminar <span className="font-bold text-slate-700 dark:text-slate-200">{carToDelete.name}</span> de tu garaje. Esta acción no se puede deshacer.
                </p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => { handleDelete(deleteConfirmId); setDeleteConfirmId(null); }}
                  className="flex-1 py-3 rounded-xl font-bold text-sm bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
