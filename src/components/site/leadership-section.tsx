import Image from "next/image";
import { Section, SectionHeading } from "./section";
import { Reveal } from "./motion";
import { LEADERSHIP, type Leader } from "@/content/leadership";
import { cn } from "@/lib/utils";

const BADGE_TONE: Record<string, string> = {
  Patron: "bg-electric text-white",
  "Co-Patron": "bg-cyan text-navy-950",
  Dean: "bg-flame text-navy-950",
};

function LeaderCard({ leader, large = false }: { leader: Leader; large?: boolean }) {
  return (
    <article className="card-hover group h-full overflow-hidden rounded-2xl border border-line bg-white">
      <div className={cn("relative overflow-hidden bg-light", large ? "aspect-[6/7]" : "aspect-[6/7]")}>
        <Image
          src={leader.photo}
          alt={leader.name}
          fill
          quality={70}
          sizes={large ? "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 22vw" : "(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"}
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <span className={cn("absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] uppercase shadow-sm", BADGE_TONE[leader.badge] ?? "bg-navy text-white")}>
          {leader.badge}
        </span>
      </div>
      <div className={cn("border-t border-line", large ? "p-5" : "p-4")}>
        <h3 className={cn("font-display font-bold text-ink", large ? "text-lg" : "text-[15px] leading-snug")}>{leader.name}</h3>
        <p className={cn("mt-1.5 font-medium text-muted", large ? "text-sm" : "text-xs leading-relaxed")}>{leader.title}</p>
      </div>
    </article>
  );
}

/** Patrons, co-patrons and deans of Sanjivani University. */
export function LeadershipSection() {
  const [patrons, guiding, academic] = LEADERSHIP;
  const top = [...patrons.leaders, ...guiding.leaders];
  return (
    <Section id="leadership" className="bg-diamond-light">
      <SectionHeading
        center
        eyebrow="Sanjivani University"
        title={<>Leadership &amp; <span className="text-electric">Vision</span></>}
        description="Guided by visionaries who believe in innovation and excellence."
      />
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {top.map((leader, i) => (
          <Reveal key={leader.name} delay={i * 0.05}>
            <LeaderCard leader={leader} large />
          </Reveal>
        ))}
      </div>
      <div className="mt-14">
        <div className="mb-6 text-center">
          <h3 className="font-display text-2xl font-bold text-ink">{academic.heading}</h3>
          <p className="mt-1 text-sm text-muted">{academic.description}</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
          {academic.leaders.map((leader, i) => (
            <Reveal key={leader.name} delay={i * 0.05}>
              <LeaderCard leader={leader} />
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
