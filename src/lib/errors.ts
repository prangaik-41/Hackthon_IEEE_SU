import type { PostgrestError } from "@supabase/supabase-js";

/** Converts a database / API error into a message that is safe to show users. */
export function friendlyError(error: unknown): string {
  const e = error as Partial<PostgrestError> & { message?: string };
  if (!e) return "Something went wrong. Please try again.";
  // Messages raised by our own SQL functions (errcode P0001) are written for end users.
  if (e.code === "P0001" && e.message) return e.message;
  if (e.code === "42501") return "You do not have permission to perform this action.";
  if (e.code === "23505") return "This record already exists.";
  if (e.code === "PGRST116") return "Record not found.";
  if (e.message && /JWT|session/i.test(e.message)) return "Your session has expired. Please sign in again.";
  console.error("[unexpected error]", e);
  return "Something went wrong. Please try again.";
}
