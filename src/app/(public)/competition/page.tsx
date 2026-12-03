import { PageHero, Section, SectionHeading } from "@/components/site/section";
import { ProcessSection, CriteriaSection, CtaSection, RoundsSection, effectiveStage } from "@/components/site/home-sections";
import { getCriteria, getProcessSteps, getRounds, getSettings } from "@/lib/data";
import { FILE_KINDS } from "@/lib/constants";
import { formatWhen } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

export const metadata = { title: "Competition" };

export default async function CompetitionPage() {
  const [settings, steps, criteria, rounds] = await Promise.all([getSettings(), getProcessSteps(), getCriteria(), getRounds()]);
  const rules = [
    "Every team consists of 2 to 4 student innovators: one Team Leader and one to three Team Members.",
    "Each member joins only by personally accepting an invitation sent to their own email address.",
    "Each member verifies their email and uploads institutional proof; both checks are tracked separately.",
    `A participant can belong to only one team in this edition (${settings.edition_year}).`,
    settings.leader_only_project_submission ? "Only the Team Leader can submit the final project." : "Any verified team member can submit the project.",
    "Membership changes are restricted after the deadline unless authorized by the organizers.",
  ];
  return (
    <>
      <PageHero eyebrow="Competition" title="How the competition works" description="Registration, verification, submission, evaluation and results — all managed on this platform." />
      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Format" title="Verified teams of 2–4 innovators" />
            <ul className="space-y-3">
              {rules.map((r) => (
                <li key={r} className="flex gap-3 text-sm text-ink"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-electric" />{r}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-6">
            {settings.payment_required ? (
              <div className="rounded-2xl border border-electric/25 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Registration fee (one payment per team)</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-light p-4">
                    <p className="text-sm text-muted">Team Leader is an IEEE student member</p>
                    <p className="font-display text-3xl font-extrabold text-ink">₹{settings.fee_ieee_member}</p>
                  </div>
                  <div className="rounded-xl bg-light p-4">
                    <p className="text-sm text-muted">Team Leader is not an IEEE member</p>
                    <p className="font-display text-3xl font-extrabold text-ink">₹{settings.fee_non_member}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted">Paid by the Team Leader via UPI from the dashboard (IEEE membership number required for the member fee). The team registration can be submitted after the organizers verify the payment.</p>
              </div>
            ) : null}
            <div className="rounded-2xl border border-line bg-white p-6">
              <h3 className="text-lg font-semibold">Submission requirements</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {Object.entries(FILE_KINDS).map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-3">
                    <span>{v.label}</span>
                    <span className={settings.required_project_files.includes(k) ? "font-semibold text-electric" : ""}>{settings.required_project_files.includes(k) ? "Required" : "Optional"}</span>
                  </li>
                ))}
                <li className="flex justify-between gap-3"><span>Prototype demonstration video link</span><span>Optional</span></li>
                <li className="flex justify-between gap-3"><span>GitHub repository</span><span>Optional</span></li>
              </ul>
              <p className="mt-3 text-xs text-muted">Maximum file size: {settings.max_project_file_mb} MB per file. Round 2 submission deadline: {formatWhen(settings.project_submission_deadline)}.</p>
            </div>
          </div>
        </div>
      </Section>
      <RoundsSection rounds={rounds} currentStage={effectiveStage(settings, rounds)} />
      <ProcessSection steps={steps} />
      <CriteriaSection criteria={criteria} />
      <CtaSection />
    </>
  );
}
