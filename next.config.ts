import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const appMode = process.env.APP_MODE;
const modeSuffix = appMode === "public" || appMode === "admin" ? `-${appMode}` : "";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_APP_MODE: appMode || "all",
    NEXT_PUBLIC_PUBLIC_PORT: process.env.NEXT_PUBLIC_PUBLIC_PORT || "3000",
    NEXT_PUBLIC_ADMIN_PORT: process.env.NEXT_PUBLIC_ADMIN_PORT || "3001",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
};

// Keep development and mode-specific builds separated so public (3000) and admin (3001) never collide.
export default (phase: string): NextConfig => ({
  ...nextConfig,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? `.next-dev${modeSuffix}` : `.next${modeSuffix}`,
});
