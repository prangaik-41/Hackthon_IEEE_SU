export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export const NOT_CONFIGURED_MESSAGE =
  "Accounts are temporarily unavailable: the platform database is not connected. Organizers: add the Supabase environment variables in Vercel and redeploy.";

export function siteUrl(): string {
  // Trim stray whitespace (e.g. a tab pasted into the Vercel dashboard) before using the value.
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  const url = configured || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}
