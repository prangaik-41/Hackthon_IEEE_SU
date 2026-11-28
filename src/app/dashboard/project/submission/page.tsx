import Link from "next/link";
import { Download, FileCheck2, Upload } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/misc";
import { ProjectStatusBadge } from "@/components/ui/status";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getMyTeamContext, getSettings } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Project Submission" };

export default async function SubmissionPage() {
  const user = await requireUser("/dashboard/project/submission");
  const ctx = await getMyTeamContext(user.id);
  const settings = await getSettings();
  const project = ctx?.project;
  if (!ctx || !project || project.status === "draft") {
    return (
      <div>
        <PageHeader title="Project Submission" />
        <EmptyState icon={Upload} title="No submission yet" description="Complete the project registration form and submit it to receive your Project Submission ID." action={<Link href="/dashboard/project" className={buttonClass("primary")}>Go to project registration</Link>} />
      </div>
    );
  }
  const supabase = await createClient();
  const { data: versions } = await supabase.from("project_submissions").select("id, version, submitted_at, submitted_by, files").eq("project_id", project.id).order("version", { ascending: false });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Submission" title={project.title} actions={<a href="/api/project/receipt" className={buttonClass("primary", "sm")}><Download className="size-4" /> Download confirmation</a>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Project Submission ID" value={<span className="font-mono text-lg">{project.submission_code}</span>} icon={FileCheck2} />
        <StatCard label="Status" value={<span className="text-lg"><ProjectStatusBadge status={project.status} /></span>} tone="violet" />
        <StatCard label="Current version" value={project.current_version} hint={`Last submitted ${formatDateTime(project.last_submitted_at)}`} tone="cyan" />
        <StatCard label="First submitted" value={<span className="text-base">{formatDateTime(project.first_submitted_at)}</span>} hint={settings.project_submission_deadline ? `Deadline ${formatDateTime(settings.project_submission_deadline)}` : undefined} tone="green" />
      </div>
      <Card>
        <CardHeader title="Version history" description="Each submission is stored as an immutable, timestamped version." />
        <CardBody>
          <Table>
            <thead><tr><Th>Version</Th><Th>Submitted at</Th><Th>Documents</Th><Th className="text-right">Receipt</Th></tr></thead>
            <tbody>
              {(versions ?? []).map((v) => (
                <tr key={v.id}>
                  <Td className="font-semibold">v{v.version}</Td>
                  <Td>{formatDateTime(v.submitted_at)}</Td>
                  <Td className="text-sm text-muted">{(v.files as { kind: string; file_name: string }[]).map((f) => `${f.kind}: ${f.file_name}`).join(" · ") || "—"}</Td>
                  <Td className="text-right"><a className="text-sm font-semibold text-electric" href={`/api/project/receipt?version=${v.version}`}>PDF</a></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
