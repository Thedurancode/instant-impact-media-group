/* Instant Impact Media Group: shared page behaviour. */
(function () {
  'use strict';

  var CFG = window.IIMG_CONFIG || {};
  var root = document.documentElement.getAttribute('data-root') || '';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.IIMG = window.IIMG || {};
  window.IIMG.root = root;
  window.IIMG.asset = function (p) {
    if (!p) return '';
    if (/^(https?:)?\/\//.test(p) || p.charAt(0) === '/') return p;
    return root + p;
  };

  function isHttpUrl(v) {
    return typeof v === 'string' && /^https?:\/\/[^\s]+$/i.test(v.trim());
  }

  /* ---------------- Analytics (only loads when IDs are configured) ---------------- */
  var A = CFG.analytics || {};
  window.dataLayer = window.dataLayer || [];
  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }
  if (A.gtmContainerId && /^GTM-[A-Z0-9]+$/.test(A.gtmContainerId)) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript('https://www.googletagmanager.com/gtm.js?id=' + A.gtmContainerId);
  }
  if (A.ga4MeasurementId && /^G-[A-Z0-9]+$/.test(A.ga4MeasurementId)) {
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', A.ga4MeasurementId);
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + A.ga4MeasurementId);
  }
  if (A.metaPixelId && /^\d+$/.test(A.metaPixelId)) {
    /* Standard Meta Pixel bootstrap */
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', A.metaPixelId);
    window.fbq('track', 'PageView');
  }

  /** Track an event in every configured tool. Safe to call when nothing is configured. */
  window.IIMG.track = function (name, params) {
    params = params || {};
    try {
      var attr = window.IIMG_ATTR ? window.IIMG_ATTR.get() : {};
      if (attr.ref && !params.rep_ref) params.rep_ref = attr.ref;
      window.dataLayer.push(Object.assign({ event: name }, params));
      if (typeof window.gtag === 'function' && A.ga4MeasurementId) window.gtag('event', name, params);
      if (typeof window.fbq === 'function' && A.metaPixelId) {
        if (name === 'generate_lead') window.fbq('track', 'Lead', params);
        else window.fbq('trackCustom', name, params);
      }
    } catch (e) { /* never break the page for analytics */ }
  };

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-cta]');
    if (el) window.IIMG.track('cta_click', { cta: el.getAttribute('data-cta'), page: location.pathname });
  });

  /* ---------------- Mobile navigation ---------------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    var mq = window.matchMedia('(max-width: 1099px)');
    function setOpen(open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
      if (window.IIMG.renderStickyCta) window.IIMG.renderStickyCta();
      var mainEl = document.getElementById('main');
      var foot = document.querySelector('.site-footer');
      [mainEl, foot].forEach(function (n) { if (n) { if (open) n.setAttribute('inert', ''); else n.removeAttribute('inert'); } });
      if (open) {
        var first = nav.querySelector('a');
        if (first) first.focus({ preventScroll: true });
      } else if (returnFocus) {
        toggle.focus();
      }
    }
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, true);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab' || !mq.matches || toggle.getAttribute('aria-expanded') !== 'true') return;
      var links = nav.querySelectorAll('a');
      var first = links[0], last = links[links.length - 1];
      if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); toggle.focus(); }
      else if (ev.shiftKey && document.activeElement === toggle) { ev.preventDefault(); last.focus(); }
      else if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); toggle.focus(); }
    });
    nav.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) setOpen(false);
    });
    (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () {
      if (!mq.matches) setOpen(false);
    });
  }

  /* ---------------- Config-driven footer links ---------------- */
  var social = CFG.social || {};
  var anySocial = false;
  document.querySelectorAll('[data-social]').forEach(function (li) {
    var url = social[li.getAttribute('data-social')];
    if (isHttpUrl(url)) {
      li.querySelector('a').href = url.trim();
      li.hidden = false;
      anySocial = true;
    }
  });
  var socialBlock = document.querySelector('[data-config-block="social"]');
  if (socialBlock && anySocial) socialBlock.hidden = false;

  var links = CFG.links || {};
  document.querySelectorAll('[data-link]').forEach(function (li) {
    var url = links[li.getAttribute('data-link')];
    if (isHttpUrl(url)) {
      li.querySelector('a').href = url.trim();
      li.hidden = false;
    }
  });

  /* ---------------- Hero media (video only on capable connections) ---------------- */
  function canPlayRichMedia() {
    if (reduceMotion) return false;
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (c && (c.saveData || /(^|-)2g$|^3g$/.test(c.effectiveType || ''))) return false;
    return true;
  }
  var isWide = function () { return window.matchMedia('(min-width: 800px)').matches; };

  function startVideo(video, src) {
    if (!video || !src) return;
    video.src = src;
    var p = video.play();
    video.addEventListener('playing', function () { video.classList.add('is-playing'); }, { once: true });
    if (p && p.catch) p.catch(function () { /* autoplay blocked: poster stays */ });
  }

  window.addEventListener('load', function () {
    if (!canPlayRichMedia()) return;
    var hv = document.querySelector('[data-hero-video]');
    if (hv) startVideo(hv, (!isWide() && hv.getAttribute('data-hero-video-tall')) || hv.getAttribute('data-hero-video'));
    var pv = document.querySelector('[data-phone-video]');
    if (pv && isWide()) {
      pv.style.position = 'absolute';
      pv.style.inset = '0';
      startVideo(pv, pv.getAttribute('data-phone-video'));
    }
  });

  /* ---------------- Pillar icons draw in once (CSS transition) ---------------- */
  var pillars = document.querySelector('[data-pillars]');
  if (pillars && !reduceMotion && 'IntersectionObserver' in window) {
    pillars.classList.add('will-draw');
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { pillars.classList.add('is-drawn'); pio.disconnect(); }
      });
    }, { threshold: 0.3 });
    pio.observe(pillars);
  }

  /* ---------------- Swipe rails: a thin progress meter under each ---------------- */
  function initRail(rail) {
    if (rail._meter) return;
    var meter = document.createElement('div');
    meter.className = 'rail-meter';
    meter.setAttribute('aria-hidden', 'true');
    meter.appendChild(document.createElement('i'));
    rail.parentNode.insertBefore(meter, rail.nextSibling);
    rail._meter = meter;
    var ticking = false;
    function update() {
      ticking = false;
      var max = rail.scrollWidth - rail.clientWidth;
      var size = rail.scrollWidth ? rail.clientWidth / rail.scrollWidth : 1;
      meter.style.visibility = max > 4 ? 'visible' : 'hidden';
      var w = meter.clientWidth;
      meter.style.setProperty('--rail-size', (size * 100).toFixed(2) + '%');
      meter.style.setProperty('--rail-x', (max > 0 ? (rail.scrollLeft / max) * (w - w * size) : 0).toFixed(1) + 'px');
    }
    rail.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(rail);
    if ('MutationObserver' in window) new MutationObserver(update).observe(rail, { childList: true });
    update();
  }
  document.querySelectorAll('[data-rail]').forEach(initRail);

  /* ---------------- Sticky consultation bar (phones) ----------------
     Appears once the page's opening section has scrolled away; steps aside whenever a
     consultation call to action, the footer or a form is already on screen. */
  var bar = document.querySelector('[data-sticky-cta]');
  if (bar && 'IntersectionObserver' in window) {
    var heroEl = document.querySelector('main > section');
    var heroGone = false;
    var blockers = new Set();
    function render() {
      var show = heroGone && blockers.size === 0 && !document.body.classList.contains('nav-open');
      bar.classList.toggle('is-visible', show);
      if (show) bar.removeAttribute('inert'); else bar.setAttribute('inert', '');
    }
    if (heroEl) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { heroGone = !en.isIntersecting; });
        render();
      }, { rootMargin: '-35% 0px 0px 0px' }).observe(heroEl);
    } else { heroGone = true; }
    var bio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) blockers.add(en.target); else blockers.delete(en.target);
      });
      render();
    });
    document.querySelectorAll('.cta-band, .site-footer, form, .inline-cta').forEach(function (n) { bio.observe(n); });
    window.IIMG.renderStickyCta = render;
  }

  /* Prefill industry on the consultation form when arriving from an industry page */
  window.IIMG.param = function (name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; }
  };
})();
