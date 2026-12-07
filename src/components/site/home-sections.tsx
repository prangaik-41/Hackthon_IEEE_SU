import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, BadgeCheck, Building2, CalendarDays, ChevronDown, Crown, Flag, FlaskConical, Globe2, Layers, Lightbulb, Megaphone,
  Presentation, Rocket, Scale, ShieldCheck, Sparkles, Target, Users, Wrench,
} from "lucide-react";
import { Section, SectionHeading } from "./section";
import { Reveal } from "./motion";
import { Countdown } from "./countdown";
import { HeroGlobe } from "./hero-globe";
import { CompetitionTrack, type TrackStage } from "./competition-track";
import { DynamicIcon } from "@/components/icon";
import { LinkedInIcon, InstagramIcon } from "@/components/brand-icons";
import { buttonClass } from "@/components/ui/button";
import { formatDate, formatRange, formatWhen, cn } from "@/lib/utils";
import type { Announcement, Category, Criterion, EventSettings, Faq, PastEvent, ProcessStep, Round, TimelineEvent } from "@/lib/types";

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------
function shortDate(v: string | null | undefined) {
  return v ? formatDate(v) : "Dates TBA";
}

function rangeOrTba(start: string | null | undefined, end: string | null | undefined) {
  return start ? formatRange(start, end) : end ? `Until ${formatDate(end)}` : "Dates TBA";
}

/** Round 1 Registration → Round 2 Second Round → Round 3 Grand Finale → Results. */
export function buildTrack(settings: EventSettings, rounds: Round[]): TrackStage[] {
  const byNo = (n: number) => rounds.find((r) => r.round_no === n);
  const r1 = byNo(1), r2 = byNo(2), r3 = byNo(3);
  return [
    { label: "Round 1", sub: "Registration", date: rangeOrTba(r1?.starts_at ?? settings.registration_opens_at, r1?.ends_at ?? settings.registration_closes_at) },
    { label: "Round 2", sub: "Second round", date: rangeOrTba(r2?.starts_at, r2?.ends_at ?? settings.project_submission_deadline) },
    { label: "Round 3", sub: "Grand Finale · Offline", date: shortDate(r3?.starts_at ?? settings.event_date) },
    { label: "Results", sub: "Winners announced", date: settings.results_published ? "Published" : "After the Grand Finale" },
  ];
}

/**
 * Current stage for the trackers: 0 Round 1 · 1 Round 2 · 2 Round 3 · 3 Results.
 * Advances automatically with the published dates; the admin setting can move it further.
 */
export function effectiveStage(settings: EventSettings, rounds: Round[]): number {
  const now = Date.now();
  const at = (v: string | null | undefined) => (v ? new Date(v).getTime() : Number.POSITIVE_INFINITY);
  const r1 = rounds.find((r) => r.round_no === 1);
  const r3 = rounds.find((r) => r.round_no === 3);
  let byDate = 0;
  if (now > at(r1?.ends_at ?? settings.registration_closes_at)) byDate = 1;
  if (now >= at(r3?.starts_at ?? settings.event_date)) byDate = 2;
  if (settings.results_published) byDate = 3;
  return Math.min(3, Math.max(settings.current_stage ?? 0, byDate));
}

/** Renders "IEEE INNOVATE 2K26" with the middle word highlighted. */
export function EventTitle({ title, highlightClassName = "text-flame" }: { title: string; highlightClassName?: string }) {
  const parts = title.trim().split(/\s+/);
  if (parts.length < 3) return <>{title}</>;
  return (
    <>
      {parts[0]} <span className={highlightClassName}>{parts.slice(1, -1).join(" ")}</span> {parts[parts.length - 1]}
    </>
  );
}

export function HeroSection({ settings, registration, rounds, domainCount = 0 }: { settings: EventSettings; registration: { open: boolean; label: string }; events?: PastEvent[]; rounds: Round[]; domainCount?: number }) {
  const showCountdown = settings.event_date && new Date(settings.event_date).getTime() > Date.now();
  const tagline = settings.tagline.replace(/^"|"$/g, "");
  return (
    <section className="bg-hero-light relative isolate flex flex-col overflow-hidden pt-[104px] lg:min-h-[100svh] lg:pt-[112px]">
      {/* 3D innovation-network globe */}
      <HeroGlobe className="pointer-events-none absolute top-16 right-[-45%] -z-10 aspect-square w-[130vw] opacity-35 sm:right-[-25%] sm:w-[90vw] sm:opacity-50 lg:top-1/2 lg:right-[-14%] lg:w-[min(64vw,1150px)] lg:-translate-y-[42%] lg:opacity-100" />
      <div className="bg-grid-light pointer-events-none absolute inset-0 -z-20 [mask-image:linear-gradient(180deg,black,transparent_85%)]" aria-hidden />

      <div className="site-container grid flex-1 items-center gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] lg:gap-12 lg:py-8 xl:gap-20">
        <Reveal className="max-w-[880px] 2xl:max-w-[1020px]">
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm", registration.open ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-line bg-white text-slate-600")}>
              <span className={cn("size-2 rounded-full", registration.open ? "animate-pulse bg-emerald-500" : "bg-amber-400")} />
              {registration.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-electric/20 bg-electric/5 px-3 py-1 text-xs font-semibold text-electric">
              <Sparkles className="size-3.5" /> {settings.organizer} · {settings.affiliation}
            </span>
          </div>
          <h1 className="font-extrabold text-ink">
            <span className="sr-only">{settings.event_title} — {settings.event_subtitle}</span>
            <span aria-hidden className="block text-[clamp(2.7rem,5.3vw,6.3rem)] leading-[0.98] tracking-[-0.02em] lg:whitespace-nowrap">
              <EventTitle title={settings.event_title} highlightClassName="text-blue-grad" />
            </span>
            <span aria-hidden className="mt-4 block font-display text-[clamp(0.95rem,1.35vw,1.6rem)] font-bold tracking-[0.06em] text-navy/80 uppercase">
              {settings.event_subtitle}
            </span>
          </h1>
          <p className="mt-5 font-display text-xl font-semibold text-electric sm:text-2xl xl:text-[1.7rem]">“{tagline}”</p>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg 2xl:max-w-3xl 2xl:text-xl">{settings.event_description}</p>
          <dl className="mt-7 grid gap-3 text-sm sm:flex sm:flex-wrap">
            {[
              { icon: CalendarDays, label: "Round 1 · Registration", value: rangeOrTba(settings.registration_opens_at, settings.registration_closes_at) },
              { icon: Building2, label: "Grand Finale · Offline", value: settings.event_date ? formatDate(settings.event_date) : "To be announced" },
              { icon: Users, label: "Format", value: `Teams of 2–4 · ${rounds.length || 3} rounds${domainCount ? ` · ${domainCount} domains` : ""}` },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-line bg-white/85 px-4 py-3 shadow-sm backdrop-blur">
                <span className="grid size-9 place-items-center rounded-xl bg-electric/10 text-electric"><item.icon className="size-4.5" aria-hidden /></span>
                <div>
                  <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">{item.label}</dt>
                  <dd className="font-semibold text-ink">{item.value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register-team" className={buttonClass("primary", "lg", "px-8")}>Register your team <ArrowRight className="size-5" /></Link>
            <Link href="/competition" className={buttonClass("outline", "lg", "px-8")}>Explore the competition</Link>
          </div>
          {settings.payment_required ? (
            <p className="mt-4 text-sm text-slate-600">
              Registration fee per team: <strong className="text-ink">₹{settings.fee_ieee_member}</strong> for IEEE student members ·{" "}
              <strong className="text-ink">₹{settings.fee_non_member}</strong> for non-IEEE members
            </p>
          ) : null}
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-slate-500">
            {["Sanjivani University", "IEEE Region 10", "IEEE Student Branch", "IEEE SDG Club"].map((name) => (
              <li key={name} className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-electric" aria-hidden />{name}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.15} className="space-y-4">
          <CompetitionTrack
            dark={false}
            vertical
            className="border-white/70 bg-white/80 shadow-[0_30px_80px_-30px_rgb(10_31_68/0.45)] backdrop-blur-xl"
            stages={buildTrack(settings, rounds)}
            current={effectiveStage(settings, rounds)}
          />
          {showCountdown ? (
            <div className="rounded-3xl border border-white/70 bg-white/80 p-5 shadow-[0_30px_80px_-30px_rgb(10_31_68/0.45)] backdrop-blur-xl">
              <Countdown tone="light" target={settings.event_date!} label="Grand Finale begins in" liveText="The Grand Finale is live!" />
            </div>
          ) : null}
        </Reveal>
      </div>
      <a href="#stats" className="mb-5 hidden flex-col items-center gap-1 self-center text-[11px] font-semibold tracking-[0.3em] text-slate-400 uppercase transition hover:text-electric lg:flex" aria-label="Scroll to competition highlights">
        Scroll <ChevronDown className="size-4 animate-bounce" />
      </a>
    </section>
  );
}

/** Key facts directly under the hero. */
export function StatsStrip({ domainCount, roundCount, finaleDate }: { domainCount: number; roundCount: number; finaleDate?: string | null }) {
  const stats = [
    { icon: Layers, value: String(domainCount || 12), label: "Competition domains" },
    { icon: Flag, value: String(roundCount || 3), label: "Rounds · Registration → Second Round → Grand Finale" },
    { icon: Users, value: "2–4", label: "Innovators per team" },
    { icon: Building2, value: finaleDate ? formatDate(finaleDate).replace(/\s\d{4}$/, "") : "1", label: finaleDate ? `Grand Finale (Offline) ${new Date(finaleDate).getUTCFullYear()} · Sanjivani University` : "Grand Finale at Sanjivani University" },
  ];
  return (
    <section id="stats" className="relative border-y border-line bg-white py-10 sm:py-12">
      <div className="site-container grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <Reveal key={stat.label} delay={i * 0.05}>
            <div className="card-hover flex h-full flex-col items-start gap-3 rounded-2xl border border-line bg-light/60 p-5 sm:flex-row sm:items-center sm:gap-4 sm:p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-electric/10 text-electric"><stat.icon className="size-6" aria-hidden /></span>
              <div>
                <p className="font-display text-3xl font-extrabold text-ink sm:text-4xl">{stat.value}</p>
                <p className="mt-0.5 text-sm font-medium text-muted">{stat.label}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------
const PILLARS = [
  { icon: Lightbulb, title: "Engineering Innovation", text: "Original engineering ideas that move beyond textbooks into working systems." },
  { icon: FlaskConical, title: "Research and Development", text: "Evidence-driven design, experimentation and technical rigour." },
  { icon: Wrench, title: "Prototype Demonstration", text: "Hands-on prototypes demonstrated live to experts and peers." },
  { icon: Rocket, title: "Entrepreneurship & Product Thinking", text: "Viability, users and scale — thinking like product builders." },
  { icon: Target, title: "Real-World Problem Solving", text: "Solutions anchored in genuine social and industrial needs." },
];

export function IntroSection({ settings, photo }: { settings: EventSettings; photo?: string | null }) {
  return (
    <Section id="about" className="bg-diamond-light">
      <div className="grid items-start gap-12 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <SectionHeading
            eyebrow="About the competition"
            title={<>A launchpad for student-built <span className="text-electric">engineering impact</span></>}
            description={settings.about_text || `The ${settings.event_title} gives student innovators a professional stage to present engineering projects, demonstrate prototypes and pitch technologies to an expert jury — organized by the ${settings.organizer} under ${settings.affiliation}.`}
          />
          {photo ? (
            <Reveal className="relative hidden aspect-[4/3] overflow-hidden rounded-3xl shadow-xl lg:block">
              <Image src={photo} alt="Students at an IEEE Student Branch, Sanjivani University event" fill sizes="45vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 to-transparent" />
              <p className="absolute bottom-4 left-5 right-5 text-sm font-semibold text-white">IEEE Student Branch, Sanjivani University — Advancing Technology for Humanity</p>
            </Reveal>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06} className={cn(i === 4 && "sm:col-span-2")}>
              <div className="card-hover group h-full rounded-2xl border border-line bg-white p-5">
                <span className="mb-4 grid size-11 place-items-center rounded-xl bg-ieee text-white shadow-lg shadow-electric/25 transition group-hover:bg-flame group-hover:text-navy-950">
                  <p.icon className="size-5" />
                </span>
                <p className="font-display text-xs font-bold text-accent">0{i + 1}</p>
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

// ---------------------------------------------------------------------------
// Three rounds
// ---------------------------------------------------------------------------
const MODE_META = {
  registration: { icon: BadgeCheck, badge: "Registration · online", tone: "from-emerald-400/20" },
  online: { icon: Globe2, badge: "Online", tone: "from-cyan/25" },
  submission: { icon: Presentation, badge: "PPT submission", tone: "from-electric/30" },
  offline: { icon: Building2, badge: "Offline · on campus", tone: "from-flame/25" },
} as const;

export function RoundsSection({ rounds, currentStage }: { rounds: Round[]; currentStage: number }) {
  const list = rounds.filter((r) => r.is_active).sort((a, b) => (a.round_no ?? a.sort_order) - (b.round_no ?? b.sort_order)).slice(0, 3);
  return (
    <Section dark id="rounds">
      <SectionHeading dark eyebrow="Competition format" title={<>Three rounds. <span className="text-flame">One stage.</span></>} description="Register your team, compete in the second round with your project and presentation, and pitch live at the offline Grand Finale at Sanjivani University." />
      <div className="relative grid gap-5 md:grid-cols-3">
        {list.map((r, i) => {
          const meta = MODE_META[r.mode ?? "online"];
          const no = r.round_no ?? i + 1;
          const state = currentStage > no - 1 ? "Completed" : currentStage === no - 1 ? "Live now" : "Upcoming";
          return (
            <Reveal key={r.id} delay={i * 0.1}>
              <article className={cn("relative h-full overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b to-transparent p-6", meta.tone)}>
                <div className="flex items-start justify-between">
                  <span className="relative grid size-14 place-items-center rounded-2xl bg-navy-950 ring-1 ring-white/15">
                    <meta.icon className="size-6 text-flame" />
                  </span>
                  <span className={cn("rounded-full px-3 py-1 text-[11px] font-bold tracking-wide uppercase", state === "Live now" ? "bg-flame text-navy-950" : state === "Completed" ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-slate-300")}>{state}</span>
                </div>
                <span className="pointer-events-none absolute -right-2 -bottom-6 font-display text-[8rem] leading-none font-extrabold text-white/[0.05]" aria-hidden>0{no}</span>
                <h3 className="mt-6 text-xl font-bold">{r.name.replace(/^Round \d+\s*[—-]\s*/, "")}</h3>
                <p className="mt-1 text-xs font-semibold tracking-wide text-flame uppercase">Round {no} · {meta.badge}</p>
                {r.description ? <p className="mt-3 text-sm leading-relaxed text-slate-300">{r.description}</p> : null}
                <dl className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-slate-400">When</dt><dd className="text-right font-medium">{formatRange(r.starts_at, r.ends_at)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-400">Where</dt><dd className="text-right font-medium">{r.venue ?? "—"}</dd></div>
                </dl>
              </article>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Previous events
// ---------------------------------------------------------------------------
export function PastEventsSection({ events, social }: { events: PastEvent[]; social: Record<string, string> }) {
  if (!events.length) return null;
  const featured = events.filter((e) => e.is_featured);
  // A light overview: three recent events with one small cover image each (full details on /events).
  const list = (featured.length >= 3 ? featured : events).slice(0, 3);
  return (
    <section id="events" className="relative overflow-hidden bg-navy-950 py-20 text-white sm:py-24">
      <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative site-container">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <SectionHeading dark eyebrow="IEEE SB Sanjivani University" title={<>Our previous <span className="text-flame">events</span></>} description="Talks, competitions and celebrations organized by the IEEE Student Branch — the community behind this competition." />
          <div className="flex gap-2 pb-12">
            <Link href="/events" className={buttonClass("light", "sm")}>All events</Link>
            {social.linkedin ? <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("light", "sm")}><LinkedInIcon className="size-4" /> LinkedIn</a> : null}
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {list.map((e, i) => (
            <Reveal key={e.id} delay={i * 0.06}>
              <Link href={`/events#${e.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-midnight transition hover:border-flame/50">
                <div className="relative aspect-[16/9] overflow-hidden bg-navy">
                  {e.cover_image ? (
                    <Image src={e.cover_image} alt={`${e.title} — IEEE SB Sanjivani University`} fill quality={60} sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  ) : null}
                  {e.category ? <span className="absolute top-3 left-3 rounded-full bg-flame px-3 py-1 text-[11px] font-bold tracking-wide text-navy-950 uppercase">{e.category}</span> : null}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="flex items-center gap-1.5 text-xs text-slate-400"><CalendarDays className="size-3.5 text-flame" />{e.date_label}</p>
                  <h3 className="mt-2 font-display text-lg font-bold text-white">{e.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-300">{e.summary}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-flame">Event details <ArrowRight className="size-4" /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Highlights
// ---------------------------------------------------------------------------
const HIGHLIGHTS = [
  { icon: Users, title: "2–4 innovators per team", text: "Every team has two to four verified student innovators." },
  { icon: Crown, title: "One designated team leader", text: "The team creator leads, invites members and submits the project." },
  { icon: ShieldCheck, title: "Individual verification", text: "Each member verifies their email and institutional identity separately." },
  { icon: Presentation, title: "Project showcase", text: "Selected projects are featured in the public innovation showcase." },
  { icon: Scale, title: "Expert jury evaluation", text: "Assigned jury members score projects on transparent, weighted criteria." },
  { icon: Megaphone, title: "Innovation pitch", text: "Finalists pitch their technology and its impact to the jury." },
];

export function HighlightsSection({ settings }: { settings: EventSettings }) {
  return (
    <Section id="highlights" className="bg-diamond-light">
      <SectionHeading eyebrow="Competition highlights" title="Built like a national innovation challenge" description="A verified, transparent and professionally evaluated competition workflow from registration to results." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HIGHLIGHTS.map((h, i) => (
          <Reveal key={h.title} delay={i * 0.05}>
            <div className="card-hover group relative h-full overflow-hidden rounded-2xl border border-line bg-white p-6">
              <span className="absolute top-0 left-0 h-1 w-0 bg-flame transition-all duration-500 group-hover:w-full" aria-hidden />
              <h.icon className="size-7 text-electric transition group-hover:text-accent" aria-hidden />
              <h3 className="mt-4 text-lg font-semibold text-ink">{h.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{h.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-6">
        <div className="flex flex-col gap-3 rounded-2xl bg-navy p-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-flame">Prizes, recognitions &amp; benefits</p>
            <p className="text-sm text-slate-300">{settings.prizes_text || "Official awards and recognitions will be announced by the organizing committee."}</p>
          </div>
          <Link href="/announcements" className={buttonClass("light", "sm")}>View announcements</Link>
        </div>
      </Reveal>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Competition domains (stored as categories)
// ---------------------------------------------------------------------------
const DOMAIN_ACCENTS = [
  { tile: "bg-emerald-500/12 text-emerald-600", bar: "bg-emerald-500" },
  { tile: "bg-rose-500/12 text-rose-600", bar: "bg-rose-500" },
  { tile: "bg-sky-500/12 text-sky-600", bar: "bg-sky-500" },
  { tile: "bg-green-600/12 text-green-700", bar: "bg-green-600" },
  { tile: "bg-violet-500/12 text-violet-600", bar: "bg-violet-500" },
  { tile: "bg-amber-500/15 text-amber-600", bar: "bg-amber-500" },
  { tile: "bg-indigo-500/12 text-indigo-600", bar: "bg-indigo-500" },
  { tile: "bg-cyan-500/12 text-cyan-600", bar: "bg-cyan-500" },
  { tile: "bg-lime-500/15 text-lime-700", bar: "bg-lime-500" },
  { tile: "bg-red-500/12 text-red-600", bar: "bg-red-500" },
  { tile: "bg-blue-600/12 text-blue-700", bar: "bg-blue-600" },
  { tile: "bg-orange-500/15 text-orange-600", bar: "bg-orange-500" },
];

export function CategoriesSection({ categories, detailed = false }: { categories: Category[]; detailed?: boolean }) {
  return (
    <Section id="categories" className="bg-diamond-light">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <SectionHeading
          eyebrow="Competition domains"
          title={<>{categories.length ? `${categories.length} domains.` : "Domains."} <span className="text-electric">One mission — real-world impact.</span></>}
          description="Choose the domain that best represents your project when you register your team. Every domain is evaluated on the same published criteria."
        />
        {!detailed && categories.length ? (
          <Link href="/categories" className={cn(buttonClass("outline", "sm"), "mb-12")}>View all domains <ArrowRight className="size-4" /></Link>
        ) : null}
      </div>
      {categories.length === 0 ? (
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-ieee p-10 text-center text-white sm:p-14">
            <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
            <Sparkles className="relative mx-auto size-10 text-flame" />
            <h3 className="relative mt-4 font-display text-2xl font-bold">Domains will be announced soon</h3>
            <p className="relative mx-auto mt-2 max-w-lg text-slate-200">The organizing committee is finalizing the competition domains.</p>
            <Link href="/register" className={cn(buttonClass("accent", "md"), "relative mt-6")}>Create your account</Link>
          </div>
        </Reveal>
      ) : (
        <ol className={cn("grid gap-4", detailed ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4")}>
          {categories.map((c, i) => {
            const accent = DOMAIN_ACCENTS[i % DOMAIN_ACCENTS.length];
            const extra = ([["Eligibility", c.eligibility], ["Project requirements", c.project_requirements], ["Submission requirements", c.submission_requirements], ["Evaluation", c.evaluation_notes]] as const).filter(([, v]) => v);
            return (
              <Reveal key={c.id} delay={(i % 4) * 0.05}>
                <li id={c.slug} className="card-hover group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white p-5">
                  <span className={cn("absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100", accent.bar)} aria-hidden />
                  <div className="flex items-start justify-between gap-3">
                    <span className={cn("grid size-12 place-items-center rounded-xl transition group-hover:scale-105", accent.tile)}>
                      <DynamicIcon name={c.icon} className="size-6" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-ink/10 transition group-hover:text-ink/20">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-4 font-display text-[17px] leading-snug font-bold text-ink">{c.title}</h3>
                  <p className={cn("mt-2 text-sm leading-relaxed text-muted", !detailed && "line-clamp-3")}>{c.description}</p>
                  {detailed && extra.length ? (
                    <dl className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
                      {extra.map(([k, v]) => (
                        <div key={k}><dt className="font-semibold text-ink">{k}</dt><dd className="prose-content mt-0.5 text-muted">{v}</dd></div>
                      ))}
                    </dl>
                  ) : null}
                </li>
              </Reveal>
            );
          })}
        </ol>
      )}
      {categories.length ? (
        <Reveal className="mt-8">
          <div className="flex flex-col gap-3 rounded-2xl bg-navy p-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-300"><span className="font-semibold text-white">Not sure where your project fits?</span> Choose <span className="font-semibold text-flame">Open Innovation</span>, or ask our student team on the Contact page.</p>
            <Link href="/register-team" className={buttonClass("accent", "sm")}>Register your team <ArrowRight className="size-4" /></Link>
          </div>
        </Reveal>
      ) : null}
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Process, timeline, criteria, FAQ
// ---------------------------------------------------------------------------
export function ProcessSection({ steps }: { steps: ProcessStep[] }) {
  return (
    <Section dark id="process">
      <SectionHeading dark eyebrow="How it works" title="Competition process" description="Nine clear stages from account creation to the results announcement." />
      <ol className="relative grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.id} delay={(i % 3) * 0.07}>
            <li className="group relative h-full rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-6 transition hover:border-flame/50">
              <div className="flex items-center justify-between">
                <span className="font-display text-4xl font-extrabold text-white/15 transition group-hover:text-flame/70">{String(s.step_no).padStart(2, "0")}</span>
                <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-flame"><DynamicIcon name={s.icon} className="size-5" /></span>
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
    <Section id="timeline" className="bg-diamond-light">
      <SectionHeading eyebrow="Timeline" title="Key dates" description="All dates are set by the organizing committee and shown in Indian Standard Time." />
      <ol className="relative mx-auto max-w-4xl">
        <span className="absolute top-2 bottom-2 left-[19px] w-0.5 bg-gradient-to-b from-electric via-cyan to-flame md:left-1/2" aria-hidden />
        {items.map((e, i) => {
          const past = e.starts_at ? new Date(e.ends_at ?? e.starts_at).getTime() < now : false;
          const isRound = /^Round \d/.test(e.title);
          return (
            <Reveal key={e.id} delay={i * 0.04}>
              <li className={cn("relative mb-6 flex gap-5 md:w-1/2", i % 2 === 0 ? "md:pr-10" : "md:ml-auto md:pl-10")}>
                <span className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 font-display text-xs font-bold md:absolute md:top-3", i % 2 === 0 ? "md:-right-5" : "md:-left-5", past ? "border-emerald-500 bg-white text-emerald-600" : isRound ? "border-flame bg-flame text-navy-950" : "border-electric bg-white text-electric")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className={cn("card-hover w-full rounded-2xl border bg-white p-5", isRound ? "border-flame/50" : "border-line")}>
                  <p className={cn("text-xs font-semibold tracking-wide uppercase", e.starts_at ? "text-electric" : "text-muted")}>
                    {e.starts_at ? (e.ends_at ? formatRange(e.starts_at, e.ends_at) : formatWhen(e.starts_at)) : "Date to be announced"}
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
                    <span className="font-display text-2xl font-bold text-flame">{pct}%</span>
                  </div>
                  {c.description ? <p className="mt-1 text-sm text-slate-400">{c.description}</p> : null}
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="bg-flame h-full rounded-full" style={{ width: `${pct}%` }} />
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
          <details key={f.id} className="group rounded-2xl border border-line bg-white open:border-flame/50 open:shadow-md">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.question}
              <ChevronDown className="size-5 shrink-0 text-accent transition group-open:rotate-180" aria-hidden />
            </summary>
            <p className="prose-content px-5 pb-5 text-sm leading-relaxed text-muted">{f.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Social, announcements, CTA
// ---------------------------------------------------------------------------
export function SocialSection({ social }: { social: Record<string, string> }) {
  if (!social.linkedin && !social.instagram) return null;
  return (
    <Section className="py-16 sm:py-20">
      <div className="grid gap-5 md:grid-cols-[1fr_1fr_1fr] md:items-stretch">
        <Reveal>
          <div className="h-full">
            <p className="eyebrow text-electric">Stay connected</p>
            <h2 className="mt-3 text-3xl font-bold text-ink">Follow IEEE SB Sanjivani University</h2>
            <p className="mt-3 text-muted">Event photos, announcements, results and behind-the-scenes from the branch — follow us for every update on the competition.</p>
          </div>
        </Reveal>
        {social.linkedin ? (
          <Reveal delay={0.08}>
            <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="card-hover group flex h-full flex-col justify-between rounded-3xl bg-[#0a66c2] p-6 text-white">
              <LinkedInIcon className="size-9" />
              <div className="mt-8">
                <p className="text-sm text-blue-100">LinkedIn</p>
                <p className="font-display text-xl font-bold">IEEE Student Branch – Sanjivani University</p>
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">Follow on LinkedIn <ArrowRight className="size-4 transition group-hover:translate-x-1" /></p>
              </div>
            </a>
          </Reveal>
        ) : null}
        {social.instagram ? (
          <Reveal delay={0.16}>
            <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="card-hover group flex h-full flex-col justify-between rounded-3xl bg-[linear-gradient(135deg,#f58529,#dd2a7b_50%,#8134af_80%,#515bd4)] p-6 text-white">
              <InstagramIcon className="size-9" />
              <div className="mt-8">
                <p className="text-sm text-pink-100">Instagram</p>
                <p className="font-display text-xl font-bold">@ieee_sanjivani_university</p>
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">Follow on Instagram <ArrowRight className="size-4 transition group-hover:translate-x-1" /></p>
              </div>
            </a>
          </Reveal>
        ) : null}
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
            <p className="text-xs font-semibold tracking-wide text-accent uppercase">{a.category.replace("_", " ")} · {formatDate(a.publish_at)}</p>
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
    <section className="relative overflow-hidden bg-ieee py-16 text-white">
      <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-flame/30 blur-[100px]" aria-hidden />
      <div className="site-container relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">Ready to turn your idea into <span className="text-flame">impact?</span></h2>
          <p className="mt-2 max-w-xl text-blue-100">Assemble your team of 2–4 innovators, complete verification and register your project.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/register-team" className={buttonClass("accent", "lg")}>Register your team <ArrowRight className="size-5" /></Link>
          <Link href="/rules" className={buttonClass("light", "lg")}><BadgeCheck className="size-5" /> Read the rules</Link>
        </div>
      </div>
    </section>
  );
}
