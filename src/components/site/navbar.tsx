"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard } from "lucide-react";
import { BrandMark } from "./logos";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/competition", label: "Competition" },
  { href: "/categories", label: "Themes" },
  { href: "/timeline", label: "Timeline" },
  { href: "/rules", label: "Rules" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ dashboardHref }: { dashboardHref: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled || open ? "border-b border-white/10 bg-navy/90 backdrop-blur-xl" : "bg-transparent")}>
      <nav aria-label="Main" className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Project Exhibition & Innovation Pitch — home">
          <BrandMark />
        </Link>
        <ul className="hidden items-center gap-1 xl:flex">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("rounded-lg px-3 py-2 text-sm font-medium transition", active ? "text-cyan" : "text-slate-300 hover:text-white")}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="hidden items-center gap-2 xl:flex">
          {dashboardHref ? (
            <Link href={dashboardHref} className={buttonClass("light", "sm")}>
              <LayoutDashboard className="size-4" /> Dashboard
            </Link>
          ) : (
            <Link href="/login" className={buttonClass("light", "sm")}>Login</Link>
          )}
          <Link href="/register-team" className={buttonClass("accent", "sm")}>Register Your Team</Link>
        </div>
        <button
          type="button"
          className="grid size-10 place-items-center rounded-lg text-white xl:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open ? (
        <div id="mobile-nav" className="border-t border-white/10 px-4 pt-2 pb-6 xl:hidden">
          <ul className="grid gap-1">
            {LINKS.map((l) => (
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
    </header>
  );
}
