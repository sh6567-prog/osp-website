/* OSP · the self-playing engine. The intro film, captions, flight path and blazer all run on their own. Plain JS, no build step. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const SMALL = matchMedia('(max-width: 760px)');

const VIDEO_URL = SMALL.matches ? 'assets/hero-scrub-m.mp4' : 'assets/hero-scrub.mp4';
const POSTER_URL = 'assets/hero-poster.jpg';
const RATE = 1.6;

/* ---------- split headline text (seeded, identical every load) ---------- */
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
$$('.split').forEach((el, n) => {
  const r = rng(101 + n * 17);
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  const emWords = new Set($$('em', el).map(e => e.textContent.trim()));
  el.textContent = '';
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text; el.appendChild(sr);
  const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
  const words = text.split(' ');
  words.forEach((w, wi) => {
    const ws = document.createElement(emWords.has(w) ? 'em' : 'span');
    ws.className = 'w';
    ws.style.setProperty('--th', (wi / words.length * 0.5).toFixed(3));
    [...w].forEach(ch => {
      const c = document.createElement('span'); c.className = 'c'; c.textContent = ch;
      c.style.setProperty('--th', (r() * 0.55).toFixed(3));
      c.style.setProperty('--jy', (-20 - r() * 50).toFixed(1) + 'px');
      c.style.setProperty('--jr', ((r() - 0.5) * 24).toFixed(1) + 'deg');
      ws.appendChild(c);
    });
    vis.appendChild(ws);
    if (wi < words.length - 1) vis.appendChild(document.createTextNode(' '));
  });
  el.appendChild(vis);
});

/* ---------- the intro film plays by itself, captions follow its clock, it settles on the headline ---------- */
const stage = $('#stage'), video = $('#heroVideo'), poster = $('#poster'), ring = $('.ring');
const bands = $$('.band').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, op: -1, k: -1 }));
let raf = null, done = false;

function updateCaptions(p) {
  bands.forEach((bd, i) => {
    const { a, b } = bd, last = i === bands.length - 1, f = Math.min(0.05, (b - a) / 3);
    let op = smoothstep(p, a, a + f) * (last ? 1 : 1 - smoothstep(p, b - f, b));
    if (i === 0 && p <= a) op = 1;
    let k = clamp((p - a) / Math.min(0.12, (b - a) * 0.45), 0, 1);
    op = Math.round(op * 1000) / 1000;
    if (Math.abs(op - bd.op) > 0.004) { bd.el.style.opacity = op; bd.op = op; bd.el.style.visibility = op < 0.01 ? 'hidden' : 'visible'; bd.el.classList.toggle('live', op > .5); }
    if (Math.abs(k - bd.k) > 0.006 || (k === 1 && bd.k !== 1)) { bd.el.style.setProperty('--k', k.toFixed(3)); bd.k = k; }
  });
}
function tick() {
  raf = null;
  const d = video.duration || 0;
  const p = d ? clamp(video.currentTime / d, 0, 1) : 0;
  updateCaptions(p);
  if (!done && !video.paused && !video.ended) raf = requestAnimationFrame(tick);
}
function finish() {
  done = true; if (raf) cancelAnimationFrame(raf); raf = null;
  if (video.duration) { try { video.pause(); video.currentTime = Math.max(0, video.duration - 0.05); } catch (e) {} }
  updateCaptions(1);
  stage.classList.add('film-done');
  document.dispatchEvent(new CustomEvent('osp:film-done'));
}
function play() {
  done = false; stage.classList.remove('film-done');
  bands.forEach(b => { b.op = -1; b.k = -1; });
  try { video.currentTime = 0; } catch (e) {}
  video.playbackRate = RATE;
  const pr = video.play();
  if (pr && pr.catch) pr.catch(() => finish());
  if (!raf) raf = requestAnimationFrame(tick);
}
video.addEventListener('ended', finish);
video.addEventListener('error', () => { stage.classList.add('video-failed'); finish(); });
video.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(tick); });

function startFilm() {
  poster.style.backgroundImage = `url('${POSTER_URL}')`;
  if (RM.matches) { stage.classList.add('video-failed'); finish(); return; }
  updateCaptions(0);
  video.muted = true; video.playsInline = true; video.preload = 'auto';
  video.src = VIDEO_URL;
  let started = false;
  const go = () => { if (started) return; started = true; ring.style.setProperty('--ld', 0); stage.classList.add('video-ready'); play(); };
  video.addEventListener('canplaythrough', go, { once: true });
  video.addEventListener('progress', () => { try { const b = video.buffered; if (b.length && video.duration) ring.style.setProperty('--ld', Math.round(126 * (1 - b.end(b.length - 1) / video.duration))); } catch (e) {} });
  setTimeout(() => { if (!started) { if (video.readyState >= 3) go(); else { stage.classList.add('video-failed'); finish(); } } }, 9000);
  video.load();
}
$('#skipFilm') && $('#skipFilm').addEventListener('click', () => finish());
$$('[data-replay]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(play, 350); }));
startFilm();
/* arriving on a link to a section, or scrolling past the hero, ends the film so the page is ready */
if (location.hash && location.hash.length > 1) finish();
addEventListener('scroll', () => { if (!done && scrollY > innerHeight * 0.6) finish(); }, { passive: true });

/* ---------- nav ---------- */
const nav = $('#nav'); let navSolid = null;
function navCheck() { const s = scrollY > innerHeight * 0.6; if (s !== navSolid) { nav.classList.toggle('solid', s); navSolid = s; } }
addEventListener('scroll', navCheck, { passive: true }); navCheck();

/* ---------- reveal choreography ---------- */
const revObs = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); setTimeout(() => e.target.classList.add('done'), 1400); }
}), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach(el => revObs.observe(el));

/* ---------- the flight path draws itself when it comes into view ---------- */
const flight = $('#flightDraw'), pathWrap = $('.path-wrap');
if (flight && pathWrap) {
  const len = flight.getTotalLength();
  flight.style.strokeDasharray = len; flight.style.strokeDashoffset = RM.matches ? 0 : len;
  new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    flight.style.transition = 'stroke-dashoffset 3.2s cubic-bezier(.65,0,.35,1)';
    requestAnimationFrame(() => { flight.style.strokeDashoffset = 0; });
    $$('.stop', pathWrap).forEach((s, i) => setTimeout(() => s.classList.add('hit'), 500 + i * 700));
  }), { threshold: 0.3 }).observe(pathWrap);
}

/* ---------- the one interactive moment: hold to put on the blazer ---------- */
const holdBtn = $('#holdBtn'), gains = $('#gains'), why = $('#why');
let hp = 0, holding = false, holdRaf = null, holdLast = 0, won = false;
function holdTick(now) {
  const dt = Math.min(50, now - (holdLast || now)); holdLast = now;
  hp = clamp(hp + (holding ? dt / 1500 : -dt / 700), 0, 1);
  holdBtn.style.setProperty('--hp', hp.toFixed(3));
  if (hp >= 1 && !won) { won = true; gains.classList.add('lit'); why.classList.add('won'); holdBtn.querySelector('span').innerHTML = 'Blazer<br>on.'; document.dispatchEvent(new CustomEvent('osp:blazer')); }
  if ((holding && hp < 1) || (!holding && hp > 0 && !won)) holdRaf = requestAnimationFrame(holdTick); else { holdRaf = null; holdLast = 0; }
}
function holdStart(e) { if (won) return; e.preventDefault(); holding = true; if (!holdRaf) holdRaf = requestAnimationFrame(holdTick); }
function holdEnd() { holding = false; if (!holdRaf && !won) holdRaf = requestAnimationFrame(holdTick); }
holdBtn.addEventListener('pointerdown', holdStart);
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => holdBtn.addEventListener(ev, holdEnd));
holdBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) holdStart(e); });
holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });
/* the gains light up on their own a few seconds after the section arrives, for anyone who doesn't hold */
new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setTimeout(() => gains.classList.add('lit'), RM.matches ? 0 : 2600); }), { threshold: 0.4 }).observe(why);

if (RM.matches) { $$('.reveal').forEach(el => el.classList.add('in')); gains.classList.add('lit'); }
document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));
})();
