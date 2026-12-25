export type AppPortMode = "public" | "admin" | "all";

export function getAppMode(): AppPortMode {
  const raw = (process.env.NEXT_PUBLIC_APP_MODE || process.env.APP_MODE || "all").toLowerCase();
  if (raw === "public" || raw === "admin") return raw;
  return "all";
}

export function getPublicPort(): string {
  return process.env.NEXT_PUBLIC_PUBLIC_PORT || "3000";
}

export function getAdminPort(): string {
  return process.env.NEXT_PUBLIC_ADMIN_PORT || "3001";
}

function swapPort(origin: string, targetPort: string): string {
  try {
    const parsed = new URL(origin);
    parsed.port = targetPort;
    return parsed.origin;
  } catch {
    return `http://localhost:${targetPort}`;
  }
}

export function getPublicSiteOrigin(currentOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (currentOrigin) return swapPort(currentOrigin, getPublicPort());
  if (typeof window !== "undefined") {
    return swapPort(window.location.origin, getPublicPort());
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (appUrl && !appUrl.includes("admissionshub.in")) return appUrl;
  return `http://localhost:${getPublicPort()}`;
}

export function getAdminPortalOrigin(currentOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_ADMIN_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (currentOrigin) return swapPort(currentOrigin, getAdminPort());
  if (typeof window !== "undefined") {
    return swapPort(window.location.origin, getAdminPort());
  }

  return `http://localhost:${getAdminPort()}`;
}

export function getPublicInternalApiOrigin(): string {
  return (
    process.env.PUBLIC_INTERNAL_URL?.trim().replace(/\/+$/, "") ||
    `http://127.0.0.1:${getPublicPort()}`
  );
}

/** Formats a path targeting the public SEO portal (cross-port when running in admin mode). */
export function publicPortalUrl(path: string, currentOrigin?: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (getAppMode() === "admin") {
    return `${getPublicSiteOrigin(currentOrigin)}${cleanPath}`;
  }
  return cleanPath;
}

/** Formats a path targeting the admin portal (cross-port when running in public mode). */
export function adminPortalUrl(path: string, currentOrigin?: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (getAppMode() === "public") {
    return `${getAdminPortalOrigin(currentOrigin)}${cleanPath}`;
  }
  return cleanPath;
}
