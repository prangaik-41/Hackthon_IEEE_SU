import Link from "next/link";
import {
  ArrowRight, BadgeCheck, CalendarDays, Crown, FlaskConical, Lightbulb, MapPin, Presentation, Rocket, Scale,
  ShieldCheck, Target, Users, Wrench, Megaphone, ChevronDown, Sparkles,
} from "lucide-react";
import { Section, SectionHeading } from "./section";
import { Reveal } from "./motion";
import { TechVisual } from "./tech-visual";
import { Countdown } from "./countdown";
import { PartnerLogos } from "./logos";
import { DynamicIcon } from "@/components/icon";
import { buttonClass } from "@/components/ui/button";
import { formatDate, formatDateTime, cn } from "@/lib/utils";
import type { Announcement, Category, Criterion, EventSettings, Faq, ProcessStep, TimelineEvent } from "@/lib/types";

export function HeroSection({ settings, registration }: { settings: EventSettings; registration: { open: boolean; label: string } }) {
  const showCountdown = settings.event_date && new Date(settings.event_date).getTime() > Date.now();
  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden bg-navy pt-28 text-white sm:pt-32">
      <div className="bg-grid animate-grid-pan pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]" aria-hidden />
      <div className="pointer-events-none absolute -top-48 -left-40 size-[620px] rounded-full bg-electric/30 blur-[120px]" aria-hidden />
      <div className="pointer-events-none absolute right-[-10%] bottom-[-20%] size-[520px] rounded-full bg-cyan/15 blur-[120px]" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <Reveal>
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold", registration.open ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 bg-white/5 text-slate-300")}>
              <span className={cn("size-2 rounded-full", registration.open ? "animate-pulse bg-emerald-400" : "bg-slate-400")} />
              {registration.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-xs font-semibold text-cyan">
              <Sparkles className="size-3.5" /> {settings.affiliation}
            </span>
          </div>
          <h1 className="text-[2.6rem] leading-[1.02] font-bold sm:text-6xl lg:text-7xl">
            PROJECT EXHIBITION
            <span className="block text-gradient">&amp; INNOVATION PITCH</span>
          </h1>
          <p className="mt-5 font-display text-xl font-medium text-cyan sm:text-2xl">“{settings.tagline.replace(/^"|"$/g, "")}”</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">{settings.event_description}</p>
          <dl className="mt-7 grid max-w-xl gap-3 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <CalendarDays className="mt-0.5 size-5 text-cyan" aria-hidden />
              <div><dt className="text-xs text-slate-400">Event date</dt><dd className="font-semibold">{settings.event_date ? formatDate(settings.event_date) : "To be announced"}</dd></div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <MapPin className="mt-0.5 size-5 text-cyan" aria-hidden />
              <div><dt className="text-xs text-slate-400">Venue</dt><dd className="font-semibold">{settings.venue || "To be announced"}</dd></div>
            </div>
          </dl>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register-team" className={buttonClass("accent", "lg")}>REGISTER YOUR TEAM <ArrowRight className="size-5" /></Link>
            <Link href="/competition" className={buttonClass("light", "lg")}>EXPLORE THE COMPETITION</Link>
          </div>
          {showCountdown ? <div className="mt-8"><Countdown target={settings.event_date!} label="Event begins in" /></div> : null}
          <div className="mt-10 border-t border-white/10 pt-6">
            <p className="mb-3 text-xs tracking-wide text-slate-400">Organized by the <span className="font-semibold text-white">{settings.organizer}</span> under <span className="font-semibold text-white">{settings.affiliation}</span></p>
            <PartnerLogos />
          </div>
        </Reveal>
        <div className="hidden lg:block"><TechVisual /></div>
      </div>
    </section>
  );
}

const PILLARS = [
  { icon: Lightbulb, title: "Engineering Innovation", text: "Original engineering ideas that move beyond textbooks into working systems." },
  { icon: FlaskConical, title: "Research and Development", text: "Evidence-driven design, experimentation and technical rigour." },
  { icon: Wrench, title: "Prototype Demonstration", text: "Hands-on prototypes demonstrated live to experts and peers." },
  { icon: Rocket, title: "Entrepreneurship & Product Thinking", text: "Viability, users and scale — thinking like product builders." },
  { icon: Target, title: "Real-World Problem Solving", text: "Solutions anchored in genuine social and industrial needs." },
];

export function IntroSection({ settings }: { settings: EventSettings }) {
  return (
    <Section id="about">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionHeading
          eyebrow="About the competition"
          title={<>A launchpad for student-built <span className="text-electric">engineering impact</span></>}
          description={settings.about_text || `The ${settings.event_title} gives student innovators a professional stage to present engineering projects, demonstrate prototypes and pitch technologies to an expert jury — organized by the ${settings.organizer} under ${settings.affiliation}.`}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06} className={cn(i === 4 && "sm:col-span-2")}>
              <div className="card-hover group h-full rounded-2xl border border-line bg-white p-5">
                <span className="mb-4 grid size-11 place-items-center rounded-xl bg-gradient-to-br from-electric to-cyan text-white shadow-lg shadow-electric/25">
                  <p.icon className="size-5" />
                </span>
                <p className="font-mono text-xs text-muted">0{i + 1}</p>
                <h3 className="mt-1 text-lg font-semibold text-ink">{p.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}

const HIGHLIGHTS = [
  { icon: Users, title: "Four innovators per team", text: "Every team has exactly four verified student innovators." },
  { icon: Crown, title: "One designated team leader", text: "The team creator leads, invites members and submits the project." },
  { icon: ShieldCheck, title: "Individual verification", text: "Each member verifies their email and institutional identity separately." },
  { icon: Presentation, title: "Project showcase", text: "Selected projects are featured in the public innovation showcase." },
  { icon: Scale, title: "Expert jury evaluation", text: "Assigned jury members score projects on transparent, weighted criteria." },
  { icon: Megaphone, title: "Innovation pitch", text: "Finalists pitch their technology and its impact to the jury." },
];

export function HighlightsSection({ settings }: { settings: EventSettings }) {
  return (
    <Section dark id="highlights">
      <SectionHeading dark eyebrow="Competition highlights" title="Built like a national innovation challenge" description="A verified, transparent and professionally evaluated competition workflow from registration to results." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HIGHLIGHTS.map((h, i) => (
          <Reveal key={h.title} delay={i * 0.05}>
            <div className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-cyan/40 hover:bg-white/[0.06]">
              <div className="absolute -top-12 -right-12 size-32 rounded-full bg-electric/20 blur-2xl transition group-hover:bg-cyan/25" aria-hidden />
              <h.icon className="relative size-7 text-cyan" aria-hidden />
              <h3 className="relative mt-4 text-lg font-semibold">{h.title}</h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-slate-400">{h.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-6">
        <div className="flex flex-col gap-2 rounded-2xl border border-accent/30 bg-accent/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-accent">Prizes, recognitions &amp; benefits</p>
            <p className="text-sm text-slate-300">{settings.prizes_text || "Official awards and recognitions will be announced by the organizing committee."}</p>
          </div>
          <Link href="/announcements" className={buttonClass("light", "sm")}>View announcements</Link>
        </div>
      </Reveal>
    </Section>
  );
}

export function CategoriesSection({ categories, detailed = false }: { categories: Category[]; detailed?: boolean }) {
  return (
    <Section id="categories">
      <SectionHeading eyebrow="Themes / Categories" title="Competition categories" description="Choose the category that best represents your project. Each category lists its eligibility, project and submission requirements." />
      {categories.length === 0 ? (
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-dashed border-electric/40 bg-white p-10 text-center sm:p-14">
            <div className="bg-grid-light pointer-events-none absolute inset-0" aria-hidden />
            <Sparkles className="relative mx-auto size-10 text-electric" />
            <h3 className="relative mt-4 font-display text-2xl font-bold text-ink">Categories will be announced soon</h3>
            <p className="relative mx-auto mt-2 max-w-lg text-muted">The organizing committee is finalizing the competition themes. Create your account now — you will be notified as soon as categories are published.</p>
            <Link href="/register" className={cn(buttonClass("primary", "md"), "relative mt-6")}>Create your account</Link>
          </div>
        </Reveal>
      ) : (
        <div className={cn("grid gap-5", detailed ? "lg:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.05}>
              <article id={c.slug} className="card-hover flex h-full flex-col rounded-2xl border border-line bg-white p-6">
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image_url} alt="" className="mb-4 h-36 w-full rounded-xl object-cover" />
                ) : null}
                <span className="grid size-12 place-items-center rounded-xl bg-electric/10 text-electric"><DynamicIcon name={c.icon} className="size-6" /></span>
                <h3 className="mt-4 text-xl font-semibold text-ink">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{c.description}</p>
                {detailed ? (
                  <dl className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
                    {([["Eligibility", c.eligibility], ["Project requirements", c.project_requirements], ["Submission requirements", c.submission_requirements], ["Evaluation", c.evaluation_notes]] as const).map(([k, v]) =>
                      v ? (
                        <div key={k}><dt className="font-semibold text-ink">{k}</dt><dd className="prose-content mt-0.5 text-muted">{v}</dd></div>
                      ) : null,
                    )}
                  </dl>
                ) : (
                  <Link href={`/categories#${c.slug}`} className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-electric">
                    View requirements <ArrowRight className="size-4" />
                  </Link>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      )}
    </Section>
  );
}

export function ProcessSection({ steps }: { steps: ProcessStep[] }) {
  return (
    <Section dark id="process">
      <SectionHeading dark eyebrow="How it works" title="Competition process" description="Nine clear stages from account creation to the results announcement." />
      <ol className="relative grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.id} delay={(i % 3) * 0.07}>
            <li className="group relative h-full rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-6 transition hover:border-cyan/40">
              <div className="flex items-center justify-between">
                <span className="font-display text-4xl font-bold text-white/15 transition group-hover:text-cyan/60">{String(s.step_no).padStart(2, "0")}</span>
                <span className="grid size-10 place-items-center rounded-xl bg-electric/20 text-cyan"><DynamicIcon name={s.icon} className="size-5" /></span>
              </div>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              {s.description ? <p className="mt-1 text-sm text-slate-400">{s.description}</p> : null}
            </li>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}

const SETTING_DATE_FOR_KEY: Record<string, keyof EventSettings> = {
  registration_opening: "registration_opens_at",
  registration_closing: "registration_closes_at",
  verification_deadline: "verification_deadline",
  submission_deadline: "project_submission_deadline",
  final_exhibition: "event_date",
};

export function resolveTimeline(events: TimelineEvent[], settings: EventSettings) {
  return events.map((e) => {
    const fallback = e.key ? (settings[SETTING_DATE_FOR_KEY[e.key]] as string | null | undefined) : null;
    return { ...e, starts_at: e.starts_at ?? fallback ?? null };
  });
}

export function TimelineSection({ events, settings }: { events: TimelineEvent[]; settings: EventSettings }) {
  const items = resolveTimeline(events, settings);
  const now = Date.now();
  return (
    <Section id="timeline">
      <SectionHeading eyebrow="Timeline" title="Key dates" description="All dates are set by the organizing committee and shown in Indian Standard Time." />
      <ol className="relative mx-auto max-w-4xl">
        <span className="absolute top-2 bottom-2 left-[19px] w-px bg-gradient-to-b from-electric via-cyan to-accent md:left-1/2" aria-hidden />
        {items.map((e, i) => {
          const past = e.starts_at ? new Date(e.ends_at ?? e.starts_at).getTime() < now : false;
          return (
            <Reveal key={e.id} delay={i * 0.04}>
              <li className={cn("relative mb-6 flex gap-5 md:w-1/2", i % 2 === 0 ? "md:pr-10" : "md:ml-auto md:pl-10")}>
                <span className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 bg-white font-mono text-xs font-bold md:absolute md:top-3", i % 2 === 0 ? "md:-right-5" : "md:-left-5", past ? "border-emerald-500 text-emerald-600" : "border-electric text-electric")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="card-hover w-full rounded-2xl border border-line bg-white p-5">
                  <p className={cn("text-xs font-semibold tracking-wide uppercase", e.starts_at ? "text-electric" : "text-muted")}>
                    {e.starts_at ? formatDateTime(e.starts_at) : "Date to be announced"}
                    {e.ends_at ? ` – ${formatDateTime(e.ends_at)}` : ""}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-ink">{e.title}</h3>
                  {e.description ? <p className="mt-1 text-sm text-muted">{e.description}</p> : null}
                </div>
              </li>
            </Reveal>
          );
        })}
      </ol>
    </Section>
  );
}

export function CriteriaSection({ criteria }: { criteria: Criterion[] }) {
  const total = criteria.reduce((a, c) => a + Number(c.weight), 0) || 1;
  return (
    <Section dark id="evaluation">
      <SectionHeading dark eyebrow="Evaluation" title="Evaluation criteria" description="Weights and maximum scores are configured by the organizing committee. Weighted totals are calculated automatically from jury scores." />
      {criteria.length === 0 ? (
        <p className="text-slate-400">Evaluation criteria will be published by the organizing committee.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {criteria.map((c, i) => {
            const pct = Math.round((Number(c.weight) / total) * 100);
            return (
              <Reveal key={c.id} delay={i * 0.04}>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-semibold">{c.name}</h3>
                    <span className="font-display text-2xl font-bold text-cyan">{pct}%</span>
                  </div>
                  {c.description ? <p className="mt-1 text-sm text-slate-400">{c.description}</p> : null}
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-electric to-cyan" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Scored out of {Number(c.max_score)}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}
    </Section>
  );
}

export function FaqSection({ faqs }: { faqs: Faq[] }) {
  return (
    <Section id="faq">
      <SectionHeading center eyebrow="FAQ" title="Frequently asked questions" />
      <div className="mx-auto max-w-3xl space-y-3">
        {faqs.length === 0 ? <p className="text-center text-muted">FAQs will be published soon.</p> : null}
        {faqs.map((f) => (
          <details key={f.id} className="group rounded-2xl border border-line bg-white open:shadow-md">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.question}
              <ChevronDown className="size-5 shrink-0 text-electric transition group-open:rotate-180" aria-hidden />
            </summary>
            <p className="prose-content px-5 pb-5 text-sm leading-relaxed text-muted">{f.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

export function AnnouncementsStrip({ announcements }: { announcements: Announcement[] }) {
  if (!announcements.length) return null;
  return (
    <Section className="py-14 sm:py-16">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold text-ink">Latest announcements</h2>
        <Link href="/announcements" className="text-sm font-semibold text-electric">View all</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {announcements.slice(0, 3).map((a) => (
          <Link key={a.id} href={`/announcements#${a.id}`} className="card-hover rounded-2xl border border-line bg-white p-5">
            <p className="text-xs font-semibold tracking-wide text-electric uppercase">{a.category.replace("_", " ")} · {formatDate(a.publish_at)}</p>
            <h3 className="mt-2 font-semibold text-ink">{a.title}</h3>
            <p className="mt-1 line-clamp-3 text-sm text-muted">{a.body}</p>
          </Link>
        ))}
      </div>
    </Section>
  );
}

export function CtaSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-electric via-[#1d4fd8] to-navy py-16 text-white">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">Ready to turn your idea into impact?</h2>
          <p className="mt-2 max-w-xl text-blue-100">Assemble your four-member team, complete verification and register your project.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/register-team" className={buttonClass("accent", "lg")}>Register your team <ArrowRight className="size-5" /></Link>
          <Link href="/rules" className={buttonClass("light", "lg")}><BadgeCheck className="size-5" /> Read the rules</Link>
        </div>
      </div>
    </section>
  );
}
