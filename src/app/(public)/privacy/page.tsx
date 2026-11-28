import { PageHero, Section } from "@/components/site/section";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const s = await getSettings();
  const items: [string, string][] = [
    ["Information we collect", "Account details (name, email, password hash managed by Supabase Auth), participant profile details (mobile number, college, department, academic year, enrollment / PRN number, optional LinkedIn and personal email), institutional identity documents, team and project information, and evaluation records."],
    ["Why we collect it", "To operate the competition: verifying that every participant is a genuine student, preventing duplicate registrations, evaluating projects, publishing results and issuing certificates."],
    ["Identity documents", "Student ID cards and institutional proofs are stored in a private storage bucket. Only the participant who uploaded a document, verification officers and administrators can access it, through short-lived links. Teammates can see verification status but never the documents."],
    ["What is public", "Only information you would expect to be public: approved team names and institutions on the team verification page, projects explicitly approved for the showcase, published results (team name, project title, category, award) and certificate verification details. Personal contact information is never published."],
    ["Jury access", "Jury members see only the projects assigned to them, and team details only if the organizers permit it."],
    ["Retention", "Records are retained for the duration of the competition and for certificate verification thereafter, unless you request deletion where permitted."],
    ["Your rights", `Contact ${s.contact_email || "the organizing committee"} to access or correct your data, or to request deletion.`],
  ];
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy Policy" description={`How the ${s.organizer} handles participant data on this platform.`} />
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
