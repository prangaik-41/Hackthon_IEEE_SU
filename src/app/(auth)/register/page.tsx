import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { PasswordInput } from "@/components/auth/password-input";
import { signUpAction } from "../actions";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next = "/dashboard", email = "" } = await searchParams;
  return (
    <div>
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Every team member needs their own verified account. Use your institutional email address where possible.</p>
      <ActionForm action={signUpAction} className="mt-8 space-y-5">
        <input type="hidden" name="next" value={next} />
        <Field label="Full name" htmlFor="full_name" required>
          <Input id="full_name" name="full_name" autoComplete="name" required minLength={3} maxLength={100} />
        </Field>
        <Field label="Email address" htmlFor="email" required hint="If you were invited to a team, use the email address the invitation was sent to.">
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={email} required />
        </Field>
        <Field label="Password" htmlFor="password" required hint="At least 8 characters with uppercase, lowercase and a number.">
          <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" required>
          <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required minLength={8} />
        </Field>
        <Checkbox id="terms" name="terms" required label={<>I agree to the <Link href="/terms" className="font-semibold text-electric" target="_blank">Terms</Link> and <Link href="/privacy" className="font-semibold text-electric" target="_blank">Privacy Policy</Link>.</>} />
        <SubmitButton className="w-full" size="lg" pendingLabel="Creating account…">Create account</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted">
        Already registered? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-electric">Sign in</Link>
      </p>
    </div>
  );
}
