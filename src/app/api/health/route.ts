import { NextResponse } from "next/server";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Deployment self-check. Reports only whether each setting is present (never values)
 * and whether the database answers, so organizers can confirm a Vercel setup.
 */
export async function GET() {
  const checks = {
    supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseAnonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    serviceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
    siteUrl: siteUrl(),
    cronSecret: Boolean(process.env.CRON_SECRET),
    email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
  };
  let database: "not-configured" | "ok" | "error" = "not-configured";
  let databaseError: string | undefined;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.from("event_settings").select("id").limit(1);
      database = error ? "error" : "ok";
      databaseError = error?.message;
    } catch (e) {
      database = "error";
      databaseError = e instanceof Error ? e.message : "Unknown error";
    }
  }
  return NextResponse.json(
    { ok: database === "ok", database, databaseError, checks },
    { headers: { "Cache-Control": "no-store" } },
  );
}
