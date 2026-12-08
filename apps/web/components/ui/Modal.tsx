"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Native <dialog> gives focus trapping, Esc to close and a backdrop for free.
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  icon,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  icon?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 text-center">
        {icon && <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-gold-soft/60">{icon}</div>}
        <h2 id="confirm-title" className="text-xl font-semibold">
          {title}
        </h2>
        <div className="mt-2 text-ink/70">{children}</div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" autoFocus onClick={onClose} className="rounded-xl border border-ink/15 py-3 hover:bg-cream">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className="rounded-xl bg-ink py-3 text-gold-soft hover:bg-black">
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
