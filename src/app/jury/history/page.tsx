import Link from "next/link";
import { ScrollText } from "lucide-react";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth";
import { evaluationOf, getMyAssignments } from "@/lib/jury-data";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Evaluation history" };

export default async function JuryHistory() {
  const user = await requireRole(["jury"], "/jury/history");
  const rows = (await getMyAssignments(user.id)).filter((r) => evaluationOf(r));
  return (
    <div className="space-y-6">
      <PageHeader title="Evaluation history" />
      {rows.length === 0 ? <EmptyState icon={ScrollText} title="No evaluations yet" /> : (
        <Table>
          <thead><tr><Th>Project</Th><Th>Round</Th><Th>Status</Th><Th>Weighted score</Th><Th>Last updated</Th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const ev = evaluationOf(r)!;
              return (
                <tr key={r.id}>
                  <Td><Link className="font-semibold text-electric" href={`/jury/evaluate/${r.id}`}>{r.project?.title}</Link></Td>
                  <Td className="text-sm">{r.round?.name}</Td>
                  <Td className="text-sm capitalize">{ev.has_conflict ? "conflict" : ev.status}</Td>
                  <Td className="font-semibold">{ev.weighted_score ?? "—"}</Td>
                  <Td className="text-sm">{formatDateTime(ev.submitted_at ?? ev.updated_at)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
