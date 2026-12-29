import React from 'react';
import { TabBar } from 'glisse';

export default React.memo(function NavigationDock({ activeTab, setActiveTab, isAdmin }) {
  const items = [
    {
      value: 'map',
      label: 'Mapa',
      icon: <i className="fa-solid fa-map-location-dot text-[15px]" />
    },
    {
      value: 'list',
      label: 'Lista',
      icon: <i className="fa-solid fa-list-ul text-[15px]" />
    },
    {
      value: 'garage',
      label: 'Garaje',
      icon: <i className="fa-solid fa-car text-[15px]" />
    },
    ...(isAdmin
      ? [
          {
            value: 'security',
            label: 'Seguridad',
            icon: <i className="fa-solid fa-shield-halved text-[15px]" />
          }
        ]
      : [])
  ];

  return (
    <div className="max-w-[calc(100vw-24px)] flex justify-center">
      <TabBar
        items={items}
        value={activeTab}
        onValueChange={(val) => setActiveTab(val)}
        aria-label="Navegación principal"
      />
    </div>
  );
});

