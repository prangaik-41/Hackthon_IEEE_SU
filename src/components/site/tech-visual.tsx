"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Abstract isometric engineering composition: a processor die on a circuit board with orbiting signal rings. */
export function TechVisual() {
  const reduce = useReducedMotion();
  const traces = [
    "M60 250 H150 L190 210 H250", "M60 300 H170 L210 340 H260", "M460 230 H380 L340 190 H300",
    "M470 320 H360 L330 350 H280", "M255 60 V140 L230 165", "M300 470 V380 L330 350", "M120 120 L200 170", "M420 420 L350 360",
  ];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[520px]" aria-hidden>
      <div className="absolute inset-[12%] rounded-full bg-electric/25 blur-3xl" />
      <motion.svg viewBox="0 0 520 520" className="relative h-full w-full" initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
        <defs>
          <linearGradient id="tv-chip" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#246BFD" />
            <stop offset="1" stopColor="#00D4FF" />
          </linearGradient>
          <linearGradient id="tv-board" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0E2346" />
            <stop offset="1" stopColor="#0B1930" />
          </linearGradient>
          <radialGradient id="tv-core" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="1" stopColor="#00D4FF" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* orbit rings */}
        <g style={{ transformOrigin: "260px 260px" }} className={reduce ? "" : "animate-[spin_40s_linear_infinite]"}>
          <ellipse cx="260" cy="260" rx="236" ry="236" fill="none" stroke="#00D4FF" strokeOpacity="0.18" strokeDasharray="2 10" />
          <circle cx="260" cy="24" r="5" fill="#00D4FF" />
          <circle cx="24" cy="260" r="3.5" fill="#FF8A35" />
        </g>
        <g style={{ transformOrigin: "260px 260px" }} className={reduce ? "" : "animate-[spin_26s_linear_infinite_reverse]"}>
          <ellipse cx="260" cy="260" rx="196" ry="196" fill="none" stroke="#246BFD" strokeOpacity="0.35" strokeDasharray="60 18" />
          <circle cx="456" cy="260" r="4" fill="#246BFD" />
        </g>
        {/* isometric board */}
        <g transform="translate(260 270)">
          <path d="M0 -150 L200 -35 L0 80 L-200 -35 Z" fill="url(#tv-board)" stroke="#00D4FF" strokeOpacity="0.35" />
          <path d="M-200 -35 L0 80 L0 100 L-200 -15 Z" fill="#071426" stroke="#00D4FF" strokeOpacity="0.2" />
          <path d="M200 -35 L0 80 L0 100 L200 -15 Z" fill="#0A1C38" stroke="#00D4FF" strokeOpacity="0.2" />
          {/* chip */}
          <g className={reduce ? "" : "animate-float"}>
            <path d="M0 -92 L92 -38 L0 16 L-92 -38 Z" fill="url(#tv-chip)" opacity="0.95" />
            <path d="M-92 -38 L0 16 L0 34 L-92 -20 Z" fill="#1A56D6" />
            <path d="M92 -38 L0 16 L0 34 L92 -20 Z" fill="#0A8BD0" />
            <path d="M0 -70 L54 -38 L0 -6 L-54 -38 Z" fill="#071426" opacity="0.65" />
            <circle cx="0" cy="-38" r="26" fill="url(#tv-core)" />
            <text x="0" y="-33" textAnchor="middle" fontFamily="var(--font-space-grotesk)" fontSize="15" fontWeight="700" fill="#FFFFFF" letterSpacing="2">IEEE</text>
          </g>
        </g>
        {/* animated traces */}
        <g fill="none" strokeLinecap="round" strokeWidth="2">
          {traces.map((d, i) => (
            <path key={i} d={d} stroke={i % 3 === 0 ? "#FF8A35" : "#00D4FF"} strokeDasharray="240" className={reduce ? "" : "animate-pulse-line"} style={{ animationDelay: `${i * 0.4}s` }} opacity="0.8" />
          ))}
        </g>
        {[[60, 250], [60, 300], [460, 230], [470, 320], [255, 60], [300, 470], [120, 120], [420, 420]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4.5" fill="#0B1930" stroke="#00D4FF" strokeWidth="2" />
        ))}
      </motion.svg>
    </div>
  );
}
