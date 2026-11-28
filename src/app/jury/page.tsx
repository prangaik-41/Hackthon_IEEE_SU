import Link from "next/link";
import { Gavel } from "lucide-react";
import { EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth";
import { evaluationOf, getMyAssignments } from "@/lib/jury-data";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Jury portal" };

export default async function JuryHome() {
  const user = await requireRole(["jury"], "/jury");
  const rows = await getMyAssignments(user.id);
  const done = rows.filter((r) => evaluationOf(r)?.status === "submitted").length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Jury portal" title="Assigned projects" description="You can only access projects assigned to you. Other jury members' scores are confidential." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Assigned" value={rows.length} icon={Gavel} />
        <StatCard label="Submitted" value={done} tone="green" />
        <StatCard label="Remaining" value={rows.length - done} tone="amber" />
      </div>
      {rows.length === 0 ? <EmptyState icon={Gavel} title="No projects assigned yet" description="You will be notified by email when projects are assigned to you." /> : (
        <Table>
          <thead><tr><Th>Project</Th><Th>Round</Th><Th>Assigned</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {rows.map((r) => {
              const ev = evaluationOf(r);
              return (
                <tr key={r.id}>
                  <Td><p className="font-semibold">{r.project?.title}</p><p className="font-mono text-xs text-muted">{r.project?.submission_code} · {r.project?.team?.team_code}</p></Td>
                  <Td className="text-sm">{r.round?.name}</Td>
                  <Td className="text-sm whitespace-nowrap">{formatDateTime(r.assigned_at)}</Td>
                  <Td>{ev?.has_conflict ? <Badge tone="red">Conflict declared</Badge> : ev?.status === "submitted" ? <Badge tone="green">Submitted · {ev.weighted_score}</Badge> : ev ? <Badge tone="amber">Draft</Badge> : <Badge>Not started</Badge>}</Td>
                  <Td className="text-right"><Link href={`/jury/evaluate/${r.id}`} className="text-sm font-semibold text-electric">{ev?.status === "submitted" ? "View" : "Evaluate"}</Link></Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
