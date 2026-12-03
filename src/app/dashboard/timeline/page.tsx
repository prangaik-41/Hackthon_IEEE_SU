import { PageHeader } from "@/components/ui/misc";
import { resolveTimeline } from "@/components/site/home-sections";
import { getSettings, getTimeline } from "@/lib/data";
import { formatRange, formatWhen, cn } from "@/lib/utils";

export const metadata = { title: "Competition Timeline" };

export default async function DashboardTimeline() {
  const [settings, events] = await Promise.all([getSettings(), getTimeline()]);
  const items = resolveTimeline(events, settings);
  const now = Date.now();
  return (
    <div>
      <PageHeader title="Competition Timeline" description="All times in Indian Standard Time." />
      <ol className="relative space-y-4 border-l-2 border-line pl-6">
        {items.map((e) => {
          const past = e.starts_at && new Date(e.ends_at ?? e.starts_at).getTime() < now;
          return (
            <li key={e.id} className="relative">
              <span className={cn("absolute top-5 -left-[33px] size-4 rounded-full border-4 border-white", past ? "bg-emerald-500" : e.starts_at ? "bg-electric" : "bg-slate-300")} aria-hidden />
              <div className="rounded-2xl border border-line bg-white p-4">
                <p className="text-xs font-semibold text-electric uppercase">{e.starts_at ? (e.ends_at ? formatRange(e.starts_at, e.ends_at) : formatWhen(e.starts_at)) : "To be announced"}{past ? " · completed" : ""}</p>
                <p className="font-semibold">{e.title}</p>
                {e.description ? <p className="text-sm text-muted">{e.description}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
