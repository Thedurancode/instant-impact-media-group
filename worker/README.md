# Consultation form backend (Cloudflare Worker + D1)

This Worker receives the Free Consultation form, validates it, checks for bots, saves the lead to a
Cloudflare D1 (SQLite) database with its referral and UTM data, and notifies the sales team.
It is **not deployed yet**. Until it is, the website shows "Online requests are not connected yet" and
never pretends a request was sent.

## What it does

- `POST /api/consultation`
  - accepts JSON only, max 32 KB, only from origins listed in `ALLOWED_ORIGINS` (CORS)
  - honeypot field (`company_fax`): bots get a normal-looking reply, nothing is stored
  - Cloudflare Turnstile verification when `TURNSTILE_SECRET` is set
  - server-side validation that mirrors the form (required fields, email, phone, URL, allowed values)
  - rate limit per hashed IP (`RATE_LIMIT_PER_HOUR`, default 5)
  - stores: all form fields, consent text, submission time (UTC), sales rep `ref`, assigned rep (if the ref
    matches an active row in `sales_reps`), first-touch UTM set, last-touch UTM + referrer, ad click ids,
    first referrer, landing page, submit page, country, user agent, salted SHA-256 IP hash
  - writes a `lead_events` history row
  - notifies by email (Resend) and/or a JSON webhook (CRM, Zapier, Make) in the background; the rep whose
    referral link was used is copied on the email if they have an email address in `sales_reps`
  - replies `201 {"ok": true, "id": "IIMG-20261210-7K3QX9"}`; the site shows its confirmation only then
- `GET /api/leads?since=2026-01-01&rep=rep-042&limit=200` with `Authorization: Bearer <ADMIN_TOKEN>`:
  JSON export for a CRM sync or the future sales dashboard (IP hashes are not included)
- `GET /api/health`

## Deploy (about 15 minutes)

Requires a Cloudflare account and Node.js 18+.

```bash
cd worker
npx wrangler login
npx wrangler d1 create iimg-leads          # copy the database_id into wrangler.toml
npx wrangler d1 execute iimg-leads --remote --file=./schema.sql
npx wrangler secret put IP_HASH_SALT       # any long random string
npx wrangler deploy                        # prints https://iimg-leads.<subdomain>.workers.dev
```

Then in `js/site-config.js` set:

```json
"form": { "endpoint": "https://iimg-leads.<subdomain>.workers.dev/api/consultation", "turnstileSiteKey": "" }
```

Commit and push; GitHub Pages republishes the site. No rebuild is needed for this change.

If the site moves to its own domain, add that origin to `ALLOWED_ORIGINS` in `wrangler.toml`
(comma-separated, e.g. `https://instantimpactmediagroup.com,https://www.instantimpactmediagroup.com`) and
run `npx wrangler deploy` again.

## Optional features

**Bot protection (recommended).** In the Cloudflare dashboard, Turnstile > Add widget for your site's
hostname. Put the site key in `js/site-config.js` (`form.turnstileSiteKey`) and the secret in the Worker:
`npx wrangler secret put TURNSTILE_SECRET`. Set both together; with only the secret set, every request fails.

**Email notifications.** Create a [Resend](https://resend.com) account, verify your sending domain, then:

```bash
npx wrangler secret put RESEND_API_KEY
```

and set `NOTIFY_FROM` and `NOTIFY_TO` under `[vars]` in `wrangler.toml`, then deploy.

**CRM / automation webhook.** `npx wrangler secret put NOTIFY_WEBHOOK_URL` (and optionally
`NOTIFY_WEBHOOK_SECRET`, which adds an `X-IIMG-Signature` HMAC-SHA256 header). The body is
`{"event": "lead.created", "lead": {...}}`.

**Lead export.** `npx wrangler secret put ADMIN_TOKEN` enables `GET /api/leads`.

## Sales representative referral links

Add each rep once:

```bash
npx wrangler d1 execute iimg-leads --remote --command \
  "INSERT INTO sales_reps (ref_code, name, email) VALUES ('maria-g', 'Maria G.', 'maria@example.com')"
```

Their link is any page of the site with `?ref=maria-g`, for example
`https://thedurancode.github.io/instant-impact-media-group/?ref=maria-g`. The browser keeps the ref for
90 days (first touch wins, configurable in `attribution.days`) while the visitor browses, and sends it with
the form. Leads with an unknown ref are still saved with `rep_ref` filled in and no assigned rep, so they
can be matched later.

Useful queries:

```bash
npx wrangler d1 execute iimg-leads --remote --command "SELECT id, created_at, business_name, rep_ref, utm_source, status FROM leads ORDER BY created_at DESC LIMIT 20"
npx wrangler d1 execute iimg-leads --remote --command "SELECT rep_ref, COUNT(*) FROM leads GROUP BY rep_ref"
```

## Testing

The Worker was exercised locally (Node 24 with an in-memory SQLite stand-in for D1) for: valid
submission, CORS rejection, field validation errors, honeypot, malformed body, rate limiting, rep
assignment, lead export auth, and an end-to-end browser submission from the consultation page. It has not
been run on Cloudflare itself yet. After deploying, submit one real test from the live site and check the
`leads` table and the notification email.
