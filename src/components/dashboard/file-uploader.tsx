"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn, formatBytes } from "@/lib/utils";
import type { ActionResult } from "@/lib/types";
import type { UploadTicket } from "@/app/dashboard/actions";

type Meta = { fileName: string; mime: string; size: number };

/**
 * Accessible uploader: validates type/size in the browser, obtains a short-lived signed
 * upload URL from the server, uploads directly to Supabase Storage, then asks the server
 * to verify the file's content signature and record it.
 */
export function FileUploader({
  label, accept, maxMb, prepare, finalize, disabled, help, compact = false,
}: {
  label: string; accept: string; maxMb: number; disabled?: boolean; help?: string; compact?: boolean;
  prepare: (meta: Meta) => Promise<ActionResult<UploadTicket>>;
  finalize: (meta: Meta & { path: string }) => Promise<ActionResult>;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const allowed = accept.split(",").map((s) => s.trim());

  async function handle(file: File) {
    setError(null);
    if (!allowed.includes(file.type)) return setError("This file type is not accepted.");
    if (file.size > maxMb * 1024 * 1024) return setError(`The file must be smaller than ${maxMb} MB.`);
    const meta = { fileName: file.name, mime: file.type, size: file.size };
    try {
      setBusy("Preparing secure upload…");
      const ticket = await prepare(meta);
      if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "Upload could not be prepared." : ticket.error);
      setBusy(`Uploading ${file.name} (${formatBytes(file.size)})…`);
      const supabase = createClient();
      const { error: upErr } = await supabase.storage.from(ticket.data.bucket).uploadToSignedUrl(ticket.data.path, ticket.data.token, file, { contentType: file.type });
      if (upErr) throw new Error("Upload failed. Check your connection and try again.");
      setBusy("Verifying file…");
      const done = await finalize({ ...meta, path: ticket.data.path });
      if (!done.ok) throw new Error(done.error);
      toast.success(done.message ?? "Uploaded.");
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-line bg-white transition hover:border-electric hover:bg-electric/[0.03] focus-within:border-electric",
          compact ? "px-4 py-3" : "flex-col justify-center px-6 py-8 text-center",
          (disabled || busy) && "pointer-events-none opacity-60",
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f && !disabled && !busy) void handle(f);
        }}
      >
        {busy ? <Loader2 className="size-6 animate-spin text-electric" /> : <UploadCloud className="size-6 text-electric" />}
        <span>
          <span className="block text-sm font-semibold text-ink">{busy ?? label}</span>
          {!busy ? <span className="block text-xs text-muted">{help ?? `Click or drop a file · max ${maxMb} MB`}</span> : null}
        </span>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          disabled={disabled || !!busy}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handle(f);
          }}
        />
      </label>
      {error ? <p id={`${id}-err`} role="alert" className="mt-2 text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  );
}
