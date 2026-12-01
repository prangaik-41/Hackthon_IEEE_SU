import Link from "next/link";
import { BrandMark, PartnerLogos } from "@/components/site/logos";
import { getSettings } from "@/lib/data";
import { EventTitle } from "@/components/site/home-sections";
import { NOT_CONFIGURED_MESSAGE, isSupabaseConfigured } from "@/lib/env";
import { Alert } from "@/components/ui/misc";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-grid animate-grid-pan pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute -bottom-40 -left-20 size-[480px] rounded-full bg-electric/30 blur-[110px]" aria-hidden />
        <Link href="/" className="relative"><BrandMark /></Link>
        <div className="relative">
          <h2 className="text-5xl leading-tight font-extrabold"><EventTitle title={s.event_title} /></h2>
          <p className="mt-2 font-display text-lg font-semibold tracking-wide text-white/90 uppercase">{s.event_subtitle}</p>
          <p className="mt-4 max-w-md text-slate-300">{s.tagline} Build a verified team of 2–4 innovators, register your project and pitch it to an expert jury.</p>
        </div>
        <div className="relative">
          <PartnerLogos />
          <p className="mt-4 text-xs text-slate-500">{s.organizer} · {s.affiliation}</p>
        </div>
      </aside>
      <main id="main" className="flex flex-col bg-light">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Link href="/" className="rounded-xl bg-navy px-3 py-2"><BrandMark /></Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            {!isSupabaseConfigured() ? <Alert tone="warning" title="Sign-in is not available yet" className="mb-6">{NOT_CONFIGURED_MESSAGE}</Alert> : null}
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
