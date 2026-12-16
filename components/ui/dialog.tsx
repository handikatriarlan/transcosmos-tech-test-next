"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
        dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className={cn(
        "m-auto max-h-[min(90dvh,48rem)] w-[min(calc(100vw-2rem),32rem)] overflow-hidden rounded-sheet border border-line bg-surface p-0 text-ink shadow-overlay backdrop:bg-ink/50 open:flex open:flex-col",
        size === "lg" && "w-[min(calc(100vw-2rem),40rem)]",
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 id={titleId} className="text-base font-semibold tracking-[-0.01em] text-ink">
            {title}
          </h2>
          {description && (
            <div id={descriptionId} className="text-sm leading-relaxed text-muted">
              {description}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-canvas-deep hover:text-ink"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      {children && (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      )}
      {footer && (
        <div className="flex flex-col-reverse gap-2 border-t border-line bg-surface-muted/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          {footer}
        </div>
      )}
    </dialog>
  );
}
