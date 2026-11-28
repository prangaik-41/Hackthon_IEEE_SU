import Link from "next/link";
import { PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  await requireRole(ADMIN_ROLES, "/admin/audit");
  const { action = "" } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("audit_logs").select("id, actor_id, action, entity_type, entity_id, team_id, details, created_at").order("id", { ascending: false }).limit(300);
  const term = action.trim().replace(/[%,()]/g, "");
  if (term) q = q.ilike("action", `%${term}%`);
  const { data } = await q;
  const actorIds = [...new Set((data ?? []).map((d) => d.actor_id).filter(Boolean))] as string[];
  const { data: actors } = actorIds.length ? await supabase.from("users").select("id, email").in("id", actorIds) : { data: [] };
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Oversight" title="Audit log" description="Immutable record of membership changes, reviews, submissions, settings and administrative actions." />
      <form className="flex max-w-md gap-2" role="search">
        <label htmlFor="action" className="sr-only">Filter by action</label>
        <Input id="action" name="action" defaultValue={action} placeholder="Filter by action, e.g. member., verification., team.approve" />
        <Button type="submit" variant="outline">Filter</Button>
      </form>
      <Table>
        <thead><tr><Th>When</Th><Th>Actor</Th><Th>Action</Th><Th>Entity</Th><Th>Details</Th></tr></thead>
        <tbody>
          {(data ?? []).map((a) => (
            <tr key={a.id}>
              <Td className="text-xs whitespace-nowrap">{formatDateTime(a.created_at)}</Td>
              <Td className="text-xs">{actors?.find((x) => x.id === a.actor_id)?.email ?? (a.actor_id ? a.actor_id.slice(0, 8) : "system")}</Td>
              <Td className="text-sm font-medium">{a.action}</Td>
              <Td className="text-xs">{a.team_id ? <Link className="text-electric" href={`/admin/teams/${a.team_id}`}>{a.entity_type}</Link> : a.entity_type}</Td>
              <Td><code className="block max-w-md text-[11px] break-all text-muted">{JSON.stringify(a.details)}</code></Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
