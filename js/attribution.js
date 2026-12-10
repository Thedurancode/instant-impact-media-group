/*
 * Referral + campaign attribution.
 *
 * Runs on every page. Captures ?ref= (sales representative id), UTM parameters
 * and ad click ids, and keeps them for `attribution.days` (default 90) so a
 * consultation request submitted later, from any page, is credited correctly.
 *
 * - First touch wins for the representative ref and first UTM set (stored once,
 *   kept until it expires).
 * - Last touch UTM / referrer is also kept, for reporting.
 * - If storage is blocked, the ref is carried in internal links instead.
 *
 * Public API: window.IIMG_ATTR.get() -> attribution payload for the form.
 */
(function () {
  'use strict';

  var KEY = 'iimg_attribution_v1';
  var cfg = (window.IIMG_CONFIG && window.IIMG_CONFIG.attribution) || {};
  var DAYS = Number(cfg.days) > 0 ? Number(cfg.days) : 90;
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var CLICK = ['gclid', 'fbclid', 'msclkid', 'ttclid'];
  var REF_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

  function clean(v, max) {
    if (v == null) return '';
    return String(v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max || 200);
  }

  function storage() {
    try {
      var k = '__iimg_t';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }

  var store = storage();
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }

  function read() {
    if (!store) return null;
    try {
      var data = JSON.parse(store.getItem(KEY) || 'null');
      if (!data || !data.expires || Date.now() > data.expires) {
        store.removeItem(KEY);
        return null;
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function write(data) {
    if (!store) return;
    try { store.setItem(KEY, JSON.stringify(data)); } catch (e) { /* quota / private mode */ }
  }

  function externalReferrer() {
    var r = document.referrer;
    if (!r) return '';
    try {
      var u = new URL(r);
      if (u.host === window.location.host) return '';
      return clean(u.origin + u.pathname, 300);
    } catch (e) {
      return '';
    }
  }

  var now = Date.now();
  var incomingRef = params ? clean(params.get('ref') || params.get('rep'), 64) : '';
  if (incomingRef && !REF_RE.test(incomingRef)) incomingRef = '';

  var incomingUtm = {};
  var incomingClick = {};
  var hasUtm = false;
  if (params) {
    UTM.forEach(function (k) {
      var v = clean(params.get(k), 150);
      if (v) { incomingUtm[k] = v; hasUtm = true; }
    });
    CLICK.forEach(function (k) {
      var v = clean(params.get(k), 255);
      if (v) incomingClick[k] = v;
    });
  }
  var ref = externalReferrer();

  var data = read();
  if (!data) {
    data = {
      ref: '',
      refAt: '',
      firstUtm: {},
      clickIds: {},
      firstReferrer: ref,
      landingPage: clean(window.location.pathname + window.location.search, 300),
      firstSeen: new Date(now).toISOString(),
      expires: now + DAYS * 864e5
    };
  }
  // First touch: keep the earliest representative ref until it expires.
  if (incomingRef && !data.ref) {
    data.ref = incomingRef;
    data.refAt = new Date(now).toISOString();
  }
  if (hasUtm && !Object.keys(data.firstUtm || {}).length) data.firstUtm = incomingUtm;
  Object.keys(incomingClick).forEach(function (k) {
    data.clickIds = data.clickIds || {};
    if (!data.clickIds[k]) data.clickIds[k] = incomingClick[k];
  });
  if (hasUtm || ref) {
    data.last = { utm: hasUtm ? incomingUtm : {}, referrer: ref, at: new Date(now).toISOString() };
  }
  write(data);

  // Storage blocked: keep the ref alive by carrying it through internal links.
  var memoryRef = data.ref;
  if (!store && memoryRef) {
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      try {
        var u = new URL(a.href, window.location.href);
        if (u.host !== window.location.host || u.searchParams.has('ref')) return;
        u.searchParams.set('ref', memoryRef);
        a.href = u.toString();
      } catch (e) { /* ignore */ }
    }, true);
  }

  window.IIMG_ATTR = {
    get: function () {
      var d = read() || data;
      return {
        ref: d.ref || '',
        refCapturedAt: d.refAt || '',
        utm: d.firstUtm || {},
        lastTouch: d.last || null,
        clickIds: d.clickIds || {},
        referrer: d.firstReferrer || '',
        landingPage: d.landingPage || '',
        firstSeen: d.firstSeen || ''
      };
    }
  };
})();
