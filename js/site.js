// Surprise Blotter: routing, rendering of data/content.json, filters and forms.
// The content format is described in README.md.
(function () {
  'use strict';

  var VIEWS = ['home', 'city-hall', 'blotter', 'events', 'about', 'privacy'];
  var CATEGORY_LABELS = { police: 'Police', traffic: 'Traffic', weather: 'Weather', community: 'Community', civic: 'City' };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function $(id) { return document.getElementById(id); }

  // ---------- Routing ----------
  function route() {
    var h = (location.hash || '#home').slice(1);
    if (VIEWS.indexOf(h) < 0) h = 'home';
    VIEWS.forEach(function (v) { $('v-' + v).classList.toggle('on', v === h); });
    document.querySelectorAll('.tabs a').forEach(function (a) {
      if (a.dataset.v === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();

  // ---------- Text helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // Escapes everything, then turns [text](https://...) into a link. No other markup is allowed in content.
  function rich(s) {
    return esc(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  }
  function parts(iso) { var p = String(iso).split('-'); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; }
  function shortDate(iso) { var p = parts(iso); return MONTHS[p.m] + ' ' + p.d; }            // Dec 22
  function longDate(iso) { var p = parts(iso); return MONTHS[p.m] + ' ' + p.d + ', ' + p.y; } // Dec 22, 2026
  function dayDate(iso) {                                                                    // Tue, Jan 5
    var p = parts(iso);
    return DAYS[new Date(Date.UTC(p.y, p.m, p.d)).getUTCDay()] + ', ' + MONTHS[p.m] + ' ' + p.d;
  }
  function link(src) { return '<a href="' + esc(src.url) + '">' + esc(src.name) + '</a>'; }

  // ---------- Item templates ----------
  function blotterItem(it, isArchive) {
    var label = it.label || CATEGORY_LABELS[it.category] || it.category;
    var extra = '';
    if (it.unknown) extra = '<p class="unk"><b>Still unknown:</b> ' + rich(it.unknown) + '</p>';
    else if (it.help) extra = '<p class="unk"><b>You can help:</b> ' + rich(it.help) + '</p>';
    return '<article class="item" data-c="' + esc(it.category) + '" data-d="' + esc(it.date) + '">' +
      '<div class="meta"><span class="cat ' + esc(it.category) + '">' + esc(label) + '</span>' +
      '<time datetime="' + esc(it.date) + '">' + longDate(it.date) + '</time>' +
      '<span class="status">' + esc(it.status) + '</span>' +
      (isArchive ? '' : '<span class="new">New</span>') + '</div>' +
      '<h3>' + esc(it.title) + '</h3>' +
      '<p>' + rich(it.summary) + '</p>' + extra +
      '<div class="src">Source: ' + link(it.source) + '</div></article>';
  }
  function cityHallItem(it) {
    return '<article class="rc" data-d="' + esc(it.date) + '">' +
      '<div class="k">' + esc(it.topic) + ' <span class="new">New</span></div>' +
      (it.big ? '<div class="big">' + esc(it.big) + '</div>' : '') +
      '<h3>' + esc(it.title) + '</h3><p>' + rich(it.summary) + '</p>' +
      '<div class="src">' + esc(it.posted) + ' · ' + it.sources.map(link).join(' · ') + '</div></article>';
  }
  function agendaBox(a) {
    return '<div class="jan1' + (a.past ? ' past' : '') + '"><h3>' + esc(a.title) + '</h3><ul>' +
      a.items.map(function (i) { return '<li><b>' + esc(i.label) + '</b> ' + rich(i.text) + '</li>'; }).join('') +
      '</ul><p class="j">' + rich(a.note) + '</p></div>';
  }
  function calendarRow(e, body) {
    var title = e.url ? '<a href="' + esc(e.url) + '">' + esc(e.title) + '</a>' : esc(e.title);
    return '<div class="ev' + (e.canceled ? ' off' : '') + '"><div class="d">' + esc(e.day || dayDate(e.date)) +
      '<small>' + esc(e.time) + '</small></div><div><h3>' + title + '</h3><p>' + rich(body) + '</p></div></div>';
  }
  function pointer(p) {
    return '<a href="' + esc(p.url) + '"><b>' + esc(p.topic) + '</b><span>' + esc(p.outlet) + ' · ' + esc(p.when) +
      '</span><i>Read there</i></a>';
  }
  function homeLine(title, meta) { return '<li><b>' + esc(title) + '</b><span>' + esc(meta) + '</span></li>'; }

  // ---------- Render ----------
  function render(c) {
    var checked = longDate(c.checked);
    $('checked').textContent = 'Checked ' + checked;
    $('footer').append(' Last checked ' + checked + '.');
    $('corrections').innerHTML = '<b>Corrections log:</b> ' +
      (c.corrections && c.corrections.length ? c.corrections.map(rich).join(' ') : 'none to date.') +
      ' Every item was checked against its linked source on ' + checked + '.';

    // Home
    var lead = c.home.lead;
    $('home-lead').innerHTML = '<h3>' + esc(lead.title) + '</h3><p>' + rich(lead.text) + '</p>' +
      '<a class="more" href="#city-hall">' + esc(lead.linkText) + '</a>';
    $('home-blotter').innerHTML = c.blotter.slice(0, 3).map(function (it) {
      return homeLine(it.title, shortDate(it.date) + ' · ' + (CATEGORY_LABELS[it.category] || it.category) + ' · ' + it.status);
    }).join('');
    $('home-cityhall').innerHTML = c.cityHall.filter(function (it) { return it.home; }).slice(0, 3).map(function (it) {
      return homeLine(it.title, it.posted + ' · ' + it.topic);
    }).join('');
    $('home-events').innerHTML = c.events.filter(function (e) { return e.home; }).slice(0, 3).map(function (e) {
      var o = typeof e.home === 'object' ? e.home : {};
      var place = o.place != null ? o.place : e.place;
      return homeLine(o.title || e.title, [e.day || dayDate(e.date), e.time, place].filter(Boolean).join(' · '));
    }).join('');
    $('elsewhere-list').innerHTML = c.elsewhere.map(pointer).join('');

    // City Hall
    $('cityhall-items').insertAdjacentHTML('beforebegin', c.agendas.map(agendaBox).join(''));
    $('cityhall-items').innerHTML = c.cityHall.map(cityHallItem).join('');
    $('speak-up').insertAdjacentHTML('beforeend', c.meetings.map(function (m) { return calendarRow(m, m.note); }).join(''));

    // Blotter
    $('empty-blotter').insertAdjacentHTML('beforebegin', c.blotter.map(function (it) { return blotterItem(it, false); }).join(''));
    $('where-list').innerHTML = c.where.map(function (w) {
      return '<li>' + esc(w.place) + ' <span>' + shortDate(w.date) + '</span><em>' + esc(w.note) + '</em></li>';
    }).join('');
    $('tools-list').innerHTML = c.tools.map(function (t) {
      return '<a href="' + esc(t.url) + '"><b>' + esc(t.title) + '</b><small>' + esc(t.note) + '</small></a>';
    }).join('');
    $('empty-archive').insertAdjacentHTML('beforebegin', c.archive.map(function (it) { return blotterItem(it, true); }).join(''));

    // Events
    $('events-list').insertAdjacentHTML('beforeend', c.events.map(function (e) { return calendarRow(e, e.place); }).join(''));

    markNew();
  }

  // Items dated after the reader's last visit get a "New" tag.
  function markNew() {
    try {
      var KEY = 'blotter:lastVisit', last = localStorage.getItem(KEY);
      if (last) document.querySelectorAll('[data-d]').forEach(function (el) { if (el.dataset.d > last) el.classList.add('is-new'); });
      localStorage.setItem(KEY, new Date().toISOString().slice(0, 10));
    } catch (e) {}
  }

  fetch('data/content.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(render)
    .catch(function (err) {
      console.error('content failed to load', err);
      $('load-error').hidden = false;
    });

  // ---------- Blotter filters ----------
  var btns = document.querySelectorAll('.filters button');
  function applyFilter(f) {
    btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === f ? 'true' : 'false'); });
    [['blotter-list', 'blotter'], ['archive', 'archive']].forEach(function (pr) {
      var shown = 0;
      document.querySelectorAll('#' + pr[0] + ' .item').forEach(function (it) {
        var on = f === 'all' || it.dataset.c === f;
        it.style.display = on ? '' : 'none';
        if (on) shown++;
      });
      $('empty-' + pr[1]).style.display = shown ? 'none' : 'block';
    });
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.dataset.f); }); });

  // ---------- Signup ----------
  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var form = $('signup-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = $('signup-msg'), em = $('signup-email').value.trim();
    if (!EMAIL.test(em)) { m.textContent = 'Enter a valid email address.'; return; }
    m.textContent = 'Signing you up...';
    fetch('/api/subscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: em, website: $('signup-website').value })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        m.textContent = x.ok ? 'You are on the list. The first brief is on its way soon.' : (x.j && x.j.error) || 'Something went wrong. Try again in a minute.';
        if (x.ok) form.reset();
      })
      .catch(function () { m.textContent = 'Could not reach the server. Try again in a minute.'; });
  });

  // ---------- Unsubscribe (privacy view) ----------
  // Links in the weekly email look like /?unsubscribe=<id>#privacy. With an id present,
  // the form needs no typing: one press of the button removes that address.
  var unsubId = (new URLSearchParams(location.search).get('unsubscribe') || '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(unsubId)) unsubId = '';
  var unsub = $('unsub-form');
  if (unsub && unsubId) {
    $('unsub-intro').textContent = 'Press the button to remove your address from the weekly brief.';
    $('unsub-email').hidden = true;
  }
  if (unsub) unsub.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = $('unsub-msg'), em = $('unsub-email').value.trim();
    if (!unsubId && !EMAIL.test(em)) { m.textContent = 'Enter a valid email address.'; return; }
    m.textContent = 'Removing...';
    fetch('/api/unsubscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(unsubId ? { id: unsubId } : { email: em, website: $('unsub-website').value })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        m.textContent = x.ok
          ? (unsubId ? 'Done. Your address has been removed.' : 'Done. If that address was on the list, it has been removed.')
          : (x.j && x.j.error) || 'Something went wrong. Try again in a minute.';
        if (x.ok) unsub.reset();
      })
      .catch(function () { m.textContent = 'Could not reach the server. Try again in a minute.'; });
  });

  // ---------- Share ----------
  var share = $('share');
  share.addEventListener('click', function () {
    var done = function (t) { share.textContent = t; setTimeout(function () { share.textContent = 'Copy link to share'; }, 2000); };
    try { navigator.clipboard.writeText(location.href).then(function () { done('Link copied'); }, function () { done('Copy the address from your browser'); }); }
    catch (e) { done('Copy the address from your browser'); }
  });
})();
