/* OSP data layer: olympiads and registrations.
   Reads from Supabase when config.js has a project URL and key; otherwise uses the built-in olympiads (demo mode). */
(() => {
'use strict';
const C = window.OSP_CONFIG || {};
const configured = !!(C.supabaseUrl && C.supabaseKey && window.supabase && window.supabase.createClient);
const client = configured ? window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

/* Same two olympiads the database starts with, used when no database is connected. */
const BUILT_IN = [
  { slug: 'ai', name: 'Asia-Pacific Olympiad in Artificial Intelligence', short_name: 'APOAI', subject: 'Artificial Intelligence', color: '#E8A317', status: 'open',
    status_note: 'Being brought to Pakistan', headline: 'Teach a machine to think.', next_edition: '1–4 May 2027 · Moscow', eligibility: 'Born on or after 1 July 2007',
    osp_deadline: '[To be announced]', osp_fee: '[To be announced]', official_url: 'https://apoai.org', sort_order: 10, stats: [{"value": "128", "label": "contestants at the first APOAI"}, {"value": "18", "label": "countries and regions"}, {"value": "10", "label": "gold medals awarded"}, {"value": "6h", "label": "on contest day, solo"}], steps: [{"date": "At home · [dates TBA]", "title": "Get selected", "body": "No one enters APOAI alone. Each country's Local Organiser picks its team. [How the Pakistan selection will work: to be announced]"}, {"date": "Team named · March 2027", "title": "Make the team", "body": "Up to four contestants, one team leader and an optional deputy."}, {"date": "1 May 2027", "title": "Arrive and warm up", "body": "Opening ceremony, a practice round and a welcome evening."}, {"date": "2 May 2027 · 10:00–16:00", "title": "Contest day", "body": "Six hours of individual, data-driven machine-learning tasks, all in English."}, {"date": "3 May 2027", "title": "Medals", "body": "Solutions review, then the closing ceremony: gold, silver, bronze and honourable mentions."}] },
  { slug: 'chemistry', name: 'International Mendeleev Chemistry Olympiad', short_name: 'IMChO', subject: 'Chemistry', color: '#2E9E5B', status: 'open',
    status_note: 'Being brought to Pakistan', headline: 'Build matter from scratch.', next_edition: '[Dates to be announced]', eligibility: '[To be announced]',
    osp_deadline: '[To be announced]', osp_fee: '[To be announced]', official_url: 'https://mendeleevolympiad.org', sort_order: 20, stats: [{"value": "60", "label": "editions so far"}, {"value": "37", "label": "countries in 2026"}, {"value": "161", "label": "students in 2026"}, {"value": "3", "label": "rounds: two theory, one lab"}], steps: [{"date": "Round 1", "title": "Theory round one", "body": "Written problems that reward reasoning over memory."}, {"date": "Round 2", "title": "Theory round two", "body": "A second written paper that goes deeper across the branches of chemistry."}, {"date": "Round 3", "title": "Experimental round", "body": "Hands in the lab: real reagents, real glassware, results you have to defend."}] }
];

/* Built-in pages for the first two olympiads; any other olympiad gets the shared page template. */
const HOME_SECTION = { ai: '#world-ai', chemistry: '#world-chem' };
const onHome = () => !!document.getElementById('world-ai');
const pageFor = o => (onHome() && HOME_SECTION[o.slug]) ? HOME_SECTION[o.slug].replace('#world-', '#enter-') : 'olympiad.html?o=' + encodeURIComponent(o.slug);

/* the site uses only sunny gold and Pakistan green, whatever colour is stored for an olympiad */
const PALETTE = { ai: '#E8A317', chemistry: '#2E9E5B' };
const tint = o => { if (o) o.color = PALETTE[o.slug] || '#E8A317'; return o; };

let cache = null;
function list() {
  if (cache) return cache;
  cache = (async () => {
    if (!client) return BUILT_IN;
    const { data, error } = await client.from('olympiads').select('*').eq('published', true).order('sort_order').order('name');
    if (error || !data) { console.warn('OSP: could not load olympiads, using built-in list', error); return BUILT_IN; }
    return data.map(tint);
  })();
  return cache;
}
async function bySlug(slug) {
  if (client) {
    const { data, error } = await client.from('olympiads').select('*').eq('slug', slug).maybeSingle();
    if (!error && data) return tint(data);
  }
  return tint(BUILT_IN.find(o => o.slug === slug) || null);
}

/* Save a registration. In demo mode nothing is sent and the caller is told so. */
async function register(row) {
  if (!client) return { demo: true };
  const { error } = await client.from('registrations').insert(row);
  if (error) throw error;
  return { demo: false };
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

window.OSP = { configured, client, list, bySlug, register, pageFor, esc, BUILT_IN };

/* Fill the parts of the home page that come from the database. */
document.addEventListener('DOMContentLoaded', async () => {
  const items = await list();
  document.dispatchEvent(new CustomEvent('osp:olympiads', { detail: items }));

  // facts in the two built-in sections
  items.forEach(o => {
    document.querySelectorAll(`[data-olympiad="${o.slug}"] [data-field]`).forEach(el => {
      const f = el.dataset.field, v = o[f]; if (!v) return;
      const tbc = /^\s*\[|to be announced|tba/i.test(String(v));
      el.textContent = tbc ? (f === 'osp_fee' ? 'Shown before you pay' : 'Coming soon') : v;
    });
  });

  // orbit legend
  const leg = document.getElementById('orbitLegend');
  if (leg) {
    leg.innerHTML = items.map(o => `<a href="${esc(pageFor(o))}" class="leg" style="--c:${esc(o.color)}"><span></span>${esc(o.subject)} · ${o.status === 'closed' ? 'registration closed' : 'coming to Pakistan'}</a>`).join('') +
      `<span class="leg soon"><span></span>More olympiads · coming soon</span>`;
  }

  // mission board
  const board = document.getElementById('boardRows');
  if (board) {
    board.innerHTML = items.map(o => `<div class="row" role="row"><span role="cell" class="comp">${esc(o.name)}</span><span role="cell" class="mono" style="color:${esc(o.color)}">${esc(o.subject)}</span><span role="cell" class="mono">${esc(o.osp_deadline || 'TBA')}</span><span role="cell"><span class="pill tbc">${esc(o.status_note || 'Details to be confirmed')}</span></span></div>`).join('');
  }
});
})();
