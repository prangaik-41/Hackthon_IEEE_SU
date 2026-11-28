import { Award, Download } from "lucide-react";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CERTIFICATE_TYPE } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { CertificateType } from "@/lib/types";

export const metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const user = await requireUser("/dashboard/certificates");
  const supabase = await createClient();
  const { data } = await supabase.from("certificates").select("id, certificate_code, type, award_text, issue_date, revoked_at").eq("user_id", user.id).order("created_at", { ascending: false });
  const certs = (data ?? []) as { id: string; certificate_code: string; type: CertificateType; award_text: string | null; issue_date: string; revoked_at: string | null }[];
  return (
    <div>
      <PageHeader title="Certificates" description="Certificates are issued only for complete, approved registrations. Each has a unique ID that anyone can verify." />
      {certs.length === 0 ? (
        <EmptyState icon={Award} title="No certificates yet" description="Certificates will appear here once issued by the organizing committee." />
      ) : (
        <Table>
          <thead><tr><Th>Certificate</Th><Th>ID</Th><Th>Issued</Th><Th className="text-right">Download</Th></tr></thead>
          <tbody>
            {certs.map((c) => (
              <tr key={c.id}>
                <Td><p className="font-semibold">{CERTIFICATE_TYPE[c.type]}</p>{c.award_text ? <p className="text-xs text-muted">{c.award_text}</p> : null}</Td>
                <Td className="font-mono text-xs">{c.certificate_code}</Td>
                <Td>{formatDate(c.issue_date)}</Td>
                <Td className="text-right">
                  {c.revoked_at ? <Badge tone="red">Revoked</Badge> : <a className="inline-flex items-center gap-1 text-sm font-semibold text-electric" href={`/api/certificates/${c.certificate_code}`}><Download className="size-4" /> PDF</a>}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
