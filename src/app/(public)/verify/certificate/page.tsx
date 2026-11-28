import Link from "next/link";
import { CheckCircle2, ShieldX, XCircle } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { CERTIFICATE_TYPE } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { CertificateType } from "@/lib/types";

export const metadata = { title: "Certificate verification" };

type Result = { found: boolean; valid?: boolean; certificate_code?: string; recipient_name?: string; team_name?: string; project_title?: string | null; type?: CertificateType; award_text?: string | null; issue_date?: string; event_title?: string; organizer?: string; revoked_at?: string | null };

export default async function CertificateVerifyPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code = "" } = await searchParams;
  const clean = code.trim().toUpperCase().slice(0, 60);
  let result: Result | null = null;
  let limited = false;
  if (clean && isSupabaseConfigured()) {
    if (!(await rateLimit("verify-cert", 30, 600))) limited = true;
    else {
      const supabase = await createClient();
      const { data } = await supabase.rpc("verify_certificate", { p_code: clean });
      result = data as Result;
    }
  }
  return (
    <>
      <PageHero eyebrow="Verification" title="Certificate verification" />
      <Section>
        <div className="mx-auto max-w-2xl">
          {limited ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Too many verification attempts. Please try again in a few minutes.</p>
          ) : !clean ? (
            <p className="text-muted">Enter a certificate ID on the <Link className="font-semibold text-electric" href="/verify">verification page</Link>.</p>
          ) : result?.found && result.valid ? (
            <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-3 text-emerald-700"><CheckCircle2 className="size-8" /><p className="text-lg font-bold">Authentic certificate</p></div>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  ["Certificate ID", result.certificate_code], ["Recipient", result.recipient_name],
                  ["Certificate type", result.type ? CERTIFICATE_TYPE[result.type] : ""], ["Team", result.team_name],
                  ["Project", result.project_title ?? "—"], ["Recognition", result.award_text ?? "—"],
                  ["Issue date", formatDate(result.issue_date)], ["Issued by", result.organizer],
                ].map(([k, v]) => (
                  <div key={k}><dt className="text-xs tracking-wide text-muted uppercase">{k}</dt><dd className="font-semibold">{v}</dd></div>
                ))}
              </dl>
            </div>
          ) : result?.found ? (
            <div className="rounded-3xl border border-red-200 bg-white p-8">
              <div className="flex items-center gap-3 text-red-700"><ShieldX className="size-8" /><p className="text-lg font-bold">This certificate has been revoked</p></div>
              <p className="mt-2 text-sm text-muted">Certificate {result.certificate_code} was revoked on {formatDate(result.revoked_at)}.</p>
            </div>
          ) : (
            <div className="rounded-3xl border border-red-200 bg-white p-8">
              <div className="flex items-center gap-3 text-red-700"><XCircle className="size-8" /><p className="text-lg font-bold">No certificate found</p></div>
              <p className="mt-2 text-sm text-muted">No certificate with ID <span className="font-mono">{clean}</span> exists. Check the ID and try again.</p>
            </div>
          )}
          <Link href="/verify" className={buttonClass("outline", "sm", "mt-6")}>Verify another</Link>
        </div>
      </Section>
    </>
  );
}
