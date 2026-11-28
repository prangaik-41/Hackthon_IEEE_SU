"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { NOT_CONFIGURED_MESSAGE, isSupabaseConfigured, siteUrl } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, firstIssue, passwordSchema } from "@/lib/validation";
import { safeNext, str } from "@/lib/utils";
import { homeForRole } from "@/lib/auth";
import type { ActionResult, AppRole } from "@/lib/types";

export async function signInAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const parsed = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") }).safeParse({
    email: str(form, "email"), password: String(form.get("password") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (!(await rateLimit("login", 10, 600)) || !(await rateLimit("login-email", 8, 600, parsed.data.email))) {
    return { ok: false, error: "Too many sign-in attempts. Please wait a few minutes and try again." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (/not confirmed/i.test(error.message)) {
      redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}&next=${encodeURIComponent(safeNext(str(form, "next")))}`);
    }
    return { ok: false, error: "Incorrect email or password." };
  }
  const { data: account } = await supabase.from("users").select("role, is_active").eq("id", data.user.id).single();
  if (account && !account.is_active) {
    await supabase.auth.signOut();
    return { ok: false, error: "This account has been deactivated. Contact the organizers." };
  }
  const next = str(form, "next");
  redirect(next ? safeNext(next) : homeForRole((account?.role ?? "participant") as AppRole));
}

export async function signUpAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const schema = z
    .object({
      full_name: z.string().trim().min(3, "Enter your full name.").max(100),
      email: emailSchema,
      password: passwordSchema,
      confirm: z.string(),
      terms: z.literal("on", { message: "Accept the terms and privacy policy to continue." }),
    })
    .refine((d) => d.password === d.confirm, { message: "Passwords do not match.", path: ["confirm"] });
  const parsed = schema.safeParse({
    full_name: str(form, "full_name"), email: str(form, "email"), password: String(form.get("password") ?? ""),
    confirm: String(form.get("confirm") ?? ""), terms: form.get("terms") ?? undefined,
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (!(await rateLimit("signup", 5, 3600))) return { ok: false, error: "Too many sign-up attempts from this network. Please try again later." };

  const next = safeNext(str(form, "next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
      data: { full_name: parsed.data.full_name },
    },
  });
  if (error) {
    if (/password/i.test(error.message)) return { ok: false, error: error.message };
    if (/rate limit/i.test(error.message)) return { ok: false, error: "Too many emails sent. Please wait a few minutes." };
    return { ok: false, error: "We could not create the account. Please check your details and try again." };
  }
  // The same response is shown whether or not the email already exists (prevents account enumeration).
  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}&next=${encodeURIComponent(next)}&sent=1`);
}

export async function verifyOtpAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const parsed = z.object({ email: emailSchema, token: z.string().trim().regex(/^\d{6,8}$/, "Enter the code from the email.") }).safeParse({
    email: str(form, "email"), token: str(form, "token"),
  });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (!(await rateLimit("otp", 10, 600, parsed.data.email))) return { ok: false, error: "Too many attempts. Please wait and try again." };
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.token, type: "email" });
  if (error) return { ok: false, error: "The code is invalid or has expired. Request a new one." };
  redirect(safeNext(str(form, "next")));
}

export async function resendVerificationAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const parsed = emailSchema.safeParse(str(form, "email"));
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  if (!(await rateLimit("resend-verify", 3, 900, parsed.data))) return { ok: false, error: "Please wait a few minutes before requesting another email." };
  const supabase = await createClient();
  const next = safeNext(str(form, "next"));
  await supabase.auth.resend({ type: "signup", email: parsed.data, options: { emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}` } });
  return { ok: true, message: "If an unverified account exists for this email, a new verification email has been sent." };
}

export async function forgotPasswordAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const parsed = emailSchema.safeParse(str(form, "email"));
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  if (!(await rateLimit("forgot", 5, 3600)) || !(await rateLimit("forgot-email", 3, 3600, parsed.data))) {
    return { ok: false, error: "Too many reset requests. Please try again later." };
  }
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password` });
  return { ok: true, message: "If an account exists for this email, a password reset link has been sent." };
}

export async function resetPasswordAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const parsed = z
    .object({ password: passwordSchema, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "Passwords do not match." })
    .safeParse({ password: String(form.get("password") ?? ""), confirm: String(form.get("confirm") ?? "") });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: /different/i.test(error.message) ? "Choose a password different from your current one." : "Could not update the password." };
  redirect("/dashboard?password=updated");
}

export async function signOutAction() {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
