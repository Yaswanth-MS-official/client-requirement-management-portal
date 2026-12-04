import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel = 'Confirm',
  variant = 'danger',
  loading = false,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
    <div className="flex items-start gap-3">
      <div className="p-2.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 shrink-0">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
    </div>
    <div className="mt-6 flex items-center justify-end gap-3">
      <Button variant="outline" onClick={onClose} disabled={loading}>
        Cancel
      </Button>
      <Button variant={variant} onClick={onConfirm} loading={loading}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);
