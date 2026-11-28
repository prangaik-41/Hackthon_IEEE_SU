import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Invitation tokens: the raw token travels only in the email link; the DB stores its SHA-256 hash. */
export function createInviteToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}
