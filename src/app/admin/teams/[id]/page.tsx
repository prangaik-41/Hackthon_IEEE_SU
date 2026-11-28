import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, Lock, Unlock, UserMinus, XCircle } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { InvitationStatusBadge, ProjectStatusBadge, TeamStatusBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { MemberVerificationTable } from "@/components/dashboard/member-table";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { INVITATION_COLUMNS, loadTeamMembers } from "@/lib/data";
import { ADMIN_ROLES } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { adminRemoveMemberAction, reviewTeamAction, setMemberChangesAction } from "../../actions";
import type { Eligibility, Invitation, Project, Team } from "@/lib/types";

export default async function AdminTeamDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(ADMIN_ROLES, "/admin/teams");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: team }, members, { data: invitations }, { data: project }, { data: eligibility }, { data: audit }] = await Promise.all([
    supabase.from("teams").select("*, category:competition_categories(title)").eq("id", id).maybeSingle(),
    loadTeamMembers(id),
    supabase.from("team_invitations").select(INVITATION_COLUMNS).eq("team_id", id).order("created_at", { ascending: false }),
    supabase.from("projects").select("*").eq("team_id", id).maybeSingle(),
    supabase.rpc("team_eligibility", { p_team: id }),
    supabase.from("audit_logs").select("id, action, details, created_at, actor_id").eq("team_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  if (!team) notFound();
  const t = team as Team & { category: { title: string } | null };
  const e = eligibility as Eligibility;
  const p = project as Project | null;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t.team_code} title={t.name} description={`${t.category?.title ?? "No category"} · ${t.college} · ${t.department} · ${t.academic_year}`} actions={<TeamStatusBadge status={t.status} />} />
      {t.review_note ? <Alert tone="info" title="Last review note">{t.review_note} <span className="text-xs">({formatDateTime(t.reviewed_at)})</span></Alert> : null}
      <Card>
        <CardHeader title="Members & verification" description="Open a member to view documents and review history." />
        <CardBody>
          <MemberVerificationTable
            members={members}
            invitations={(invitations as Invitation[]) ?? []}
            actions={(slot, m) => m ? (
              <div className="flex justify-end gap-2">
                <Link href={`/admin/verification/${m.user_id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-electric">Review <ExternalLink className="size-3.5" /></Link>
                {m.role !== "leader" ? (
                  <ActionForm action={adminRemoveMemberAction} confirm="Remove this member from the team (administrator override)? This is audited." confirmTone="danger" confirmLabel="Remove" showInlineError={false}>
                    <input type="hidden" name="team_id" value={t.id} />
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <SubmitButton variant="ghost" size="sm"><UserMinus className="size-4" /></SubmitButton>
                  </ActionForm>
                ) : null}
              </div>
            ) : null}
          />
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            {members.map((m) => (
              <div key={m.user_id} className="rounded-xl bg-light p-3">
                <dt className="font-semibold">{m.profile?.full_name}</dt>
                <dd className="text-xs text-muted">{m.profile?.enrollment_no} · {m.profile?.mobile} · {m.profile?.department} · {m.profile?.academic_year}</dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Eligibility" />
          <CardBody>
            <p className="flex items-center gap-2 text-sm font-semibold">{e?.eligible ? <CheckCircle2 className="size-5 text-emerald-500" /> : <XCircle className="size-5 text-red-500" />}{e?.eligible ? "Meets all registration requirements" : "Not eligible yet"}</p>
            {e?.issues?.length ? <ul className="mt-2 list-disc pl-5 text-sm text-muted">{e.issues.map((i) => <li key={i}>{i}</li>)}</ul> : null}
            <ActionForm action={setMemberChangesAction} className="mt-5" showInlineError={false}>
              <input type="hidden" name="team_id" value={t.id} />
              <input type="hidden" name="unlocked" value={String(!t.member_changes_unlocked)} />
              <SubmitButton variant="outline" size="sm">{t.member_changes_unlocked ? <><Lock className="size-4" /> Re-lock member changes</> : <><Unlock className="size-4" /> Authorize member changes</>}</SubmitButton>
              <p className="mt-1 text-xs text-muted">{t.member_changes_unlocked ? "The leader may change members despite deadlines/submission." : "Normal deadline rules apply."}</p>
            </ActionForm>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Review registration" description="Approval requires a submitted registration that still meets all eligibility rules." />
          <CardBody>
            <ActionForm action={reviewTeamAction} className="space-y-4" confirm="Apply this review decision? Team members will be notified by email.">
              <input type="hidden" name="team_id" value={t.id} />
              <Field label="Decision" htmlFor="action" required>
                <Select id="action" name="action" required defaultValue="approve">
                  <option value="approve">Approve</option>
                  <option value="request_correction">Request correction</option>
                  <option value="reject">Reject</option>
                  <option value="reopen">Reopen (return to verification workflow)</option>
                </Select>
              </Field>
              <Field label="Note to the team" htmlFor="note" hint="Required for rejection and correction requests."><Textarea id="note" name="note" maxLength={1000} /></Field>
              <SubmitButton pendingLabel="Saving…">Submit decision</SubmitButton>
            </ActionForm>
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title="Project" />
        <CardBody>
          {p ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-semibold">{p.title || "Untitled draft"}</p><p className="text-xs text-muted">{p.submission_code ?? "Not submitted"} · v{p.current_version}</p></div>
              <div className="flex items-center gap-3"><ProjectStatusBadge status={p.status} /><Link href={`/admin/projects/${p.id}`} className="text-sm font-semibold text-electric">Open project</Link></div>
            </div>
          ) : <p className="text-sm text-muted">No project yet.</p>}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Invitations" />
        <CardBody>
          <Table>
            <thead><tr><Th>Slot</Th><Th>Invitee</Th><Th>Status</Th><Th>Sent</Th><Th>Responded</Th></tr></thead>
            <tbody>
              {((invitations as Invitation[]) ?? []).map((i) => (
                <tr key={i.id}><Td>{i.slot}</Td><Td>{i.full_name}<p className="text-xs text-muted">{i.email}</p></Td><Td><InvitationStatusBadge status={i.status} /></Td><Td className="text-sm">{formatDateTime(i.last_sent_at)} ({i.sent_count}×)</Td><Td className="text-sm">{i.responded_at ? formatDateTime(i.responded_at) : "—"}{i.response_note ? <p className="text-xs text-muted">{i.response_note}</p> : null}</Td></tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Audit trail" />
        <CardBody>
          <Table>
            <thead><tr><Th>When</Th><Th>Action</Th><Th>Details</Th></tr></thead>
            <tbody>
              {(audit ?? []).map((a) => (
                <tr key={a.id}><Td className="whitespace-nowrap text-sm">{formatDateTime(a.created_at)}</Td><Td className="font-medium">{a.action}</Td><Td><code className="text-xs break-all text-muted">{JSON.stringify(a.details)}</code></Td></tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
