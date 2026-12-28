'use strict';
/* Matchbox: Riftbound match tracker. The matches and decks you enter are stored on this phone only. */
const VERSION = 2; // raise together with version.json, so open apps notice there is something new
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const asDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dayAdd = (s, n) => { const d = asDate(s); d.setDate(d.getDate() + n); return dayOf(d); };
const fmt = (d, o) => d.toLocaleDateString('en-US', o);
const nice = s => fmt(asDate(s), { month: 'short', day: 'numeric', year: 'numeric' });
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const DEMO = window.DEMO || null;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const ICON = {
  box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>', pie: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z"/><path d="M15.5 3.7a8.5 8.5 0 0 1 4.8 4.8h-4.8z"/>',
  cal: '<rect x="4" y="5.5" width="16" height="15" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>', book: '<path d="M4 20h16M6.5 20v-6M12 20V5M17.5 20v-9"/>',
  cam: '<path d="M4 8.5h3.2L9 6h6l1.8 2.5H20v10.5H4z"/><circle cx="12" cy="13.3" r="3.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>', minus: '<path d="M5 12h14"/>',
  star: '<path d="M12 4l2.5 5.2 5.5.8-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.8z"/>', pen: '<path d="M4 20l1.2-4.5L16.5 4.2a1.8 1.8 0 0 1 2.6 0l.7.7a1.8 1.8 0 0 1 0 2.6L8.5 18.8z"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- legends ---------- */
const DOM = { Fu: ['Fury', '#a32c3a', '#5c1721'], Ca: ['Calm', '#2b7354', '#164332'], Mi: ['Mind', '#2a5fb0', '#173767'], Bo: ['Body', '#a3561a', '#6a330b'], Ch: ['Chaos', '#6a3fa6', '#38205e'], Or: ['Order', '#8a6a10', '#544009'] };
const DOMAINS = Object.fromEntries("Vi, Piltover Enforcer=FuOr;Pyke, Bloodharbor Ripper=FuCh;LeBlanc, Deceiver=MiOr;Vex, Gloomist=CaCh;Master Yi, Wuju Master=CaBo;Rengar, Pridestalker=FuBo;Jhin, Virtuoso=FuMi;Ezreal, Prodigal Explorer=MiCh;Draven, Glorious Executioner=FuCh;Azir, Emperor of the Sands=CaOr;Fiora, Grand Duelist=BoOr;Sivir, Battle Mistress=BoCh;Rumble, Mechanized Menace=FuMi;Rek'sai, Void Burrower=FuOr;Ornn, Fire Below the Mountain=CaMi;Lucian, Purifier=FuBo;Jax, Grandmaster At Arms=CaBo;Irelia, Blade Dancer=CaCh;Yasuo, Unforgiven=CaCh;Leona, Radiant Dawn=CaOr;Viktor, Herald of the Arcane=MiOr;Miss Fortune, Bounty Hunter=BoCh;Teemo, Swift Scout=MiCh;Sett, The Boss=BoOr;Ahri, Nine-Tailed Fox=CaMi;Volibear, Relentless Storm=FuBo;Kai'Sa, Daughter of the Void=FuMi;Darius, Hand of Noxus=FuOr;Jinx, Loose Cannon=FuCh;Lee Sin, Blind Monk=CaBo;Poppy, Keeper of the Hammer=BoOr;Renata Glasc, Chem-Baroness=MiOr;Annie, Dark Child=FuCh;Master Yi, Wuju Bladesman=CaBo;Garen, Might of Demacia=BoOr;Lux, Lady of Luminosity=MiOr;Akali, Rogue Assassin=FuCa;Mel, Soul's Reflection=MiCh;Ambessa, Matriarch of War=BoOr;Zed, Master of Shadows=FuCh;Nasus, Curator of the Sands=CaMi;Renekton, Butcher of the Sands=FuBo;Kennen, Heart of the Tempest=OrCh;Shen, Eye of Twilight=CaOr;Jayce, Defender of Tomorrow=MiBo;Kha'Zix, Voidreaver=BoCh;Diana, Scorn of the Moon=MiCh;Ivern, Green Father=CaOr;Lillia, Bashful Bloom=CaMi;Riven, The Exile=CaCh".split(';').map(x => { const [n, d] = x.split('='); return [flat(n), [d.slice(0, 2), d.slice(2)]]; }));
const doms = n => DOMAINS[flat(n || '')] || [];
const tones = n => { const d = doms(n); return d.length ? [DOM[d[0]][1], DOM[d[1]][2]] : ['#3c5a78', '#1c2c40']; };
const champ = n => (n || 'Unknown').split(',')[0];
const title = n => (n || '').split(', ').slice(1).join(', ');

/* ---------- saving ---------- */
const FRESH = () => ({ v: 1, cur: 'CAD', rate: null, decks: [], matches: [], fav: {}, stores: [], city: 'Calgary', draft: null, live: null, look: {}, pics: {}, me: null, crowns: [] }); // look: chosen printing per legend, pics: your own photos
let S = FRESH(), dbp, saveT, saveBad = false;
const idb = () => dbp ??= new Promise((ok, no) => { const r = indexedDB.open('matchbox', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, fn) => { const t = (await idb()).transaction('kv', mode), q = fn(t.objectStore('kv')); return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
async function saveNow() {
  clearTimeout(saveT); saveT = 0;
  try { await kv('readwrite', s => s.put(S, 'state')); saveBad = false; }
  catch { if (!saveBad && !DEMO) toast('Could not save on this phone. Free some storage, then try again.'); saveBad = true; }
}
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 200); };
addEventListener('pagehide', () => saveT && saveNow());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (saveT) saveNow(); } else { refresh(); lookForUpdate(); } });

/* ---------- cards + prices (shared with Longbox's daily file) ---------- */
let CARDS = [], LEGENDS = [], FIELDS = [];
const byPid = new Map();
const fancy = p => p.t.length + (/showcase|promo/i.test(p.r) ? 5 : 0) + (/promo|bundle/i.test(p.sn || '') ? 5 : 0);
const usdOf = p => p.p.normal ?? p.p.foil ?? null;
function useCards(d) {
  CARDS = d.cards; byPid.clear(); const L = new Map();
  for (const c of CARDS) { byPid.set(c.id, c); if (c.ty === 'Legend' && c.n.includes(',') && (!L.has(c.n) || fancy(c) < fancy(L.get(c.n)))) L.set(c.n, c); }
  LEGENDS = [...L.values()].sort((a, b) => a.n.localeCompare(b.n));
  FIELDS = CARDS.filter(c => c.ty === 'Battlefield' && !fancy(c) && /cmsassets/.test(c.img || ''));
  if (d.cad?.v > 0 && (!S.rate || d.cad.d >= S.rate.d)) S.rate = d.cad;
  for (const k of S.decks) for (const c of k.cards) { const p = byPid.get(c.pid); if (p && usdOf(p) != null) c.usd = usdOf(p); }
}
const legend = n => LEGENDS.find(l => l.n === n);
let busy = false, lastPull = 0;
async function newVersion() { // true when GitHub has a newer app than the one that is open
  try { const r = await fetch('version.json', { cache: 'no-store' }); return r.ok && (await r.json()).version > VERSION; } catch { return false; }
}
const offerUpdate = () => { if (!sheetOpen()) { toast('A new version of Matchbox is ready', async () => { await saveNow(); location.reload(); }, 'Update'); clearTimeout(toastT); } };
let lastLook = 0;
async function lookForUpdate() { if (DEMO || Date.now() - lastLook < 6e4) return; lastLook = Date.now(); if (await newVersion()) offerUpdate(); }
async function refresh(force) {
  if (DEMO || busy || (!force && Date.now() - lastPull < 36e5)) return;
  busy = true; const bad = [];
  try { const r = await fetch('../longbox/data/riftbound.json', { cache: 'no-cache' }); if (!r.ok) throw 0; useCards(await r.json()); } catch { bad.push('card prices'); }
  try { const r = await fetch('data/live.json', { cache: 'no-cache' }); if (!r.ok) throw 0; S.live = await r.json(); } catch { bad.push('events'); }
  if (!bad.length) lastPull = Date.now();
  busy = false; save(); if (!sheetOpen()) draw(true);
  if (force) toast(bad.length ? `Could not update ${bad.join(' or ')}. Check your signal and try again.` : 'Everything is up to date');
}
const money = usd => usd == null ? 'No price' : '$' + (S.cur === 'CAD' && S.rate ? usd * S.rate.v : usd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const deckUsd = k => sum(k.cards, c => (c.usd ?? 0) * c.qty) + (usdOf(legend(k.legend) || { p: {} }) ?? 0);

/* ---------- pictures ---------- */
const LIT = { Fu: '#ff7a6b', Ca: '#7fd6a4', Mi: '#7db4ff', Bo: '#ffb066', Ch: '#c79bff', Or: '#f2cf6b' };
// Stand-in picture, drawn from the name, so every legend and store gets its own shape. Shows until the real art loads.
const scenes = {};
function scene(n, d) {
  if (scenes[n]) return scenes[n];
  let h = hash(n) || 1; const R = (a, b) => { h = (h * 1664525 + 1013904223) >>> 0; return a + h / 4294967296 * (b - a); }, c1 = LIT[d[0]] || '#a9c4dd', c2 = LIT[d[1]] || '#f2cf6b', kind = h % 4, x = R(52, 66), y = R(30, 42), id = 'g' + hash(n).toString(36); let o = '';
  const P = (p, f, a) => `<path d="${p}" fill="${f}" opacity="${a}"/>`, at = (a, r) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  if (kind === 0) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + R(0, .3), w = R(.07, .17); o += P(`M${at(a, 13)}L${at(a - w, R(50, 74))}L${at(a + w, R(74, 105))}z`, i % 3 ? c1 : c2, R(.18, .55).toFixed(2)); }
  if (kind === 1) for (let i = 0; i < 7; i++) { const k = i * 13 + R(0, 5); o += P(`M-5 ${38 + k}C${R(10, 30)} ${R(8, 30) + k} ${R(45, 60)} ${R(56, 74) + k} 105 ${R(18, 40) + k}V110H-5z`, i % 2 ? c1 : c2, .17); }
  if (kind === 2) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = R(34, 50); o += P(`M${at(a, 9)}Q${at(a - .55, q * .7)} ${at(a, q)}Q${at(a + .55, q * .7)} ${at(a, 9)}z`, i % 2 ? c1 : c2, R(.3, .58).toFixed(2)); }
  if (kind === 3) for (let i = 0; i < 9; i++) { const u = i * 12 + R(-5, 3), t = R(14, 62), w = R(8, 14); o += P(`M${u} 110L${u + 2} ${t + 13}L${u + w / 2} ${t}L${u + w} ${t + 17}L${u + w + 2} 110z`, i % 2 ? c1 : c2, R(.22, .5).toFixed(2)) + P(`M${u + w / 2} ${t}L${u + w} ${t + 17}L${u + w + 2} 110H${u + w / 2}z`, '#000', .2); }
  return scenes[n] = `<svg class="em" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}"><stop stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="${c1}" stop-opacity=".75"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${R(38, 50)}" fill="url(#${id})"/>${o}<g fill="none" stroke="#f2cf6b"><circle cx="${x}" cy="${y}" r="13" stroke-width="1.1"/><circle cx="${x}" cy="${y}" r="${R(22, 32)}" stroke-width=".5" opacity=".6" stroke-dasharray="${R(20, 50)} ${R(5, 14)}"/></g></svg>`;
}
const imgTag = (src, now, cls = '') => src ? `<img class="${cls}" ${now ? '' : 'loading="lazy"'} decoding="async" alt="" src="${esc(src)}">` : '';
const panel = (n, d, t, cls, img) => `<span class="art ${cls}" style="--a:${t[0]};--b:${t[1]}">${scene(n, d)}${img}</span>`;
function art(n, cls = '', now) {
  const own = S.pics['leg:' + n], src = own || byPid.get(S.look[n])?.img || legend(n)?.img;
  return panel(n || '?', doms(n), tones(n), cls, imgTag(src, now, own ? 'own' : ''));
}
function cardArt(c, cls = '', now) { // any card's picture, cropped to the painting
  const ks = Object.keys(DOM), a = ks[hash(c.n) % 6], b = ks[(hash(c.n) >>> 3) % 6];
  return c.ty === 'Legend' ? panel(c.n, doms(c.n), tones(c.n), cls, imgTag(c.img, now)) : panel(c.n, [a, b], [DOM[a][1], DOM[b][2]], cls, imgTag(c.img, now, /Battlefield/.test(c.ty) ? 'bf' : ''));
}
function deckArt(k, cls = '', now) {
  const own = S.pics['deck:' + k.id], c = byPid.get(k.cover);
  return own ? panel(k.legend, doms(k.legend), tones(k.legend), cls, imgTag(own, now, 'own')) : c ? cardArt(c, cls, now) : art(k.legend, cls, now);
}
const avatar = n => `<span class="av-w">${art(n, 'av')}</span>`;
function field(key) {
  const f = FIELDS.length ? FIELDS[hash(key) % FIELDS.length] : null, d = Object.values(DOM), a = d[hash(key) % 6], b = d[(hash(key) >>> 3) % 6];
  return `<span class="art wide" style="--a:${a[1]};--b:${b[2]}">${scene(key, [Object.keys(DOM)[hash(key) % 6], Object.keys(DOM)[(hash(key) >>> 3) % 6]])}${imgTag(f?.img, 0, 'bf')}</span>`;
}
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG') return; if (i.dataset.alt && i.src !== i.dataset.alt) { i.src = i.dataset.alt; i.dataset.alt = ''; } else i.remove(); }, true);
document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.closest('.face') && i.naturalWidth > i.naturalHeight) i.classList.add('land'); }, true);
const HUES = [['#2747b8', '#1b2f80'], ['#7c3046', '#54202f'], ['#6a3fa6', '#38205e'], ['#a3561a', '#6a330b'], ['#2b7354', '#164332'], ['#4d4450', '#322c36']];
const cardFace = c => { const p = byPid.get(c.pid) || {}, h = HUES[hash(c.name) % 6]; return `<span class="card"><span class="face"><span class="text" style="--h1:${h[0]};--h2:${h[1]}"><b>${esc(c.name)}</b><span class="art" style="position:static;background:radial-gradient(circle at 30% 25%,#fff5,transparent 45%),repeating-linear-gradient(115deg,#ffffff14 0 5cqw,#0000 5cqw 11cqw)"></span><span>${esc(p.ty || '')}</span><span>${esc(p.s || '')} ${esc(p.num || '')}</span></span>${p.img ? `<img decoding="async" alt="${esc(c.name)}" src="${esc(p.img)}" data-alt="${esc(p.th || '')}">` : ''}</span></span>`; };

/* ---------- numbers ---------- */
const deckBy = id => S.decks.find(k => k.id === id);
const resOf = m => { const w = m.games.filter(g => g.w === 'w').length, l = m.games.filter(g => g.w === 'l').length; return { w, l, r: w > l ? 'w' : w < l ? 'l' : 'd' }; };
const WORD = { w: 'Win', l: 'Loss', d: 'Draw' };
const rate = (w, l) => w + l ? w / (w + l) * 100 : null; // draws don't count, the same way EloShowdown does it
const pct = p => p == null ? '–' : Math.round(p) + '%';
function tally(ms) {
  const t = { n: ms.length, w: 0, l: 0, d: 0, gw: 0, gl: 0, gd: 0, first: { w: 0, l: 0 }, second: { w: 0, l: 0 }, g3: { w: 0, l: 0 } };
  for (const m of ms) {
    t[resOf(m).r]++;
    m.games.forEach((g, i) => { t['g' + g.w]++; if (g.w !== 'd') { if (g.f) t[g.f === 1 ? 'first' : 'second'][g.w]++; if (i === 2) t.g3[g.w]++; } });
  }
  t.p = rate(t.w, t.l); t.gp = rate(t.gw, t.gl); return t;
}
const recent = ms => [...ms].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);
function matchups(ms) {
  const o = {}; for (const m of ms) if (m.opp) (o[m.opp] ??= []).push(m);
  return Object.entries(o).map(([name, l]) => ({ ...tally(l), name }));
}
const line = t => `${t.w}–${t.l}${t.d ? `–${t.d}` : ''}`;

function donut(t, size, mid) {
  const n = t.w + t.l + (t.d || 0), C = 100, gap = [t.w, t.l, t.d].filter(Boolean).length > 1 ? 1.2 : 0; let at = 0;
  const arc = k => { const v = n ? (t[k] || 0) / n * C : 0; if (!v) return ''; const s = `<circle class="arc ${k}" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${Math.max(.1, v - gap)} 200" stroke-dashoffset="${-at - gap / 2}"/>`; at += v; return s; };
  return `<span class="donut" style="--s:${size}px" role="img" aria-label="${t.w} wins, ${t.l} losses${t.d ? `, ${t.d} draws` : ''}"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="42"/>${arc('w')}${arc('l')}${arc('d')}</svg><span class="mid">${mid}</span></span>`;
}
const wl = t => `<span class="wl" role="img" aria-label="${t.w} wins, ${t.l} losses">${['w', 'l', 'd'].map(k => t[k] ? `<i class="${k}" style="flex:${t[k]}"></i>` : '').join('')}</span>`;
const keys = t => `<div class="keyrow">${[['w', 'won'], ['l', 'lost'], ['d', 'drawn']].map(([k, s]) => t[k] || k !== 'd' ? `<span class="key"><i class="${k}"></i><b class="num">${t[k] || 0}</b>${s}</span>` : '').join('')}</div>`;
const turnTiles = t => `<div class="duo">${[['first', 'Going first'], ['second', 'Going second']].map(([k, s]) => `<div class="tile">${donut(t[k], 104, `<b>${pct(rate(t[k].w, t[k].l))}</b>`)}<h3>${s}</h3><p class="dim sm num">${line(t[k])} in games</p></div>`).join('')}</div>`;
const muRows = (l, cap = 5) => `<div class="mus">${l.slice(0, mAll ? 99 : cap).map(x => { const t = tones(x.name); return `<button class="mu" data-a="leg" data-v="${esc(x.name)}" style="background:linear-gradient(120deg,${t[1]},${t[0]})"><span class="ma">${art(x.name)}</span><span class="mt"><b>${esc(champ(x.name))}</b><span class="sm">${esc(title(x.name))}</span><span class="sm num">${x.n} ${x.n === 1 ? 'match' : 'matches'}, ${line(x)}</span></span><b class="mp num">${pct(x.p)}</b>${wl(x)}</button>`; }).join('')}</div>${l.length > cap && !mAll ? `<button class="btn wide" style="margin-top:10px" data-a="mAll">Show all ${l.length}</button>` : ''}`;

/* ---------- official results ---------- */
const live = () => DEMO ? DEMO.live : S.live;
const roster = () => Object.entries(live()?.players || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.name.localeCompare(b.name));
const me = () => live()?.players?.[S.me || (DEMO ? '73073' : '')];
const localDay = iso => dayOf(new Date(iso));
function missing() { // official results with no match logged on that day with the same result
  const pool = {}; for (const m of S.matches) { if (m.sample) continue; const k = m.date + resOf(m).r; pool[k] = (pool[k] || 0) + 1; }
  return (me()?.points || []).filter(p => { const k = localDay(p.t) + p.r; if (pool[k]) { pool[k]--; return false; } return true; }).reverse();
}

const PEOPLE = { m: ['Most played', 'matches'], w: ['Most wins', 'wins'], l: ['Most losses', 'losses'] };
const folk = k => [...(me()?.people || [])].filter(x => x[k]).sort((a, b) => b[k] - a[k] || (k === 'l' ? a.w - b.w : a.l - b.l) || a.n.localeCompare(b.n)).slice(0, 5);
const face2 = n => { const h = HUES[hash(n) % 6], c = n.replace(/^(ST|TCR|MK)\s+/, ''); return `<span class="who" style="background:linear-gradient(150deg,${h[0]},${h[1]})">${esc(c[0]?.toUpperCase() || '?')}</span>`; };
function peopleList() {
  const l = folk(pMode), top = l[0]?.[pMode] || 1; if (!folk('m').length) return '';
  return `<h2 class="h">People you've played <span class="dim">Every season</span></h2><div class="bar"><div class="seg">${Object.entries(PEOPLE).map(([k, v]) => `<button data-a="pMode" data-v="${k}" class="${pMode === k ? 'on' : ''}" aria-pressed="${pMode === k}">${v[0]}</button>`).join('')}</div></div>
  <div class="list">${l.map((x, i) => `<div class="line pp" style="animation-delay:${i * 45}ms">${face2(x.n)}<span class="grow"><span class="row"><span class="grow cut" style="font-weight:600">${esc(x.n)}</span><span class="dim sm num">${line(x)}</span></span><span style="display:block;width:${x[pMode] / top * 100}%">${wl(pMode === 'm' ? x : { w: pMode === 'w' ? x.w : 0, l: pMode === 'l' ? x.l : 0 })}</span></span><span class="pn num"><b>${x[pMode]}</b>${PEOPLE[pMode][1]}</span></div>`).join('')}</div>`;
}
function peopleTiles() {
  if (!folk('m').length) return '';
  return `<h2 class="h">People you've played</h2><div class="ptiles">${Object.entries(PEOPLE).map(([k, v]) => { const l = folk(k), x = l[0], n = x ? l.filter(y => y[k] === x[k]).length : 0; return x ? `<button data-a="pGo" data-v="${k}"><span class="sm dim">${v[0]}</span>${face2(x.n)}<b>${esc(x.n)}</b><span class="num ${k === 'w' ? 'up' : k === 'l' ? 'down' : ''}">${x[k]} ${v[1]}</span><span class="dim">${n > 1 ? `tied with ${n - 1}${n === 5 ? '+' : ''} other${n > 2 ? 's' : ''}` : '&nbsp;'}</span></button>` : ''; }).join('')}</div>`;
}

// EloShowdown's ranks, lowest first. Each has its own shape as well as a color.
const TIERS = [['iron', 'Iron', '#9a948c', 3], ['bronze', 'Bronze', '#c98a58', 4], ['silver', 'Silver', '#cdd5dc', 4.5], ['gold', 'Gold', '#f2cf6b', 5], ['platinum', 'Platinum', '#7fd9e0', 6], ['emerald', 'Emerald', '#4fd39a', 8], ['diamond', 'Diamond', '#8ab6ff', 4.2], ['master', 'Master', '#c995ff', 7], ['grandmaster', 'Grandmaster', '#ff8a7a', 9], ['challenger', 'Challenger', '#ffe7a0', 10]];
const tierOf = k => TIERS.find(t => t[0] === k), tierName = k => tierOf(k)?.[1] || (k === 'placement' ? 'Placement' : 'Unranked');
function gem(k, size) {
  const [, , c, n] = tierOf(k) || ['', '', '#6b7672', 6], sides = Math.floor(n), wide = n === 4.5 ? 1 : n === 4.2 ? .78 : 1, turn = n === 4.5 ? Math.PI / 4 : n === 8 ? Math.PI / 8 : 0, star = n >= 9;
  const pts = (R, m) => [...Array(m)].map((_, i) => { const a = -Math.PI / 2 + turn + i / m * 2 * Math.PI, q = star && i % 2 ? R * .74 : R; return [50 + Math.cos(a) * q * wide, 50 + Math.sin(a) * q]; }), m = star ? sides * 2 : sides, o = pts(46, m), q = pts(24, m), f = p => p.map(x => x.toFixed(1)).join(' ');
  return `<svg class="gem" viewBox="0 0 100 100" style="width:${size}px;height:${size}px" aria-hidden="true">${o.map((p, i) => { const j = (i + 1) % m; return `<path d="M${f(p)}L${f(o[j])}L${f(q[j])}L${f(q[i])}z" fill="${c}"/><path d="M${f(p)}L${f(o[j])}L${f(q[j])}L${f(q[i])}z" fill="${i / m < .5 ? '#000' : '#fff'}" opacity="${(i / m < .5 ? .12 + .42 * i / m : .06 + .34 * (i / m - .5) * 2).toFixed(2)}"/>`; }).join('')}<path d="M${q.map(f).join('L')}z" fill="${c}"/><path d="M${q.map(f).join('L')}z" fill="#fff" opacity=".3"/></svg>`;
}
function rankBox(d) {
  const k = d.rank?.tier, at = TIERS.findIndex(t => t[0] === k);
  return `<div class="rank"><span class="gm">${gem(k, 104)}</span><div class="grow"><b class="rn">${tierName(k)}</b><p class="num">#${d.rank?.r ?? '–'} of ${d.rank?.of ?? '–'} in ${esc(d.rank?.c || '')}</p><p class="dim sm num">${k === 'placement' ? 'Your rank shows after 10 matches' : d.rank?.pc != null ? `Ahead of ${Math.floor(d.rank.pc)}% of players there` : ''}</p></div>
  <div class="ladder" role="img" aria-label="Rank ladder, you are ${tierName(k)}, ${at + 1} of ${TIERS.length}">${TIERS.map((t, i) => `<i class="${i === at ? 'on' : i < at ? 'done' : ''}">${gem(t[0], i === at ? 34 : 22)}</i>`).join('')}</div><div class="row sm dim lad"><span class="grow">Iron</span><span>Challenger</span></div></div>`;
}
const seasonCard = x => `<div class="sea"><div class="row">${gem(x.tier, 46)}<span class="grow"><b class="sn">${esc(x.n.replace(/^Season \d+ - /, ''))}</b><span class="dim sm num" style="display:block">${tierName(x.tier)}${x.r ? `, #${x.r} of ${x.of}` : ''}</span></span><b class="num sp">${pct(rate(x.w, x.l))}</b></div>${wl(x)}<div class="nums num">${[[x.w + x.l + x.d, 'matches'], [x.w, 'won', 'up'], [x.l, 'lost', 'down'], [x.d, 'drawn'], [x.ev, 'events']].map(([n, t, c]) => `<span><b class="${c || ''}">${n}</b>${t}</span>`).join('')}</div>${crownRow(x.n)}</div>`;

/* ---------- deck versions and Skirmish crowns ---------- */
// A deck's newest version uses the deck's own list. Older versions keep a copy of theirs.
const vers = k => k.vers?.length ? k.vers : (k.vers = [{ id: 'v1' + k.id, no: 1, at: dayOf(new Date(k.made > 1e11 ? k.made : Date.now())), cards: null }]);
const curVer = k => vers(k)[vers(k).length - 1], verCards = (k, v) => v.cards || k.cards;
const listKey = l => l.map(c => c.pid + ':' + c.qty).sort().join();
const listUsd = l => sum(l, c => (usdOf(byPid.get(c.pid) || { p: {} }) ?? c.usd ?? 0) * c.qty);
function changeList(k, out) { // true when the old list was kept as its own version
  const now = curVer(k); if (listKey(k.cards) === listKey(out)) { k.cards = out; return false; }
  const used = S.matches.some(m => m.ver === now.id) || S.crowns.some(c => c.ver === now.id), fresh = now.at === dayOf() && !used;
  if (!k.cards.length || fresh) { k.cards = out; return false; }
  now.cards = k.cards; k.vers.push({ id: uid(), no: now.no + 1, at: dayOf(), cards: null }); k.cards = out; return true;
}
const SEASONS = [['Season 5 - Radiance', '2026-10-23'], ['Season 4 - Vendetta', '2026-07-31'], ['Season 3 - Unleashed', '2026-05-08'], ['Season 2 - Spiritforge', '2026-02-13'], ['Season 1', '2025-01-01']];
const seasonList = () => (live()?.seasons?.length ? live().seasons.map(x => [x.n, x.from]) : SEASONS).sort((a, b) => a[1] < b[1] ? 1 : -1);
const seasonOf = day => (seasonList().find(x => x[1] <= day) || seasonList().slice(-1)[0])[0], shortSeason = n => n.replace(/^Season \d+ - /, '');
const crownsIn = n => S.crowns.filter(c => seasonOf(c.date) === n).sort((a, b) => a.date < b.date ? 1 : -1);
const crown = (size, off) => `<svg class="crown ${off ? 'off' : ''}" viewBox="0 0 48 40" style="width:${size}px;height:${size * 40 / 48}px" aria-hidden="true"><path d="M5 12l9.5 8.500L24 5l9.500 15.500L43 12l-4 20H9z" fill="#f2cf6b" stroke="#8a5f0a" stroke-width="1.600" stroke-linejoin="round"/><path d="M24 5l9.500 15.500L43 12l-4 20H24z" fill="#d9a62e"/><path d="M9 32h30v4.500H9z" fill="#ffe9a6" stroke="#8a5f0a" stroke-width="1.400"/><g fill="#fff6d2" stroke="#8a5f0a" stroke-width="1.200"><circle cx="5" cy="11" r="3.200"/><circle cx="24" cy="4.500" r="3.200"/><circle cx="43" cy="11" r="3.200"/></g><circle cx="24" cy="25" r="3" fill="#7db4ff" stroke="#8a5f0a" stroke-width="1"/></svg>`;
const won = n => `${n} Skirmish${n === 1 ? '' : 'es'} won`;
const crownRow = (n, cls = '') => { const c = crownsIn(n).length; return `<button class="crn ${cls}" data-a="season" data-v="${esc(n)}"><span class="cs">${c ? crown(26).repeat(Math.min(c, 5)) : crown(26, 1)}</span><span class="grow num">${won(c)}</span><span class="dim sm">${c ? 'See' : 'Add'}</span></button>`; };
const verLine = (k, v) => { const ms = S.matches.filter(m => m.ver === v.id), t = tally(ms), l = verCards(k, v); return `${sum(l, c => c.qty)} cards, ${money(listUsd(l) + (usdOf(legend(k.legend) || { p: {} }) ?? 0))}${ms.length ? `, ${line(t)}` : ''}`; };
const trophy = c => `<button class="tro" data-a="crownView" data-v="${c.id}"><span class="ma">${c.legend ? art(c.legend) : panel('Skirmish', [], ['#3c5a78', '#1c2c40'], '', '')}</span>${crown(34)}<span class="grow"><b class="cut">${esc(c.name)}</b><span class="sm cut">${c.no ? `Version ${c.no}, ` : ''}${nice(c.date)}</span>${c.ev ? `<span class="sm cut">${esc(c.ev)}</span>` : ''}</span></button>`;
const hints = n => (me()?.wins || []).map(t => localDay(t)).filter((d, i, a) => a.indexOf(d) === i && seasonOf(d) === n && !S.crowns.some(c => c.date === d) && !(S.notSkirmish || []).includes(d));
function seasonSheet(n) {
  D = { season: n }; const l = crownsIn(n), h = hints(n);
  sheet(`<div class="row">${crown(44, !l.length)}<div><h2>${esc(shortSeason(n))}</h2><p class="dim">${won(l.length)}</p></div></div><div class="tros">${l.map(trophy).join('')}</div>
  ${h.map(d => `<div class="box"><b>You won an event on ${nice(d)}</b><p class="dim sm" style="margin:4px 0 12px">EloShowdown lists the win but not the event type. Was it a Skirmish?</p><div class="duo" style="margin:0"><button class="btn main" data-a="crownNew" data-d="${d}">Yes, crown it</button><button class="btn" data-a="notSk" data-d="${d}">No</button></div></div>`).join('')}
  <button class="btn ${h.length ? '' : 'main'} wide" style="margin-top:14px" data-a="crownNew">${ic('plus')}Add a Skirmish win</button>`);
}
function crownSheet(c) { // choose the deck, the exact version, and when it won
  D = { c }; const k = deckBy(c.deck), vs = k ? [...vers(k)].reverse() : []; if (k && !vs.some(v => v.id === c.ver)) c.ver = curVer(k).id;
  const evs = [...new Map(recent(S.matches).filter(m => m.deck === c.deck && m.ev && evKind(m.ev) === 'Skirmishes').map(m => [m.date, m])).values()].slice(0, 6);
  sheet(`<div class="row">${crown(44)}<h2>Crown a Skirmish win</h2></div><div class="f"><span>Which deck won?</span><div class="lgrid" style="margin:0">${S.decks.map(x => picTile(c.deck === x.id, 'cDeck', x.id, deckArt(x), esc(x.name))).join('')}${picTile(!c.deck, 'cDeck', '', panel('Another deck', [], ['#3c5a78', '#1c2c40'], '', ''), 'Another deck<span>Not in the app</span>')}</div></div>
  ${k ? `<div class="f"><span>Which version?</span><div class="list">${vs.map((v, i) => `<button class="line" data-a="cVer" data-v="${v.id}" aria-pressed="${c.ver === v.id}"><span class="radio ${c.ver === v.id ? 'on' : ''}"></span><span class="grow"><b style="display:block">Version ${v.no}${i ? '' : ', current'}</b><span class="dim sm num">From ${nice(v.at)}. ${verLine(k, v)}</span></span></button>`).join('')}</div></div>` : `<label class="f"><span>Deck name</span><input class="in" id="cName" value="${esc(c.name || '')}" placeholder="Example: Viktor Control" autocomplete="off"></label>`}
  ${evs.length ? `<div class="f"><span>Skirmishes you logged with it</span><div class="wrap">${evs.map(m => chip('cEv', m.date + '|' + (m.ev.st || m.ev.n), `${fmt(asDate(m.date), { month: 'short', day: 'numeric' })}, ${m.ev.st || m.ev.n}`, c.date === m.date)).join('')}</div></div>` : ''}
  <div class="two"><label class="f"><span>Date</span><input class="in" type="date" id="cDate" value="${c.date}" max="${dayOf()}"></label><label class="f"><span>Store (optional)</span><input class="in" id="cStore" value="${esc(c.ev || '')}" autocomplete="off"></label></div>
  <p class="gold" style="margin:14px 0">Counts toward ${esc(shortSeason(seasonOf(c.date)))}</p><button class="btn main wide" data-a="crownSave">Crown it</button>`);
  $('#cDate').onchange = () => { keepCrown(); const y = $('#sheetBody').scrollTop; crownSheet(c); $('#sheetBody').scrollTop = y; };
}
function keepCrown() { const c = D.c; c.date = $('#cDate').value || c.date; c.ev = $('#cStore').value.trim(); if ($('#cName')) c.name = $('#cName').value.trim(); return c; }
const reCrown = fn => { const c = keepCrown(), y = $('#sheetBody').scrollTop; fn(c); crownSheet(c); $('#sheetBody').scrollTop = y; };
const listText = l => l.length ? `<div class="list">${l.map(c => `<div class="line" style="min-height:46px"><span class="q num">${c.qty}</span><span class="grow cut">${esc(c.name)}</span><span class="num dim">${money(usdOf(byPid.get(c.pid) || { p: {} }) ?? c.usd)}</span></div>`).join('')}</div>` : '<p class="dim" style="padding:12px 0">No list was saved for it.</p>';
function crownView(c) { D = { crown: c }; sheet(`<div style="position:relative;height:190px;border-radius:22px;overflow:hidden;margin-bottom:14px">${c.legend ? art(c.legend, '', 1) : panel('Skirmish', [], ['#3c5a78', '#1c2c40'], '', '')}<span style="position:absolute;left:16px;bottom:14px">${crown(64)}</span></div><h2>${esc(c.name)}</h2><p>${c.no ? `Version ${c.no}, ` : ''}${esc(shortSeason(seasonOf(c.date)))}</p><p class="dim">${nice(c.date)}${c.ev ? ', ' + esc(c.ev) : ''}</p><h2 class="h">The winning list</h2>${listText(c.cards || [])}<button class="btn wide" style="margin-top:16px" data-a="crownDel">Remove this crown</button>`); }
function verSheet(k, v) { D = { k, v }; const now = v === curVer(k), n = S.crowns.filter(c => c.ver === v.id).length; sheet(`<h2>${esc(k.name)}, version ${v.no}</h2><p class="dim num" style="margin-top:4px">From ${nice(v.at)}. ${verLine(k, v)}</p>${n ? `<p class="gold row" style="margin-top:8px">${crown(24)}${won(n)}</p>` : ''}<button class="btn main wide" style="margin-top:14px" data-a="crownNew" data-k="${k.id}" data-v="${v.id}">Crown this version</button>${now ? '' : `<button class="btn wide" style="margin-top:10px" data-a="verUse">Play this list again</button>`}<div style="margin-top:10px">${listText(verCards(k, v))}</div>`); }

/* ---------- players: each phone picks its own ---------- */
const whoList = () => roster().map(p => `<button class="line" data-a="iam" data-v="${esc(p.id)}">${face2(p.name)}<span class="grow"><b style="display:block">${esc(p.name)}</b><span class="dim sm">${esc(p.rank ? `${tierName(p.rank.tier)}, ${p.rank.c || ''}` : 'No rank yet')}</span></span>${S.me === p.id || (DEMO && !S.me && p.id === '73073') ? '<span class="tag" style="background:var(--cream);color:#201a1a">You</span>' : ''}</button>`).join('');
const askBox = `<h2 class="h">Not on the list?</h2><p class="dim sm">Type your player name exactly as it shows in Riftbound event standings. Send the request to the friend who shared Matchbox with you, and your results show up after they add you.</p><div class="bar" style="margin-top:10px"><input class="in" id="askName" placeholder="Your player name" autocomplete="off" autocapitalize="off" aria-label="Your player name"><button class="btn main" data-a="ask">Send</button></div>`;
const playerSheet = () => sheet(`<h2>Who are you?</h2><p class="dim sm" style="margin-top:6px">This picks whose official results show on this phone.</p><div class="list">${whoList()}</div>${askBox}`);
const LINK = DEMO ? 'https://notbyjacobparis.github.io/matchbox/' : location.origin + location.pathname;
const inviteSheet = () => sheet(`<h2>Invite friends</h2><p class="dim" style="margin-top:6px">They get their own copy. Decks and matches stay on each person's phone.</p><ol class="steps"><li><b>Open the link</b><span>Safari on iPhone, Chrome on Android</span></li><li><b>Add to Home Screen</b><span>In the Share menu, or Chrome's menu</span></li><li><b>Pick their player name</b><span>In Stats, under Official results</span></li></ol><button class="btn main wide" data-a="shareApp">Share the link</button><h2 class="h">Adding a friend's results</h2><p class="dim sm">When a friend sends you their player name, add it to the players list in <b style="color:var(--ink)">config.json</b> on GitHub. Their results load with the next daily update.</p>`);

/* ---------- screens ---------- */
let tab = 'decks', deckId = null, wheelAt = 0, sMode = 'mine', sDeck = 'all', eType = 'all', eDay = '', eq = '', rYear = 'all', rAll = false, mAll = false, pMode = 'm', reelAt = 0;
const TABS = [['decks', 'box', 'Decks'], ['stats', 'pie', 'Stats'], ['rec', 'plus', 'Record'], ['events', 'cal', 'Events'], ['recap', 'book', 'Recap']];
const curBtn = () => `<button class="cur" data-a="cur" aria-label="Currency, now ${S.cur}. Tap to switch"><b class="${S.cur === 'USD' ? 'on' : ''}">USD</b><b class="${S.cur === 'CAD' ? 'on' : ''}">CAD</b></button>`;
const chip = (a, v, t, on, x = '') => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${x}${esc(t)}</button>`;
const fan = (t, p, b = '') => `<div class="empty"><div class="fan" aria-hidden="true">${[0, 2, 1, 3, 4].map((h, i) => `<i style="background:linear-gradient(155deg,${HUES[h][0]},${HUES[h][1]});transform:rotate(${(i - 2) * 13}deg)"></i>`).join('')}</div><h2>${t}</h2><p>${p}</p>${b}</div>`;
const head = (t, right = '', back) => { $('#top').innerHTML = `${back ? `<button class="round" data-a="${back}" aria-label="Back">${ic('back')}</button>` : ''}<h1 class="grow cut">${esc(t)}</h1>${right}`; };

function draw(still) {
  if (sDeck !== 'all' && !deckBy(sDeck)) sDeck = 'all';
  const m = $('#main'), keep = m.scrollTop, days = $('.days')?.scrollLeft, chips = $('.chips')?.scrollLeft; m.className = '';
  $('#tabs').innerHTML = TABS.map(([k, i, t]) => `<button data-a="tab" data-v="${k}" class="${k === 'rec' ? 'rec' : ''} ${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}>${k === 'rec' ? `<i>${ic(i)}</i>` : ic(i)}${t}</button>`).join('');
  ({ decks: deckId && deckBy(deckId) ? drawDeck : drawDecks, stats: drawStats, rec: drawRec, events: drawEvents, recap: drawRecap })[tab](m);
  if (!m.classList.contains('fix')) m.scrollTop = keep;
  if (days && $('.days')) $('.days').scrollLeft = days; if (chips && $('.chips')) $('.chips').scrollLeft = chips;
  if (!still) countUp();
}
const go = fn => { const run = () => { fn(); draw(); $('#main').scrollTop = 0; }; document.startViewTransition && !calm ? document.startViewTransition(run) : run(); };
function countUp() {
  if (calm) return;
  $$('[data-n]').forEach(el => { const to = +el.dataset.n, suf = el.dataset.s || '', t0 = performance.now(); const f = t => { if (!el.isConnected) return; const p = Math.min(1, (t - t0) / 800); el.textContent = Math.round(to * (1 - (1 - p) ** 3)) + suf; if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
const cnt = (n, s = '') => n == null ? '–' : `<span data-n="${Math.round(n)}" data-s="${s}">${Math.round(n)}${s}</span>`;
const pvNote = t => DEMO ? `<p class="pv">${t}</p>` : '';

function drawDecks(m) {
  deckId = null;
  head('Matchbox', `<button class="round" data-a="newDeck" aria-label="New deck">${ic('plus')}</button><button class="round" data-a="settings" aria-label="Settings and backup">${ic('more')}</button>${curBtn()}`);
  if (!S.decks.length) return m.innerHTML = fan('Add your first deck', 'Pick its legend and paste your list. Every match you record will count toward that deck.', `<button class="btn main" data-a="newDeck">${ic('plus')}New deck</button><button class="btn" data-a="settings">Restore a backup</button>`);
  const t = tally(S.matches), ds = [...S.decks].sort((a, b) => (recent(S.matches.filter(x => x.deck === b.id))[0]?.date || '').localeCompare(recent(S.matches.filter(x => x.deck === a.id))[0]?.date || ''));
  m.className = 'fix';
  m.innerHTML = `<div class="total"><span class="big num">${cnt(t.p, '%')}</span><span class="dim">${t.w} won, ${t.l} lost${t.d ? `, ${t.d} drawn` : ''}</span></div>${pvNote('Preview: sample decks and matches, real card prices')}
  <div class="wheel" id="wheel"><ul>${ds.map((k, i) => {
    const x = tally(S.matches.filter(y => y.deck === k.id)), c = tones(k.legend);
    return `<li><button class="folder" data-a="deck" data-v="${k.id}" data-i="${i}" style="background:linear-gradient(170deg,${c[0]},${c[1]})"><span class="fa">${deckArt(k, '', i < 4)}</span><span class="t"><h2>${esc(k.name)}</h2>${(n => n ? `<span class="cs" role="img" aria-label="${won(n)}">${crown(24).repeat(Math.min(n, 5))}${n > 5 ? `<b>${n}</b>` : ''}</span>` : '')(S.crowns.filter(c => c.deck === k.id).length)}<span class="sm">${esc(champ(k.legend))}${k.fmt === '2v2' ? ', 2v2' : ''}</span><span class="pc num">${pct(x.p)}</span><span class="foot"><span class="tag num">${line(x)}</span><span class="tag num">${money(deckUsd(k))}</span></span></span><span class="shade"></span></button></li>`;
  }).join('')}</ul></div>`;
  const w = $('#wheel'); { const top = Math.min(84, Math.max(54, (w.clientHeight - 136) / 2)); w.style.scrollPaddingTop = top + 'px'; w.querySelector('ul').style.padding = `${top}px 18px ${Math.max(100, w.clientHeight - 136 - top)}px`; }
  w.scrollTop = wheelAt; spin(); w.addEventListener('scroll', () => requestAnimationFrame(spin), { passive: true });
}
function spin() {
  const w = $('#wheel'); if (!w) return; wheelAt = w.scrollTop;
  w.querySelectorAll('.folder').forEach((el, i) => {
    const d = i - w.scrollTop / 136, a = Math.min(Math.abs(d), 4);
    el.style.zIndex = 50 - Math.round(a * 10); el.parentNode.style.zIndex = el.style.zIndex;
    if (!calm) { el.style.transform = `scale(${1 - a * .055}) rotate(${Math.max(-2, Math.min(2, d)) * -.9}deg)`; el.querySelector('.fa').style.transform = `translateY(${Math.max(-1.5, Math.min(1.5, d)) * -14}px)`; }
    el.lastElementChild.style.opacity = Math.min(.62, a * .22);
  });
}

function drawDeck(m) {
  const k = deckBy(deckId), ms = S.matches.filter(x => x.deck === k.id), t = tally(ms), mine = S.crowns.filter(c => c.deck === k.id).sort((a, b) => a.date < b.date ? 1 : -1), mu = matchups(ms).sort((a, b) => b.n - a.n || b.p - a.p);
  head(k.name, `<button class="round" data-a="editDeck" data-v="${k.id}" aria-label="Edit deck">${ic('more')}</button>${curBtn()}`, 'decks');
  m.innerHTML = `<div class="hero2">${deckArt(k, '', 1)}<button class="cam" data-a="pic" data-v="${k.id}">${ic('cam')}Picture</button><div class="in2">${donut(t, 104, `<b class="num">${cnt(t.p, '%')}</b>`)}<div class="grow"><h2>${esc(champ(k.legend))}</h2><p class="sm">${esc(title(k.legend))}</p><p class="sm">${doms(k.legend).map(d => DOM[d][0]).join(' and ') || 'Domains not listed yet'}</p></div></div></div>
  ${keys(t)}<button class="btn main wide" data-a="recWith" data-v="${k.id}">${ic('plus')}Record a match</button>
  <div class="crn solo"><span class="cs">${mine.length ? crown(26).repeat(Math.min(mine.length, 5)) : crown(26, 1)}</span><span class="grow num">${won(mine.length)}</span><button class="btn" style="min-height:44px" data-a="crownNew" data-k="${k.id}">Add a win</button></div>${mine.length ? `<div class="tros">${mine.map(trophy).join('')}</div>` : ''}
  ${ms.length ? turnTiles(t) + (mu.length ? `<h2 class="h">Against each legend <span class="dim">Tap to edit matches</span></h2>${muRows(mu)}` : '') : '<p class="dim" style="text-align:center;padding:16px">No matches with this deck yet.</p>'}
  <h2 class="h"><span class="grow">Cards <span class="dim">${sum(k.cards, c => c.qty)} in the list</span></span><span class="num">${money(deckUsd(k))}</span></h2>
  ${k.cards.length ? '<div id="reelBox"></div>' : ''}<button class="btn wide" style="margin-top:10px" data-a="editDeck" data-v="${k.id}">${ic('pen')}${k.cards.length ? 'Edit the list' : 'Paste a deck list'}</button>
  ${k.cards.length ? `<h2 class="h">Versions <span class="dim">Saved when the list changes</span></h2><div class="list">${[...vers(k)].reverse().map((v, i) => { const n = S.crowns.filter(c => c.ver === v.id).length; return `<button class="line" data-a="ver" data-k="${k.id}" data-v="${v.id}"><span class="grow"><b style="display:block">Version ${v.no}${i ? '' : ', current'}</b><span class="dim sm num">From ${nice(v.at)}. ${verLine(k, v)}</span></span>${n ? `<span class="cs">${crown(24).repeat(Math.min(n, 3))}</span>` : ''}</button>`; }).join('')}</div>` : ''}`;
  if (k.cards.length) reel($('#reelBox'), [...k.cards].sort((a, b) => (b.usd ?? 0) * b.qty - (a.usd ?? 0) * a.qty));
}
function reel(b, l) {
  b.innerHTML = `<div class="reel rin" id="reel" tabindex="0" role="group" aria-label="Cards, swipe sideways"><span class="edge"></span>${l.map(c => `<button class="slot" data-a="reelTap" aria-label="${esc(c.name)}"></button>`).join('')}<span class="edge"></span></div><div class="under" id="under" style="min-height:70px"></div>`;
  const r = $('#reel'), slots = [...r.querySelectorAll('.slot')], w = 188; r.style.setProperty('--w', w + 'px');
  slots.forEach(s => s.style.height = w * 88 / 63 + 'px'); let now = -1, tick = 0;
  const paint = () => {
    tick = 0; const x = r.scrollLeft / w, i = Math.max(0, Math.min(l.length - 1, Math.round(x)));
    slots.forEach((s, k) => {
      const d = k - x, a = Math.abs(d); if (a > 4) { if (s.firstChild) s.textContent = ''; return; }
      if (!s.firstChild) s.innerHTML = cardFace(l[k]);
      const e = Math.max(-1, Math.min(1, d)); s.style.zIndex = 20 - Math.round(a * 3);
      if (!calm) s.firstChild.style.transform = `translateX(${-e * 14 - (d - e) * w * .42}px) translateY(${Math.min(a, 3) * 7}px) rotateY(${-e * 26}deg) rotateZ(${e * 2.5}deg) scale(${1 - Math.min(a, 3) * .1})`;
    });
    if (i !== now) { now = reelAt = i; const c = l[i]; $('#under').innerHTML = `<h2 class="cut" style="font-size:20px">${c.qty} × ${esc(c.name)}</h2><p><span class="big num">${money(c.usd)}</span> <span class="dim sm">each</span></p>`; }
  };
  r.addEventListener('scroll', () => { tick ||= requestAnimationFrame(paint); }, { passive: true });
  r.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); r.scrollTo({ left: (now + d) * w, behavior: calm ? 'auto' : 'smooth' }); } };
  r.scrollLeft = Math.min(reelAt, l.length - 1) * w; paint();
}

/* stats */
function drawStats(m) {
  head('Stats');
  const seg = `<div class="bar"><div class="seg">${[['mine', 'My games'], ['off', 'Official results']].map(([v, t]) => `<button data-a="sMode" data-v="${v}" class="${sMode === v ? 'on' : ''}" aria-pressed="${sMode === v}">${t}</button>`).join('')}</div></div>`;
  if (sMode === 'off') return drawOfficial(m, seg);
  const ms = S.matches.filter(x => sDeck === 'all' || x.deck === sDeck), t = tally(ms);
  if (!S.matches.length) return m.innerHTML = seg + fan('No matches yet', 'Record one best of 3 and your win rate starts here.', `<button class="btn main" data-a="tab" data-v="rec">${ic('plus')}Record a match</button>`);
  const mu = matchups(ms), good = mu.filter(x => x.p >= 50).sort((a, b) => b.p - a.p || b.n - a.n), hard = mu.filter(x => !(x.p >= 50)).sort((a, b) => a.p - b.p || b.n - a.n), last = recent(ms);
  m.innerHTML = `${seg}<div class="chips">${chip('sDeck', 'all', 'Every deck', sDeck === 'all')}${S.decks.map(k => chip('sDeck', k.id, k.name, sDeck === k.id)).join('')}</div>${pvNote('Preview: sample matches')}
  <div style="width:min(66vw,250px);margin:6px auto 0">${donut(t, 250, `<b class="num">${cnt(t.p, '%')}</b><span>match win rate</span>`)}</div>${keys(t)}
  <p style="text-align:center" class="dim num">Single games: ${pct(t.gp)}, ${t.gw}–${t.gl}</p>
  ${turnTiles(t)}
  <h2 class="h">Last ${Math.min(20, ms.length)} matches <span class="dim">Up is a win, down is a loss</span></h2><div class="pip" role="img" aria-label="Results, oldest to newest">${last.slice(0, 20).reverse().map((x, i) => `<i class="${resOf(x).r}" style="animation-delay:${i * 30}ms"></i>`).join('')}</div>
  ${hard.length ? `<h2 class="h">Toughest matchups</h2>${muRows(hard)}` : ''}${good.length ? `<h2 class="h">Best matchups</h2>${muRows(good)}` : ''}
  <h2 class="h">Match history <span class="dim">Tap to edit</span></h2><div class="list">${last.slice(0, 60).map(x => { const r = resOf(x); return `<button class="line" data-a="match" data-v="${x.id}">${avatar(x.opp)}<span class="grow"><span class="cut" style="display:block">vs ${esc(x.opp || 'an unlisted legend')}</span><span class="dim sm cut" style="display:block">${esc(deckBy(x.deck)?.name || 'Deleted deck')}, ${fmt(asDate(x.date), { month: 'short', day: 'numeric' })}${x.ev ? ', ' + esc(x.ev.st || x.ev.n) : ''}</span></span><span class="${r.r === 'w' ? 'up' : r.r === 'l' ? 'down' : 'dim'}" style="font-weight:600">${WORD[r.r]} <span class="num">${r.w}–${r.l}</span></span></button>`; }).join('')}</div>`;
}
function drawOfficial(m, seg) {
  const d = me();
  if (!d && roster().length) return m.innerHTML = `${seg}<h2 class="h" style="margin-top:6px">Who are you?</h2><div class="list">${whoList()}</div>${askBox}`;
  if (!d) return m.innerHTML = seg + fan('No official results loaded', 'They come from EloShowdown once a day. Check your signal, then refresh in Settings.', '<button class="btn" data-a="refresh">Refresh now</button>');
  const s = d.seasons[0] || {}, all = { w: sum(d.seasons, x => x.w), l: sum(d.seasons, x => x.l), d: sum(d.seasons, x => x.d) }, q = missing();
  m.innerHTML = `${seg}${pvNote('Your real results, read December 26')}<button class="row mebtn" data-a="player">${face2(d.name)}<b class="grow cut" style="text-align:left">${esc(d.name)}</b><span class="dim sm">Change</span></button>
  <div style="width:min(60vw,220px);margin:4px auto 0">${donut(s, 220, `<b class="num">${cnt(rate(s.w, s.l), '%')}</b><span>this season</span>`)}</div>${keys(s)}${s.n ? crownRow(s.n, 'solo') : ''}
  <h2 class="h">Rank and rating this season</h2>${rankBox(d)}<div class="box" style="margin-top:10px;padding-bottom:8px"><div class="row num"><span class="grow"><b class="big" style="font-size:28px">${cnt(s.elo)}</b> <span class="dim sm">rating</span></span><span class="dim sm">Best ${s.peak}</span></div><svg id="plot" role="img" aria-label="Rating after each match"></svg></div>
  ${q.length ? `<h2 class="h">Fill in the details <span class="dim">${q.length} official results</span></h2><p class="dim sm">These results don't say which deck you played or who went first. Tap one to add it.</p><div class="queue">${q.slice(0, 30).map(p => `<button data-a="fill" data-t="${p.t}" data-r="${p.r}"><span class="dim sm">${fmt(new Date(p.t), { month: 'short', day: 'numeric' })}</span><b class="${p.r === 'w' ? 'up' : 'down'}">${WORD[p.r]}</b><span class="sm">Add details</span></button>`).join('')}</div>` : ''}
  ${peopleList()}
  <h2 class="h">Every season <span class="dim num">${line(all)} overall, ${pct(rate(all.w, all.l))}</span></h2><div class="seas">${d.seasons.map(seasonCard).join('')}</div>
  <p class="dim sm" style="margin-top:18px">Powered by <a href="https://eloshowdown.com" target="_blank" rel="noopener" style="color:var(--ink)">eloshowdown.com</a></p>`;
  plot(d.points);
}
function plot(p) {
  const el = $('#plot'); if (!p?.length) return el.remove(); const W = el.clientWidth, H = 190, v = [1000, ...p.map(x => x.elo)], lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * .16 || 10;
  const X = i => 6 + i / (v.length - 1) * (W - 52), Y = x => H - 24 - (x - lo + pad) / (hi - lo + 2 * pad) * (H - 40), pts = v.map((x, i) => `${X(i).toFixed(1)},${Y(x).toFixed(1)}`), n = v.length - 1;
  el.innerHTML = `<defs><linearGradient id="gr" x2="0" y2="1"><stop stop-color="#7db4ff" stop-opacity=".34"/><stop offset="1" stop-color="#7db4ff" stop-opacity="0"/></linearGradient></defs><path d="M${pts.join('L')}L${X(n)},${H - 22}L6,${H - 22}z" fill="url(#gr)"/><path d="M${pts.join('L')}" fill="none" stroke="#7db4ff" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(n)}" cy="${Y(v[n])}" r="5.5" fill="#f7f0e8"/><text x="${X(n) + 10}" y="${Y(v[n]) + 5}" style="fill:var(--ink);font-size:14px;font-weight:600">${v[n]}</text><text x="6" y="${H - 5}">${fmt(new Date(p[0].t), { month: 'short', day: 'numeric' })}</text><text x="${X(n)}" y="${H - 5}" text-anchor="end">${fmt(new Date(p[p.length - 1].t), { month: 'short', day: 'numeric' })}</text>`;
}

/* record */
const newDraft = (o = {}) => ({ deck: recent(S.matches)[0]?.deck || S.decks[0]?.id || null, opp: null, games: [{}, {}, {}], date: dayOf(), ev: null, who: '', note: '', ...o });
const D0 = () => { if (S.draft && !S.draft.edit && !S.draft.fill && S.draft.date !== dayOf() && !S.draft.opp && !S.draft.games.some(g => g.w)) S.draft = null; return S.draft ??= newDraft(); };
const third = d => { const a = d.games[0].w, b = d.games[1].w; return a && b && a !== b || !!d.games[2].w; };
const played = d => d.games.slice(0, third(d) ? 3 : 2).filter(g => g.w);
function drawRec(m) {
  const d = D0(), k = deckBy(d.deck), gs = played(d), r = resOf({ games: gs }), fresh = drawRec.key !== d.deck + '|' + d.opp; drawRec.key = d.deck + '|' + d.opp;
  head(d.edit ? 'Edit match' : 'Record', d.edit || d.opp || gs.length || d.fill ? '<button class="btn" style="min-height:44px" data-a="recClear">Clear</button>' : '');
  const g = (i) => `<div class="game" style="${fresh || (i === 2 && drawRec.n !== 3) ? `animation-delay:${i * 50}ms` : 'animation:none'}"><h3>${i + 1}</h3><div class="pair" role="group" aria-label="Game ${i + 1}, turn order">${[[1, 'First'], [2, 'Second']].map(([v, t]) => `<button data-a="gF" data-i="${i}" data-v="${v}" class="${d.games[i].f === v ? 'on' : ''}" aria-pressed="${d.games[i].f === v}">${t}</button>`).join('')}</div><div class="pair" role="group" aria-label="Game ${i + 1}, result">${[['w', 'Won'], ['l', 'Lost']].map(([v, t]) => `<button data-a="gW" data-i="${i}" data-v="${v}" class="${v} ${d.games[i].w === v ? 'on' : ''}" aria-pressed="${d.games[i].w === v}">${t}</button>`).join('')}</div></div>`;
  const n = third(d) ? 3 : 2, ready = k && gs.length;
  m.innerHTML = `<div class="vs" ${fresh ? '' : 'data-still'}><button class="me" data-a="pickDeck" aria-label="Your deck: ${esc(k?.name || 'choose')}"><span class="half">${k ? deckArt(k, '', 1) : `<span class="plusb">${ic('plus')}Your deck</span>`}</span>${k ? `<span class="cap"><b>${esc(k.name)}</b><span>Tap to change</span></span>` : ''}</button><button class="op" data-a="pickOpp" aria-label="Opponent: ${esc(d.opp || 'choose')}"><span class="half">${d.opp ? art(d.opp, '', 1) : `<span class="plusb">${ic('plus')}Opponent</span>`}</span>${d.opp ? `<span class="cap"><b>${esc(champ(d.opp))}</b><span>${esc(title(d.opp))}</span></span>` : ''}</button><span class="bolt">VS</span></div>
  ${d.fill ? `<p class="gold" style="padding-top:10px">Official result on ${nice(d.date)}: ${WORD[d.fill]}</p>` : ''}
  ${[...Array(n)].map((_, i) => g(i)).join('')}
  <button class="line" data-a="recMore" style="border:0"><span class="grow"><span style="display:block">${d.ev ? esc(d.ev.n) : 'Add an event, opponent name or notes'}</span><span class="dim sm">${d.date === dayOf() ? 'Today' : nice(d.date)}${d.who ? ', vs ' + esc(d.who) : ''}${d.note ? ', has notes' : ''}</span></span>${ic('pen')}</button>
  <button class="btn main wide" data-a="recSave" ${ready ? '' : 'disabled'}>${ready ? `Save ${r.w}–${r.l} ${WORD[r.r].toLowerCase()}` : k ? 'Mark who won game 1' : 'Choose your deck first'}</button>${ready && Math.max(r.w, r.l) < 2 ? '<p class="dim sm" style="text-align:center;margin-top:8px">Match not finished? Saving now records it as it stands.</p>' : ''}`;
  drawRec.n = n; if (!fresh) $$('.vs button').forEach(b => b.style.animation = 'none');
}
function slamCrown(c) {
  const k = deckBy(c.deck), el = document.createElement('div'); el.id = 'slam'; el.innerHTML = `${k ? deckArt(k, '', 1) : ''}<span class="drop">${crown(130)}</span><h2 class="gold" style="font-size:44px">Skirmish won</h2><p>${esc(c.name)}${c.no ? `, version ${c.no}` : ''}</p>`;
  document.body.append(el); const off = () => el.remove(); el.onclick = off; setTimeout(off, calm ? 1200 : 1900);
}
function slam(m) {
  const r = resOf(m), el = document.createElement('div'); el.id = 'slam';
  el.innerHTML = `${r.r === 'l' && m.opp ? art(m.opp, '', 1) : deckArt(deckBy(m.deck), '', 1)}<h2 class="${r.r === 'w' ? 'up' : r.r === 'l' ? 'down' : ''}">${WORD[r.r]} ${r.w}–${r.l}</h2><p>${esc(deckBy(m.deck).name)} is now at ${pct(tally(S.matches.filter(x => x.deck === m.deck)).p)}</p>`;
  document.body.append(el); const off = () => el.remove(); el.onclick = off; setTimeout(off, calm ? 1200 : 1700);
}

/* events */
const KIND = { skirmish: 'Skirmish', nexus: 'Nexus Night', other: 'Other' };
const evDay = e => localDay(e.t), evTime = e => new Date(e.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const inDays = s => { const n = Math.round((asDate(s) - asDate(dayOf())) / 864e5); return n < 0 ? 'Past' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`; };
const upcoming = () => (live()?.events || []).filter(e => evDay(e) >= dayOf());
const findEv = id => (live()?.events || []).find(e => e.id === id) || S.fav[id];
function drawEvents(m) {
  const all = upcoming(), cities = [...new Set((live()?.events || []).map(e => e.c))].sort();
  head('Events', `<select class="in" id="city" aria-label="City" style="width:auto;max-width:170px;min-height:44px">${(cities.length ? cities : [S.city]).map(c => `<option ${c === S.city ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`);
  $('#city').onchange = e => { S.city = e.target.value; eDay = ''; save(); draw(); };
  if (!live()?.events) return m.innerHTML = fan('No events loaded', 'The list updates once a day. Check your signal, then refresh.', '<button class="btn" data-a="refresh">Refresh now</button>');
  const here = all.filter(e => e.c === S.city), big = here.filter(e => e.s === 'skirmish').slice(0, 10);
  m.innerHTML = `${pvNote('Real listings, read December 26')}${big.length ? `<h2 class="h" style="margin-top:4px">Competitive</h2><div class="big-ev">${big.map(e => `<button class="bev" data-a="ev" data-v="${e.id}">${field(e.st)}<span class="when">${inDays(evDay(e))}</span><span class="x"><h3>${esc(e.n)}</h3><span class="sm">${esc(e.st)}</span><span class="sm num">${fmt(new Date(e.t), { weekday: 'short', month: 'short', day: 'numeric' })}, ${evTime(e)}, ${e.p} signed up</span></span></button>`).join('')}</div>` : ''}
  <h2 class="h">All events</h2><div class="bar"><input class="in" id="evq" type="search" placeholder="Search events or stores" value="${esc(eq)}" autocomplete="off" aria-label="Search events or stores"></div>
  <div class="chips">${[['all', 'All'], ['fav', 'Starred'], ['skirmish', 'Skirmishes'], ['nexus', 'Nexus Nights']].map(([v, t]) => chip('eType', v, t, eType === v, v === 'fav' ? ic('star') : '')).join('')}</div>
  <div class="days">${[...Array(30)].map((_, i) => { const s = dayAdd(dayOf(), i), l = here.filter(e => evDay(e) === s); return `<button class="day ${eDay === s ? 'on' : ''}" data-a="eDay" data-v="${s}" ${l.length ? '' : 'disabled'} aria-pressed="${eDay === s}" aria-label="${fmt(asDate(s), { month: 'long', day: 'numeric' })}, ${l.length} events">${fmt(asDate(s), { weekday: 'short' })}<b class="num">${asDate(s).getDate()}</b><i class="${l.some(e => e.s === 'skirmish') ? 'c' : l.length ? 'n' : ''}" style="${l.some(e => e.s === 'skirmish') ? 'width:22px' : ''}"></i></button>`; }).join('')}</div><div id="evs"></div>
  <p class="dim sm" style="margin-top:16px">A long gold bar marks a Skirmish day. Listings from <a style="color:var(--ink)" href="https://eloshowdown.com" target="_blank" rel="noopener">eloshowdown.com</a>. Check the official page before you travel.</p>`;
  $('#evq').oninput = e => { eq = e.target.value; evList(); }; evList();
}
function evList() {
  const q = flat(eq); let l = upcoming();
  if (eType === 'fav') { const have = new Set(l.map(e => e.id)); l = [...l.filter(e => S.fav[e.id] || S.stores.includes(e.st)), ...Object.values(S.fav).filter(e => !have.has(e.id) && evDay(e) >= dayOf())]; } else l = l.filter(e => e.c === S.city && (eType === 'all' || e.s === eType));
  l = l.filter(e => (!eDay || evDay(e) === eDay) && (!q || flat(e.n + ' ' + e.st).includes(q))).sort((a, b) => a.t < b.t ? -1 : 1);
  const by = {}; for (const e of l.slice(0, 120)) (by[evDay(e)] ??= []).push(e);
  $('#evs').innerHTML = Object.entries(by).map(([d, es]) => `<div class="list"><h3>${fmt(asDate(d), { weekday: 'long', month: 'long', day: 'numeric' })}</h3>${es.map(e => `<div class="ev"><button data-a="ev" data-v="${e.id}"><span class="tm num">${evTime(e)}</span><span class="grow"><span class="cut" style="display:block">${esc(e.n)}</span><span class="dim sm cut" style="display:block">${esc(e.st)}${e.c !== S.city ? ', ' + esc(e.c) : ''}</span><span class="kind ${e.s}">${KIND[e.s] || 'Other'}</span></span></button><button class="star ${S.fav[e.id] ? 'on' : ''}" data-a="fav" data-v="${e.id}" aria-pressed="${!!S.fav[e.id]}" aria-label="Star ${esc(e.n)}">${ic('star')}</button></div>`).join('')}</div>`).join('') || `<p class="dim" style="text-align:center;padding:26px 0">${eType === 'fav' ? 'Star an event or a store and it shows up here.' : 'Nothing matches that. Try another day or type.'}</p>`;
}

/* recap: one page, the whole picture */
const evKind = e => !e ? null : e.s === 'skirmish' || /skirmish/i.test(e.n) ? 'Skirmishes' : e.s === 'nexus' || /nexus/i.test(e.n) ? 'Nexus Nights' : 'Other events';
function streaks(ms) { // longest runs, oldest match first; a draw ends a run
  let best = 0, bad = 0, run = 0, kind = ''; const l = recent(ms).reverse();
  for (const m of l) { const r = resOf(m).r; if (r === 'd') { run = 0; kind = ''; continue; } run = r === kind ? run + 1 : 1; kind = r; if (r === 'w') best = Math.max(best, run); else bad = Math.max(bad, run); }
  return { best, bad, run, kind };
}
function months(ms) {
  const o = {}; for (const m of ms) (o[m.date.slice(0, 7)] ??= []).push(m);
  const ks = Object.keys(o).sort(), out = []; let [y, m] = ks[ks.length - 1].split('-').map(Number); const first = ks[0];
  for (let i = 0; i < 12; i++) { const k = `${y}-${String(m).padStart(2, '0')}`; out.unshift({ k, ...tally(o[k] || []) }); if (k <= first && i >= 5) break; if (!--m) { m = 12; y--; } }
  return out;
}
function drawRecap(m) {
  head('Recap', curBtn());
  if (!S.matches.length) return m.innerHTML = fan('Your recap builds itself', 'Every match you record adds to your months, decks, events and streaks.', `<button class="btn main" data-a="tab" data-v="rec">${ic('plus')}Record a match</button>`);
  const ys = [...new Set(S.matches.map(x => x.date.slice(0, 4)))].sort().reverse(); if (rYear !== 'all' && !ys.includes(rYear)) rYear = 'all';
  const ms = S.matches.filter(x => rYear === 'all' || x.date.startsWith(rYear)), t = tally(ms), st = streaks(ms), mo = months(ms), top = Math.max(1, ...mo.flatMap(x => [x.w, x.l]));
  const per = S.decks.map(k => ({ k, ...tally(ms.filter(x => x.deck === k.id)) })).filter(x => x.n).sort((a, b) => b.n - a.n), faced = matchups(ms).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const ends = { '2–0': 0, '2–1': 0, '1–2': 0, '0–2': 0 }; let odd = 0; for (const x of ms) { const r = resOf(x), k = `${r.w}–${r.l}`; k in ends ? ends[k]++ : odd++; } const eTop = Math.max(1, ...Object.values(ends));
  const by = f => { const o = {}; for (const x of ms) { const k = f(x); if (k) (o[k] ??= []).push(x); } return Object.entries(o).map(([name, l]) => ({ ...tally(l), name, ev: l.find(x => x.ev)?.ev.n })).sort((a, b) => b.n - a.n); };
  const kinds = by(x => evKind(x.ev)), places = by(x => x.ev?.st), days = by(x => x.date), bestDay = [...days].filter(x => x.w > 1).sort((a, b) => (b.w - b.l) - (a.w - a.l) || b.w - a.w)[0], busy = days[0];
  const g = [0, 1, 2].map(i => { const l = ms.map(x => x.games[i]?.w); return { w: l.filter(x => x === 'w').length, l: l.filter(x => x === 'l').length }; });
  const cards = new Map(); for (const { k } of per) for (const c of k.cards) if (c.usd != null && (!cards.has(c.pid) || c.qty > cards.get(c.pid).qty)) cards.set(c.pid, { ...c, deck: k.name });
  const dear = [...cards.values()].sort((a, b) => b.usd - a.usd).slice(0, 6), off = me(), all = off && { w: sum(off.seasons, x => x.w), l: sum(off.seasons, x => x.l), d: sum(off.seasons, x => x.d) };
  const when = s => fmt(asDate(s), { month: 'short', day: 'numeric' });
  m.innerHTML = `${ys.length > 1 ? `<div class="chips">${chip('rYear', 'all', 'All time', rYear === 'all')}${ys.map(y => chip('rYear', y, y, rYear === y)).join('')}</div>` : ''}${pvNote('Preview: sample matches, real official record')}
  <div class="rtop">${per[0] ? deckArt(per[0].k, '', 1) : ''}<div class="in3"><b class="num">${cnt(t.n)}</b><h2>matches${rYear === 'all' ? '' : ' in ' + rYear}</h2><p class="num">${t.w} won, ${t.l} lost${t.d ? `, ${t.d} drawn` : ''}. ${pct(t.p)} win rate.</p></div></div>
  <div class="facts num"><div><b>${cnt(t.gw + t.gl)}</b>single games</div><div><b>${cnt(days.length)}</b>days played</div><div><b>${cnt(st.best)}</b>best win streak</div></div>
  ${(l => `<div class="crn solo"><span class="cs">${l.length ? crown(26).repeat(Math.min(l.length, 5)) : crown(26, 1)}</span><span class="grow num">${won(l.length)}</span><button class="btn" style="min-height:44px" data-a="crownNew">Add a win</button></div>${l.length ? `<div class="tros">${l.map(trophy).join('')}</div>` : ''}`)(S.crowns.filter(c => rYear === 'all' || c.date.startsWith(rYear)).sort((a, b) => a.date < b.date ? 1 : -1))}

  <h2 class="h">Month by month <span class="dim">Wins up, losses down</span></h2>
  <div class="mon" role="img" aria-label="${mo.map(x => `${x.k}: ${x.w} won, ${x.l} lost`).join('; ')}">${mo.map((x, i) => `<div><span class="u"><em class="num">${x.w || ''}</em><i class="w" style="height:${x.w / top * 62}px;animation-delay:${i * 45}ms"></i></span><span class="dn"><i class="l" style="height:${x.l / top * 62}px;animation-delay:${i * 45}ms"></i><em class="num">${x.l || ''}</em></span><small>${fmt(asDate(x.k + '-01'), { month: 'short' })}</small></div>`).join('')}</div>

  <h2 class="h">Decks you played <span class="dim num">${per.length} worth ${money(sum(per, x => deckUsd(x.k)))}</span></h2>
  <div class="rail">${per.map(x => `<button class="dk" data-a="deckGo" data-v="${x.k.id}">${deckArt(x.k)}<span><b>${esc(x.k.name)}</b><span class="num">${x.n} matches, ${pct(x.p)}</span><span class="num">${money(deckUsd(x.k))}</span>${wl(x)}</span></button>`).join('')}</div>

  <h2 class="h">How matches end</h2>
  <div class="ends">${Object.entries(ends).map(([k, n]) => `<div class="row"><b class="num">${k}</b><span class="wl"><i class="${k[0] === '2' ? 'w' : 'l'}" style="width:${n / eTop * 100}%"></i></span><span class="num">${n}</span></div>`).join('')}</div>${odd ? `<p class="dim sm" style="margin-top:8px">${odd} more ended early or in a draw.</p>` : ''}
  <div class="facts num" style="margin-top:14px">${g.map((x, i) => `<div><b>${pct(rate(x.w, x.l))}</b>of game ${i + 1}s won</div>`).join('')}</div>

  ${kinds.length ? `<h2 class="h">Where you play</h2><div class="list">${kinds.concat(places.slice(0, 4)).map(x => `<div class="line"><span class="grow"><span class="row"><span class="grow cut">${esc(x.name)}</span><span class="num sm">${line(x)}</span><b class="num" style="width:48px;text-align:right">${pct(x.p)}</b></span>${wl(x)}</span></div>`).join('')}</div>` : ''}

  ${bestDay || busy ? `<h2 class="h">Days to remember</h2><div class="duo" style="margin-top:0">${bestDay ? `<div class="tile"><b class="big up num" style="font-size:32px">${line(bestDay)}</b><h3>Best day</h3><p class="dim sm">${when(bestDay.name)}${bestDay.ev ? ', ' + esc(bestDay.ev) : ''}</p></div>` : ''}<div class="tile"><b class="big num" style="font-size:32px">${st.kind ? st.run : 0}</b><h3>${st.kind === 'l' ? 'Losses' : 'Wins'} in a row now</h3><p class="dim sm">Longest losing run: ${st.bad}</p></div></div>` : ''}

  ${faced.length ? `<h2 class="h">Legends you faced <span class="dim num">${faced.length} of ${LEGENDS.length}</span></h2><div class="lgrid" style="margin-top:0">${faced.slice(0, rAll ? 99 : 9).map(x => `<button class="lg tall" data-a="leg" data-v="${esc(x.name)}">${art(x.name)}<b>${esc(champ(x.name))}<span>${esc(title(x.name))}</span><span class="num">${line(x)} in ${x.n}</span></b></button>`).join('')}</div>${faced.length > 9 && !rAll ? `<button class="btn wide" style="margin-top:10px" data-a="rAll">Show all ${faced.length}</button>` : ''}` : ''}

  ${dear.length ? `<h2 class="h">Priciest cards you play</h2><div class="rail">${dear.map(c => `<div class="pc2">${cardFace(c)}<b class="num">${money(c.usd)}</b><span class="dim cut">${esc(c.name)}</span></div>`).join('')}</div>` : ''}

  ${peopleTiles()}
  ${off ? `<h2 class="h">Official career</h2><div class="box" style="margin-top:0"><div class="row" style="gap:16px"><span style="width:104px;flex:none">${donut(all, 104, `<b class="num">${pct(rate(all.w, all.l))}</b>`)}</span><div class="grow"><p class="num" style="font-size:18px;font-weight:600">${all.w} won, ${all.l} lost, ${all.d} drawn</p><p class="dim sm num">${sum(off.seasons, x => x.ev)} tournaments over ${off.seasons.length} seasons. Best rating ${Math.max(...off.seasons.map(x => x.peak))}.</p></div></div><button class="btn wide" style="margin-top:14px" data-a="offGo">See every season</button></div>` : ''}`;
}

/* ---------- sheets ---------- */
let D = null, onClose = null, lastFocus = null;
const sheetOpen = () => !$('#sheet').hidden;
function sheet(html, close) { if (!sheetOpen()) { lastFocus = document.activeElement; $('#toast').hidden = true; } $('#sheetBody').innerHTML = html; $('#sheet').hidden = $('#shade').hidden = false; $('#sheetBody').scrollTop = 0; onClose = close || null; }
function shut() { if (!sheetOpen()) return; $('#sheet').hidden = $('#shade').hidden = true; $('#sheet').style.transform = ''; const f = onClose; onClose = null; if (f) f(); $('#sheetBody').innerHTML = ''; D = null; draw(true); lastFocus?.isConnected && lastFocus.focus({ preventScroll: true }); }
{ let y0 = null, dy = 0; const g = $('#grab'), s = $('#sheet');
  g.onpointerdown = e => { y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (y0 != null) { dy = Math.max(0, e.clientY - y0); s.style.transform = `translateY(${dy}px)`; } };
  g.onpointerup = g.onpointercancel = () => { y0 = null; if (dy > 90) shut(); else s.style.transform = ''; }; }
addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
let toastT, undoF = null;
function toast(t, undo, label = 'Undo') { const el = $('#toast'); clearTimeout(toastT); undoF = undo || null; el.innerHTML = `<span class="grow">${esc(t)}</span>${undo ? `<button data-a="undo">${label}</button>` : ''}`; el.hidden = false; toastT = setTimeout(() => { el.hidden = true; undoF = null; }, undo ? 7000 : 4000); }
function undoable(t, fn) { const was = structuredClone({ decks: S.decks, matches: S.matches, crowns: S.crowns }); fn(); saveNow(); toast(t, () => Object.assign(S, was)); }

function legendSheet(head2, on, then) {
  D = { then }; const seen = [...new Set(recent(S.matches).map(m => m.opp).filter(Boolean))];
  sheet(`<h2>${head2}</h2><input class="in" id="lq" type="search" placeholder="Search legends" autocomplete="off" style="margin-top:12px" aria-label="Search legends"><div id="lgs"></div>`);
  const paint = () => { const q = flat($('#lq').value), l = LEGENDS.filter(x => !q || flat(x.n).includes(q)).sort((a, b) => { const i = seen.indexOf(a.n), j = seen.indexOf(b.n); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.n.localeCompare(b.n); });
    $('#lgs').innerHTML = l.length ? `<div class="lgrid">${l.map(x => `<button class="lg ${on === x.n ? 'on' : ''}" data-a="lg" data-v="${esc(x.n)}">${art(x.n)}<b>${esc(champ(x.n))}<span>${esc(title(x.n))}</span></b></button>`).join('')}</div>` : `<p class="dim" style="padding:24px 0">${LEGENDS.length ? 'No legend by that name.' : 'The legend list has not loaded yet. Check your signal.'}</p>`; };
  $('#lq').oninput = paint; paint();
}
function deckSheet(k) {
  const isNew = !k; k = k ? structuredClone(k) : { id: uid(), name: '', legend: '', fmt: '1v1', cards: [], made: Date.now() };
  const text = k.cards.map(c => `${c.qty} ${c.name}`).join('\n');
  const paint = () => {
    const nm = $('#dName')?.value ?? k.name, tx = $('#dList')?.value ?? text;
    sheet(`<h2>${isNew ? 'New deck' : 'Edit deck'}</h2><button data-a="dLegend" style="position:relative;display:block;width:100%;height:150px;border-radius:22px;overflow:hidden;margin-top:14px;text-align:left" aria-label="Choose legend">${k.legend ? art(k.legend, 'wide', 1) + `<span class="tag" style="position:absolute;left:14px;bottom:14px;background:#000c;font-size:15px;padding:6px 14px">${esc(champ(k.legend))}, tap to change</span>` : `<span style="position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:6px;background:var(--panel)">${ic('plus')}Choose the legend</span>`}</button>
    <label class="f"><span>Deck name</span><input class="in" id="dName" value="${esc(nm)}" placeholder="${k.legend ? esc(champ(k.legend)) : 'Example: Irelia Tempo'}" autocomplete="off"></label>
    <div class="f"><span>Format</span><div class="seg">${['1v1', '2v2'].map(v => `<button data-a="dFmt" data-v="${v}" class="${k.fmt === v ? 'on' : ''}" aria-pressed="${k.fmt === v}">${v}</button>`).join('')}</div></div>
    <label class="f"><span>Deck list, one card per line</span><textarea class="in" id="dList" placeholder="3 Irelia, Fervent&#10;3 Defiant Dance">${esc(tx)}</textarea></label><p class="dim sm" id="dMsg" style="margin:8px 0">Prices come from TCGplayer's market price, using the regular version of each card.</p>
    <button class="btn main wide" data-a="dSave">Save deck</button>${isNew ? '' : '<button class="btn wide" style="margin-top:10px" data-a="dDelete">Delete deck</button>'}`);
  };
  D = { k, isNew, paint }; paint(); D = { k, isNew, paint };
}
const picTile = (on, a, v, inner, label) => `<button class="lg tall ${on ? 'on' : ''}" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${inner}<b>${label}</b></button>`;
const printings = n => CARDS.filter(c => c.ty === 'Legend' && c.n === n && !c.t.includes('Metal')).sort((a, b) => fancy(a) - fancy(b));
const verWord = c => c.t.filter(x => x !== 'Promo')[0] || (c.r === 'Promo' ? 'Promo' : c.r === 'Showcase' ? 'Showcase' : 'Regular');
function picSheet(k) { // choose what fills a deck's preview
  D = { k }; const own = S.pics['deck:' + k.id], seen = new Set(), l = [...printings(k.legend), ...k.cards.map(c => byPid.get(c.pid)).filter(c => c && c.ty !== 'Rune')].filter(c => !seen.has(c.id) && seen.add(c.id)), now = own ? 'own' : k.cover || legend(k.legend)?.id;
  sheet(`<h2>Deck picture</h2><p class="dim sm" style="margin-top:6px">Pick any card in ${esc(k.name)}, or use your own photo.</p><div style="position:relative;height:150px;border-radius:22px;overflow:hidden;margin:12px 0">${deckArt(k, '', 1)}</div>
  <button class="btn wide" data-a="ownPic" data-v="deck:${k.id}">${ic('cam')}${own ? 'Change your photo' : 'Use your own photo'}</button>${own ? `<button class="btn wide" style="margin-top:10px" data-a="dropPic" data-v="deck:${k.id}">Remove your photo</button>` : ''}
  <div class="lgrid">${l.map(c => picTile(now === c.id, 'cover', c.id, cardArt(c), `${esc(c.ty === 'Legend' ? champ(c.n) : c.n)}<span>${esc(c.ty === 'Legend' ? verWord(c) + ' legend' : c.ty)}</span>`)).join('')}</div>`);
}
const matchLine = (m, from) => { const r = resOf(m); return `<button class="line mline" data-a="match" data-v="${m.id}" ${from ? 'data-from="1"' : ''}><span class="grow"><b class="cut" style="display:block">${esc(deckBy(m.deck)?.name || 'Deleted deck')}</b><span class="dim sm cut" style="display:block">${esc([nice(m.date), m.ev?.st || m.ev?.n, m.who && 'vs ' + m.who].filter(Boolean).join(', '))}</span><span class="gms">${m.games.map(g => `<i class="${g.w}">${g.w === 'w' ? 'W' : g.w === 'l' ? 'L' : 'D'}${g.f ? `<small>${g.f === 1 ? '1st' : '2nd'}</small>` : ''}</i>`).join('')}</span>${m.note ? `<span class="dim sm cut" style="display:block;margin-top:5px">${esc(m.note)}</span>` : ''}</span><span class="${r.r === 'w' ? 'up' : r.r === 'l' ? 'down' : 'dim'}" style="font-weight:600">${WORD[r.r]} <span class="num">${r.w}–${r.l}</span></span><span class="dim">${ic('pen')}</span></button>`; };

/* editing a match: works on a copy, nothing changes until Save */
let E = null;
const editBits = () => JSON.stringify([E.m.deck, E.m.opp, E.m.date, E.m.ver, E.m.who, E.m.note, E.m.ev?.n || '', played(E.m)]);
function startEdit(m, from) { const c = structuredClone(m); while (c.games.length < 3) c.games.push({}); c.who ||= ''; c.note ||= ''; E = { m: c, from }; E.was = editBits(); editSheet(); }
function keepEdit() {
  const m = E.m; if (!$('#eDate')) return; m.date = $('#eDate').value || m.date; m.who = $('#eWho').value.trim(); m.note = $('#eNote').value.trim();
  const t = $('#eEv').value.trim(); if (t !== (m.ev?.n || '')) m.ev = t ? { id: 'own:' + flat(t) + m.date, n: t } : null;
}
const leftEdit = () => { keepEdit(); if (E && editBits() !== E.was) { const mine = E; toast('Your edits were not saved', () => { E = mine; editSheet(); }, 'Keep editing'); } E = null; };
function editSheet() {
  D = {}; const m = E.m, k = deckBy(m.deck), vs = k ? vers(k) : [], y = $('#eDate') ? $('#sheetBody').scrollTop : 0, near = (live()?.events || []).filter(e => evDay(e) === m.date && e.c === S.city).slice(0, 8);
  const g = i => `<div class="game" style="animation:none"><h3>${i + 1}</h3><div class="pair" role="group" aria-label="Game ${i + 1}, turn order">${[[1, 'First'], [2, 'Second']].map(([v, t]) => `<button data-a="eF" data-i="${i}" data-v="${v}" class="${m.games[i].f === v ? 'on' : ''}" aria-pressed="${m.games[i].f === v}">${t}</button>`).join('')}</div><div class="pair" role="group" aria-label="Game ${i + 1}, result">${[['w', 'Won'], ['l', 'Lost']].map(([v, t]) => `<button data-a="eW" data-i="${i}" data-v="${v}" class="${v} ${m.games[i].w === v ? 'on' : ''}" aria-pressed="${m.games[i].w === v}">${t}</button>`).join('')}</div></div>`;
  const gs = played(m), r = resOf({ games: gs });
  sheet(`<div class="row"><h2 class="grow">Edit match</h2><b class="${r.r === 'w' ? 'up' : r.r === 'l' ? 'down' : 'dim'} num" style="font-size:19px">${gs.length ? `${WORD[r.r]} ${r.w}–${r.l}` : 'No result'}</b></div>
  <button class="opb" data-a="eOpp" aria-label="Opponent: ${esc(m.opp || 'not chosen')}. Tap to change">${m.opp ? art(m.opp, 'wide', 1) : ''}<span><b>${esc(m.opp ? champ(m.opp) : 'Choose the opponent')}</b>${esc(m.opp ? title(m.opp) : 'Which legend did you play?')}</span><em>Change</em></button>
  ${[0, 1, ...(third(m) ? [2] : [])].map(g).join('')}
  <div class="f"><span>Your deck</span><div class="wrap">${S.decks.map(d => chip('eDeck', d.id, d.name, d.id === m.deck)).join('')}</div></div>
  ${vs.length > 1 ? `<div class="f"><span>Version you played</span><div class="wrap">${[...vs].reverse().map(v => chip('eVer', v.id, `Version ${v.no}`, v.id === m.ver)).join('')}</div></div>` : ''}
  <label class="f"><span>Date</span><input class="in" type="date" id="eDate" value="${m.date}" max="${dayOf()}"></label>
  <label class="f"><span>Event</span><input class="in" id="eEv" value="${esc(m.ev?.n || '')}" placeholder="Event name (optional)" autocomplete="off"></label>${near.length ? `<div class="wrap" style="margin-top:8px">${near.map(e => chip('eEvt', e.id, e.st || e.n, m.ev?.id === e.id)).join('')}</div>` : ''}
  <label class="f"><span>Opponent's name</span><input class="in" id="eWho" value="${esc(m.who)}" placeholder="Optional" autocomplete="off"></label>
  <label class="f"><span>Notes and key cards</span><textarea class="in" style="min-height:100px" id="eNote">${esc(m.note)}</textarea></label>
  <button class="btn main wide" style="margin-top:18px" data-a="eSave">Save changes</button><button class="btn wide" style="margin-top:10px" data-a="eDel">Delete match</button>`, leftEdit);
  $('#sheetBody').scrollTop = y; $('#eDate').onchange = () => { keepEdit(); editSheet(); };
}
const editTo = fn => { keepEdit(); fn(E.m); editSheet(); };
const afterEdit = opp => { const back = E.from; E = null; onClose = null; if (back && opp && S.matches.some(m => m.opp === opp)) { draw(true); legSheet(opp); } else shut(); };
function legSheet(n) {
  D = { leg: n }; const ms = recent(S.matches.filter(m => m.opp === n)), t = tally(ms), own = S.pics['leg:' + n], ps = printings(n), now = own ? 'own' : S.look[n] || legend(n)?.id;
  sheet(`<div style="position:relative;height:170px;border-radius:22px;overflow:hidden">${art(n, 'wide', 1)}</div><h2 style="margin-top:14px">${esc(champ(n))}</h2><p>${esc(title(n))}</p><p class="dim sm">${doms(n).map(d => DOM[d][0]).join(' and ') || 'Domains not listed yet'}</p>
  ${ms.length ? keys(t) : ''}<h2 class="h">Your matches <span class="dim">${ms.length ? 'Tap one to edit it' : 'None yet'}</span></h2>${ms.length ? `<div class="list">${ms.map(m => matchLine(m, 1)).join('')}</div>` : ''}<button class="btn wide" style="margin-top:12px" data-a="addVs" data-v="${esc(n)}">${ic('plus')}Add a match against ${esc(champ(n))}</button>
  <h2 class="h">Picture for this legend</h2>${ps.length > 1 ? `<div class="lgrid" style="margin:0 0 12px">${ps.map(c => picTile(now === c.id, 'look', c.id, cardArt(c), `${esc(verWord(c))}<span>${esc(c.s)} ${esc(c.num)}</span>`)).join('')}</div>` : ''}<button class="btn wide" data-a="ownPic" data-v="leg:${esc(n)}">${ic('cam')}${own ? 'Change your photo' : 'Use your own photo'}</button>${own ? `<button class="btn wide" style="margin-top:10px" data-a="dropPic" data-v="leg:${esc(n)}">Remove your photo</button>` : ''}`);
}
const picAgain = key => key.startsWith('deck:') ? picSheet(deckBy(key.slice(5))) : legSheet(key.slice(4));
async function shrink(f) { // keeps photos small enough to save on the phone
  const u = URL.createObjectURL(f), i = new Image(); i.src = u;
  try { await i.decode(); const k = Math.min(1, 900 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#111414'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82); }
  finally { URL.revokeObjectURL(u); }
}
function parseList(text) {
  const out = [], miss = [];
  for (let s of text.split(/\r?\n/)) {
    s = s.trim(); if (!s || /^(\/\/|#)/.test(s) || /^(main ?deck|deck|sideboard|legend|champion|battlefields?|runes?|units?|spells?|gear)\b[^,]*:?$/i.test(s) && !/^\d/.test(s)) continue;
    const m = s.match(/^(?:(\d+)\s*x?\s+)?(.+?)(?:\s+[([][A-Za-z0-9]{2,5}[)\]].*)?(?:\s+[A-Z]{3}-\S+)?$/), n = flat(m[2].replace(/\s+-\s+/, ', ')), qty = Math.max(1, Math.min(99, +(m[1] || 1)));
    const hit = CARDS.filter(c => flat(c.n) === n).sort((a, b) => fancy(a) - fancy(b) || (usdOf(a) ?? 1e9) - (usdOf(b) ?? 1e9))[0];
    if (!hit) { miss.push(s); continue; } if (hit.ty === 'Legend') continue;
    const old = out.find(c => c.pid === hit.id); old ? old.qty += qty : out.push({ pid: hit.id, name: hit.n, qty, usd: usdOf(hit) });
  }
  return { out, miss };
}
function moreSheet() {
  const d = S.draft, near = (live()?.events || []).filter(e => evDay(e) === d.date && (e.c === S.city || S.fav[e.id])); if (d.ev && !near.some(e => e.id === d.ev.id)) near.unshift(d.ev);
  sheet(`<h2>Match details</h2><label class="f"><span>Date</span><input class="in" type="date" id="mDate" value="${d.date}"></label><div class="f"><span>Event</span>${near.length ? `<div class="wrap">${chip('mEv', '', 'None', !d.ev)}${near.map(e => chip('mEv', e.id, e.st || e.n, d.ev?.id === e.id)).join('')}</div>` : ''}<input class="in" id="mEvT" style="margin-top:8px" placeholder="Or type an event name" value="${esc(d.ev && !d.ev.st ? d.ev.n : '')}" autocomplete="off" aria-label="Event name"></div><label class="f"><span>Opponent's name (optional)</span><input class="in" id="mWho" value="${esc(d.who)}" autocomplete="off"></label><label class="f"><span>Notes and key cards</span><textarea class="in" style="min-height:110px" id="mNote">${esc(d.note)}</textarea></label><button class="btn main wide" style="margin-top:16px" data-a="close">Done</button>`, keepMore);
  $('#mDate').onchange = () => { keepMore(); if (d.ev?.st) d.ev = null; moreSheet(); };
}
function keepMore() { const d = S.draft; if (!$('#mWho')) return; d.date = $('#mDate').value || dayOf(); d.who = $('#mWho').value.trim(); d.note = $('#mNote').value.trim(); const t = $('#mEvT').value.trim(); if (t) d.ev = { id: 'own:' + flat(t) + d.date, n: t }; else if (d.ev && !d.ev.st) d.ev = null; save(); }
function evSheet(e) {
  const f = !!S.fav[e.id], st = S.stores.includes(e.st), mine = S.matches.filter(m => m.ev?.id === e.id);
  sheet(`<div style="position:relative;height:150px;border-radius:22px;overflow:hidden;margin-bottom:14px">${field(e.st)}</div><span class="kind ${e.s}">${KIND[e.s] || 'Other'}</span><h2 style="margin:8px 0 6px">${esc(e.n)}</h2><p>${fmt(new Date(e.t), { weekday: 'long', month: 'long', day: 'numeric' })}, ${evTime(e)}</p><p class="dim">${esc(e.st)}, ${esc(e.c)}. ${e.p} signed up when last checked.</p>${mine.length ? `<div style="margin-top:12px">${keys(tally(mine))}</div>` : ''}
  <div class="duo"><button class="btn" data-a="fav" data-v="${e.id}" aria-pressed="${f}"><span class="star ${f ? 'on' : ''}" style="width:auto">${ic('star')}</span>${f ? 'Starred' : 'Star event'}</button><button class="btn" data-a="favSt" data-v="${e.id}" aria-pressed="${st}"><span class="star ${st ? 'on' : ''}" style="width:auto">${ic('star')}</span>${st ? 'Store starred' : 'Star store'}</button></div>
  <button class="btn main wide" style="margin-top:10px" data-a="recAt" data-v="${e.id}">${ic('plus')}Record matches here</button><a class="btn wide" style="margin-top:10px;text-decoration:none;color:inherit" href="https://playriftbound.com/en-US/events/${encodeURIComponent(e.id)}" target="_blank" rel="noopener">Fee, seats and sign-up</a><a class="btn wide" style="margin-top:10px;text-decoration:none;color:inherit" href="https://maps.apple.com/?q=${encodeURIComponent(e.st + ', ' + e.c)}" target="_blank" rel="noopener">Directions</a>`);
}
function settings() {
  const u = live()?.updated;
  sheet(`<h2>Settings</h2><p class="dim" style="margin:8px 0 14px">${S.matches.length} matches and ${S.decks.length} decks, saved on this phone.${u ? ` Events and official results last updated ${new Date(u).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.` : ''}${S.rate ? ` 1 USD = ${S.rate.v} CAD.` : ''}</p>
  <button class="btn main wide" data-a="invite">Invite friends</button><button class="btn wide" style="margin-top:10px" data-a="player">Player: ${esc(me()?.name || 'not chosen')}</button><button class="btn wide" style="margin-top:10px" data-a="refresh">Refresh everything</button><button class="btn wide" style="margin-top:10px" data-a="checkApp">Check for app updates</button><button class="btn wide" style="margin-top:10px" data-a="backup">Back up to a file</button><button class="btn wide" style="margin-top:10px" data-a="restore">Restore a backup</button>
  <p class="dim sm" style="margin-top:18px">Matchbox version ${VERSION}. Updates never touch your decks or matches.</p><p class="dim sm" style="margin-top:10px">Win rate is wins divided by wins plus losses, so draws don't count.</p><p class="dim sm" style="margin-top:10px">Official results and event listings: eloshowdown.com. Prices: TCGplayer through TCGCSV. Card images: Riot Games, through Riftcodex, and TCGplayer.</p><p class="dim sm" style="margin-top:10px">Matchbox was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.</p>`);
}

async function send(text, copied) {
  try { if (!DEMO && navigator.share) return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast(DEMO ? copied : copied.replace(' It works once the site is live.', '')); } catch { toast('Could not copy. Try again from your phone\'s browser.'); }
}
/* ---------- actions ---------- */
const recGo = o => { S.draft = newDraft(o); save(); go(() => { tab = 'rec'; }); };
const A = {
  tab: d => { reelAt = 0; rAll = mAll = false; drawRec.key = ''; go(() => { if (tab === d.v) { deckId = null; eDay = ''; } tab = d.v; }); },
  cur: () => { if (S.cur === 'USD' && !S.rate) return toast('The exchange rate has not loaded yet. Check your signal.'); S.cur = S.cur === 'CAD' ? 'USD' : 'CAD'; save(); draw(true); },
  close: shut, undo: () => { const f = undoF; $('#toast').hidden = true; if (f) { const leg = D?.leg; f(); saveNow(); draw(true); if (leg && sheetOpen()) legSheet(leg); } }, settings, refresh: () => { if (DEMO) return toast('Live updates start in the installed app.'); shut(); toast('Updating…'); refresh(true); },
  decks: () => { reelAt = 0; go(() => { deckId = null; }); },
  deck: d => { const w = $('#wheel'), i = +d.i; if (Math.abs(i - w.scrollTop / 136) > .6 && !calm) return w.scrollTo({ top: i * 136, behavior: 'smooth' }); reelAt = 0; go(() => { deckId = d.v; }); },
  newDeck: () => deckSheet(), editDeck: d => deckSheet(deckBy(d.v)),
  dLegend: () => { const me = D; me.nm = $('#dName').value; me.tx = $('#dList').value; legendSheet('Choose the legend', me.k.legend, n => { me.k.legend = n; me.paint(); D = me; $('#dName').value = me.nm; $('#dList').value = me.tx; }); },
  dFmt: d => { const me = D; me.k.fmt = d.v; me.paint(); D = me; },
  dSave: () => {
    const { k, isNew } = D; if (!k.legend) return toast('Choose the legend first.');
    const { out, miss } = parseList($('#dList').value); k.name = $('#dName').value.trim() || champ(k.legend);
    if (miss.length && !D.warned) { D.warned = true; $('#dMsg').innerHTML = `<span class="down">No match for: ${esc(miss.slice(0, 6).join(', '))}${miss.length > 6 ? ` and ${miss.length - 6} more` : ''}.</span> Fix the spelling, or save again to leave ${miss.length > 1 ? 'them' : 'it'} out.`; $('#dMsg').scrollIntoView({ block: 'center' }); return; }
    const split = isNew ? (k.cards = out, false) : changeList(k, out); vers(k); const i = S.decks.findIndex(x => x.id === k.id); i < 0 ? S.decks.push(k) : S.decks[i] = k; if (isNew) { if (tab === 'decks') deckId = k.id; if (S.draft && !S.draft.deck) S.draft.deck = k.id; } save(); shut(); if (split) toast(`Saved as version ${curVer(k).no}. Your old list is kept.`);
  },
  dDelete: () => { const { k } = D, n = S.matches.filter(m => m.deck === k.id).length; undoable(`Deleted ${k.name}${n ? ` and its ${n} matches` : ''}`, () => { S.decks = S.decks.filter(x => x.id !== k.id); S.matches = S.matches.filter(m => m.deck !== k.id); if (S.draft?.deck === k.id) S.draft = null; }); deckId = null; $('#toast').hidden = false; shut(); },
  lg: d => { const f = D.then; f(d.v); },
  reelTap: (d, el) => { const r = $('#reel'), i = [...r.querySelectorAll('.slot')].indexOf(el); r.scrollTo({ left: i * 188, behavior: calm ? 'auto' : 'smooth' }); },
  season: d => seasonSheet(d.v), ver: d => { const k = deckBy(d.k); verSheet(k, vers(k).find(v => v.id === d.v)); }, crownView: d => crownView(S.crowns.find(c => c.id === d.v)),
  crownNew: d => { const back = D?.season, last = recent(S.matches).find(m => m.ev && evKind(m.ev) === 'Skirmishes' && (!d.k || m.deck === d.k)), day = d.d || (back && seasonOf(dayOf()) !== back ? dayAdd(seasonList()[Math.max(0, seasonList().findIndex(x => x[0] === back) - 1)][1], -1) : dayOf()); crownSheet({ id: uid(), deck: d.k || (S.matches.find(m => m.date === day)?.deck) || last?.deck || S.decks[0]?.id || '', ver: d.k ? d.v || null : null, date: day, ev: '', name: '' }); },
  cDeck: d => reCrown(c => { c.deck = d.v; c.ver = null; }), cVer: d => reCrown(c => { c.ver = d.v; }), cEv: d => reCrown(c => { const [day, ...st] = d.v.split('|'); c.date = day; c.ev = st.join('|'); }),
  crownSave: () => {
    const c = keepCrown(), k = deckBy(c.deck); if (!k && !c.name) return toast('Give the deck a name first.'); if (c.date > dayOf()) return toast('That date is in the future.');
    if (k) { const v = vers(k).find(x => x.id === c.ver); Object.assign(c, { name: k.name, legend: k.legend, no: v.no, cards: structuredClone(verCards(k, v)) }); } // the list is copied, so the crown survives later edits
    S.crowns.push(c); saveNow(); shut(); slamCrown(c);
  },
  crownDel: () => { const { crown: c } = D; shut(); undoable('Crown removed', () => { S.crowns = S.crowns.filter(x => x.id !== c.id); }); draw(true); },
  notSk: d => { const n = D.season; (S.notSkirmish ??= []).push(d.d); saveNow(); seasonSheet(n); toast('Okay, that one stays uncrowned', () => { S.notSkirmish = S.notSkirmish.filter(x => x !== d.d); }); },
  verUse: () => { const { k, v } = D, l = structuredClone(verCards(k, v)); shut(); undoable(`Version ${v.no}'s list is current again`, () => changeList(k, l)); draw(true); },
  checkApp: async () => { if (DEMO) return toast('Updates work in the installed app.'); shut(); if (await newVersion()) offerUpdate(); else toast(navigator.onLine ? `You have the newest version (${VERSION})` : 'No signal. Try again when you are online.'); },
  player: playerSheet, invite: inviteSheet,
  iam: d => { S.me = d.v; saveNow(); if (sheetOpen()) shut(); else draw(); toast(`Showing results for ${me().name}`); },
  ask: () => { const n = $('#askName').value.trim(); if (!n) return toast('Type your player name first.'); send(`Please add me to Matchbox. My Riftbound player name is: ${n}`, 'Request copied. Paste it in a message to your friend.'); },
  shareApp: () => send(`Track your Riftbound matches with me: ${LINK}`, 'Link copied. It works once the site is live.'),
  pic: d => picSheet(deckBy(d.v)), leg: d => legSheet(d.v), mAll: () => { mAll = true; draw(true); }, pMode: d => { pMode = d.v; draw(true); },
  pGo: d => { pMode = d.v; go(() => { tab = 'stats'; sMode = 'off'; }); setTimeout(() => $('.pp')?.closest('.list').previousElementSibling.previousElementSibling.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }), 500); },
  cover: d => { const { k } = D; k.cover = d.v === legend(k.legend)?.id ? null : d.v; delete S.pics['deck:' + k.id]; saveNow(); picSheet(k); },
  look: d => { const n = D.leg; if (d.v === legend(n)?.id) delete S.look[n]; else S.look[n] = d.v; delete S.pics['leg:' + n]; saveNow(); legSheet(n); },
  ownPic: d => { picKey = d.v; $('#photoFile').click(); }, dropPic: d => { delete S.pics[d.v]; saveNow(); picAgain(d.v); },
  rYear: d => { rYear = d.v; draw(); }, rAll: () => { rAll = true; draw(true); }, deckGo: d => { reelAt = 0; go(() => { tab = 'decks'; deckId = d.v; }); }, offGo: () => go(() => { tab = 'stats'; sMode = 'off'; }),
  sMode: d => { sMode = d.v; draw(); $('#main').scrollTop = 0; }, sDeck: d => { sDeck = d.v; draw(); },
  recWith: d => recGo({ deck: d.v }), recAt: d => { const e = findEv(d.v); shut(); recGo({ ev: { id: e.id, n: e.n, st: e.st, s: e.s }, date: evDay(e) > dayOf() ? dayOf() : evDay(e) }); },
  fill: d => recGo({ date: localDay(d.t), fill: d.r }),
  pickDeck: () => {
    if (!S.decks.length) return deckSheet(); D = {};
    sheet(`<h2>Your deck</h2><div class="lgrid" style="grid-template-columns:1fr 1fr">${S.decks.map(k => `<button class="lg ${S.draft.deck === k.id ? 'on' : ''}" data-a="useDeck" data-v="${k.id}">${deckArt(k)}<b>${esc(k.name)}</b></button>`).join('')}</div><button class="btn wide" style="margin-top:14px" data-a="newDeck">${ic('plus')}New deck</button>`);
  },
  useDeck: d => { S.draft.deck = d.v; save(); shut(); }, pickOpp: () => legendSheet("Opponent's legend", S.draft.opp, n => { S.draft.opp = n; save(); shut(); }),
  gF: d => { const g = S.draft.games[d.i]; g.f = g.f === +d.v ? 0 : +d.v; save(); draw(true); },
  gW: d => { const g = S.draft.games, x = g[d.i]; x.w = x.w === d.v ? undefined : d.v; if (g[0].w && g[0].w === g[1].w) g[2] = {}; save(); draw(true); },
  recMore: moreSheet, recClear: () => { const was = S.draft; S.draft = null; save(); draw(); toast('Cleared', () => { S.draft = was; }); },
  recSave: () => {
    const d = S.draft, m = { id: d.edit || uid(), at: d.at || Date.now(), deck: d.deck, opp: d.opp, games: structuredClone(played(d)), date: d.date, ev: d.ev, who: d.who, note: d.note, ver: d.edit && d.deck === d.wasDeck ? d.ver : curVer(deckBy(d.deck)).id };
    const i = S.matches.findIndex(x => x.id === m.id); i < 0 ? S.matches.push(m) : S.matches[i] = m;
    S.draft = d.edit || d.fill ? null : newDraft({ deck: d.deck, ev: d.ev, date: d.date }); saveNow(); drawRec.key = ''; draw(); $('#main').scrollTop = 0; slam(m);
  },
  match: d => startEdit(S.matches.find(x => x.id === d.v), !!d.from),
  addVs: d => { const deck = tab === 'decks' && deckId || newDraft().deck; shut(); recGo({ opp: d.v, deck }); },
  eF: d => editTo(m => { const g = m.games[d.i]; g.f = g.f === +d.v ? 0 : +d.v; }), eW: d => editTo(m => { const g = m.games, x = g[d.i]; x.w = x.w === d.v ? undefined : d.v; if (g[0].w && g[0].w === g[1].w) g[2] = {}; }),
  eDeck: d => editTo(m => { if (m.deck !== d.v) { m.deck = d.v; m.ver = curVer(deckBy(d.v)).id; } }), eVer: d => editTo(m => { m.ver = d.v; }),
  eEvt: d => { keepEdit(); const e = findEv(d.v); E.m.ev = E.m.ev?.id === e.id ? null : { id: e.id, n: e.n, st: e.st, s: e.s }; $('#eEv').value = E.m.ev?.n || ''; editSheet(); },
  eOpp: () => { keepEdit(); const mine = E; legendSheet("Opponent's legend", mine.m.opp, n => { E = mine; E.m.opp = n; editSheet(); }); onClose = leftEdit; },
  eSave: () => {
    keepEdit(); const m = structuredClone(E.m); m.games = played(m); if (!m.games.length) return toast('Mark who won at least one game.'); if (m.date > dayOf()) return toast('That date is in the future.');
    undoable('Match updated', () => { S.matches = S.matches.map(x => x.id === m.id ? m : x); }); afterEdit(m.opp);
  },
  eDel: () => { const { id, opp } = E.m; undoable('Match deleted', () => { S.matches = S.matches.filter(x => x.id !== id); }); afterEdit(opp); },
  mEv: d => { keepMore(); const e = d.v && findEv(d.v); S.draft.ev = e ? { id: e.id, n: e.n, st: e.st, s: e.s } : null; save(); moreSheet(); },
  eType: d => { eType = d.v; draw(true); }, eDay: d => { eDay = eDay === d.v ? '' : d.v; draw(true); }, ev: d => evSheet(findEv(d.v)),
  fav: d => { const e = findEv(d.v); S.fav[e.id] ? delete S.fav[e.id] : S.fav[e.id] = e; save(); if (sheetOpen()) evSheet(e); else evList(); },
  favSt: d => { const e = findEv(d.v); S.stores = S.stores.includes(e.st) ? S.stores.filter(x => x !== e.st) : [...S.stores, e.st]; save(); evSheet(e); },
  backup: async () => {
    if (DEMO) return toast('Backups work in the installed app, not in this preview.');
    const { live: _, ...keep } = S, f = new File([JSON.stringify(keep)], `matchbox-backup-${dayOf()}.json`, { type: 'application/json' });
    try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9999);
  },
  restore: () => $('#restoreFile').click()
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && !el.disabled) A[el.dataset.a](el.dataset, el); });
let picKey = '';
$('#photoFile').onchange = async e => { const f = e.target.files[0], key = picKey; e.target.value = ''; if (!f) return; try { S.pics[key] = await shrink(f); saveNow(); if (sheetOpen()) picAgain(key); else draw(true); } catch { toast('That picture could not be opened. Try a JPEG or PNG.'); } };
$('#restoreFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (d.v !== 1 || !Array.isArray(d.matches) || !Array.isArray(d.decks)) throw 0; const was = S; S = { ...FRESH(), live: S.live, ...d }; deckId = null; saveNow(); shut(); toast(`Restored ${d.matches.length} matches`, () => { S = was; }); }
  catch { toast('That file is not a Matchbox backup.'); }
};
let rz, rw = innerWidth; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (rw !== innerWidth && !sheetOpen() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) draw(true); rw = innerWidth; }, 160); });

(async () => {
  try { const d = await kv('readonly', s => s.get('state')); if (d) S = { ...FRESH(), ...d }; } catch {}
  if (DEMO) { useCards(DEMO); if (!(S.sv > 2)) DEMO.fill(S, { dayOf, dayAdd, parseList }), save(); return draw(); }
  draw(); navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  refresh(); lookForUpdate();
})();
