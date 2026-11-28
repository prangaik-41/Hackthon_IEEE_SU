import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { requireRole } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { ROLE_LABEL } from "@/lib/constants";

const NAV: NavItem[] = [
  { href: "/jury", label: "Assigned projects", icon: "Gavel", exact: true },
  { href: "/jury/history", label: "Evaluation history", icon: "ScrollText" },
  { href: "/jury/notifications", label: "Notifications", icon: "Bell" },
];

export default async function JuryLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["jury"], "/jury");
  const unread = await getUnreadCount(user.id);
  return (
    <DashboardShell nav={NAV} title="Jury Portal" unread={unread} notificationsHref="/jury/notifications" user={{ name: user.account.full_name || user.email, email: user.email, roleLabel: ROLE_LABEL.jury }}>
      {children}
    </DashboardShell>
  );
}
