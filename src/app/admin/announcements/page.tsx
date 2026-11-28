import { PageHeader } from "@/components/ui/misc";
import { ContentEditor } from "@/components/admin/content-editor";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata = { title: "Announcements" };

export default async function AdminAnnouncements() {
  await requireRole(ADMIN_ROLES, "/admin/announcements");
  const supabase = await createClient();
  const { data } = await supabase.from("announcements").select("*").order("publish_at", { ascending: false });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Communication" title="Announcements" description="Registration notices, deadline reminders, verification updates, shortlisting, final-round instructions and results. Set a future publish time to schedule an announcement." />
      <ContentEditor table="announcements" rows={(data ?? []) as never} description="Emails (if enabled) go out once, when the announcement is published and its publish time is reached." />
    </div>
  );
}
