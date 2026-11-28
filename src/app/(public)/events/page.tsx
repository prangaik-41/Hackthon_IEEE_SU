import Image from "next/image";
import { CalendarDays, MapPin, Mic2, Sparkles } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { Reveal } from "@/components/site/motion";
import { PhotoMarquee } from "@/components/site/photo-marquee";
import { LinkedInIcon, InstagramIcon } from "@/components/brand-icons";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { getPastEvents, getSettings } from "@/lib/data";

export const metadata = { title: "Previous Events — IEEE SB Sanjivani University" };

export default async function EventsPage() {
  const [events, settings] = await Promise.all([getPastEvents(), getSettings()]);
  const social = settings.social_links ?? {};
  return (
    <>
      <PageHero eyebrow="IEEE Student Branch · Sanjivani University" title="Previous events" description="Expert talks, competitions, club launches and celebrations organized by the IEEE Student Branch, Sanjivani University." image={events[0]?.cover_image ?? undefined}>
        <div className="mt-6 flex flex-wrap gap-2">
          {social.linkedin ? <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("light", "sm")}><LinkedInIcon className="size-4" /> LinkedIn</a> : null}
          {social.instagram ? <a href={social.instagram} target="_blank" rel="noopener noreferrer" className={buttonClass("light", "sm")}><InstagramIcon className="size-4" /> Instagram</a> : null}
        </div>
      </PageHero>
      <Section className="bg-diamond-light">
        {events.length === 0 ? <EmptyState icon={Sparkles} title="Events will be added soon" /> : (
          <div className="space-y-10">
            {events.map((e, i) => (
              <Reveal key={e.id}>
                <article id={e.slug} className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-sm lg:grid-cols-2">
                  <div className={`grid gap-1 bg-navy-950 p-1 ${e.gallery.length > 1 ? "grid-cols-2" : ""} ${i % 2 ? "lg:order-2" : ""}`}>
                    {e.gallery.slice(0, 4).map((src, j) => (
                      <a key={src} href={src} target="_blank" rel="noopener noreferrer" className={`relative block overflow-hidden ${e.gallery.length === 3 && j === 0 ? "col-span-2" : ""} ${e.gallery.length > 1 ? "aspect-[4/3]" : "aspect-[4/3] lg:aspect-auto lg:min-h-full"}`}>
                        <Image src={src} alt={`${e.title} — photo ${j + 1}`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover transition duration-500 hover:scale-105" />
                      </a>
                    ))}
                  </div>
                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap gap-2">
                      {e.category ? <span className="rounded-full bg-flame/15 px-3 py-1 text-xs font-bold tracking-wide text-ember uppercase">{e.category}</span> : null}
                      {e.mode ? <span className="rounded-full bg-electric/10 px-3 py-1 text-xs font-semibold text-electric">{e.mode}</span> : null}
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-ink">{e.title}</h2>
                    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4 text-accent" />{e.date_label}</span>
                      {e.venue ? <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-accent" />{e.venue}</span> : null}
                    </p>
                    <p className="mt-4 leading-relaxed text-ink">{e.summary}</p>
                    {e.highlights ? (
                      <ul className="mt-4 space-y-1.5 text-sm text-muted">
                        {e.highlights.split("\n").filter(Boolean).map((h) => <li key={h} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rotate-45 bg-accent" aria-hidden />{h}</li>)}
                      </ul>
                    ) : null}
                    {e.guests ? <p className="mt-4 flex gap-2 text-sm text-muted"><Mic2 className="mt-0.5 size-4 shrink-0 text-electric" /><span>{e.guests}</span></p> : null}
                    {e.source_url ? (
                      <a href={e.source_url} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm", "mt-6")}><LinkedInIcon className="size-4 text-[#0a66c2]" /> View the original post</a>
                    ) : null}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </Section>
      <section className="bg-navy-950 py-14">
        <PhotoMarquee photos={events.flatMap((e) => e.gallery.map((src) => ({ src, alt: e.title })))} />
      </section>
    </>
  );
}
