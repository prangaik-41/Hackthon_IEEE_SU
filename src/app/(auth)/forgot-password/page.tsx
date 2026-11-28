import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/form";
import { forgotPasswordAction } from "../actions";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-1 text-sm text-muted">Enter your account email and we&apos;ll send a secure reset link.</p>
      <ActionForm action={forgotPasswordAction} className="mt-8 space-y-5" resetOnSuccess>
        <Field label="Email address" htmlFor="email" required>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <SubmitButton className="w-full" size="lg" pendingLabel="Sending…">Send reset link</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted"><Link href="/login" className="font-semibold text-electric">Back to sign in</Link></p>
    </div>
  );
}
