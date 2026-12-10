/*
 * Free consultation form.
 *
 * Validates in the browser, then POSTs JSON to IIMG_CONFIG.form.endpoint (the
 * Cloudflare Worker in /worker). The confirmation only appears after the server
 * confirms the lead was saved. While no endpoint is configured, the form says so
 * plainly and never pretends to send.
 */
(function () {
  'use strict';

  var CFG = window.IIMG_CONFIG || {};
  var FORM_CFG = CFG.form || {};
  var ENDPOINT = (FORM_CFG.endpoint || '').trim();
  var SITE_KEY = (FORM_CFG.turnstileSiteKey || '').trim();
  var form = document.getElementById('consultation-form');
  var status = document.querySelector('[data-form-status]');
  if (!form || !status) return;

  var submitBtn = form.querySelector('button[type="submit"]');
  var connected = /^https:\/\/[^\s]+$/i.test(ENDPOINT) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(ENDPOINT);
  var contact = CFG.contact || {};

  function contactLine() {
    var bits = [];
    if (contact.phone) bits.push('call <a href="tel:' + encodeURIComponent(contact.phone.replace(/[^\d+]/g, '')) + '">' + escapeHtml(contact.phone) + '</a>');
    if (contact.email) bits.push('email <a href="mailto:' + encodeURIComponent(contact.email) + '">' + escapeHtml(contact.email) + '</a>');
    return bits.length ? ' In the meantime, you can ' + bits.join(' or ') + '.' : '';
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }
  function showStatus(kind, html, focus) {
    status.innerHTML = '<div class="notice notice-' + kind + '" role="' + (kind === 'error' ? 'alert' : 'status') + '" tabindex="-1">' + html + '</div>';
    if (focus) status.firstChild.focus();
  }

  if (!connected) {
    var banner = document.createElement('div');
    banner.className = 'notice notice-warn';
    banner.setAttribute('data-not-connected', '');
    status.parentNode.insertBefore(banner, status);
    banner.innerHTML = ('<p><strong>Online requests are not connected yet.</strong> This form is not sending submissions at the moment, so nothing you enter here will reach our team.' + contactLine() + '</p>');
  }

  /* Prefill industry when arriving from an industry page */
  var pre = window.IIMG && window.IIMG.param ? window.IIMG.param('industry') : '';
  var indSel = form.querySelector('#industry');
  if (pre && indSel && indSel.querySelector('option[value="' + pre.replace(/[^a-z0-9-]/g, '') + '"]')) indSel.value = pre;

  /* ---------------- Turnstile (only when a site key is configured) ---------------- */
  var turnstileWidget = null;
  var tsBox = form.querySelector('[data-turnstile]');
  if (SITE_KEY && tsBox && connected) {
    tsBox.hidden = false;
    window.iimgTurnstileReady = function () {
      if (!window.turnstile) return;
      turnstileWidget = window.turnstile.render(tsBox, { sitekey: SITE_KEY, theme: 'dark', action: 'consultation' });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=iimgTurnstileReady&render=explicit';
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
  }

  /* ---------------- Validation ---------------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function val(name) {
    var f = form.elements[name];
    return f && typeof f.value === 'string' ? f.value.trim() : '';
  }
  function checked(name) {
    return Array.prototype.slice.call(form.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }
  function phoneDigits(v) { return v.replace(/\D/g, ''); }
  function normalizeUrl(v) {
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    try {
      var u = new URL(v);
      if (!/\./.test(u.hostname)) return null;
      return u.toString();
    } catch (e) { return null; }
  }

  function setError(id, msg) {
    var err = document.getElementById(id + '-error');
    if (err) err.textContent = msg || '';
    var input = form.querySelector('#' + id);
    var group = form.querySelector('#' + id + '-group');
    if (input) {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    if (group) group.classList.toggle('group-invalid', !!msg);
  }

  function validate() {
    var errors = [];
    function req(id, label) {
      if (!val(id)) { setError(id, 'Enter your ' + label + '.'); errors.push(id); return false; }
      setError(id, ''); return true;
    }
    req('firstName', 'first name');
    req('lastName', 'last name');
    req('businessName', 'business name');
    if (req('email', 'business email') && !EMAIL_RE.test(val('email'))) {
      setError('email', 'Enter a valid email address, like name@yourbusiness.com.'); errors.push('email');
    }
    if (req('phone', 'phone number')) {
      var d = phoneDigits(val('phone'));
      if (d.length < 10 || d.length > 15) { setError('phone', 'Enter a valid phone number, including area code.'); errors.push('phone'); }
    }
    var site = val('website');
    if (site && normalizeUrl(site) === null) { setError('website', 'Enter a valid website address, like yourbusiness.com.'); errors.push('website'); }
    else setError('website', '');
    req('location', 'business location');
    if (!val('industry')) { setError('industry', 'Select your industry.'); errors.push('industry'); } else setError('industry', '');
    if (!checked('contactMethod').length) { setError('contactMethod', 'Choose how you would like us to contact you.'); errors.push('contactMethod'); }
    else setError('contactMethod', '');
    if (!checked('goals').length) { setError('goals', 'Select at least one marketing goal.'); errors.push('goals'); }
    else setError('goals', '');
    if (!form.elements.consent.checked) { setError('consent', 'Please agree to be contacted so we can respond to your request.'); errors.push('consent'); }
    else setError('consent', '');
    return errors;
  }

  // Clear a field's error as soon as it is fixed.
  form.addEventListener('input', function (ev) {
    var t = ev.target;
    var id = t.type === 'checkbox' || t.type === 'radio' ? t.name : t.id;
    var err = document.getElementById(id + '-error');
    if (err && err.textContent) setError(id, '');
  });
  form.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.name === 'goals' || t.name === 'contactMethod' || t.id === 'consent' || t.id === 'industry') setError(t.name === 'goals' || t.name === 'contactMethod' ? t.name : t.id, '');
  });

  function focusFirst(id) {
    var target = form.querySelector('#' + id) || form.querySelector('#' + id + '-group input');
    if (target) target.focus();
  }

  /* ---------------- Submit ---------------- */
  var sending = false;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (sending) return;
    var errors = validate();
    if (errors.length) {
      showStatus('error', '<p><strong>Please fix ' + (errors.length === 1 ? 'the highlighted field' : 'the ' + errors.length + ' highlighted fields') + '.</strong></p>');
      focusFirst(errors[0]);
      return;
    }
    if (!connected) {
      showStatus('warn', '<p><strong>Your request was not sent.</strong> Online consultation requests are not connected yet, so this form cannot deliver your information to our team right now.' + contactLine() + '</p>', true);
      return;
    }
    var token = '';
    if (SITE_KEY) {
      token = window.turnstile && turnstileWidget !== null ? window.turnstile.getResponse(turnstileWidget) : '';
      if (!token) {
        showStatus('error', '<p><strong>Please complete the verification check</strong> above the submit button, then send your request again.</p>', true);
        return;
      }
    }

    var attr = window.IIMG_ATTR ? window.IIMG_ATTR.get() : {};
    var payload = {
      firstName: val('firstName'),
      lastName: val('lastName'),
      businessName: val('businessName'),
      email: val('email'),
      phone: val('phone'),
      website: normalizeUrl(val('website')) || '',
      location: val('location'),
      industry: val('industry'),
      contactMethod: checked('contactMethod')[0] || '',
      platforms: checked('platforms'),
      goals: checked('goals'),
      details: val('details'),
      consent: true,
      company_fax: form.elements.company_fax ? form.elements.company_fax.value : '',
      turnstileToken: token,
      attribution: attr,
      page: location.href.split('#')[0]
    };

    sending = true;
    submitBtn.disabled = true;
    var label = submitBtn.textContent;
    submitBtn.textContent = 'Sending your request…';
    showStatus('warn', '<p>Sending your request…</p>');

    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined,
      credentials: 'omit'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) { return { res: res, body: body }; });
    }).then(function (r) {
      clearTimeout(timer);
      if (r.res.ok && r.body && r.body.ok === true && r.body.id) {
        success(r.body);
        return;
      }
      if (r.body && r.body.fields) {
        Object.keys(r.body.fields).forEach(function (k) { setError(k, r.body.fields[k]); });
      }
      var msg = (r.body && r.body.error) ? escapeHtml(r.body.error) : 'Our server could not save your request.';
      fail('<p><strong>Your request was not sent.</strong> ' + msg + ' Please check your details and try again.' + contactLine() + '</p>');
      if (SITE_KEY && window.turnstile && turnstileWidget !== null) window.turnstile.reset(turnstileWidget);
    }).catch(function (err) {
      clearTimeout(timer);
      var timeout = err && err.name === 'AbortError';
      fail('<p><strong>Your request was not sent.</strong> ' + (timeout ? 'The server took too long to respond.' : 'We could not reach our server. Check your internet connection.') + ' Your details are still filled in, so you can try again.' + contactLine() + '</p>');
    });

    function fail(html) {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.textContent = label;
      showStatus('error', html, true);
    }
  });

  function success(body) {
    var card = form.closest('.form-card');
    var first = escapeHtml(val('firstName'));
    card.innerHTML =
      '<div class="confirmation" role="status" tabindex="-1">' +
      '<span class="streaks" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<h2 class="h2">Thank you, ' + first + '. Your request is in.</h2>' +
      '<p class="lede">A marketing representative will contact you using your preferred contact method to schedule your free consultation.</p>' +
      '<p class="muted small">Reference: ' + escapeHtml(String(body.id)) + '</p>' +
      '<div class="btn-row mt-l"><a class="btn btn-secondary" href="' + (window.IIMG ? window.IIMG.root : '../') + 'work/">View Our Work</a></div>' +
      '</div>';
    status.innerHTML = '';
    card.firstChild.focus();
    if (window.IIMG && window.IIMG.track) window.IIMG.track('generate_lead', { form: 'consultation', lead_id: String(body.id) });
  }
})();
