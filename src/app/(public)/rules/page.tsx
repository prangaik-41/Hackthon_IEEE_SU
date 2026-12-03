import { PageHero, Section } from "@/components/site/section";
import { getSettings } from "@/lib/data";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Rules" };

export default async function RulesPage() {
  const s = await getSettings();
  const core = [
    "Every team must contain a minimum of 2 and a maximum of 4 student innovators.",
    "Exactly one participant is designated as Team Leader; the remaining one to three participants are Team Members.",
    "Every member must individually accept their invitation — nobody can be added without consent.",
    "Every member must independently verify their email address.",
    s.require_institutional_verification
      ? "Institutional identity verification (student ID or approved proof) is mandatory and reviewed manually."
      : "Institutional identity verification is tracked separately from email verification.",
    "A participant cannot belong to multiple teams, and an enrollment / PRN number can be registered only once.",
    ...(s.payment_required
      ? [`Each team pays one registration fee by UPI: ₹${s.fee_ieee_member} if the Team Leader is an IEEE student member (valid IEEE membership number required), otherwise ₹${s.fee_non_member}. The payment must be verified before the team registration can be submitted.`]
      : []),
    "A project must be associated with one valid registered team.",
    s.leader_only_project_submission ? "Only the Team Leader can submit the final project." : "Verified team members may submit the project.",
    "Member changes are restricted after the deadline unless the organizers authorize them. All changes are audited.",
    "Verification status is never represented as complete until every required check has been approved.",
  ];
  const deadlines: [string, string | null][] = [
    ["Registration opens", s.registration_opens_at], ["Registration closes", s.registration_closes_at],
    ["Member change deadline", s.member_change_deadline], ["Verification deadline", s.verification_deadline],
    ["Project submission deadline", s.project_submission_deadline],
  ];
  return (
    <>
      <PageHero eyebrow="Rules" title="Rules & eligibility" description="These rules are enforced by the platform. Official eligibility criteria are published by the organizing committee." />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-8">
            <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold">Core competition rules</h2>
              <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-ink marker:font-semibold marker:text-electric">
                {core.map((r) => <li key={r}>{r}</li>)}
              </ol>
            </div>
            <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold">Eligibility</h2>
              <p className="prose-content mt-3 text-sm leading-relaxed text-muted">{s.eligibility_text || "Eligibility criteria will be announced by the organizing committee."}</p>
            </div>
            {s.rules_text ? (
              <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold">Additional rules</h2>
                <p className="prose-content mt-3 text-sm leading-relaxed text-muted">{s.rules_text}</p>
              </div>
            ) : null}
          </div>
          <aside className="h-fit rounded-2xl border border-line bg-white p-6">
            <h2 className="text-lg font-bold">Deadlines</h2>
            <dl className="mt-4 divide-y divide-line text-sm">
              {deadlines.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{formatDateTime(v)}</dd></div>
              ))}
            </dl>
            <h2 className="mt-6 text-lg font-bold">Documents</h2>
            <p className="mt-2 text-sm text-muted">Institutional proof: PDF, JPG or PNG up to {s.max_id_document_mb} MB. Project files up to {s.max_project_file_mb} MB each.</p>
          </aside>
        </div>
      </Section>
    </>
  );
}
