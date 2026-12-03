"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { friendlyError } from "@/lib/errors";
import { createInviteToken, hashToken } from "@/lib/tokens";
import { flushOutboxSoon, sendTemplate } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { NOT_CONFIGURED_MESSAGE, isSupabaseConfigured, siteUrl } from "@/lib/env";
import { MIME_EXT, readObjectHead, signatureMatches, sanitizeFileName } from "@/lib/files";
import { firstIssue, leaderSchema, memberSchema, teamSchema, mobileSchema } from "@/lib/validation";
import { formatDateTime, str, bool } from "@/lib/utils";
import type { ActionResult } from "@/lib/types";

type InvitePayload = { invitation_id: string; email: string; full_name: string; slot: number; expires_at: string; team_name: string; team_code: string; leader_name: string };

async function sendInvitationEmail(inv: InvitePayload, rawToken: string) {
  return sendTemplate(
    "team_invitation",
    inv.email,
    {
      name: inv.full_name, leader_name: inv.leader_name, team_name: inv.team_name, team_code: inv.team_code,
      slot: inv.slot, expires_at: formatDateTime(inv.expires_at),
    },
    { url: `${siteUrl()}/invite/${rawToken}`, label: "Review invitation" },
  );
}

async function authed() {
  if (!isSupabaseConfigured()) throw new Error("NOT_CONFIGURED");
  const user = await getCurrentUser();
  if (!user) throw new Error("AUTH");
  return { user, supabase: await createClient() };
}

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof Error && e.message === "NOT_CONFIGURED") return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  if (e instanceof Error && e.message === "AUTH") return { ok: false, error: "Your session has expired. Please sign in again." };
  return { ok: false, error: friendlyError(e) };
}

// ---------------------------------------------------------------------------
// Team creation wizard
// ---------------------------------------------------------------------------
const wizardSchema = z.object({
  team: teamSchema,
  leader: leaderSchema,
  members: z.array(memberSchema).min(1, "Invite at least one team member — a team has 2 to 4 innovators.").max(3, "A team can have at most four innovators (you plus three members)."),
});
export type WizardInput = z.input<typeof wizardSchema>;

export async function createTeamAction(input: WizardInput): Promise<ActionResult<{ team_code: string; emailed: number; manualLinks: { email: string; url: string }[] }>> {
  try {
    const { user, supabase } = await authed();
    const parsed = wizardSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const { team, leader, members } = parsed.data;
    const emails = members.map((m) => m.email);
    const settings = await getSettings();
    const minSize = settings.min_team_size ?? 2;
    const maxSize = settings.team_size ?? 4;
    if (members.length + 1 < minSize || members.length + 1 > maxSize) {
      return { ok: false, error: `A team must have ${minSize} to ${maxSize} student innovators including the Team Leader.` };
    }
    if (new Set(emails).size !== emails.length) return { ok: false, error: "Each team member must have a different email address." };
    if (emails.includes(user.email.toLowerCase())) return { ok: false, error: "You are the Team Leader — invite other students as members." };
    const ids = [leader.enrollment_no, ...members.map((m) => m.student_id)].map((v) => v.replace(/\s/g, "").toUpperCase());
    if (new Set(ids).size !== ids.length) return { ok: false, error: "Each participant must have a unique enrollment / student ID." };
    if (!(await rateLimit("create-team", 5, 3600, user.id))) return { ok: false, error: "Too many attempts. Please try again later." };

    const tokens = members.map(() => createInviteToken());
    const { data, error } = await supabase.rpc("create_team", {
      p_team: team,
      p_leader: leader,
      p_invites: members.map((m, i) => ({ ...m, slot: i + 2, token_hash: tokens[i].hash })),
    });
    if (error) return { ok: false, error: friendlyError(error) };
    const result = data as { team_id: string; team_code: string; invitations: InvitePayload[] };
    let emailed = 0;
    const manualLinks: { email: string; url: string }[] = [];
    for (const inv of result.invitations) {
      const idx = inv.slot - 2;
      const sent = await sendInvitationEmail(inv, tokens[idx].raw);
      if (sent.sent) emailed++;
      else manualLinks.push({ email: inv.email, url: `${siteUrl()}/invite/${tokens[idx].raw}` });
    }
    await flushOutboxSoon();
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: `Team created. Team ID ${result.team_code}.`, data: { team_code: result.team_code, emailed, manualLinks } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Invitations & membership
// ---------------------------------------------------------------------------
export async function inviteMemberAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { user, supabase } = await authed();
    const parsed = memberSchema.safeParse({
      full_name: str(form, "full_name"), email: str(form, "email"), mobile: str(form, "mobile"), college: str(form, "college"),
      department: str(form, "department"), academic_year: str(form, "academic_year"), student_id: str(form, "student_id"),
      linkedin_url: str(form, "linkedin_url"),
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    if (!(await rateLimit("invite", 20, 3600, user.id))) return { ok: false, error: "Too many invitations sent. Please try again later." };
    const token = createInviteToken();
    const { data, error } = await supabase.rpc("create_invitation", {
      p_team_id: str(form, "team_id"), p_slot: Number(str(form, "slot")), p_member: parsed.data, p_token_hash: token.hash,
    });
    if (error) return { ok: false, error: friendlyError(error) };
    const sent = await sendInvitationEmail(data as InvitePayload, token.raw);
    revalidatePath("/dashboard/team");
    return {
      ok: true,
      message: sent.sent
        ? `Invitation sent to ${parsed.data.email}.`
        : `Invitation created, but email delivery is not configured. Share this secure link with ${parsed.data.email}: ${siteUrl()}/invite/${token.raw}`,
    };
  } catch (e) {
    return fail(e);
  }
}

export async function resendInvitationAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { user, supabase } = await authed();
    if (!(await rateLimit("resend-invite", 10, 3600, user.id))) return { ok: false, error: "Too many resends. Please try again later." };
    const token = createInviteToken();
    const { data, error } = await supabase.rpc("resend_invitation", { p_invitation_id: str(form, "invitation_id"), p_token_hash: token.hash });
    if (error) return { ok: false, error: friendlyError(error) };
    const sent = await sendInvitationEmail(data as InvitePayload, token.raw);
    revalidatePath("/dashboard/team");
    return {
      ok: true,
      message: sent.sent ? "Invitation resent with a new secure link." : `Invitation renewed. Email delivery is not configured — share this link: ${siteUrl()}/invite/${token.raw}`,
    };
  } catch (e) {
    return fail(e);
  }
}

export async function cancelInvitationAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const { error } = await supabase.rpc("cancel_invitation", { p_invitation_id: str(form, "invitation_id") });
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/dashboard/team");
    return { ok: true, message: "Invitation cancelled." };
  } catch (e) {
    return fail(e);
  }
}

export async function removeMemberAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const { error } = await supabase.rpc("remove_team_member", {
      p_team_id: str(form, "team_id"), p_user_id: str(form, "user_id"), p_reason: str(form, "reason") || null,
    });
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: "Member removed. You can now invite a replacement." };
  } catch (e) {
    return fail(e);
  }
}

export async function leaveTeamAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const { error } = await supabase.rpc("leave_team", { p_team_id: str(form, "team_id") });
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
  } catch (e) {
    return fail(e);
  }
  redirect("/dashboard");
}

export async function updateTeamAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const parsed = teamSchema.safeParse({
      name: str(form, "name"), category_id: str(form, "category_id"), college: str(form, "college"),
      department: str(form, "department"), academic_year: str(form, "academic_year"), description: str(form, "description"),
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const { error } = await supabase.rpc("update_team_info", { p_team_id: str(form, "team_id"), p: parsed.data });
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: "Team information updated." };
  } catch (e) {
    return fail(e);
  }
}

export async function submitRegistrationAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const { error } = await supabase.rpc("submit_team_registration", { p_team_id: str(form, "team_id") });
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: "Team registration submitted for review." };
  } catch (e) {
    return fail(e);
  }
}

// Accept / decline from the invitation page or dashboard.
export async function acceptInvitationAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const parsed = leaderSchema.omit({ personal_email: true }).safeParse({
      full_name: str(form, "full_name"), mobile: str(form, "mobile"), college: str(form, "college"), department: str(form, "department"),
      academic_year: str(form, "academic_year"), enrollment_no: str(form, "enrollment_no"), linkedin_url: str(form, "linkedin_url"),
    });
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
    const { data, error } = await supabase.rpc("accept_invitation", {
      p_invitation_id: str(form, "invitation_id"), p_profile: parsed.data, p_consent: bool(form, "consent"),
    });
    if (error) return { ok: false, error: friendlyError(error) };
    if (data && typeof data === "object" && "error" in data) return { ok: false, error: String((data as { error: string }).error) };
    await flushOutboxSoon();
  } catch (e) {
    return fail(e);
  }
  redirect("/dashboard/verification?joined=1");
}

export async function declineInvitationAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  try {
    const supabase = await createClient();
    if (!(await rateLimit("decline", 10, 600))) return { ok: false, error: "Too many attempts. Please try again later." };
    const raw = str(form, "token");
    const { error } = await supabase.rpc("decline_invitation", {
      p_invitation_id: str(form, "invitation_id") || null,
      p_token_hash: raw ? hashToken(raw) : null,
      p_reason: str(form, "reason").slice(0, 500) || null,
    });
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
    revalidatePath("/dashboard");
    return { ok: true, message: "Invitation declined. The Team Leader has been notified." };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------
export async function updateProfileAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const mobile = str(form, "mobile");
    if (mobile && !mobileSchema.safeParse(mobile).success) return { ok: false, error: "Enter a valid mobile number (10–15 digits)." };
    const linkedin = str(form, "linkedin_url");
    if (linkedin && !/^https:\/\/([a-z]+\.)?linkedin\.com\//i.test(linkedin)) return { ok: false, error: "Use a full LinkedIn URL starting with https://linkedin.com/" };
    const payload: Record<string, string> = {};
    for (const k of ["full_name", "mobile", "college", "department", "academic_year", "enrollment_no", "linkedin_url", "personal_email"]) {
      if (form.has(k)) payload[k] = str(form, k);
    }
    const { error } = await supabase.rpc("update_my_profile", { p: payload });
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: "Profile saved." };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Uploads: signed upload URL -> direct browser upload -> server-side validation -> RPC
// ---------------------------------------------------------------------------
type UploadMeta = { fileName: string; mime: string; size: number };
export type UploadTicket = { bucket: string; path: string; token: string };

export async function createVerificationUploadAction(meta: UploadMeta): Promise<ActionResult<UploadTicket>> {
  try {
    const { user, supabase } = await authed();
    const settings = await getSettings();
    if (!settings.allowed_id_mime_types.includes(meta.mime)) return { ok: false, error: "Upload a PDF, JPG or PNG file." };
    if (meta.size <= 0 || meta.size > settings.max_id_document_mb * 1024 * 1024) return { ok: false, error: `The file must be smaller than ${settings.max_id_document_mb} MB.` };
    if (!(await rateLimit("upload-id", 10, 3600, user.id))) return { ok: false, error: "Too many uploads. Please try again later." };
    const path = `${user.id}/${randomUUID()}.${MIME_EXT[meta.mime] ?? "bin"}`;
    const { data, error } = await supabase.storage.from("verification-documents").createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: "Could not prepare the upload. Please try again." };
    return { ok: true, data: { bucket: "verification-documents", path, token: data.token } };
  } catch (e) {
    return fail(e);
  }
}

async function validateStoredObject(bucket: string, path: string, mime: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
  if (!data?.signedUrl) return false;
  const head = await readObjectHead(data.signedUrl);
  return !!head && signatureMatches(mime, head);
}

async function discard(bucket: string, path: string) {
  const admin = createAdminClient();
  if (admin) await admin.storage.from(bucket).remove([path]);
  else await (await createClient()).storage.from(bucket).remove([path]);
}

export async function finalizeVerificationUploadAction(input: UploadMeta & { path: string; documentType: string }): Promise<ActionResult> {
  try {
    const { user, supabase } = await authed();
    if (!input.path.startsWith(`${user.id}/`)) return { ok: false, error: "Invalid upload." };
    if (!(await validateStoredObject("verification-documents", input.path, input.mime))) {
      await discard("verification-documents", input.path);
      return { ok: false, error: "The file content does not match its type. Upload a genuine PDF, JPG or PNG." };
    }
    const docType = ["student_id", "bonafide", "fee_receipt", "other_institutional_proof"].includes(input.documentType) ? input.documentType : "student_id";
    const { error } = await supabase.rpc("register_verification_document", {
      p_path: input.path, p_file_name: sanitizeFileName(input.fileName), p_mime: input.mime, p_size: input.size, p_document_type: docType,
    });
    if (error) {
      await discard("verification-documents", input.path);
      return { ok: false, error: friendlyError(error) };
    }
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: "Document uploaded. A verification officer will review it." };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Registration fee (one UPI payment per team, verified by the organizers)
// ---------------------------------------------------------------------------
const PAYMENT_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const PAYMENT_MAX_MB = 5;

export async function createPaymentUploadAction(meta: UploadMeta & { teamId: string }): Promise<ActionResult<UploadTicket>> {
  try {
    const { user, supabase } = await authed();
    if (!/^[0-9a-f-]{36}$/.test(meta.teamId)) return { ok: false, error: "Invalid team." };
    if (!PAYMENT_MIME.includes(meta.mime)) return { ok: false, error: "Upload the payment screenshot as JPG, PNG, WebP or PDF." };
    if (meta.size <= 0 || meta.size > PAYMENT_MAX_MB * 1024 * 1024) return { ok: false, error: `The file must be smaller than ${PAYMENT_MAX_MB} MB.` };
    if (!(await rateLimit("upload-payment", 10, 3600, user.id))) return { ok: false, error: "Too many uploads. Please try again later." };
    const path = `${meta.teamId}/${randomUUID()}.${MIME_EXT[meta.mime] ?? "bin"}`;
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: "Only the Team Leader can upload the payment proof." };
    return { ok: true, data: { bucket: "payment-proofs", path, token: data.token } };
  } catch (e) {
    return fail(e);
  }
}

export async function finalizePaymentUploadAction(
  input: UploadMeta & { path: string; teamId: string; category: string; membershipNo: string; utr: string; payerName: string },
): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    if (!input.path.startsWith(`${input.teamId}/`)) return { ok: false, error: "Invalid upload." };
    if (!(await validateStoredObject("payment-proofs", input.path, input.mime))) {
      await discard("payment-proofs", input.path);
      return { ok: false, error: "The file content does not match its type. Upload a genuine screenshot (JPG, PNG, WebP) or PDF." };
    }
    const { error } = await supabase.rpc("submit_team_payment", {
      p_team_id: input.teamId,
      p_category: input.category,
      p_membership_no: input.membershipNo,
      p_utr: input.utr,
      p_payer_name: input.payerName,
      p_proof_path: input.path,
      p_proof_file_name: sanitizeFileName(input.fileName),
      p_proof_mime: input.mime,
    });
    if (error) {
      await discard("payment-proofs", input.path);
      return { ok: false, error: friendlyError(error) };
    }
    await flushOutboxSoon();
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: "Payment submitted. The organizers will verify it shortly." };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------
const PROJECT_FIELDS = [
  "title", "category_id", "problem_statement", "proposed_solution", "abstract", "objectives", "innovation", "methodology",
  "hardware_components", "software_components", "expected_outcomes", "applications", "future_scope", "development_stage",
  "video_url", "github_url",
] as const;

export async function saveProjectAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const payload: Record<string, unknown> = {};
    for (const k of PROJECT_FIELDS) payload[k] = str(form, k).slice(0, k === "title" ? 150 : 5000);
    payload.technologies = str(form, "technologies").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 25);
    for (const k of ["video_url", "github_url"] as const) {
      const v = payload[k] as string;
      if (v && !/^https:\/\/\S+$/i.test(v)) return { ok: false, error: "Links must be full URLs starting with https://" };
    }
    const { error } = await supabase.rpc("save_project", { p_team_id: str(form, "team_id"), p: payload });
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/dashboard/project", "layout");
    return { ok: true, message: "Project draft saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function createProjectUploadAction(meta: UploadMeta & { teamId: string; kind: string }): Promise<ActionResult<UploadTicket>> {
  try {
    const { user, supabase } = await authed();
    const settings = await getSettings();
    if (!settings.allowed_project_mime_types.includes(meta.mime)) return { ok: false, error: "This file format is not accepted." };
    if (meta.size <= 0 || meta.size > settings.max_project_file_mb * 1024 * 1024) return { ok: false, error: `Files must be smaller than ${settings.max_project_file_mb} MB.` };
    if (!(await rateLimit("upload-project", 40, 3600, user.id))) return { ok: false, error: "Too many uploads. Please try again later." };
    if (!/^[0-9a-f-]{36}$/.test(meta.teamId)) return { ok: false, error: "Invalid team." };
    const path = `${meta.teamId}/${randomUUID()}.${MIME_EXT[meta.mime] ?? "bin"}`;
    const { data, error } = await supabase.storage.from("project-files").createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: "You are not allowed to upload files for this project." };
    return { ok: true, data: { bucket: "project-files", path, token: data.token } };
  } catch (e) {
    return fail(e);
  }
}

export async function finalizeProjectUploadAction(input: UploadMeta & { path: string; projectId: string; kind: string }): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    if (!(await validateStoredObject("project-files", input.path, input.mime))) {
      await discard("project-files", input.path);
      return { ok: false, error: "The file content does not match its declared type." };
    }
    const { data, error } = await supabase.rpc("register_project_file", {
      p_project_id: input.projectId, p_kind: input.kind, p_path: input.path, p_file_name: sanitizeFileName(input.fileName),
      p_mime: input.mime, p_size: input.size,
    });
    if (error) {
      await discard("project-files", input.path);
      return { ok: false, error: friendlyError(error) };
    }
    const replaced = ((data as { replaced_paths?: string[] })?.replaced_paths ?? []).filter(Boolean);
    if (replaced.length) await supabase.storage.from("project-files").remove(replaced);
    revalidatePath("/dashboard/project", "layout");
    return { ok: true, message: "File uploaded." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProjectFileAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const { data, error } = await supabase.rpc("delete_project_file", { p_file_id: str(form, "file_id") });
    if (error) return { ok: false, error: friendlyError(error) };
    if (typeof data === "string") await supabase.storage.from("project-files").remove([data]);
    revalidatePath("/dashboard/project", "layout");
    return { ok: true, message: "File removed." };
  } catch (e) {
    return fail(e);
  }
}

export async function submitProjectAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await authed();
    const { data, error } = await supabase.rpc("submit_project", { p_project_id: str(form, "project_id") });
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
    revalidatePath("/dashboard", "layout");
    const r = data as { submission_code: string; version: number };
    return { ok: true, message: `Project submitted. Submission ID ${r.submission_code} (version ${r.version}).` };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export async function markNotificationsReadAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const { user, supabase } = await authed();
    const id = str(form, "id");
    let q = supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
    if (id) q = q.eq("id", id);
    const { error } = await q;
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
