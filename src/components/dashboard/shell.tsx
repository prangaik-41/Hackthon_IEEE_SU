"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell, LayoutDashboard, Users, ShieldCheck, ClipboardList, Upload, CalendarDays, Megaphone, Trophy, Award, UserCircle,
  LifeBuoy, Menu, X, LogOut, BarChart3, Settings, FolderKanban, Scale, FileDown, ScrollText, Mail, UserCog, Layers,
  ListOrdered, Home, Gavel, Images, IndianRupee, type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/site/logos";
import { cn, initials } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Users, ShieldCheck, ClipboardList, Upload, CalendarDays, Megaphone, Trophy, Award, UserCircle, LifeBuoy,
  Bell, BarChart3, Settings, FolderKanban, Scale, FileDown, ScrollText, Mail, UserCog, Layers, ListOrdered, Home, Gavel, Images,
  IndianRupee,
};

export type NavItem = { href: string; label: string; icon: string; exact?: boolean; group?: string };

export function DashboardShell({
  nav, title, user, unread, notificationsHref, children,
}: {
  nav: NavItem[]; title: string; user: { name: string; email: string; roleLabel: string }; unread: number; notificationsHref: string; children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const groups = nav.reduce<{ group: string; items: NavItem[] }[]>((acc, item) => {
    const g = item.group ?? "";
    const existing = acc.find((x) => x.group === g);
    if (existing) existing.items.push(item);
    else acc.push({ group: g, items: [item] });
    return acc;
  }, []);

  const sidebar = (
    <nav aria-label={`${title} navigation`} className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5"><Link href="/" aria-label="Public website"><BrandMark /></Link></div>
      <p className="px-5 pt-2 pb-3 text-[11px] font-semibold tracking-[0.2em] text-flame uppercase">{title}</p>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {groups.map(({ group, items }) => (
          <div key={group}>
            {group ? <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{group}</p> : null}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = ICONS[item.icon] ?? LayoutDashboard;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition", active ? "bg-flame text-navy-950 shadow-lg shadow-accent/30" : "text-slate-300 hover:bg-white/5 hover:text-white")}
                    >
                      <Icon className="size-4.5 shrink-0" aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-electric to-cyan text-sm font-bold text-white">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.roleLabel}</p>
          </div>
          <form action="/auth/signout" method="post">
            <button type="submit" className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Sign out" title="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-light">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-68 bg-navy lg:block">
        <div className="bg-diamond pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative h-full">{sidebar}</div>
      </aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-navy/60 backdrop-blur-sm" aria-label="Close navigation" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85vw] bg-navy">{sidebar}</aside>
        </div>
      ) : null}
      <div className="lg:pl-68">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-2">
            <button type="button" className="grid size-10 place-items-center rounded-lg text-ink lg:hidden" aria-label="Open navigation" onClick={() => setOpen(true)}>
              {open ? <X /> : <Menu />}
            </button>
            <p className="hidden text-sm text-muted sm:block">Signed in as <span className="font-semibold text-ink">{user.email}</span></p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={notificationsHref} className="relative grid size-10 place-items-center rounded-xl border border-line bg-white text-ink hover:border-electric" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
              <Bell className="size-4.5" />
              {unread ? <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-navy">{unread > 99 ? "99+" : unread}</span> : null}
            </Link>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
