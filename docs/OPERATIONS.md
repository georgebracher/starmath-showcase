# Operations: deploy and run your own copy

Star Math runs entirely on Cloudflare: a static site, five small server functions, one R2
bucket, one Durable Object and one scheduled Worker. This guide takes a fresh clone to a
live site.

## Prerequisites

- Node.js 22 or newer, Python 3.12 or newer.
- A Cloudflare account with a domain on it and R2 enabled (the free tier is enough).
- An Anthropic API key with credit, for the question box.

## First deploy (about 15 minutes)

```
npm ci
python3 -m pip install -r engine/requirements.txt
npm run data
npm run setup
```

`npm run setup` (`tools/setup.mjs`) runs these steps in order, and is safe to re-run:

1. Checks Node 22+, then signs in to Cloudflare through Wrangler (opens a browser).
2. Asks for five settings: the site address, the contact email shown on the privacy page,
   where feedback emails go, the sender address, and a Pages project name. Then asks for
   the Anthropic key (or reads it from the environment) with a hidden prompt.
3. Generates the VAPID key pair for web push, once, and two report tokens on the first run.
   The VAPID key is never regenerated on a re-run, because that would break every existing
   subscription.
4. Creates the R2 bucket (skipped if it exists).
5. Deploys the `push-sender` Worker with its cron trigger, R2 binding, Durable Object and
   email binding (retrying without email if Email Routing is not ready), then stores the
   VAPID keys as Worker secrets and writes `config.env`.
6. Creates the Pages project and sets the report tokens and Anthropic key as secrets, then
   prints the two report tokens once. Save them in a password manager.
7. Stages and deploys the site.

Two steps are left for the Cloudflare dashboard, and setup reminds you of both:

1. **Custom domain:** Workers & Pages, your project, Custom domains. Until then the app is
   at `https://<project>.pages.dev/starmath/`.
2. **Feedback email:** your domain, Email, Email Routing. Turn it on and verify the
   destination address. If setup deployed "without email", run `npm run deploy:worker`
   afterwards.

## Day to day

| Task | How |
|---|---|
| Publish a change | `npm run deploy` (runs the function tests first and stops on a failure) |
| Throwaway preview | `npm run preview` (a `<hash>.<project>.pages.dev` link; live site untouched) |
| Stage only, nothing leaves the machine | `npm run stage` (writes `.deploy/`) |
| Change email or notification settings | edit `config.env`, then `npm run deploy:worker` |
| Read feedback | arrives by email at most hourly when something is new; full list at `/api/starmath/feedback?report=<report token>` |
| Read error reports | in the same email; full list at `/api/starmath/errors?report=<report token>` |
| Read usage | `/api/starmath/metrics?report=<metrics token>&days=7` (anonymous counts) |
| Correct what the question box knows | edit `kb/seed/*.md`, then `npm run deploy` |

The site ships with `X-Robots-Tag: noindex` (link-only). Edit `deploy-headers` to change
that.

## Costs

- **Cloudflare:** the free tier covers Pages, Workers, R2, Durable Objects and Email Routing
  at this scale.
- **Anthropic:** only the question box costs money, roughly $0.02 to $0.08 per answer.
  Each device gets 11 questions a day (`PER_IP_DAILY`) and the whole site is capped at 400
  a day (`GLOBAL_DAILY`), both at the top of `functions/api/starmath/chat.js`. The cap
  bounds the worst day; real use is far lower.

## Configuration reference (`config.env`)

Nothing in `config.env` is secret.

| Key | Meaning |
|---|---|
| `SITE_URL` | Public address; the app is served at `SITE_URL/starmath/` |
| `CONTACT_EMAIL` | Shown on the privacy page; also the contact web-push services see |
| `NOTIFY_TO` | Where feedback and error digests go; must be a verified Email Routing destination |
| `NOTIFY_FROM` | Sender address on the Email Routing domain |
| `PAGES_PROJECT` | Pages project name; becomes `<name>.pages.dev` |
| `WORKER_NAME` | Scheduled Worker name (default `starmath-push-sender`) |
| `R2_BUCKET` | Bucket name (default `starmath-data`) |
| `VAPID_PUBLIC` | Web-push public key; set once by setup, never change it afterwards |
| `CLOUDFLARE_ACCOUNT_ID` | Only needed when your login can see more than one account |

## Secrets (names only)

| Where | Name | Set by |
|---|---|---|
| Pages project | `ANTHROPIC_API_KEY` | setup (prompts for it) |
| Pages project | `SM_REPORT_TOKEN`, `SM_METRICS_TOKEN` | setup (generated) |
| Worker | `VAPID_PRIVATE`, `VAPID_PUBLIC` | setup (generated once) |
