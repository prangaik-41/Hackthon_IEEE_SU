import "server-only";
import { createAdminClient, createClient } from "./supabase/server";

/** Signed URLs for objects the current user is authorised to read (Storage RLS applies). */
export async function signedUrlsForUser(bucket: string, paths: string[], expiresIn = 600): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, expiresIn);
  const out: Record<string, string> = {};
  data?.forEach((d) => {
    if (d.signedUrl && d.path) out[d.path] = d.signedUrl;
  });
  return out;
}

/** Signed URLs for images of projects explicitly approved for public display (checked by the caller's RPC). */
export async function publicShowcaseUrls(paths: string[], expiresIn = 3600): Promise<Record<string, string>> {
  const admin = createAdminClient();
  if (!admin || !paths.length) return {};
  const { data } = await admin.storage.from("project-files").createSignedUrls(paths, expiresIn);
  const out: Record<string, string> = {};
  data?.forEach((d) => {
    if (d.signedUrl && d.path) out[d.path] = d.signedUrl;
  });
  return out;
}
