const { spawn, spawnSync } = require("node:child_process");
const path = require("node:path");

const action = process.argv[2] || "dev";
const publicPort = process.env.PUBLIC_PORT || process.env.NEXT_PUBLIC_PUBLIC_PORT || "3000";
const adminPort = process.env.ADMIN_PORT || process.env.NEXT_PUBLIC_ADMIN_PORT || "3001";
const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

function baseEnv(mode) {
  return {
    ...process.env,
    APP_MODE: mode,
    NEXT_PUBLIC_APP_MODE: mode,
    NEXT_PUBLIC_PUBLIC_PORT: publicPort,
    NEXT_PUBLIC_ADMIN_PORT: adminPort,
    PUBLIC_INTERNAL_URL: process.env.PUBLIC_INTERNAL_URL || `http://127.0.0.1:${publicPort}`,
  };
}

function prepareUpfront() {
  try {
    const res = spawnSync(
      process.execPath,
      [path.join(process.cwd(), "node_modules", "prisma", "build", "index.js"), "generate"],
      { stdio: "inherit" },
    );
    if (res.status !== 0) {
      console.warn("[split] prisma generate exited non-zero; continuing with existing client.");
    }
  } catch (err) {
    console.warn("[split] prisma generate skipped:", err?.message || err);
  }
  try {
    spawnSync(process.execPath, [path.join(process.cwd(), "scripts", "prepare-blog-analytics.cjs")], {
      stdio: "inherit",
    });
  } catch {
    /* ignore */
  }
}

function prefixStream(stream, tag, out) {
  let buf = "";
  stream.on("data", (chunk) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? "";
    for (const line of lines) {
      out.write(`${tag} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buf) out.write(`${tag} ${buf}\n`);
  });
}

if (action === "build") {
  prepareUpfront();
  for (const mode of ["public", "admin"]) {
    console.log(`\n=== Building ${mode.toUpperCase()} bundle (.next-${mode}) ===`);
    const res = spawnSync(process.execPath, [nextBin, "build"], {
      stdio: "inherit",
      env: baseEnv(mode),
    });
    if (res.status !== 0) process.exit(res.status || 1);
  }
  console.log("\nSplit production builds complete (.next-public & .next-admin).");
  process.exit(0);
}

if (action === "dev") {
  prepareUpfront();
} else if (action === "start") {
  spawnSync(process.execPath, [path.join(process.cwd(), "scripts", "prepare-blog-analytics.cjs")], {
    stdio: "inherit",
  });
}

const subCmd = action === "start" ? "start" : "dev";

const publicProc = spawn(process.execPath, [nextBin, subCmd, "-p", publicPort], {
  env: { ...baseEnv("public"), PORT: publicPort },
  stdio: ["inherit", "pipe", "pipe"],
});

const adminProc = spawn(process.execPath, [nextBin, subCmd, "-p", adminPort], {
  env: { ...baseEnv("admin"), PORT: adminPort },
  stdio: ["inherit", "pipe", "pipe"],
});

prefixStream(publicProc.stdout, `[PUBLIC :${publicPort}]`, process.stdout);
prefixStream(publicProc.stderr, `[PUBLIC :${publicPort}]`, process.stderr);
prefixStream(adminProc.stdout, `[ADMIN  :${adminPort}]`, process.stdout);
prefixStream(adminProc.stderr, `[ADMIN  :${adminPort}]`, process.stderr);

console.log(`Starting Public SEO Landing App on http://localhost:${publicPort}`);
console.log(`Starting Admin Portal App       on http://localhost:${adminPort}`);

function shutdown(signal) {
  for (const child of [publicProc, adminProc]) {
    try {
      child.kill(signal);
    } catch {
      /* ignore */
    }
  }
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
  process.exit(0);
});
process.on("SIGTERM", () => {
  shutdown("SIGTERM");
  process.exit(0);
});

publicProc.on("exit", (code) => {
  if (code && code !== 0) {
    shutdown("SIGTERM");
    process.exit(code);
  }
});
adminProc.on("exit", (code) => {
  if (code && code !== 0) {
    shutdown("SIGTERM");
    process.exit(code);
  }
});
