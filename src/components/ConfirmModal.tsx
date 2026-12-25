interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#13203A]">
        <h3
          id="confirm-modal-title"
          className="font-display text-lg font-semibold text-[#17243A] dark:text-white"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
          {message}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="focus-ring rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#17243A] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`focus-ring rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-60 ${
              destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#2256A5] hover:bg-[#1B478A] dark:bg-[#3776D3]'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
