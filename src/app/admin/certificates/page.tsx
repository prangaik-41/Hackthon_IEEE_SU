import { Award } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { ADMIN_ROLES, CERTIFICATE_TYPE } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { issueCertificatesAction, revokeCertificateAction } from "../actions";
import type { CertificateType } from "@/lib/types";

export const metadata = { title: "Certificates" };

export default async function AdminCertificates() {
  await requireRole(ADMIN_ROLES, "/admin/certificates");
  const supabase = await createClient();
  const [{ data: teams }, { data: certs }, settings] = await Promise.all([
    supabase.from("teams").select("id, team_code, name").eq("status", "approved").order("name"),
    supabase.from("certificates").select("id, certificate_code, recipient_name, team_name, type, award_text, issue_date, revoked_at").order("created_at", { ascending: false }).limit(500),
    getSettings(),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Recognition" title="Certificates" description="Certificates can only be issued to approved teams whose four members are fully verified and who have an eligible submitted project." />
      <Card>
        <CardHeader title="Issue certificates to a team" description={`Signatory: ${settings.signatory_name ?? "not set"}${settings.signatory_title ? `, ${settings.signatory_title}` : ""} (configure in Event settings).`} />
        <CardBody>
          <ActionForm action={issueCertificatesAction} className="grid gap-4 md:grid-cols-[1fr_220px_1fr_auto] md:items-end" confirm="Issue certificates to every member of this team?">
            <Field label="Approved team" htmlFor="team_id" required>
              <Select id="team_id" name="team_id" required defaultValue=""><option value="">Select</option>{(teams ?? []).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.team_code})</option>)}</Select>
            </Field>
            <Field label="Certificate type" htmlFor="type" required>
              <Select id="type" name="type" required>{Object.entries(CERTIFICATE_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            </Field>
            <Field label="Award / recognition text" htmlFor="award_text" hint="Required for special recognition; optional otherwise."><Input id="award_text" name="award_text" maxLength={120} /></Field>
            <SubmitButton pendingLabel="Issuing…">Issue</SubmitButton>
          </ActionForm>
        </CardBody>
      </Card>
      {!certs?.length ? <EmptyState icon={Award} title="No certificates issued yet" /> : (
        <Table>
          <thead><tr><Th>Certificate ID</Th><Th>Recipient</Th><Th>Type</Th><Th>Issued</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {certs.map((c) => (
              <tr key={c.id}>
                <Td className="font-mono text-xs"><a className="text-electric" href={`/api/certificates/${c.certificate_code}`}>{c.certificate_code}</a></Td>
                <Td>{c.recipient_name}<p className="text-xs text-muted">{c.team_name}</p></Td>
                <Td className="text-sm">{CERTIFICATE_TYPE[c.type as CertificateType]}{c.award_text ? <p className="text-xs text-muted">{c.award_text}</p> : null}</Td>
                <Td className="text-sm">{formatDate(c.issue_date)}</Td>
                <Td>{c.revoked_at ? <Badge tone="red">Revoked</Badge> : <Badge tone="green">Valid</Badge>}</Td>
                <Td>
                  {!c.revoked_at ? (
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-red-600">Revoke</summary>
                      <ActionForm action={revokeCertificateAction} className="mt-2 flex gap-1" confirm="Revoke this certificate? Public verification will show it as revoked." confirmTone="danger">
                        <input type="hidden" name="certificate_id" value={c.id} />
                        <label htmlFor={`r-${c.id}`} className="sr-only">Reason</label>
                        <Input id={`r-${c.id}`} name="reason" placeholder="Reason" required minLength={5} className="h-9 py-1 text-xs" />
                        <SubmitButton size="sm" variant="danger">Revoke</SubmitButton>
                      </ActionForm>
                    </details>
                  ) : null}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
