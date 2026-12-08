import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official marks, in the order requested by the organizers:
 *   1. Sanjivani University (on a white plate so the crest keeps its colours)
 *   2. IEEE Region 10 Student Activities Committee
 *   3. IEEE Student Branch, Sanjivani University
 *   4. IEEE SDG Club, Sanjivani University
 */
export function LogoCluster({
  className, showTitle = true, compact = false, tone = "dark",
}: { className?: string; showTitle?: boolean; compact?: boolean; tone?: "dark" | "light" }) {
  const light = tone === "light";
  const round = cn("shrink-0 rounded-full", light ? "ring-1 ring-line shadow-sm" : "ring-2 ring-white/15", compact ? "size-9" : "size-10 sm:size-11");
  return (
    <span className={cn("flex items-center gap-2 sm:gap-2.5", className)}>
      <span className={cn("grid shrink-0 place-items-center rounded-lg bg-white px-1.5 shadow-sm", light && "ring-1 ring-line", compact ? "h-9" : "h-10 sm:h-11")}>
        <Image src="/brand/su-logo.png" alt="Sanjivani University" width={52} height={48} priority className={cn("w-auto", compact ? "h-7" : "h-8 sm:h-9")} />
      </span>
      <Image
        src={light ? "/brand/ieee-r10-sac.png" : "/brand/ieee-r10-sac-white.png"}
        alt="IEEE Region 10 Student Activities Committee"
        width={1014}
        height={220}
        priority
        className={cn("w-auto shrink-0", compact ? "h-6" : "h-7 sm:h-8")}
      />
      <Image src="/brand/ieee-sb.png" alt="IEEE Student Branch, Sanjivani University" width={48} height={48} priority className={round} />
      <Image src="/brand/ieee-sdg-club.png" alt="IEEE SDG Club, Sanjivani University" width={48} height={48} priority className={round} />
      {showTitle ? (
        <span className={cn("ml-1 hidden border-l pl-3 leading-tight min-[1680px]:block", light ? "border-line" : "border-white/15")}>
          <span className={cn("block font-display text-[15px] font-extrabold tracking-wide", light ? "text-ink" : "text-white")}>
            IEEE <span className={light ? "text-blue-grad" : "text-flame"}>INNOVATE</span> 2K27
          </span>
          <span className={cn("block text-[10px] font-semibold tracking-[0.12em] uppercase", light ? "text-muted" : "text-slate-300")}>Section-Level Exhibition &amp; Pitch</span>
        </span>
      ) : null}
    </span>
  );
}

/** Backwards-compatible alias used by dashboards and auth pages. */
export function BrandMark({ className }: { dark?: boolean; className?: string }) {
  return <LogoCluster className={className} showTitle={false} compact />;
}

export function PartnerLogos({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex flex-wrap items-center", compact ? "gap-x-3 gap-y-3" : "gap-x-5 gap-y-4", className)}>
      <span className={cn("grid place-items-center rounded-xl bg-white", compact ? "h-12 px-2 py-1" : "h-16 px-3 py-1.5")}>
        <Image src="/brand/su-logo.png" alt="Sanjivani University" width={60} height={56} className={cn("w-auto", compact ? "h-10" : "h-13")} />
      </span>
      <Image src="/brand/ieee-r10-sac-white.png" alt="IEEE Region 10 Student Activities Committee" width={1014} height={220} className={cn("w-auto", compact ? "h-8" : "h-11")} />
      <Image src="/brand/ieee-sb.png" alt="IEEE Student Branch, Sanjivani University" width={64} height={64} className={compact ? "size-11" : "size-14"} />
      <Image src="/brand/ieee-sdg-club.png" alt="IEEE SDG Club, Sanjivani University" width={64} height={64} className={compact ? "size-11" : "size-14"} />
    </div>
  );
}
