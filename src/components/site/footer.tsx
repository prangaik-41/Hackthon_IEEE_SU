import Link from "next/link";
import { Mail, Phone, MapPin, Video as Youtube, AtSign as Twitter, Globe } from "lucide-react";
import { telHref } from "@/lib/utils";
import { LinkedInIcon as Linkedin, InstagramIcon as Instagram } from "@/components/brand-icons";
import { PartnerLogos } from "./logos";
import type { EventSettings } from "@/lib/types";

const SOCIAL: Record<string, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  linkedin: { label: "LinkedIn", Icon: Linkedin },
  instagram: { label: "Instagram", Icon: Instagram },
  youtube: { label: "YouTube", Icon: Youtube },
  twitter: { label: "X / Twitter", Icon: Twitter },
  website: { label: "Website", Icon: Globe },
};

export function Footer({ settings }: { settings: EventSettings }) {
  const socials = Object.entries(settings.social_links ?? {}).filter(([k, v]) => SOCIAL[k] && typeof v === "string" && v.startsWith("https://"));
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-slate-300">
      <div className="bg-flame absolute inset-x-0 top-0 h-1" aria-hidden />
      <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl 2xl:max-w-[87.5rem] px-4 py-14 sm:px-6 lg:px-8">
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
                ["/competition", "Competition"], ["/categories", "Themes / Categories"], ["/timeline", "Timeline"], ["/events", "Previous Events"], ["/rules", "Rules"],
                ["/announcements", "Announcements"], ["/showcase", "Innovation Showcase"], ["/results", "Results"], ["/verify", "Verify Certificate / Team"],
              ].map(([href, label]) => (
                <li key={href}><Link className="hover:text-flame" href={href}>{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white uppercase">Contact — Student Members</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {(settings.student_contacts ?? []).map((c) => (
                <li key={c.name}>
                  <p className="font-medium text-white">{c.name}</p>
                  {c.phone ? <a href={telHref(c.phone)} className="flex items-center gap-1.5 tabular-nums hover:text-flame"><Phone className="size-3.5 text-flame" />{c.phone}</a> : null}
                  {c.email ? <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 break-all hover:text-flame"><Mail className="size-3.5 shrink-0 text-flame" />{c.email}</a> : null}
                </li>
              ))}
              {settings.contact_email ? (
                <li className="flex gap-2 pt-1"><Mail className="mt-0.5 size-4 text-flame" /><a className="hover:text-flame" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></li>
              ) : null}
              <li className="flex gap-2 pt-1"><MapPin className="mt-0.5 size-4 shrink-0 text-flame" /><span>{settings.contact_address || "Sanjivani University, Kopargaon, Maharashtra, India"}</span></li>
            </ul>
            <a href="/contact" className="mt-3 inline-block text-xs font-semibold text-flame hover:underline">All contact details →</a>
            {socials.length ? (
              <ul className="mt-5 flex gap-2" aria-label="Social media">
                {socials.map(([k, url]) => {
                  const { Icon, label } = SOCIAL[k];
                  return (
                    <li key={k}>
                      <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-10 place-items-center rounded-xl border border-white/15 hover:border-flame hover:text-flame">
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
            <Link href="/privacy" className="hover:text-flame">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-flame">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
