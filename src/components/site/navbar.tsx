"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, BadgeCheck } from "lucide-react";
import { LogoCluster } from "./logos";
import { LinkedInIcon, InstagramIcon } from "@/components/brand-icons";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AnnouncementTicker, type TickerItem } from "./announcement-ticker";

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/competition", label: "Competition" },
  { href: "/categories", label: "Themes" },
  { href: "/timeline", label: "Timeline" },
  { href: "/events", label: "Events" },
  { href: "/rules", label: "Rules" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ dashboardHref, social, ticker = [] }: { dashboardHref: string | null; social: { linkedin?: string; instagram?: string }; ticker?: TickerItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Utility bar */}
      <div className={cn("overflow-hidden border-b border-white/10 bg-navy-950/90 text-[12px] text-slate-300 backdrop-blur transition-all duration-300", scrolled ? "h-0 border-transparent" : "h-9")}>
        <div className="mx-auto flex h-9 max-w-7xl 2xl:max-w-[87.5rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <p className="truncate">
            <span className="font-semibold text-white">Sanjivani University</span> · IEEE Region 10 <span className="hidden sm:inline">· IEEE Student Branch · IEEE SDG Club</span>
          </p>
          <div className="flex items-center gap-3">
            <Link href="/verify" className="hidden items-center gap-1 hover:text-flame sm:inline-flex"><BadgeCheck className="size-3.5" /> Verify certificate</Link>
            <span className="hidden h-3 w-px bg-white/20 sm:block" aria-hidden />
            {social.linkedin ? <a href={social.linkedin} target="_blank" rel="noopener noreferrer" aria-label="IEEE SB Sanjivani on LinkedIn" className="hover:text-flame"><LinkedInIcon className="size-3.5" /></a> : null}
            {social.instagram ? <a href={social.instagram} target="_blank" rel="noopener noreferrer" aria-label="IEEE SB Sanjivani on Instagram" className="hover:text-flame"><InstagramIcon className="size-3.5" /></a> : null}
          </div>
        </div>
      </div>
      {/* Main bar */}
      <div className={cn("transition-all duration-300", scrolled || open ? "border-b border-white/10 bg-navy/92 shadow-[0_10px_30px_-15px_rgb(0_0_0/0.6)] backdrop-blur-xl" : "bg-gradient-to-b from-navy/70 to-transparent")}>
        <nav aria-label="Main" className="mx-auto flex h-18 max-w-7xl 2xl:max-w-[87.5rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="Project Exhibition & Innovation Pitch — home" className="shrink-0">
            <LogoCluster />
          </Link>
          <ul className="hidden items-center xl:flex">
            {LINKS.map((l) => {
              const active = pathname.startsWith(l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("relative rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition", active ? "text-flame" : "text-slate-200 hover:text-white")}
                  >
                    {l.label}
                    {active ? <span className="absolute inset-x-2.5 -bottom-0.5 h-0.5 rounded-full bg-flame" aria-hidden /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="hidden items-center gap-2 xl:flex">
            {dashboardHref ? (
              <Link href={dashboardHref} className={buttonClass("light", "sm")}><LayoutDashboard className="size-4" /> Dashboard</Link>
            ) : (
              <Link href="/login" className={buttonClass("light", "sm")}>Login</Link>
            )}
            <Link href="/register-team" className={buttonClass("accent", "sm")}>Register Your Team</Link>
          </div>
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-lg text-white xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </nav>
        {open ? (
          <div id="mobile-nav" className="max-h-[calc(100svh-7rem)] overflow-y-auto border-t border-white/10 px-4 pt-2 pb-6 xl:hidden">
            <ul className="grid gap-1">
              {[{ href: "/", label: "Home" }, ...LINKS].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block rounded-lg px-3 py-2.5 text-base font-medium text-slate-200 hover:bg-white/5">{l.label}</Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Link href={dashboardHref ?? "/login"} className={buttonClass("light", "md")}>{dashboardHref ? "Dashboard" : "Login"}</Link>
              <Link href="/register-team" className={buttonClass("accent", "md")}>Register Your Team</Link>
            </div>
          </div>
        ) : null}
      </div>
      {/* Floating announcement line under the logo bar (hidden while the mobile menu is open) */}
      {!open ? <AnnouncementTicker items={ticker} /> : null}
    </header>
  );
}
