-- Instant Impact Media Group: lead database (Cloudflare D1 / SQLite)
-- Apply with: npx wrangler d1 execute iimg-leads --remote --file=./schema.sql

-- Sales representatives. ref_code is the value used in referral links: https://site/?ref=<ref_code>
CREATE TABLE IF NOT EXISTS sales_reps (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ref_code    TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  email       TEXT,
  phone       TEXT,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One row per consultation request.
CREATE TABLE IF NOT EXISTS leads (
  id                 TEXT PRIMARY KEY,               -- public reference, e.g. IIMG-20261210-7K3QX9
  created_at         TEXT NOT NULL,                  -- ISO-8601 UTC submission time
  status             TEXT NOT NULL DEFAULT 'new',    -- new | contacted | scheduled | won | lost | spam
  first_name         TEXT NOT NULL,
  last_name          TEXT NOT NULL,
  business_name      TEXT NOT NULL,
  email              TEXT NOT NULL,
  phone              TEXT NOT NULL,
  website            TEXT,
  location           TEXT NOT NULL,
  industry           TEXT NOT NULL,
  contact_method     TEXT NOT NULL,
  platforms          TEXT,                           -- JSON array
  goals              TEXT NOT NULL,                  -- JSON array
  details            TEXT,
  consent            INTEGER NOT NULL DEFAULT 0,
  consent_text       TEXT,
  -- attribution
  rep_ref            TEXT,                           -- raw ?ref= value captured in the browser
  assigned_rep_id    INTEGER REFERENCES sales_reps(id),
  utm_source         TEXT,
  utm_medium         TEXT,
  utm_campaign       TEXT,
  utm_term           TEXT,
  utm_content        TEXT,
  click_ids          TEXT,                           -- JSON: gclid / fbclid / msclkid / ttclid
  last_touch         TEXT,                           -- JSON: last UTM set + referrer
  referrer           TEXT,                           -- first external referrer
  landing_page       TEXT,
  first_seen_at      TEXT,
  submit_page        TEXT,
  -- technical
  ip_hash            TEXT,
  user_agent         TEXT,
  country            TEXT,
  notified_at        TEXT,
  crm_synced_at      TEXT
);

CREATE INDEX IF NOT EXISTS idx_leads_created   ON leads(created_at);
CREATE INDEX IF NOT EXISTS idx_leads_rep       ON leads(rep_ref);
CREATE INDEX IF NOT EXISTS idx_leads_status    ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_iphash    ON leads(ip_hash, created_at);

-- Lead history (status changes, assignment, notes) for the future sales dashboard.
CREATE TABLE IF NOT EXISTS lead_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  lead_id     TEXT NOT NULL REFERENCES leads(id),
  at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  type        TEXT NOT NULL,                         -- created | assigned | notified | status | note | crm_sync
  detail      TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_lead ON lead_events(lead_id, at);
