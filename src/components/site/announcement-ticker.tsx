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
            item.tone === "registration-open" ? "bg-white/20 font-semibold text-white hover:bg-white/30" : "font-medium text-white/95 hover:text-white hover:underline",
          )}
        >
          <span className={cn("relative size-2 shrink-0 rounded-full", item.tone === "registration-open" ? "bg-emerald-300" : item.tone === "registration" ? "bg-amber-300" : item.tone === "announcement" ? "bg-flame" : "bg-white")} aria-hidden>
            {item.tone === "registration-open" ? <span className="absolute inset-0 animate-ping rounded-full bg-emerald-300" /> : null}
          </span>
          {item.text}
          {item.cta ? <span className="inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-[12px] font-bold text-electric">{item.cta} <ArrowRight className="size-3.5" /></span> : null}
        </Link>
        <span className="mx-5 size-1 rotate-45 bg-white/50" aria-hidden />
      </li>
    ));

  return (
    <div className="ticker-gradient shadow-[0_6px_20px_-12px_rgb(21_101_216/0.7)]" role="region" aria-label="Announcements">
      <div className="site-container flex h-10 items-stretch gap-3">
        <Link href="/announcements" className="my-1.5 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-bold tracking-wider text-electric uppercase shadow-sm">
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
