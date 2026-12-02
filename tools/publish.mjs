/* Publish Star Math to Cloudflare. Settings come from config.env (run
   `npm run setup` once first; it creates everything and fills config.env in).

     npm run stage           build .deploy/ only, nothing leaves this machine
     npm run preview         deploy a preview (<hash>.<project>.pages.dev), live site untouched
     npm run deploy          deploy the live site
     npm run deploy:worker   deploy the push-sender Worker (daily notification,
                             feedback email, counters). Needed after editing
                             push-sender/worker.js or the email settings.

   Tests run first on preview/deploy; a failing suite stops the publish. */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { ROOT, readConfig, problems, stageSite, stageWorker, wrangler } from "./site.mjs";

const mode = process.argv[2] || "stage";
const cfg = readConfig();
const bad = problems(cfg);
if (bad.length) {
  console.error("config.env needs fixing first:\n  - " + bad.join("\n  - "));
  process.exit(1);
}

function tests() {
  if (process.argv.includes("--skip-tests")) { console.log("(tests skipped on request)"); return; }
  console.log("running tests...");
  const r = spawnSync(process.execPath, [join(ROOT, "test", "functions.test.mjs")], { cwd: ROOT, encoding: "utf8" });
  const tail = (r.stdout || "").trim().split("\n").pop();
  if (r.status !== 0) { console.error((r.stdout || "") + (r.stderr || "") + "\nTests failed, nothing was published."); process.exit(1); }
  console.log(tail);
}

if (mode === "deploy:worker") {
  tests();
  const D = stageWorker(cfg);
  console.log("deploying the push-sender Worker (" + cfg.WORKER_NAME + ")...");
  process.exit(wrangler(cfg, ["deploy"], { cwd: D }));
}

if (mode !== "stage" && mode !== "deploy" && mode !== "preview") { console.error("unknown mode: " + mode); process.exit(1); }
if (mode !== "stage") tests();
const site = stageSite(cfg);
console.log("staged the site in " + site);
if (mode === "stage") { stageWorker(cfg); process.exit(0); }
const code = wrangler(cfg, ["pages", "deploy", "--branch=" + (mode === "deploy" ? "main" : "preview"), "--commit-dirty=true"], { cwd: site });
if (code === 0 && mode === "deploy") console.log("\nLive: " + cfg.SITE_URL + "/starmath/  (also https://" + cfg.PAGES_PROJECT + ".pages.dev/starmath/)");
process.exit(code);
