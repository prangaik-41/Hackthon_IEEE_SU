import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official marks, in order: Sanjivani University (on a white plate so the crest keeps its colours),
 * IEEE Student Branch Sanjivani University, IEEE SDG Club Sanjivani University, and
 * IEEE Region 10 Student Activities Committee.
 */
export function LogoCluster({ className, showTitle = true, compact = false }: { className?: string; showTitle?: boolean; compact?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2 sm:gap-2.5", className)}>
      <span className={cn("grid shrink-0 place-items-center rounded-lg bg-white px-1.5 shadow-sm", compact ? "h-9" : "h-10 sm:h-11")}>
        <Image src="/brand/su-logo.png" alt="Sanjivani University" width={52} height={48} priority className={cn("w-auto", compact ? "h-7" : "h-8 sm:h-9")} />
      </span>
      <Image src="/brand/ieee-sb.png" alt="IEEE Student Branch, Sanjivani University" width={48} height={48} priority className={cn("shrink-0 rounded-full ring-2 ring-white/15", compact ? "size-9" : "size-10 sm:size-11")} />
      <Image src="/brand/ieee-sdg-club.png" alt="IEEE SDG Club, Sanjivani University" width={48} height={48} priority className={cn("shrink-0 rounded-full ring-2 ring-white/15", compact ? "size-9" : "size-10 sm:size-11")} />
      <Image
        src="/brand/ieee-r10-sac-white.png"
        alt="IEEE Region 10 Student Activities Committee"
        width={1014}
        height={220}
        priority
        className={cn("w-auto shrink-0", compact ? "h-6" : "h-7 sm:h-8")}
      />
      {showTitle ? (
        <span className="ml-1 hidden border-l border-white/15 pl-3 leading-tight 2xl:block">
          <span className="block font-display text-[13px] font-bold tracking-wide text-white">PROJECT EXHIBITION</span>
          <span className="block text-[11px] font-semibold tracking-[0.18em] text-flame uppercase">&amp; Innovation Pitch</span>
        </span>
      ) : null}
    </span>
  );
}

/** Backwards-compatible alias used by dashboards and auth pages. */
export function BrandMark({ className }: { dark?: boolean; className?: string }) {
  return <LogoCluster className={className} showTitle={false} compact />;
}

export function PartnerLogos({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-4", className)}>
      <span className="grid h-16 place-items-center rounded-xl bg-white px-3 py-1.5">
        <Image src="/brand/su-logo.png" alt="Sanjivani University" width={60} height={56} className="h-13 w-auto" />
      </span>
      <Image src="/brand/ieee-sb.png" alt="IEEE Student Branch, Sanjivani University" width={64} height={64} className="size-14" />
      <Image src="/brand/ieee-sdg-club.png" alt="IEEE SDG Club, Sanjivani University" width={64} height={64} className="size-14" />
      <Image src="/brand/ieee-r10-sac-white.png" alt="IEEE Region 10 Student Activities Committee" width={1014} height={220} className="h-11 w-auto" />
    </div>
  );
}
