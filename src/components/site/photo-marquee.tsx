import Image from "next/image";
import { cn } from "@/lib/utils";

/** Two continuously sliding rows of event photographs (pauses on hover). */
export function PhotoMarquee({ photos }: { photos: { src: string; alt: string }[] }) {
  if (photos.length < 4) return null;
  const half = Math.ceil(photos.length / 2);
  const rows = [photos.slice(0, half), photos.slice(half).concat(photos.slice(0, Math.max(0, half - (photos.length - half))))];
  return (
    <div className="marquee-mask space-y-4" aria-label="Photo gallery of previous events">
      {rows.map((row, r) => (
        <div key={r} className="group flex overflow-hidden">
          <div className={cn("flex shrink-0 gap-4 pr-4 group-hover:[animation-play-state:paused]", r === 0 ? "animate-marquee" : "animate-marquee-reverse")}>
            {[...row, ...row].map((p, i) => (
              <div key={`${p.src}-${i}`} className="relative h-40 w-60 shrink-0 overflow-hidden rounded-2xl border border-white/10 sm:h-48 sm:w-72" aria-hidden={i >= row.length || undefined}>
                <Image src={p.src} alt={i >= row.length ? "" : p.alt} fill sizes="288px" className="object-cover transition duration-500 hover:scale-105" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
