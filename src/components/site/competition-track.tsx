"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, ClipboardCheck, Globe2, Presentation, Building2, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

export type TrackStage = { label: string; sub: string; date: string };
const ICONS = [ClipboardCheck, Globe2, Presentation, Building2, Trophy];

/** The competition progress line: Registration → Round 1 → Round 2 → Round 3 → Results. */
export function CompetitionTrack({ stages, current, dark = true, vertical = false, className }: { stages: TrackStage[]; current: number; dark?: boolean; vertical?: boolean; className?: string }) {
  // "md:" layout classes only apply in horizontal mode; a vertical track keeps the stacked layout at every width.
  const h = (cls: string) => (vertical ? "" : cls);
  const reduce = useReducedMotion();
  const pct = stages.length > 1 ? (Math.min(current, stages.length - 1) / (stages.length - 1)) * 100 : 0;
  return (
    <div className={cn("rounded-3xl p-5 sm:p-7", vertical && "xl:p-6", dark ? "glass text-white" : "border border-line bg-white text-ink shadow-sm", className)}>
      <div className={cn("flex flex-wrap items-center justify-between gap-2", vertical ? "mb-5" : "mb-6")}>
        <p className={cn("eyebrow", dark ? "text-flame" : "text-electric")}>Competition track</p>
        <p className={cn("text-xs", dark ? "text-slate-300" : "text-muted")}>
          Now: <span className={cn("font-semibold", dark ? "text-white" : "text-ink")}>{stages[current]?.label}</span>
        </p>
      </div>
      <ol className={cn("relative grid", vertical ? "gap-4 [@media(max-height:820px)]:gap-3" : "gap-5 md:grid-cols-5 md:gap-2")} aria-label="Competition stages">
        {/* horizontal line (desktop) */}
        <span className={cn("absolute top-6 right-[10%] left-[10%] hidden h-1 rounded-full", h("md:block"), dark ? "bg-white/12" : "bg-line")} aria-hidden>
          <motion.span
            className="absolute inset-y-0 left-0 rounded-full bg-flame shadow-[0_0_18px_rgba(247,148,29,0.8)]"
            initial={reduce ? { width: `${pct}%` } : { width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
          />
        </span>
        {/* vertical line (mobile) */}
        <span className={cn("absolute top-6 bottom-6 left-6 w-1 -translate-x-1/2 rounded-full", h("md:hidden"), dark ? "bg-white/12" : "bg-line")} aria-hidden>
          <span className="absolute inset-x-0 top-0 rounded-full bg-flame shadow-[0_0_14px_rgba(247,148,29,0.7)]" style={{ height: `${pct}%` }} />
        </span>
        {stages.map((s, i) => {
          const Icon = ICONS[i] ?? Trophy;
          const done = i < current;
          const live = i === current;
          return (
            <li key={s.label} className={cn("relative flex items-center gap-4", h("md:flex-col md:text-center"))} aria-current={live ? "step" : undefined}>
              <span className="relative grid size-12 shrink-0 place-items-center">
                {live ? <span className="animate-ping-slow absolute inset-0 rounded-full bg-flame/60" aria-hidden /> : null}
                <span
                  className={cn(
                    "relative grid size-12 place-items-center rounded-full border-2 transition",
                    done ? "border-flame bg-flame text-navy-950" : live ? "border-flame bg-navy-950 text-flame" : dark ? "border-white/25 bg-navy-950 text-slate-400" : "border-line bg-white text-muted",
                  )}
                >
                  {done ? <Check className="size-5" strokeWidth={3} /> : <Icon className="size-5" />}
                </span>
              </span>
              <span className="min-w-0">
                <span className={cn("block font-display text-sm font-bold", live ? "text-flame" : dark ? "text-white" : "text-ink")}>{s.label}</span>
                <span className={cn("block text-xs", dark ? "text-slate-300" : "text-muted")}>{s.sub}</span>
                <span className={cn("mt-0.5 block text-[11px] font-semibold tracking-wide uppercase", dark ? "text-slate-400" : "text-muted")}>
                  {done ? "Completed" : live ? "In progress" : s.date}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
