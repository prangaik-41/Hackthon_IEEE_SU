import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader, ProgressBar } from "@/components/ui/misc";
import { BarChartCard, LineChartCard, PieChartCard } from "@/components/admin/charts";
import { requireRole } from "@/lib/auth";
import { getAdminStats } from "@/lib/admin-data";
import { ADMIN_ROLES, INSTITUTION_STATUS } from "@/lib/constants";
import type { InstitutionStatus } from "@/lib/types";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  await requireRole(ADMIN_ROLES, "/admin/analytics");
  const s = await getAdminStats();
  if (!s) return <Alert tone="error">Analytics could not be loaded.</Alert>;
  const verification = Object.entries(s.verification_breakdown).map(([k, v]) => ({ name: INSTITUTION_STATUS[k as InstitutionStatus]?.label ?? k, value: v }));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Organizer analytics" title="Participation & progress" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Department-wise participation" description="Participants in teams" /><CardBody><BarChartCard data={s.participants_by_department.slice(0, 12)} horizontal height={340} /></CardBody></Card>
        <Card><CardHeader title="Domain-wise participation" description="Teams per competition domain" /><CardBody><PieChartCard data={s.teams_by_category} height={340} /></CardBody></Card>
        <Card><CardHeader title="Verification completion" description="Institutional verification status of team participants" /><CardBody><PieChartCard data={verification} /></CardBody></Card>
        <Card>
          <CardHeader title="Evaluation progress" />
          <CardBody className="space-y-5">
            <ProgressBar label={`Evaluations submitted (${s.evaluations_submitted}/${s.assignments_total})`} value={s.evaluations_submitted} max={Math.max(1, s.assignments_total)} />
            <ProgressBar label={`Participants verified (${s.verified_participants}/${s.team_participants})`} value={s.verified_participants} max={Math.max(1, s.team_participants)} />
            <ProgressBar label={`Teams complete (${s.total_teams - s.incomplete_teams}/${s.total_teams})`} value={s.total_teams - s.incomplete_teams} max={Math.max(1, s.total_teams)} />
          </CardBody>
        </Card>
        <Card><CardHeader title="Team registrations (60 days)" /><CardBody><LineChartCard data={s.registrations_by_day} /></CardBody></Card>
        <Card><CardHeader title="Project submission trend (60 days)" /><CardBody><LineChartCard data={s.submissions_by_day} /></CardBody></Card>
      </div>
    </div>
  );
}
