import { PageHeader } from "@/components/ui/misc";
import { ContentEditor } from "@/components/admin/content-editor";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata = { title: "Previous events" };

export default async function AdminEvents() {
  await requireRole(ADMIN_ROLES, "/admin/events");
  const supabase = await createClient();
  const { data } = await supabase.from("past_events").select("*").order("sort_order");
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Previous events" description="Events of the IEEE Student Branch shown in the homepage slider, photo strip and /events page. Upload new photos to public/events/ or use https:// image URLs (e.g. from the Public assets storage bucket)." />
      <ContentEditor table="past_events" rows={(data ?? []) as never} />
    </div>
  );
}
