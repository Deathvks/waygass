import React, { useEffect, useState } from 'react';
import WayGassLogo from './WayGassLogo';

const DISMISS_KEY = 'waygass_pwa_dismissed_at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

function wasRecentlyDismissed() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    return Date.now() - Number(raw) < DISMISS_TTL_MS;
  } catch (_) {
    return false;
  }
}

export default function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Sync mobile status bar theme-color dynamically with light/dark mode
  useEffect(() => {
    const applyThemeColor = () => {
      const isDark = document.documentElement.classList.contains('dark');
      const color = isDark ? '#0b0c10' : '#f5f5f7';
      let metas = document.querySelectorAll('meta[name="theme-color"]');
      if (metas.length === 0) {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = color;
        document.head.appendChild(meta);
        return;
      }
      metas.forEach((m) => {
        if (!m.hasAttribute('media')) {
          m.setAttribute('content', color);
        }
      });
      const existingDynamic = document.querySelector('meta[name="theme-color"]:not([media])');
      if (!existingDynamic) {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = color;
        document.head.appendChild(meta);
      }
    };

    applyThemeColor();
    const obs = new MutationObserver(applyThemeColor);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // Offline / online indicator
  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  // Install prompt (Android / Chrome / Edge + iOS Safari fallback)
  useEffect(() => {
    if (isStandaloneMode() || wasRecentlyDismissed()) return undefined;

    let timer = 0;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      timer = window.setTimeout(() => setShowBanner(true), 4000);
    };

    const onAppInstalled = () => {
      setShowBanner(false);
      setShowIosTip(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    if (isIosSafari()) {
      timer = window.setTimeout(() => setShowIosTip(true), 4500);
    }

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (_) {}
    setShowBanner(false);
    setShowIosTip(false);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome !== 'accepted') {
        handleDismiss();
      } else {
        setShowBanner(false);
      }
    } catch (_) {
      setShowBanner(false);
    } finally {
      setDeferredPrompt(null);
    }
  };

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[120] px-3.5 py-1.5 rounded-full bg-[#16171c]/95 text-white border border-amber-400/30 shadow-xl flex items-center gap-2 text-[11.5px] font-medium whitespace-nowrap"
          style={{ top: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
        >
          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
          <span>Sin conexión · datos guardados</span>
        </div>
      )}

      {(showBanner || showIosTip) && (
        <div
          className="fixed inset-x-3 sm:inset-x-auto sm:right-4 bottom-[86px] lg:bottom-4 z-[90] sm:max-w-[330px] rounded-[20px] p-3 bg-white/94 dark:bg-[#16171e]/94 border border-black/10 dark:border-white/[0.14] shadow-[0_18px_38px_-14px_rgba(0,0,0,0.35)] flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-200"
          style={{
            backdropFilter: 'blur(14px) saturate(160%)',
            WebkitBackdropFilter: 'blur(14px) saturate(160%)',
          }}
        >
          <WayGassLogo className="w-10 h-10 shrink-0 rounded-[11px] shadow-sm" />

          <div className="flex-1 min-w-0">
            <div className="font-display text-[13px] font-semibold text-slate-900 dark:text-white leading-snug">
              Instalar WayGass
            </div>
            {showBanner ? (
              <p className="text-[11px] text-slate-500 dark:text-[#9ca0ad] leading-snug">
                Acceso directo y precios sin esperar.
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 dark:text-[#9ca0ad] leading-snug">
                Pulsa <i className="fa-solid fa-arrow-up-from-bracket text-[10px] mx-0.5 text-slate-700 dark:text-white" aria-hidden="true"></i> y <strong>Añadir a inicio</strong>.
              </p>
            )}
          </div>

          {showBanner && (
            <button
              type="button"
              onClick={handleInstall}
              className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-[#111217] text-[11.5px] font-semibold hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer"
            >
              Instalar
            </button>
          )}

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Cerrar aviso de instalación"
            className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-xs" aria-hidden="true"></i>
          </button>
        </div>
      )}
    </>
  );
}
