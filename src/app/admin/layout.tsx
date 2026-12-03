import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { requireRole } from "@/lib/auth";
import { getUnreadCount } from "@/lib/data";
import { ROLE_LABEL, STAFF_ROLES } from "@/lib/constants";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "LayoutDashboard", exact: true },
  { href: "/admin/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/admin/teams", label: "Teams", icon: "Users", group: "Registration" },
  { href: "/admin/verification", label: "Verification", icon: "ShieldCheck", group: "Registration" },
  { href: "/admin/payments", label: "Payments", icon: "IndianRupee", group: "Registration" },
  { href: "/admin/projects", label: "Projects", icon: "FolderKanban", group: "Competition" },
  { href: "/admin/jury", label: "Jury & Assignments", icon: "Gavel", group: "Competition" },
  { href: "/admin/results", label: "Rankings & Results", icon: "Trophy", group: "Competition" },
  { href: "/admin/certificates", label: "Certificates", icon: "Award", group: "Competition" },
  { href: "/admin/announcements", label: "Announcements", icon: "Megaphone", group: "Communication" },
  { href: "/admin/email-templates", label: "Email Templates", icon: "Mail", group: "Communication" },
  { href: "/admin/settings", label: "Event Settings", icon: "Settings", group: "Configuration" },
  { href: "/admin/categories", label: "Domains", icon: "Layers", group: "Configuration" },
  { href: "/admin/evaluation", label: "Rounds & Criteria", icon: "Scale", group: "Configuration" },
  { href: "/admin/content", label: "Timeline, Process & FAQ", icon: "ListOrdered", group: "Configuration" },
  { href: "/admin/events", label: "Previous Events", icon: "Images", group: "Configuration" },
  { href: "/admin/users", label: "Users & Roles", icon: "UserCog", group: "Oversight" },
  { href: "/admin/audit", label: "Audit Log", icon: "ScrollText", group: "Oversight" },
  { href: "/admin/exports", label: "Exports", icon: "FileDown", group: "Oversight" },
];

const OFFICER_NAV: NavItem[] = [
  { href: "/admin/verification", label: "Verification Queue", icon: "ShieldCheck" },
  { href: "/admin/payments", label: "Payments", icon: "IndianRupee" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(STAFF_ROLES, "/admin");
  const unread = await getUnreadCount(user.id);
  const nav = user.account.role === "verification_officer" ? OFFICER_NAV : ADMIN_NAV;
  return (
    <DashboardShell
      nav={nav}
      title={user.account.role === "verification_officer" ? "Verification Desk" : "Administration"}
      unread={unread}
      notificationsHref="/admin/notifications"
      user={{ name: user.account.full_name || user.email, email: user.email, roleLabel: ROLE_LABEL[user.account.role] }}
    >
      {children}
    </DashboardShell>
  );
}
