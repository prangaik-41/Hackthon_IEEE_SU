import Image from "next/image";
import { cn } from "@/lib/utils";

/** Official marks supplied by the organizers (public/brand). */
export function BrandMark({ dark = true, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <Image src="/brand/ieee-sb.png" alt="IEEE Student Branch, Sanjivani University" width={44} height={44} className="size-10 rounded-full sm:size-11" priority />
      <span className="leading-tight">
        <span className={cn("block font-display text-[15px] font-bold tracking-tight", dark ? "text-white" : "text-ink")}>PEIP</span>
        <span className={cn("block text-[10.5px] font-medium tracking-wide uppercase", dark ? "text-slate-300" : "text-muted")}>Exhibition &amp; Innovation Pitch</span>
      </span>
    </span>
  );
}

export function PartnerLogos({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-6 gap-y-4", className)}>
      <Image src="/brand/ieee-sb.png" alt="IEEE Student Branch, Sanjivani University" width={64} height={64} className="size-14" />
      <span className="grid h-16 place-items-center rounded-xl bg-white px-3 py-1.5">
        <Image src="/brand/su-logo.png" alt="Sanjivani University" width={60} height={56} className="h-13 w-auto" />
      </span>
      <Image src="/brand/ieee-r10-white.png" alt="IEEE Region 10" width={128} height={51} className="h-11 w-auto" />
    </div>
  );
}
