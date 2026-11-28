import "server-only";
import { Resend } from "resend";
import { createAdminClient } from "./supabase/server";
import { siteUrl } from "./env";

const BRAND = { navy: "#071426", blue: "#246BFD", cyan: "#00D4FF" };

function escapeHtml(v: string): string {
  return v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function renderString(template: string, vars: Record<string, unknown>, html: boolean): string {
  return template.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_, key: string) => {
    const raw = vars[key];
    const value = raw === undefined || raw === null ? "" : String(raw);
    if (!html) return value;
    return escapeHtml(value).replace(/\n/g, "<br/>");
  });
}

export function wrapEmail(bodyHtml: string, opts: { eventTitle: string; organizer: string; ctaUrl?: string; ctaLabel?: string }): string {
  const cta = opts.ctaUrl
    ? `<p style="margin:28px 0"><a href="${opts.ctaUrl}" style="background:${BRAND.blue};color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600;display:inline-block">${escapeHtml(opts.ctaLabel || "Open dashboard")}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#F5F7FB;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0B1930">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E3E8F2">
<tr><td style="background:${BRAND.navy};padding:22px 28px;border-bottom:3px solid ${BRAND.cyan}">
<div style="color:#fff;font-size:18px;font-weight:700;letter-spacing:.3px">${escapeHtml(opts.eventTitle)}</div>
<div style="color:#9FB3D1;font-size:12px;margin-top:4px">${escapeHtml(opts.organizer)} · IEEE Region 10</div></td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">${bodyHtml}${cta}</td></tr>
<tr><td style="padding:18px 28px;background:#F5F7FB;color:#5B6B85;font-size:12px">This is an automated message from the official competition platform. Please do not share invitation links.</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email:skipped — RESEND_API_KEY/EMAIL_FROM not configured] to=${to} subject="${subject}"`);
    return { sent: false, error: "Email provider not configured" };
  }
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
    ...(process.env.EMAIL_REPLY_TO ? { replyTo: process.env.EMAIL_REPLY_TO } : {}),
  });
  return error ? { sent: false, error: error.message } : { sent: true };
}

type TemplateRow = { key: string; subject: string; body_html: string };

async function loadContext() {
  const admin = createAdminClient();
  if (!admin) return null;
  const [{ data: settings }, { data: templates }] = await Promise.all([
    admin.from("event_settings").select("event_title, organizer").eq("id", 1).single(),
    admin.from("email_templates").select("key, subject, body_html"),
  ]);
  return { admin, settings: settings ?? { event_title: "Project Exhibition & Innovation Pitch", organizer: "IEEE Student Branch, Sanjivani University" }, templates: (templates ?? []) as TemplateRow[] };
}

/** Sends a template directly (used for invitation emails, which carry a secret link). */
export async function sendTemplate(key: string, to: string, vars: Record<string, unknown>, cta?: { url: string; label: string }) {
  const ctx = await loadContext();
  const eventTitle = ctx?.settings.event_title ?? "Project Exhibition & Innovation Pitch";
  const organizer = ctx?.settings.organizer ?? "IEEE Student Branch, Sanjivani University";
  const tpl = ctx?.templates.find((t) => t.key === key);
  const allVars = { event_title: eventTitle, ...vars };
  const subject = tpl ? renderString(tpl.subject, allVars, false) : String(vars.title ?? eventTitle);
  const body = tpl ? renderString(tpl.body_html, allVars, true) : `<p>${escapeHtml(String(vars.body ?? ""))}</p>`;
  return sendEmail(to, subject, wrapEmail(body, { eventTitle, organizer, ctaUrl: cta?.url, ctaLabel: cta?.label }));
}

/**
 * Delivers queued emails from the transactional outbox. Database functions enqueue
 * messages atomically with the state change; this worker sends them.
 */
export async function processOutbox(limit = 25): Promise<{ sent: number; failed: number; skipped: number }> {
  const ctx = await loadContext();
  if (!ctx) return { sent: 0, failed: 0, skipped: 0 };
  const { admin, settings, templates } = ctx;
  const { data: batch } = await admin.rpc("claim_email_batch", { p_limit: limit });
  let sent = 0, failed = 0, skipped = 0;
  for (const row of (batch ?? []) as { id: string; to_email: string; template_key: string; variables: Record<string, unknown> }[]) {
    const tpl = templates.find((t) => t.key === row.template_key);
    if (!tpl) {
      await admin.from("email_outbox").update({ status: "failed", last_error: "Template missing" }).eq("id", row.id);
      failed++;
      continue;
    }
    const vars: Record<string, unknown> = { event_title: settings.event_title, ...row.variables };
    const link = typeof vars.link === "string" && vars.link ? `${siteUrl()}${vars.link}` : `${siteUrl()}/dashboard`;
    const html = wrapEmail(renderString(tpl.body_html, vars, true), {
      eventTitle: settings.event_title, organizer: settings.organizer, ctaUrl: link, ctaLabel: "Open the platform",
    });
    const result = await sendEmail(row.to_email, renderString(tpl.subject, vars, false), html);
    if (result.sent) {
      await admin.from("email_outbox").update({ status: "sent", sent_at: new Date().toISOString(), last_error: null }).eq("id", row.id);
      sent++;
    } else if (result.error === "Email provider not configured") {
      await admin.from("email_outbox").update({ status: "skipped", last_error: result.error }).eq("id", row.id);
      skipped++;
    } else {
      await admin.from("email_outbox").update({ status: "failed", last_error: result.error?.slice(0, 500) }).eq("id", row.id);
      failed++;
    }
  }
  return { sent, failed, skipped };
}

/** Fire-and-forget delivery after a mutation; cron also sweeps the queue. */
export async function flushOutboxSoon() {
  try {
    await processOutbox(20);
  } catch (e) {
    console.error("[outbox]", e);
  }
}
