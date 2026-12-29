import React from 'react';
import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  children,
}) {
  const btnClass =
    variant === 'success' ? 'btn-success' : variant === 'primary' ? 'btn-primary' : 'btn-danger';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            variant === 'success'
              ? 'bg-emerald-50 text-emerald-600'
              : variant === 'primary'
              ? 'bg-indigo-50 text-indigo-600'
              : 'bg-rose-50 text-rose-600'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button type="button" onClick={onClose} className="btn-secondary" disabled={loading}>
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} className={btnClass} disabled={loading}>
          {loading ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
