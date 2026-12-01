import Link from "next/link";
import { ArrowRight, CalendarClock, ClipboardList, Megaphone, ShieldCheck, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/ui/misc";
import { ProjectStatusBadge, TeamStatusBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button";
import { ProgressTracker } from "@/components/dashboard/progress-tracker";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getMyTeamContext, getSettings, getVisibleAnnouncements, registrationState } from "@/lib/data";
import { TEAM_STATUS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/utils";
import { declineInvitationAction } from "./actions";

type PendingInvite = { invitation_id: string; team_name: string; team_code: string; leader_name: string; slot: number; expires_at: string };

export default async function DashboardOverview() {
  const user = await requireUser();
  const [ctx, settings, announcements] = await Promise.all([getMyTeamContext(user.id), getSettings(), getVisibleAnnouncements(4)]);
  const supabase = await createClient();
  const name = user.account.full_name?.split(" ")[0] ?? "Innovator";

  const deadlines = ([
    ["Registration closes", settings.registration_closes_at],
    ["Member change deadline", settings.member_change_deadline],
    ["Verification deadline", settings.verification_deadline],
    ["Project submission deadline", settings.project_submission_deadline],
    ["Event", settings.event_date],
  ] as [string, string | null][]).filter(([, d]) => d && new Date(d).getTime() > Date.now()).sort((a, b) => new Date(a[1]!).getTime() - new Date(b[1]!).getTime());

  if (!ctx) {
    const { data: invites } = await supabase.rpc("my_pending_invitations");
    const pending = (invites as PendingInvite[]) ?? [];
    const reg = registrationState(settings);
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Overview" title={`Welcome, ${name}`} description="You are not part of a team yet. Create a team as Team Leader or accept an invitation from your Team Leader." />
        {pending.length ? (
          <Card>
            <CardHeader title="Team invitations for you" description="Review the team details before accepting. You can belong to only one team." />
            <CardBody className="space-y-3">
              {pending.map((p) => (
                <div key={p.invitation_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
                  <div>
                    <p className="font-semibold">{p.team_name} <span className="font-mono text-xs text-muted">{p.team_code}</span></p>
                    <p className="text-sm text-muted">Invited by {p.leader_name} as Member {p.slot} · expires {formatDateTime(p.expires_at)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/invite/review/${p.invitation_id}`} className={buttonClass("primary", "sm")}>Review &amp; accept</Link>
                    <ActionForm action={declineInvitationAction} confirm={`Decline the invitation to join ${p.team_name}?`} confirmLabel="Decline" confirmTone="danger" showInlineError={false}>
                      <input type="hidden" name="invitation_id" value={p.invitation_id} />
                      <SubmitButton variant="outline" size="sm">Decline</SubmitButton>
                    </ActionForm>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}
        <EmptyState
          icon={Users}
          title={reg.open ? "Create your team (2–4 innovators)" : reg.label}
          description={reg.open ? "As Team Leader you will invite one to three members, each of whom must accept and verify individually." : "Team registration is not open right now. You will be notified when it opens."}
          action={reg.open ? <Link href="/dashboard/team/create" className={buttonClass("accent")}>Create a team <ArrowRight className="size-4" /></Link> : null}
        />
      </div>
    );
  }

  const { team, members, project, eligibility } = ctx;
  const verifiedCount = members.filter((m) => m.verification?.email_status === "verified" && (!settings.require_institutional_verification || m.verification?.institution_status === "approved")).length;
  const stage =
    ["draft", "invitation_pending", "awaiting_member_confirmation"].includes(team.status) ? (members.length === 1 && team.status === "draft" ? 0 : 1)
    : ["verification_pending", "partially_verified", "fully_verified", "requires_correction"].includes(team.status) ? 2
    : !project || project.status === "draft" ? 3
    : ["submitted", "under_review"].includes(project.status) ? 4
    : 5;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Overview" title={`Welcome, ${name}`} description={`${team.name} · ${ctx.role === "leader" ? "Team Leader" : "Team Member"}`} />
      <Card>
        <CardBody>
          <ProgressTracker steps={["Team Creation", "Member Confirmation", "Verification", "Project Submission", "Evaluation", "Results"]} current={stage} />
        </CardBody>
      </Card>
      {team.status === "requires_correction" || team.status === "rejected" ? (
        <Alert tone={team.status === "rejected" ? "error" : "warning"} title={TEAM_STATUS[team.status].label}>{team.review_note}</Alert>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Team ID" value={<span className="font-mono text-xl">{team.team_code}</span>} hint={ctx.categoryTitle ?? "Domain not selected"} icon={Users} />
        <StatCard label="Registration status" value={<span className="text-lg"><TeamStatusBadge status={team.status} /></span>} hint={TEAM_STATUS[team.status].description} icon={ClipboardList} tone="violet" />
        <StatCard label="Verified innovators" value={`${verifiedCount} / ${members.length}`} hint={`${members.length} member${members.length === 1 ? "" : "s"} joined · team size ${settings.min_team_size ?? 2}–${settings.team_size ?? 4}`} icon={ShieldCheck} tone="green" />
        <StatCard label="Project" value={<span className="text-lg">{project ? <ProjectStatusBadge status={project.status} /> : "Not started"}</span>} hint={project?.submission_code ?? "No submission yet"} icon={ClipboardList} tone="cyan" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="Team verification progress" action={<Link href="/dashboard/team" className="text-sm font-semibold text-electric">Manage team</Link>} />
          <CardBody className="space-y-4">
            <ProgressBar label={`Members joined (minimum ${settings.min_team_size ?? 2})`} value={members.length} max={settings.team_size ?? 4} />
            <ProgressBar label="Emails verified" value={eligibility?.emails_verified ?? 0} max={Math.max(members.length, 1)} />
            {settings.require_institutional_verification ? <ProgressBar label="Institutional identities approved" value={eligibility?.institutions_approved ?? 0} max={Math.max(members.length, 1)} /> : null}
            {eligibility && !eligibility.eligible && !["registration_submitted", "approved"].includes(team.status) ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{eligibility.issues.map((i) => <li key={i}>{i}</li>)}</ul>
            ) : null}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Upcoming deadlines" />
          <CardBody>
            {deadlines.length ? (
              <ul className="space-y-3">
                {deadlines.map(([k, d]) => (
                  <li key={k} className="flex items-center gap-3 text-sm">
                    <CalendarClock className="size-4.5 text-electric" />
                    <span className="flex-1">{k}</span>
                    <span className="font-semibold">{formatDateTime(d)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No upcoming deadlines have been announced.</p>
            )}
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title="Recent announcements" action={<Link href="/dashboard/announcements" className="text-sm font-semibold text-electric">View all</Link>} />
        <CardBody>
          {announcements.length ? (
            <ul className="divide-y divide-line">
              {announcements.map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs text-muted">{formatDate(a.publish_at)}</p>
                  <p className="font-semibold">{a.title}</p>
                  <p className="line-clamp-2 text-sm text-muted">{a.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted"><Megaphone className="size-4" /> No announcements yet.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
