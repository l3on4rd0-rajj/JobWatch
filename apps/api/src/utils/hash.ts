import { createHash } from "node:crypto";

export function createContentHash(parts: Array<string | null | undefined>) {
  const normalized = parts
    .filter(Boolean)
    .map((value) => value?.trim().toLowerCase())
    .join("|");

  return createHash("sha256").update(normalized).digest("hex");
}
