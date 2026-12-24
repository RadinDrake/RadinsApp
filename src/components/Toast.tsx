import { X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function Toast() {
  const { toast, dismissToast } = useAppStore();

  if (!toast) return null;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50">
      <div
        role="status"
        className="flex items-center gap-3 px-4 py-2.5 rounded-lg border shadow-lg text-xs font-medium"
        style={{
          backgroundColor: 'var(--win-bg-card)',
          borderColor: 'var(--win-border-strong)',
          color: 'var(--win-text-primary)',
        }}
      >
        <span>{toast.message}</span>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={toast.onAction}
            className="font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--win-accent)' }}
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="p-0.5 rounded hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
