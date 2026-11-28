"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Cross-fading, slowly zooming photographs from previous IEEE SB Sanjivani events. */
export function HeroBackdrop({ images }: { images: { src: string; alt: string }[] }) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || images.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % images.length), 6500);
    return () => clearInterval(id);
  }, [images.length, reduce]);
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {images.map((img, i) => (
        <div key={img.src} className={cn("absolute inset-0 transition-opacity duration-[1600ms] ease-out", i === index ? "opacity-100" : "opacity-0")}>
          <Image
            src={img.src}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            className={cn("object-cover", i === index && !reduce && "animate-kenburns")}
          />
        </div>
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(100deg,#061430_0%,rgba(6,20,48,0.94)_38%,rgba(10,31,68,0.72)_62%,rgba(10,31,68,0.45)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(247,148,29,0.18),transparent_55%)]" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-navy-950 to-transparent" />
      <div className="bg-diamond absolute inset-0 opacity-70" />
    </div>
  );
}
