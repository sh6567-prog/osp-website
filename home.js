/* OSP home: a normal scrolling page. The film plays once and settles on the OSP headline; sections fade in as you reach them. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LITE = matchMedia('(max-width: 900px)').matches || !!(navigator.connection && navigator.connection.saveData);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- old links from the earlier version still land in the right place ---------- */
const h = location.hash;
const m = h.match(/^#\/o\/([a-z0-9-]+)/);
if (m) { location.replace('olympiad.html?o=' + m[1]); return; }
const MAP = { '#/how': '#how', '#/why': '#why', '#/dates': '#dates', '#/about': '#about', '#/faq': '#faq', '#/parents': '#parents', '#/schools': '#schools', '#/': '#top', '#/intro': '#top' };
if (MAP[h]) history.replaceState(null, '', MAP[h] === '#top' ? location.pathname : MAP[h]);

/* ---------- hero film: plays once at double speed, then holds on the OSP headline ---------- */
const film = $('#heroFilm'), skip = $('#skipFilm');
function done() {
  if (body.classList.contains('film-done')) return;
  body.classList.add('film-done'); body.classList.remove('in-intro');
  document.dispatchEvent(new CustomEvent('osp:screen'));
  try { localStorage.setItem('osp-intro', '1'); } catch (e) {}
  if (film && !film.ended) film.pause();
}
function play() {
  body.classList.remove('film-done'); body.classList.add('in-intro', 'film-on');
  document.dispatchEvent(new CustomEvent('osp:screen'));
  if (!film.src) film.src = LITE ? 'assets/hero-scrub-m.mp4' : 'assets/hero-scrub.mp4';
  try { film.currentTime = 0; } catch (e) {}
  film.playbackRate = 2; film.defaultPlaybackRate = 2;
  const p = film.play();
  if (p) p.catch(() => done());
  clearTimeout(play.t); play.t = setTimeout(done, 9000); // never wait longer than this
}
film.addEventListener('ended', done);
film.addEventListener('playing', () => body.classList.add('film-playing'));
skip.addEventListener('click', done);
$('#replayFilm').addEventListener('click', () => { scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); setTimeout(play, RM ? 0 : 500); });
if (!RM && !location.hash) play(); else done();
// scrolling past the hero ends the film
addEventListener('scroll', () => { if (scrollY > innerHeight * 0.6) done(); }, { passive: true });

/* ---------- top menu: solid once you scroll, phone menu, current section ---------- */
const nav = $('#nav'), menuBtn = $('#menuBtn');
const setSolid = () => nav.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', setSolid, { passive: true }); setSolid();
menuBtn.addEventListener('click', () => { const open = !nav.classList.contains('open'); nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); });
$$('.h-links a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));
const links = new Map($$('.h-links a').map(a => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  links.forEach(a => a.removeAttribute('aria-current'));
  const a = links.get(e.target.id); if (a) a.setAttribute('aria-current', 'true');
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

/* ---------- gentle fade-in as each part arrives ---------- */
function watch(root = document) {
  const els = $$('.rv:not(.in)', root);
  if (RM || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e, i) => { e.style.setProperty('--d', (i % 4) * 0.08 + 's'); io.observe(e); });
}
watch();

/* ---------- olympiad cards and key dates, from the database ---------- */
const IMG = { ai: 'assets/4-ai-lab.jpg', chemistry: 'assets/5-chemistry-lab.jpg' };
const ONE = { ai: 'Practical machine-learning tasks, solved in six hours.', chemistry: 'Two written theory rounds, then a real lab round.' };
const tbc = v => !v || /\[|to be announced|tba/i.test(v);
document.addEventListener('osp:olympiads', e => {
  const items = e.detail || [];
  $('#hCards').innerHTML = items.map((o, i) => `
    <a class="h-card rv" role="listitem" data-door="${esc(o.slug)}" href="olympiad.html?o=${encodeURIComponent(o.slug)}" style="--c:${esc(o.color || '#FFB547')}">
      <span class="h-card-img"><img src="${esc(IMG[o.slug] || 'assets/doors.jpg')}" alt="" loading="lazy" width="1920" height="1080"></span>
      <span class="h-card-body">
        <span class="h-badge">${esc(o.status === 'closed' ? 'Registration closed' : 'Coming to Pakistan')}</span>
        <span class="h-card-sub">${esc(o.subject)}</span>
        <span class="h-card-name">${esc(o.name)}</span>
        <span class="h-card-one">${esc(ONE[o.slug] || o.summary || '')}</span>
        <span class="h-card-go">See dates and rules <i aria-hidden="true">→</i></span>
      </span>
    </a>`).join('') + `<div class="h-card soon rv" role="listitem"><span class="h-card-body"><span class="h-card-name">More olympiads</span><span class="h-card-one">New subjects will appear here as soon as each one is confirmed.</span></span></div>`;
  const rows = [];
  items.forEach(o => {
    rows.push({ when: tbc(o.next_edition) ? 'Coming soon' : o.next_edition, what: o.name, note: 'International contest', c: o.color });
    if (!tbc(o.osp_deadline)) rows.push({ when: o.osp_deadline, what: `${o.short_name || o.subject}: OSP registration closes`, note: 'Deadline', c: o.color });
  });
  if (items.some(o => o.slug === 'ai')) rows.splice(0, 0, { when: 'March 2027', what: 'APOAI national teams are named', note: 'Selection', c: '#3DD6F5' });
  $('#hDates').innerHTML = rows.map(r => `<li style="--c:${esc(r.c || '#FFB547')}"><span class="h-when">${esc(r.when)}</span><span class="h-what">${esc(r.what)}</span><span class="h-tag">${esc(r.note)}</span></li>`).join('');
  watch($('#olympiads'));
  window.OSPfx && OSPfx.all($('#olympiads'));
});
})();
