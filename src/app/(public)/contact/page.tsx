import { Mail, MapPin, Phone } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { getSettings } from "@/lib/data";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="Contact" title="Contact the organizing committee" description={s.organizer} />
      <Section>
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-line bg-white p-6">
            <Mail className="size-6 text-electric" />
            <h2 className="mt-3 font-semibold">Email</h2>
            {s.contact_email ? (
              <>
                <p className="mt-1 text-sm text-muted">{s.contact_email}</p>
                <a href={`mailto:${s.contact_email}?subject=${encodeURIComponent(s.event_title + " — Query")}`} className={buttonClass("primary", "sm", "mt-4")}>Send an email</a>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">The official contact email will be published soon.</p>
            )}
          </div>
          <div className="rounded-2xl border border-line bg-white p-6">
            <Phone className="size-6 text-electric" />
            <h2 className="mt-3 font-semibold">Phone</h2>
            <p className="mt-1 text-sm text-muted">{s.contact_phone || "To be announced"}</p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-6">
            <MapPin className="size-6 text-electric" />
            <h2 className="mt-3 font-semibold">Address</h2>
            <p className="mt-1 text-sm text-muted">{s.contact_address || "Sanjivani University, India"}</p>
          </div>
        </div>
        <p className="mt-8 text-sm text-muted">Registered participants can also reach the organizers from <a className="font-semibold text-electric" href="/dashboard/help">Help &amp; Support</a> in their dashboard.</p>
      </Section>
    </>
  );
}
