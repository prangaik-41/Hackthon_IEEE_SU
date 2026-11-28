import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES, ROLE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { setUserActiveAction, setUserRoleAction } from "../actions";
import type { AppRole, AppUser } from "@/lib/types";

export const metadata = { title: "Users & roles" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await requireRole(ADMIN_ROLES, "/admin/users");
  const { q = "", role = "" } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("users").select("*").order("created_at", { ascending: false }).limit(200);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
  if (role in ROLE_LABEL) query = query.eq("role", role);
  const { data } = await query;
  const users = (data ?? []) as AppUser[];
  const isSuper = me.account.role === "super_admin";
  const assignable: AppRole[] = isSuper ? ["participant", "jury", "verification_officer", "competition_admin", "super_admin"] : ["participant", "jury", "verification_officer"];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Oversight" title="Users & roles" description="Organizer and jury roles cannot be given to users who belong to a team. Only Super Administrators can grant administrator roles or deactivate accounts." />
      <form className="flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search users</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Search name or email" className="max-w-sm" />
        <label htmlFor="role" className="sr-only">Role</label>
        <Select id="role" name="role" defaultValue={role} className="max-w-xs"><option value="">All roles</option>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Button type="submit" variant="outline">Search</Button>
      </form>
      <Table>
        <thead><tr><Th>User</Th><Th>Role</Th><Th>Email</Th><Th>Joined</Th><Th>Change role</Th><Th /></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <Td><p className="font-semibold">{u.full_name ?? "—"}</p><p className="text-xs text-muted">{u.email}</p>{!u.is_active ? <Badge tone="red">Deactivated</Badge> : null}</Td>
              <Td><Badge tone={u.role === "participant" ? "neutral" : u.role === "jury" ? "violet" : "blue"} dot={false}>{ROLE_LABEL[u.role]}</Badge></Td>
              <Td>{u.email_verified_at ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Pending</Badge>}</Td>
              <Td className="text-sm whitespace-nowrap">{formatDate(u.created_at)}</Td>
              <Td>
                {u.id === me.id ? <span className="text-xs text-muted">You</span> : (
                  <ActionForm action={setUserRoleAction} showInlineError={false} confirm={`Change the role of ${u.email}?`} className="flex gap-1">
                    <input type="hidden" name="user_id" value={u.id} />
                    <label htmlFor={`role-${u.id}`} className="sr-only">Role</label>
                    <Select id={`role-${u.id}`} name="role" defaultValue={u.role} className="h-9 py-1 text-xs">
                      {assignable.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      {!assignable.includes(u.role) ? <option value={u.role} disabled>{ROLE_LABEL[u.role]}</option> : null}
                    </Select>
                    <SubmitButton size="sm" variant="outline">Apply</SubmitButton>
                  </ActionForm>
                )}
              </Td>
              <Td>
                {isSuper && u.id !== me.id ? (
                  <ActionForm action={setUserActiveAction} showInlineError={false} confirm={u.is_active ? `Deactivate ${u.email}? They will be signed out of all protected areas.` : `Reactivate ${u.email}?`} confirmTone={u.is_active ? "danger" : "primary"}>
                    <input type="hidden" name="user_id" value={u.id} />
                    <input type="hidden" name="active" value={String(!u.is_active)} />
                    <SubmitButton size="sm" variant="ghost">{u.is_active ? "Deactivate" : "Activate"}</SubmitButton>
                  </ActionForm>
                ) : null}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Card>
        <CardHeader title="Adding jury and staff" />
        <CardBody className="text-sm text-muted">Ask the person to create an account (and verify their email), then find them here and assign the role. Jury profile details can be edited in Jury &amp; Assignments.</CardBody>
      </Card>
    </div>
  );
}
