import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileText } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { ProjectStatusBadge } from "@/components/ui/status";
import { Badge } from "@/components/ui/badge";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Checkbox, Field, Select, Textarea } from "@/components/ui/form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getRounds } from "@/lib/data";
import { ADMIN_ROLES, DEVELOPMENT_STAGES, PROJECT_STATUS } from "@/lib/constants";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { assignJuryAction, reopenEvaluationAction, unassignJuryAction, updateProjectAdminAction } from "../../actions";
import type { Project, ProjectFile } from "@/lib/types";

const SECTIONS: [keyof Project, string][] = [
  ["problem_statement", "Problem statement"], ["proposed_solution", "Proposed solution"], ["abstract", "Abstract"], ["objectives", "Objectives"],
  ["innovation", "Innovation / novelty"], ["methodology", "Technical methodology"], ["hardware_components", "Hardware components"],
  ["software_components", "Software components"], ["expected_outcomes", "Expected outcomes"], ["applications", "Practical applications"], ["future_scope", "Future scope"],
];

export default async function AdminProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(ADMIN_ROLES, "/admin/projects");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: project }, { data: files }, { data: versions }, { data: assignments }, { data: jury }, rounds, { data: criteria }] = await Promise.all([
    supabase.from("projects").select("*, team:teams(id, team_code, name, college), category:competition_categories(title)").eq("id", id).maybeSingle(),
    supabase.from("project_files").select("*").eq("project_id", id).order("created_at"),
    supabase.from("project_submissions").select("id, version, submitted_at").eq("project_id", id).order("version", { ascending: false }),
    supabase.from("jury_assignments").select("id, round_id, jury_user_id, assigned_at, evaluations(id, status, weighted_score, has_conflict, conflict_details, overall_comments, submitted_at, evaluation_scores(criterion_id, score, comment))").eq("project_id", id),
    supabase.from("jury_members").select("user_id, display_name, organization, is_active").eq("is_active", true).order("display_name"),
    getRounds(),
    supabase.from("evaluation_criteria").select("id, name, max_score").eq("is_active", true).order("sort_order"),
  ]);
  if (!project) notFound();
  const p = project as Project & { team: { id: string; team_code: string; name: string; college: string } | null; category: { title: string } | null };
  type Ev = { id: string; status: string; weighted_score: number | null; has_conflict: boolean; conflict_details: string | null; overall_comments: string | null; submitted_at: string | null; evaluation_scores: { criterion_id: string; score: number; comment: string | null }[] };
  const asg = (assignments ?? []) as unknown as { id: string; round_id: string; jury_user_id: string; assigned_at: string; evaluations: Ev[] | Ev | null }[];
  const juryName = (uid: string) => jury?.find((j) => j.user_id === uid)?.display_name ?? "Jury member";
  const submitted = asg.map((a) => (Array.isArray(a.evaluations) ? a.evaluations[0] : a.evaluations)).filter((e): e is Ev => !!e && e.status === "submitted" && !e.has_conflict);
  const avg = submitted.length ? submitted.reduce((s, e) => s + Number(e.weighted_score ?? 0), 0) / submitted.length : null;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={p.submission_code ?? "Draft"} title={p.title || "Untitled draft"} description={`${p.team?.name} (${p.team?.team_code}) · ${p.category?.title ?? "No category"}`} actions={<><ProjectStatusBadge status={p.status} />{p.team ? <Link href={`/admin/teams/${p.team.id}`} className="text-sm font-semibold text-electric">Team</Link> : null}</>} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Project details" description={`Stage: ${DEVELOPMENT_STAGES.find((s) => s.value === p.development_stage)?.label ?? "—"} · Version ${p.current_version} · last submitted ${formatDateTime(p.last_submitted_at)}`} />
            <CardBody className="space-y-4">
              {p.technologies.length ? <div className="flex flex-wrap gap-1.5">{p.technologies.map((t) => <Badge key={t} tone="blue" dot={false}>{t}</Badge>)}</div> : null}
              {SECTIONS.map(([k, label]) => p[k] ? <div key={k}><h3 className="text-sm font-semibold">{label}</h3><p className="prose-content text-sm text-muted">{String(p[k])}</p></div> : null)}
              <div className="flex flex-wrap gap-4 text-sm">
                {p.video_url ? <a href={p.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-electric">Prototype video <ExternalLink className="size-3.5" /></a> : null}
                {p.github_url ? <a href={p.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-electric">Repository <ExternalLink className="size-3.5" /></a> : null}
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Documents" />
            <CardBody className="space-y-2">
              {((files ?? []) as ProjectFile[]).map((f) => (
                <a key={f.id} href={`/api/files?bucket=project-files&path=${encodeURIComponent(f.storage_path)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 text-sm hover:border-electric">
                  <FileText className="size-4 text-electric" /><span className="w-24 text-xs font-semibold text-muted uppercase">{f.kind}</span><span className="flex-1 truncate">{f.file_name}</span><span className="text-xs text-muted">{formatBytes(f.size_bytes)}</span>
                </a>
              ))}
              {!files?.length ? <p className="text-sm text-muted">No documents.</p> : null}
              {versions?.length ? <p className="pt-2 text-xs text-muted">Versions: {versions.map((v) => `v${v.version} (${formatDateTime(v.submitted_at)})`).join(" · ")}</p> : null}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Jury evaluations" description={avg !== null ? `Average weighted score ${avg.toFixed(2)} / 100 from ${submitted.length} evaluation(s)` : "No submitted evaluations yet."} />
            <CardBody>
              <Table>
                <thead><tr><Th>Jury</Th><Th>Round</Th><Th>Status</Th>{(criteria ?? []).map((c) => <Th key={c.id} className="text-center">{c.name.split(" ")[0]}</Th>)}<Th>Weighted</Th><Th /></tr></thead>
                <tbody>
                  {asg.map((a) => {
                    const ev = Array.isArray(a.evaluations) ? a.evaluations[0] : a.evaluations;
                    return (
                      <tr key={a.id}>
                        <Td className="text-sm font-medium">{juryName(a.jury_user_id)}</Td>
                        <Td className="text-sm">{rounds.find((r) => r.id === a.round_id)?.name}</Td>
                        <Td>{ev?.has_conflict ? <Badge tone="red">Conflict</Badge> : ev?.status === "submitted" ? <Badge tone="green">Submitted</Badge> : ev ? <Badge tone="amber">Draft</Badge> : <Badge>Not started</Badge>}</Td>
                        {(criteria ?? []).map((c) => <Td key={c.id} className="text-center text-sm">{ev?.evaluation_scores.find((s) => s.criterion_id === c.id)?.score ?? "—"}</Td>)}
                        <Td className="font-semibold">{ev?.weighted_score ?? "—"}</Td>
                        <Td className="text-right">
                          {ev?.status === "submitted" ? (
                            <ActionForm action={reopenEvaluationAction} confirm="Reopen this evaluation so the jury member can edit it?" showInlineError={false}>
                              <input type="hidden" name="evaluation_id" value={ev.id} />
                              <SubmitButton variant="ghost" size="sm">Reopen</SubmitButton>
                            </ActionForm>
                          ) : (
                            <ActionForm action={unassignJuryAction} confirm="Remove this assignment?" confirmTone="danger" showInlineError={false}>
                              <input type="hidden" name="assignment_id" value={a.id} />
                              <SubmitButton variant="ghost" size="sm">Unassign</SubmitButton>
                            </ActionForm>
                          )}
                        </Td>
                      </tr>
                    );
                  })}
                  {!asg.length ? <tr><Td colSpan={6} className="text-sm text-muted">No jury assigned.</Td></tr> : null}
                </tbody>
              </Table>
              {asg.some((a) => { const ev = Array.isArray(a.evaluations) ? a.evaluations[0] : a.evaluations; return ev?.overall_comments; }) ? (
                <div className="mt-4 space-y-2">
                  {asg.map((a) => { const ev = Array.isArray(a.evaluations) ? a.evaluations[0] : a.evaluations; return ev?.overall_comments || ev?.conflict_details ? <p key={a.id} className="text-sm"><span className="font-semibold">{juryName(a.jury_user_id)}:</span> <span className="text-muted">{ev?.conflict_details ? `Conflict — ${ev.conflict_details}` : ev?.overall_comments}</span></p> : null; })}
                </div>
              ) : null}
            </CardBody>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Status & shortlisting" />
            <CardBody>
              <ActionForm action={updateProjectAdminAction} className="space-y-4">
                <input type="hidden" name="project_id" value={p.id} />
                <Field label="Project status" htmlFor="status" required>
                  <Select id="status" name="status" defaultValue={p.status}>{Object.entries(PROJECT_STATUS).map(([k, v]) => <option key={k} value={k} disabled={k === "draft" && p.status !== "draft"}>{v.label}</option>)}</Select>
                </Field>
                <Field label="Note to team" htmlFor="status_note"><Textarea id="status_note" name="status_note" defaultValue={p.status_note ?? ""} rows={2} /></Field>
                <SubmitButton size="sm">Update status</SubmitButton>
              </ActionForm>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Assign jury" />
            <CardBody>
              <ActionForm action={assignJuryAction} className="space-y-4" resetOnSuccess>
                <input type="hidden" name="project_id" value={p.id} />
                <Field label="Jury member" htmlFor="jury_user_id" required>
                  <Select id="jury_user_id" name="jury_user_id" required defaultValue=""><option value="">Select</option>{(jury ?? []).map((j) => <option key={j.user_id} value={j.user_id}>{j.display_name}{j.organization ? ` — ${j.organization}` : ""}</option>)}</Select>
                </Field>
                <Field label="Round" htmlFor="round_id" required>
                  <Select id="round_id" name="round_id" required>{rounds.filter((r) => r.is_active).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
                </Field>
                <SubmitButton size="sm" disabled={p.status === "draft"}>Assign</SubmitButton>
              </ActionForm>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Public showcase" description="Only projects explicitly approved here appear publicly." />
            <CardBody>
              <ActionForm action={updateProjectAdminAction} className="space-y-4">
                <input type="hidden" name="project_id" value={p.id} />
                <input type="hidden" name="_public" value="1" />
                <Checkbox id="is_public" name="is_public" defaultChecked={p.is_public} label="Display in the public innovation showcase" />
                <Field label="Public summary" htmlFor="public_summary" hint="Defaults to the abstract if empty."><Textarea id="public_summary" name="public_summary" defaultValue={p.public_summary ?? ""} rows={3} /></Field>
                <SubmitButton size="sm">Save showcase settings</SubmitButton>
              </ActionForm>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Submission edit permission" description="Allow the team to edit and resubmit despite deadline or lock." />
            <CardBody>
              <ActionForm action={updateProjectAdminAction} className="space-y-3">
                <input type="hidden" name="project_id" value={p.id} />
                <input type="hidden" name="_unlock" value="1" />
                <Checkbox id="edit_unlocked" name="edit_unlocked" defaultChecked={p.edit_unlocked} label="Edits unlocked for this team" />
                <SubmitButton size="sm" variant="outline">Save permission</SubmitButton>
              </ActionForm>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
