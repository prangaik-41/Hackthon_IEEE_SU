import "server-only";
import { headers } from "next/headers";
import { createClient } from "./supabase/server";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

/** Fixed-window rate limit backed by Postgres (works across serverless instances). */
export async function rateLimit(scope: string, max: number, windowSeconds: number, identity?: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    const key = `${scope}:${identity ?? (await clientIp())}`.slice(0, 200);
    const { data, error } = await supabase.rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
    if (error) return true; // fail open on infrastructure errors; Supabase Auth has its own limits
    return data === true;
  } catch {
    return true;
  }
}
