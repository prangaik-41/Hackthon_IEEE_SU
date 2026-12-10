import Link from "next/link";
import { Mail, Phone, MapPin, Video as Youtube, AtSign as Twitter, Globe, ArrowRight, Trophy, Compass } from "lucide-react";
import { telHref } from "@/lib/utils";
import { LinkedInIcon as Linkedin, InstagramIcon as Instagram } from "@/components/brand-icons";
import { EventTitle } from "./home-sections";
import { PartnerLogos } from "./logos";
import type { EventSettings } from "@/lib/types";

const SOCIAL: Record<string, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  linkedin: { label: "LinkedIn", Icon: Linkedin },
  instagram: { label: "Instagram", Icon: Instagram },
  youtube: { label: "YouTube", Icon: Youtube },
  twitter: { label: "X / Twitter", Icon: Twitter },
  website: { label: "Website", Icon: Globe },
};

/** Before / during the competition. */
const COMPETITION_LINKS: [string, string][] = [
  ["/about", "About the Competition"], ["/about#leadership", "Leadership & Vision"],
  ["/competition", "Competition Format & Rounds"],
  ["/categories", "Competition Domains"],
  ["/timeline", "Timeline & Key Dates"],
  ["/rules", "Rules & Eligibility"],
  ["/faq", "FAQ"],
  ["/register-team", "Register Your Team"],
];

/** After the competition: outcomes, recognition and verification. */
const RESULT_LINKS: [string, string][] = [
  ["/announcements", "Announcements"],
  ["/results", "Results"],
  ["/showcase", "Innovation Showcase"],
  ["/verify#certificate", "Verify Certificate"],
  ["/verify#team", "Verify Team"],
  ["/events", "Previous Events"],
];

function LinkColumn({ title, icon: Icon, links }: { title: string; icon: React.ComponentType<{ className?: string }>; links: [string, string][] }) {
  return (
    <div>
      <h2 className="flex items-center gap-2 text-[13px] font-semibold tracking-wide whitespace-nowrap text-white uppercase">
        <Icon className="size-4 text-flame" aria-hidden /> {title}
      </h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([href, label]) => (
          <li key={label}>
            <Link className="group inline-flex items-center gap-1.5 hover:text-flame" href={href}>
              <ArrowRight className="size-3 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
              <span className="-ml-4 transition-all group-hover:ml-0">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer({ settings }: { settings: EventSettings }) {
  const socials = Object.entries(settings.social_links ?? {}).filter(([k, v]) => SOCIAL[k] && typeof v === "string" && v.startsWith("https://"));
  const contacts = settings.student_contacts ?? [];
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-slate-300">
      <div className="bg-flame absolute inset-x-0 top-0 h-1" aria-hidden />
      <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
      <div className="site-container relative py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.9fr_0.9fr_1.25fr] lg:gap-8">
          {/* Identity */}
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="font-display text-2xl font-extrabold text-white"><EventTitle title={settings.event_title} /></p>
            <p className="mt-1 text-sm font-semibold tracking-wide text-slate-200 uppercase">{settings.event_subtitle}</p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">{settings.tagline} Organized by the {settings.organizer} under {settings.affiliation}.</p>
            <PartnerLogos className="mt-6" compact />
            {socials.length ? (
              <ul className="mt-6 flex gap-2" aria-label="Social media">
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

          {/* Two link groups */}
          <div>
            <LinkColumn title="The Competition" icon={Compass} links={COMPETITION_LINKS} />
          </div>
          <div>
            <LinkColumn title="Results & Certificates" icon={Trophy} links={RESULT_LINKS} />
          </div>

          {/* Contact */}
          <div className="sm:col-span-2 lg:col-span-1">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-white uppercase">
              <Phone className="size-4 text-flame" aria-hidden /> Contact — Student Members
            </h2>
            <ul className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-1 xl:gap-y-2.5">
              {contacts.map((c) => (
                <li key={c.name} className="min-w-0">
                  <p className="font-medium text-white">{c.name}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                    {c.phone ? <a href={telHref(c.phone)} className="flex items-center gap-1.5 tabular-nums hover:text-flame"><Phone className="size-3.5 shrink-0 text-flame" />{c.phone}</a> : null}
                    {c.email ? <a href={`mailto:${c.email}`} className="flex min-w-0 items-center gap-1.5 text-xs break-all hover:text-flame"><Mail className="size-3.5 shrink-0 text-flame" />{c.email}</a> : null}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
              {settings.contact_email ? (
                <p className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-flame" /><a className="hover:text-flame" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></p>
              ) : null}
              <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-flame" /><span>{settings.contact_address || "Sanjivani University, Kopargaon, Maharashtra, India"}</span></p>
              <Link href="/contact" className="inline-flex items-center gap-1 text-xs font-semibold text-flame hover:underline">All contact details <ArrowRight className="size-3" /></Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {settings.edition_year} {settings.organizer}. {settings.event_title} is an activity under {settings.affiliation}. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-flame">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-flame">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
