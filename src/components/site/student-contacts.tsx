import { Mail, MessageCircle, Phone } from "lucide-react";
import { cn, initials, telHref, whatsappHref } from "@/lib/utils";
import type { StudentContact } from "@/lib/types";

export function StudentContactCards({ contacts, className, compact = false }: { contacts: StudentContact[]; className?: string; compact?: boolean }) {
  if (!contacts.length) return null;
  return (
    <ul className={cn("grid gap-4", compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3", className)}>
      {contacts.map((c) => (
        <li key={c.name} className="card-hover flex flex-col rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="bg-ieee grid size-12 shrink-0 place-items-center rounded-full font-display text-sm font-bold text-white" aria-hidden>{initials(c.name)}</span>
            <div className="min-w-0">
              <p className="truncate font-display font-semibold text-ink">{c.name}</p>
              <p className="text-xs font-semibold tracking-wide text-accent uppercase">{c.role || "Student Member"}</p>
            </div>
          </div>
          <div className="mt-4 space-y-2 text-sm">
            {c.phone ? (
              <a href={telHref(c.phone)} className="flex items-center gap-2 text-ink hover:text-electric">
                <Phone className="size-4 shrink-0 text-electric" aria-hidden /> <span className="tabular-nums">{c.phone}</span>
              </a>
            ) : null}
            {c.email ? (
              <a href={`mailto:${c.email}`} className="flex min-w-0 items-center gap-2 text-ink hover:text-electric">
                <Mail className="size-4 shrink-0 text-electric" aria-hidden /> <span className="truncate">{c.email}</span>
              </a>
            ) : null}
          </div>
          {c.phone ? (
            <div className="mt-auto flex gap-2 pt-4">
              <a href={telHref(c.phone)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:border-electric hover:text-electric" aria-label={`Call ${c.name}`}>
                <Phone className="size-3.5" /> Call
              </a>
              <a href={whatsappHref(c.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700" aria-label={`WhatsApp ${c.name}`}>
                <MessageCircle className="size-3.5" /> WhatsApp
              </a>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
