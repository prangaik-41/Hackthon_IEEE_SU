import { PageHero, Section } from "@/components/site/section";
import { EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { getVisibleAnnouncements } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";
import { Megaphone, Pin } from "lucide-react";

export const metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  const items = await getVisibleAnnouncements(50);
  return (
    <>
      <PageHero eyebrow="Updates" title="Announcements" description="Official updates from the organizing committee." />
      <Section>
        {items.length === 0 ? (
          <EmptyState icon={Megaphone} title="No announcements yet" description="Official announcements will appear here." />
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {items.map((a) => (
              <article id={a.id} key={a.id} className="rounded-2xl border border-line bg-white p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  {a.pinned ? <Badge tone="orange"><Pin className="size-3" /> Pinned</Badge> : null}
                  <Badge tone="blue" dot={false}>{a.category.replace("_", " ")}</Badge>
                  <span>{formatDateTime(a.publish_at)}</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold">{a.title}</h2>
                <p className="prose-content mt-2 text-sm leading-relaxed text-muted">{a.body}</p>
              </article>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
