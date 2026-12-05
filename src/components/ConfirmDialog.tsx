import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export type ConfirmDialogVariant = 'danger' | 'warning' | 'info';

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
}

interface ConfirmDialogProps extends ConfirmDialogOptions {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title = '확인',
  message,
  confirmLabel = '확인',
  cancelLabel = '취소',
  variant = 'warning',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const iconStyle =
    variant === 'danger'
      ? 'bg-error/12 text-error border-error/30'
      : variant === 'info'
        ? 'bg-primary-cyan/12 text-primary-cyan border-primary-cyan/30'
        : 'bg-amber-500/12 text-amber-500 border-amber-500/30';

  const confirmBtnStyle =
    variant === 'danger'
      ? 'bg-error hover:bg-error/90 text-white shadow-sm'
      : 'bg-primary-cyan hover:bg-primary-cyan/90 text-white shadow-sm';

  return createPortal(
    <div
      className="admin-modal-overlay z-[1250]!"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="glass-card admin-modal-content max-w-[400px]! w-[92%] text-center relative border! border-glass-border! shadow-glass"
      >
        <div
          className={`mx-auto mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${iconStyle}`}
        >
          {variant === 'danger' ? (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
            </svg>
          ) : variant === 'info' ? (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          ) : (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          )}
        </div>

        <h3
          id="confirm-dialog-title"
          className="m-0 mb-2 text-base font-extrabold text-main tracking-tight"
        >
          {title}
        </h3>
        <p
          id="confirm-dialog-message"
          className="m-0 mb-5 text-xs sm:text-sm text-muted leading-relaxed whitespace-pre-wrap"
        >
          {message}
        </p>

        <div className="flex gap-2.5 w-full">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border border-glass-border bg-surface hover:bg-surface-hover text-main text-xs sm:text-sm font-bold cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 px-4 py-2.5 rounded-xl border-none text-xs sm:text-sm font-bold cursor-pointer transition-all ${confirmBtnStyle}`}
            autoFocus
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
