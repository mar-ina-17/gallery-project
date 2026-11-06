"use client";

import { X } from "lucide-react";
import { ReactNode, useEffect, useId, useRef } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  icon: ReactNode;
  tone?: "primary" | "error";
  busy: boolean;
  disabled?: boolean;
  error?: string | null;
  toast?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
};

export default function ConfirmDialog({
  open, title, description, confirmLabel, icon, tone = "primary", busy,
  disabled = false, error, toast, onConfirm, onClose, children,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="modal-box max-w-md border border-base-300 bg-base-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${tone === "error" ? "bg-error/10 text-error" : "bg-primary/10 text-primary"}`}>
            {icon}
          </div>
          <button type="button" className="btn btn-ghost btn-sm btn-circle" aria-label="Close dialog" onClick={onClose} disabled={busy}>
            <X size={18} />
          </button>
        </div>
        <h2 id={titleId} className="mt-5 text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-base-content/70">{description}</p>
        {children && <div className="mt-5">{children}</div>}
        {error && <p role="alert" className="alert alert-error mt-5 text-sm">{error}</p>}
        <div className="modal-action mt-7">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={`btn ${tone === "error" ? "btn-error" : "btn-primary"}`} onClick={onConfirm} disabled={busy || disabled}>
            {busy && <span className="loading loading-spinner loading-sm" />}
            {busy ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
      {toast}
    </dialog>
  );
}
