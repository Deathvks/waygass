import React, { useEffect, useRef } from 'react';
import { Toaster } from 'sonner';

const supportsPopover = () =>
  typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';

export default function TopLayerToaster(props) {
  const hostRef = useRef(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !supportsPopover()) return;

    const promote = (force = false) => {
      try {
        const isOpen = el.matches(':popover-open');
        if (isOpen) {
          if (!force) return;
          el.hidePopover();
        }
        el.showPopover();
      } catch {
        // Ignore if element is detached or browser blocks popover transition
      }
    };

    const hasModalOpen = () => Boolean(document.querySelector('dialog[open]'));
    const hasActiveToast = () => Boolean(el.querySelector('[data-sonner-toast]'));

    // Keep container mounted in Top Layer when supported so toast animations start cleanly
    promote(false);

    const handleDialogOpen = () => {
      if (hasActiveToast()) {
        promote(true);
      }
    };

    const observer = new MutationObserver((mutations) => {
      if (!hasModalOpen()) return;
      const addedToast = mutations.some((m) =>
        Array.from(m.addedNodes).some(
          (node) =>
            node.nodeType === 1 &&
            (node.hasAttribute?.('data-sonner-toast') || node.querySelector?.('[data-sonner-toast]'))
        )
      );
      if (addedToast) {
        promote(true);
      }
    });

    observer.observe(el, { childList: true, subtree: true });
    window.addEventListener('wg-dialog-open', handleDialogOpen);

    return () => {
      observer.disconnect();
      window.removeEventListener('wg-dialog-open', handleDialogOpen);
      try {
        if (el.matches(':popover-open')) el.hidePopover();
      } catch {
        // Ignore
      }
    };
  }, []);

  return (
    <div ref={hostRef} popover="manual" className="wg-toaster-layer">
      <Toaster {...props} />
    </div>
  );
}
