import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { RedirectCountdown } from "@/components/auth/redirect-countdown";
import { safeNext } from "@/lib/utils";

export const metadata = { title: "Email verified" };

/** Shown after the verification link is opened; then continues to sign-in. */
export default async function EmailVerifiedPage({ searchParams }: { searchParams: Promise<{ email?: string; next?: string }> }) {
  const { email = "", next = "" } = await searchParams;
  const query = new URLSearchParams({ verified: "1" });
  if (email) query.set("email", email);
  const target = next ? safeNext(next) : "";
  if (target && target !== "/dashboard") query.set("next", target);
  const loginHref = `/login?${query.toString()}`;

  return (
    <div className="text-center">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
        <CheckCircle2 className="size-11" aria-hidden />
      </span>
      <h1 className="mt-6 text-3xl font-bold">You have been verified!</h1>
      <p className="mt-3 text-muted">
        Your email address{email ? <> <strong className="text-ink">{email}</strong></> : null} is verified. Sign in with your email and password to create or join your team.
      </p>
      <Link href={loginHref} className={buttonClass("primary", "lg", "mt-8 w-full")}>Continue to sign in</Link>
      <RedirectCountdown href={loginHref} seconds={5} />
    </div>
  );
}
