// Runs once a day on GitHub (see .github/workflows/update.yml).
// For each player in config.json it reads public results from EloShowdown's free API, then reads the public
// events schedule for the places in config.json, and saves data/live.json for the app.
// EloShowdown allows 60 requests an hour without a key. If the list of players grows past that, the ones
// updated longest ago go first and the rest keep their earlier results until the next day.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url), OUT = new URL('data/live.json', root);
const SITE = process.env.ELO_SITE || 'https://eloshowdown.com', KEY = process.env.ELO_KEY || '', LIMIT = KEY ? 600 : 55;
const cfg = JSON.parse(await readFile(new URL('config.json', root), 'utf8'));
let old = {}, used = 0; try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}

async function get(path) {
  for (let i = 0; ; i++) {
    await new Promise(r => setTimeout(r, i ? 4000 * i : +(process.env.WAIT ?? 600)));
    used++;
    const r = await fetch(SITE + path, { headers: { 'User-Agent': 'MatchboxTracker/1.0 (personal match tracker, once a day)', ...(KEY && path.startsWith('/api/') ? { Authorization: `Bearer ${KEY}` } : {}) } }).catch(e => ({ ok: false, status: e.message }));
    if (r.ok) return r;
    if (i === 2 || [404, 422, 429].includes(r.status)) throw new Error(`${r.status} from ${path}`);
  }
}
const json = async p => (await get('/api/v1' + p)).json();

// Turns "Player Name" into an id. Only an exact match counts, and two people with one name need the id instead.
async function idOf(entry) {
  if (/^\d+$/.test(String(entry))) return String(entry);
  const known = Object.entries(old.players || {}).find(([, p]) => p.asked === entry); if (known) return known[0];
  const hits = (await json(`/search?limit=20&q=${encodeURIComponent(entry)}`)).filter(x => x.display_name.trim().toLowerCase() === entry.trim().toLowerCase());
  if (hits.length !== 1) throw new Error(hits.length ? `more than one player is called "${entry}", so use the number from their EloShowdown page` : `no player is called "${entry}"`);
  return String(hits[0].id);
}
async function opponents(id, seasons) { // adds up every season, then keeps the top 5 by matches, wins and losses
  const all = {};
  for (const s of seasons) for (const x of await json(`/players/${id}/top-opponents?limit=50&season=${s.season_slug}`)) { const k = all[x.opponent_id] ??= { n: x.opponent_name, m: 0, w: 0, l: 0, d: 0 }; k.m += x.total_matches; k.w += x.wins; k.l += x.losses; k.d += x.draws; }
  const list = Object.values(all), keep = new Set();
  for (const f of ['m', 'w', 'l']) [...list].filter(x => x[f]).sort((a, b) => b[f] - a[f] || (f === 'l' ? a.w - b.w : a.l - b.l) || a.n.localeCompare(b.n)).slice(0, 5).forEach(x => keep.add(x));
  return [...keep];
}
async function player(id, was) {
  const who = await json(`/players/${id}`); if (who.is_anonymous) throw new Error('this player chose to be anonymous');
  const stats = await json(`/players/${id}/stats`), hist = await json(`/players/${id}/elo-history`), seasons = [];
  for (const [i, s] of stats.seasons.entries()) {
    const seen = i && was?.seasons?.find(x => x.n === s.season_name && x.tier); // a finished season's rank no longer changes
    const k = seen || await json(`/players/${id}/rank?season=${s.season_slug}`).then(k => ({ tier: k.tier, r: k.rank_in_community, of: k.total_ranked, c: k.community, pc: k.percentile })).catch(() => ({}));
    seasons.push({ n: s.season_name, w: s.wins, l: s.losses, d: s.draws, elo: s.current_elo, peak: s.peak_elo, ev: s.tournaments, tier: k.tier, r: k.r, of: k.of, ...(i ? {} : { c: k.c, pc: k.pc }) });
  }
  // EloShowdown notes when a player won an event, but not what kind of event it was
  const wins = [...new Set((await json(`/players/${id}/achievements`).catch(() => [])).filter(x => ['quest_complete', 'flawless_nexus', 'slow_start', 's2_forge_champion'].includes(x.code)).map(x => x.earned_at))].sort();
  const { tier, r, of, c, pc } = seasons[0] || {};
  return { name: who.display_name, seasons, wins, rank: tier ? { tier, r, of, c, pc } : null, points: hist.points.map(p => ({ t: p.date, elo: p.elo_after, r: p.result[0] })), people: cfg.people ? await opponents(id, stats.seasons) : [] };
}
async function events({ countries = [], communities = [] }) {
  const m = (await (await get('/riftbound/schedule/')).text()).match(/<script[^>]*id="scEventManifest"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('the schedule page has changed shape');
  return JSON.parse(m[1]).filter(e => countries.includes(e.country) || communities.includes(e.community)).map(e => ({ id: e.id, c: e.community, s: e.type, t: e.start, n: e.name, st: e.store, p: e.players }));
}

const out = { players: {}, events: old.events || [] }, now = new Date().toISOString(); let good = 0;
try { out.events = await events(cfg); good++; } catch (e) { console.warn('Keeping the earlier events:', e.message); }
out.seasons = await json('/seasons').then(l => l.map(s => ({ n: s.name, from: s.start.slice(0, 10) }))).catch(() => old.seasons || []);
const ids = new Map();
for (const p of cfg.players) try { ids.set(await idOf(p), p); } catch (e) { console.warn('Skipped a player:', e.message); }
for (const [id, asked] of [...ids].sort((a, b) => (old.players?.[a[0]]?.at || '').localeCompare(old.players?.[b[0]]?.at || ''))) {
  const was = old.players?.[id]; // only people still in config.json are carried over
  if (used + 15 > LIMIT) { if (was) out.players[id] = was; console.log(`${was?.name || asked} waits until tomorrow`); continue; }
  try { out.players[id] = { asked, at: now, ...await player(id, was) }; good++; } catch (e) { console.warn(`Keeping earlier results for ${asked}:`, e.message); if (was) out.players[id] = was; }
}
if (!good) { console.error('Nothing could be updated today'); process.exit(1); }
out.updated = now;
await mkdir(new URL('data/', root), { recursive: true });
await writeFile(OUT, JSON.stringify(out));
console.log(`Saved ${out.events.length} events and ${Object.keys(out.players).length} players with ${used} requests`);
