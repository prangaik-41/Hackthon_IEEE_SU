import Link from "next/link";
import { Crown, MailWarning, ShieldCheck, Users, XCircle } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Input } from "@/components/ui/form";
import { InvitationStatusBadge } from "@/components/ui/status";
import { AcceptInvitationForm, type InvitationDetails } from "@/components/dashboard/accept-invitation-form";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { hashToken } from "@/lib/tokens";
import { formatDateTime, maskEmail } from "@/lib/utils";
import { declineInvitationAction } from "@/app/dashboard/actions";
import type { InvitationStatus, Profile } from "@/lib/types";

export const metadata = { title: "Team invitation" };

type Inv = InvitationDetails & { email: string; status: InvitationStatus; expires_at: string; category: string | null; team_college: string; team_description: string | null };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isSupabaseConfigured() || !/^[A-Za-z0-9_-]{20,100}$/.test(token)) return <Invalid />;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invitation", { p_token_hash: hashToken(token) });
  const inv = data as Inv | null;
  if (!inv) return <Invalid />;
  const user = await getCurrentUser();
  const self = `/invite/${token}`;

  let profile: Profile | null = null;
  let alreadyInTeam = false;
  if (user) {
    const [{ data: p }, { data: m }] = await Promise.all([
      supabase.from("participant_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("team_members").select("team_id").eq("user_id", user.id).maybeSingle(),
    ]);
    profile = p as Profile | null;
    alreadyInTeam = !!m;
  }
  const emailMatches = user && user.email.toLowerCase() === inv.email.toLowerCase();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-electric uppercase">Team invitation</p>
        <h1 className="mt-1 text-3xl font-bold">Join {inv.team_name}</h1>
        <p className="mt-1 text-muted">{inv.leader_name} invited you to join as Team Member {inv.slot}.</p>
      </div>
      <Card>
        <CardHeader title="Team details" action={<InvitationStatusBadge status={inv.status} />} />
        <CardBody>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Team ID</dt><dd className="font-mono font-semibold">{inv.team_code}</dd></div>
            <div><dt className="text-muted">Team Leader</dt><dd className="flex items-center gap-1.5 font-semibold"><Crown className="size-4 text-accent" />{inv.leader_name}</dd></div>
            <div><dt className="text-muted">Category</dt><dd className="font-semibold">{inv.category ?? "To be selected"}</dd></div>
            <div><dt className="text-muted">Institution</dt><dd className="font-semibold">{inv.team_college}</dd></div>
            <div><dt className="text-muted">Invited email</dt><dd className="font-semibold">{maskEmail(inv.email)}</dd></div>
            <div><dt className="text-muted">Expires</dt><dd className="font-semibold">{formatDateTime(inv.expires_at)}</dd></div>
            {inv.team_description ? <div className="sm:col-span-2"><dt className="text-muted">About the team</dt><dd>{inv.team_description}</dd></div> : null}
          </dl>
        </CardBody>
      </Card>

      {inv.status !== "pending" ? (
        <Alert tone="warning" title="This invitation is no longer active">
          {inv.status === "expired" ? "It has expired. Ask your Team Leader to resend it." : `Status: ${inv.status}.`}
        </Alert>
      ) : !user ? (
        <Card>
          <CardHeader title="Step 1 · Sign in with the invited email" description="To join, you need your own account using the email address this invitation was sent to. You must verify that email." />
          <CardBody className="flex flex-wrap gap-3">
            <Link href={`/register?email=${encodeURIComponent(inv.email)}&next=${encodeURIComponent(self)}`} className={buttonClass("primary")}><Users className="size-4" /> Create account</Link>
            <Link href={`/login?next=${encodeURIComponent(self)}`} className={buttonClass("outline")}>I already have an account</Link>
          </CardBody>
        </Card>
      ) : !emailMatches ? (
        <Alert tone="error" title="Signed in with a different email">
          You are signed in as {user.email}, but this invitation was sent to {maskEmail(inv.email)}. Sign out and sign in with the invited email.
          <form action="/auth/signout" method="post" className="mt-3"><button className={buttonClass("outline", "sm")}>Sign out</button></form>
        </Alert>
      ) : !user.account.email_verified_at ? (
        <Alert tone="warning" title="Verify your email first">
          <Link className="font-semibold underline" href={`/verify-email?email=${encodeURIComponent(user.email)}&next=${encodeURIComponent(self)}`}>Verify your email address</Link> before accepting.
        </Alert>
      ) : alreadyInTeam ? (
        <Alert tone="warning" title="You are already in a team">A participant can belong to only one team. <Link href="/dashboard/team" className="font-semibold underline">View your team</Link>.</Alert>
      ) : user.account.role !== "participant" ? (
        <Alert tone="error">Organizer and jury accounts cannot join teams.</Alert>
      ) : (
        <Card>
          <CardHeader title="Step 2 · Review your details and accept" description={<span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-emerald-600" /> Email verified: {user.email}</span>} />
          <CardBody><AcceptInvitationForm invitation={inv} profile={profile} /></CardBody>
        </Card>
      )}

      {inv.status === "pending" ? (
        <Card>
          <CardHeader title="Not joining this team?" description="Declining notifies the Team Leader so they can invite someone else." />
          <CardBody>
            <ActionForm action={declineInvitationAction} confirm="Decline this invitation? This cannot be undone." confirmLabel="Decline invitation" confirmTone="danger" className="flex flex-col gap-3 sm:flex-row">
              <input type="hidden" name="token" value={token} />
              <label htmlFor="reason" className="sr-only">Reason (optional)</label>
              <Input id="reason" name="reason" placeholder="Reason (optional)" maxLength={500} />
              <SubmitButton variant="outline">Decline invitation</SubmitButton>
            </ActionForm>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function Invalid() {
  return (
    <div className="rounded-3xl border border-line bg-white p-10 text-center">
      <XCircle className="mx-auto size-12 text-red-500" />
      <h1 className="mt-4 text-2xl font-bold">Invitation not found</h1>
      <p className="mt-2 text-muted">This invitation link is invalid or has been replaced by a newer one. Ask your Team Leader to resend the invitation.</p>
      <p className="mt-6"><MailWarning className="inline size-4" /> Always use the most recent invitation email.</p>
    </div>
  );
}
