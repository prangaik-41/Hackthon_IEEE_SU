import Link from "next/link";
import { Download, Lock, Search, Unlock } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { TeamStatusBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, buttonClass } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getSettings, registrationState } from "@/lib/data";
import { ACADEMIC_YEARS, ADMIN_ROLES, TEAM_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { adminCreateTeamAction, setRegistrationOpenAction } from "../actions";
import type { Team, TeamStatus } from "@/lib/types";

export const metadata = { title: "Teams" };
const PAGE = 50;

export default async function AdminTeams({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string; page?: string }> }) {
  await requireRole(ADMIN_ROLES, "/admin/teams");
  const { q = "", status = "", category = "", page = "1" } = await searchParams;
  const pageNo = Math.max(1, Number(page) || 1);
  const supabase = await createClient();
  let query = supabase.from("teams").select("*, category:competition_categories(title), team_members(count)", { count: "exact" }).order("created_at", { ascending: false });
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`team_code.ilike.%${term}%,name.ilike.%${term}%`);
  if (status && status in TEAM_STATUS) query = query.eq("status", status);
  if (/^[0-9a-f-]{36}$/.test(category)) query = query.eq("category_id", category);
  const [{ data, count }, categories, settings] = await Promise.all([query.range((pageNo - 1) * PAGE, pageNo * PAGE - 1), getCategories(true), getSettings()]);
  const teams = (data ?? []) as (Team & { category: { title: string } | null; team_members: { count: number }[] })[];
  const reg = registrationState(settings);
  const exportQs = new URLSearchParams({ ...(status ? { status } : {}), ...(category ? { category } : {}) }).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Registration"
        title="Teams"
        description={`${count ?? 0} teams · ${reg.label}`}
        actions={
          <>
            <ActionForm action={setRegistrationOpenAction} confirm={settings.registration_open ? "Lock registration? New teams cannot be created." : "Unlock registration for new teams?"} showInlineError={false}>
              <input type="hidden" name="open" value={String(!settings.registration_open)} />
              <SubmitButton variant="outline" size="sm">{settings.registration_open ? <><Lock className="size-4" /> Lock registration</> : <><Unlock className="size-4" /> Unlock registration</>}</SubmitButton>
            </ActionForm>
            <a href={`/api/admin/export/teams${exportQs ? `?${exportQs}` : ""}`} className={buttonClass("primary", "sm")}><Download className="size-4" /> Export CSV</a>
          </>
        }
      />
      <form className="grid gap-3 rounded-2xl border border-line bg-white p-4 md:grid-cols-[1fr_220px_220px_auto]" role="search">
        <label htmlFor="q" className="sr-only">Search</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Search by Team ID or team name" />
        <label htmlFor="status" className="sr-only">Status</label>
        <Select id="status" name="status" defaultValue={status}>
          <option value="">All statuses</option>
          {Object.entries(TEAM_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <label htmlFor="category" className="sr-only">Domain</label>
        <Select id="category" name="category" defaultValue={category}>
          <option value="">All domains</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </Select>
        <Button type="submit"><Search className="size-4" /> Filter</Button>
      </form>
      {teams.length === 0 ? <EmptyState title="No teams found" description="Adjust the filters or wait for registrations." /> : (
        <Table>
          <thead><tr><Th>Team</Th><Th>Domain</Th><Th>Institution</Th><Th>Members</Th><Th>Status</Th><Th>Created</Th></tr></thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <Td><Link href={`/admin/teams/${t.id}`} className="font-semibold text-electric hover:underline">{t.name}</Link><p className="font-mono text-xs text-muted">{t.team_code}</p></Td>
                <Td>{t.category?.title ?? "—"}</Td>
                <Td className="text-sm">{t.college}<p className="text-xs text-muted">{t.department}</p></Td>
                <Td>{t.team_members?.[0]?.count ?? 0} / {settings.team_size ?? 4}</Td>
                <Td><TeamStatusBadge status={t.status as TeamStatus} /></Td>
                <Td className="whitespace-nowrap text-sm text-muted">{formatDate(t.created_at)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {(count ?? 0) > PAGE ? (
        <div className="flex justify-between text-sm">
          {pageNo > 1 ? <Link className="font-semibold text-electric" href={`?${new URLSearchParams({ q, status, category, page: String(pageNo - 1) })}`}>← Previous</Link> : <span />}
          <span className="text-muted">Page {pageNo} of {Math.ceil((count ?? 0) / PAGE)}</span>
          {pageNo * PAGE < (count ?? 0) ? <Link className="font-semibold text-electric" href={`?${new URLSearchParams({ q, status, category, page: String(pageNo + 1) })}`}>Next →</Link> : <span />}
        </div>
      ) : null}
      <Card>
        <CardHeader title="Create a team manually" description="For authorized exceptions. The leader must already have an account; members still join only by accepting invitations." />
        <CardBody>
          <ActionForm action={adminCreateTeamAction} resetOnSuccess className="grid gap-4 sm:grid-cols-2" confirm="Create this team on behalf of the leader?">
            <Field label="Leader account email" htmlFor="leader_email" required><Input id="leader_email" name="leader_email" type="email" required /></Field>
            <Field label="Team name" htmlFor="name" required><Input id="name" name="name" required /></Field>
            <Field label="Domain" htmlFor="category_id" required={categories.length > 0}><Select id="category_id" name="category_id"><option value="">Select</option>{categories.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></Field>
            <Field label="College / University" htmlFor="college" required><Input id="college" name="college" required /></Field>
            <Field label="Department" htmlFor="department" required><Input id="department" name="department" required /></Field>
            <Field label="Academic year" htmlFor="academic_year" required><Select id="academic_year" name="academic_year" required><option value="">Select</option>{ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}</Select></Field>
            <Field label="Description" htmlFor="description" className="sm:col-span-2"><Textarea id="description" name="description" /></Field>
            <div className="sm:col-span-2"><SubmitButton pendingLabel="Creating…">Create team</SubmitButton></div>
          </ActionForm>
        </CardBody>
      </Card>
    </div>
  );
}
