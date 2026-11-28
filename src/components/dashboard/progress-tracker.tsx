import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProgressTracker({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-y-3" aria-label="Competition progress">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s} className="flex items-center" aria-current={active ? "step" : undefined}>
            <span className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm", done ? "bg-emerald-50 text-emerald-700" : active ? "bg-electric text-white shadow-md shadow-electric/30" : "bg-slate-100 text-muted")}>
              {done ? <Check className="size-3.5" /> : <span className="font-mono">{i + 1}</span>}
              {s}
            </span>
            {i < steps.length - 1 ? <span className={cn("mx-1.5 h-px w-4 sm:w-6", done ? "bg-emerald-400" : "bg-line")} aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
