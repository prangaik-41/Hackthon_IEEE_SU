import Link from "next/link";
import { CheckCircle2, Clock, IndianRupee, XCircle } from "lucide-react";
import { EmptyState, PageHeader, StatCard, Table, Td, Th } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { STAFF_ROLES } from "@/lib/constants";
import { PAYMENT_CATEGORY_LABEL, PAYMENT_STATUS, formatRupees } from "@/lib/payment";
import { formatDateTime } from "@/lib/utils";
import type { PaymentStatus, TeamPayment } from "@/lib/types";
import { reviewPaymentAction } from "../actions";

export const metadata = { title: "Payments" };

type Row = TeamPayment & { team: { id: string; team_code: string; name: string; leader_id: string } | null };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireRole(STAFF_ROLES, "/admin/payments");
  const { status = "pending", q = "" } = await searchParams;
  const supabase = await createClient();

  let query = supabase.from("team_payments").select("*, team:teams(id, team_code, name, leader_id)").order("submitted_at", { ascending: status === "pending" }).limit(500);
  if (["pending", "verified", "rejected"].includes(status)) query = query.eq("status", status);
  const [{ data }, { data: all }] = await Promise.all([query, supabase.from("team_payments").select("status, amount")]);
  let rows = (data ?? []) as unknown as Row[];
  const term = q.trim().toLowerCase();
  if (term) rows = rows.filter((r) => [r.utr, r.payer_name, r.team?.name, r.team?.team_code, r.ieee_membership_no].some((v) => v?.toLowerCase().includes(term)));

  const leaderIds = [...new Set(rows.map((r) => r.team?.leader_id).filter(Boolean))] as string[];
  const { data: leaders } = leaderIds.length
    ? await supabase.from("participant_profiles").select("user_id, full_name, mobile").in("user_id", leaderIds)
    : { data: [] as { user_id: string; full_name: string | null; mobile: string | null }[] };

  const counts = { pending: 0, verified: 0, rejected: 0 };
  let collected = 0;
  for (const p of all ?? []) {
    counts[p.status as PaymentStatus]++;
    if (p.status === "verified") collected += p.amount;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Registration"
        title="Registration fee payments"
        description="Match each UTR and screenshot against the UPI account statement before verifying. Teams can submit their registration only after their payment is verified."
        actions={<a href="/api/admin/export/payments" className="text-sm font-semibold text-electric">Export CSV</a>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Awaiting verification" value={counts.pending} icon={Clock} tone="orange" />
        <StatCard label="Verified" value={counts.verified} icon={CheckCircle2} tone="green" />
        <StatCard label="Rejected" value={counts.rejected} icon={XCircle} />
        <StatCard label="Verified amount" value={formatRupees(collected)} icon={IndianRupee} tone="cyan" />
      </div>

      <form className="flex flex-wrap gap-2">
        <label htmlFor="status" className="sr-only">Payment status</label>
        <Select id="status" name="status" defaultValue={status} className="max-w-xs">
          <option value="">All payments</option>
          <option value="pending">Awaiting verification</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </Select>
        <label htmlFor="q" className="sr-only">Search</label>
        <Input id="q" name="q" defaultValue={q} placeholder="Search UTR, team, payer or IEEE no." className="max-w-xs" />
        <Button type="submit" variant="outline">Filter</Button>
      </form>

      {!rows.length ? (
        <EmptyState icon={IndianRupee} title="No payments here" description="No payments match this filter." />
      ) : (
        <Table>
          <thead>
            <tr><Th>Team</Th><Th>Category</Th><Th>Amount</Th><Th>UTR / payer</Th><Th>Submitted</Th><Th>Status</Th><Th className="text-right">Review</Th></tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const leader = leaders?.find((l) => l.user_id === p.team?.leader_id);
              const meta = PAYMENT_STATUS[p.status];
              return (
                <tr key={p.id} className="align-top">
                  <Td>
                    {p.team ? <Link href={`/admin/teams/${p.team.id}`} className="font-semibold text-ink hover:text-electric">{p.team.name}</Link> : "—"}
                    <p className="font-mono text-xs text-muted">{p.team?.team_code}</p>
                    {leader ? <p className="text-xs text-muted">Leader: {leader.full_name}{leader.mobile ? ` · ${leader.mobile}` : ""}</p> : null}
                  </Td>
                  <Td className="text-sm">
                    {PAYMENT_CATEGORY_LABEL[p.category]}
                    {p.ieee_membership_no ? <p className="font-mono text-xs text-muted">IEEE no. {p.ieee_membership_no}</p> : null}
                  </Td>
                  <Td className="font-semibold">{formatRupees(p.amount)}</Td>
                  <Td className="text-sm">
                    <p className="font-mono font-semibold">{p.utr}</p>
                    <p className="text-xs text-muted">{p.payer_name}</p>
                    <a className="text-xs font-semibold text-electric" href={`/api/files?bucket=payment-proofs&path=${encodeURIComponent(p.proof_path)}`} target="_blank" rel="noopener noreferrer">View screenshot</a>
                  </Td>
                  <Td className="text-sm whitespace-nowrap">{formatDateTime(p.submitted_at)}</Td>
                  <Td>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {p.review_note ? <p className="mt-1 max-w-48 text-xs text-muted">{p.review_note}</p> : null}
                  </Td>
                  <Td className="text-right">
                    {p.status === "verified" ? (
                      <span className="text-xs text-muted">Verified {p.reviewed_at ? formatDateTime(p.reviewed_at) : ""}</span>
                    ) : (
                      <div className="flex min-w-64 flex-col items-end gap-2">
                        <ActionForm action={reviewPaymentAction} confirm={`Verify ${formatRupees(p.amount)} from ${p.team?.name ?? "this team"} (UTR ${p.utr})?`} confirmLabel="Verify payment" showInlineError={false}>
                          <input type="hidden" name="payment_id" value={p.id} />
                          <input type="hidden" name="action" value="verify" />
                          <SubmitButton size="sm" pendingLabel="Verifying…"><CheckCircle2 className="size-4" /> Verify</SubmitButton>
                        </ActionForm>
                        {p.status === "pending" ? (
                          <ActionForm action={reviewPaymentAction} className="flex w-full gap-2">
                            <input type="hidden" name="payment_id" value={p.id} />
                            <input type="hidden" name="action" value="reject" />
                            <label htmlFor={`note-${p.id}`} className="sr-only">Reason for rejection</label>
                            <Input id={`note-${p.id}`} name="note" required placeholder="Reason (e.g. UTR not found)" className="h-9 text-sm" />
                            <SubmitButton size="sm" variant="outline" pendingLabel="…"><XCircle className="size-4" /> Reject</SubmitButton>
                          </ActionForm>
                        ) : null}
                      </div>
                    )}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
