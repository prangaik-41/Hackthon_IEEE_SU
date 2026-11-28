"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { buttonClass } from "./button";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/types";

export type FormAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

export function SubmitButton({
  children, pendingLabel = "Working…", variant = "primary", size = "md", className, disabled,
}: { children: React.ReactNode; pendingLabel?: string; variant?: Parameters<typeof buttonClass>[0]; size?: Parameters<typeof buttonClass>[1]; className?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} aria-busy={pending} className={buttonClass(variant, size, className)}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}

/**
 * Wraps a server action: shows success/error toasts, refreshes server data,
 * optionally asks for confirmation (accessible <dialog>) and redirects.
 */
export function ActionForm({
  action, children, className, confirm, confirmLabel = "Confirm", confirmTone = "primary", resetOnSuccess = false,
  redirectTo, onSuccess, showInlineError = true,
}: {
  action: FormAction; children: React.ReactNode; className?: string; confirm?: string; confirmLabel?: string;
  confirmTone?: "primary" | "danger"; resetOnSuccess?: boolean; redirectTo?: string; onSuccess?: (r: ActionResult) => void; showInlineError?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmed = useRef(false);
  const [lastState, setLastState] = useState<ActionResult | null>(null);

  useEffect(() => {
    if (!state || state === lastState) return;
    setLastState(state);
    if (state.ok) {
      if (state.message) toast.success(state.message);
      if (resetOnSuccess) formRef.current?.reset();
      onSuccess?.(state);
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    } else {
      toast.error(state.error);
    }
  }, [state, lastState, resetOnSuccess, redirectTo, router, onSuccess]);

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        className={className}
        onSubmit={(e) => {
          if (confirm && !confirmed.current) {
            e.preventDefault();
            dialogRef.current?.showModal();
          }
          confirmed.current = false;
        }}
      >
        {children}
        {showInlineError && state && !state.ok ? (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        ) : null}
      </form>
      {confirm ? (
        <dialog ref={dialogRef} className="m-auto w-[min(92vw,440px)] rounded-2xl border border-line p-0 shadow-2xl backdrop:bg-navy/60 backdrop:backdrop-blur-sm" aria-labelledby="confirm-title">
          <div className="p-6">
            <h2 id="confirm-title" className="font-display text-lg font-semibold text-ink">Please confirm</h2>
            <p className="mt-2 text-sm text-muted">{confirm}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className={buttonClass("outline", "sm")} onClick={() => dialogRef.current?.close()}>Cancel</button>
              <button
                type="button"
                className={cn(buttonClass(confirmTone === "danger" ? "danger" : "primary", "sm"))}
                onClick={() => {
                  dialogRef.current?.close();
                  confirmed.current = true;
                  formRef.current?.requestSubmit();
                }}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
