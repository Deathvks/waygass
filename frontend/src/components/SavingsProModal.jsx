import React, { useEffect, useRef } from 'react';

function SavingsCompare3D({ avgPrice, minPrice, maxSavings, tankSize }) {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const glareRef = useRef(null);
  const targetRef = useRef({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const currentRef = useRef({ rx: 14, ry: -16, ty: 0, gx: 50, gy: 50, gAlpha: 0 });

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId;
    const start = performance.now();

    const tick = (now) => {
      const t = (now - start) / 1000;
      const tgt = targetRef.current;
      const cur = currentRef.current;

      const idleRx = reduced ? 12 : 12 + Math.sin(t * 0.85) * 4;
      const idleRy = reduced ? -16 : -14 + Math.cos(t * 0.6) * 12;
      const idleTy = reduced ? 0 : Math.sin(t * 1.15) * 5;

      const goalRx = tgt.active ? tgt.rx : idleRx;
      const goalRy = tgt.active ? tgt.ry : idleRy;
      const goalTy = tgt.active ? idleTy * 0.3 : idleTy;
      const goalAlpha = tgt.active ? 1 : 0;

      const ease = tgt.active ? 0.1 : 0.05;
      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.gAlpha += (goalAlpha - cur.gAlpha) * 0.07;
      if (tgt.active) {
        cur.gx += (tgt.gx - cur.gx) * 0.12;
        cur.gy += (tgt.gy - cur.gy) * 0.12;
      }

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(950px) translateY(${cur.ty.toFixed(2)}px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.background = `radial-gradient(circle 160px at ${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%, rgba(255,255,255,0.22) 0%, rgba(16,185,129,0.16) 40%, transparent 72%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMove = (clientX, clientY) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    targetRef.current = {
      active: true,
      ry: (px - 0.5) * 38,
      rx: 12 + (0.5 - py) * 20,
      gx: px * 100,
      gy: py * 100
    };
  };

  const resetTilt = () => {
    targetRef.current.active = false;
  };

  const displayMin = minPrice > 0 ? minPrice : 1.179;
  const displayAvg = avgPrice > 0 ? avgPrice : 1.369;
  const displayTank = tankSize || 50;
  const perTank = maxSavings > 0 ? maxSavings : Math.max(0, (displayAvg - displayMin) * displayTank);
  const perYear = perTank * 24;

  // Altura proporcional de las barras 3D
  const avgHeight = 112;
  const minHeight = Math.max(54, Math.min(96, Math.round((displayMin / displayAvg) * avgHeight)));

  return (
    <div
      ref={wrapRef}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={resetTilt}
      className="relative w-full h-[196px] flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
    >
      {/* Sombra de base */}
      <div
        aria-hidden="true"
        className="absolute bottom-2 w-[230px] h-7 rounded-full blur-2xl opacity-35 dark:opacity-70 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, #0a0a0a 0%, transparent 72%)' }}
      />

      {/* Escena 3D */}
      <div
        ref={stageRef}
        className="relative w-[250px] h-[168px] flex items-end justify-center"
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        {/* Plataforma 3D de titanio */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[14px] rounded-[12px] border border-white/20 overflow-hidden"
          style={{
            transform: 'translateZ(0px)',
            background: 'linear-gradient(180deg, #272933 0%, #101116 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)'
          }}
        >
          <div ref={glareRef} className="absolute inset-0 pointer-events-none" style={{ opacity: 0 }} />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[14px] rounded-[12px]"
          style={{ transform: 'translateZ(-24px)', background: '#07080a' }}
        />

        {/* Barra izquierda: Media de la zona (más cara = más alta) */}
        <div
          className="absolute bottom-[14px] left-[40px] w-[62px]"
          style={{ height: `${avgHeight}px`, transformStyle: 'preserve-3d' }}
        >
          {/* Cara frontal */}
          <div
            className="absolute inset-0 rounded-t-[4px] border border-white/15 flex flex-col items-center justify-center px-1"
            style={{
              transform: 'translateZ(0px)',
              background: 'linear-gradient(180deg, #2d303b 0%, #14161c 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)'
            }}
          >
            <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-white/55">Media</span>
            <span className="font-display text-[11px] font-medium text-white/90 tabular-nums mt-0.5">
              {displayAvg.toFixed(3)}€
            </span>
            <span className="text-[8px] text-white/40 mt-1">
              {(displayAvg * displayTank).toFixed(0)}€ / dep.
            </span>
          </div>
          {/* Cara derecha (grosor real hacia atrás) */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-full h-full w-[22px] border border-white/10"
            style={{
              transformOrigin: 'left center',
              transform: 'rotateY(90deg)',
              background: 'linear-gradient(180deg, #1b1d24 0%, #090a0d 100%)'
            }}
          />
          {/* Tapa superior (cerrada al borde exacto) */}
          <div
            aria-hidden="true"
            className="absolute bottom-full inset-x-0 h-[22px] border border-white/20"
            style={{
              transformOrigin: 'bottom center',
              transform: 'rotateX(90deg)',
              background: '#353846'
            }}
          />
        </div>

        {/* Barra derecha: Mínimo con WayGass (más barata = más baja) */}
        <div
          className="absolute bottom-[14px] right-[40px] w-[62px]"
          style={{ height: `${minHeight}px`, transformStyle: 'preserve-3d' }}
        >
          {/* Cara frontal */}
          <div
            className="absolute inset-0 rounded-t-[4px] border border-emerald-300/40 flex flex-col items-center justify-center px-1"
            style={{
              transform: 'translateZ(0px)',
              background: 'linear-gradient(180deg, #10b981 0%, #065f46 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)'
            }}
          >
            <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-emerald-100/90">Mínimo</span>
            <span className="font-display text-[11px] font-medium text-white tabular-nums mt-0.5">
              {displayMin.toFixed(3)}€
            </span>
            <span className="text-[8px] text-emerald-100/80 mt-1">
              {(displayMin * displayTank).toFixed(0)}€ / dep.
            </span>
          </div>
          {/* Cara derecha (grosor real hacia atrás) */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-full h-full w-[22px] border border-emerald-300/20"
            style={{
              transformOrigin: 'left center',
              transform: 'rotateY(90deg)',
              background: 'linear-gradient(180deg, #059669 0%, #022c22 100%)'
            }}
          />
          {/* Tapa superior (cerrada al borde exacto) */}
          <div
            aria-hidden="true"
            className="absolute bottom-full inset-x-0 h-[22px] border border-emerald-200/45"
            style={{
              transformOrigin: 'bottom center',
              transform: 'rotateX(90deg)',
              background: '#34d399'
            }}
          />
        </div>

        {/* Badge 3D de coste medio sobre barra izquierda */}
        <div
          className="absolute left-[14px] top-[8px] px-2.5 py-1 rounded-full bg-white/95 dark:bg-[#161616]/90 border border-black/10 dark:border-white/20 whitespace-nowrap"
          style={{
            transform: 'translateZ(26px)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.16)'
          }}
        >
          <span className="font-mono text-[10px] font-medium text-slate-600 dark:text-[#c2c2c2] tabular-nums">
            {displayTank} L sin comparar
          </span>
        </div>

        {/* Badge 3D de ahorro real flotando sobre la barra verde (Mínimo) */}
        <div
          className="absolute right-[6px] top-[12px] px-3 py-1.5 rounded-full bg-[#161616]/90 backdrop-blur-md border border-emerald-400/45 flex items-center gap-1.5 whitespace-nowrap"
          style={{
            transform: 'translateZ(34px)',
            boxShadow: '0 10px 24px rgba(0,0,0,0.35)'
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="font-display text-[12px] font-medium text-white tabular-nums">
            Ahorras {perTank.toFixed(2).replace('.', ',')}€
          </span>
          <span className="text-[10px] text-emerald-300/90 tabular-nums">
            · ~{Math.round(perYear)}€/año
          </span>
        </div>
      </div>
    </div>
  );
}

export default function SavingsProModal({ isOpen, onClose, stats, tankSize, onOpenPro }) {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  if (!isOpen) return null;

  const perTank = stats?.maxSavings > 0 ? stats.maxSavings : 0;
  const perYear = perTank * 24;

  const perks = [
    {
      icon: 'fa-piggy-bank',
      title: 'Ahorro real en tiempo real',
      desc: `Desbloquea cuánto te ahorras en cada depósito (${tankSize || 50} L) y al año según tu zona.`
    },
    {
      icon: 'fa-bell',
      title: 'Alertas en tus favoritas',
      desc: 'Aviso automático cuando una gasolinera que sigues baje del precio que marques.'
    },
    {
      icon: 'fa-credit-card',
      title: 'Descuentos y cero anuncios',
      desc: 'Aplica tus tarjetas de fidelización (Waylet, Moeve/Cepsa) y navega sin publicidad.'
    }
  ];

  return (
    <div className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="w-full sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="bg-white/95 backdrop-blur-2xl dark:bg-[#161616]/95 text-slate-900 dark:text-[#ededed] rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 overflow-hidden relative border border-black/10 dark:border-[rgba(229,229,229,0.16)]">
          <div className="dimension-violet-line absolute top-0 inset-x-0" />
          <div className="w-9 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto -mt-1 mb-3 sm:hidden" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-4 right-4 w-8 h-8 rounded-full border border-black/10 dark:border-[rgba(229,229,229,0.14)] bg-black/[0.04] dark:bg-white/[0.06] text-slate-500 dark:text-[#c2c2c2] hover:text-slate-900 dark:hover:text-white flex items-center justify-center z-20 cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-xs"></i>
          </button>

          <SavingsCompare3D
            avgPrice={stats?.avg || 0}
            minPrice={stats?.min || 0}
            maxSavings={perTank}
            tankSize={tankSize || 50}
          />

          <div className="text-center mt-1 mb-4">
            <h3 className="font-display text-2xl font-medium tracking-[-0.03em] text-slate-900 dark:text-[#ededed]">
              {perYear >= 10
                ? `Podrías ahorrar ~${Math.round(perYear)} € al año`
                : 'Calcula tu ahorro real con Pro'}
            </h3>
            <p className="text-[13px] text-slate-500 dark:text-[#c2c2c2] mt-1.5 leading-relaxed">
              Comparando la gasolinera más barata de tu zona frente a la media.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 mb-5">
            {perks.map((p) => (
              <div
                key={p.title}
                className="flex items-start gap-3 p-3 rounded-[16px] bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.06] dark:border-[rgba(229,229,229,0.1)]"
              >
                <div className="w-8 h-8 rounded-[10px] bg-slate-900 dark:bg-white text-white dark:text-[#161616] flex items-center justify-center shrink-0 mt-0.5">
                  <i className={`fa-solid ${p.icon} text-xs`}></i>
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-slate-900 dark:text-[#ededed] leading-tight">{p.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-[#c2c2c2] mt-0.5 leading-snug">{p.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenPro) onOpenPro();
              }}
              className="w-full py-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#161616] font-medium text-[14px] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Ver WayGass Pro
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-full text-[13px] font-medium text-slate-500 dark:text-[#b2b2b2] hover:text-slate-900 dark:hover:text-[#ededed] cursor-pointer"
            >
              Ahora no
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
