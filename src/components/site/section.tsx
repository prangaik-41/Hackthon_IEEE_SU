import { cn } from "@/lib/utils";
import { Reveal } from "./motion";

export function Section({ id, dark = false, className, children }: { id?: string; dark?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("relative overflow-hidden py-20 sm:py-24", dark ? "bg-navy text-white" : "bg-light", className)}>
      {dark ? <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden /> : null}
      {dark ? <div className="pointer-events-none absolute -top-32 -left-32 size-[420px] rounded-full bg-electric/20 blur-[110px]" aria-hidden /> : null}
      <div className="relative mx-auto max-w-7xl 2xl:max-w-[87.5rem] px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, description, dark = false, center = false }: { eyebrow: string; title: React.ReactNode; description?: React.ReactNode; dark?: boolean; center?: boolean }) {
  return (
    <Reveal className={cn("mb-12 max-w-3xl", center && "mx-auto text-center")}>
      <p className={cn("eyebrow mb-3 inline-flex items-center gap-2", dark ? "text-flame" : "text-electric")}>
        <span className={cn("h-0.5 w-7 rounded-full", dark ? "bg-flame" : "bg-accent")} aria-hidden />
        {eyebrow}
      </p>
      <h2 className={cn("text-3xl font-bold sm:text-4xl", dark ? "text-white" : "text-ink")}>{title}</h2>
      {description ? <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-slate-300" : "text-muted")}>{description}</p> : null}
    </Reveal>
  );
}

export function PageHero({ eyebrow, title, description, children, image }: { eyebrow: string; title: string; description?: React.ReactNode; children?: React.ReactNode; image?: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 pt-40 pb-16 text-white sm:pb-20">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25" />
      ) : null}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#061430_0%,rgba(6,20,48,0.92)_45%,rgba(10,31,68,0.75)_100%)]" aria-hidden />
      <div className="bg-diamond pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="pointer-events-none absolute -top-40 right-0 -z-10 size-[520px] rounded-full bg-flame/15 blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-7xl 2xl:max-w-[87.5rem] px-4 sm:px-6 lg:px-8">
        <p className="eyebrow mb-3 inline-flex items-center gap-2 text-flame"><span className="h-0.5 w-7 rounded-full bg-flame" aria-hidden />{eyebrow}</p>
        <h1 className="max-w-3xl text-4xl font-extrabold sm:text-5xl">{title}</h1>
        {description ? <p className="mt-4 max-w-2xl text-lg text-slate-300">{description}</p> : null}
        {children}
      </div>
    </section>
  );
}
