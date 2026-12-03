import type { EventSettings, PaymentCategory, PaymentStatus } from "./types";
import type { Tone } from "./constants";

export const PAYMENT_STATUS: Record<PaymentStatus | "not_paid", { label: string; tone: Tone; description: string }> = {
  not_paid: { label: "Not paid", tone: "neutral", description: "The registration fee has not been paid yet." },
  pending: { label: "Awaiting verification", tone: "amber", description: "Payment submitted. The organizers are verifying it." },
  verified: { label: "Verified", tone: "green", description: "The registration fee is verified." },
  rejected: { label: "Rejected", tone: "red", description: "The payment could not be verified. Submit a corrected payment." },
};

export const PAYMENT_CATEGORY_LABEL: Record<PaymentCategory, string> = {
  ieee_member: "IEEE student member",
  non_member: "Non-IEEE member",
};

/** Fee for one team; the category is decided by the Team Leader's IEEE membership. */
export function teamFee(settings: Pick<EventSettings, "fee_ieee_member" | "fee_non_member">, category: PaymentCategory): number {
  return category === "ieee_member" ? settings.fee_ieee_member : settings.fee_non_member;
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** Standard UPI deep link (opens GPay / PhonePe / Paytm / BHIM with the amount filled in). */
export function upiLink(settings: Pick<EventSettings, "upi_id" | "upi_payee_name">, amount: number, note: string): string | null {
  if (!settings.upi_id) return null;
  const params = new URLSearchParams({
    pa: settings.upi_id,
    pn: settings.upi_payee_name || "IEEE INNOVATE",
    am: amount.toFixed(2),
    cu: "INR",
    tn: note.slice(0, 50),
  });
  return `upi://pay?${params.toString().replace(/\+/g, "%20")}`;
}
