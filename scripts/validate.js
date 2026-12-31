#!/usr/bin/env node
// Checks data/content.json before a push. Run: npm run validate
// Exits 1 and lists every problem if the file would break the site or the house rules.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const problems = [];
const bad = (where, msg) => problems.push(where + ': ' + msg);

let c;
try {
  c = JSON.parse(fs.readFileSync(path.join(root, 'data/content.json'), 'utf8'));
} catch (e) {
  console.error('data/content.json is not valid JSON: ' + e.message);
  process.exit(1);
}

const CATEGORIES = ['police', 'traffic', 'weather', 'community', 'civic'];
// Never sources: social media, neighborhood apps, crime-aggregator sites.
const BANNED = ['facebook.com', 'fb.com', 'instagram.com', 'x.com', 'twitter.com', 'tiktok.com', 'threads.net', 'reddit.com',
  'youtube.com', 'youtu.be', 'nextdoor.com', 'ring.com', 'citizen.com', 'spotcrime.com', 'crimemapping.com',
  'neighborhoodscout.com', 'crimegrade.org', 'areavibes.com'];

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const need = (o, keys, where) => keys.forEach((k) => {
  if (typeof o[k] !== 'string' || !o[k].trim()) bad(where, 'missing "' + k + '"');
});
const date = (o, where) => { if (!isDate(o.date)) bad(where, '"date" must look like 2026-12-31'); };
function url(u, where, isSource) {
  let host;
  try { const p = new URL(u); if (p.protocol !== 'https:') throw 0; host = p.hostname.replace(/^www\./, ''); }
  catch (e) { return bad(where, 'needs a full https link, got ' + JSON.stringify(u)); }
  if (isSource && BANNED.some((b) => host === b || host.endsWith('.' + b))) bad(where, host + ' is not an allowed source');
}
const list = (name) => {
  if (!Array.isArray(c[name])) { bad(name, 'must be a list'); return []; }
  return c[name];
};

if (!isDate(c.checked)) bad('checked', 'must look like 2026-12-31');
if (!Array.isArray(c.corrections)) bad('corrections', 'must be a list (empty when there are none)');
if (!c.home || !c.home.lead) bad('home.lead', 'missing');
else need(c.home.lead, ['title', 'text', 'linkText'], 'home.lead');

list('elsewhere').forEach((p, i) => {
  const w = 'elsewhere[' + i + ']';
  need(p, ['topic', 'outlet', 'when', 'url'], w);
  url(p.url, w, true);
  if (/[.!?]\s+\S/.test(p.topic || '')) bad(w, '"topic" must be one neutral line, not a summary');
});

list('agendas').forEach((a, i) => {
  const w = 'agendas[' + i + ']';
  need(a, ['title', 'note'], w);
  if (!/\]\(https:\/\//.test(a.note || '')) bad(w, '"note" must link to the posted agenda');
  if (!Array.isArray(a.items) || !a.items.length) bad(w, 'needs "items"');
  else a.items.forEach((it, j) => need(it, ['label', 'text'], w + '.items[' + j + ']'));
});

list('cityHall').forEach((it, i) => {
  const w = 'cityHall[' + i + ']';
  need(it, ['topic', 'title', 'summary', 'posted'], w);
  date(it, w);
  if (!Array.isArray(it.sources) || !it.sources.length) bad(w, 'needs at least one source');
  else it.sources.forEach((s) => { need(s, ['name', 'url'], w + '.sources'); url(s.url, w, true); });
});

list('meetings').forEach((m, i) => {
  const w = 'meetings[' + i + ']';
  need(m, ['time', 'title', 'note'], w);
  date(m, w);
  if (m.url) url(m.url, w, true);
  else if (!m.canceled) bad(w, 'needs a "url" unless it is canceled');
});

['blotter', 'archive'].forEach((name) => list(name).forEach((it, i) => {
  const w = name + '[' + i + ']';
  need(it, ['category', 'status', 'title', 'summary'], w);
  date(it, w);
  if (CATEGORIES.indexOf(it.category) < 0) bad(w, '"category" must be one of ' + CATEGORIES.join(', '));
  if (!it.source) bad(w, 'needs a source');
  else { need(it.source, ['name', 'url'], w + '.source'); url(it.source.url, w, true); }
  if (/investigation/i.test(it.status || '') && !it.unknown) bad(w, 'an open investigation needs an "unknown" line');
}));

list('where').forEach((x, i) => { need(x, ['place', 'note'], 'where[' + i + ']'); date(x, 'where[' + i + ']'); });
list('tools').forEach((t, i) => { need(t, ['title', 'url', 'note'], 'tools[' + i + ']'); url(t.url, 'tools[' + i + ']', false); });

list('events').forEach((e, i) => {
  const w = 'events[' + i + ']';
  need(e, ['time', 'title', 'url', 'place'], w);
  date(e, w);
  url(e.url, w, true);
});

// Whole-file checks on every string.
(function walk(v, where) {
  if (typeof v === 'string') {
    if (v.indexOf('\u2014') >= 0) bad(where, 'contains an em dash');
    if (/<[a-z/!]/i.test(v)) bad(where, 'contains HTML; use plain text and [text](https://link) only');
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, where + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k], where ? where + '.' + k : k));
})(c, '');

// Site copy outside the data file must not pick up em dashes either.
['index.html', 'js/site.js'].forEach((f) => {
  if (fs.readFileSync(path.join(root, f), 'utf8').indexOf('\u2014') >= 0) bad(f, 'contains an em dash');
});

if (problems.length) {
  console.error(problems.length + ' problem(s) in the content:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('content.json OK: ' + c.blotter.length + ' blotter, ' + c.cityHall.length + ' City Hall, ' +
  c.events.length + ' events, ' + c.meetings.length + ' meetings, ' + c.elsewhere.length + ' reported elsewhere, ' +
  c.archive.length + ' archive.');
