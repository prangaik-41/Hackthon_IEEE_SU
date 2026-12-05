import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { PasswordInput } from "@/components/auth/password-input";
import { resendVerificationAction, signInAction } from "../actions";

export const metadata = { title: "Login" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; email?: string; registered?: string; verified?: string; unverified?: string }>;
}) {
  const { next = "", error, email = "", registered, verified, unverified } = await searchParams;
  const needsLink = Boolean(registered || unverified);
  return (
    <div>
      <h1 className="text-3xl font-bold">{registered ? "Check your email" : "Welcome back"}</h1>
      <p className="mt-1 text-sm text-muted">Sign in to manage your team, verification and project.</p>

      {registered ? (
        <Alert tone="success" title="Account created" className="mt-5">
          We sent a verification link to <strong>{email || "your email"}</strong>. Click the link in that email to verify your address, then sign in below.
        </Alert>
      ) : null}
      {unverified ? (
        <Alert tone="warning" title="Email not verified yet" className="mt-5">
          Click the verification link we sent to <strong>{email || "your email"}</strong>, then sign in again.
        </Alert>
      ) : null}
      {verified ? <Alert tone="success" title="Email verified" className="mt-5">Your email address is verified. Sign in to continue.</Alert> : null}
      {error ? <Alert tone="error" className="mt-5">That link is invalid or has expired. Sign in, or request a new verification link below.</Alert> : null}

      <ActionForm action={signInAction} className="mt-8 space-y-5">
        <input type="hidden" name="next" value={next} />
        <Field label="Email address" htmlFor="email" required>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={email} required />
        </Field>
        <Field label="Password" htmlFor="password" required>
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-sm font-semibold text-electric">Forgot password?</Link>
        </div>
        <SubmitButton className="w-full" size="lg" pendingLabel="Signing in…">Sign in</SubmitButton>
      </ActionForm>

      {needsLink || error ? (
        <div className="mt-6 rounded-xl border border-line bg-white p-4">
          <p className="text-sm font-medium">Didn&apos;t receive the verification email?</p>
          <p className="mt-1 text-xs text-muted">Check your spam or promotions folder, or send a new link.</p>
          <ActionForm action={resendVerificationAction} className="mt-3 flex gap-2" showInlineError={false}>
            <input type="hidden" name="next" value={next} />
            <label htmlFor="resend-email" className="sr-only">Email address</label>
            <Input id="resend-email" name="email" type="email" defaultValue={email} required />
            <SubmitButton variant="outline" pendingLabel="Sending…">Resend link</SubmitButton>
          </ActionForm>
        </div>
      ) : null}

      <p className="mt-6 text-center text-sm text-muted">
        New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-electric">Create an account</Link>
      </p>
    </div>
  );
}
