import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field } from "@/components/ui/form";
import { PasswordInput } from "@/components/auth/password-input";
import { getCurrentUser } from "@/lib/auth";
import { resetPasswordAction } from "../actions";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/forgot-password");
  return (
    <div>
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <p className="mt-1 text-sm text-muted">Signed in as {user.email}.</p>
      <ActionForm action={resetPasswordAction} className="mt-8 space-y-5">
        <Field label="New password" htmlFor="password" required hint="At least 8 characters with uppercase, lowercase and a number.">
          <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm" required>
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required minLength={8} />
        </Field>
        <SubmitButton className="w-full" size="lg" pendingLabel="Saving…">Update password</SubmitButton>
      </ActionForm>
    </div>
  );
}
