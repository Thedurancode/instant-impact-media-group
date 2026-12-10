/*
 * Portfolio: renders entries from IIMG_CONFIG.portfolio, filters them, and plays
 * them in an accessible modal player.
 *
 * Entry `source` types:
 *   { "type": "file",    "src": "assets/video/x.mp4" }      uploaded / self-hosted file (or any https .mp4/.webm URL)
 *   { "type": "youtube", "id": "VIDEO_ID" }                  YouTube (privacy-enhanced embed)
 *   { "type": "vimeo",   "id": "123456789" }                 Vimeo
 * `format`: "vertical" (9:16), "square" (1:1) or "landscape" (16:9).
 * `demo: true` shows the "Demonstration example" badge. Set it to false only for real client work.
 */
(function () {
  'use strict';

  var CFG = window.IIMG_CONFIG || {};
  var ITEMS = (CFG.portfolio || []).filter(function (p) { return p && p.id && p.source; });
  var CATS = CFG.portfolioCategories || [];
  var IND = CFG.industries || [];
  var asset = function (p) { return window.IIMG && window.IIMG.asset ? window.IIMG.asset(p) : p; };

  function catLabel(key) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].key === key) return CATS[i].label;
    return key;
  }
  function indName(slug) {
    for (var i = 0; i < IND.length; i++) if (IND[i].slug === slug) return IND[i].short || IND[i].name;
    return '';
  }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';

  function posterFor(item) {
    if (item.poster) return asset(item.poster);
    if (item.source.type === 'youtube') return 'https://i.ytimg.com/vi/' + encodeURIComponent(item.source.id) + '/hqdefault.jpg';
    return '';
  }

  function card(item) {
    var format = /^(vertical|square|landscape)$/.test(item.format) ? item.format : 'landscape';
    var thumb = el('span', { 'class': 'work-thumb', 'data-format': format });
    var poster = posterFor(item);
    if (poster) thumb.appendChild(el('img', { src: poster, alt: '', loading: 'lazy', decoding: 'async' }));
    if (item.demo !== false) thumb.appendChild(el('span', { 'class': 'badge-demo', text: 'Demonstration example' }));
    thumb.appendChild(el('span', { 'class': 'play', html: PLAY_SVG }));

    var tags = el('ul', { 'class': 'tags' });
    var ind = indName(item.industry);
    if (ind) tags.appendChild(el('li', { text: ind }));
    (item.categories || []).slice(0, 2).forEach(function (c) { tags.appendChild(el('li', { text: catLabel(c) })); });
    tags.appendChild(el('li', { text: format.charAt(0).toUpperCase() + format.slice(1) }));

    var btn = el('button', {
      'class': 'work-card', type: 'button',
      'aria-label': 'Play ' + item.title + (item.demo !== false ? ' (demonstration example)' : '')
    }, [thumb]);
    btn.addEventListener('click', function () { openPlayer(item, btn); });

    var meta = el('div', { 'class': 'work-meta' }, [
      el('h3', { text: item.title }),
      item.summary ? el('p', { text: item.summary }) : null,
      tags
    ]);
    var li = el('li', { 'data-id': item.id }, [btn, meta]);
    li._item = item;
    return li;
  }

  /* ---------------- Player ---------------- */
  var dialog, frame, caption, lastTrigger;

  function buildDialog() {
    if (dialog) return;
    dialog = el('dialog', { 'class': 'player', 'aria-labelledby': 'player-title' });
    var close = el('button', { 'class': 'player-close', type: 'button', 'aria-label': 'Close video',
      html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none"/></svg>' });
    frame = el('div', { 'class': 'player-frame' });
    caption = el('div', { 'class': 'player-caption' });
    dialog.appendChild(el('div', { 'class': 'player-inner' }, [close, frame, caption]));
    document.body.appendChild(dialog);
    close.addEventListener('click', closePlayer);
    dialog.addEventListener('click', function (ev) { if (ev.target === dialog) closePlayer(); });
    dialog.addEventListener('close', function () {
      frame.innerHTML = '';
      if (lastTrigger) lastTrigger.focus();
    });
  }

  function openPlayer(item, trigger) {
    buildDialog();
    lastTrigger = trigger;
    var format = /^(vertical|square|landscape)$/.test(item.format) ? item.format : 'landscape';
    frame.setAttribute('data-format', format);
    frame.innerHTML = '';
    var s = item.source;
    var media;
    if (s.type === 'youtube' && /^[\w-]{6,20}$/.test(s.id || '')) {
      media = el('iframe', {
        src: 'https://www.youtube-nocookie.com/embed/' + s.id + '?autoplay=1&rel=0&playsinline=1',
        title: item.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: ''
      });
    } else if (s.type === 'vimeo' && /^\d+$/.test(String(s.id || ''))) {
      media = el('iframe', {
        src: 'https://player.vimeo.com/video/' + s.id + '?autoplay=1&dnt=1',
        title: item.title, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: ''
      });
    } else if (s.type === 'file' && s.src) {
      media = el('video', { controls: '', playsinline: '', preload: 'metadata', src: asset(s.src) });
      var poster = posterFor(item);
      if (poster) media.setAttribute('poster', poster);
      media.addEventListener('error', function () {
        frame.innerHTML = '<p class="empty-state" style="position:absolute;inset:0;display:grid;place-items:center;margin:0">This video could not be loaded. Please try again later.</p>';
      });
    }
    if (!media) return;
    frame.appendChild(media);
    caption.innerHTML = '';
    caption.appendChild(el('h2', { id: 'player-title', text: item.title }));
    if (item.demo !== false) caption.appendChild(el('p', { text: 'Demonstration example created with licensed stock imagery. Not actual client work.' }));
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    if (media.tagName === 'VIDEO') {
      var p = media.play();
      if (p && p.catch) p.catch(function () { /* user can press play */ });
    }
    if (window.IIMG && window.IIMG.track) window.IIMG.track('portfolio_play', { video_id: item.id, industry: item.industry || '' });
  }

  function closePlayer() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close(); else { dialog.removeAttribute('open'); frame.innerHTML = ''; }
  }

  /* ---------------- Teasers (home, industry pages) ---------------- */
  document.querySelectorAll('[data-portfolio-teaser]').forEach(function (list) {
    var limit = parseInt(list.getAttribute('data-limit'), 10) || 3;
    var industry = list.getAttribute('data-industry');
    var picks = [];
    if (industry) picks = ITEMS.filter(function (i) { return i.industry === industry; });
    if (picks.length < limit) {
      // Top up with other examples so every page shows a balanced set of formats.
      ITEMS.forEach(function (i) { if (picks.length < limit && picks.indexOf(i) === -1) picks.push(i); });
    }
    if (!industry) {
      // home: one of each format first
      var byFormat = {};
      ITEMS.forEach(function (i) { if (!byFormat[i.format]) byFormat[i.format] = i; });
      picks = ['vertical', 'landscape', 'square'].map(function (f) { return byFormat[f]; }).filter(Boolean);
      ITEMS.forEach(function (i) { if (picks.length < limit && picks.indexOf(i) === -1) picks.push(i); });
    }
    picks.slice(0, limit).forEach(function (i) { list.appendChild(card(i)); });
    if (!picks.length) list.appendChild(el('li', { 'class': 'empty-state', text: 'Portfolio examples are coming soon.' }));
  });

  /* ---------------- Full portfolio page ---------------- */
  var full = document.querySelector('[data-portfolio-full]');
  if (!full) return;

  var count = document.querySelector('[data-portfolio-count]');
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter-cat]'));
  var select = document.getElementById('industry-filter');
  var state = { cat: 'all', ind: 'all' };

  var qCat = window.IIMG && window.IIMG.param ? window.IIMG.param('category') : '';
  var qInd = window.IIMG && window.IIMG.param ? window.IIMG.param('industry') : '';
  if (qCat && chips.some(function (c) { return c.getAttribute('data-filter-cat') === qCat; })) state.cat = qCat;
  if (qInd && select && select.querySelector('option[value="' + qInd.replace(/[^a-z0-9-]/g, '') + '"]')) state.ind = qInd;

  var cards = ITEMS.map(card);
  cards.forEach(function (c) { full.appendChild(c); });
  var empty = el('li', { 'class': 'empty-state', hidden: '' });
  empty.innerHTML = 'No examples match these filters yet. <button class="chip" type="button" data-reset>Show all videos</button>';
  full.appendChild(empty);
  empty.querySelector('[data-reset]').addEventListener('click', function () {
    state.cat = 'all'; state.ind = 'all'; apply(true);
  });

  function apply(push) {
    var shown = 0;
    cards.forEach(function (li) {
      var it = li._item;
      var okCat = state.cat === 'all' || (it.categories || []).indexOf(state.cat) !== -1;
      var okInd = state.ind === 'all' || it.industry === state.ind;
      li.hidden = !(okCat && okInd);
      if (!li.hidden) shown += 1;
    });
    empty.hidden = shown !== 0;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter-cat') === state.cat)); });
    if (select) select.value = state.ind;
    if (count) count.textContent = shown + (shown === 1 ? ' video' : ' videos') + ' shown';
    if (push && window.history && history.replaceState) {
      var u = new URL(location.href);
      if (state.cat === 'all') u.searchParams.delete('category'); else u.searchParams.set('category', state.cat);
      if (state.ind === 'all') u.searchParams.delete('industry'); else u.searchParams.set('industry', state.ind);
      history.replaceState(null, '', u.toString());
    }
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () { state.cat = c.getAttribute('data-filter-cat'); apply(true); });
  });
  if (select) select.addEventListener('change', function () { state.ind = select.value; apply(true); });
  apply(false);

  var deep = window.IIMG && window.IIMG.param ? window.IIMG.param('video') : '';
  if (deep) {
    for (var i = 0; i < cards.length; i++) {
      if (cards[i]._item.id === deep) { openPlayer(cards[i]._item, cards[i].querySelector('button')); break; }
    }
  }
})();
