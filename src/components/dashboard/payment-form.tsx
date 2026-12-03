"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Copy, IndianRupee, Smartphone, UserRound } from "lucide-react";
import { FileUploader } from "./file-uploader";
import { Field, Input } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { createPaymentUploadAction, finalizePaymentUploadAction } from "@/app/dashboard/actions";
import { cn } from "@/lib/utils";
import type { PaymentCategory } from "@/lib/types";

type Option = { category: PaymentCategory; amount: number; qr: string | null; link: string | null };

/**
 * Team Leader flow: choose the fee category → pay by UPI (QR / app link) → enter the UTR
 * and payer name → upload the screenshot. The upload submits the payment for verification.
 */
export function PaymentForm({
  teamId, upiId, payeeName, options, initial,
}: {
  teamId: string;
  upiId: string;
  payeeName: string | null;
  options: Record<PaymentCategory, Option>;
  initial?: { category?: PaymentCategory; membershipNo?: string | null; payerName?: string | null };
}) {
  const [category, setCategory] = useState<PaymentCategory>(initial?.category ?? "ieee_member");
  const [membershipNo, setMembershipNo] = useState(initial?.membershipNo ?? "");
  const [utr, setUtr] = useState("");
  const [payerName, setPayerName] = useState(initial?.payerName ?? "");
  const option = options[category];

  const cleanNo = membershipNo.replace(/\s/g, "");
  const cleanUtr = utr.replace(/\s/g, "").toUpperCase();
  const membershipOk = category === "non_member" || /^[0-9]{6,12}$/.test(cleanNo);
  const utrOk = /^[A-Z0-9]{8,35}$/.test(cleanUtr);
  const payerOk = payerName.trim().length >= 2;
  const ready = membershipOk && utrOk && payerOk;

  return (
    <div className="space-y-8">
      {/* Step 1 — category */}
      <section aria-labelledby="pay-step-1">
        <h3 id="pay-step-1" className="mb-3 text-sm font-semibold text-ink">1 · Choose the fee category (based on the Team Leader)</h3>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Fee category">
          {(["ieee_member", "non_member"] as const).map((c) => {
            const selected = category === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setCategory(c)}
                className={cn(
                  "flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition",
                  selected ? "border-electric bg-electric/5 shadow-sm" : "border-line bg-white hover:border-electric/40",
                )}
              >
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", selected ? "bg-electric text-white" : "bg-light text-muted")}>
                  {c === "ieee_member" ? <BadgeCheck className="size-5" /> : <UserRound className="size-5" />}
                </span>
                <span className="flex-1">
                  <span className="block font-semibold text-ink">{c === "ieee_member" ? "IEEE student member" : "Non-IEEE member"}</span>
                  <span className="block text-xs text-muted">{c === "ieee_member" ? "IEEE membership number required" : "Standard registration fee"}</span>
                </span>
                <span className="font-display text-2xl font-extrabold text-ink">₹{options[c].amount}</span>
              </button>
            );
          })}
        </div>
        {category === "ieee_member" ? (
          <Field label="Team Leader's IEEE membership number" htmlFor="ieee-no" required className="mt-4 max-w-sm" hint="Digits only, as shown on your IEEE membership card. The organizers check it during verification." error={membershipNo && !membershipOk ? "Enter 6–12 digits." : undefined}>
            <Input id="ieee-no" inputMode="numeric" value={membershipNo} onChange={(e) => setMembershipNo(e.target.value)} aria-invalid={membershipNo && !membershipOk ? true : undefined} placeholder="e.g. 98765432" />
          </Field>
        ) : null}
      </section>

      {/* Step 2 — pay */}
      <section aria-labelledby="pay-step-2">
        <h3 id="pay-step-2" className="mb-3 text-sm font-semibold text-ink">2 · Pay ₹{option.amount} by UPI</h3>
        <div className="grid items-center gap-6 rounded-2xl border border-line bg-light/60 p-5 sm:grid-cols-[auto_1fr]">
          {option.qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={option.qr} alt={`UPI QR code to pay ₹${option.amount} to ${upiId}`} className="mx-auto size-52 rounded-xl border border-line bg-white p-2" />
          ) : null}
          <div className="space-y-3 text-sm">
            <p className="text-muted">Scan with Google Pay, PhonePe, Paytm, BHIM or any UPI app. The amount is filled in automatically.</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-line bg-white px-3 py-2 font-mono text-sm font-semibold text-ink">{upiId}</span>
              <button type="button" className={buttonClass("outline", "sm")} onClick={() => navigator.clipboard.writeText(upiId).then(() => toast.success("UPI ID copied"))}>
                <Copy className="size-3.5" /> Copy UPI ID
              </button>
            </div>
            {payeeName ? <p className="text-xs text-muted">Payee: {payeeName}</p> : null}
            <p className="flex items-center gap-1.5 font-semibold text-ink"><IndianRupee className="size-4 text-electric" /> Amount: ₹{option.amount}</p>
            {option.link ? (
              <a href={option.link} className={cn(buttonClass("primary", "md"), "sm:hidden")}><Smartphone className="size-4" /> Pay with a UPI app</a>
            ) : null}
          </div>
        </div>
      </section>

      {/* Step 3 — proof */}
      <section aria-labelledby="pay-step-3" className="space-y-4">
        <h3 id="pay-step-3" className="text-sm font-semibold text-ink">3 · Enter the payment details and upload the screenshot</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="UPI transaction ID / UTR" htmlFor="utr" required hint="The 12-digit UPI reference number from your payment app." error={utr && !utrOk ? "Use 8–35 letters or digits, without spaces." : undefined}>
            <Input id="utr" value={utr} onChange={(e) => setUtr(e.target.value)} className="font-mono uppercase" aria-invalid={utr && !utrOk ? true : undefined} placeholder="434512345678" />
          </Field>
          <Field label="Name of the person who paid" htmlFor="payer" required>
            <Input id="payer" value={payerName} onChange={(e) => setPayerName(e.target.value)} maxLength={80} autoComplete="name" />
          </Field>
        </div>
        <FileUploader
          label="Upload payment screenshot"
          help={ready ? "JPG, PNG, WebP or PDF · max 5 MB · must show the amount, UTR and date" : "Fill in the fields above first."}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          maxMb={5}
          disabled={!ready}
          prepare={(meta) => createPaymentUploadAction({ ...meta, teamId })}
          finalize={(meta) => finalizePaymentUploadAction({ ...meta, teamId, category, membershipNo: cleanNo, utr: cleanUtr, payerName: payerName.trim() })}
        />
        <p className="text-xs text-muted">Uploading the screenshot submits your payment for verification. Payment details are visible only to your team and the organizers.</p>
      </section>
    </div>
  );
}
