"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Counts down and then sends the user to `href` (used after email verification). */
export function RedirectCountdown({ href, seconds = 5 }: { href: string; seconds?: number }) {
  const router = useRouter();
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    router.prefetch(href);
    const tick = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    const go = setTimeout(() => router.replace(href), seconds * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(go);
    };
  }, [href, router, seconds]);

  return (
    <p className="mt-4 text-sm text-muted" aria-live="polite">
      Taking you to the sign-in page in <strong className="text-ink tabular-nums">{left}</strong> second{left === 1 ? "" : "s"}…
    </p>
  );
}
