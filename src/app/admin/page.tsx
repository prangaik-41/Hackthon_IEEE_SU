import Link from "next/link";
import { CheckCircle2, ClipboardCheck, FileCheck2, Hourglass, ListChecks, MailCheck, ShieldCheck, Trophy, UserCheck, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader, StatCard } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";
import { BarChartCard, PieChartCard } from "@/components/admin/charts";
import { requireRole } from "@/lib/auth";
import { getAdminStats } from "@/lib/admin-data";
import { getSettings, registrationState } from "@/lib/data";
import { ADMIN_ROLES, TEAM_STATUS } from "@/lib/constants";
import type { TeamStatus } from "@/lib/types";

export const metadata = { title: "Admin overview" };

export default async function AdminOverview() {
  await requireRole(ADMIN_ROLES, "/admin");
  const [stats, settings] = await Promise.all([getAdminStats(), getSettings()]);
  if (!stats) return <Alert tone="error">Statistics could not be loaded.</Alert>;
  const reg = registrationState(settings);
  const statusData = Object.entries(stats.teams_by_status).map(([k, v]) => ({ name: TEAM_STATUS[k as TeamStatus]?.label ?? k, value: v }));
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Competition overview"
        description={`${settings.event_title} · ${reg.label}`}
        actions={<><Link href="/admin/verification" className={buttonClass("primary", "sm")}>Review verifications ({stats.pending_verifications})</Link><Link href="/admin/settings" className={buttonClass("outline", "sm")}>Event settings</Link></>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Registered users" value={stats.total_users} icon={Users} />
        <StatCard label="Registered teams" value={stats.total_teams} icon={ListChecks} tone="violet" />
        <StatCard label="Accepted invitations" value={stats.accepted_invitations} hint={`${stats.pending_invitations} pending`} icon={MailCheck} tone="cyan" />
        <StatCard label="Verified participants" value={stats.verified_participants} hint={`of ${stats.team_participants} in teams`} icon={UserCheck} tone="green" />
        <StatCard label="Pending verifications" value={stats.pending_verifications} icon={Hourglass} tone="amber" />
        <StatCard label="Fully verified teams" value={stats.fully_verified_teams} hint={`${stats.approved_teams} approved`} icon={ShieldCheck} tone="green" />
        <StatCard label="Incomplete teams" value={stats.incomplete_teams} hint="below the minimum team size" icon={Users} tone="orange" />
        <StatCard label="Projects submitted" value={stats.projects_submitted} icon={FileCheck2} tone="blue" />
        <StatCard label="Pending evaluation" value={stats.projects_pending_evaluation} hint={`${stats.evaluations_submitted}/${stats.assignments_total} evaluations done`} icon={ClipboardCheck} tone="violet" />
        <StatCard label="Shortlisted teams" value={stats.shortlisted_teams} icon={Trophy} tone="orange" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Teams by registration status" /><CardBody><BarChartCard data={statusData} horizontal height={300} /></CardBody></Card>
        <Card><CardHeader title="Teams by domain" action={<Link href="/admin/analytics" className="text-sm font-semibold text-electric">Full analytics</Link>} /><CardBody><PieChartCard data={stats.teams_by_category} height={300} /></CardBody></Card>
      </div>
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3 text-sm">
          <CheckCircle2 className="size-5 text-emerald-500" />
          Business rules enforced by the database: 2 to 4 members per team, one leader, consent-based joining, separate email and institutional verification, one team per participant and unique enrollment numbers.
        </CardBody>
      </Card>
    </div>
  );
}
