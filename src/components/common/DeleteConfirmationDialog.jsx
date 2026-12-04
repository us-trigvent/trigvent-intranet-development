import { Loader2, Trash2, X } from "lucide-react";
import Button from "./Button";

export default function DeleteConfirmationDialog({
  open,
  onClose,
  onConfirm,
  icon: Icon = Trash2,
  iconClassName = "bg-danger-soft text-danger",
  title = "Delete record?",
  itemName = "",
  description = "",
  confirmLabel = "Delete",
  loadingLabel = "Deleting...",
  loading = false,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-dark/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirmation-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex justify-end px-5 pt-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={loading}
            aria-label="Close delete dialog"
            className="text-neutral-400 hover:bg-surface-subtle hover:text-brand-navy"
          >
            <X size={19} />
          </Button>
        </div>

        <div className="px-6 pb-6">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClassName}`}
          >
            <Icon size={23} />
          </div>
          <h2 id="delete-confirmation-title" className="mt-4 text-lg font-semibold text-brand-navy">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-neutral-500">
            {description ||
              `Are you sure you want to delete${itemName ? ` "${itemName}"` : " this record"}? This action cannot be undone.`}
          </p>

          <div className="mt-6 flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={onConfirm}
              disabled={loading}
              className="min-w-24"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? loadingLabel : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
