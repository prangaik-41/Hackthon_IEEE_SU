import Link from "next/link";
import { Trophy } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { ProjectStatusBadge } from "@/components/ui/status";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getMyTeamContext, getSettings } from "@/lib/data";

export const metadata = { title: "Results" };

export default async function DashboardResults() {
  const user = await requireUser("/dashboard/results");
  const [ctx, settings] = await Promise.all([getMyTeamContext(user.id), getSettings()]);
  const project = ctx?.project;
  return (
    <div className="space-y-6">
      <PageHeader title="Evaluation & Results" />
      {!project || project.status === "draft" ? (
        <EmptyState icon={Trophy} title="Nothing to show yet" description="Your evaluation and shortlisting status will appear here after you submit your project." />
      ) : (
        <Card>
          <CardHeader title={project.title} description={`Submission ${project.submission_code}`} />
          <CardBody className="space-y-3">
            <p className="flex items-center gap-2 text-sm">Current status: <ProjectStatusBadge status={project.status} /></p>
            {project.status === "under_review" ? <p className="text-sm text-muted">Your project has been assigned to the jury for evaluation.</p> : null}
            {["shortlisted", "finalist"].includes(project.status) ? <Alert tone="success" title="Congratulations!">Your team has been shortlisted. Watch announcements for final round instructions.</Alert> : null}
            {project.status_note ? <p className="text-sm text-muted">{project.status_note}</p> : null}
            <p className="text-xs text-muted">Individual jury scores are confidential.</p>
          </CardBody>
        </Card>
      )}
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">{settings.results_published ? "Official results have been published." : "Official results have not been published yet."}</p>
          {settings.results_published ? <Link href="/results" className={buttonClass("primary", "sm")}>View results</Link> : null}
        </CardBody>
      </Card>
    </div>
  );
}
