import { notFound } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { DocumentBadge, EmailBadge, InstitutionBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrlsForUser } from "@/lib/storage";
import { STAFF_ROLES } from "@/lib/constants";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { reviewDocumentAction } from "../../actions";
import type { DocumentStatus, Profile, Verification } from "@/lib/types";

export default async function ReviewParticipant({ params }: { params: Promise<{ userId: string }> }) {
  const reviewer = await requireRole(STAFF_ROLES, "/admin/verification");
  const { userId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(userId)) notFound();
  const supabase = await createClient();
  const [{ data: account }, { data: profile }, { data: verification }, { data: docs }, { data: membership }] = await Promise.all([
    supabase.from("users").select("id, email, created_at").eq("id", userId).maybeSingle(),
    supabase.from("participant_profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("participant_verifications").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("verification_documents").select("*").eq("user_id", userId).order("uploaded_at", { ascending: false }),
    supabase.from("team_members").select("role, slot, team:teams(team_code, name, college)").eq("user_id", userId).maybeSingle(),
  ]);
  if (!account) notFound();
  const p = profile as Profile | null;
  const v = verification as Verification | null;
  const documents = (docs ?? []) as { id: string; storage_path: string; file_name: string; mime_type: string; size_bytes: number; status: DocumentStatus; document_type: string; uploaded_at: string; reviewed_at: string | null; reviewed_by: string | null; review_reason: string | null; review_notes: string | null }[];
  const urls = await signedUrlsForUser("verification-documents", documents.map((d) => d.storage_path), 900);
  const pending = documents.find((d) => d.status === "pending");
  const team = (membership as { role: string; slot: number; team: { team_code: string; name: string; college: string } | null } | null);
  const reviewerIds = [...new Set(documents.map((d) => d.reviewed_by).filter(Boolean))] as string[];
  const { data: reviewers } = reviewerIds.length ? await supabase.from("users").select("id, full_name, email").in("id", reviewerIds) : { data: [] };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Verification review" title={p?.full_name ?? account.email} description={account.email} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader title="Participant details" description="Compare with the uploaded document." />
          <CardBody>
            <dl className="grid gap-3 text-sm">
              {[
                ["Full name", p?.full_name], ["Enrollment / PRN", p?.enrollment_no], ["College / University", p?.college], ["Department", p?.department],
                ["Academic year", p?.academic_year], ["Mobile", p?.mobile], ["Team", team?.team ? `${team.team.name} (${team.team.team_code}) · ${team.role === "leader" ? "Leader" : `Member ${team.slot}`}` : "Not in a team"],
                ["Account created", formatDateTime(account.created_at)],
              ].map(([k, val]) => <div key={k} className="flex justify-between gap-3 border-b border-line pb-2"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{val ?? "—"}</dd></div>)}
            </dl>
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              <span className="flex items-center gap-2">Email <EmailBadge verified={v?.email_status === "verified"} /></span>
              <span className="flex items-center gap-2">Institution <InstitutionBadge status={v?.institution_status} /></span>
            </div>
            {v?.admin_notes ? <Alert className="mt-4" tone="info" title="Internal notes">{v.admin_notes}</Alert> : null}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={pending ? "Document awaiting review" : "Latest document"} description={pending ? `${pending.file_name} · ${formatBytes(pending.size_bytes)} · uploaded ${formatDateTime(pending.uploaded_at)}` : undefined} />
          <CardBody>
            {(() => {
              const d = pending ?? documents[0];
              if (!d) return <p className="text-sm text-muted">No documents uploaded.</p>;
              const url = urls[d.storage_path];
              if (!url) return <p className="text-sm text-muted">Preview unavailable.</p>;
              return d.mime_type === "application/pdf" ? (
                <iframe src={url} title={`Document ${d.file_name}`} className="h-[480px] w-full rounded-xl border border-line" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={`Uploaded document ${d.file_name}`} className="max-h-[480px] w-full rounded-xl border border-line object-contain" />
              );
            })()}
            {pending ? (
              pending && reviewer.id === userId ? <Alert tone="warning" className="mt-4">You cannot review your own document.</Alert> : (
                <ActionForm action={reviewDocumentAction} className="mt-5 space-y-4" confirm="Record this verification decision? The participant will be notified.">
                  <input type="hidden" name="document_id" value={pending.id} />
                  <Field label="Decision" htmlFor="action" required>
                    <Select id="action" name="action" defaultValue="approve" required>
                      <option value="approve">Approve — identity matches</option>
                      <option value="request_resubmission">Request resubmission</option>
                      <option value="reject">Reject</option>
                    </Select>
                  </Field>
                  <Field label="Reason shown to the participant" htmlFor="reason" hint="Required for rejection or resubmission."><Textarea id="reason" name="reason" maxLength={500} /></Field>
                  <Field label="Internal administrative notes" htmlFor="notes"><Textarea id="notes" name="notes" maxLength={1000} /></Field>
                  <SubmitButton pendingLabel="Recording…">Record decision</SubmitButton>
                </ActionForm>
              )
            ) : null}
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title="Review history" />
        <CardBody>
          <Table>
            <thead><tr><Th>Document</Th><Th>Uploaded</Th><Th>Status</Th><Th>Reviewer</Th><Th>Reviewed</Th><Th>Reason / notes</Th></tr></thead>
            <tbody>
              {documents.map((d) => {
                const r = reviewers?.find((x) => x.id === d.reviewed_by);
                return (
                  <tr key={d.id}>
                    <Td>{urls[d.storage_path] ? <a href={urls[d.storage_path]} target="_blank" rel="noopener noreferrer" className="font-semibold text-electric">{d.file_name}</a> : d.file_name}</Td>
                    <Td className="text-sm whitespace-nowrap">{formatDateTime(d.uploaded_at)}</Td>
                    <Td><DocumentBadge status={d.status} /></Td>
                    <Td className="text-sm">{r ? (r.full_name ?? r.email) : "—"}{d.reviewed_by ? <p className="font-mono text-[10px] text-muted">{d.reviewed_by}</p> : null}</Td>
                    <Td className="text-sm whitespace-nowrap">{d.reviewed_at ? formatDateTime(d.reviewed_at) : "—"}</Td>
                    <Td className="text-sm text-muted">{d.review_reason ?? "—"}{d.review_notes ? <p className="text-xs">Note: {d.review_notes}</p> : null}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
