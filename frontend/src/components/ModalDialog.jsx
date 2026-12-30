import React, { useLayoutEffect, useRef } from 'react';

const supportsClosedBy = () =>
  typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

const isOutsideRect = (event, el) => {
  const rect = el.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
};

export default function ModalDialog({
  isOpen = true,
  onClose,
  labelledBy,
  ariaLabel,
  dismissable = true,
  backdrop = 'default',
  initialFocusRef,
  className = '',
  style,
  children,
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dismissableRef = useRef(dismissable);
  const closingFromCleanupRef = useRef(false);

  onCloseRef.current = onClose;
  dismissableRef.current = dismissable;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;

    closingFromCleanupRef.current = false;

    const handleCancel = (event) => {
      if (!dismissableRef.current) {
        event.preventDefault();
      }
    };

    const handleClose = () => {
      // Ignore stale queued 'close' events fired after React StrictMode remounts & re-opens the dialog
      if (dialog.open || closingFromCleanupRef.current) return;
      dialog.returnValue = '';
      if (onCloseRef.current) {
        onCloseRef.current();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    let cleanupFallback;
    if (!supportsClosedBy()) {
      let pressedOutside = false;
      const handlePointerDown = (event) => {
        pressedOutside = dismissableRef.current && isOutsideRect(event, dialog);
      };
      const handlePointerUp = (event) => {
        if (pressedOutside && dismissableRef.current && isOutsideRect(event, dialog)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      };
    }

    if (!dialog.open) {
      dialog.showModal();
      window.dispatchEvent(new Event('wg-dialog-open'));
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      }
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      if (cleanupFallback) cleanupFallback();
      if (dialog.open) {
        closingFromCleanupRef.current = true;
        dialog.close();
      }
    };
  }, [isOpen, initialFocusRef]);

  if (!isOpen) return null;

  const backdropClass =
    backdrop === 'deep'
      ? 'wg-dialog--deep'
      : backdrop === 'blur'
        ? 'wg-dialog--blur'
        : backdrop === 'slate'
          ? 'wg-dialog--slate'
          : '';

  return (
    <dialog
      ref={dialogRef}
      closedby={dismissable ? 'any' : 'none'}
      aria-labelledby={labelledBy || undefined}
      aria-label={!labelledBy ? ariaLabel : undefined}
      className={`wg-dialog ${backdropClass} ${className}`.trim()}
      style={style}
    >
      {children}
    </dialog>
  );
}
