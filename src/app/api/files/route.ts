import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const BUCKETS = new Set(["verification-documents", "project-files", "payment-proofs"]);

/**
 * Redirects to a 5-minute signed URL. Storage RLS decides access, so a participant
 * can never obtain a link to someone else's verification document.
 */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Platform database not configured" }, { status: 503 });
  const bucket = request.nextUrl.searchParams.get("bucket") ?? "";
  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (!BUCKETS.has(bucket) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z]{2,5}$/.test(path)) {
    return NextResponse.json({ error: "Invalid file reference" }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data?.signedUrl) return NextResponse.json({ error: "Not found or access denied" }, { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}
