import { cn } from "@/lib/utils";
import { Reveal } from "./motion";

export function Section({ id, dark = false, className, children }: { id?: string; dark?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("relative overflow-hidden py-20 sm:py-24", dark ? "bg-navy text-white" : "bg-light", className)}>
      {dark ? <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden /> : null}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, description, dark = false, center = false }: { eyebrow: string; title: React.ReactNode; description?: React.ReactNode; dark?: boolean; center?: boolean }) {
  return (
    <Reveal className={cn("mb-12 max-w-3xl", center && "mx-auto text-center")}>
      <p className={cn("mb-3 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase", dark ? "text-cyan" : "text-electric")}>
        <span className="h-px w-6 bg-current" aria-hidden />
        {eyebrow}
      </p>
      <h2 className={cn("text-3xl font-bold sm:text-4xl", dark ? "text-white" : "text-ink")}>{title}</h2>
      {description ? <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-slate-300" : "text-muted")}>{description}</p> : null}
    </Reveal>
  );
}

export function PageHero({ eyebrow, title, description, children }: { eyebrow: string; title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-navy pt-36 pb-16 text-white sm:pb-20">
      <div className="bg-grid animate-grid-pan pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -top-40 right-0 size-[520px] rounded-full bg-electric/25 blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="mb-3 text-xs font-semibold tracking-[0.22em] text-cyan uppercase">{eyebrow}</p>
        <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">{title}</h1>
        {description ? <p className="mt-4 max-w-2xl text-lg text-slate-300">{description}</p> : null}
        {children}
      </div>
    </section>
  );
}
