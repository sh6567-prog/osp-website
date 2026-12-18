/* OSP · the journey engine. Plain JS, no build step. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const RM = matchMedia('(prefers-reduced-motion: reduce)');

const VIDEO_URL = 'assets/hero-scrub.mp4';
const VIDEO_BYTES = 6356414;          // real size of the encoded scrub
const POSTER_URL = 'assets/hero-poster.jpg';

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

/* ---------- hero scrub ---------- */
const hero = $('.hero'), stage = $('#stage'), video = $('#heroVideo'), poster = $('#poster'), ring = $('.ring');
const bands = $$('.band').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, ramp: el.dataset.ramp ? +el.dataset.ramp : null, op: -1, k: -1 }));
let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true, scrubOn = false, inited = false;
let loadK = 0, loadStart = performance.now();

function heroProgress() {
  const r = hero.getBoundingClientRect();
  const range = hero.offsetHeight - innerHeight;
  return range > 0 ? clamp(-r.top / range, 0, 1) : 0;
}

let seekBusy = false, pendingTime = null;
function requestSeek(t) {
  if (!video.duration || !isFinite(video.duration)) return;
  if (seekBusy) { pendingTime = t; return; }
  seekBusy = true; video.currentTime = t;
}
video.addEventListener('seeked', () => { seekBusy = false; if (pendingTime !== null) { const t = pendingTime; pendingTime = null; requestSeek(t); } });
video.addEventListener('error', () => { seekBusy = false; pendingTime = null; failVideo(); });

function updateCaptions(p) {
  bands.forEach((bd, i) => {
    const { a, b } = bd, f = Math.min(0.02, (b - a) / 3);
    let op = (i === 0 ? 1 : smoothstep(p, a, a + f)) * (i === bands.length - 1 ? 1 : 1 - smoothstep(p, b - f, b));
    if (p < a || p > b) op = (i === 0 && p <= a) ? 1 : (i === bands.length - 1 && p >= b ? 1 : 0);
    let k = clamp((p - a) / (bd.ramp || Math.min(0.025, (b - a) * 0.35)), 0, 1);
    if (i === 0) k = Math.max(k, loadK);
    op = Math.round(op * 1000) / 1000;
    if (Math.abs(op - bd.op) > 0.004) { bd.el.style.opacity = op; bd.op = op; bd.el.style.visibility = op < 0.01 ? 'hidden' : 'visible'; }
    if (Math.abs(k - bd.k) > 0.008 || (k === 1 && bd.k !== 1)) { bd.el.style.setProperty('--k', k.toFixed(3)); bd.k = k; }
  });
  stage.classList.toggle('scrolled', p > 0.02);
}

function tick(now) {
  const dt = Math.min(100, now - (lastTick || now)); lastTick = now;
  shown += (target - shown) * (1 - Math.pow(1 - 0.14, dt / 16.667));
  if (loadK < 1) loadK = clamp((now - loadStart) / 1400, 0, 1);
  const done = Math.abs(target - shown) < 0.0005 && loadK >= 1;
  if (done) { shown = target; rafId = null; lastTick = 0; } else rafId = requestAnimationFrame(tick);
  requestSeek(shown * (video.duration || 0));
  updateCaptions(shown);
}
function onScroll() {
  target = heroProgress();
  if (rafId === null && heroOnScreen) rafId = requestAnimationFrame(tick);
}
new IntersectionObserver(es => { heroOnScreen = es[0].isIntersecting; if (heroOnScreen && scrubOn) onScroll(); }).observe(hero);

function initHeroOnce() {
  if (inited) return; inited = true;
  poster.style.backgroundImage = `url('${POSTER_URL}')`;
  let started = false;
  const start = () => { if (started) return; started = true; loadHeroBlob().catch(failVideo); };
  const img = new Image(); img.onload = start; img.onerror = start; img.src = POSTER_URL;
  setTimeout(start, 4000);
}
async function loadHeroBlob() {
  const ctrl = new AbortController();
  let wd = setTimeout(() => ctrl.abort(), 20000);
  const res = await fetch(VIDEO_URL, { priority: 'low', signal: ctrl.signal });
  if (!res.ok) throw new Error('video ' + res.status);
  const total = Number(res.headers.get('Content-Length')) || VIDEO_BYTES;
  const reader = res.body.getReader(); const chunks = []; let got = 0, last = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    clearTimeout(wd); wd = setTimeout(() => ctrl.abort(), 20000);
    chunks.push(value); got += value.length;
    const frac = Math.min(1, got / total), now = performance.now();
    if (now - last > 100 || frac === 1) { last = now; ring.style.setProperty('--ld', Math.round(126 * (1 - frac))); }
  }
  clearTimeout(wd); ring.style.setProperty('--ld', 0);
  video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
  video.load();
  video.addEventListener('canplay', () => { requestSeek(heroProgress() * video.duration); stage.classList.add('video-ready'); }, { once: true });
}
function failVideo() { stage.classList.add('video-failed'); }

const GATES = [
  '(max-width: 720px)',
  '(orientation: portrait) and (max-width: 1024px)',
  '(orientation: portrait) and (pointer: coarse)',
  '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
  '(prefers-reduced-motion: reduce)'
];
function enableScrub() {
  if (scrubOn) return; scrubOn = true;
  initHeroOnce();
  addEventListener('scroll', onScroll, { passive: true });
  bands.forEach(b => { b.op = -1; b.k = -1; b.el.style.removeProperty('opacity'); b.el.style.removeProperty('visibility'); });
  unpinFinalStates();
  updateCaptions(heroProgress()); onScroll();
}
function disableScrub() {
  if (!scrubOn) return; scrubOn = false;
  removeEventListener('scroll', onScroll);
  if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  bands.forEach(b => { b.el.style.removeProperty('opacity'); b.el.style.removeProperty('visibility'); b.el.style.setProperty('--k', 1); });
}
function applyHeroMode() { if (GATES.some(q => matchMedia(q).matches)) disableScrub(); else enableScrub(); }
const MQLS = GATES.map(q => matchMedia(q));
MQLS.forEach(m => m.addEventListener('change', applyHeroMode));

/* ---------- nav ---------- */
const nav = $('#nav'); let navSolid = null;
function navCheck() { const s = scrollY > innerHeight * 0.6; if (s !== navSolid) { nav.classList.toggle('solid', s); navSolid = s; } }
addEventListener('scroll', navCheck, { passive: true }); navCheck();

/* ---------- reveal choreography ---------- */
const revObs = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); setTimeout(() => e.target.classList.add('done'), 1400); }
}), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach(el => revObs.observe(el));

/* ---------- section scroll drives: parallax + flight path ---------- */
const para = $$('[data-parallax]').map(el => ({ el, img: $('img', el), f: +el.dataset.parallax, on: false, last: null }));
const pObs = new IntersectionObserver(es => es.forEach(e => { const p = para.find(x => x.el === e.target); if (p) p.on = e.isIntersecting; }));
para.forEach(p => pObs.observe(p.el));
const flight = $('#flightDraw'), pathWrap = $('.path-wrap');
let flightLen = 0, lastFlight = -1;
if (flight) { flightLen = flight.getTotalLength(); flight.style.strokeDasharray = flightLen; flight.style.strokeDashoffset = flightLen; }
let secRaf = null;
function sectionDrives() {
  secRaf = null;
  if (RM.matches) return;
  para.forEach(p => {
    if (!p.on) return;
    const r = p.el.getBoundingClientRect();
    const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    const y = Math.round(-c * p.f * r.height);
    if (y !== p.last) { p.img.style.setProperty('--py', y + 'px'); p.last = y; }
  });
  if (flight && pathWrap) {
    const r = pathWrap.getBoundingClientRect();
    const t = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3), 0, 1);
    const off = Math.round(flightLen * (1 - t));
    if (off !== lastFlight) { flight.style.strokeDashoffset = off; lastFlight = off; }
  }
}
addEventListener('scroll', () => { if (secRaf === null) secRaf = requestAnimationFrame(sectionDrives); }, { passive: true });
sectionDrives();

/* ---------- Pi lives in pi.js ---------- */
const say = (t, ms) => window.Pi && Pi.say(t, ms);
const cheer = () => window.Pi && Pi.cheer();

/* ---------- the one interactive moment: hold to put on the blazer ---------- */
const holdBtn = $('#holdBtn'), gains = $('#gains'), why = $('#why');
let hp = 0, holding = false, holdRaf = null, holdLast = 0, won = false;
function holdTick(now) {
  const dt = Math.min(50, now - (holdLast || now)); holdLast = now;
  hp = clamp(hp + (holding ? dt / 1500 : -dt / 700), 0, 1);
  holdBtn.style.setProperty('--hp', hp.toFixed(3));
  if (hp >= 1 && !won) { won = true; gains.classList.add('lit'); why.classList.add('won'); holdBtn.querySelector('span').innerHTML = 'Blazer<br>on.'; say('Looking sharp. Now you are ready.'); cheer(); }
  if ((holding && hp < 1) || (!holding && hp > 0 && !won)) holdRaf = requestAnimationFrame(holdTick); else { holdRaf = null; holdLast = 0; }
}
function holdStart(e) { if (won) return; e.preventDefault(); holding = true; if (!holdRaf) holdRaf = requestAnimationFrame(holdTick); }
function holdEnd() { holding = false; if (!holdRaf && !won) holdRaf = requestAnimationFrame(holdTick); }
holdBtn.addEventListener('pointerdown', holdStart);
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => holdBtn.addEventListener(ev, holdEnd));
holdBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) holdStart(e); });
holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });

/* ---------- reduced motion, live in both directions ---------- */
function pinToFinalStates() {
  if (flight) flight.style.strokeDashoffset = 0;
  para.forEach(p => p.img.style.setProperty('--py', '0px'));
  hp = 1; holdBtn.style.setProperty('--hp', 1); gains.classList.add('lit');
  $$('.reveal').forEach(el => el.classList.add('in'));
}
function unpinFinalStates() {
  if (!won) { hp = 0; holdBtn.style.setProperty('--hp', 0); gains.classList.remove('lit'); }
  lastFlight = -1; para.forEach(p => p.last = null); sectionDrives();
}
RM.addEventListener('change', e => { if (e.matches) pinToFinalStates(); else applyHeroMode(); });
if (RM.matches) pinToFinalStates();

document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

applyHeroMode();
})();
