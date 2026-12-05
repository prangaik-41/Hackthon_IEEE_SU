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
    if (!error && (type === "signup" || type === "email")) {
      // Email verified by link: send the participant to the sign-in page (link-only flow, no codes).
      const { data } = await supabase.auth.getUser();
      await supabase.auth.signOut();
      const query = new URLSearchParams({ verified: "1" });
      if (data.user?.email) query.set("email", data.user.email);
      if (next !== "/dashboard") query.set("next", next);
      return NextResponse.redirect(`${origin}/login?${query.toString()}`);
    }
    if (!error) return NextResponse.redirect(`${origin}${type === "recovery" ? "/reset-password" : next}`);
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (next === "/reset-password") {
      if (!error) return NextResponse.redirect(`${origin}/reset-password`);
    } else {
      // Sign-up link: Supabase has already verified the address before redirecting here, even when the
      // code cannot be exchanged on this device. Always continue to sign-in.
      if (!error) await supabase.auth.signOut();
      const query = new URLSearchParams({ verified: "1" });
      if (data?.user?.email) query.set("email", data.user.email);
      if (next !== "/dashboard") query.set("next", next);
      return NextResponse.redirect(`${origin}/login?${query.toString()}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
