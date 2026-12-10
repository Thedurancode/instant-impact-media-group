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
      if (open) {
        var first = nav.querySelector('a');
        if (first) first.focus();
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
    nav.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab' || !mq.matches || toggle.getAttribute('aria-expanded') !== 'true') return;
      var links = nav.querySelectorAll('a');
      var last = links[links.length - 1];
      if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); toggle.focus(); }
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
    return window.matchMedia('(min-width: 1000px)').matches;
  }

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
    if (hv) startVideo(hv, hv.getAttribute('data-hero-video'));
    var pv = document.querySelector('[data-phone-video]');
    if (pv) {
      pv.style.position = 'absolute';
      pv.style.inset = '0';
      startVideo(pv, pv.getAttribute('data-phone-video'));
    }
  });

  /* ---------------- Motion: a few deliberate moments ---------------- */
  function withMotion(fn) {
    if (reduceMotion) return;
    if (window.Motion) { fn(window.Motion); return; }
    var tries = 0;
    var t = setInterval(function () {
      tries += 1;
      if (window.Motion) { clearInterval(t); fn(window.Motion); }
      else if (tries > 40) { clearInterval(t); document.documentElement.classList.add('motion-failed'); }
    }, 50);
  }

  withMotion(function (M) {
    var animate = M.animate;
    var stagger = M.stagger;
    var inView = M.inView;

    // 1. Hero entrance
    var reveal = document.querySelectorAll('.hero [data-reveal]');
    if (reveal.length) {
      animate(reveal, { opacity: [0, 1], transform: ['translateY(18px)', 'translateY(0)'] },
        { duration: 0.7, delay: stagger(0.09), easing: [0.2, 0.7, 0.2, 1] });
    }

    // 2. Publishing queue: rows flip from Scheduled to Published, one platform at a time.
    var rows = document.querySelectorAll('.queue li');
    if (rows.length && window.matchMedia('(min-width: 1000px)').matches) {
      rows.forEach(function (li) {
        li.classList.remove('is-published');
        li.querySelector('[data-state]').textContent = 'Scheduled';
      });
      animate('.console', { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0)'] }, { duration: 0.8, delay: 0.25 });
      rows.forEach(function (li, i) {
        setTimeout(function () {
          li.classList.add('is-published');
          li.querySelector('[data-state]').textContent = 'Published';
          animate(li, { backgroundColor: ['rgba(245,184,46,0.16)', 'rgba(245,184,46,0)'] }, { duration: 0.9 });
        }, 1300 + i * 420);
      });
    }

    // 3. Pillar icons draw in when the section scrolls into view (CSS transition).
    var pillars = document.querySelector('[data-pillars]');
    if (pillars && 'IntersectionObserver' in window) {
      pillars.classList.add('will-draw');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { pillars.classList.add('is-drawn'); io.disconnect(); }
        });
      }, { threshold: 0.3 });
      io.observe(pillars);
    }
  });

  /* Prefill industry on the consultation form when arriving from an industry page */
  window.IIMG.param = function (name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; }
  };
})();
