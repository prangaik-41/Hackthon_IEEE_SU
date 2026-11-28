import { PageHero, Section } from "@/components/site/section";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Terms and Conditions" };

export default async function TermsPage() {
  const s = await getSettings();
  const items: [string, string][] = [
    ["Acceptance", `By creating an account you agree to these terms and to the official rules of the ${s.event_title}.`],
    ["Accurate information", "You must provide truthful personal, academic and project information. Submitting forged or another person's identity documents leads to disqualification."],
    ["Teams", "Teams must have exactly four members who have each personally accepted their invitation and completed verification. The Team Leader is responsible for managing the team."],
    ["Original work", "Projects must be the original work of the team. Third-party components and open-source software must be acknowledged."],
    ["Decisions", "Evaluation outcomes, shortlisting and results are decided by the jury and organizing committee and are final."],
    ["Conduct", "Attempts to bypass platform controls, access other participants' data or disrupt the platform will result in disqualification and may be reported to the institution."],
    ["Changes", "The organizing committee may update dates, rules and requirements; changes are communicated through official announcements."],
  ];
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms and Conditions" />
      <Section>
        <div className="mx-auto max-w-3xl space-y-6">
          {items.map(([h, p]) => (
            <div key={h}><h2 className="text-lg font-semibold">{h}</h2><p className="mt-1 text-sm leading-relaxed text-muted">{p}</p></div>
          ))}
        </div>
      </Section>
    </>
  );
}
