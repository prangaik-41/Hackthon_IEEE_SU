"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { NOT_CONFIGURED_MESSAGE, isSupabaseConfigured } from "@/lib/env";
import { friendlyError } from "@/lib/errors";
import { flushOutboxSoon } from "@/lib/email";
import { CONTENT_TABLES } from "@/lib/content-schema";
import { bool, fromLocalInput, str } from "@/lib/utils";
import type { ActionResult, AppRole } from "@/lib/types";

const ADMIN: AppRole[] = ["super_admin", "competition_admin"];
const STAFF: AppRole[] = [...ADMIN, "verification_officer"];

async function guard(roles: AppRole[]) {
  if (!isSupabaseConfigured()) throw new Error("NOT_CONFIGURED");
  const user = await getCurrentUser();
  if (!user || !user.account.is_active || !roles.includes(user.account.role)) throw new Error("FORBIDDEN");
  return { user, supabase: await createClient() };
}

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof Error && e.message === "NOT_CONFIGURED") return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  if (e instanceof Error && e.message === "FORBIDDEN") return { ok: false, error: "You do not have permission to perform this action." };
  return { ok: false, error: friendlyError(e) };
}

async function rpc(roles: AppRole[], fn: string, args: Record<string, unknown>, message: string, paths: string[] = ["/admin"]): Promise<ActionResult> {
  try {
    const { supabase } = await guard(roles);
    const { error } = await supabase.rpc(fn, args);
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
    paths.forEach((p) => revalidatePath(p, "layout"));
    return { ok: true, message };
  } catch (e) {
    return fail(e);
  }
}

// ---------- Teams ----------
export async function reviewTeamAction(_: ActionResult | null, f: FormData) {
  const action = str(f, "action");
  const labels: Record<string, string> = { approve: "Team approved.", reject: "Team rejected.", request_correction: "Correction requested.", reopen: "Team reopened." };
  return rpc(ADMIN, "admin_review_team", { p_team_id: str(f, "team_id"), p_action: action, p_note: str(f, "note") || null }, labels[action] ?? "Updated.");
}

export async function setMemberChangesAction(_: ActionResult | null, f: FormData) {
  const unlocked = str(f, "unlocked") === "true";
  return rpc(ADMIN, "admin_set_member_changes", { p_team_id: str(f, "team_id"), p_unlocked: unlocked }, unlocked ? "Member changes unlocked for this team." : "Member changes locked.");
}

export async function adminRemoveMemberAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "remove_team_member", { p_team_id: str(f, "team_id"), p_user_id: str(f, "user_id"), p_reason: str(f, "reason") || "Removed by administrator" }, "Member removed.");
}

export async function adminCreateTeamAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_create_team", {
    p_leader_email: str(f, "leader_email"),
    p_team: { name: str(f, "name"), category_id: str(f, "category_id"), college: str(f, "college"), department: str(f, "department"), academic_year: str(f, "academic_year"), description: str(f, "description") },
  }, "Team created. The leader can now invite members.");
}

export async function setRegistrationOpenAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase, user } = await guard(ADMIN);
    const open = str(f, "open") === "true";
    const { error } = await supabase.from("event_settings").update({ registration_open: open, updated_by: user.id }).eq("id", 1);
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/", "layout");
    return { ok: true, message: open ? "Registration unlocked." : "Registration locked." };
  } catch (e) {
    return fail(e);
  }
}

// ---------- Verification ----------
export async function reviewDocumentAction(_: ActionResult | null, f: FormData) {
  const action = str(f, "action");
  const labels: Record<string, string> = { approve: "Document approved.", reject: "Document rejected.", request_resubmission: "Resubmission requested." };
  return rpc(STAFF, "review_verification_document", {
    p_document_id: str(f, "document_id"), p_action: action, p_reason: str(f, "reason") || null, p_notes: str(f, "notes") || null,
  }, labels[action] ?? "Reviewed.", ["/admin"]);
}

// ---------- Registration fee payments ----------
export async function reviewPaymentAction(_: ActionResult | null, f: FormData) {
  const action = str(f, "action");
  return rpc(STAFF, "review_team_payment", {
    p_payment_id: str(f, "payment_id"), p_action: action, p_note: str(f, "note") || null,
  }, action === "verify" ? "Payment verified." : "Payment rejected — the team has been notified.", ["/admin"]);
}

// ---------- Settings ----------
const TEXT_SETTINGS = ["upi_id", "upi_payee_name", "payment_instructions", "event_title", "event_subtitle", "tagline", "event_description", "organizer", "affiliation", "about_text", "eligibility_text", "rules_text", "prizes_text", "venue", "contact_email", "contact_phone", "contact_address", "signatory_name", "signatory_title", "team_id_prefix", "submission_id_prefix", "certificate_id_prefix"];
const DATE_SETTINGS = ["event_date", "event_end_date", "registration_opens_at", "registration_closes_at", "member_change_deadline", "verification_deadline", "project_submission_deadline"];
const BOOL_SETTINGS = ["payment_required", "registration_open", "require_institutional_verification", "leader_only_project_submission", "require_team_approval_for_project", "allow_resubmission", "jury_can_view_team_details", "jury_can_view_other_scores"];
const INT_SETTINGS = ["edition_year", "invitation_expiry_days", "max_id_document_mb", "max_project_file_mb", "current_stage", "min_team_size", "team_size", "fee_ieee_member", "fee_non_member"];

export async function updateSettingsAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase, user } = await guard(ADMIN);
    const patch: Record<string, unknown> = { updated_by: user.id };
    for (const k of TEXT_SETTINGS) if (f.has(k)) patch[k] = str(f, k) || null;
    for (const k of ["event_title", "event_subtitle", "tagline", "event_description", "organizer", "affiliation", "team_id_prefix", "submission_id_prefix", "certificate_id_prefix"]) {
      if (f.has(k) && !str(f, k)) return { ok: false, error: `${k.replace(/_/g, " ")} is required.` };
    }
    for (const k of ["team_id_prefix", "submission_id_prefix", "certificate_id_prefix"]) if (f.has(k)) patch[k] = str(f, k).toUpperCase();
    for (const k of DATE_SETTINGS) if (f.has(k)) patch[k] = fromLocalInput(f.get(k));
    if (f.has("_bools")) for (const k of BOOL_SETTINGS) patch[k] = bool(f, k);
    for (const k of INT_SETTINGS) if (f.has(k)) patch[k] = Number(str(f, k));
    if (f.has("upi_id") && patch.upi_id && !/^[A-Za-z0-9._-]{2,255}@[A-Za-z][A-Za-z0-9.-]{1,63}$/.test(String(patch.upi_id))) {
      return { ok: false, error: "Enter a valid UPI ID, e.g. name@oksbi." };
    }
    for (const k of ["fee_ieee_member", "fee_non_member"]) {
      if (f.has(k) && (!Number.isInteger(patch[k]) || Number(patch[k]) < 0 || Number(patch[k]) > 100000)) return { ok: false, error: "Fees must be whole rupee amounts." };
    }
    if (f.has("min_team_size") || f.has("team_size")) {
      const minSize = Number(patch.min_team_size ?? 2);
      const maxSize = Number(patch.team_size ?? 4);
      if (![2, 3, 4].includes(minSize) || ![2, 3, 4].includes(maxSize) || minSize > maxSize) {
        return { ok: false, error: "Team size must be between 2 and 4 innovators, and the minimum cannot exceed the maximum." };
      }
    }
    if (f.has("_files")) {
      patch.required_project_files = f.getAll("required_project_files").map(String).filter((v) => ["abstract", "report", "presentation", "image", "additional"].includes(v));
    }
    if (f.has("social_linkedin")) {
      const links: Record<string, string> = {};
      for (const k of ["linkedin", "instagram", "youtube", "twitter", "website"]) {
        const v = str(f, `social_${k}`);
        if (v && !/^https:\/\//.test(v)) return { ok: false, error: "Social links must start with https://" };
        if (v) links[k] = v;
      }
      patch.social_links = links;
    }
    if (f.has("student_contacts_text")) {
      const contacts = [];
      for (const line of String(f.get("student_contacts_text") ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 20)) {
        const [name, email, phone] = line.split("|").map((p) => p.trim());
        if (!name) continue;
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: `Invalid email for ${name}.` };
        if (phone && !/^\+?[0-9 ]{8,18}$/.test(phone)) return { ok: false, error: `Invalid phone number for ${name}.` };
        contacts.push({ name: name.slice(0, 80), role: "Student Member", email: email || null, phone: phone || null });
      }
      patch.student_contacts = contacts;
    }
    if (f.has("tie_break_1")) patch.tie_break_criteria = ["tie_break_1", "tie_break_2", "tie_break_3"].map((k) => str(f, k)).filter((v) => /^[0-9a-f-]{36}$/.test(v));
    const { error } = await supabase.from("event_settings").update(patch).eq("id", 1);
    if (error) return { ok: false, error: error.code === "23514" ? "One of the values is outside its allowed range (prefixes: A–Z, 0–9 and hyphen)." : friendlyError(error) };
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved." };
  } catch (e) {
    return fail(e);
  }
}

// ---------- Generic content CRUD (categories, timeline, process, FAQs, rounds, criteria, announcements) ----------
export async function saveContentAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase, user } = await guard(ADMIN);
    const def = CONTENT_TABLES[str(f, "_table")];
    if (!def) return { ok: false, error: "Unknown content type." };
    const id = str(f, "_id");
    const row: Record<string, unknown> = {};
    for (const field of def.fields) {
      const raw = str(f, field.name);
      if (field.required && field.type !== "bool" && !raw) return { ok: false, error: `${field.label} is required.` };
      switch (field.type) {
        case "bool": row[field.name] = bool(f, field.name); break;
        case "int": row[field.name] = raw ? Math.trunc(Number(raw)) : 0; break;
        case "number": row[field.name] = raw ? Number(raw) : null; break;
        case "datetime": row[field.name] = fromLocalInput(raw); break;
        case "uuid": row[field.name] = /^[0-9a-f-]{36}$/.test(raw) ? raw : null; break;
        case "date": row[field.name] = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null; break;
        case "list": row[field.name] = raw.split(/[,\n]/).map((v) => v.trim()).filter(Boolean).slice(0, 30); break;
        default: row[field.name] = raw || null;
      }
      if ((field.type === "int" || field.type === "number") && raw && Number.isNaN(Number(raw))) return { ok: false, error: `${field.label} must be a number.` };
    }
    if (def.table === "competition_categories") {
      row.slug = String(row.slug ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      if (row.image_url && !/^https:\/\//.test(String(row.image_url))) return { ok: false, error: "Image URL must start with https://" };
    }
    if (def.table === "past_events") {
      row.slug = String(row.slug ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      const images = [row.cover_image, ...((row.gallery as string[]) ?? [])].filter(Boolean) as string[];
      if (images.some((u) => !/^(https:\/\/|\/events\/)/.test(u))) return { ok: false, error: "Images must be https:// URLs or /events/… paths." };
      if (row.source_url && !/^https:\/\//.test(String(row.source_url))) return { ok: false, error: "The post URL must start with https://" };
    }
    if (def.table === "announcements") {
      if (!row.publish_at) row.publish_at = new Date().toISOString();
      if (!id) row.created_by = user.id;
    }
    const q = id ? supabase.from(def.table).update(row).eq("id", id) : supabase.from(def.table).insert(row);
    const { error } = await q;
    if (error) return { ok: false, error: error.code === "23505" ? "An item with this slug / key already exists." : error.code === "23514" ? "A value is outside its allowed range." : friendlyError(error) };
    await supabase.rpc("admin_log", { p_action: `${def.table}.${id ? "updated" : "created"}`, p_entity_type: def.table, p_entity_id: id || null, p_details: { label: row[def.labelField] } });
    if (def.table === "announcements" && row.is_published && row.send_email) {
      const admin = createAdminClient();
      if (admin) await admin.rpc("dispatch_announcement_emails");
      await flushOutboxSoon();
    }
    revalidatePath("/", "layout");
    return { ok: true, message: id ? "Saved." : "Created." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteContentAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await guard(ADMIN);
    const def = CONTENT_TABLES[str(f, "_table")];
    if (!def) return { ok: false, error: "Unknown content type." };
    const id = str(f, "_id");
    const { error } = await supabase.from(def.table).delete().eq("id", id);
    if (error) return { ok: false, error: error.code === "23503" ? "This item is in use. Deactivate it instead." : friendlyError(error) };
    await supabase.rpc("admin_log", { p_action: `${def.table}.deleted`, p_entity_type: def.table, p_entity_id: id, p_details: {} });
    revalidatePath("/", "layout");
    return { ok: true, message: "Deleted." };
  } catch (e) {
    return fail(e);
  }
}

// ---------- Projects ----------
export async function updateProjectAdminAction(_: ActionResult | null, f: FormData) {
  const p: Record<string, unknown> = {};
  if (f.has("status")) p.status = str(f, "status");
  if (f.has("status_note")) p.status_note = str(f, "status_note");
  if (f.has("_public")) {
    p.is_public = bool(f, "is_public");
    p.public_summary = str(f, "public_summary");
  }
  if (f.has("_unlock")) p.edit_unlocked = bool(f, "edit_unlocked");
  return rpc(ADMIN, "admin_update_project", { p_project_id: str(f, "project_id"), p }, "Project updated.");
}

// ---------- Jury ----------
export async function assignJuryAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_assign_jury", { p_jury_user: str(f, "jury_user_id"), p_project_id: str(f, "project_id"), p_round_id: str(f, "round_id") }, "Project assigned.");
}
export async function unassignJuryAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_unassign_jury", { p_assignment_id: str(f, "assignment_id") }, "Assignment removed.");
}
export async function reopenEvaluationAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_reopen_evaluation", { p_evaluation_id: str(f, "evaluation_id") }, "Evaluation reopened for the jury member.");
}
export async function updateJuryProfileAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await guard(ADMIN);
    const { error } = await supabase.from("jury_members").update({
      display_name: str(f, "display_name"), designation: str(f, "designation") || null, organization: str(f, "organization") || null,
      expertise: str(f, "expertise") || null,
    }).eq("user_id", str(f, "user_id"));
    if (error) return { ok: false, error: friendlyError(error) };
    revalidatePath("/admin/jury");
    return { ok: true, message: "Jury profile saved." };
  } catch (e) {
    return fail(e);
  }
}

// ---------- Results ----------
export async function upsertResultAction(_: ActionResult | null, f: FormData) {
  const pos = str(f, "position");
  return rpc(ADMIN, "admin_upsert_result", {
    p_project_id: str(f, "project_id"), p_position: pos ? Number(pos) : null, p_award: str(f, "award") || null, p_round_id: str(f, "round_id") || null,
  }, "Result saved.");
}
export async function deleteResultAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_delete_result", { p_project_id: str(f, "project_id") }, "Result removed.");
}
export async function publishResultsAction(_: ActionResult | null, f: FormData) {
  const publish = str(f, "publish") === "true";
  return rpc(ADMIN, "admin_publish_results", { p_publish: publish }, publish ? "Results published." : "Results hidden from the public.", ["/admin", "/results"]);
}
export async function shortlistAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_update_project", { p_project_id: str(f, "project_id"), p: { status: str(f, "status") } }, "Project status updated.");
}

// ---------- Certificates ----------
export async function issueCertificatesAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await guard(ADMIN);
    const { data, error } = await supabase.rpc("issue_certificates", {
      p_team_id: str(f, "team_id"), p_type: str(f, "type"), p_award_text: str(f, "award_text") || null, p_user_ids: null,
    });
    if (error) return { ok: false, error: friendlyError(error) };
    await flushOutboxSoon();
    revalidatePath("/admin/certificates");
    return { ok: true, message: data ? `${data} certificate(s) issued.` : "All members already hold this certificate." };
  } catch (e) {
    return fail(e);
  }
}
export async function revokeCertificateAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "revoke_certificate", { p_certificate_id: str(f, "certificate_id"), p_reason: str(f, "reason") }, "Certificate revoked.");
}

// ---------- Users ----------
export async function setUserRoleAction(_: ActionResult | null, f: FormData) {
  return rpc(ADMIN, "admin_set_user_role", {
    p_user_id: str(f, "user_id"), p_role: str(f, "role"),
    p_jury: { display_name: str(f, "display_name"), designation: str(f, "designation"), organization: str(f, "organization"), expertise: str(f, "expertise") },
  }, "Role updated.");
}
export async function setUserActiveAction(_: ActionResult | null, f: FormData) {
  const active = str(f, "active") === "true";
  return rpc(["super_admin"], "admin_set_user_active", { p_user_id: str(f, "user_id"), p_active: active }, active ? "Account activated." : "Account deactivated.");
}

// ---------- Email templates ----------
export async function updateEmailTemplateAction(_: ActionResult | null, f: FormData): Promise<ActionResult> {
  try {
    const { supabase, user } = await guard(ADMIN);
    const subject = str(f, "subject");
    const body = String(f.get("body_html") ?? "").trim();
    if (!subject || !body) return { ok: false, error: "Subject and body are required." };
    if (/<script|javascript:|on\w+=/i.test(body)) return { ok: false, error: "Scripts and inline event handlers are not allowed in email templates." };
    const { error } = await supabase.from("email_templates").update({ subject, body_html: body, updated_by: user.id }).eq("key", str(f, "key"));
    if (error) return { ok: false, error: friendlyError(error) };
    await supabase.rpc("admin_log", { p_action: "email_template.updated", p_entity_type: "email_templates", p_entity_id: str(f, "key"), p_details: {} });
    revalidatePath("/admin/email-templates");
    return { ok: true, message: "Template saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function processOutboxAction(): Promise<ActionResult> {
  try {
    await guard(ADMIN);
    await flushOutboxSoon();
    revalidatePath("/admin/email-templates");
    return { ok: true, message: "Email queue processed." };
  } catch (e) {
    return fail(e);
  }
}
