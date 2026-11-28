"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { LinkedInIcon } from "@/components/brand-icons";
import { cn } from "@/lib/utils";
import type { PastEvent } from "@/lib/types";

/** Auto-advancing, swipeable slider of previous IEEE SB Sanjivani events. */
export function EventsCarousel({ events }: { events: PastEvent[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  const goTo = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const n = events.length;
    const target = ((i % n) + n) % n;
    const card = el.children[target] as HTMLElement | undefined;
    if (card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: reduce ? "auto" : "smooth" });
    setActive(target);
  }, [events.length, reduce]);

  useEffect(() => {
    if (paused || reduce || events.length < 2) return;
    const id = setInterval(() => goTo(active + 1), 5000);
    return () => clearInterval(id);
  }, [active, paused, reduce, goTo, events.length]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const children = [...el.children] as HTMLElement[];
      const left = el.scrollLeft + el.offsetLeft;
      let best = 0;
      children.forEach((c, i) => {
        if (Math.abs(c.offsetLeft - left) < Math.abs(children[best].offsetLeft - left)) best = i;
      });
      setActive(best);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  if (!events.length) return null;
  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label="Previous events"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div ref={track} className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2">
        {events.map((e, i) => (
          <article
            key={e.id}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${events.length}: ${e.title}`}
            className="group relative w-[86%] shrink-0 snap-start overflow-hidden rounded-3xl border border-white/10 bg-midnight sm:w-[62%] lg:w-[44%]"
          >
            <div className="relative aspect-[16/10] overflow-hidden">
              {e.cover_image ? (
                <Image src={e.cover_image} alt={`${e.title} — IEEE SB Sanjivani University`} fill sizes="(max-width: 640px) 86vw, (max-width: 1024px) 62vw, 44vw" className="object-cover transition duration-700 group-hover:scale-105" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/30 to-transparent" />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                {e.category ? <span className="rounded-full bg-flame px-3 py-1 text-[11px] font-bold tracking-wide text-navy-950 uppercase">{e.category}</span> : null}
                {e.mode ? <span className="glass rounded-full px-3 py-1 text-[11px] font-semibold text-white">{e.mode}</span> : null}
              </div>
            </div>
            <div className="relative -mt-16 p-5 sm:p-6">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5 text-flame" />{e.date_label}</span>
                {e.venue ? <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-flame" /><span className="line-clamp-1">{e.venue}</span></span> : null}
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-white">{e.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-300">{e.summary}</p>
              <div className="mt-4 flex items-center gap-4">
                <Link href={`/events#${e.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-flame hover:underline">Event details <ArrowRight className="size-4" /></Link>
                {e.source_url ? (
                  <a href={e.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white">
                    <LinkedInIcon className="size-3.5" /> View post
                  </a>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex gap-1.5" role="tablist" aria-label="Choose slide">
          {events.map((e, i) => (
            <button
              key={e.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Show ${e.title}`}
              onClick={() => goTo(i)}
              className={cn("h-2 rounded-full transition-all", i === active ? "w-8 bg-flame" : "w-2 bg-white/30 hover:bg-white/60")}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => goTo(active - 1)} aria-label="Previous event" className="grid size-11 place-items-center rounded-full border border-white/20 text-white transition hover:border-flame hover:text-flame"><ChevronLeft /></button>
          <button type="button" onClick={() => goTo(active + 1)} aria-label="Next event" className="grid size-11 place-items-center rounded-full bg-flame text-navy-950 transition hover:brightness-110"><ChevronRight /></button>
        </div>
      </div>
    </div>
  );
}
