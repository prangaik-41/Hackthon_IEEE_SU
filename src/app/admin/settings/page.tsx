import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { STAGES } from "@/lib/constants";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { ADMIN_ROLES, FILE_KINDS } from "@/lib/constants";
import { toLocalInput } from "@/lib/utils";
import { updateSettingsAction } from "../actions";

export const metadata = { title: "Event settings" };

export default async function SettingsPage() {
  await requireRole(ADMIN_ROLES, "/admin/settings");
  const s = await getSettings();
  const dt = (name: keyof typeof s, label: string, hint?: string) => (
    <Field label={label} htmlFor={name} hint={hint}><Input id={name} name={name} type="datetime-local" defaultValue={toLocalInput(s[name] as string | null)} /></Field>
  );
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Event settings" description="All dates are entered in Indian Standard Time. Nothing is shown publicly until you enter it." />
      <ActionForm action={updateSettingsAction} className="space-y-6">
        <input type="hidden" name="_bools" value="1" />
        <input type="hidden" name="_files" value="1" />
        <Card>
          <CardHeader title="Event identity" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Event title" htmlFor="event_title" required><Input id="event_title" name="event_title" defaultValue={s.event_title} required /></Field>
            <Field label="Subtitle" htmlFor="event_subtitle" required><Input id="event_subtitle" name="event_subtitle" defaultValue={s.event_subtitle} required /></Field>
            <Field label="Tagline" htmlFor="tagline" required><Input id="tagline" name="tagline" defaultValue={s.tagline} required /></Field>
            <Field label="Event description" htmlFor="event_description" required className="sm:col-span-2"><Textarea id="event_description" name="event_description" defaultValue={s.event_description} required /></Field>
            <Field label="Organizer" htmlFor="organizer" required><Input id="organizer" name="organizer" defaultValue={s.organizer} required /></Field>
            <Field label="Affiliation" htmlFor="affiliation" required><Input id="affiliation" name="affiliation" defaultValue={s.affiliation} required /></Field>
            <Field label="About the competition" htmlFor="about_text" className="sm:col-span-2"><Textarea id="about_text" name="about_text" defaultValue={s.about_text ?? ""} /></Field>
            <Field label="Edition year" htmlFor="edition_year" required><Input id="edition_year" name="edition_year" type="number" min={2000} max={2100} defaultValue={s.edition_year} /></Field>
            <Field label="Venue" htmlFor="venue"><Input id="venue" name="venue" defaultValue={s.venue ?? ""} /></Field>
            {dt("event_date", "Event date / start", "Enables the homepage countdown")}
            {dt("event_end_date", "Event end")}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Registration & deadlines" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Checkbox id="registration_open" name="registration_open" defaultChecked={s.registration_open} label="Registration unlocked (master switch)" className="sm:col-span-2" />
            <Field label="Current competition stage (homepage tracker)" htmlFor="current_stage" required className="sm:col-span-2" hint="Moves the progress line on the homepage.">
              <Select id="current_stage" name="current_stage" defaultValue={String(s.current_stage)}>
                {STAGES.map((label, i) => <option key={label} value={i}>{label}</option>)}
              </Select>
            </Field>
            {dt("registration_opens_at", "Registration opens")}
            {dt("registration_closes_at", "Registration closes")}
            {dt("member_change_deadline", "Member change deadline", "Defaults to registration close")}
            {dt("verification_deadline", "Verification deadline")}
            {dt("project_submission_deadline", "Project submission deadline")}
            <Field label="Invitation validity (days)" htmlFor="invitation_expiry_days" required><Input id="invitation_expiry_days" name="invitation_expiry_days" type="number" min={1} max={60} defaultValue={s.invitation_expiry_days} /></Field>
            <Field label="Minimum team size" htmlFor="min_team_size" required hint="Including the Team Leader. Enforced by the database.">
              <Select id="min_team_size" name="min_team_size" defaultValue={String(s.min_team_size ?? 2)}>{[2, 3, 4].map((n) => <option key={n} value={n}>{n} innovators</option>)}</Select>
            </Field>
            <Field label="Maximum team size" htmlFor="team_size" required hint="Including the Team Leader (up to 4).">
              <Select id="team_size" name="team_size" defaultValue={String(s.team_size ?? 4)}>{[2, 3, 4].map((n) => <option key={n} value={n}>{n} innovators</option>)}</Select>
            </Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Registration fee (per team, UPI)" description="The Team Leader pays once per team. Payments are verified manually on the Payments page before the team registration can be submitted." />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Checkbox id="payment_required" name="payment_required" defaultChecked={s.payment_required} label="A verified registration fee payment is required before team registration can be submitted" />
            </div>
            <Field label="Fee — IEEE student member Team Leader (₹)" htmlFor="fee_ieee_member" required><Input id="fee_ieee_member" name="fee_ieee_member" type="number" min={0} max={100000} defaultValue={s.fee_ieee_member} /></Field>
            <Field label="Fee — non-IEEE member Team Leader (₹)" htmlFor="fee_non_member" required><Input id="fee_non_member" name="fee_non_member" type="number" min={0} max={100000} defaultValue={s.fee_non_member} /></Field>
            <Field label="UPI ID" htmlFor="upi_id" required hint="Payments are made to this UPI ID."><Input id="upi_id" name="upi_id" defaultValue={s.upi_id ?? ""} /></Field>
            <Field label="Payee name shown in UPI apps" htmlFor="upi_payee_name"><Input id="upi_payee_name" name="upi_payee_name" defaultValue={s.upi_payee_name ?? ""} /></Field>
            <Field label="Extra payment instructions (optional)" htmlFor="payment_instructions" className="sm:col-span-2"><Textarea id="payment_instructions" name="payment_instructions" rows={2} defaultValue={s.payment_instructions ?? ""} /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Rules & eligibility" />
          <CardBody className="grid gap-4">
            <Checkbox id="require_institutional_verification" name="require_institutional_verification" defaultChecked={s.require_institutional_verification} label="Institutional identity verification is mandatory for every member" />
            <Checkbox id="leader_only_project_submission" name="leader_only_project_submission" defaultChecked={s.leader_only_project_submission} label="Only the Team Leader can edit and submit the project" />
            <Checkbox id="require_team_approval_for_project" name="require_team_approval_for_project" defaultChecked={s.require_team_approval_for_project} label="Require organizer approval of the team before project submission" />
            <Checkbox id="allow_resubmission" name="allow_resubmission" defaultChecked={s.allow_resubmission} label="Allow project resubmission (new versions) before the deadline" />
            <Field label="Eligibility rules (public)" htmlFor="eligibility_text"><Textarea id="eligibility_text" name="eligibility_text" rows={4} defaultValue={s.eligibility_text ?? ""} /></Field>
            <Field label="Additional rules (public)" htmlFor="rules_text"><Textarea id="rules_text" name="rules_text" rows={4} defaultValue={s.rules_text ?? ""} /></Field>
            <Field label="Prizes / recognitions (public)" htmlFor="prizes_text" hint="Leave empty until officially confirmed."><Textarea id="prizes_text" name="prizes_text" rows={3} defaultValue={s.prizes_text ?? ""} /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Submission requirements" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-medium">Required project documents</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {Object.entries(FILE_KINDS).map(([k, v]) => <Checkbox key={k} id={`rpf-${k}`} name="required_project_files" value={k} defaultChecked={s.required_project_files.includes(k)} label={v.label} />)}
              </div>
            </fieldset>
            <Field label="Max institutional document size (MB)" htmlFor="max_id_document_mb" required><Input id="max_id_document_mb" name="max_id_document_mb" type="number" min={1} max={50} defaultValue={s.max_id_document_mb} /></Field>
            <Field label="Max project file size (MB)" htmlFor="max_project_file_mb" required hint="Storage bucket limit is 25 MB by default; raise it in Supabase if needed."><Input id="max_project_file_mb" name="max_project_file_mb" type="number" min={1} max={50} defaultValue={s.max_project_file_mb} /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Identifiers" />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Field label="Team ID prefix" htmlFor="team_id_prefix" required hint={`e.g. ${s.team_id_prefix}-${s.edition_year}-0001`}><Input id="team_id_prefix" name="team_id_prefix" defaultValue={s.team_id_prefix} pattern="[A-Za-z0-9-]{2,24}" required /></Field>
            <Field label="Submission ID prefix" htmlFor="submission_id_prefix" required><Input id="submission_id_prefix" name="submission_id_prefix" defaultValue={s.submission_id_prefix} pattern="[A-Za-z0-9-]{2,24}" required /></Field>
            <Field label="Certificate ID prefix" htmlFor="certificate_id_prefix" required><Input id="certificate_id_prefix" name="certificate_id_prefix" defaultValue={s.certificate_id_prefix} pattern="[A-Za-z0-9-]{2,24}" required /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Contact, social & certificates" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Official contact email" htmlFor="contact_email"><Input id="contact_email" name="contact_email" type="email" defaultValue={s.contact_email ?? ""} /></Field>
            <Field label="Contact phone" htmlFor="contact_phone"><Input id="contact_phone" name="contact_phone" defaultValue={s.contact_phone ?? ""} /></Field>
            <Field label="Address" htmlFor="contact_address" className="sm:col-span-2"><Input id="contact_address" name="contact_address" defaultValue={s.contact_address ?? ""} /></Field>
            <Field label="Student member contacts" htmlFor="student_contacts_text" className="sm:col-span-2" hint="One per line: Name | email (optional) | phone. Shown on the Contact page, footer and Help & Support.">
              <Textarea id="student_contacts_text" name="student_contacts_text" rows={6} className="font-mono text-xs"
                defaultValue={(s.student_contacts ?? []).map((c) => [c.name, c.email ?? "", c.phone ?? ""].join(" | ")).join("\n")} />
            </Field>
            {(["linkedin", "instagram", "youtube", "twitter", "website"] as const).map((k) => (
              <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)} URL`} htmlFor={`social_${k}`}><Input id={`social_${k}`} name={`social_${k}`} type="url" placeholder="https://" defaultValue={s.social_links?.[k] ?? ""} /></Field>
            ))}
            <Field label="Certificate signatory name" htmlFor="signatory_name"><Input id="signatory_name" name="signatory_name" defaultValue={s.signatory_name ?? ""} /></Field>
            <Field label="Certificate signatory title" htmlFor="signatory_title"><Input id="signatory_title" name="signatory_title" defaultValue={s.signatory_title ?? ""} /></Field>
          </CardBody>
        </Card>
        {/* preserve jury flags (edited on the Rounds & Criteria page) */}
        {s.jury_can_view_team_details ? <input type="hidden" name="jury_can_view_team_details" value="on" /> : null}
        {s.jury_can_view_other_scores ? <input type="hidden" name="jury_can_view_other_scores" value="on" /> : null}
        <Alert tone="info">Changes are recorded in the audit log.</Alert>
        <SubmitButton size="lg" pendingLabel="Saving…">Save all settings</SubmitButton>
      </ActionForm>
    </div>
  );
}
