import React from 'react';

export default function NavigationDock({ activeTab, setActiveTab, isAdmin }) {
  const tabs = [
    { id: 'map', icon: 'fa-solid fa-map-location-dot', label: 'Mapa' },
    { id: 'list', icon: 'fa-solid fa-list-ul', label: 'Lista' },
    { id: 'garage', icon: 'fa-solid fa-car', label: 'Garaje' },
    ...(isAdmin ? [{ id: 'security', icon: 'fa-solid fa-shield-halved', label: 'Seguridad' }] : [])
  ];

  return (
    <div 
      className="flex justify-around items-center h-[52px] px-2 w-[280px] max-w-[calc(100vw-32px)] mx-auto rounded-[19px] bg-white/80 dark:bg-[#161616]/90 border border-black/10 dark:border-[rgba(229,229,229,0.2)] transition-all"
      style={{
        backdropFilter: 'blur(12px) saturate(140%)',
        WebkitBackdropFilter: 'blur(12px) saturate(140%)',
        boxShadow: 'rgba(255, 255, 255, 0.02) 0px 3px 4.5px, rgba(0, 0, 0, 0.08) 0px 10px 18px'
      }}
    >
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`flex items-center justify-center rounded-full px-3.5 h-9 transition-all duration-200 shrink-0 active:scale-95 ${
            activeTab === tab.id 
              ? 'bg-slate-900 text-white dark:bg-white dark:text-[#161616] font-medium' 
              : 'text-slate-600 hover:text-slate-900 dark:text-[#b2b2b2] dark:hover:text-[#ededed]'
          }`}
        >
          <i className={`${tab.icon} text-sm shrink-0`}></i>
          {activeTab === tab.id && (
            <span className="ml-1.5 text-[13px] font-medium tracking-[0.01em] whitespace-nowrap">{tab.label}</span>
          )}
        </button>
      ))}
    </div>
  );
}
