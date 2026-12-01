import Link from "next/link";
import { Megaphone, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type TickerItem = { id: string; text: string; href: string; tone: "registration-open" | "registration" | "announcement" | "info"; cta?: string };

/**
 * Floating announcement line under the logo / navigation bar. Content is driven by
 * the admin: registration status (Event settings) and published announcements.
 */
export function AnnouncementTicker({ items }: { items: TickerItem[] }) {
  if (!items.length) return null;
  const renderItems = (hidden: boolean) =>
    items.map((item) => (
      <li key={`${item.id}-${hidden ? "b" : "a"}`} className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
        <Link
          href={item.href}
          tabIndex={hidden ? -1 : undefined}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] whitespace-nowrap transition",
            item.tone === "registration-open" ? "bg-emerald-400/15 font-semibold text-emerald-300 hover:bg-emerald-400/25" : "text-slate-200 hover:text-flame",
          )}
        >
          <span className={cn("relative size-2 shrink-0 rounded-full", item.tone === "registration-open" ? "bg-emerald-400" : item.tone === "registration" ? "bg-amber-400" : item.tone === "announcement" ? "bg-flame" : "bg-cyan")} aria-hidden>
            {item.tone === "registration-open" ? <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400" /> : null}
          </span>
          {item.text}
          {item.cta ? <span className="inline-flex items-center gap-0.5 font-semibold text-flame">{item.cta} <ArrowRight className="size-3.5" /></span> : null}
        </Link>
        <span className="mx-4 size-1 rotate-45 bg-white/25" aria-hidden />
      </li>
    ));

  return (
    <div className="border-b border-white/10 bg-navy-950/95 backdrop-blur" role="region" aria-label="Announcements">
      <div className="mx-auto flex h-9 max-w-7xl items-stretch gap-3 px-4 sm:px-6 lg:px-8 2xl:max-w-[87.5rem]">
        <Link href="/announcements" className="bg-flame my-1 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold tracking-wider text-navy-950 uppercase shadow-[0_0_18px_rgba(247,148,29,0.45)]">
          <Megaphone className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Announcements</span>
          <span className="sr-only sm:hidden">Announcements</span>
        </Link>
        <div className="group marquee-mask relative flex min-w-0 flex-1 items-center overflow-hidden">
          <ul className="flex w-max animate-[marquee_45s_linear_infinite] items-center group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none">
            {renderItems(false)}
            {renderItems(true)}
          </ul>
        </div>
      </div>
    </div>
  );
}
