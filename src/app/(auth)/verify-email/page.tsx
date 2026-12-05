import Link from "next/link";
import { MailCheck } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Input } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { resendVerificationAction } from "../actions";

export const metadata = { title: "Verify your email" };

/** Link-only verification: explains the email link and lets the user request a new one. */
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; next?: string }> }) {
  const { email = "", next = "/dashboard" } = await searchParams;
  const loginHref = `/login?email=${encodeURIComponent(email)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-electric/10 text-electric"><MailCheck className="size-6" /></span>
      <h1 className="mt-4 text-3xl font-bold">Verify your email</h1>
      <p className="mt-2 text-sm text-muted">
        Open the email we sent{email ? <> to <strong className="text-ink">{email}</strong></> : null} and click the <strong className="text-ink">verification link</strong>. Then sign in with your email and password.
      </p>
      <Link href={loginHref} className={buttonClass("primary", "lg", "mt-6 w-full")}>Go to sign in</Link>
      <div className="mt-8 rounded-xl border border-line bg-white p-4">
        <p className="text-sm font-medium">Didn&apos;t receive the email?</p>
        <p className="mt-1 text-xs text-muted">Check your spam or promotions folder, or send a new verification link.</p>
        <ActionForm action={resendVerificationAction} className="mt-3 flex gap-2" showInlineError={false}>
          <input type="hidden" name="next" value={next} />
          <label htmlFor="resend-email" className="sr-only">Email address</label>
          <Input id="resend-email" name="email" type="email" defaultValue={email} required />
          <SubmitButton variant="outline" pendingLabel="Sending…">Resend link</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
