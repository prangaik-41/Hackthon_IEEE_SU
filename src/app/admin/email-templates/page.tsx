import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, PageHeader, StatCard } from "@/components/ui/misc";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, Input, Textarea } from "@/components/ui/form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/constants";
import { processOutboxAction, updateEmailTemplateAction } from "../actions";

export const metadata = { title: "Email templates" };

export default async function EmailTemplatesPage() {
  await requireRole(ADMIN_ROLES, "/admin/email-templates");
  const supabase = await createClient();
  const [{ data: templates }, pending, failed, sent, skipped] = await Promise.all([
    supabase.from("email_templates").select("*").order("key"),
    supabase.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "failed"),
    supabase.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "sent"),
    supabase.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "skipped"),
  ]);
  const configured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Communication" title="Email templates & delivery" description="Templates use {{placeholders}} (e.g. {{name}}, {{team_name}}, {{team_code}}). Every email is wrapped in the branded competition layout." />
      {!configured ? <Alert tone="warning" title="Email provider not configured">Set RESEND_API_KEY and EMAIL_FROM to deliver emails. Until then, messages are recorded as “skipped”.</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Queued" value={pending.count ?? 0} tone="amber" />
        <StatCard label="Sent" value={sent.count ?? 0} tone="green" />
        <StatCard label="Failed (retrying)" value={failed.count ?? 0} tone="red" />
        <StatCard label="Skipped" value={skipped.count ?? 0} tone="violet" />
      </div>
      <ActionForm action={processOutboxAction} showInlineError={false}><SubmitButton variant="outline" size="sm">Process queue now</SubmitButton></ActionForm>
      {(templates ?? []).map((t) => (
        <Card key={t.key}>
          <CardHeader title={t.key.replace(/_/g, " ")} description={t.description} />
          <CardBody>
            <ActionForm action={updateEmailTemplateAction} className="space-y-3">
              <input type="hidden" name="key" value={t.key} />
              <Field label="Subject" htmlFor={`s-${t.key}`} required><Input id={`s-${t.key}`} name="subject" defaultValue={t.subject} required /></Field>
              <Field label="HTML body" htmlFor={`b-${t.key}`} required><Textarea id={`b-${t.key}`} name="body_html" defaultValue={t.body_html} rows={5} className="font-mono text-xs" required /></Field>
              <SubmitButton size="sm">Save template</SubmitButton>
            </ActionForm>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
