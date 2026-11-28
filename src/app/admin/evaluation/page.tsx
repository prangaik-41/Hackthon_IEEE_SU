import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ContentEditor } from "@/components/admin/content-editor";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Checkbox, Field, Select } from "@/components/ui/form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { ADMIN_ROLES } from "@/lib/constants";
import { updateSettingsAction } from "../actions";

export const metadata = { title: "Rounds & criteria" };

export default async function AdminEvaluationConfig() {
  await requireRole(ADMIN_ROLES, "/admin/evaluation");
  const supabase = await createClient();
  const [{ data: rounds }, { data: criteria }, settings] = await Promise.all([
    supabase.from("competition_rounds").select("*").order("sort_order"),
    supabase.from("evaluation_criteria").select("*").order("sort_order"),
    getSettings(),
  ]);
  const active = (criteria ?? []).filter((c) => c.is_active);
  const total = active.reduce((s, c) => s + Number(c.weight), 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Rounds, criteria & scoring" description={`Weighted score = Σ(score ÷ max × weight) ÷ Σ weight × 100. Active weights currently total ${total}.`} />
      <ContentEditor table="competition_rounds" rows={(rounds ?? []) as never} />
      <ContentEditor table="evaluation_criteria" rows={(criteria ?? []) as never} uuidOptions={(rounds ?? []).map((r) => ({ value: r.id, label: r.name }))} description="Suggested initial weights are pre-filled from the competition brief and can be changed freely." />
      <Card>
        <CardHeader title="Ranking, tie-breaking & jury visibility" />
        <CardBody>
          <ActionForm action={updateSettingsAction} className="grid gap-4 md:grid-cols-3">
            <input type="hidden" name="_bools" value="1" />
            {[1, 2, 3].map((n) => (
              <Field key={n} label={`Tie-break ${n}`} htmlFor={`tie_break_${n}`} hint="Higher normalised average wins">
                <Select id={`tie_break_${n}`} name={`tie_break_${n}`} defaultValue={settings.tie_break_criteria[n - 1] ?? ""}>
                  <option value="">None</option>
                  {active.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
            ))}
            <p className="text-xs text-muted md:col-span-3">After the configured criteria, remaining ties go to the earliest first submission.</p>
            {/* Preserve other boolean settings when saving this form */}
            {(["registration_open", "require_institutional_verification", "leader_only_project_submission", "require_team_approval_for_project", "allow_resubmission"] as const).map((k) => settings[k] ? <input key={k} type="hidden" name={k} value="on" /> : null)}
            <Checkbox id="jury_can_view_team_details" name="jury_can_view_team_details" defaultChecked={settings.jury_can_view_team_details} label="Jury can view team member names and institutions" className="md:col-span-3" />
            <Checkbox id="jury_can_view_other_scores" name="jury_can_view_other_scores" defaultChecked={settings.jury_can_view_other_scores} label="Jury can view other jury members' scores for the same project" className="md:col-span-3" />
            <div className="md:col-span-3"><SubmitButton>Save scoring settings</SubmitButton></div>
          </ActionForm>
        </CardBody>
      </Card>
    </div>
  );
}
