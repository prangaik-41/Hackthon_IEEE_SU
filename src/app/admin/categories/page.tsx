import { PageHeader } from "@/components/ui/misc";
import { ContentEditor } from "@/components/admin/content-editor";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata = { title: "Domains" };

export default async function AdminCategories() {
  await requireRole(ADMIN_ROLES, "/admin/categories");
  const supabase = await createClient();
  const { data } = await supabase.from("competition_categories").select("*").order("sort_order");
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Competition domains" description="Create, edit, reorder, activate or deactivate competition domains. Until at least one domain is active, the public site shows a 'domains will be announced' placeholder." />
      <ContentEditor table="competition_categories" rows={(data ?? []) as never} />
    </div>
  );
}
