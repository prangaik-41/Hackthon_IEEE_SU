import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNext } from "@/lib/utils";

/**
 * The custom email templates pass {{ .RedirectTo }} (an absolute URL such as
 * https://site/auth/confirm?next=/invite/abc). Reduce it to a same-origin path.
 */
function unwrapNext(raw: string | null, origin: string): string | null {
  if (!raw) return null;
  if (raw.startsWith("/")) return raw;
  try {
    const url = new URL(raw);
    const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const site = configuredSite ? new URL(configuredSite).origin : origin;
    if (url.origin !== origin && url.origin !== site) return null;
    if (url.pathname === "/auth/confirm") return url.searchParams.get("next");
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

/** Handles email confirmation, magic and recovery links (token_hash or PKCE code). */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Platform database not configured" }, { status: 503 });
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNext(unwrapNext(searchParams.get("next"), origin), type === "recovery" ? "/reset-password" : "/dashboard");
  const supabase = await createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${type === "recovery" ? "/reset-password" : next}`);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
