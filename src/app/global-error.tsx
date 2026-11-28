"use client";

import "./globals.css";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <Inner error={error} reset={reset} />
      </body>
    </html>
  );
}

function Inner({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {

  return (
    <main id="main" className="relative grid min-h-screen place-items-center overflow-hidden bg-navy-950 px-4 text-white">
      <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-lg text-center">
        <p className="font-display text-6xl font-extrabold text-flame">Oops</p>
        <h1 className="mt-3 text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-slate-300">The request could not be completed. Please try again. If it keeps happening, contact the organizers and quote the reference below.</p>
        {error.digest ? <p className="mt-4 font-mono text-xs text-slate-400">Reference: {error.digest}</p> : null}
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={() => reset()} className="rounded-xl bg-flame px-5 py-2.5 text-sm font-semibold text-navy-950">Try again</button>
          <a href="/" className="rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold">Home</a>
        </div>
      </div>
    </main>
  );
}
