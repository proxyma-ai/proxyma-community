/* Proxyma documentation - search, for a document built with `search` (doc-page.mjs). No dependencies,
   no network: the index is the JSON doc-page.mjs writes into the page, one entry per h2, h3 and h4.

   Typing in the box replaces the contents with what matches, best first: every word typed has to be
   found, in the title or the text; a title that starts with the words comes first, then one that
   holds them, then text alone. "/" (or Ctrl+K) puts the cursor in the box from anywhere; the arrows
   move through the results and Enter opens one; Escape empties the box and brings the contents back.

   Without this script the box is not shown (doc-search.css hides it until `data-search-ready`). */
(function () {
  'use strict';

  var input = document.getElementById('doc-search');
  var box = document.getElementById('doc-results');
  var data = document.getElementById('doc-search-index');
  if (!input || !box || !data) return;
  var index;
  try { index = JSON.parse(data.textContent); } catch (e) { return; }
  var nav = document.querySelector('.toc nav');
  var tools = document.querySelector('.toc-tools');
  var intro = document.querySelector('.toc-intro');
  document.documentElement.setAttribute('data-search-ready', '');

  // Accents and case do not matter: "Viet" finds "Viet" however it is written.
  function fold(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  index.forEach(function (e) { e.ft = fold(e.t); e.fx = fold(e.x); e.fp = fold(e.p); });

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // The words found, marked; the rest escaped. Matching is on the folded text, whose length is the
  // text's own for everything but a combining accent - close enough to mark the right letters.
  function mark(text, words) {
    var f = fold(text);
    if (f.length !== text.length) return esc(text);
    var hits = [];
    words.forEach(function (w) {
      var at = 0, i;
      while (w && (i = f.indexOf(w, at)) >= 0) { hits.push([i, i + w.length]); at = i + w.length; }
    });
    if (!hits.length) return esc(text);
    hits.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', pos = 0;
    hits.forEach(function (h) {
      if (h[0] < pos) return;
      out += esc(text.slice(pos, h[0])) + '<mark>' + esc(text.slice(h[0], h[1])) + '</mark>';
      pos = h[1];
    });
    return out + esc(text.slice(pos));
  }

  // The part of the text around the first word found, about 140 characters.
  function snippet(e, words) {
    var i = -1;
    for (var k = 0; k < words.length && i < 0; k++) i = e.fx.indexOf(words[k]);
    if (i < 0) return e.x.slice(0, 140) + (e.x.length > 140 ? '...' : '');
    var from = Math.max(0, i - 50);
    var cut = e.x.slice(from, from + 150);
    return (from > 0 ? '...' : '') + cut + (from + 150 < e.x.length ? '...' : '');
  }

  function score(e, q, words) {
    var s = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var inTitle = e.ft.indexOf(w) >= 0;
      if (!inTitle && e.fx.indexOf(w) < 0 && e.fp.indexOf(w) < 0) return 0;
      s += inTitle ? 10 : 1;
    }
    if (e.ft === q) s += 100;
    else if (e.ft.indexOf(q) === 0) s += 50;
    else if (e.ft.indexOf(q) >= 0) s += 25;
    // A section before a detail of it, on a tie.
    return s + (4 - e.l) * 0.5;
  }

  var shown = [];
  var active = -1;

  function setActive(i) {
    var rows = box.querySelectorAll('.doc-result');
    if (active >= 0 && rows[active]) rows[active].classList.remove('is-active');
    active = i;
    if (active >= 0 && rows[active]) {
      rows[active].classList.add('is-active');
      rows[active].scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', rows[active].id);
    } else input.removeAttribute('aria-activedescendant');
  }

  function render() {
    var q = fold(input.value.trim());
    var searching = q.length > 0;
    box.hidden = !searching;
    if (nav) nav.hidden = searching;
    if (tools) tools.hidden = searching;
    if (intro) intro.hidden = searching;
    if (!searching) { shown = []; active = -1; box.innerHTML = ''; return; }
    var words = q.split(/\s+/).filter(Boolean);
    shown = index.map(function (e) { return { e: e, s: score(e, q, words) }; })
      .filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 40)
      .map(function (r) { return r.e; });
    if (!shown.length) {
      box.innerHTML = '<p class="doc-results-none">Nothing found for <strong>' + esc(input.value.trim()) + '</strong>.</p>';
      active = -1;
      return;
    }
    box.innerHTML = '<p class="doc-results-count">' + (shown.length === 40 ? 'The first 40 results' : shown.length + (shown.length === 1 ? ' result' : ' results')) + '</p>' +
      '<ol role="listbox" aria-label="Results">' + shown.map(function (e, i) {
        return '<li role="option" id="doc-result-' + i + '" class="doc-result"><a href="#' + encodeURIComponent(e.id) + '">' +
          '<span class="doc-result-title">' + mark(e.t, words) + '</span>' +
          (e.p ? '<span class="doc-result-path">' + esc(e.p) + '</span>' : '') +
          '<span class="doc-result-text">' + mark(snippet(e, words), words) + '</span></a></li>';
      }).join('') + '</ol>';
    active = -1;
    setActive(0);
  }

  function open(i) {
    var e = shown[i];
    if (!e) return;
    var el = document.getElementById(e.id);
    if (!el) return;
    if (history.pushState) history.pushState(null, '', '#' + e.id);
    // Far away it goes there at once; smooth scrolling through the whole document takes seconds.
    el.scrollIntoView({ behavior: Math.abs(el.getBoundingClientRect().top) > window.innerHeight * 2 ? 'instant' : 'smooth', block: 'start' });
    setActive(i);
  }

  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) setActive((active + 1) % shown.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) setActive((active - 1 + shown.length) % shown.length); }
    else if (e.key === 'Enter') { e.preventDefault(); open(active < 0 ? 0 : active); }
    else if (e.key === 'Escape') { e.preventDefault(); input.value = ''; render(); }
  });
  box.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    var li = a.closest('.doc-result');
    open(Array.prototype.indexOf.call(box.querySelectorAll('.doc-result'), li));
  });
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey) return;
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName || '') ||
      (document.activeElement && document.activeElement.isContentEditable);
    if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });
})();
