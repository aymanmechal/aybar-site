'use strict';
// Seul appel réseau du site : l'API publique de GitHub (dernières versions d'AyBar et d'AyBar 2, notes de version).
const API = 'https://api.github.com/repos/aymanmechal/AyBar/releases';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const EN = document.documentElement.lang === 'en'; // i18n.js passe la page en anglais hors navigateur français
const tr = (fr, en) => (EN ? en : fr);
const dateFr = (iso) => new Date(iso).toLocaleDateString(tr('fr-FR', 'en-US'), { day: 'numeric', month: 'long', year: 'numeric' });

// ---------- Thème : auto (suit le thème de Windows / du système), clair ou sombre ----------
const root = document.documentElement;
const MODES = ['auto', 'light', 'dark'];
const LABELS = {
  auto: tr('Thème : automatique, suit le PC', 'Theme: automatic, follows your PC'),
  light: tr('Thème : clair', 'Theme: light'),
  dark: tr('Thème : sombre', 'Theme: dark'),
};
let mode = root.dataset.theme || 'auto';
function setMode(m) {
  mode = m;
  if (m === 'auto') delete root.dataset.theme; else root.dataset.theme = m;
  try { m === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', m); } catch {}
  const b = $('#theme');
  b.dataset.mode = m;
  b.setAttribute('aria-label', LABELS[m]);
  b.title = LABELS[m];
}
$('#theme').addEventListener('click', () => setMode(MODES[(MODES.indexOf(mode) + 1) % 3]));
setMode(mode);

// ---------- Section affichée : barre corail sous son lien dans la barre ----------
const links = $$('.dock nav a');
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    for (const a of links) {
      if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
  }
}, { rootMargin: '-45% 0px -50% 0px' });
for (const a of links) { const s = $(a.hash); if (s) spy.observe(s); }

// ---------- Dernière version : lien direct vers l'installeur ----------
async function getJson(url) {
  const r = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function loadLatest() {
  const metas = $$('[data-dl-meta]');
  try {
    const rel = await getJson(API + '/latest');
    const exe = (rel.assets || []).find((a) => /^AyBar-Setup-.*\.exe$/i.test(a.name));
    if (!exe) throw new Error('pas d’installeur');
    const ver = String(rel.tag_name || '').replace(/^v/, '');
    for (const a of $$('[data-dl]')) { a.href = exe.browser_download_url; a.dataset.file = exe.name; a.removeAttribute('aria-busy'); }
    const mb = Math.round(exe.size / 1e6);
    for (const m of metas) {
      m.classList.remove('err');
      m.replaceChildren(el('b', '', 'Version ' + ver), document.createTextNode(' · ' + dateFr(rel.published_at) + ' · ' + exe.name + (mb ? ' · ' + mb + tr(' Mo', ' MB') : '')));
    }
    $('#dock-ver').textContent = 'v' + ver;
    for (const s of $$('[data-ver]')) s.textContent = ver;
  } catch (e) {
    // Le lien reste sur la page des versions de GitHub
    for (const a of $$('[data-dl]')) a.removeAttribute('aria-busy');
    for (const m of metas) { m.classList.add('err'); m.textContent = tr('Version introuvable pour l’instant. Le bouton ouvre la page des versions sur GitHub.', 'Version not found right now. The button opens the releases page on GitHub.'); }
  }
}

// ---------- Nouveautés : notes des dernières versions, en DOM sûr (textContent) ----------
// Une note GitHub d'AyBar : « Publiée le … », des lignes « - … », puis une ligne « Installe … ».
function parseNotes(body) {
  const items = [];
  for (const raw of String(body || '').split(/\r?\n/)) {
    const m = raw.match(/^\s*[-*]\s+(.+)/);
    if (m) items.push(m[1].replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim());
  }
  return items;
}

async function loadNews() {
  const box = $('#rel-list');
  const state = (title, text) => { const s = el('div', 'state'); s.setAttribute('role', 'status'); s.append(el('b', '', title), el('span', '', text)); box.replaceChildren(s); };
  try {
    const list = (await getJson(API + '?per_page=6')).filter((r) => !r.draft && !r.prerelease).slice(0, 4);
    const rows = list.map((r) => {
      const items = parseNotes(r.body);
      if (!items.length) return null;
      const row = el('article', 'rel');
      const head = el('div');
      const h = el('h3', 'num', String(r.tag_name || '').replace(/^v/, ''));
      head.append(h, el('div', 'd', dateFr(r.published_at)));
      const ul = el('ul');
      for (const t of items) ul.append(el('li', '', t));
      row.append(head, ul);
      return row;
    }).filter(Boolean);
    if (!rows.length) return state(tr('Pas encore de notes', 'No notes yet'), tr('Les prochaines versions apparaîtront ici.', 'Upcoming versions will show up here.'));
    box.replaceChildren(...rows);
    box.removeAttribute('aria-busy');
  } catch (e) {
    state(tr('Nouveautés indisponibles', 'What’s new is unavailable'), tr('GitHub ne répond pas pour l’instant. Toutes les notes sont sur la page des versions.', 'GitHub isn’t answering right now. All notes are on the releases page.'));
  }
}

// ---------- AyBar 2 : lien direct vers la dernière alpha (sans réponse, il reste sur la page des versions) ----------
async function loadAlpha() {
  const [rel] = await getJson('https://api.github.com/repos/aymanmechal/AyBar-2/releases?per_page=1');
  const exe = rel.assets.find((a) => a.name.endsWith('.exe'));
  $('#dl-alpha').href = exe.browser_download_url;
  $('#alpha-meta').textContent = rel.tag_name.replace(/^v/, '') + ' · ' + dateFr(rel.published_at) + ' · ' + (exe.size / 1e6).toLocaleString(tr('fr-FR', 'en-US'), { maximumFractionDigits: 1 }) + tr(' Mo', ' MB');
}

loadLatest();
loadNews();
loadAlpha().catch(() => {});
