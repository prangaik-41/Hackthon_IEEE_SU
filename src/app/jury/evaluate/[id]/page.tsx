import { notFound } from "next/navigation";
import { ExternalLink, FileText } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { EvaluationForm } from "@/components/jury/evaluation-form";
import { requireRole } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { DEVELOPMENT_STAGES } from "@/lib/constants";
import { formatBytes } from "@/lib/utils";
import type { Project, ProjectFile } from "@/lib/types";

const SECTIONS: [keyof Project, string][] = [
  ["problem_statement", "Problem statement"], ["proposed_solution", "Proposed solution"], ["objectives", "Objectives"], ["innovation", "Innovation / novelty"],
  ["methodology", "Technical methodology"], ["hardware_components", "Hardware components"], ["software_components", "Software components"],
  ["expected_outcomes", "Expected outcomes"], ["applications", "Practical applications"], ["future_scope", "Future scope"],
];

export default async function EvaluatePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(["jury"], "/jury");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  // RLS: a jury member can only read their own assignments and assigned projects (Test 9).
  const { data: assignment } = await supabase.from("jury_assignments").select("id, project_id, round_id, round:competition_rounds(name)").eq("id", id).eq("jury_user_id", user.id).maybeSingle();
  if (!assignment) notFound();
  const [{ data: project }, { data: files }, { data: criteria }, { data: evaluation }, settings] = await Promise.all([
    supabase.from("projects").select("*, team:teams(id, team_code, name, college, department), category:competition_categories(title)").eq("id", assignment.project_id).maybeSingle(),
    supabase.from("project_files").select("*").eq("project_id", assignment.project_id).order("kind"),
    supabase.rpc("applicable_criteria", { p_round: assignment.round_id }),
    supabase.from("evaluations").select("*, evaluation_scores(criterion_id, score, comment)").eq("assignment_id", id).maybeSingle(),
    getSettings(),
  ]);
  if (!project) notFound();
  const p = project as Project & { team: { id: string; team_code: string; name: string; college: string; department: string } | null; category: { title: string } | null };

  let teamMembers: { name: string; role: string; department: string | null }[] = [];
  if (settings.jury_can_view_team_details && p.team) {
    const admin = createAdminClient();
    if (admin) {
      const { data: members } = await admin.from("team_members").select("user_id, role, slot").eq("team_id", p.team.id).order("slot");
      const ids = (members ?? []).map((m) => m.user_id);
      const { data: profiles } = ids.length ? await admin.from("participant_profiles").select("user_id, full_name, department").in("user_id", ids) : { data: [] };
      teamMembers = (members ?? []).map((m) => {
        const prof = profiles?.find((x) => x.user_id === m.user_id);
        return { name: prof?.full_name ?? "Member", role: m.role, department: prof?.department ?? null };
      });
    }
  }
  const ev = evaluation as null | { status: string; overall_comments: string | null; coi_declared_at: string | null; has_conflict: boolean; conflict_details: string | null; weighted_score: number | null; evaluation_scores: { criterion_id: string; score: number; comment: string | null }[] };
  const scoreMap = Object.fromEntries((ev?.evaluation_scores ?? []).map((s) => [s.criterion_id, { score: Number(s.score), comment: s.comment }]));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={`${(assignment.round as unknown as { name: string } | null)?.name ?? "Evaluation"} · ${p.submission_code}`} title={p.title} description={`Team ${p.team?.team_code}${settings.jury_can_view_team_details ? ` · ${p.team?.name} · ${p.team?.college}` : ""} · ${p.category?.title ?? "No category"}`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Abstract" description={`Stage: ${DEVELOPMENT_STAGES.find((s) => s.value === p.development_stage)?.label ?? "—"}`} />
            <CardBody className="space-y-4">
              <p className="prose-content text-sm leading-relaxed">{p.abstract}</p>
              {p.technologies.length ? <div className="flex flex-wrap gap-1.5">{p.technologies.map((t) => <Badge key={t} tone="blue" dot={false}>{t}</Badge>)}</div> : null}
              {SECTIONS.map(([k, label]) => p[k] ? <div key={k}><h3 className="text-sm font-semibold">{label}</h3><p className="prose-content text-sm text-muted">{String(p[k])}</p></div> : null)}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Supporting documents & links" />
            <CardBody className="space-y-2">
              {((files ?? []) as ProjectFile[]).map((f) => (
                <a key={f.id} href={`/api/files?bucket=project-files&path=${encodeURIComponent(f.storage_path)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 text-sm hover:border-electric">
                  <FileText className="size-4 text-electric" /><span className="w-24 text-xs font-semibold text-muted uppercase">{f.kind}</span><span className="flex-1 truncate">{f.file_name}</span><span className="text-xs text-muted">{formatBytes(f.size_bytes)}</span>
                </a>
              ))}
              <div className="flex flex-wrap gap-4 pt-2 text-sm">
                {p.video_url ? <a href={p.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-electric">Prototype demonstration <ExternalLink className="size-3.5" /></a> : null}
                {p.github_url ? <a href={p.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-electric">Repository <ExternalLink className="size-3.5" /></a> : null}
              </div>
            </CardBody>
          </Card>
          {teamMembers.length ? (
            <Card>
              <CardHeader title="Team" description="Shown because the organizers permit jury access to team details." />
              <CardBody><ul className="space-y-1 text-sm">{teamMembers.map((m) => <li key={m.name}>{m.name} <span className="text-muted">· {m.role} · {m.department}</span></li>)}</ul></CardBody>
            </Card>
          ) : null}
        </div>
        <div>
          {ev?.status === "submitted" ? <Alert tone="success" className="mb-4" title="Submitted">Weighted score {ev.weighted_score} / 100.</Alert> : null}
          <EvaluationForm
            assignmentId={id}
            criteria={((criteria ?? []) as { id: string; name: string; description: string | null; weight: number; max_score: number }[])}
            locked={ev?.status === "submitted"}
            initial={{ scores: scoreMap, comments: ev?.overall_comments ?? "", coiDeclared: !!ev?.coi_declared_at, hasConflict: !!ev?.has_conflict, conflictDetails: ev?.conflict_details ?? "" }}
          />
        </div>
      </div>
    </div>
  );
}
