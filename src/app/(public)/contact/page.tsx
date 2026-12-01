import { Mail, MapPin, Phone, Users } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/site/section";
import { StudentContactCards } from "@/components/site/student-contacts";
import { LinkedInIcon, InstagramIcon } from "@/components/brand-icons";
import { getSettings } from "@/lib/data";
import { buttonClass } from "@/components/ui/button";
import { telHref } from "@/lib/utils";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  const contacts = s.student_contacts ?? [];
  const social = s.social_links ?? {};
  return (
    <>
      <PageHero eyebrow="Contact" title="Contact the organizing team" description={`${s.organizer} · ${s.affiliation}. Reach out to our student members for any query about registration, verification, rounds or submissions.`} />
      <Section className="bg-diamond-light">
        <SectionHeading eyebrow="Student members" title={<>Talk to our <span className="text-electric">student team</span></>} description="Call, WhatsApp or email any of our student members. Please mention your Team ID if you have already registered." />
        {contacts.length ? (
          <StudentContactCards contacts={contacts} />
        ) : (
          <p className="text-muted">Student contacts will be published soon.</p>
        )}

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-line bg-white p-6">
            <Mail className="size-6 text-electric" />
            <h2 className="mt-3 font-semibold">Official email</h2>
            {s.contact_email ? (
              <>
                <p className="mt-1 text-sm break-all text-muted">{s.contact_email}</p>
                <a href={`mailto:${s.contact_email}?subject=${encodeURIComponent(s.event_title + " — Query")}`} className={buttonClass("primary", "sm", "mt-4")}>Send an email</a>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">Please contact the student members listed above.</p>
            )}
          </div>
          <div className="rounded-2xl border border-line bg-white p-6">
            <MapPin className="size-6 text-electric" />
            <h2 className="mt-3 font-semibold">Address</h2>
            <p className="mt-1 text-sm text-muted">{s.contact_address || "IEEE Student Branch, School of Engineering & Technology, Sanjivani University, Kopargaon, Maharashtra, India"}</p>
            {s.contact_phone ? (
              <a href={telHref(s.contact_phone)} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-electric"><Phone className="size-4" /> {s.contact_phone}</a>
            ) : null}
          </div>
          <div className="rounded-2xl border border-line bg-white p-6">
            <Users className="size-6 text-electric" />
            <h2 className="mt-3 font-semibold">Follow the branch</h2>
            <p className="mt-1 text-sm text-muted">Updates, photos and announcements from IEEE SB Sanjivani University.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {social.linkedin ? <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm")}><LinkedInIcon className="size-4 text-[#0a66c2]" /> LinkedIn</a> : null}
              {social.instagram ? <a href={social.instagram} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm")}><InstagramIcon className="size-4 text-[#dd2a7b]" /> Instagram</a> : null}
            </div>
          </div>
        </div>
        <p className="mt-8 text-sm text-muted">Registered participants can also reach the organizers from <a className="font-semibold text-electric" href="/dashboard/help">Help &amp; Support</a> in their dashboard.</p>
      </Section>
    </>
  );
}
