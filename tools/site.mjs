/* Shared plumbing for setup.mjs and publish.mjs: read/write config.env, run the
   pinned wrangler, and stage the two things Cloudflare runs:

     .deploy/site/    the Pages project: dist/ (static app under /starmath/),
                      functions/ (the /api/starmath/* endpoints), wrangler.toml
     .deploy/worker/  the push-sender Worker: daily notification, feedback email,
                      and the SeedCounter Durable Object the site's counters use

   Both wrangler.toml files are GENERATED from config.env, so names, addresses and
   bindings live in exactly one place. Plain Node, no shell: runs the same on
   macOS, Linux and Windows. */
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

export const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CONFIG = join(ROOT, "config.env");

/* ---- config.env: KEY="value" lines, comments kept on rewrite ---- */
export const KEYS = ["SITE_URL", "CONTACT_EMAIL", "NOTIFY_TO", "NOTIFY_FROM", "PAGES_PROJECT",
  "WORKER_NAME", "R2_BUCKET", "VAPID_PUBLIC", "CLOUDFLARE_ACCOUNT_ID"];

export function readConfig() {
  const cfg = {};
  for (const k of KEYS) cfg[k] = "";
  if (!existsSync(CONFIG)) return cfg;
  for (const line of readFileSync(CONFIG, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(?:"([^"]*)"|([^#\s]*))/.exec(line);
    if (m) cfg[m[1]] = (m[2] !== undefined ? m[2] : m[3] || "").trim();
  }
  cfg.SITE_URL = cfg.SITE_URL.replace(/\/+$/, "");
  return cfg;
}

export function writeConfig(cfg) {
  const lines = existsSync(CONFIG) ? readFileSync(CONFIG, "utf8").split(/\r?\n/) : [];
  const done = new Set();
  const out = lines.map((line) => {
    const m = /^(\s*)([A-Z0-9_]+)(\s*=\s*)(?:"[^"]*"|[^#\s]*)(.*)$/.exec(line);
    if (!m || !(m[2] in cfg)) return line;
    done.add(m[2]);
    return m[1] + m[2] + m[3] + JSON.stringify(cfg[m[2]] || "") + m[4];
  });
  for (const k of KEYS) if (!done.has(k) && cfg[k]) out.push(k + "=" + JSON.stringify(cfg[k]));
  writeFileSync(CONFIG, out.join("\n").replace(/\n*$/, "\n"));
}

/* what a deploy needs; returns a list of problems (empty = good to go) */
export function problems(cfg) {
  const bad = [];
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(cfg.SITE_URL)) bad.push("SITE_URL must look like https://stars.example.com (no path)");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cfg.CONTACT_EMAIL)) bad.push("CONTACT_EMAIL must be an email address");
  if (cfg.NOTIFY_TO && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cfg.NOTIFY_FROM)) bad.push("NOTIFY_FROM must be set when NOTIFY_TO is (an address on your Email Routing domain)");
  if (!/^[a-z0-9][a-z0-9-]{0,57}$/.test(cfg.PAGES_PROJECT)) bad.push("PAGES_PROJECT must be lowercase letters, digits and dashes");
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(cfg.WORKER_NAME)) bad.push("WORKER_NAME must be lowercase letters, digits and dashes");
  if (!/^[a-z0-9][a-z0-9-]{2,62}$/.test(cfg.R2_BUCKET)) bad.push("R2_BUCKET must be lowercase letters, digits and dashes");
  if (!/^[A-Za-z0-9_-]{80,}$/.test(cfg.VAPID_PUBLIC)) bad.push("VAPID_PUBLIC is missing (run npm run setup, which generates it)");
  return bad;
}

/* ---- wrangler: the pinned copy in node_modules, run with this same Node ---- */
const WRANGLER = join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
function need() { if (!existsSync(WRANGLER)) { console.error("wrangler is not installed: run npm install first"); process.exit(1); } }
function wenv(cfg) {
  const env = { ...process.env, WRANGLER_SEND_METRICS: "false" };
  if (cfg && cfg.CLOUDFLARE_ACCOUNT_ID) env.CLOUDFLARE_ACCOUNT_ID = cfg.CLOUDFLARE_ACCOUNT_ID;
  return env;
}
/* output streams to the terminal; returns the exit code */
export function wrangler(cfg, args, { cwd = ROOT, input } = {}) {
  need();
  const r = spawnSync(process.execPath, [WRANGLER, ...args], {
    cwd, env: wenv(cfg), input,
    stdio: input === undefined ? "inherit" : ["pipe", "inherit", "inherit"]
  });
  return r.status === null ? 1 : r.status;
}
/* quiet run that hands back the text (for checks like whoami / already-exists) */
export function wranglerCapture(cfg, args, { cwd = ROOT } = {}) {
  need();
  const r = spawnSync(process.execPath, [WRANGLER, ...args], { cwd, env: wenv(cfg), encoding: "utf8" });
  return { code: r.status === null ? 1 : r.status, out: (r.stdout || "") + (r.stderr || "") };
}

const q = (s) => JSON.stringify(String(s));   /* TOML basic string */

/* ---- stage the Pages site ---- */
export function stageSite(cfg, version = String(Math.floor(Date.now() / 1000)), out = join(ROOT, ".deploy")) {
  /* web/data/sky.js (5.6 MB) is generated, not committed: `npm run data` builds it */
  if (!existsSync(join(ROOT, "web", "data", "sky.js"))) {
    throw new Error("web/data/sky.js is missing: run `npm run data` first (needs Python 3 + engine/requirements.txt)");
  }
  const D = join(out, "site");
  rmSync(D, { recursive: true, force: true });
  const app = join(D, "dist", "starmath");
  mkdirSync(join(app, "kb"), { recursive: true });
  cpSync(join(ROOT, "web"), app, { recursive: true });
  for (const f of readdirSync(join(ROOT, "kb", "seed"))) {
    if (f.endsWith(".md")) cpSync(join(ROOT, "kb", "seed", f), join(app, "kb", f));
  }
  cpSync(join(ROOT, "deploy-headers"), join(D, "dist", "_headers"));
  writeFileSync(join(D, "dist", "_redirects"), "/  /starmath/  302\n");
  cpSync(join(ROOT, "functions"), join(D, "functions"), { recursive: true });
  /* wrangler treats the folder of the NEAREST package.json as the project root and
     reads wrangler.toml from there. Without this one, it climbs to the repo root,
     finds no wrangler.toml and ships the site with NO bindings (no storage, no
     counters). Found by a local `pages dev` run, 2026-10-13. */
  writeFileSync(join(D, "package.json"), '{ "private": true }\n');

  /* fill the %%PLACEHOLDERS%% from config.env, then refuse to ship any left over */
  const fill = { SITE_URL: cfg.SITE_URL, CONTACT_EMAIL: cfg.CONTACT_EMAIL, VAPID_PUBLIC: cfg.VAPID_PUBLIC };
  for (const f of ["index.html", "privacy.html", "push.js"]) {
    const p = join(app, f);
    let s = readFileSync(p, "utf8").replace(/%%([A-Z_]+)%%/g, (m, k) => (k in fill ? fill[k] : m));
    /* version stamp on script/style/manifest refs so phones never run stale code */
    if (f === "index.html") s = s.replace(/(src|href)="([a-zA-Z0-9_/.-]+\.(js|json|css))"/g, '$1="$2?v=' + version + '"');
    const left = s.match(/%%[A-Z_]+%%/);
    if (left) throw new Error(f + " still has " + left[0] + " after filling from config.env");
    writeFileSync(p, s);
  }

  writeFileSync(join(D, "wrangler.toml"), [
    "# GENERATED by tools/site.mjs from config.env. Edit config.env, not this file.",
    "name = " + q(cfg.PAGES_PROJECT),
    'compatibility_date = "2026-06-01"',
    'pages_build_output_dir = "dist"',
    "",
    "# private bucket: metrics, feedback, chat rate-limit hashes, push subscriptions",
    "[[r2_buckets]]",
    'binding = "SMDATA"',
    "bucket_name = " + q(cfg.R2_BUCKET),
    "",
    "# atomic counters: the SeedCounter Durable Object lives in the push-sender Worker",
    "[[durable_objects.bindings]]",
    'name = "SMCOUNT"',
    'class_name = "SeedCounter"',
    "script_name = " + q(cfg.WORKER_NAME),
    ""
  ].join("\n"));
  return D;
}

/* ---- stage the push-sender Worker ---- */
export function stageWorker(cfg, { email = !!cfg.NOTIFY_TO, out = join(ROOT, ".deploy") } = {}) {
  const D = join(out, "worker");
  rmSync(D, { recursive: true, force: true });
  mkdirSync(D, { recursive: true });
  cpSync(join(ROOT, "push-sender", "worker.js"), join(D, "worker.js"));
  writeFileSync(join(D, "package.json"), '{ "private": true }\n');   /* own project root, see stageSite */
  const toml = [
    "# GENERATED by tools/site.mjs from config.env. Edit config.env, not this file.",
    "name = " + q(cfg.WORKER_NAME),
    'main = "worker.js"',
    'compatibility_date = "2026-06-01"',
    "# cron-only: no public route",
    "workers_dev = false",
    "",
    "[triggers]",
    "# hourly; each run only notifies subscribers whose local clock reads 8-10am",
    'crons = ["0 * * * *"]',
    "",
    "[vars]",
    "SITE_URL = " + q(cfg.SITE_URL),
    "CONTACT_EMAIL = " + q(cfg.CONTACT_EMAIL),
    "NOTIFY_TO = " + q(email ? cfg.NOTIFY_TO : ""),
    "NOTIFY_FROM = " + q(email ? cfg.NOTIFY_FROM : ""),
    "",
    "[[r2_buckets]]",
    'binding = "SMDATA"',
    "bucket_name = " + q(cfg.R2_BUCKET),
    "",
    "[[migrations]]",
    'tag = "v1"',
    'new_sqlite_classes = ["SeedCounter"]',
    "",
    "[durable_objects]",
    "bindings = [",
    '  { name = "SEEDS", class_name = "SeedCounter" }',
    "]",
    ""
  ];
  if (email) toml.push(
    "# feedback/error emails to the owner's verified Email Routing address",
    "[[send_email]]",
    'name = "NOTIFY"',
    "destination_address = " + q(cfg.NOTIFY_TO),
    "");
  writeFileSync(join(D, "wrangler.toml"), toml.join("\n"));
  return D;
}
