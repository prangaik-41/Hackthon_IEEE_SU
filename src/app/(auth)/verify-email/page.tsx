import Link from "next/link";
import { MailCheck } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { resendVerificationAction, verifyOtpAction } from "../actions";

export const metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; next?: string; sent?: string }> }) {
  const { email = "", next = "/dashboard", sent } = await searchParams;
  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-electric/10 text-electric"><MailCheck className="size-6" /></span>
      <h1 className="mt-4 text-3xl font-bold">Verify your email</h1>
      {sent ? (
        <Alert tone="success" className="mt-4">
          If the address is new, we sent a verification email to <strong>{email}</strong>. Click the link or enter the code below.
        </Alert>
      ) : (
        <p className="mt-2 text-sm text-muted">Your email address must be verified before you can sign in, create a team or accept an invitation.</p>
      )}
      <ActionForm action={verifyOtpAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Email address" htmlFor="email" required>
          <Input id="email" name="email" type="email" defaultValue={email} required autoComplete="email" />
        </Field>
        <Field label="Verification code" htmlFor="token" required hint="The 6-digit code from the verification email.">
          <Input id="token" name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" maxLength={8} required className="font-mono text-lg tracking-[0.4em]" />
        </Field>
        <SubmitButton className="w-full" pendingLabel="Verifying…">Verify email</SubmitButton>
      </ActionForm>
      <div className="mt-8 rounded-xl border border-line bg-white p-4">
        <p className="text-sm font-medium">Didn&apos;t receive it?</p>
        <ActionForm action={resendVerificationAction} className="mt-3 flex gap-2" showInlineError={false}>
          <input type="hidden" name="next" value={next} />
          <label htmlFor="resend-email" className="sr-only">Email address</label>
          <Input id="resend-email" name="email" type="email" defaultValue={email} required />
          <SubmitButton variant="outline" pendingLabel="Sending…">Resend</SubmitButton>
        </ActionForm>
      </div>
      <p className="mt-6 text-center text-sm text-muted"><Link href="/login" className="font-semibold text-electric">Back to sign in</Link></p>
    </div>
  );
}
