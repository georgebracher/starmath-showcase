/* One-time setup on YOUR Cloudflare account:  npm run setup

   Asks a few questions, saves the answers to config.env, then:
     1. creates the private R2 bucket (feedback, metrics, push subscriptions)
     2. generates the push-notification key pair and deploys the push-sender
        Worker (daily notification + feedback email + counters)
     3. creates the Pages project, stores the secrets on it (your Anthropic key
        and two report tokens) and deploys the site

   Safe to run again: existing things are kept, the push keys are never
   regenerated (that would silently break everyone's notifications), and the
   report tokens are only replaced with --new-tokens.

   Unattended (for testing): --yes takes every answer from config.env, and the
   Anthropic key from the ANTHROPIC_API_KEY environment variable. */
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { readConfig, writeConfig, problems, stageSite, stageWorker, wrangler, wranglerCapture } from "./site.mjs";

const YES = process.argv.includes("--yes");
const NEW_TOKENS = process.argv.includes("--new-tokens");
const say = (s) => console.log(s);
const step = (s) => console.log("\n== " + s);
function die(msg) { console.error("\nSTOPPED: " + msg); process.exit(1); }

if (+process.versions.node.split(".")[0] < 22) die("Node 22 or newer is needed (you have " + process.versions.node + "). Get it from nodejs.org.");

const cfg = readConfig();
const rl = YES ? null : createInterface({ input: stdin, output: stdout });
async function ask(label, def) {
  if (YES) return def || "";
  const a = (await rl.question(label + (def ? " [" + def + "]" : "") + ": ")).trim();
  return a || def || "";
}
/* typed characters are not echoed (for the API key) */
async function askHidden(label) {
  if (YES) return "";
  rl.pause();
  stdout.write(label + ": ");
  return new Promise((resolve) => {
    let v = "";
    const wasRaw = stdin.isRaw;
    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();
    const on = (buf) => {
      for (const ch of buf.toString("utf8")) {
        if (ch === "\r" || ch === "\n") {
          stdin.removeListener("data", on);
          if (stdin.isTTY) stdin.setRawMode(wasRaw);
          stdout.write("\n");
          rl.resume();
          return resolve(v.trim());
        }
        if (ch === "\u0003") process.exit(130);            /* Ctrl+C */
        if (ch === "\u007f" || ch === "\b") v = v.slice(0, -1);
        else v += ch;
      }
    };
    stdin.on("data", on);
  });
}

say("Star Math setup. Press Enter to keep the value in [brackets].");

/* ---- 0. signed in to Cloudflare? ---- */
step("Cloudflare login");
let who = wranglerCapture(cfg, ["whoami"]);
if (who.code !== 0 || /not authenticated|You are not logged in/i.test(who.out)) {
  if (YES) die("not logged in to Cloudflare (run: npx wrangler login)");
  say("Opening your browser to log in to Cloudflare...");
  if (wrangler(cfg, ["login"]) !== 0) die("Cloudflare login failed");
  who = wranglerCapture(cfg, ["whoami"]);
}
const accounts = [...new Set(who.out.match(/\b[0-9a-f]{32}\b/g) || [])];
if (!cfg.CLOUDFLARE_ACCOUNT_ID && accounts.length > 1) {
  say(who.out.trim());
  cfg.CLOUDFLARE_ACCOUNT_ID = await ask("You have more than one Cloudflare account. Paste the Account ID to use", accounts[0]);
}
say("Logged in.");

/* ---- 1. the questions ---- */
step("Your settings");
cfg.SITE_URL = (await ask("Web address the app will live at, e.g. https://stars.yourdomain.com", cfg.SITE_URL)).replace(/\/+$/, "");
const host = (/^https:\/\/([^/]+)/.exec(cfg.SITE_URL) || [])[1] || "";
const domain = host.split(".").slice(-2).join(".");
cfg.CONTACT_EMAIL = await ask("Contact email shown on the privacy page", cfg.CONTACT_EMAIL);
cfg.NOTIFY_TO = await ask("Email feedback and error alerts to (type - for no emails)", cfg.NOTIFY_TO || cfg.CONTACT_EMAIL);
if (cfg.NOTIFY_TO === "-") cfg.NOTIFY_TO = "";
if (cfg.NOTIFY_TO) cfg.NOTIFY_FROM = await ask("Send them from (any name @ the domain where you turn on Email Routing)", cfg.NOTIFY_FROM || (domain ? "starmath@" + domain : ""));
else cfg.NOTIFY_FROM = "";
cfg.PAGES_PROJECT = await ask("Cloudflare Pages project name (lowercase, becomes <name>.pages.dev)",
  cfg.PAGES_PROJECT || ("starmath-" + host.split(".").slice(0, -1).join("-")).slice(0, 50).replace(/-+$/, ""));
cfg.WORKER_NAME = cfg.WORKER_NAME || "starmath-push-sender";
cfg.R2_BUCKET = cfg.R2_BUCKET || "starmath-data";

/* ---- 2. keys and tokens ---- */
let vapid = null;
if (!cfg.VAPID_PUBLIC) {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = publicKey.export({ format: "jwk" });
  const raw = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
  vapid = { pub: raw.toString("base64url"), priv: privateKey.export({ format: "der", type: "pkcs8" }).toString("base64") };
  cfg.VAPID_PUBLIC = vapid.pub;
}
const firstRun = !!vapid;
const tokens = (firstRun || NEW_TOKENS)
  ? { SM_REPORT_TOKEN: randomBytes(24).toString("base64url"), SM_METRICS_TOKEN: randomBytes(24).toString("base64url") }
  : null;

const bad = problems(cfg);
if (bad.length) die("these answers need fixing:\n  - " + bad.join("\n  - ") + "\nRun npm run setup again.");

let anthropic = process.env.ANTHROPIC_API_KEY || "";
if (!anthropic) {
  say("\nThe question box runs on Claude. Paste your Anthropic API key (console.anthropic.com > API keys).");
  anthropic = await askHidden(firstRun ? "Anthropic API key (hidden)" : "Anthropic API key (hidden, Enter to keep the one already set)");
}
if (firstRun && !anthropic) die("an Anthropic API key is needed the first time");
/* a NEW push key is only saved once the Worker holds its private half (step 4):
   saved earlier, a run that stops halfway would leave the Worker keyless for good */
writeConfig(vapid ? { ...cfg, VAPID_PUBLIC: "" } : cfg);
say("Saved to config.env.");
if (rl) rl.close();

/* ---- 3. R2 bucket ---- */
step("Storage bucket (" + cfg.R2_BUCKET + ")");
const r2 = wranglerCapture(cfg, ["r2", "bucket", "create", cfg.R2_BUCKET]);
if (r2.code !== 0 && !/already exists|already own|10004/i.test(r2.out)) {
  say(r2.out.trim());
  die("could not create the R2 bucket. If it says R2 isn't enabled: Cloudflare dashboard > R2 > enable it (the free tier is fine), then run npm run setup again.");
}
say("Bucket ready.");

/* ---- 4. push-sender Worker ---- */
step("Push-sender Worker (" + cfg.WORKER_NAME + ")");
let emailOn = !!cfg.NOTIFY_TO;
let wdir = stageWorker(cfg, { email: emailOn });
if (wrangler(cfg, ["deploy"], { cwd: wdir }) !== 0) {
  if (!emailOn) die("the Worker deploy failed (see above)");
  say("\nThe Worker would not deploy WITH email. Usually that means Email Routing is not on yet, or " +
    cfg.NOTIFY_TO + " is not a verified destination. Deploying without email for now.");
  emailOn = false;
  wdir = stageWorker(cfg, { email: false });
  if (wrangler(cfg, ["deploy"], { cwd: wdir }) !== 0) die("the Worker deploy failed (see above)");
}
if (vapid) {
  if (wrangler(cfg, ["secret", "put", "VAPID_PRIVATE"], { cwd: wdir, input: vapid.priv }) !== 0 ||
      wrangler(cfg, ["secret", "put", "VAPID_PUBLIC"], { cwd: wdir, input: vapid.pub }) !== 0) die("could not store the push keys on the Worker");
  writeConfig(cfg);
}
say("Worker ready" + (emailOn ? " (with feedback email)." : " (no email yet)."));

/* ---- 5. Pages project, secrets, deploy ---- */
step("Website (" + cfg.PAGES_PROJECT + ")");
const pc = wranglerCapture(cfg, ["pages", "project", "create", cfg.PAGES_PROJECT, "--production-branch=main"]);
if (pc.code !== 0 && !/already exists|8000002/i.test(pc.out)) {
  say(pc.out.trim());
  die("could not create the Pages project. If the name is taken, pick another: edit PAGES_PROJECT in config.env and run npm run setup again.");
}
const have = wranglerCapture(cfg, ["pages", "secret", "list", "--project-name", cfg.PAGES_PROJECT]).out;
if (!anthropic && !/ANTHROPIC_API_KEY/.test(have)) die("no Anthropic API key is stored yet; run npm run setup again and paste it");
const secrets = { ...(tokens || {}) };
if (!tokens && !/SM_REPORT_TOKEN/.test(have)) die("the report tokens were never stored; run npm run setup -- --new-tokens");
if (anthropic) secrets.ANTHROPIC_API_KEY = anthropic;
for (const [k, v] of Object.entries(secrets)) {
  if (wrangler(cfg, ["pages", "secret", "put", k, "--project-name", cfg.PAGES_PROJECT], { input: v }) !== 0) die("could not store " + k);
}
const host0 = cfg.SITE_URL;
/* shown straight away: if the deploy below fails, a re-run will not show them again */
if (tokens) {
  say("\nSAVE THESE TWO TOKENS in your password manager. They are shown only now:");
  say("  report token  (feedback + errors): " + tokens.SM_REPORT_TOKEN);
  say("  metrics token (usage counts):      " + tokens.SM_METRICS_TOKEN);
  say("  feedback: " + host0 + "/api/starmath/feedback?report=<report token>");
  say("  errors:   " + host0 + "/api/starmath/errors?report=<report token>");
  say("  usage:    " + host0 + "/api/starmath/metrics?report=<metrics token>&days=7");
}
const sdir = stageSite(cfg);
if (wrangler(cfg, ["pages", "deploy", "--branch=main", "--commit-dirty=true"], { cwd: sdir }) !== 0) die("the site deploy failed (see above)");

/* ---- 6. what's left ---- */
const pagesUrl = "https://" + cfg.PAGES_PROJECT + ".pages.dev/starmath/";
say("\n================================================================");
say("Star Math is deployed: " + pagesUrl);
if (tokens) say("(your two tokens were printed above, under Website)");
say("\nStill to do in the Cloudflare dashboard (Workers & Pages > " + cfg.PAGES_PROJECT + "):");
say("  1. Custom domains > Set up a custom domain > " + host);
if (cfg.NOTIFY_TO) {
  say("  2. For feedback emails (skip if already done): " + domain + " > Email > Email Routing > turn it on,");
  say("     and add " + cfg.NOTIFY_TO + " under Destination addresses (click the link Cloudflare emails you).");
  if (!emailOn) say("     Then run: npm run deploy:worker");
}
say("================================================================");
