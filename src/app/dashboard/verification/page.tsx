import { CheckCircle2, MailCheck, ShieldCheck } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { DocumentBadge, EmailBadge, InstitutionBadge } from "@/components/ui/status";
import { VerificationUploader } from "@/components/dashboard/uploaders";
import { MemberVerificationTable } from "@/components/dashboard/member-table";
import { requireUser } from "@/lib/auth";
import { getMyTeamContext, getMyVerification, getSettings } from "@/lib/data";
import { formatBytes, formatDateTime } from "@/lib/utils";
import type { DocumentStatus } from "@/lib/types";

export const metadata = { title: "Team Verification" };

export default async function VerificationPage({ searchParams }: { searchParams: Promise<{ joined?: string }> }) {
  const { joined } = await searchParams;
  const user = await requireUser("/dashboard/verification");
  const [{ verification, documents }, settings, ctx] = await Promise.all([getMyVerification(user.id), getSettings(), getMyTeamContext(user.id)]);
  const inst = verification?.institution_status ?? "not_submitted";
  const canUpload = inst !== "approved" && inst !== "pending";
  const deadlinePassed = settings.verification_deadline ? new Date(settings.verification_deadline).getTime() < Date.now() : false;
  const uploadBlocked = deadlinePassed && inst !== "resubmission_requested";

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Verification" title="Individual verification" description="Email verification and institutional identity verification are separate checks. Both are required for every team member." />
      {joined ? <Alert tone="success" title="You joined the team">Complete your institutional verification below.</Alert> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardBody className="flex items-start gap-4">
            <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-electric"><MailCheck className="size-5" /></span>
            <div>
              <p className="text-sm text-muted">Email verification</p>
              <p className="mt-1"><EmailBadge verified={verification?.email_status === "verified"} /></p>
              <p className="mt-2 text-xs text-muted">{user.email}{verification?.email_verified_at ? ` · verified ${formatDateTime(verification.email_verified_at)}` : ""}</p>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="flex items-start gap-4">
            <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="size-5" /></span>
            <div>
              <p className="text-sm text-muted">Institutional identity verification {settings.require_institutional_verification ? "(mandatory)" : ""}</p>
              <p className="mt-1"><InstitutionBadge status={inst} /></p>
              <p className="mt-2 text-xs text-muted">Reviewed manually by a verification officer.{settings.verification_deadline ? ` Deadline: ${formatDateTime(settings.verification_deadline)}.` : ""}</p>
            </div>
          </CardBody>
        </Card>
      </div>

      {inst === "rejected" || inst === "resubmission_requested" ? (
        <Alert tone="warning" title={inst === "rejected" ? "Your document was rejected" : "Resubmission requested"}>
          {verification?.institution_review_reason} Upload a new document below.
        </Alert>
      ) : null}
      {inst === "approved" ? <Alert tone="success" title="Institutional identity verified"><CheckCircle2 className="mr-1 inline size-4" />No further action is needed.</Alert> : null}

      {canUpload ? (
        <Card>
          <CardHeader title="Upload institutional proof" description="Your student ID card or another approved institutional document. It is visible only to you and the verification team." />
          <CardBody>
            {uploadBlocked ? <Alert tone="error">The verification deadline has passed. Contact the organizers.</Alert> : <VerificationUploader maxMb={settings.max_id_document_mb} />}
          </CardBody>
        </Card>
      ) : inst === "pending" ? (
        <Alert tone="info" title="Under review">Your document is waiting for review. You will be notified by email once it is reviewed.</Alert>
      ) : null}

      <Card>
        <CardHeader title="My documents" description="Upload and review history." />
        <CardBody>
          {documents.length ? (
            <Table>
              <thead><tr><Th>Document</Th><Th>Uploaded</Th><Th>Status</Th><Th>Review note</Th></tr></thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d.id}>
                    <Td>
                      <a className="font-semibold text-electric" href={`/api/files?bucket=verification-documents&path=${encodeURIComponent(d.storage_path)}`} target="_blank" rel="noopener noreferrer">{d.file_name}</a>
                      <p className="text-xs text-muted">{d.document_type.replace(/_/g, " ")} · {formatBytes(d.size_bytes)}</p>
                    </Td>
                    <Td className="whitespace-nowrap">{formatDateTime(d.uploaded_at)}</Td>
                    <Td><DocumentBadge status={d.status as DocumentStatus} /></Td>
                    <Td className="text-sm text-muted">{d.review_reason ?? "—"}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <p className="text-sm text-muted">No documents uploaded yet.</p>}
        </CardBody>
      </Card>

      {ctx ? (
        <Card>
          <CardHeader title={`Team verification — ${ctx.team.name}`} description="Status of every innovator in your team. Documents are never shared with teammates." />
          <CardBody><MemberVerificationTable members={ctx.members} invitations={ctx.invitations} /></CardBody>
        </Card>
      ) : null}
    </div>
  );
}
