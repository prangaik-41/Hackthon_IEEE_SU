import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { DocumentBadge, EmailBadge, InstitutionBadge } from "@/components/ui/status";
import { Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DOCUMENT_STATUS, STAFF_ROLES } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { DocumentStatus } from "@/lib/types";

export const metadata = { title: "Verification queue" };

export default async function VerificationQueue({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireRole(STAFF_ROLES, "/admin/verification");
  const { status = "pending" } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("verification_documents").select("id, user_id, file_name, document_type, status, uploaded_at, reviewed_at").order("uploaded_at", { ascending: status === "pending" }).limit(200);
  if (status && status in DOCUMENT_STATUS) q = q.eq("status", status);
  const { data: docs } = await q;
  const ids = [...new Set((docs ?? []).map((d) => d.user_id))];
  const [{ data: profiles }, { data: users }, { data: verifs }, { data: members }] = ids.length
    ? await Promise.all([
        supabase.from("participant_profiles").select("user_id, full_name, college, enrollment_no").in("user_id", ids),
        supabase.from("users").select("id, email").in("id", ids),
        supabase.from("participant_verifications").select("user_id, email_status, institution_status").in("user_id", ids),
        supabase.from("team_members").select("user_id, team:teams(team_code, name)").in("user_id", ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Verification" title="Institutional verification queue" description="Review uploaded student identity documents. Email verification is shown separately and never implies institutional approval." />
      <form className="flex max-w-md gap-2">
        <label htmlFor="status" className="sr-only">Document status</label>
        <Select id="status" name="status" defaultValue={status}>
          <option value="">All documents</option>
          {Object.entries(DOCUMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <Button type="submit" variant="outline">Filter</Button>
      </form>
      {!docs?.length ? <EmptyState icon={ShieldCheck} title="Queue is empty" description="No documents match this filter." /> : (
        <Table>
          <thead><tr><Th>Participant</Th><Th>Team</Th><Th>Document</Th><Th>Uploaded</Th><Th>Email</Th><Th>Institution</Th><Th>Document status</Th><Th /></tr></thead>
          <tbody>
            {docs.map((d) => {
              const p = profiles?.find((x) => x.user_id === d.user_id);
              const u = users?.find((x) => x.id === d.user_id);
              const v = verifs?.find((x) => x.user_id === d.user_id);
              const m = members?.find((x) => x.user_id === d.user_id) as { team: { team_code: string; name: string } | null } | undefined;
              return (
                <tr key={d.id}>
                  <Td><p className="font-semibold">{p?.full_name ?? "—"}</p><p className="text-xs text-muted">{u?.email}</p><p className="text-xs text-muted">{p?.enrollment_no} · {p?.college}</p></Td>
                  <Td className="text-sm">{m?.team ? <>{m.team.name}<p className="font-mono text-xs text-muted">{m.team.team_code}</p></> : <span className="text-muted">No team</span>}</Td>
                  <Td className="text-sm">{d.file_name}<p className="text-xs text-muted">{d.document_type.replace(/_/g, " ")}</p></Td>
                  <Td className="text-sm whitespace-nowrap">{formatDateTime(d.uploaded_at)}</Td>
                  <Td><EmailBadge verified={v?.email_status === "verified"} /></Td>
                  <Td><InstitutionBadge status={v?.institution_status} /></Td>
                  <Td><DocumentBadge status={d.status as DocumentStatus} /></Td>
                  <Td><Link href={`/admin/verification/${d.user_id}`} className="text-sm font-semibold text-electric">Review</Link></Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
