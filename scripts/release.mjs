#!/usr/bin/env node
/**
 * One-command release to highfis.com:   npm run release
 *
 * Steps (stops at the first failure, so a broken build never goes live):
 *   1. Pre-flight: Node version, Wrangler login, local dev server not running
 *   2. Typecheck, lint, tests
 *   3. Apply new database migrations to the LIVE database
 *   4. Build + deploy to Cloudflare (automatically, once everything above passed)
 *   5. Smoke test the live site
 *
 * Options:
 *   --ask          ask before applying migrations and before deploying
 *   --skip-tests   skip typecheck, lint and tests (not recommended)
 */
import { execSync, spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import net from "node:net";

const args = new Set(process.argv.slice(2));
// Fully automatic by default: deploys once every check passes. Pass --ask to confirm steps.
const YES = !args.has("--ask");
const SITE = "https://highfis.com";
const isWin = process.platform === "win32";

const c = {
  ok: (s) => `\x1b[32m✔ ${s}\x1b[0m`,
  bad: (s) => `\x1b[31m✖ ${s}\x1b[0m`,
  warn: (s) => `\x1b[33m! ${s}\x1b[0m`,
  step: (s) => `\n\x1b[1m\x1b[36m▶ ${s}\x1b[0m`,
};

function fail(msg) {
  console.error(c.bad(msg));
  console.error("\nRelease stopped. Nothing after this step was changed.");
  process.exit(1);
}

/** Run a command with live output; fail the release if it exits non-zero. */
function run(label, cmd) {
  console.log(c.step(label));
  const r = spawnSync(cmd, { stdio: "inherit", shell: true });
  if (r.status !== 0) fail(`${label} failed`);
  console.log(c.ok(label));
}

function capture(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    return `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
}

async function ask(q) {
  if (YES) return true;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question(`${q} [y/N] `)).trim().toLowerCase();
  rl.close();
  return a === "y" || a === "yes";
}

function portInUse(port) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host: "127.0.0.1" });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
  });
}

// ---------------------------------------------------------------------------
console.log("\x1b[1mHIGHFIS release\x1b[0m → " + SITE);

// 1. Pre-flight
console.log(c.step("Pre-flight checks"));
const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 22 || (maj === 22 && min < 12)) fail(`Node ${process.versions.node} is too old: need 22.12+ (run: nvm use 22.12.0)`);
console.log(c.ok(`Node ${process.versions.node}`));

if (await portInUse(3000)) {
  fail("A local dev server is running on port 3000. Stop it (Ctrl + C) first: it locks the build folder.");
}
console.log(c.ok("No local dev server running"));

const who = capture("npx wrangler whoami");
if (!/associated with the email|You are logged in/i.test(who)) fail("Not logged in to Cloudflare. Run: npx wrangler login");
console.log(c.ok("Logged in to Cloudflare"));

const dirty = capture("git status --porcelain").trim();
if (dirty) {
  console.log(c.warn("Uncommitted changes will be deployed too:"));
  console.log(dirty.split("\n").slice(0, 15).map((l) => "    " + l).join("\n"));
  if (!(await ask("Continue anyway?"))) fail("Cancelled. Commit your changes first.");
}

// 2. Quality gates
if (args.has("--skip-tests")) {
  console.log(c.warn("Skipping typecheck, lint and tests (--skip-tests)"));
} else {
  run("Typecheck", "npm run typecheck");
  run("Lint", "npm run lint");
  run("Tests", "npx vitest run");
}

// 3. Database migrations (live)
console.log(c.step("Database migrations"));
const pending = capture("npx wrangler d1 migrations list highbreed --remote");
const names = [...pending.matchAll(/(\d{4}_[\w-]+\.sql)/g)].map((m) => m[1]);
if (/No migrations to apply/i.test(pending) || names.length === 0) {
  console.log(c.ok("Live database is up to date"));
} else {
  console.log(c.warn(`New migrations for the LIVE database:\n    ${[...new Set(names)].join("\n    ")}`));
  if (!(await ask("Apply them to the live database now?"))) fail("Cancelled before changing the live database.");
  run("Apply migrations", "npx wrangler d1 migrations apply highbreed --remote");
}

// 4. Build + deploy
if (!(await ask(`Deploy to ${SITE} now?`))) fail("Cancelled before deploy.");
console.log(c.step("Build + deploy (takes 1–3 minutes)"));
const dep = spawnSync("npm run deploy", { shell: true, encoding: "utf8", stdio: ["inherit", "pipe", "pipe"] });
const out = `${dep.stdout}${dep.stderr}`;
const version = out.match(/Current Version ID: ([\w-]+)/)?.[1];
if (dep.status !== 0 || !version) {
  console.log(out.split("\n").slice(-30).join("\n"));
  fail("Build or deploy failed (see output above). The live site still runs the previous version.");
}
console.log(c.ok(`Deployed version ${version}`));

// 5. Smoke test
console.log(c.step("Smoke test"));
const checks = [
  ["/login", 200],
  ["/", 200],
  ["/product", 307],
  ["/register", 200],
  ["/privacy", 200],
  ["/terms", 200],
  ["/refund", 200],
  ["/contact", 200],
  ["/admin", 307], // signed-out → redirected to login
];
let bad = 0;
for (const [path, want] of checks) {
  try {
    const res = await fetch(SITE + path, { redirect: "manual" });
    const ok = res.status === want;
    if (!ok) bad++;
    console.log(ok ? c.ok(`${path} → ${res.status}`) : c.bad(`${path} → ${res.status} (expected ${want})`));
  } catch (e) {
    bad++;
    console.log(c.bad(`${path} → ${e.message}`));
  }
}
if (bad) {
  console.log(c.warn(`${bad} check(s) failed. If your network still caches old DNS, try again in a minute.`));
  console.log(c.warn(`To roll back: npx wrangler rollback`));
  process.exit(1);
}

console.log(`\n\x1b[1m\x1b[32mReleased ${version} to ${SITE}\x1b[0m`);
console.log("Roll back if needed:  npx wrangler rollback");
if (isWin) console.log("(Tip: hard-refresh the browser with Ctrl + Shift + R to see the new version.)");
