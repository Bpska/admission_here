const { spawn } = require("node:child_process");
const path = require("node:path");

const mode = process.argv[2] === "admin" ? "admin" : "public";
const action = process.argv[3] === "start" ? "start" : "dev";
const publicPort = process.env.PUBLIC_PORT || process.env.NEXT_PUBLIC_PUBLIC_PORT || "3000";
const adminPort = process.env.ADMIN_PORT || process.env.NEXT_PUBLIC_ADMIN_PORT || "3001";
const targetPort = mode === "admin" ? adminPort : publicPort;
const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

const child = spawn(process.execPath, [nextBin, action, "-p", targetPort], {
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: targetPort,
    APP_MODE: mode,
    NEXT_PUBLIC_APP_MODE: mode,
    NEXT_PUBLIC_PUBLIC_PORT: publicPort,
    NEXT_PUBLIC_ADMIN_PORT: adminPort,
    PUBLIC_INTERNAL_URL: process.env.PUBLIC_INTERNAL_URL || `http://127.0.0.1:${publicPort}`,
  },
});

child.on("exit", (code) => process.exit(code ?? 0));
