import Link from "next/link";
import { Download, Eye, EyeOff, Trophy } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { ProjectStatusBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Input, Select } from "@/components/ui/form";
import { Button, buttonClass } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getRounds, getSettings } from "@/lib/data";
import { ADMIN_ROLES } from "@/lib/constants";
import { deleteResultAction, publishResultsAction, shortlistAction, upsertResultAction } from "../actions";
import type { ProjectStatus } from "@/lib/types";

export const metadata = { title: "Rankings & results" };

type Ranking = { project_id: string; team_code: string; team_name: string; project_title: string; submission_code: string | null; category_title: string | null; project_status: ProjectStatus; average_score: number | null; evaluations_count: number; assigned_count: number; tie_break_1: number | null; overall_rank: number | null; category_rank: number | null };

export default async function ResultsAdmin({ searchParams }: { searchParams: Promise<{ round?: string; view?: string }> }) {
  await requireRole(ADMIN_ROLES, "/admin/results");
  const { round = "", view = "overall" } = await searchParams;
  const supabase = await createClient();
  const [rounds, settings, { data: rankings, error }, { data: results }] = await Promise.all([
    getRounds(), getSettings(),
    supabase.rpc("project_rankings", { p_round_id: /^[0-9a-f-]{36}$/.test(round) ? round : null }),
    supabase.from("results").select("project_id, position, award, is_published"),
  ]);
  const rows = (rankings ?? []) as Ranking[];
  const sorted = view === "category" ? [...rows].sort((a, b) => (a.category_title ?? "").localeCompare(b.category_title ?? "") || (a.category_rank ?? 1e9) - (b.category_rank ?? 1e9)) : rows;
  const resultFor = (id: string) => results?.find((r) => r.project_id === id);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Evaluation"
        title="Rankings & results"
        description="Weighted averages of submitted, conflict-free jury evaluations. Ties are broken by the configured criteria, then by earliest submission."
        actions={
          <>
            <a href="/api/admin/export/scores" className={buttonClass("outline", "sm")}><Download className="size-4" /> Jury scores</a>
            <a href="/api/admin/export/results" className={buttonClass("outline", "sm")}><Download className="size-4" /> Results</a>
            <ActionForm action={publishResultsAction} confirm={settings.results_published ? "Hide results from the public results page?" : "Publish the results publicly now? Teams will be notified."} showInlineError={false}>
              <input type="hidden" name="publish" value={String(!settings.results_published)} />
              <SubmitButton variant={settings.results_published ? "outline" : "accent"} size="sm">{settings.results_published ? <><EyeOff className="size-4" /> Unpublish results</> : <><Eye className="size-4" /> Publish results</>}</SubmitButton>
            </ActionForm>
          </>
        }
      />
      <Alert tone={settings.results_published ? "success" : "info"}>{settings.results_published ? "Results are publicly visible." : "Results are hidden from the public until you publish them."} <Link href="/admin/evaluation" className="font-semibold underline">Configure criteria & tie-breaks</Link></Alert>
      <form className="flex flex-wrap gap-2">
        <label htmlFor="round" className="sr-only">Round</label>
        <Select id="round" name="round" defaultValue={round} className="max-w-xs"><option value="">All rounds</option>{rounds.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
        <label htmlFor="view" className="sr-only">View</label>
        <Select id="view" name="view" defaultValue={view} className="max-w-xs"><option value="overall">Overall ranking</option><option value="category">Category-wise ranking</option></Select>
        <Button type="submit" variant="outline">Apply</Button>
      </form>
      {error ? <Alert tone="error">{error.message}</Alert> : sorted.length === 0 ? <EmptyState icon={Trophy} title="No submitted projects yet" /> : (
        <Table>
          <thead><tr><Th>{view === "category" ? "Cat. rank" : "Rank"}</Th><Th>Project / team</Th><Th>Category</Th><Th>Avg score</Th><Th>Evaluations</Th><Th>Status</Th><Th>Shortlist</Th><Th>Result entry</Th></tr></thead>
          <tbody>
            {sorted.map((r) => {
              const res = resultFor(r.project_id);
              return (
                <tr key={r.project_id}>
                  <Td className="font-display text-lg font-bold text-electric">{(view === "category" ? r.category_rank : r.overall_rank) ?? "—"}</Td>
                  <Td><Link href={`/admin/projects/${r.project_id}`} className="font-semibold hover:text-electric">{r.project_title}</Link><p className="text-xs text-muted">{r.team_name} · {r.team_code}</p></Td>
                  <Td className="text-sm">{r.category_title ?? "—"}</Td>
                  <Td className="font-semibold">{r.average_score ?? "—"}</Td>
                  <Td className="text-sm">{r.evaluations_count}/{r.assigned_count}</Td>
                  <Td><ProjectStatusBadge status={r.project_status} /></Td>
                  <Td>
                    <ActionForm action={shortlistAction} showInlineError={false} className="flex gap-1">
                      <input type="hidden" name="project_id" value={r.project_id} />
                      <label htmlFor={`st-${r.project_id}`} className="sr-only">Status</label>
                      <Select id={`st-${r.project_id}`} name="status" defaultValue={r.project_status} className="h-9 py-1 text-xs">
                        <option value="under_review">Under review</option><option value="shortlisted">Shortlisted</option><option value="not_shortlisted">Not shortlisted</option>
                        <option value="finalist">Finalist</option><option value="winner">Winner</option><option value="submitted">Submitted</option>
                      </Select>
                      <SubmitButton size="sm" variant="outline">Set</SubmitButton>
                    </ActionForm>
                  </Td>
                  <Td>
                    <ActionForm action={upsertResultAction} showInlineError={false} className="flex gap-1">
                      <input type="hidden" name="project_id" value={r.project_id} />
                      <input type="hidden" name="round_id" value={round} />
                      <label htmlFor={`pos-${r.project_id}`} className="sr-only">Position</label>
                      <Input id={`pos-${r.project_id}`} name="position" type="number" min={1} defaultValue={res?.position ?? ""} placeholder="#" className="h-9 w-16 py-1 text-xs" />
                      <label htmlFor={`aw-${r.project_id}`} className="sr-only">Award</label>
                      <Input id={`aw-${r.project_id}`} name="award" defaultValue={res?.award ?? ""} placeholder="Award / recognition" className="h-9 w-40 py-1 text-xs" />
                      <SubmitButton size="sm" variant="outline">Save</SubmitButton>
                    </ActionForm>
                    {res ? (
                      <ActionForm action={deleteResultAction} showInlineError={false} confirm="Remove this result entry?" confirmTone="danger">
                        <input type="hidden" name="project_id" value={r.project_id} />
                        <button type="submit" className="mt-1 text-xs text-red-600">Remove entry</button>
                      </ActionForm>
                    ) : null}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
