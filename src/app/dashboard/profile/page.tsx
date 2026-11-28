import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getMyVerification } from "@/lib/data";
import { ACADEMIC_YEARS } from "@/lib/constants";
import { updateProfileAction } from "../actions";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");
  const { profile, verification } = await getMyVerification(user.id);
  const locked = verification?.institution_status === "approved";
  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description={locked ? "Your identity is verified — name, college and enrollment number are locked. Contact the organizers to change them." : "Keep your details accurate; they are used for verification and certificates."} />
      <Card>
        <CardHeader title="Personal & academic details" />
        <CardBody>
          <ActionForm action={updateProfileAction} className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="full_name" required><Input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} readOnly={locked} required /></Field>
            <Field label="Account email" htmlFor="email" required hint="Used for login and official communication."><Input id="email" value={user.email} disabled /></Field>
            <Field label="Personal email" htmlFor="personal_email"><Input id="personal_email" name="personal_email" type="email" defaultValue={profile?.personal_email ?? ""} /></Field>
            <Field label="Mobile number" htmlFor="mobile" required><Input id="mobile" name="mobile" type="tel" defaultValue={profile?.mobile ?? ""} /></Field>
            <Field label="College / University" htmlFor="college" required><Input id="college" name="college" defaultValue={profile?.college ?? ""} readOnly={locked} /></Field>
            <Field label="Department" htmlFor="department" required><Input id="department" name="department" defaultValue={profile?.department ?? ""} /></Field>
            <Field label="Academic year" htmlFor="academic_year" required>
              <Select id="academic_year" name="academic_year" defaultValue={profile?.academic_year ?? ""}><option value="">Select</option>{ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
            </Field>
            <Field label="Enrollment / PRN number" htmlFor="enrollment_no" required><Input id="enrollment_no" name="enrollment_no" defaultValue={profile?.enrollment_no ?? ""} readOnly={locked} className="uppercase" /></Field>
            <Field label="LinkedIn profile" htmlFor="linkedin_url" className="sm:col-span-2"><Input id="linkedin_url" name="linkedin_url" type="url" defaultValue={profile?.linkedin_url ?? ""} /></Field>
            <div className="sm:col-span-2"><SubmitButton pendingLabel="Saving…">Save profile</SubmitButton></div>
          </ActionForm>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Security" />
        <CardBody className="flex flex-wrap gap-3">
          <Link href="/forgot-password" className={buttonClass("outline", "sm")}>Change password via secure email link</Link>
          <form action="/auth/signout" method="post"><button className={buttonClass("ghost", "sm")}>Sign out</button></form>
        </CardBody>
      </Card>
    </div>
  );
}
