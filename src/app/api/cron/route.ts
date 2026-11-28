import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { processOutbox } from "@/lib/email";

/**
 * Scheduled maintenance (Vercel Cron or any scheduler):
 *   - deadline reminders 48h before registration / verification / submission deadlines
 *   - emails for scheduled announcements once their publish time is reached
 *   - delivery of the transactional email outbox
 * Protected by CRON_SECRET (sent as "Authorization: Bearer <secret>").
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY not configured" }, { status: 500 });
  const [{ data: reminders }, { data: announcements }] = await Promise.all([
    admin.rpc("enqueue_deadline_reminders"),
    admin.rpc("dispatch_announcement_emails"),
  ]);
  const outbox = { sent: 0, failed: 0, skipped: 0 };
  for (let i = 0; i < 8; i++) {
    const r = await processOutbox(50);
    outbox.sent += r.sent;
    outbox.failed += r.failed;
    outbox.skipped += r.skipped;
    if (r.sent + r.failed + r.skipped < 50) break;
  }
  return NextResponse.json({ reminders, announcements, outbox });
}
