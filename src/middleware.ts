import { NextResponse, type NextRequest } from "next/server";
import { getAdminPortalOrigin, getAppMode, getPublicSiteOrigin } from "@/lib/app-ports";

const PUBLIC_SEO_PREFIXES = [
  "/colleges",
  "/college",
  "/blog",
  "/author",
  "/college-predictor",
  "/student",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
];

const LEGACY_301_REDIRECTS: Record<string, string> = {
  "/courses/btech-colleges-in-odisha": "/btech-colleges-in-odisha",
  "/courses/mba-colleges-in-odisha": "/colleges?stream=Management&state=Odisha",
  "/top-engineering-colleges-odisha": "/btech-colleges-in-odisha",
  "/state/odisha": "/colleges-in-odisha",
  "/state/bihar": "/colleges-in-bihar",
  "/state/jharkhand": "/colleges-in-jharkhand",
  "/admission": "/colleges-in-odisha",
};

const PLACE_ALIAS_MAP: Record<string, string> = {
  khurda: "khordha",
  baleswar: "balasore",
  katak: "cuttack",
  bbsr: "bhubaneswar",
};

function resolveLegacyOrAliasRedirect(pathname: string): string | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "").toLowerCase() : pathname;
  if (Object.hasOwn(LEGACY_301_REDIRECTS, normalized)) {
    return LEGACY_301_REDIRECTS[normalized];
  }

  // Canonicalize place aliases (e.g., /colleges-in-khurda -> /colleges-in-khordha, /btech-colleges-in-katak -> /btech-colleges-in-cuttack)
  const aliasMatch = normalized.match(/^\/((?:[a-z0-9-]+-)?colleges-in-)([a-z0-9-]+)$/);
  if (aliasMatch) {
    const [, prefix, place] = aliasMatch;
    if (Object.hasOwn(PLACE_ALIAS_MAP, place)) {
      return `/${prefix}${PLACE_ALIAS_MAP[place]}`;
    }
  }
  return null;
}

function isSeoDirectoryPath(pathname: string): boolean {
  return /^\/(?:[a-z0-9-]+-)?colleges-in-[a-z0-9-]+\/?$/i.test(pathname);
}

function buildRequestOrigin(req: NextRequest): string {
  const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const protoHeader = req.headers.get("x-forwarded-proto");
  const proto = protoHeader || req.nextUrl.protocol.replace(":", "") || "http";
  if (hostHeader) return `${proto}://${hostHeader}`;
  return req.nextUrl.origin;
}

export function middleware(req: NextRequest) {
  const { nextUrl, cookies } = req;
  const pathname = nextUrl.pathname;
  const mode = getAppMode();
  const currentOrigin = buildRequestOrigin(req);

  const sessionToken =
    cookies.get("authjs.session-token")?.value ||
    cookies.get("__Secure-authjs.session-token")?.value ||
    cookies.get("next-auth.session-token")?.value;

  // Permanent 301 redirects for legacy URLs and place aliases (only on public or combined mode)
  if (mode !== "admin") {
    const redirectDest = resolveLegacyOrAliasRedirect(pathname);
    if (redirectDest) {
      return NextResponse.redirect(new URL(redirectDest, currentOrigin), 301);
    }
  }

  // Mode 1: Public SEO Landing Port (default 3000)
  if (mode === "public") {
    if (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/partner") ||
      pathname.startsWith("/approval-preview")
    ) {
      const target = new URL(`${pathname}${nextUrl.search}`, getAdminPortalOrigin(currentOrigin));
      return NextResponse.redirect(target);
    }
    if (pathname.startsWith("/api/v1/cms") || pathname.startsWith("/api/v1/admin")) {
      return NextResponse.json(
        { error: "Admin CMS API runs on the separate Admin portal port." },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  // Mode 2: Admin Portal Port (default 3001)
  if (mode === "admin") {
    const isAdminOrPartner =
      pathname.startsWith("/admin") || pathname.startsWith("/partner");

    // Root on Admin port redirects straight to Admin workspace (or Login in production)
    if (pathname === "/") {
      const targetPath = !sessionToken && process.env.NODE_ENV === "production"
        ? "/login?callbackUrl=%2Fadmin"
        : "/admin";
      const res = NextResponse.redirect(new URL(targetPath, currentOrigin));
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return res;
    }

    // Redirect public SEO routes to the Landing Page port so there is zero duplicate content
    if (
      isSeoDirectoryPath(pathname) ||
      PUBLIC_SEO_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      )
    ) {
      const target = new URL(`${pathname}${nextUrl.search}`, getPublicSiteOrigin(currentOrigin));
      const res = NextResponse.redirect(target);
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return res;
    }

    if (isAdminOrPartner && !sessionToken && process.env.NODE_ENV === "production") {
      const loginUrl = new URL("/login", currentOrigin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      const res = NextResponse.redirect(loginUrl);
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return res;
    }

    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // Default single-port mode ("all")
  const isAdminRoute = pathname.startsWith("/admin");
  const isPartnerRoute = pathname.startsWith("/partner");
  if ((isAdminRoute || isPartnerRoute) && !sessionToken && process.env.NODE_ENV === "production") {
    const loginUrl = new URL("/login", currentOrigin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|gif|svg|ico|css|js|woff2?)$).*)",
  ],
};
