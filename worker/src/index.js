/**
 * Instant Impact Media Group: consultation lead API (Cloudflare Worker + D1).
 *
 * Routes
 *   POST /api/consultation   validate, spam-check, store the lead, notify sales
 *   GET  /api/health         liveness check
 *   GET  /api/leads          lead export for CRM / dashboard (Bearer ADMIN_TOKEN)
 *
 * Bindings / variables (see wrangler.toml and README.md)
 *   DB                    D1 database (required)
 *   ALLOWED_ORIGINS       comma-separated origins allowed to post (required)
 *   IP_HASH_SALT          secret used to hash IPs (required)
 *   TURNSTILE_SECRET      Cloudflare Turnstile secret (optional; enforced when set)
 *   RESEND_API_KEY, NOTIFY_FROM, NOTIFY_TO   email notification via Resend (optional)
 *   NOTIFY_WEBHOOK_URL, NOTIFY_WEBHOOK_SECRET  JSON webhook for CRM / Zapier / Make (optional)
 *   ADMIN_TOKEN           enables GET /api/leads (optional)
 *   RATE_LIMIT_PER_HOUR   submissions per IP per hour (default 5)
 */

const GOALS = [
  'Increase Brand Awareness', 'Promote Products and Services', 'Generate More Leads',
  'Improve Social Media Presence', 'Increase Customer Engagement', 'Create Professional Video Content',
  'Manage Social Media Publishing', 'Other',
];
const PLATFORMS = ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'X', 'Google Business Profile', 'None yet'];
const CONTACT_METHODS = ['Phone call', 'Email', 'Text message'];
const CONSENT_TEXT = 'I agree that Instant Impact Media Group may contact me by phone, email or text message about my consultation request. Message and data rates may apply. I can opt out at any time.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REF_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const MAX_BODY = 32 * 1024;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: cors ? 204 : 403, headers: cors || {} });
    }

    try {
      if (url.pathname === '/api/health' && request.method === 'GET') {
        return json({ ok: true }, 200, cors);
      }
      if (url.pathname === '/api/consultation' && request.method === 'POST') {
        if (!cors) return json({ ok: false, error: 'This website is not allowed to send requests here.' }, 403);
        return await handleConsultation(request, env, ctx, cors);
      }
      if (url.pathname === '/api/leads' && request.method === 'GET') {
        return await handleExport(request, env, url);
      }
      return json({ ok: false, error: 'Not found.' }, 404, cors);
    } catch (err) {
      console.error('Unhandled error', err && err.stack ? err.stack : err);
      return json({ ok: false, error: 'Our server ran into a problem saving your request.' }, 500, cors);
    }
  },
};

/* ------------------------------------------------------------------ helpers */

function json(body, status = 200, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...(extra || {}) },
  });
}

function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function str(v, max) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
}

function list(v, allowed) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const item of v) {
    const s = str(item, 80);
    if (allowed.includes(s) && !out.includes(s)) out.push(s);
  }
  return out;
}

function normalizeUrl(v) {
  if (!v) return '';
  let s = v;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
    return u.toString().slice(0, 300);
  } catch {
    return null;
  }
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function leadId(now) {
  const d = now.toISOString().slice(0, 10).replace(/-/g, '');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let s = '';
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `IIMG-${d}-${s}`;
}

/* ------------------------------------------------------------------ validation */

export function validateLead(body) {
  const errors = {};
  const v = {
    firstName: str(body.firstName, 80),
    lastName: str(body.lastName, 80),
    businessName: str(body.businessName, 160),
    email: str(body.email, 200).toLowerCase(),
    phone: str(body.phone, 40),
    website: str(body.website, 300),
    location: str(body.location, 160),
    industry: str(body.industry, 64),
    contactMethod: str(body.contactMethod, 40),
    platforms: list(body.platforms, PLATFORMS),
    goals: list(body.goals, GOALS),
    details: str(body.details, 3000),
    consent: body.consent === true,
  };
  if (!v.firstName) errors.firstName = 'Enter your first name.';
  if (!v.lastName) errors.lastName = 'Enter your last name.';
  if (!v.businessName) errors.businessName = 'Enter your business name.';
  if (!EMAIL_RE.test(v.email)) errors.email = 'Enter a valid email address.';
  const digits = v.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) errors.phone = 'Enter a valid phone number, including area code.';
  if (v.website) {
    const w = normalizeUrl(v.website);
    if (w === null) errors.website = 'Enter a valid website address.';
    else v.website = w;
  }
  if (!v.location) errors.location = 'Enter your business location.';
  if (!/^[a-z0-9-]{2,64}$/.test(v.industry)) errors.industry = 'Select your industry.';
  if (!CONTACT_METHODS.includes(v.contactMethod)) errors.contactMethod = 'Choose a contact method.';
  if (!v.goals.length) errors.goals = 'Select at least one marketing goal.';
  if (!v.consent) errors.consent = 'Consent is required so we can contact you.';
  return { values: v, errors };
}

export function readAttribution(raw) {
  const a = raw && typeof raw === 'object' ? raw : {};
  const utm = a.utm && typeof a.utm === 'object' ? a.utm : {};
  const clickIds = {};
  for (const k of ['gclid', 'fbclid', 'msclkid', 'ttclid']) {
    const val = a.clickIds && str(a.clickIds[k], 255);
    if (val) clickIds[k] = val;
  }
  let last = null;
  if (a.lastTouch && typeof a.lastTouch === 'object') {
    const lu = a.lastTouch.utm && typeof a.lastTouch.utm === 'object' ? a.lastTouch.utm : {};
    last = {
      utm: Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
        .map((k) => [k, str(lu[k], 150)]).filter(([, x]) => x)),
      referrer: str(a.lastTouch.referrer, 300),
      at: str(a.lastTouch.at, 40),
    };
  }
  const ref = str(a.ref, 64);
  return {
    ref: REF_RE.test(ref) ? ref : '',
    utm_source: str(utm.utm_source, 150),
    utm_medium: str(utm.utm_medium, 150),
    utm_campaign: str(utm.utm_campaign, 150),
    utm_term: str(utm.utm_term, 150),
    utm_content: str(utm.utm_content, 150),
    clickIds,
    last,
    referrer: str(a.referrer, 300),
    landingPage: str(a.landingPage, 300),
    firstSeen: str(a.firstSeen, 40),
  };
}

/* ------------------------------------------------------------------ handlers */

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  return data.success === true;
}

async function handleConsultation(request, env, ctx, cors) {
  const type = request.headers.get('Content-Type') || '';
  if (!type.includes('application/json')) return json({ ok: false, error: 'Unsupported request format.' }, 415, cors);
  const text = await request.text();
  if (text.length > MAX_BODY) return json({ ok: false, error: 'Your request is too large.' }, 413, cors);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'Your request could not be read.' }, 400, cors);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ ok: false, error: 'Your request could not be read.' }, 400, cors);
  }

  const now = new Date();
  const id = leadId(now);

  // Honeypot: real visitors never see or fill this field. Bots get a normal-looking reply and nothing is stored.
  if (str(body.company_fax, 200)) return json({ ok: true, id }, 200, cors);

  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (!(await verifyTurnstile(env, str(body.turnstileToken, 2048), ip))) {
    return json({ ok: false, error: 'The verification check failed or expired.' }, 400, cors);
  }

  const { values: v, errors } = validateLead(body);
  if (Object.keys(errors).length) {
    return json({ ok: false, error: 'Some fields need attention.', fields: errors }, 422, cors);
  }

  const ipHash = ip ? await sha256Hex(`${env.IP_HASH_SALT || ''}:${ip}`) : '';
  const limit = Number(env.RATE_LIMIT_PER_HOUR) > 0 ? Number(env.RATE_LIMIT_PER_HOUR) : 5;
  if (ipHash) {
    const since = new Date(now.getTime() - 3600e3).toISOString();
    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE ip_hash = ?1 AND created_at > ?2')
      .bind(ipHash, since).first();
    if (row && row.n >= limit) {
      return json({ ok: false, error: 'Too many requests were sent from your connection. Please try again later.' }, 429, cors);
    }
  }

  const attr = readAttribution(body.attribution);
  let rep = null;
  if (attr.ref) {
    rep = await env.DB.prepare('SELECT id, name, email FROM sales_reps WHERE ref_code = ?1 COLLATE NOCASE AND active = 1')
      .bind(attr.ref).first();
  }

  const createdAt = now.toISOString();
  const country = (request.cf && request.cf.country) || '';
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO leads (
        id, created_at, first_name, last_name, business_name, email, phone, website, location, industry,
        contact_method, platforms, goals, details, consent, consent_text,
        rep_ref, assigned_rep_id, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
        click_ids, last_touch, referrer, landing_page, first_seen_at, submit_page, ip_hash, user_agent, country)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23,
        ?24, ?25, ?26, ?27, ?28, ?29, ?30, ?31, ?32)`).bind(
      id, createdAt, v.firstName, v.lastName, v.businessName, v.email, v.phone, v.website || null, v.location, v.industry,
      v.contactMethod, JSON.stringify(v.platforms), JSON.stringify(v.goals), v.details || null, 1, CONSENT_TEXT,
      attr.ref || null, rep ? rep.id : null, attr.utm_source || null, attr.utm_medium || null, attr.utm_campaign || null,
      attr.utm_term || null, attr.utm_content || null,
      Object.keys(attr.clickIds).length ? JSON.stringify(attr.clickIds) : null,
      attr.last ? JSON.stringify(attr.last) : null,
      attr.referrer || null, attr.landingPage || null, attr.firstSeen || null, str(body.page, 300) || null,
      ipHash || null, str(request.headers.get('User-Agent'), 300) || null, country || null,
    ),
    env.DB.prepare('INSERT INTO lead_events (lead_id, type, detail) VALUES (?1, ?2, ?3)')
      .bind(id, 'created', JSON.stringify({ rep_ref: attr.ref || null, assigned_rep_id: rep ? rep.id : null })),
  ]);

  const lead = { id, createdAt, ...v, attribution: attr, rep: rep ? { id: rep.id, name: rep.name } : null };
  ctx.waitUntil(notify(env, lead, rep));

  return json({ ok: true, id }, 201, cors);
}

async function notify(env, lead, rep) {
  const tasks = [];
  if (env.RESEND_API_KEY && env.NOTIFY_FROM && env.NOTIFY_TO) {
    const to = String(env.NOTIFY_TO).split(',').map((s) => s.trim()).filter(Boolean);
    if (rep && rep.email) to.push(rep.email);
    tasks.push(sendEmail(env, to, lead));
  }
  if (env.NOTIFY_WEBHOOK_URL) tasks.push(sendWebhook(env, lead));
  if (!tasks.length) return;
  const results = await Promise.allSettled(tasks);
  const ok = results.some((r) => r.status === 'fulfilled' && r.value === true);
  results.forEach((r) => { if (r.status === 'rejected') console.error('Notification failed', r.reason); });
  try {
    if (ok) await env.DB.prepare('UPDATE leads SET notified_at = ?1 WHERE id = ?2').bind(new Date().toISOString(), lead.id).run();
    await env.DB.prepare('INSERT INTO lead_events (lead_id, type, detail) VALUES (?1, ?2, ?3)')
      .bind(lead.id, 'notified', JSON.stringify(results.map((r) => (r.status === 'fulfilled' ? r.value : String(r.reason))))).run();
  } catch (e) {
    console.error('Could not record notification', e);
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

async function sendEmail(env, to, lead) {
  const a = lead.attribution;
  const rows = [
    ['Reference', lead.id], ['Submitted', lead.createdAt],
    ['Name', `${lead.firstName} ${lead.lastName}`], ['Business', lead.businessName],
    ['Email', lead.email], ['Phone', lead.phone], ['Website', lead.website], ['Location', lead.location],
    ['Industry', lead.industry], ['Preferred contact', lead.contactMethod],
    ['Platforms', lead.platforms.join(', ')], ['Goals', lead.goals.join(', ')], ['Details', lead.details],
    ['Sales rep ref', a.ref ? `${a.ref}${lead.rep ? ` (${lead.rep.name})` : ' (no matching rep)'}` : ''],
    ['UTM', [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join(' / ')],
    ['Referrer', a.referrer], ['Landing page', a.landingPage],
  ].filter(([, val]) => val);
  const html = `<h2 style="font-family:Arial,sans-serif">New consultation request</h2><table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${
    rows.map(([k, val]) => `<tr><td style="padding:6px 12px 6px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:6px 0">${esc(val)}</td></tr>`).join('')
  }</table>`;
  const text = rows.map(([k, val]) => `${k}: ${val}`).join('\n');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.NOTIFY_FROM, to, reply_to: lead.email,
      subject: `New consultation request: ${lead.businessName} (${lead.id})`, html, text,
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
  return true;
}

async function sendWebhook(env, lead) {
  const payload = JSON.stringify({ event: 'lead.created', lead });
  const headers = { 'Content-Type': 'application/json' };
  if (env.NOTIFY_WEBHOOK_SECRET) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NOTIFY_WEBHOOK_SECRET),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
    headers['X-IIMG-Signature'] = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const res = await fetch(env.NOTIFY_WEBHOOK_URL, { method: 'POST', headers, body: payload });
  if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
  return true;
}

async function handleExport(request, env, url) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ ok: false, error: 'Unauthorized.' }, 401);
  const since = str(url.searchParams.get('since'), 40) || '1970-01-01';
  const rep = str(url.searchParams.get('rep'), 64);
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || 200, 1), 1000);
  const sql = `SELECT l.*, r.name AS rep_name FROM leads l LEFT JOIN sales_reps r ON r.id = l.assigned_rep_id
    WHERE l.created_at > ?1 ${rep ? 'AND l.rep_ref = ?3' : ''} ORDER BY l.created_at DESC LIMIT ?2`;
  const stmt = rep ? env.DB.prepare(sql).bind(since, limit, rep) : env.DB.prepare(sql).bind(since, limit);
  const { results } = await stmt.all();
  for (const r of results) delete r.ip_hash;
  return json({ ok: true, count: results.length, leads: results });
}
