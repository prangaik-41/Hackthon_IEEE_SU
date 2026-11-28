import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { PasswordInput } from "@/components/auth/password-input";
import { signInAction } from "../actions";

export const metadata = { title: "Login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "", error } = await searchParams;
  return (
    <div>
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Sign in to manage your team, verification and project.</p>
      {error ? <Alert tone="error" className="mt-5">That link is invalid or has expired. Please sign in or request a new link.</Alert> : null}
      <ActionForm action={signInAction} className="mt-8 space-y-5">
        <input type="hidden" name="next" value={next} />
        <Field label="Email address" htmlFor="email" required>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password" required>
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-sm font-semibold text-electric">Forgot password?</Link>
        </div>
        <SubmitButton className="w-full" size="lg" pendingLabel="Signing in…">Sign in</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted">
        New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-electric">Create an account</Link>
      </p>
    </div>
  );
}
