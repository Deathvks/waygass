import React, { useEffect, useRef } from 'react';
import { Button } from 'glisse';

function ProCard3D() {
  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const ambientGlareRef = useRef(null);
  const shadowRef = useRef(null);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 6, ry: -10, ty: 0, scale: 1, gx: 50, gy: 50, gAlpha: 0 });

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId;
    const start = performance.now();

    const tick = (now) => {
      const t = (now - start) / 1000;
      const tgt = targetRef.current;
      const cur = currentRef.current;

      const idleRx = reduced ? 4 : 5 + Math.sin(t * 0.9) * 5;
      const idleRy = reduced ? -6 : -8 + Math.cos(t * 0.65) * 11;
      const idleTy = reduced ? 0 : Math.sin(t * 1.15) * 7;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.25 : idleTy;
      const goalScale = tgt.active ? 1.03 : 1;
      const goalAlpha = tgt.active ? 1 : 0;

      const ease = tgt.active ? 0.1 : 0.055;
      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.scale += (goalScale - cur.scale) * ease;
      cur.gAlpha += (goalAlpha - cur.gAlpha) * 0.07;
      if (tgt.active) {
        cur.gx += (tgt.gx - cur.gx) * 0.12;
        cur.gy += (tgt.gy - cur.gy) * 0.12;
      }

      const ambX = 50 + Math.sin(t * 0.65) * 28;
      const ambY = 38 + Math.cos(t * 0.5) * 18;

      if (cardRef.current) {
        cardRef.current.style.transform = `perspective(1000px) translateY(${cur.ty.toFixed(2)}px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg) scale3d(${cur.scale.toFixed(4)}, ${cur.scale.toFixed(4)}, ${cur.scale.toFixed(4)})`;
      }
      if (ambientGlareRef.current) {
        ambientGlareRef.current.style.background = `radial-gradient(circle 210px at ${ambX.toFixed(1)}% ${ambY.toFixed(1)}%, rgba(255,255,255,0.16) 0%, rgba(107,98,242,0.13) 40%, transparent 74%)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.background = `radial-gradient(circle 190px at ${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%, rgba(255,255,255,0.24) 0%, rgba(107,98,242,0.18) 38%, transparent 72%)`;
      }
      if (shadowRef.current) {
        const s = 1 - cur.ty * 0.012;
        shadowRef.current.style.transform = `translateX(${(-cur.ry * 0.9).toFixed(1)}px) scale(${s.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMove = (clientX, clientY) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    targetRef.current = {
      active: true,
      ry: (px - 0.5) * 34,
      rx: (0.5 - py) * 24,
      gx: px * 100,
      gy: py * 100
    };
  };

  const resetTilt = () => {
    targetRef.current.active = false;
  };

  return (
    <div
      ref={wrapRef}
      className="relative flex flex-col items-center justify-center px-10 py-7 -mx-10 -my-3 select-none"
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={resetTilt}
    >
      {/* Contenedor 3D interactivo sin reinicios bruscos */}
      <div
        ref={cardRef}
        className="relative w-[264px] h-[162px] cursor-grab active:cursor-grabbing"
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform'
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

          {/* Luz ambiental continua (nunca salta ni se reinicia) */}
          <div ref={ambientGlareRef} aria-hidden="true" className="absolute inset-0 pointer-events-none" />

          {/* Brillo especular reactivo al cursor (se funde suavemente) */}
          <div ref={glareRef} aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ opacity: 0 }} />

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
        ref={shadowRef}
        aria-hidden="true"
        className="w-[210px] h-5 mt-5 rounded-full blur-xl opacity-35 dark:opacity-65 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, #0a0a0a 0%, transparent 72%)',
          willChange: 'transform'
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

 <div className="absolute top-5 right-5 z-20">
   <Button
     type="button"
     variant="glass"
     size="sm"
     onClick={onClose}
     className="!w-8 !h-8 !min-w-0 !p-0"
     aria-label="Cerrar"
     title="Cerrar"
     icon={<i className="fa-solid fa-xmark text-xs"></i>}
   />
 </div>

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

