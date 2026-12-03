import { Download } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";

export const metadata = { title: "Exports" };

const EXPORTS = [
  ["teams", "Team list", "Team ID, name, category, institution, status, member count, dates"],
  ["participants", "Participant list", "Every team member with role, contact and academic details"],
  ["verification", "Verification status", "Email and institutional verification per participant, reviewer and dates"],
  ["payments", "Registration fee payments", "Team, category, IEEE membership no., amount, UTR, payer, status, reviewer and dates"],
  ["projects", "Project submissions", "Submission IDs, titles, categories, status, versions and timestamps"],
  ["scores", "Jury scores", "Every evaluation with per-criterion scores and weighted totals"],
  ["results", "Results", "Ranks, awards and publication state"],
];

export default async function ExportsPage() {
  await requireRole(ADMIN_ROLES, "/admin/exports");
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Oversight" title="Exports" description="CSV files (UTF-8 with BOM) open directly in Microsoft Excel and Google Sheets. Downloads are logged in the audit trail." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXPORTS.map(([k, title, desc]) => (
          <a key={k} href={`/api/admin/export/${k}`} className="card-hover flex flex-col rounded-2xl border border-line bg-white p-5">
            <Download className="size-6 text-electric" />
            <p className="mt-3 font-semibold">{title}</p>
            <p className="mt-1 text-sm text-muted">{desc}</p>
          </a>
        ))}
      </div>
    </div>
  );
}
