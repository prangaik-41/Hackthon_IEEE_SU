import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import type { TickerItem } from "@/components/site/announcement-ticker";
import { getSettings, getVisibleAnnouncements, registrationState } from "@/lib/data";
import { getCurrentUser, homeForRole } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, user, announcements] = await Promise.all([getSettings(), getCurrentUser(), getVisibleAnnouncements(6)]);
  const reg = registrationState(settings);

  // Registration status always leads the ticker and follows the admin's registration switch and dates.
  const registrationItem: TickerItem = reg.open
    ? {
        id: "registration",
        tone: "registration-open",
        text: `Registration has started${settings.registration_closes_at ? ` — closes ${formatDate(settings.registration_closes_at)}` : ""}. Build your team of 2–4 innovators!`,
        href: "/register-team",
        cta: "Register now",
      }
    : {
        id: "registration",
        tone: "registration",
        text: reg.label === "Registration closed"
          ? "Team registration is closed."
          : `Registration opens soon${settings.registration_opens_at ? ` — ${formatDate(settings.registration_opens_at)}` : ""}. Create your account to be notified.`,
        href: reg.label === "Registration closed" ? "/announcements" : "/register",
        cta: reg.label === "Registration closed" ? undefined : "Create account",
      };

  const items: TickerItem[] = [
    registrationItem,
    ...announcements.map((a) => ({ id: a.id, tone: "announcement" as const, text: a.title, href: `/announcements#${a.id}` })),
    { id: "rounds", tone: "info", text: "Three rounds: Round 1 Online → Round 2 PPT Submission → Round 3 Offline at Sanjivani University", href: "/competition#rounds" },
  ];

  return (
    <>
      <Navbar dashboardHref={user ? homeForRole(user.account.role) : null} social={settings.social_links ?? {}} ticker={items} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
    </>
  );
}
