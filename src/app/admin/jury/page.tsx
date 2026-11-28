import Link from "next/link";
import { Gavel } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getRounds } from "@/lib/data";
import { ADMIN_ROLES } from "@/lib/constants";
import { assignJuryAction, updateJuryProfileAction } from "../actions";

export const metadata = { title: "Jury & assignments" };

export default async function AdminJury() {
  await requireRole(ADMIN_ROLES, "/admin/jury");
  const supabase = await createClient();
  const [{ data: jury }, { data: projects }, { data: assignments }, rounds] = await Promise.all([
    supabase.from("jury_members").select("*").order("display_name"),
    supabase.from("projects").select("id, title, submission_code, team:teams(name)").not("status", "in", "(draft,disqualified)").order("title"),
    supabase.from("jury_assignments").select("id, jury_user_id, project_id, round_id, evaluations(status, has_conflict)"),
    getRounds(),
  ]);
  const jm = (jury ?? []) as { user_id: string; display_name: string; designation: string | null; organization: string | null; expertise: string | null; is_active: boolean }[];
  const asg = (assignments ?? []) as unknown as { id: string; jury_user_id: string; project_id: string; round_id: string; evaluations: { status: string; has_conflict: boolean }[] | { status: string; has_conflict: boolean } | null }[];
  const evOf = (a: (typeof asg)[number]) => (Array.isArray(a.evaluations) ? a.evaluations[0] : a.evaluations);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Evaluation" title="Jury & assignments" description="Jury accounts are created by assigning the Jury role in Users & Roles. Jury members only see projects assigned to them." />
      <Card>
        <CardHeader title="Assign a project" />
        <CardBody>
          <ActionForm action={assignJuryAction} className="grid gap-4 md:grid-cols-[1fr_1fr_220px_auto] md:items-end">
            <Field label="Project" htmlFor="project_id" required>
              <Select id="project_id" name="project_id" required defaultValue=""><option value="">Select</option>{(projects ?? []).map((p) => <option key={p.id} value={p.id}>{p.title} — {(p.team as unknown as { name: string } | null)?.name}</option>)}</Select>
            </Field>
            <Field label="Jury member" htmlFor="jury_user_id" required>
              <Select id="jury_user_id" name="jury_user_id" required defaultValue=""><option value="">Select</option>{jm.filter((j) => j.is_active).map((j) => <option key={j.user_id} value={j.user_id}>{j.display_name}</option>)}</Select>
            </Field>
            <Field label="Round" htmlFor="round_id" required>
              <Select id="round_id" name="round_id" required>{rounds.filter((r) => r.is_active).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
            </Field>
            <SubmitButton>Assign</SubmitButton>
          </ActionForm>
        </CardBody>
      </Card>
      {jm.length === 0 ? <EmptyState icon={Gavel} title="No jury members yet" description="Assign the Jury role to a user in Users & Roles." action={<Link href="/admin/users" className="font-semibold text-electric">Go to Users & Roles</Link>} /> : (
        <Table>
          <thead><tr><Th>Jury member</Th><Th>Assigned</Th><Th>Submitted</Th><Th>Conflicts</Th><Th>Profile</Th></tr></thead>
          <tbody>
            {jm.map((j) => {
              const mine = asg.filter((a) => a.jury_user_id === j.user_id);
              const done = mine.filter((a) => evOf(a)?.status === "submitted").length;
              const conflicts = mine.filter((a) => evOf(a)?.has_conflict).length;
              return (
                <tr key={j.user_id}>
                  <Td><p className="font-semibold">{j.display_name}</p><p className="text-xs text-muted">{[j.designation, j.organization].filter(Boolean).join(" · ")}</p>{!j.is_active ? <Badge tone="neutral">Inactive</Badge> : null}</Td>
                  <Td>{mine.length}</Td>
                  <Td>{done}</Td>
                  <Td>{conflicts ? <Badge tone="red">{conflicts}</Badge> : "0"}</Td>
                  <Td>
                    <details>
                      <summary className="cursor-pointer text-sm font-semibold text-electric">Edit</summary>
                      <ActionForm action={updateJuryProfileAction} className="mt-3 grid gap-2">
                        <input type="hidden" name="user_id" value={j.user_id} />
                        <label className="sr-only" htmlFor={`dn-${j.user_id}`}>Display name</label>
                        <Input id={`dn-${j.user_id}`} name="display_name" defaultValue={j.display_name} required />
                        <label className="sr-only" htmlFor={`de-${j.user_id}`}>Designation</label>
                        <Input id={`de-${j.user_id}`} name="designation" defaultValue={j.designation ?? ""} placeholder="Designation" />
                        <label className="sr-only" htmlFor={`or-${j.user_id}`}>Organization</label>
                        <Input id={`or-${j.user_id}`} name="organization" defaultValue={j.organization ?? ""} placeholder="Organization" />
                        <label className="sr-only" htmlFor={`ex-${j.user_id}`}>Expertise</label>
                        <Input id={`ex-${j.user_id}`} name="expertise" defaultValue={j.expertise ?? ""} placeholder="Expertise" />
                        <SubmitButton size="sm">Save</SubmitButton>
                      </ActionForm>
                    </details>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
