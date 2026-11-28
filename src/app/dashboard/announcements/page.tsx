import { Megaphone, Pin } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { getVisibleAnnouncements } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Announcements" };

export default async function DashboardAnnouncements() {
  const items = await getVisibleAnnouncements(100);
  return (
    <div>
      <PageHeader title="Announcements" description="Includes participant-only announcements." />
      {items.length === 0 ? <EmptyState icon={Megaphone} title="No announcements yet" /> : (
        <div className="space-y-4">
          {items.map((a) => (
            <article key={a.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {a.pinned ? <Badge tone="orange"><Pin className="size-3" /> Pinned</Badge> : null}
                <Badge tone="blue" dot={false}>{a.category.replace("_", " ")}</Badge>
                {a.audience !== "public" ? <Badge tone="violet" dot={false}>{a.audience}</Badge> : null}
                <span>{formatDateTime(a.publish_at)}</span>
              </div>
              <h2 className="mt-2 text-lg font-semibold">{a.title}</h2>
              <p className="prose-content mt-1 text-sm text-muted">{a.body}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
