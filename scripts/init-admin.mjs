#!/usr/bin/env node
// Creates (or promotes) the first Super Administrator.
//   npm run admin:init -- admin@example.org "StrongPassw0rd" "Full Name"
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (read from .env.local).
import { createClient } from "@supabase/supabase-js";

const [email, password, fullName = "Super Administrator"] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email) {
  console.error('Usage: npm run admin:init -- <email> [password] ["Full Name"]');
  process.exit(1);
}
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (e.g. in .env.local).");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: existing } = await admin.from("users").select("id, role").ilike("email", email).maybeSingle();
let userId = existing?.id;
if (!userId) {
  if (!password || password.length < 8) {
    console.error("No account exists for this email; provide a password (min 8 characters) to create it.");
    process.exit(1);
  }
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
  if (error) {
    console.error("Could not create the auth user:", error.message);
    process.exit(1);
  }
  userId = data.user.id;
  console.log(`Created and email-confirmed account ${email}.`);
}
const { data: member } = await admin.from("team_members").select("team_id").eq("user_id", userId).maybeSingle();
if (member) {
  console.error("This account belongs to a participant team and cannot be made an administrator.");
  process.exit(1);
}
const { error } = await admin.from("users").update({ role: "super_admin", is_active: true }).eq("id", userId);
if (error) {
  console.error("Could not assign the role:", error.message);
  process.exit(1);
}
await admin.from("audit_logs").insert({ action: "user.super_admin_initialized", entity_type: "user", entity_id: userId, details: { email, via: "scripts/init-admin.mjs" } });
console.log(`${email} is now a Super Administrator. Sign in at /login — you will land on /admin.`);
