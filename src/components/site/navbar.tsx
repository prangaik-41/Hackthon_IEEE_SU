"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, ArrowRight } from "lucide-react";
import { LogoCluster } from "./logos";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AnnouncementTicker, type TickerItem } from "./announcement-ticker";

const LINKS = [
  { href: "/", label: "Home", exact: true },
  { href: "/about", label: "About" },
  { href: "/competition", label: "Competition" },
  { href: "/categories", label: "Domains" },
  { href: "/timeline", label: "Timeline" },
  { href: "/events", label: "Events" },
  { href: "/rules", label: "Rules" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

/**
 * Light, sticky site header: official logos top-left, centred navigation, login and the
 * registration CTA on the right, and the gradient announcement line underneath.
 */
export function Navbar({ dashboardHref, ticker = [] }: { dashboardHref: string | null; social?: { linkedin?: string; instagram?: string }; ticker?: TickerItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className={cn("border-b bg-white/95 backdrop-blur-xl transition-shadow duration-300", scrolled || open ? "border-line shadow-[0_8px_30px_-18px_rgb(10_31_68/0.35)]" : "border-transparent")}>
        <nav aria-label="Main" className="site-container flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Link href="/" aria-label="IEEE INNOVATE 2K27 — home" className="shrink-0">
            <LogoCluster tone="light" />
          </Link>
          <ul className="hidden min-w-0 items-center gap-0.5 xl:flex 2xl:gap-1.5">
            {LINKS.map((link) => {
              const active = isActive(link.href, link.exact);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-lg px-2.5 py-2 text-[14px] font-medium whitespace-nowrap transition",
                      active ? "text-electric" : "text-slate-600 hover:bg-light hover:text-ink",
                    )}
                  >
                    {link.label}
                    {active ? <span className="absolute inset-x-2.5 -bottom-[13px] h-0.5 rounded-full bg-electric" aria-hidden /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="hidden items-center gap-2 xl:flex">
            {dashboardHref ? (
              <Link href={dashboardHref} className={buttonClass("outline", "sm")}><LayoutDashboard className="size-4" /> Dashboard</Link>
            ) : (
              <Link href="/login" className={buttonClass("outline", "sm")}>Login</Link>
            )}
            <Link href="/register-team" className={buttonClass("primary", "sm")}>Register Your Team <ArrowRight className="size-4" /></Link>
          </div>
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-lg text-ink hover:bg-light xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </nav>
        {open ? (
          <div id="mobile-nav" className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-line bg-white px-4 pt-2 pb-6 xl:hidden">
            <ul className="grid gap-1">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActive(link.href, link.exact) ? "page" : undefined}
                    className={cn("block rounded-lg px-3 py-2.5 text-base font-medium", isActive(link.href, link.exact) ? "bg-electric/10 text-electric" : "text-ink hover:bg-light")}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Link href={dashboardHref ?? "/login"} className={buttonClass("outline", "md")}>{dashboardHref ? "Dashboard" : "Login"}</Link>
              <Link href="/register-team" className={buttonClass("primary", "md")}>Register Your Team</Link>
            </div>
          </div>
        ) : null}
      </div>
      {!open ? <AnnouncementTicker items={ticker} /> : null}
    </header>
  );
}
