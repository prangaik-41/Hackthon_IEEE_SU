import Link from "next/link";
import QRCode from "qrcode";
import { CheckCircle2, Download, History, Lock, LogOut, Mail, UserMinus, Users, XCircle } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui/misc";
import { InvitationStatusBadge, TeamStatusBadge } from "@/components/ui/status";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { MemberVerificationTable } from "@/components/dashboard/member-table";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getMyTeamContext, getSettings } from "@/lib/data";
import { ACADEMIC_YEARS, TEAM_STATUS } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { formatDateTime } from "@/lib/utils";
import { PAYMENT_STATUS } from "@/lib/payment";
import {
  cancelInvitationAction, inviteMemberAction, leaveTeamAction, removeMemberAction, resendInvitationAction,
  submitRegistrationAction, updateTeamAction,
} from "../actions";

export const metadata = { title: "My Team" };

export default async function TeamPage() {
  const user = await requireUser("/dashboard/team");
  const ctx = await getMyTeamContext(user.id);
  if (!ctx) {
    return (
      <div>
        <PageHeader title="My Team" />
        <EmptyState icon={Users} title="You are not in a team yet" description="Create a team as Team Leader or accept an invitation." action={<Link href="/dashboard/team/create" className={buttonClass("accent")}>Create a team</Link>} />
      </div>
    );
  }
  const { team, members, invitations, eligibility, role } = ctx;
  const isLeader = role === "leader";
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const supabase = await createClient();
  const { data: audit } = await supabase
    .from("audit_logs").select("id, action, details, created_at").eq("team_id", team.id).order("created_at", { ascending: false }).limit(25);
  const editableStatus = !["registration_submitted", "approved", "rejected"].includes(team.status);
  const deadline = settings.member_change_deadline ?? settings.registration_closes_at;
  // UI hint only — member_changes_allowed() in the database re-checks this on every change.
  const canChangeMembers = team.member_changes_unlocked || (editableStatus && (!deadline || new Date(deadline).getTime() > Date.now()));
  const submitted = ["registration_submitted", "approved"].includes(team.status);
  const qr = team.status === "approved" ? await QRCode.toDataURL(`${siteUrl()}/verify/team/${team.team_code}`, { margin: 1, width: 220, color: { dark: "#071426", light: "#ffffff" } }) : null;
  const maxSize = settings.team_size ?? 4;
  const minSize = settings.min_team_size ?? 2;
  // Only the next free slot is offered, so the leader adds members one at a time up to the maximum team size.
  const openSlots = [2, 3, 4]
    .filter((s) => s <= maxSize && !members.some((m) => m.slot === s) && !invitations.some((i) => i.slot === s && i.status === "pending"))
    .slice(0, 1);
  const filled = members.length + invitations.filter((i) => i.status === "pending").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Team ID · ${team.team_code}`}
        title={team.name}
        description={`${ctx.categoryTitle ?? "Domain not selected"} · ${team.college} · ${team.department}`}
        actions={
          <>
            <TeamStatusBadge status={team.status} />
            {submitted ? <a href="/api/team/confirmation" className={buttonClass("outline", "sm")}><Download className="size-4" /> Registration confirmation</a> : null}
          </>
        }
      />
      <Alert tone={team.status === "rejected" ? "error" : team.status === "requires_correction" ? "warning" : team.status === "approved" ? "success" : "info"} title={TEAM_STATUS[team.status].label}>
        {team.review_note && ["rejected", "requires_correction", "approved"].includes(team.status) ? team.review_note : TEAM_STATUS[team.status].description}
      </Alert>

      <Card>
        <CardHeader title="Team members & verification" description="Each innovator's email and institutional verification are tracked separately." />
        <CardBody>
          <MemberVerificationTable
            members={members}
            invitations={invitations}
            maxSlots={maxSize}
            minSlots={minSize}
            actions={isLeader ? (slot, member, invitation) => (
              <div className="flex justify-end gap-2">
                {member && member.role !== "leader" && canChangeMembers ? (
                  <ActionForm action={removeMemberAction} confirm={`Remove ${member.profile?.full_name ?? member.email} from the team? They will be notified and you can invite a replacement.`} confirmLabel="Remove member" confirmTone="danger" showInlineError={false}>
                    <input type="hidden" name="team_id" value={team.id} />
                    <input type="hidden" name="user_id" value={member.user_id} />
                    <SubmitButton variant="ghost" size="sm" pendingLabel="Removing…"><UserMinus className="size-4" /> Remove</SubmitButton>
                  </ActionForm>
                ) : null}
                {invitation ? (
                  <>
                    <ActionForm action={resendInvitationAction} showInlineError={false}>
                      <input type="hidden" name="invitation_id" value={invitation.id} />
                      <SubmitButton variant="ghost" size="sm" pendingLabel="Sending…"><Mail className="size-4" /> Resend</SubmitButton>
                    </ActionForm>
                    <ActionForm action={cancelInvitationAction} confirm={`Cancel the invitation for ${invitation.email}?`} confirmLabel="Cancel invitation" confirmTone="danger" showInlineError={false}>
                      <input type="hidden" name="invitation_id" value={invitation.id} />
                      <SubmitButton variant="ghost" size="sm"><XCircle className="size-4" /> Cancel</SubmitButton>
                    </ActionForm>
                  </>
                ) : null}
                {!member && !invitation ? <a href={`#invite-${slot}`} className="text-sm font-semibold text-electric">Invite</a> : null}
              </div>
            ) : undefined}
          />
          {!canChangeMembers && !submitted ? <p className="mt-3 flex items-center gap-2 text-xs text-muted"><Lock className="size-3.5" /> Member changes are closed. Contact the organizers for an exception.</p> : null}
        </CardBody>
      </Card>

      {isLeader && openSlots.length && canChangeMembers ? (
        <Card>
          <CardHeader title={filled < minSize ? "Invite a member (required)" : "Invite another member (optional)"} description={`Teams have ${minSize} to ${maxSize} student innovators including the Team Leader. The invitee must sign in with this email, verify it and accept — they are never added without consent.`} />
          <CardBody className="space-y-8">
            {openSlots.map((slot) => (
              <ActionForm key={slot} action={inviteMemberAction} resetOnSuccess className="scroll-mt-24" >
                <fieldset id={`invite-${slot}`} className="grid gap-4 rounded-2xl border border-line p-4 sm:grid-cols-2">
                  <legend className="px-2 text-sm font-semibold text-electric">Team Member {slot}</legend>
                  <input type="hidden" name="team_id" value={team.id} />
                  <input type="hidden" name="slot" value={slot} />
                  <Field label="Full name" htmlFor={`n${slot}`} required><Input id={`n${slot}`} name="full_name" required /></Field>
                  <Field label="Email address" htmlFor={`e${slot}`} required><Input id={`e${slot}`} name="email" type="email" required /></Field>
                  <Field label="Mobile number" htmlFor={`mo${slot}`} required><Input id={`mo${slot}`} name="mobile" type="tel" required /></Field>
                  <Field label="College / University" htmlFor={`c${slot}`} required><Input id={`c${slot}`} name="college" defaultValue={team.college} required /></Field>
                  <Field label="Department" htmlFor={`d${slot}`} required><Input id={`d${slot}`} name="department" required /></Field>
                  <Field label="Academic year" htmlFor={`y${slot}`} required>
                    <Select id={`y${slot}`} name="academic_year" required defaultValue=""><option value="">Select</option>{ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
                  </Field>
                  <Field label="Student ID / Enrollment number" htmlFor={`s${slot}`} required><Input id={`s${slot}`} name="student_id" required className="uppercase" /></Field>
                  <Field label="LinkedIn profile" htmlFor={`l${slot}`}><Input id={`l${slot}`} name="linkedin_url" type="url" /></Field>
                  <div className="sm:col-span-2"><SubmitButton pendingLabel="Sending invitation…"><Mail className="size-4" /> Send invitation</SubmitButton></div>
                </fieldset>
              </ActionForm>
            ))}
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader title="Registration eligibility" description="All conditions must be met before the leader can submit the registration." />
          <CardBody>
            {eligibility ? (
              <ul className="space-y-2.5 text-sm">
                {[
                  [eligibility.members >= minSize && eligibility.members <= maxSize, `${minSize} to ${maxSize} members (${eligibility.members} joined)`],
                  [eligibility.leaders === 1, "One designated Team Leader"],
                  [eligibility.pending_invitations === 0, eligibility.pending_invitations ? `No pending invitations (${eligibility.pending_invitations} awaiting response)` : "No pending invitations"],
                  [eligibility.emails_verified === eligibility.members, `All member emails verified (${eligibility.emails_verified}/${eligibility.members})`],
                  ...(eligibility.institutional_required ? [[eligibility.institutions_approved === eligibility.members, `All institutional identities approved (${eligibility.institutions_approved}/${eligibility.members})`] as [boolean, string]] : []),
                  ...(eligibility.payment_required ? [[eligibility.payment_status === "verified", `Registration fee verified (${PAYMENT_STATUS[eligibility.payment_status ?? "not_paid"].label})`] as [boolean, string]] : []),
                ].map(([ok, label]) => (
                  <li key={String(label)} className="flex items-center gap-2">
                    {ok ? <CheckCircle2 className="size-5 text-emerald-500" /> : <XCircle className="size-5 text-slate-300" />}
                    <span className={ok ? "text-ink" : "text-muted"}>{label}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {isLeader && !submitted && team.status !== "rejected" ? (
              <ActionForm action={submitRegistrationAction} className="mt-6" confirm="Submit your team registration for review? Member changes will be locked after submission." confirmLabel="Submit registration">
                <input type="hidden" name="team_id" value={team.id} />
                <SubmitButton variant="accent" disabled={!eligibility?.eligible} pendingLabel="Submitting…">Submit team registration</SubmitButton>
                {!eligibility?.eligible ? <p className="mt-2 text-xs text-muted">Available once every condition above is met.</p> : null}
              </ActionForm>
            ) : null}
            {submitted ? <p className="mt-4 text-sm text-muted">Submitted on {formatDateTime(team.registration_submitted_at)}.</p> : null}
          </CardBody>
        </Card>
        {qr ? (
          <Card>
            <CardHeader title="Team verification QR" description="Links to the public verification page for your approved team." />
            <CardBody className="flex items-center gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`QR code for team ${team.team_code}`} className="size-36 rounded-xl border border-line" />
              <div className="text-sm">
                <p className="font-mono font-semibold">{team.team_code}</p>
                <Link href={`/verify/team/${team.team_code}`} className="mt-2 inline-block font-semibold text-electric">Open public page</Link>
              </div>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardHeader title="Invitation history" />
            <CardBody>
              {invitations.length ? (
                <ul className="space-y-2 text-sm">
                  {invitations.slice(0, 8).map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{i.email} <span className="text-xs text-muted">· slot {i.slot}</span></span>
                      <InvitationStatusBadge status={i.status} />
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted">No invitations yet.</p>}
            </CardBody>
          </Card>
        )}
      </div>

      {isLeader && (editableStatus || team.status === "requires_correction") ? (
        <Card>
          <CardHeader title="Edit team information" />
          <CardBody>
            <ActionForm action={updateTeamAction} className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="team_id" value={team.id} />
              <Field label="Team name" htmlFor="tname" required><Input id="tname" name="name" defaultValue={team.name} required maxLength={60} /></Field>
              <Field label="Domain" htmlFor="tcat" required={categories.length > 0}>
                <Select id="tcat" name="category_id" defaultValue={team.category_id ?? ""}><option value="">Select</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select>
              </Field>
              <Field label="College / University" htmlFor="tcol" required><Input id="tcol" name="college" defaultValue={team.college} required /></Field>
              <Field label="Department" htmlFor="tdep" required><Input id="tdep" name="department" defaultValue={team.department} required /></Field>
              <Field label="Academic year" htmlFor="tyr" required>
                <Select id="tyr" name="academic_year" defaultValue={team.academic_year}>{ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
              </Field>
              <Field label="Description" htmlFor="tdesc" className="sm:col-span-2"><Textarea id="tdesc" name="description" defaultValue={team.description ?? ""} maxLength={600} /></Field>
              <div className="sm:col-span-2"><SubmitButton pendingLabel="Saving…">Save changes</SubmitButton></div>
            </ActionForm>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Team activity log" description="Every membership and registration change is recorded." />
        <CardBody>
          {audit?.length ? (
            <Table>
              <thead><tr><Th>When</Th><Th>Activity</Th></tr></thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(a.created_at)}</Td>
                    <Td><span className="inline-flex items-center gap-2"><History className="size-3.5 text-muted" />{a.action.replace(/[._]/g, " ")}</span></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : <p className="text-sm text-muted">No activity yet.</p>}
        </CardBody>
      </Card>

      {!isLeader && canChangeMembers ? (
        <ActionForm action={leaveTeamAction} confirm="Leave this team? The Team Leader will need to invite a replacement." confirmLabel="Leave team" confirmTone="danger">
          <input type="hidden" name="team_id" value={team.id} />
          <SubmitButton variant="outline" pendingLabel="Leaving…"><LogOut className="size-4" /> Leave team</SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
