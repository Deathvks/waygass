import React, { useEffect, useRef } from 'react';
import { Button } from 'glisse';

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
    let prev = start;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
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

      const ease = 1 - Math.exp(-(tgt.active ? 7.0 : 3.4) * dt);
      const alphaEase = 1 - Math.exp(-5.0 * dt);
      const glareEase = 1 - Math.exp(-8.5 * dt);

      cur.rx += (goalRx - cur.rx) * ease;
      cur.ry += (goalRy - cur.ry) * ease;
      cur.ty += (goalTy - cur.ty) * ease;
      cur.gAlpha += (goalAlpha - cur.gAlpha) * alphaEase;
      if (tgt.active) {
        cur.gx += (tgt.gx - cur.gx) * glareEase;
        cur.gy += (tgt.gy - cur.gy) * glareEase;
      }

      if (stageRef.current) {
        stageRef.current.style.transform = `perspective(950px) translate3d(0, ${cur.ty.toFixed(2)}px, 0) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      }
      if (glareRef.current) {
        glareRef.current.style.opacity = cur.gAlpha.toFixed(3);
        glareRef.current.style.transform = `translate3d(${((cur.gx - 50) * 2.2).toFixed(1)}px, ${((cur.gy - 50) * 1.6).toFixed(1)}px, 0)`;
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
  const avgFillCost = displayAvg * displayTank;
  const minFillCost = displayMin * displayTank;

  // Nivel visual de líquido dentro del depósito transparente (menor gasto = nivel más bajo y verde)
  const avgLiquidPct = 86;
  const minLiquidPct = Math.max(42, Math.min(76, Math.round((displayMin / displayAvg) * avgLiquidPct)));

  const renderTank = ({ label, price, fillCost, liquidPct, accent, sidePos }) => {
    const isEmerald = accent === 'emerald';
    const bodyGrad = isEmerald
      ? 'linear-gradient(160deg, #1b2824 0%, #0d1512 100%)'
      : 'linear-gradient(160deg, #272933 0%, #111218 100%)';
    const sideGrad = isEmerald
      ? 'linear-gradient(180deg, #0d3a2c 0%, #051812 100%)'
      : 'linear-gradient(180deg, #1a1c24 0%, #08090c 100%)';
    const topColor = isEmerald ? '#155440' : '#323542';
    const liquidGrad = isEmerald
      ? 'linear-gradient(180deg, #34d399 0%, #059669 100%)'
      : 'linear-gradient(180deg, #71717a 0%, #3f3f46 100%)';
    const borderCol = isEmerald ? 'border-emerald-400/45' : 'border-white/20';

    return (
      <div
        className={`absolute bottom-[14px] ${sidePos} w-[76px] h-[116px]`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Cuerpo frontal del surtidor con visor de combustible */}
        <div
          className={`absolute inset-0 rounded-[12px] border ${borderCol} p-2 flex flex-col justify-between overflow-hidden`}
          style={{
            transform: 'translateZ(0px)',
            background: bodyGrad,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)'
          }}
        >
          {/* Etiqueta + pantalla digital */}
          <div className="rounded-[7px] bg-black/65 border border-white/15 px-1.5 py-1 text-center">
            <div className={`font-mono text-[8px] uppercase tracking-[0.08em] ${isEmerald ? 'text-emerald-300' : 'text-white/55'}`}>
              {label}
            </div>
            <div className="font-display text-[12px] font-medium text-white tabular-nums leading-tight">
              {price.toFixed(3)}€
            </div>
          </div>

          {/* Visor de tanque con líquido 3D */}
          <div className="relative flex-1 my-1.5 rounded-[7px] bg-black/55 border border-white/15 overflow-hidden flex items-end">
            <div
              className="w-full relative transition-all duration-500"
              style={{ height: `${liquidPct}%`, background: liquidGrad }}
            >
              {/* Menisco / brillo superior del líquido */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[3px]"
                style={{ background: isEmerald ? 'rgba(167,243,208,0.85)' : 'rgba(228,228,231,0.55)' }}
              />
            </div>
            {/* Marcas de medida tipo depósito */}
            <div aria-hidden="true" className="absolute inset-y-1.5 right-1 flex flex-col justify-between pointer-events-none">
              <span className="w-1.5 h-px bg-white/35" />
              <span className="w-2.5 h-px bg-white/50" />
              <span className="w-1.5 h-px bg-white/35" />
            </div>
            {/* Coste del depósito centrado sobre el líquido */}
            <span className="absolute inset-x-0 bottom-1 text-center font-mono text-[9px] font-medium text-white drop-shadow tabular-nums">
              {fillCost.toFixed(0)}€
            </span>
          </div>
        </div>

        {/* Tapa superior tipo tapón / visera de surtidor */}
        <div
          aria-hidden="true"
          className={`absolute -top-[8px] left-1/2 -translate-x-1/2 w-[58px] h-[10px] rounded-t-[6px] border ${borderCol}`}
          style={{
            transform: 'translateZ(2px)',
            background: topColor,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28)'
          }}
        />

        {/* Cara derecha 3D cerrada */}
        <div
          aria-hidden="true"
          className={`absolute top-[4px] left-full h-[108px] w-[20px] rounded-r-[8px] border border-white/10`}
          style={{
            transformOrigin: 'left center',
            transform: 'rotateY(90deg)',
            background: sideGrad
          }}
        />

        {/* Manguera y boquilla lateral */}
        <svg
          aria-hidden="true"
          viewBox="0 0 28 76"
          className="absolute -right-[17px] bottom-[16px] w-[22px] h-[64px] pointer-events-none"
          style={{ transform: 'translateZ(3px)' }}
        >
          <path
            d="M 2 10 C 20 14, 22 50, 8 64 C 4 68, 2 64, 2 58"
            fill="none"
            stroke={isEmerald ? 'rgba(110,231,183,0.7)' : 'rgba(212,212,216,0.55)'}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="0" y="6" width="8" height="14" rx="2.5" fill={isEmerald ? '#6ee7b7' : '#d4d4d8'} />
        </svg>
      </div>
    );
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={resetTilt}
      className="relative w-full h-[214px] flex flex-col items-center justify-center select-none cursor-grab active:cursor-grabbing"
    >
      {/* Único badge superior limpio (cero colisiones) */}
      <div className="mb-3 px-3.5 py-1.5 rounded-full bg-[#161616] dark:bg-white text-white dark:text-[#161616] border border-black/10 dark:border-white/20 flex items-center gap-2 whitespace-nowrap z-20 shadow-md">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        <span className="font-display text-[12px] font-medium tabular-nums">
          Ahorras {perTank.toFixed(2).replace('.', ',')}€ / dep.
        </span>
        <span className="text-[11px] opacity-65 tabular-nums">
          · ~{Math.round(perYear)}€/año
        </span>
      </div>

      {/* Sombra de base pre-difuminada (sin filter: blur) */}
      <div
        aria-hidden="true"
        className="absolute bottom-2 w-[270px] h-9 rounded-full opacity-35 dark:opacity-70 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, rgba(10,10,14,0.6) 0%, rgba(10,10,14,0.2) 45%, transparent 72%)' }}
      />

      {/* Escena 3D de los 2 surtidores */}
      <div
        ref={stageRef}
        className="relative w-[264px] h-[146px] flex items-end justify-center"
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
          <div
            ref={glareRef}
            className="absolute -inset-[100%] pointer-events-none"
            style={{
              opacity: 0,
              background: 'radial-gradient(circle 160px at 50% 50%, rgba(255,255,255,0.22) 0%, rgba(16,185,129,0.16) 40%, transparent 72%)',
              willChange: 'transform, opacity'
            }}
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[14px] rounded-[12px]"
          style={{ transform: 'translateZ(-22px)', background: '#07080a' }}
        />

        {renderTank({
          label: 'Media',
          price: displayAvg,
          fillCost: avgFillCost,
          liquidPct: avgLiquidPct,
          accent: 'dark',
          sidePos: 'left-[24px]'
        })}

        {renderTank({
          label: 'Mínimo',
          price: displayMin,
          fillCost: minFillCost,
          liquidPct: minLiquidPct,
          accent: 'emerald',
          sidePos: 'right-[40px]'
        })}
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
    <div className="fixed inset-0 z-[110] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="w-full sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <div
          style={{ contain: 'layout paint', transform: 'translateZ(0)' }}
          className="bg-white dark:bg-[#16171c] text-slate-900 dark:text-[#f4f4f5] rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 overflow-hidden relative border border-black/10 dark:border-white/[0.1] shadow-2xl"
        >
          <div className="dimension-violet-line absolute top-0 inset-x-0" />
          <div className="w-9 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto -mt-1 mb-3 sm:hidden" />

          <div className="absolute top-4 right-4 z-20">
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
