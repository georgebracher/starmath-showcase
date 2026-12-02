/* Service-worker generation lock (audit 2026-07-22): records a hash of every
   shipped web/ asset plus the current sw.js RT cache version into
   test/sw-generation.json. The functions test fails when the assets drift from
   the recorded lock, which enforces the release discipline:

       change web/ assets  ->  bump RT in web/sw.js  ->  node tools/update-sw-lock.mjs

   sw.js itself is hashed WITHOUT its RT line, so the bump alone never satisfies
   the ratchet and a forgotten bump can never pass. */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

const WEB = fileURLToPath(new URL("../web/", import.meta.url));
const LOCK = fileURLToPath(new URL("../test/sw-generation.json", import.meta.url));

function walk(dir, out) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

export function computeSwLock() {
  const h = createHash("sha1");
  for (const p of walk(WEB, [])) {
    let body = readFileSync(p);
    const rel = relative(WEB, p);
    if (rel === "sw.js") body = Buffer.from(String(body).replace(/const RT = "[^"]+";/, 'const RT = "";'));
    h.update(rel + "\0");
    h.update(body);
    h.update("\0");
  }
  const rt = (String(readFileSync(join(WEB, "sw.js"))).match(/const RT = "([^"]+)";/) || [])[1] || "";
  return { rt, hash: h.digest("hex") };
}

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  const lock = computeSwLock();
  writeFileSync(LOCK, JSON.stringify(lock, null, 2) + "\n");
  console.log("sw-generation lock updated:", lock.rt, lock.hash.slice(0, 12));
}
