import { PageHeader } from "@/components/ui/misc";
import { ContentEditor } from "@/components/admin/content-editor";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata = { title: "Timeline, process & FAQ" };

export default async function AdminContent() {
  await requireRole(ADMIN_ROLES, "/admin/content");
  const supabase = await createClient();
  const [{ data: timeline }, { data: steps }, { data: faqs }] = await Promise.all([
    supabase.from("timeline_events").select("*").order("sort_order"),
    supabase.from("process_steps").select("*").order("step_no"),
    supabase.from("faqs").select("*").order("sort_order"),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Timeline, process & FAQ" description="Public content shown on the homepage and information pages." />
      <ContentEditor table="timeline_events" rows={(timeline ?? []) as never} description="Empty dates fall back to the matching deadline in Event settings, otherwise 'To be announced'." />
      <ContentEditor table="process_steps" rows={(steps ?? []) as never} />
      <ContentEditor table="faqs" rows={(faqs ?? []) as never} />
    </div>
  );
}
