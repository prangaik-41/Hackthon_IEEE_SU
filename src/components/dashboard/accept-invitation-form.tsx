import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { ACADEMIC_YEARS } from "@/lib/constants";
import { acceptInvitationAction } from "@/app/dashboard/actions";
import type { Profile } from "@/lib/types";

export type InvitationDetails = {
  invitation_id: string; team_name: string; team_code: string; leader_name: string; slot: number; full_name: string;
  mobile?: string | null; college?: string | null; department?: string | null; academic_year?: string | null;
  student_id?: string | null; linkedin_url?: string | null;
};

export function AcceptInvitationForm({ invitation, profile }: { invitation: InvitationDetails; profile: Profile | null }) {
  const v = (k: keyof Profile, fallback?: string | null) => (profile?.[k] as string | null) || fallback || "";
  return (
    <ActionForm action={acceptInvitationAction} className="space-y-5">
      <input type="hidden" name="invitation_id" value={invitation.invitation_id} />
      <p className="text-sm text-muted">Confirm your details. They were pre-filled by your Team Leader — correct anything that is wrong.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="full_name" required><Input id="full_name" name="full_name" defaultValue={v("full_name", invitation.full_name)} required /></Field>
        <Field label="Mobile number" htmlFor="mobile" required><Input id="mobile" name="mobile" type="tel" defaultValue={v("mobile", invitation.mobile)} required /></Field>
        <Field label="College / University" htmlFor="college" required><Input id="college" name="college" defaultValue={v("college", invitation.college)} required /></Field>
        <Field label="Department" htmlFor="department" required><Input id="department" name="department" defaultValue={v("department", invitation.department)} required /></Field>
        <Field label="Academic year" htmlFor="academic_year" required>
          <Select id="academic_year" name="academic_year" defaultValue={v("academic_year", invitation.academic_year)} required>
            <option value="">Select</option>
            {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label="Student ID / Enrollment number" htmlFor="enrollment_no" required><Input id="enrollment_no" name="enrollment_no" defaultValue={v("enrollment_no", invitation.student_id)} required className="uppercase" /></Field>
        <Field label="LinkedIn profile" htmlFor="linkedin_url" className="sm:col-span-2"><Input id="linkedin_url" name="linkedin_url" type="url" defaultValue={v("linkedin_url", invitation.linkedin_url)} /></Field>
      </div>
      <Checkbox
        id="consent"
        name="consent"
        required
        label={<>I have reviewed the team information and I confirm that I want to participate in team <strong>{invitation.team_name}</strong> ({invitation.team_code}) as Team Member {invitation.slot}. I understand I can belong to only one team.</>}
      />
      <SubmitButton size="lg" className="w-full sm:w-auto" pendingLabel="Joining team…">Accept invitation &amp; join team</SubmitButton>
    </ActionForm>
  );
}
