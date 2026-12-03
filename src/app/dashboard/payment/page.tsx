import Link from "next/link";
import QRCode from "qrcode";
import { CheckCircle2, IndianRupee, Users } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { PaymentForm } from "@/components/dashboard/payment-form";
import { requireUser } from "@/lib/auth";
import { getMyTeamContext, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { PAYMENT_CATEGORY_LABEL, PAYMENT_STATUS, formatRupees, upiLink } from "@/lib/payment";
import { formatDateTime } from "@/lib/utils";
import type { PaymentCategory, TeamPayment } from "@/lib/types";

export const metadata = { title: "Registration Fee" };

export default async function PaymentPage() {
  const user = await requireUser("/dashboard/payment");
  const [ctx, settings] = await Promise.all([getMyTeamContext(user.id), getSettings()]);

  const feeTable = (
    <Card>
      <CardHeader title="Registration fee — one payment per team" description="The fee depends on the Team Leader's IEEE membership." />
      <CardBody className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-light/60 p-4">
          <p className="text-sm text-muted">Team Leader is an IEEE student member</p>
          <p className="font-display text-3xl font-extrabold text-ink">{formatRupees(settings.fee_ieee_member)}</p>
        </div>
        <div className="rounded-2xl border border-line bg-light/60 p-4">
          <p className="text-sm text-muted">Team Leader is not an IEEE member</p>
          <p className="font-display text-3xl font-extrabold text-ink">{formatRupees(settings.fee_non_member)}</p>
        </div>
      </CardBody>
    </Card>
  );

  if (!ctx) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Team" title="Registration fee" />
        {feeTable}
        <EmptyState icon={Users} title="Create or join a team first" description="The Team Leader pays the registration fee once the team is created." action={<Link href="/dashboard/team/create" className={buttonClass("accent")}>Create a team</Link>} />
      </div>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.from("team_payments").select("*").eq("team_id", ctx.team.id).maybeSingle();
  const payment = (data as TeamPayment | null) ?? null;
  const status = payment?.status ?? "not_paid";
  const meta = PAYMENT_STATUS[status];
  const isLeader = ctx.role === "leader";
  const canPay = isLeader && settings.payment_required && settings.upi_id && status !== "verified" && ctx.team.status !== "rejected";

  const note = `IEEE INNOVATE ${ctx.team.team_code}`;
  const buildOption = async (category: PaymentCategory) => {
    const amount = category === "ieee_member" ? settings.fee_ieee_member : settings.fee_non_member;
    const link = upiLink(settings, amount, note);
    const qr = link ? await QRCode.toDataURL(link, { margin: 1, width: 320, color: { dark: "#071426", light: "#ffffff" } }) : null;
    return { category, amount, link, qr };
  };
  const options = canPay ? { ieee_member: await buildOption("ieee_member"), non_member: await buildOption("non_member") } : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Team ID · ${ctx.team.team_code}`}
        title="Registration fee"
        description="One payment per team by UPI. The team registration can be submitted only after the organizers verify the payment."
        actions={<Badge tone={meta.tone}>{meta.label}</Badge>}
      />

      {!settings.payment_required ? <Alert tone="info" title="No payment needed right now">The organizers have not enabled the registration fee.</Alert> : null}
      {status === "verified" ? (
        <Alert tone="success" title="Payment verified"><CheckCircle2 className="mr-1 inline size-4" />Your registration fee is verified. Next: make sure every member is verified, then the Team Leader submits the team registration.</Alert>
      ) : null}
      {status === "pending" ? <Alert tone="info" title="Awaiting verification">The organizers are checking your payment. You will be notified as soon as it is verified.{isLeader ? " If you made a mistake, you can submit corrected details below." : ""}</Alert> : null}
      {status === "rejected" ? <Alert tone="error" title="Payment could not be verified">{payment?.review_note}{isLeader ? " Submit corrected payment details below." : " Your Team Leader has been notified."}</Alert> : null}

      {payment ? (
        <Card>
          <CardHeader title="Submitted payment" />
          <CardBody>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div><dt className="text-muted">Category</dt><dd className="font-semibold">{PAYMENT_CATEGORY_LABEL[payment.category]}</dd></div>
              {payment.ieee_membership_no ? <div><dt className="text-muted">IEEE membership no.</dt><dd className="font-mono font-semibold">{payment.ieee_membership_no}</dd></div> : null}
              <div><dt className="text-muted">Amount</dt><dd className="font-semibold">{formatRupees(payment.amount)}</dd></div>
              <div><dt className="text-muted">UTR / transaction ID</dt><dd className="font-mono font-semibold">{payment.utr}</dd></div>
              <div><dt className="text-muted">Paid by</dt><dd className="font-semibold">{payment.payer_name}</dd></div>
              <div><dt className="text-muted">Submitted</dt><dd className="font-semibold">{formatDateTime(payment.submitted_at)}</dd></div>
              <div><dt className="text-muted">Screenshot</dt><dd><a className="font-semibold text-electric" href={`/api/files?bucket=payment-proofs&path=${encodeURIComponent(payment.proof_path)}`} target="_blank" rel="noopener noreferrer">View</a></dd></div>
              {payment.reviewed_at ? <div><dt className="text-muted">Reviewed</dt><dd className="font-semibold">{formatDateTime(payment.reviewed_at)}</dd></div> : null}
            </dl>
          </CardBody>
        </Card>
      ) : null}

      {canPay && options ? (
        <Card>
          <CardHeader title={payment ? "Submit corrected payment details" : "Pay the registration fee"} description={settings.payment_instructions ?? undefined} />
          <CardBody>
            <PaymentForm
              teamId={ctx.team.id}
              upiId={settings.upi_id!}
              payeeName={settings.upi_payee_name}
              options={options}
              initial={{ category: payment?.category, membershipNo: payment?.ieee_membership_no, payerName: payment?.payer_name }}
            />
          </CardBody>
        </Card>
      ) : null}

      {!isLeader && status !== "verified" ? (
        <Alert tone="info" title="Only the Team Leader pays">The Team Leader pays the registration fee for the whole team from their dashboard.</Alert>
      ) : null}

      {feeTable}
      <p className="flex items-center gap-1.5 text-xs text-muted"><IndianRupee className="size-3.5" /> Keep your UPI receipt until the competition ends. Payments are made to {settings.upi_id ?? "the organizers' UPI ID"}.</p>
    </div>
  );
}
