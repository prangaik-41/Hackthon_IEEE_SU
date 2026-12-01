import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { certificatePdf } from "@/lib/pdf";
import { CERTIFICATE_TYPE } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { formatDate } from "@/lib/utils";
import type { CertificateType } from "@/lib/types";

/** Certificate PDF for its owner or an administrator (RLS enforces access). */
export async function GET(_: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = await createClient();
  const { data: cert } = await supabase.from("certificates").select("*").eq("certificate_code", code.toUpperCase()).maybeSingle();
  if (!cert || cert.revoked_at) return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  const settings = await getSettings();
  const pdf = await certificatePdf({
    eventTitle: settings.event_title,
    eventSubtitle: settings.event_subtitle,
    organizer: settings.organizer,
    affiliation: settings.affiliation,
    typeLabel: CERTIFICATE_TYPE[cert.type as CertificateType],
    recipientName: cert.recipient_name,
    teamName: cert.team_name,
    projectTitle: cert.project_title,
    awardText: cert.award_text,
    certificateCode: cert.certificate_code,
    issueDate: formatDate(cert.issue_date),
    signatoryName: cert.signatory_name,
    signatoryTitle: cert.signatory_title,
    verifyUrl: `${siteUrl()}/verify/certificate?code=${cert.certificate_code}`,
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${cert.certificate_code}.pdf"`, "Cache-Control": "no-store" },
  });
}
