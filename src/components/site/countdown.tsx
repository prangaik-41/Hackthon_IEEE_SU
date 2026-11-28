"use client";

import { useEffect, useState } from "react";

function diff(target: number) {
  const ms = Math.max(0, target - Date.now());
  return { days: Math.floor(ms / 86400000), hours: Math.floor((ms / 3600000) % 24), minutes: Math.floor((ms / 60000) % 60), seconds: Math.floor((ms / 1000) % 60), done: ms === 0 };
}

export function Countdown({ target, label }: { target: string; label: string }) {
  const t = new Date(target).getTime();
  const [mounted, setMounted] = useState(false);
  const [value, setValue] = useState(() => diff(t));
  useEffect(() => {
    setMounted(true);
    const id = setInterval(() => setValue(diff(t)), 1000);
    return () => clearInterval(id);
  }, [t]);
  if (!mounted) return <div className="h-[86px]" aria-hidden />;
  if (value.done) return <p className="font-display text-lg font-semibold text-cyan">The event is live.</p>;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">{label}</p>
      <div className="flex gap-2.5" role="timer" aria-live="off" aria-label={`${value.days} days ${value.hours} hours ${value.minutes} minutes remaining`}>
        {(["days", "hours", "minutes", "seconds"] as const).map((k) => (
          <div key={k} className="min-w-16 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-center backdrop-blur">
            <span className="block font-display text-2xl font-bold text-white tabular-nums">{String(value[k]).padStart(2, "0")}</span>
            <span className="text-[10px] tracking-widest text-slate-400 uppercase">{k}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
