import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./env";
import type { AppRole, AppUser } from "./types";

export const getCurrentUser = cache(async (): Promise<{ id: string; email: string; account: AppUser } | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: account } = await supabase.from("users").select("*").eq("id", user.id).maybeSingle();
  if (!account) return null;
  return { id: user.id, email: user.email ?? (account as AppUser).email, account: account as AppUser };
});

export async function requireUser(next = "/dashboard") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!user.account.is_active) redirect("/forbidden?reason=inactive");
  return user;
}

export async function requireRole(roles: AppRole[], next = "/dashboard") {
  const user = await requireUser(next);
  if (!roles.includes(user.account.role)) redirect("/forbidden");
  return user;
}

export function homeForRole(role: AppRole): string {
  if (role === "jury") return "/jury";
  if (role === "participant") return "/dashboard";
  if (role === "verification_officer") return "/admin/verification";
  return "/admin";
}
