import React, { useState, useRef } from 'react';

function ProCard3D() {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState(null); // null = idle float animation

  const handleMove = (clientX, clientY) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const rotateY = (px - 0.5) * 34; // -17..+17 deg
    const rotateX = (0.5 - py) * 26; // -13..+13 deg
    setTilt({ rotateX, rotateY, gx: px * 100, gy: py * 100 });
  };

  const resetTilt = () => setTilt(null);

  const transformStyle = tilt
    ? `perspective(1000px) rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`
    : undefined;

  const glareX = tilt ? tilt.gx : 30;
  const glareY = tilt ? tilt.gy : 25;

  return (
    <div
      className="relative flex flex-col items-center justify-center py-4 select-none"
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={resetTilt}
    >
      {/* Contenedor 3D interactivo */}
      <div
        ref={cardRef}
        className={`relative w-[264px] h-[162px] ${tilt ? '' : 'pro-card-idle'} transition-transform duration-200 ease-out cursor-grab active:cursor-grabbing`}
        style={{
          transformStyle: 'preserve-3d',
          transform: transformStyle
        }}
      >
        {/* Capas de grosor metálico real (canto 3D) */}
        {[1, 2, 3, 4, 5].map((z) => (
          <div
            key={z}
            aria-hidden="true"
            className="absolute inset-0 rounded-[20px] pointer-events-none"
            style={{
              transform: `translateZ(-${z}px)`,
              background: z === 5 ? '#050506' : '#1f2026',
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          />
        ))}

        {/* Cara frontal de titanio cepillado */}
        <div
          className="absolute inset-0 rounded-[20px] overflow-hidden border border-white/20 flex flex-col justify-between p-5 text-left"
          style={{
            transform: 'translateZ(0px)',
            background:
              'linear-gradient(135deg, #1d1e24 0%, #0d0e11 48%, #181a22 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(255,255,255,0.06)'
          }}
        >
          {/* Textura sutil de metal cepillado */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(115deg, rgba(255,255,255,0.9) 0px, rgba(255,255,255,0.9) 1px, transparent 1px, transparent 4px)'
            }}
          />

          {/* Brillo especular reactivo al cursor */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-200"
            style={{
              background: `radial-gradient(circle 190px at ${glareX}% ${glareY}%, rgba(255,255,255,0.22) 0%, rgba(107,98,242,0.16) 35%, transparent 72%)`
            }}
          />

          {/* Franja Dusk Violet superior ultrafina */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1px] pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 10%, rgba(107,98,242,0.8) 50%, transparent 90%)'
            }}
          />

          {/* Fila superior: Chip + NFC + PRO */}
          <div className="relative flex items-center justify-between" style={{ transform: 'translateZ(14px)' }}>
            <div className="flex items-center gap-2.5">
              {/* Chip metálico grabado */}
              <div
                className="w-8 h-6 rounded-[5px] border border-white/25 relative overflow-hidden"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(235,235,240,0.4) 0%, rgba(160,164,175,0.18) 50%, rgba(235,235,240,0.3) 100%)'
                }}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-black/30" />
                <div className="absolute inset-y-0 right-1/3 w-px bg-black/30" />
                <div className="absolute inset-x-0 top-1/2 h-px bg-black/30" />
              </div>
              <i className="fa-solid fa-wifi rotate-90 text-white/40 text-xs"></i>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium tracking-[0.14em] text-white/90 border border-white/25 bg-white/10">
              PRO
            </span>
          </div>

          {/* Centro: Emblema en relieve 3D */}
          <div className="relative flex items-center gap-2.5" style={{ transform: 'translateZ(20px)' }}>
            <div className="w-8 h-8 rounded-[9px] bg-white text-[#0d0e11] flex items-center justify-center">
              <i className="fa-solid fa-gas-pump text-sm"></i>
            </div>
            <span className="font-display text-[20px] font-medium tracking-[-0.03em] text-white leading-none">
              Way<span className="text-white/60">Gass</span>
            </span>
          </div>

          {/* Pie de tarjeta */}
          <div className="relative flex items-end justify-between" style={{ transform: 'translateZ(10px)' }}>
            <div>
              <div className="font-mono text-[9px] tracking-[0.16em] text-white/45 uppercase">
                Ahorro Inteligente
              </div>
              <div className="font-mono text-[11px] tracking-[0.12em] text-white/80 mt-0.5 tabular-nums">
                •••• 2026
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span className="font-mono text-[9px] tracking-[0.1em] text-white/60 uppercase">
                Member
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sombra de contacto suave */}
      <div
        aria-hidden="true"
        className="w-[210px] h-5 mt-5 rounded-full blur-xl opacity-35 dark:opacity-65 pointer-events-none transition-transform duration-200"
        style={{
          background: 'radial-gradient(ellipse at center, #0a0a0a 0%, transparent 72%)',
          transform: tilt
            ? `translateX(${(-tilt.rotateY * 0.9).toFixed(1)}px) scale(${1 + tilt.rotateX * 0.005})`
            : undefined
        }}
      />
    </div>
  );
}

export default function SubscriptionModal({ isOpen, onClose, onActivatePro }) {
 React.useEffect(() => {
 if (isOpen) {
 document.body.style.overflow = 'hidden';
 } else {
 document.body.style.overflow = 'unset';
 }
 return () => {
 document.body.style.overflow = 'unset';
 };
 }, [isOpen]);

 if (!isOpen) return null;

 return (
 <div className="fixed inset-0 z-[110] bg-slate-950/50 backdrop-blur-md flex items-end sm:items-center justify-center">
 <div className="bg-white/95 backdrop-blur-2xl dark:bg-[#161616]/95 text-slate-900 dark:text-[#ededed] w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] max-h-[88vh] overflow-y-auto sheet-scroll p-6 flex flex-col gap-5 border border-black/10 dark:border-[rgba(229,229,229,0.16)] relative">
 <div className="dimension-violet-line absolute top-0 left-0 w-full"></div>
 
 <div className="w-9 h-1 rounded-full bg-slate-200 dark:bg-white/15 mx-auto -mt-2 mb-1 sm:hidden"></div>

 <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 rounded-full border border-transparent dark:border-[rgba(229,229,229,0.14)] flex items-center justify-center text-slate-400 dark:text-[#c2c2c2] hover:text-slate-900 dark:hover:text-[#ededed] z-20">
 <i className="fa-solid fa-xmark text-xs"></i>
 </button>

 <div className="flex flex-col items-center justify-center py-6 px-4 text-center">
 
 <div className="mb-3">
 <ProCard3D />
 </div>

 <h2 className="font-display font-medium text-3xl sm:text-4xl tracking-[-0.03em] mb-3">
 <span className="text-slate-900 dark:text-[#ededed]">WayGass </span>
 <span className="text-slate-500 dark:text-[#c2c2c2]">Pro</span>
 </h2>
 
 <div className="inline-flex items-center gap-2 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-[rgba(229,229,229,0.2)] text-slate-800 dark:text-[#ededed] px-3.5 py-1 rounded-full font-medium text-[11px] tracking-[0.06em] uppercase mb-4">
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
 Próximamente
 </div>

 <p className="text-[14px] text-slate-500 dark:text-[#c2c2c2] max-w-[280px] leading-relaxed font-normal">
 Ahorro inteligente, alertas de precio y tendencias sin publicidad.
 </p>

 </div>

 </div>
 </div>
 );
}

