import Link from "next/link";
import { ExternalLink, FileText, Lock, Send, Trash2, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { ProjectStatusBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { ProjectFileUploader } from "@/components/dashboard/uploaders";
import { requireUser } from "@/lib/auth";
import { getCategories, getMyTeamContext, getSettings } from "@/lib/data";
import { DEVELOPMENT_STAGES, FILE_KINDS } from "@/lib/constants";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { deleteProjectFileAction, saveProjectAction, submitProjectAction } from "../actions";

export const metadata = { title: "Project Registration" };

const TEXT_FIELDS: { name: string; label: string; required?: boolean; rows?: number; hint?: string }[] = [
  { name: "problem_statement", label: "Problem statement", required: true, rows: 4 },
  { name: "proposed_solution", label: "Proposed solution", required: true, rows: 4 },
  { name: "abstract", label: "Project abstract", required: true, rows: 5, hint: "Max ~300 words. Shown to the jury and, if approved, in the public showcase." },
  { name: "objectives", label: "Objectives", rows: 3 },
  { name: "innovation", label: "Innovation / novelty", rows: 3 },
  { name: "methodology", label: "Technical methodology", required: true, rows: 4 },
  { name: "hardware_components", label: "Hardware components", rows: 3 },
  { name: "software_components", label: "Software components", rows: 3 },
  { name: "expected_outcomes", label: "Expected outcomes", rows: 3 },
  { name: "applications", label: "Practical applications", rows: 3 },
  { name: "future_scope", label: "Future scope", rows: 3 },
];

export default async function ProjectPage() {
  const user = await requireUser("/dashboard/project");
  const ctx = await getMyTeamContext(user.id);
  if (!ctx) {
    return (
      <div>
        <PageHeader title="Project Registration" />
        <EmptyState icon={Users} title="Join a team first" description="A project must be associated with one valid registered team." action={<Link href="/dashboard" className={buttonClass("primary")}>Go to overview</Link>} />
      </div>
    );
  }
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const { team, project, files } = ctx;
  const canEditRole = ctx.role === "leader" || !settings.leader_only_project_submission;
  const deadlinePassed = settings.project_submission_deadline ? new Date(settings.project_submission_deadline).getTime() < Date.now() : false;
  const lockedByStatus = project ? !(project.status === "draft" || (project.status === "submitted" && settings.allow_resubmission)) : false;
  const editable = canEditRole && team.status !== "rejected" && (project?.edit_unlocked || (!deadlinePassed && !lockedByStatus));
  const teamReady = settings.require_team_approval_for_project ? team.status === "approved" : ["registration_submitted", "approved"].includes(team.status);
  const v = (k: string) => ((project as unknown as Record<string, unknown>)?.[k] as string) ?? "";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Team ${team.team_code}`}
        title="Project Registration"
        description={settings.project_submission_deadline ? `Submission deadline: ${formatDateTime(settings.project_submission_deadline)}` : "The submission deadline will be announced."}
        actions={project ? <ProjectStatusBadge status={project.status} /> : undefined}
      />
      {!canEditRole ? <Alert tone="info" title="View only">Only the Team Leader can edit and submit the project. You can review everything here.</Alert> : null}
      {!teamReady ? (
        <Alert tone="warning" title="Project submission unlocks after team registration">
          You can save drafts now. Final submission requires a {settings.require_team_approval_for_project ? "team registration approved by the organizers" : "submitted, fully verified four-member team registration"}.
        </Alert>
      ) : null}
      {project?.status_note ? <Alert tone="info" title="Note from the organizers">{project.status_note}</Alert> : null}
      {deadlinePassed && !project?.edit_unlocked ? <Alert tone="error" title="Deadline passed"><Lock className="mr-1 inline size-4" />The project can no longer be edited.</Alert> : null}

      <Card>
        <CardHeader title="Project information" description="Save your draft at any time. Fields marked * are required for submission." />
        <CardBody>
          <ActionForm action={saveProjectAction} className="space-y-5">
            <input type="hidden" name="team_id" value={team.id} />
            <fieldset disabled={!editable} className="grid gap-5 sm:grid-cols-2 disabled:opacity-80">
              <Field label="Project title" htmlFor="title" required className="sm:col-span-2"><Input id="title" name="title" defaultValue={v("title")} maxLength={150} /></Field>
              <Field label="Project category" htmlFor="category_id" required={categories.length > 0}>
                <Select id="category_id" name="category_id" defaultValue={project?.category_id ?? team.category_id ?? ""}>
                  <option value="">Select</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </Select>
              </Field>
              <Field label="Project development stage" htmlFor="development_stage" required>
                <Select id="development_stage" name="development_stage" defaultValue={v("development_stage")}>
                  <option value="">Select</option>
                  {DEVELOPMENT_STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </Field>
              {TEXT_FIELDS.map((f) => (
                <Field key={f.name} label={f.label} htmlFor={f.name} required={f.required} hint={f.hint} className="sm:col-span-2">
                  <Textarea id={f.name} name={f.name} rows={f.rows} defaultValue={v(f.name)} maxLength={5000} />
                </Field>
              ))}
              <Field label="Technologies used" htmlFor="technologies" hint="Comma-separated, e.g. ESP32, Python, TensorFlow Lite" className="sm:col-span-2">
                <Input id="technologies" name="technologies" defaultValue={project?.technologies.join(", ") ?? ""} />
              </Field>
              <Field label="Prototype demonstration video link" htmlFor="video_url"><Input id="video_url" name="video_url" type="url" placeholder="https://" defaultValue={v("video_url")} /></Field>
              <Field label="GitHub repository" htmlFor="github_url"><Input id="github_url" name="github_url" type="url" placeholder="https://github.com/…" defaultValue={v("github_url")} /></Field>
            </fieldset>
            {editable ? <SubmitButton pendingLabel="Saving draft…">Save draft</SubmitButton> : null}
          </ActionForm>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Supporting documents" description={`Accepted formats are validated on upload. Max ${settings.max_project_file_mb} MB per file.`} />
        <CardBody>
          {!project ? (
            <p className="text-sm text-muted">Save the project draft first to enable document uploads.</p>
          ) : (
            <div className="space-y-6">
              {(Object.entries(FILE_KINDS) as [keyof typeof FILE_KINDS, (typeof FILE_KINDS)[keyof typeof FILE_KINDS]][]).map(([kind, meta]) => {
                const list = files.filter((f) => f.kind === kind);
                const required = settings.required_project_files.includes(kind);
                return (
                  <div key={kind} className="grid gap-3 border-b border-line pb-6 last:border-0 last:pb-0 md:grid-cols-[220px_1fr]">
                    <div>
                      <p className="font-semibold text-ink">{meta.label}</p>
                      <p className="text-xs text-muted">{required ? "Required" : "Optional"}{["image", "additional"].includes(kind) ? " · multiple allowed" : " · replaces previous"}</p>
                    </div>
                    <div className="space-y-2">
                      {list.map((f) => (
                        <div key={f.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 text-sm">
                          <FileText className="size-4 text-electric" />
                          <a href={`/api/files?bucket=project-files&path=${encodeURIComponent(f.storage_path)}`} target="_blank" rel="noopener noreferrer" className="flex-1 truncate font-medium hover:text-electric">{f.file_name}</a>
                          <span className="text-xs text-muted">{formatBytes(f.size_bytes)}</span>
                          {editable ? (
                            <ActionForm action={deleteProjectFileAction} confirm={`Remove ${f.file_name}?`} confirmLabel="Remove" confirmTone="danger" showInlineError={false}>
                              <input type="hidden" name="file_id" value={f.id} />
                              <button type="submit" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${f.file_name}`}><Trash2 className="size-4" /></button>
                            </ActionForm>
                          ) : null}
                        </div>
                      ))}
                      {editable ? (
                        <ProjectFileUploader teamId={team.id} projectId={project.id} kind={kind} label={list.length && !["image", "additional"].includes(kind) ? "Replace file" : "Upload file"} accept={meta.accept} maxMb={settings.max_project_file_mb} />
                      ) : list.length === 0 ? <p className="text-sm text-muted">No file uploaded.</p> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {project && canEditRole ? (
        <Card>
          <CardHeader title={project.status === "draft" ? "Submit project" : "Resubmit project"} description={project.status === "draft" ? "Submission records a timestamped version and generates your Project Submission ID." : settings.allow_resubmission ? "Resubmission creates a new version. Previous versions remain in the history." : "Resubmission is disabled by the organizers."} />
          <CardBody className="flex flex-wrap items-center gap-4">
            <ActionForm action={submitProjectAction} confirm="Submit the project now? A new version will be recorded with a timestamp." confirmLabel="Submit project">
              <input type="hidden" name="project_id" value={project.id} />
              <SubmitButton variant="accent" disabled={!editable || !teamReady} pendingLabel="Submitting…"><Send className="size-4" /> {project.status === "draft" ? "Submit project" : "Submit new version"}</SubmitButton>
            </ActionForm>
            {project.submission_code ? (
              <Link href="/dashboard/project/submission" className="inline-flex items-center gap-1 text-sm font-semibold text-electric">View submission {project.submission_code} <ExternalLink className="size-3.5" /></Link>
            ) : null}
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
