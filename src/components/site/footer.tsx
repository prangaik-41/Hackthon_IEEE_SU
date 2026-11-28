import Link from "next/link";
import { Mail, Phone, MapPin, Briefcase as Linkedin, Camera as Instagram, Video as Youtube, AtSign as Twitter, Globe } from "lucide-react";
import { PartnerLogos } from "./logos";
import type { EventSettings } from "@/lib/types";

const SOCIAL: Record<string, { label: string; Icon: typeof Mail }> = {
  linkedin: { label: "LinkedIn", Icon: Linkedin },
  instagram: { label: "Instagram", Icon: Instagram },
  youtube: { label: "YouTube", Icon: Youtube },
  twitter: { label: "X / Twitter", Icon: Twitter },
  website: { label: "Website", Icon: Globe },
};

export function Footer({ settings }: { settings: EventSettings }) {
  const socials = Object.entries(settings.social_links ?? {}).filter(([k, v]) => SOCIAL[k] && typeof v === "string" && v.startsWith("https://"));
  return (
    <footer className="relative overflow-hidden bg-navy text-slate-300">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <p className="font-display text-xl font-bold text-white">{settings.event_title}</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">{settings.tagline} Organized by the {settings.organizer} under {settings.affiliation}.</p>
            <PartnerLogos className="mt-6" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white uppercase">Important links</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                ["/competition", "Competition"], ["/categories", "Themes / Categories"], ["/timeline", "Timeline"], ["/rules", "Rules"],
                ["/announcements", "Announcements"], ["/showcase", "Innovation Showcase"], ["/results", "Results"], ["/verify", "Verify Certificate / Team"],
              ].map(([href, label]) => (
                <li key={href}><Link className="hover:text-cyan" href={href}>{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white uppercase">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {settings.contact_email ? (
                <li className="flex gap-2"><Mail className="mt-0.5 size-4 text-cyan" /><a className="hover:text-cyan" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></li>
              ) : (
                <li className="text-slate-500">Official contact email will be announced.</li>
              )}
              {settings.contact_phone ? <li className="flex gap-2"><Phone className="mt-0.5 size-4 text-cyan" /><a href={`tel:${settings.contact_phone.replace(/\s/g, "")}`} className="hover:text-cyan">{settings.contact_phone}</a></li> : null}
              <li className="flex gap-2"><MapPin className="mt-0.5 size-4 text-cyan" /><span>{settings.contact_address || "Sanjivani University, India"}</span></li>
            </ul>
            {socials.length ? (
              <ul className="mt-5 flex gap-2" aria-label="Social media">
                {socials.map(([k, url]) => {
                  const { Icon, label } = SOCIAL[k];
                  return (
                    <li key={k}>
                      <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-9 place-items-center rounded-lg border border-white/10 hover:border-cyan hover:text-cyan">
                        <Icon className="size-4" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {settings.edition_year} {settings.organizer}. An activity under {settings.affiliation}. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-cyan">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-cyan">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
