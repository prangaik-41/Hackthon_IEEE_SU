import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const TZ = "Asia/Kolkata";

export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return "To be announced";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

export function formatDateTime(value: string | null | undefined): string {
  return formatDate(value, true);
}

function istClock(value: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}

/** Date for whole-day events (midnight IST), date + time otherwise — e.g. "18 Dec 2026, 11:59 pm". */
export function formatWhen(value: string | null | undefined): string {
  if (!value) return "To be announced";
  return istClock(value) === "00:00" ? formatDate(value) : formatDateTime(value);
}

/** Compact IST date range: "5 – 18 Dec 2026", "30 Dec 2026 – 2 Jan 2027" or a single date. */
export function formatRange(start: string | null | undefined, end?: string | null): string {
  if (!start) return "To be announced";
  if (!end) return formatDate(start);
  const parts = (v: string) => {
    const p = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).formatToParts(new Date(v));
    const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
    return { day: get("day"), month: get("month"), year: get("year") };
  };
  const a = parts(start);
  const b = parts(end);
  if (a.year === b.year && a.month === b.month) return a.day === b.day ? formatDate(start) : `${a.day} – ${b.day} ${b.month} ${b.year}`;
  if (a.year === b.year) return `${a.day} ${a.month} – ${b.day} ${b.month} ${b.year}`;
  return `${formatDate(start)} – ${formatDate(end)}`;
}

/** Converts an ISO timestamp to the value of an <input type="datetime-local"> in IST. */
export function toLocalInput(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  const ist = new Date(d.getTime() + 330 * 60000);
  return ist.toISOString().slice(0, 16);
}

/** Parses a datetime-local value entered in IST to an ISO string (or null). */
export function fromLocalInput(value: FormDataEntryValue | null): string | null {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) return null;
  const d = new Date(`${v}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name: string | null | undefined): string {
  return (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function str(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function bool(form: FormData, key: string): boolean {
  const v = form.get(key);
  return v === "on" || v === "true" || v === "1";
}

export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, user.length - 2))}@${domain}`;
}

/** Digits-only phone for tel: links (keeps a leading +). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** WhatsApp click-to-chat link (international digits, no +). */
export function whatsappHref(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}
