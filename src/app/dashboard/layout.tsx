import { redirect } from "next/navigation";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { requireUser, homeForRole } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { ROLE_LABEL } from "@/lib/constants";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "LayoutDashboard", exact: true },
  { href: "/dashboard/team", label: "My Team", icon: "Users", group: "Team" },
  { href: "/dashboard/verification", label: "Team Verification", icon: "ShieldCheck", group: "Team" },
  { href: "/dashboard/payment", label: "Registration Fee", icon: "IndianRupee", group: "Team" },
  { href: "/dashboard/project", label: "Project Registration", icon: "ClipboardList", group: "Project", exact: true },
  { href: "/dashboard/project/submission", label: "Project Submission", icon: "Upload", group: "Project" },
  { href: "/dashboard/timeline", label: "Competition Timeline", icon: "CalendarDays", group: "Competition" },
  { href: "/dashboard/announcements", label: "Announcements", icon: "Megaphone", group: "Competition" },
  { href: "/dashboard/results", label: "Results", icon: "Trophy", group: "Competition" },
  { href: "/dashboard/certificates", label: "Certificates", icon: "Award", group: "Competition" },
  { href: "/dashboard/notifications", label: "Notifications", icon: "Bell", group: "Account" },
  { href: "/dashboard/profile", label: "Profile", icon: "UserCircle", group: "Account" },
  { href: "/dashboard/help", label: "Help and Support", icon: "LifeBuoy", group: "Account" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/dashboard");
  if (user.account.role !== "participant") redirect(homeForRole(user.account.role));
  const unread = await getUnreadCount(user.id);
  return (
    <DashboardShell
      nav={NAV}
      title="Participant Dashboard"
      unread={unread}
      notificationsHref="/dashboard/notifications"
      user={{ name: user.account.full_name || user.email, email: user.email, roleLabel: ROLE_LABEL[user.account.role] }}
    >
      {children}
    </DashboardShell>
  );
}
