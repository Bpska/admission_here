import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getAppMode, getPublicInternalApiOrigin } from "./app-ports";

export interface RevalidateTarget {
  path: string;
  type?: "page" | "layout";
}

export function getRevalidationSecret(): string {
  if (process.env.REVALIDATION_SECRET?.trim()) {
    return process.env.REVALIDATION_SECRET.trim();
  }
  if (process.env.AUTH_SECRET?.trim()) {
    return createHash("sha256")
      .update(`${process.env.AUTH_SECRET}:internal-revalidate`)
      .digest("hex");
  }
  return "admission_secret_revalidate_2026";
}

/**
 * Revalidates paths locally and, when running on the separated Admin port,
 * notifies the Public SEO landing server through its `/api/v1/revalidate` API.
 */
export async function revalidatePublicPaths(
  items: Array<string | RevalidateTarget>,
): Promise<void> {
  const targets: RevalidateTarget[] = items.map((item) =>
    typeof item === "string" ? { path: item } : item,
  );

  for (const target of targets) {
    try {
      revalidatePath(target.path, target.type);
    } catch {
      /* ignore local revalidation failure outside request context */
    }
  }

  const mode = getAppMode();
  const shouldSyncRemote =
    mode === "admin" || Boolean(process.env.PUBLIC_INTERNAL_URL?.trim());
  if (!shouldSyncRemote || targets.length === 0) return;

  try {
    await fetch(`${getPublicInternalApiOrigin()}/api/v1/revalidate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paths: targets,
        secret: getRevalidationSecret(),
      }),
      signal: AbortSignal.timeout(2500),
    });
  } catch {
    /* Public server may not be running simultaneously in standalone admin mode */
  }
}
