import Link from "next/link";
import { Download, FolderKanban } from "lucide-react";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { ProjectStatusBadge } from "@/components/ui/status";
import { Input, Select } from "@/components/ui/form";
import { Button, buttonClass } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { ADMIN_ROLES, PROJECT_STATUS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { ProjectStatus } from "@/lib/types";

export const metadata = { title: "Projects" };

export default async function AdminProjects({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  await requireRole(ADMIN_ROLES, "/admin/projects");
  const { q = "", status = "", category = "" } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("projects").select("id, title, submission_code, status, is_public, current_version, last_submitted_at, team:teams(team_code, name), category:competition_categories(title), jury_assignments(count)").order("last_submitted_at", { ascending: false, nullsFirst: false }).limit(300);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`title.ilike.%${term}%,submission_code.ilike.%${term}%`);
  if (status in PROJECT_STATUS) query = query.eq("status", status);
  if (/^[0-9a-f-]{36}$/.test(category)) query = query.eq("category_id", category);
  const [{ data }, categories] = await Promise.all([query, getCategories(true)]);
  const rows = (data ?? []) as unknown as { id: string; title: string; submission_code: string | null; status: ProjectStatus; is_public: boolean; current_version: number; last_submitted_at: string | null; team: { team_code: string; name: string } | null; category: { title: string } | null; jury_assignments: { count: number }[] }[];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Competition" title="Projects" actions={<a href="/api/admin/export/projects" className={buttonClass("primary", "sm")}><Download className="size-4" /> Export CSV</a>} />
      <form className="grid gap-3 rounded-2xl border border-line bg-white p-4 md:grid-cols-[1fr_200px_220px_auto]" role="search">
        <label htmlFor="q" className="sr-only">Search</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Search by title or submission ID" />
        <label htmlFor="status" className="sr-only">Status</label>
        <Select id="status" name="status" defaultValue={status}><option value="">All statuses</option>{Object.entries(PROJECT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
        <label htmlFor="category" className="sr-only">Category</label>
        <Select id="category" name="category" defaultValue={category}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select>
        <Button type="submit">Filter</Button>
      </form>
      {rows.length === 0 ? <EmptyState icon={FolderKanban} title="No projects found" /> : (
        <Table>
          <thead><tr><Th>Project</Th><Th>Team</Th><Th>Category</Th><Th>Status</Th><Th>Jury</Th><Th>Last submitted</Th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <Td><Link href={`/admin/projects/${p.id}`} className="font-semibold text-electric hover:underline">{p.title || "Untitled draft"}</Link><p className="font-mono text-xs text-muted">{p.submission_code ?? "draft"} · v{p.current_version}{p.is_public ? " · public" : ""}</p></Td>
                <Td className="text-sm">{p.team?.name}<p className="font-mono text-xs text-muted">{p.team?.team_code}</p></Td>
                <Td className="text-sm">{p.category?.title ?? "—"}</Td>
                <Td><ProjectStatusBadge status={p.status} /></Td>
                <Td>{p.jury_assignments?.[0]?.count ?? 0}</Td>
                <Td className="text-sm whitespace-nowrap">{p.last_submitted_at ? formatDateTime(p.last_submitted_at) : "—"}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
