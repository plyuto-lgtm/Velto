import { createHash, randomBytes } from "node:crypto";

/** URL-safe random secret (256 bits). */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only hashes of secrets are stored, so a leaked table does not leak working links. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
