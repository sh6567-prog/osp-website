/* Pi, the OSP guide: swoops between sections on curved flight paths, leaves a spark trail, talks (optionally out loud) and changes mood. */
(() => {
'use strict';
const pi = document.getElementById('pi');
const bubble = document.getElementById('piSay');
const body = pi.querySelector('.pi-body');
const pupil = pi.querySelector('.pi-pupil'), glint = pi.querySelector('.pi-glint');
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const NARROW = matchMedia('(max-width: 900px)');

/* a rig between the positioned guide and the svg carries flight rotation and scale, so the bubble stays level */
const rig = document.createElement('div'); rig.className = 'pi-rig';
body.replaceWith(rig); rig.appendChild(body);

/* extra eye shapes for moods */
const eye = pi.querySelector('.pi-eye');
eye.insertAdjacentHTML('beforeend',
  '<path class="pi-happy" d="M38 54 Q50 40 62 54" fill="none" stroke="#F4EFE4" stroke-width="5" stroke-linecap="round"/>' +
  '<path class="pi-brow" d="M37 35 L60 39" stroke="#FFB547" stroke-width="3.5" stroke-linecap="round"/>');

/* ---------- voice: off by default, the visitor switches it on ---------- */
const voiceBtn = document.createElement('button');
voiceBtn.type = 'button'; voiceBtn.className = 'pi-voice';
voiceBtn.setAttribute('aria-pressed', 'false'); voiceBtn.setAttribute('aria-label', 'Let Pi speak out loud');
voiceBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path class="w1" d="M16 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="w2" d="M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="x" d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
pi.appendChild(voiceBtn);
/* Pi's recorded lines (natural voice). Any line without a recording stays silent. */
const VOICE_LINES = ["Hello! I am Pi. Now you can hear me too.", "This way. Scroll to begin the journey.", "Two olympiads are open. Tap one to see how it works.", "Through the blue door. Hold on!", "Pink door next. Chemistry!", "The AI Olympiad. Here is exactly how it works.", "The first Asia-Pacific AI Olympiad had 128 contestants. Pakistan wants in.", "Keep scrolling. I will walk you to contest day.", "The Chemistry Olympiad. Here is exactly how it works.", "Sixty editions. That is a lot of chemistry.", "Scroll and watch thirty years of the Mendeleev unfold.", "Two theory rounds, then the real lab. My favourite part.", "Dates land here the moment they are confirmed.", "Four stops. I will be with you at every one.", "Go on. Press and hold the green button.", "We are building something big for Pakistan.", "Ask away. Parents ask the best questions.", "Your olympiad starts here. Shabash!", "In 2020 it went online. Chemistry did not stop.", "Brazil 2025: forty countries! The biggest yet.", "Sixty editions. Pakistan could be in the next one.", "Looking sharp. Now you are ready.", "Shabash! You are on the list.", "Hi! I am Pi, your guide.", "Curious? Good. That is the whole idea.", "Keep scrolling, there is more to find.", "Tap the speaker and I will talk out loud.", "Step one: get picked for the national team.", "Four contestants. One flag.", "Practice round first. Breathe.", "Six hours. Just you and the data.", "And this is where medals happen!", "Welcome! I am Pi, your guide to the world of olympiads.", "Not sure yet? Tap Why take part, and I will show you.", "Here are the key facts: the next edition, who can enter, and our deadline.", "Tap Numbers next, or use the arrow at the bottom.", "Contest day is six hours long, and you work on your own.", "Five stops between you and a medal. Watch, or use the arrows.", "The next dates are coming soon. They will appear right here.", "Tap through the numbers, thirty years of history, and the rounds.", "In 2026, 161 students from 37 countries took part.", "Watch thirty years of the Mendeleev Olympiad draw itself.", "Here is how this olympiad works.", "First, choose the olympiad that excites you.", "Then register. A parent or guardian signs off.", "Prepare with past papers and resources.", "Then compete, and collect your results!", "These numbers fill in as students join.", "Here we go!"];
const CLIP = new Map(VOICE_LINES.map((t, i) => [t, 'assets/voice/pi-' + String(i + 1).padStart(2, '0') + '.mp3']));
let voiceOn = false, clip = null;
try { voiceOn = localStorage.getItem('osp-pi-voice') !== 'off'; } catch (e) { voiceOn = true; }
let unlocked = false, pendingLine = '';
const unlock = () => { if (unlocked) return; unlocked = true; if (pendingLine && voiceOn) { const t = pendingLine; pendingLine = ''; speak(t); } };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, { once: true, capture: true, passive: true }));
function speak(text) {
  if (!voiceOn || document.hidden) return;
  const src = CLIP.get(text); if (!src) return;
  if (!unlocked) { pendingLine = text; return; }
  if (clip) { clip.pause(); clip.onended = null; }
  clip = new Audio(src); clip.volume = 0.9;
  clip.onplaying = () => pi.classList.add('speaking');
  clip.onended = clip.onerror = clip.onpause = () => pi.classList.remove('speaking');
  clip.play().catch(() => pi.classList.remove('speaking'));
}
function setVoice(on) {
  voiceOn = on; voiceBtn.setAttribute('aria-pressed', String(on)); pi.classList.toggle('voice-on', on);
  voiceBtn.setAttribute('aria-label', on ? 'Mute Pi' : 'Let Pi speak out loud');
  try { localStorage.setItem('osp-pi-voice', on ? 'on' : 'off'); } catch (e) {}
  if (on) { lastLine = ''; say('Hello! I am Pi. Now you can hear me too.', 3600); cheer(); }
  else { if (clip) clip.pause(); pi.classList.remove('speaking'); }
}
voiceBtn.addEventListener('click', e => { e.stopPropagation(); setVoice(!voiceOn); });
pi.classList.toggle('voice-on', voiceOn); voiceBtn.setAttribute('aria-pressed', String(voiceOn));
document.addEventListener('visibilitychange', () => { if (document.hidden && clip) clip.pause(); });
// Pi lives in the intro only: leaving it silences Pi at once
document.addEventListener('osp:screen', () => { if (!piHere()) { if (clip) clip.pause(); clearTimeout(sayTimer); pi.classList.remove('talk', 'speaking'); lastLine = ''; } });

/* ---------- speech bubble: typed out letter by letter ---------- */
let sayTimer = null, typeTimer = null, lastLine = '';
const piHere = () => document.body.classList.contains('in-intro');
function say(text, ms = 4200) {
  if (!text || text === lastLine || !piHere()) return;
  lastLine = text; pi.classList.add('talk');
  clearTimeout(sayTimer); clearInterval(typeTimer);
  bubble.setAttribute('aria-label', text);
  if (RM.matches) bubble.textContent = text;
  else {
    let i = 0; bubble.textContent = '';
    typeTimer = setInterval(() => { i += 1; bubble.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typeTimer); }, 22);
  }
  speak(text);
  sayTimer = setTimeout(() => { pi.classList.remove('talk'); lastLine = ''; }, ms + text.length * 22);
}
/* ---------- moods ---------- */
let moodTimer = null;
function mood(name, ms = 2600) {
  pi.classList.remove('mood-happy', 'mood-wow', 'mood-puzzled', 'mood-think');
  if (name) pi.classList.add('mood-' + name);
  clearTimeout(moodTimer);
  if (name && ms) moodTimer = setTimeout(() => mood(null), ms);
}
function cheer() { pi.classList.remove('happy'); void pi.offsetWidth; pi.classList.add('happy'); mood('happy', 2400); }

/* ---------- the eye follows the pointer ---------- */
let eyeRaf = null, ex = 0, ey = 0;
addEventListener('pointermove', e => {
  if (RM.matches) return;
  const r = pi.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.52);
  const d = Math.hypot(dx, dy) || 1, m = Math.min(4.5, d / 60);
  ex = dx / d * m; ey = dy / d * m;
  if (!eyeRaf) eyeRaf = requestAnimationFrame(() => { eyeRaf = null; const t = `translate(${ex.toFixed(1)}px,${ey.toFixed(1)}px)`; pupil.style.transform = t; glint.style.transform = t; });
}, { passive: true });
(function blinkLoop() { setTimeout(() => { if (!document.hidden && !RM.matches) { pi.classList.add('blink'); setTimeout(() => pi.classList.remove('blink'), 140); } blinkLoop(); }, 3200 + Math.random() * 3000); })();
body.addEventListener('click', () => { cheer(); say(['Hi! I am Pi, your guide.', 'Two olympiads are open. Tap one to see how it works.'][Math.floor(Math.random() * 2)]); });

/* ---------- what Pi says at each stop ---------- */
const LINES = {
  top: ['Hi! I am Pi, your guide.', 'happy'],
  orbit: ['Two olympiads are open. Tap one to see how it works.', 'wow'],
  ai: ['The AI Olympiad. Here is exactly how it works.', 'happy'],
  'ai-stats': ['The first Asia-Pacific AI Olympiad had 128 contestants. Pakistan wants in.', 'wow'],
  chem: ['The Chemistry Olympiad. Here is exactly how it works.', 'wow'],
  'chem-stats': ['Sixty editions. That is a lot of chemistry.', 'wow'],
  'chem-rounds': ['Two theory rounds, then the real lab. My favourite part.', 'happy'],
  board: ['Dates land here the moment they are confirmed.', null],
  how: ['Four stops. I will be with you at every one.', 'happy'],
  why: ['Go on. Press and hold the green button.', 'think'],
  about: ['We are building something big for Pakistan.', 'happy'],
  faq: ['Ask away. Parents ask the best questions.', null],
  register: ['Your olympiad starts here. Shabash!', 'happy'],
  gen: ['Here is how this olympiad works.', 'happy']
};
const APP = document.body.classList.contains('app');
const staticAnchors = [];
[['how', 'how'], ['why', 'why'], ['about', 'about'], ['faq', 'faq'], ['register', 'register']].forEach(([id, key]) => { const el = document.getElementById(id); if (el) staticAnchors.push({ el, key }); });
const anchors = () => [...document.querySelectorAll('[data-pi]')].filter(el => el.dataset.pi).map(el => ({ el, key: el.dataset.pi })).concat(staticAnchors);
const SIZE = () => pi.offsetWidth || 86;

function home() { const s = SIZE(); return [innerWidth - s - Math.max(16, innerWidth * 0.03), innerHeight - s - Math.max(18, innerHeight * 0.04) - (APP ? (NARROW.matches ? 76 : 64) : 0)]; }
function pickTarget() {
  let best = null, bestScore = -1;
  const mid = innerHeight * 0.5;
  for (const a of anchors()) {
    const r = a.el.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.15 || r.top > innerHeight * 0.85) continue;
    const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    const tall = r.height > innerHeight * 1.5; // pinned scenes: Pi rides along the whole way
    if (r.width === 0 || getComputedStyle(a.el).visibility === 'hidden' || a.el.closest('.leave,.closing')) continue;
    const score = (tall ? 1.05 : vis / Math.max(1, Math.min(r.height, innerHeight))) - (tall ? 0 : Math.abs((r.top + r.bottom) / 2 - mid) / innerHeight * 0.3) + (+a.el.dataset.piZ || 0) * 2;
    if (score > bestScore) { bestScore = score; best = { a, r, tall }; }
  }
  return best;
}


/* ---------- guided tour: on each screen Pi walks you through it, line by line, flying to what it talks about ---------- */
const TOUR = {
  top: [{ t: 'Welcome! I am Pi, your guide to the world of olympiads.', m: 'happy' }],
  orbit: [
    { at: '.home-copy h1', t: 'Welcome! I am Pi, your guide to the world of olympiads.', m: 'happy' },
    { at: '#ocards', pos: 'ar', t: 'Two olympiads are open. Tap one to see how it works.', m: 'wow' },
    { at: '.home-actions', t: 'Not sure yet? Tap Why take part, and I will show you.', m: 'think' }
  ],
  ai: [
    { at: 'h2', t: 'The AI Olympiad. Here is exactly how it works.', m: 'happy' },
    { at: '.facts', t: 'Here are the key facts: the next edition, who can enter, and our deadline.', m: 'think' },
    { sel: '.ov-tabs', t: 'Tap Numbers next, or use the arrow at the bottom.', m: 'happy' }
  ],
  'ai-stats': [
    { at: '.stat', t: 'The first Asia-Pacific AI Olympiad had 128 contestants. Pakistan wants in.', m: 'wow' },
    { at: '.stat-clock', t: 'Contest day is six hours long, and you work on your own.', m: 'think' }
  ],
  'ai-journey': [{ at: '.j-head h3', t: 'Five stops between you and a medal. Watch, or use the arrows.', m: 'happy' }],
  chem: [
    { at: 'h2', t: 'The Chemistry Olympiad. Here is exactly how it works.', m: 'wow' },
    { at: '.facts', t: 'The next dates are coming soon. They will appear right here.', m: 'think' },
    { sel: '.ov-tabs', t: 'Tap through the numbers, thirty years of history, and the rounds.', m: 'happy' }
  ],
  'chem-stats': [
    { at: '.stat', t: 'Sixty editions. That is a lot of chemistry.', m: 'wow' },
    { at: '.stat:nth-child(3)', t: 'In 2026, 161 students from 37 countries took part.', m: 'happy' }
  ],
  'chem-route': [{ at: '.r-head h3', t: 'Watch thirty years of the Mendeleev Olympiad draw itself.', m: 'think' }],
  'chem-rounds': [{ at: '.round-cards', t: 'Two theory rounds, then the real lab. My favourite part.', m: 'happy' }],
  gen: [{ at: 'h2', t: 'Here is how this olympiad works.', m: 'happy' }],
  how: [
    { at: 'h2', t: 'Four stops. I will be with you at every one.', m: 'happy' },
    { at: '.s1', pos: 'b', t: 'First, choose the olympiad that excites you.', m: 'think' },
    { at: '.s2', pos: 'b', t: 'Then register. A parent or guardian signs off.', m: 'happy' },
    { at: '.s3', pos: 'b', t: 'Prepare with past papers and resources.', m: 'think' },
    { at: '.s4', pos: 'b', t: 'Then compete, and collect your results!', m: 'wow' }
  ],
  why: [{ at: '.hold', t: 'Go on. Press and hold the green button.', m: 'think' }],
  board: [{ at: '.board-table', t: 'Dates land here the moment they are confirmed.', m: 'happy' }],
  about: [
    { at: 'h2', t: 'We are building something big for Pakistan.', m: 'happy' },
    { at: '.stats', t: 'These numbers fill in as students join.', m: 'think' }
  ],
  faq: [{ at: '.faq-list', t: 'Ask away. Parents ask the best questions.', m: 'happy' }],
  register: [{ t: 'Your olympiad starts here. Shabash!', m: 'happy' }]
};
let tour = null, tourEl = null, tourTimer = null, tourPos = null;
const toured = new Set();
function tourRoot() {
  return document.querySelector('.sheet-wrap:not([hidden]):not(.closing) .sheet')
    || document.querySelector('.screen:not([hidden]):not(.leave) .ov-pane:not([hidden])')
    || document.querySelector('.screen:not([hidden]):not(.leave)') || document.body;
}
function focusOn(el) {
  document.querySelectorAll('.pi-focus').forEach(x => x !== el && x.classList.remove('pi-focus'));
  if (el) el.classList.add('pi-focus');
}
function startTour(key) {
  clearTimeout(tourTimer); focusOn(null); tourEl = null;
  const steps = TOUR[key]; if (!steps) { tour = null; return; }
  tour = { key, steps: toured.has(key) ? steps.slice(0, 1) : steps, i: -1 };
  toured.add(key);
  nextStep();
}
function nextStep() {
  clearTimeout(tourTimer);
  if (!tour) return;
  const st = tour.steps[++tour.i];
  if (!st) { focusOn(null); tour = null; return; }
  const root = tourRoot(), sel = st.at || st.sel;
  tourEl = sel ? (root.querySelector(sel) || document.querySelector('.screen:not([hidden]):not(.leave) ' + sel)) : null;
  if (tourEl && tourEl.getBoundingClientRect().width === 0) tourEl = null;
  if (tourEl && !RM.matches) {
    const r = tourEl.getBoundingClientRect(), sc = tourEl.closest('.screen,.sheet');
    if (sc && (r.top < 120 || r.bottom > innerHeight - 40)) tourEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  tourPos = st.pos || null;
  focusOn(tourEl);
  computeTarget(); launch(); if (!raf) raf = requestAnimationFrame(frame);
  const key = tour.key;
  setTimeout(() => {
    if (!tour || tour.key !== key) return;
    lastLine = ''; say(st.t, 5200); if (st.m) mood(st.m, 2600);
    waitFor(st.t, () => { if (tour && tour.key === key) nextStep(); });
  }, tour.i === 0 ? 450 : 650);
}
/* wait until the line has been heard (recording) or read (text) */
function waitFor(text, cb) {
  const readMs = Math.max(2600, 1200 + text.length * 48);
  if (clip && CLIP.get(text) && voiceOn && !clip.paused) {
    const c = clip; let done = false;
    const go = () => { if (done) return; done = true; tourTimer = setTimeout(cb, 700); };
    c.addEventListener('ended', go, { once: true }); c.addEventListener('error', go, { once: true });
    tourTimer = setTimeout(go, 12000);
  } else tourTimer = setTimeout(cb, readMs);
}
/* where Pi floats while it talks about something: beside it, clear of the text */
function contentRect(el) {
  const rg = document.createRange(); rg.selectNodeContents(el);
  const a = rg.getBoundingClientRect(), b = el.getBoundingClientRect();
  return a.width && a.height ? { left: Math.max(a.left, b.left), right: Math.min(a.right, b.right), top: b.top, bottom: b.bottom, width: a.width, height: b.height } : b;
}
function besideTarget(el, s, pos) {
  const r = contentRect(el), B = 270, G = 18;
  let x, y, side = 'r';
  if (pos === 'ar') { x = r.right - s; y = r.top - s - 6; side = 'l'; }
  else if (pos === 'b') { x = r.left + 10; y = r.bottom + 10; }
  else if (r.right + G + s + B < innerWidth) { x = r.right + G; y = r.top + Math.min(16, r.height / 2 - s / 2); }
  else if (r.left - G - s - B > 0) { x = r.left - G - s; y = r.top + Math.min(16, r.height / 2 - s / 2); side = 'l'; }
  else if (r.bottom + s + 30 < innerHeight - 10) { x = Math.min(r.left + 24, innerWidth - s - B - 20); y = r.bottom + 12; }
  else { x = Math.min(r.left + 24, innerWidth - s - B - 20); y = r.top - s - 12; }
  return { x: Math.min(Math.max(12, x), innerWidth - s - 12), y: Math.min(Math.max(70, y), innerHeight - s - 16), side };
}

/* ---------- flight ---------- */
let px = null, py = null, tx = 0, ty = 0, raf = null, current = null, flight = null, side = 1, prevX = 0, prevY = 0;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- keep Pi and its speech bubble off the text ---------- */
let rectCache = null, rectAt = 0;
const TEXT_SEL = 'h1,h2,h3,h4,p,dt,dd,li,label,input,select,textarea,.btn,button:not(.pi-guide *),a,.stat,.round,.j-stop,.ocard,.r-chart,.r-now,table,summary';
function textRects() {
  const now = performance.now();
  if (rectCache && now - rectAt < 250) return rectCache;
  const root = document.querySelector('.sheet-wrap:not([hidden]):not(.closing) .sheet') || document.querySelector('.screen:not([hidden]):not(.leave)') || document.querySelector('main') || document.body;
  const out = [];
  const roots = [root, document.querySelector('.ov-bar'), document.querySelector('.dock'), document.querySelector('.nav')].filter(Boolean);
  for (const rt of roots) for (const el of rt.querySelectorAll(TEXT_SEL)) {
    if (el.closest('.pi-guide')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    if (getComputedStyle(el).visibility === 'hidden') continue;
    out.push(r);
  }
  rectCache = out; rectAt = now; return out;
}
function piBoxes(x, y, s) {
  const boxes = [{ l: x - 6, t: y - 6, r: x + s + 6, b: y + s + 6 }];
  const talking = true;
  if (talking) {
    if (NARROW.matches) boxes.push({ l: x + s - 214, t: y - 100, r: x + s, b: y });
    else if (x + s + 270 > innerWidth) boxes.push({ l: x - 270, t: y + 4, r: x - 6, b: y + 96 });
    else boxes.push({ l: x + s + 6, t: y + 4, r: x + s + 270, b: y + 96 });
  }
  return boxes;
}
function overlap(x, y, s, rects) {
  let a = 0;
  for (const b of piBoxes(x, y, s)) for (const r of rects) {
    const w = Math.min(b.r, r.right) - Math.max(b.l, r.left), h = Math.min(b.b, r.bottom) - Math.max(b.t, r.top);
    if (w > 0 && h > 0) a += w * h;
  }
  return a;
}
function avoidText(x, y, s) {
  const rects = textRects();
  if (!overlap(x, y, s, rects)) return [x, y];
  const top = 74, bot = innerHeight - s - (NARROW.matches ? 80 : 16), step = 28;
  let best = [x, y], bestScore = Infinity;
  for (let cy = top; cy <= bot; cy += step) for (let cx = 10; cx <= innerWidth - s - 10; cx += step) {
    const o = overlap(cx, cy, s, rects), score = o * 50 + Math.hypot(cx - x, cy - y);
    if (score < bestScore) { bestScore = score; best = [cx, cy]; }
  }
  return best;
}
function computeTarget() {
  const s = SIZE(), h = home();
  const hit = pickTarget(), dock = !(NARROW.matches || RM.matches);
  let tourSide = null;
  if (APP && dock && tourEl && tourEl.isConnected && tourEl.getBoundingClientRect().width) {
    const b = besideTarget(tourEl, s, tourPos); tx = b.x; ty = b.y; tourSide = b.side;
  } else if (dock && hit && hit.a.key !== 'top') {
    const r = hit.r;
    let x, y;
    const spot = hit.a.el.dataset.piSpot, M = Math.max(24, innerWidth * 0.035);
    if (spot === 'beside') {
      x = r.right + 22; y = Math.max(r.top + r.height * 0.5, 90);
      if (x + s > innerWidth - 12) { x = r.left - s - 22; }
      if (x < 12) { x = innerWidth - s - M; y = innerHeight - s - 90; }
    }
    else if (spot === 'tr') { x = innerWidth - s - M; y = 150; }
    else if (spot === 'tl') { x = M; y = 150; }
    else if (spot === 'tc') { x = innerWidth * 0.52; y = 160; }
    else if (spot === 'br') { x = innerWidth - s - M; y = innerHeight - s - 96; }
    else if (spot === 'bl') { x = M; y = innerHeight - s - 96; }
    else if (hit.tall && hit.a.el.dataset.piDock === 'left') { x = Math.max(24, innerWidth * 0.05); y = Math.max(250, innerHeight * 0.33); }
    else if (hit.tall) { x = innerWidth - s - Math.max(28, innerWidth * 0.04); y = Math.max(96, innerHeight * 0.16); }
    else {
      x = r.right + 24; y = Math.max(r.top + 40, 90);
      if (x + s > innerWidth - 16) x = r.right - s - 24;
    }
    x = Math.min(Math.max(16, x), innerWidth - s - 16);
    y = Math.min(Math.max(84, y), innerHeight - s - 24);
    tx = x; ty = y;
  } else { tx = h[0]; ty = h[1]; }
  if (APP) [tx, ty] = avoidText(tx, ty, s);
  const key = hit ? hit.a.key : 'top';
  if (key !== current) {
    const first = current === null;
    current = key;
    if (APP) { startTour(key); return; }
    const L = LINES[key];
    if (!first) launch();
    if (L) setTimeout(() => { if (current === key) { say(L[0]); if (L[1]) mood(L[1], 2600); } }, first ? 0 : 450);
  }
  pi.classList.toggle('left-bubble', tourSide ? tourSide === 'l' : tx + s + 270 > innerWidth);
}

/* start a curved flight from where Pi is now; the end point keeps tracking the live target */
function launch() {
  if (RM.matches || px === null) return;
  const dist = Math.hypot(tx - px, ty - py);
  side = -side;
  flight = { x0: px, y0: py, t0: performance.now(), dur: Math.max(900, Math.min(1700, 700 + dist * 0.9)), dist,
    bend: dist < 60 ? 0 : side * Math.min(260, dist * 0.45), lift: dist < 60 ? 150 : Math.min(220, 60 + dist * 0.25), spin: dist > 420 ? side * 360 : 0 };
  pi.classList.add('flying');
  trailOn = true;
}

function frame(now) {
  raf = null;
  if (px === null) { px = tx; py = ty; }
  let rot = 0, sc = 1, moving;
  if (flight) {
    const t = Math.min(1, (now - flight.t0) / flight.dur), e = ease(t);
    const x0 = flight.x0, y0 = flight.y0, x2 = tx, y2 = ty;
    const mx = (x0 + x2) / 2, my = (y0 + y2) / 2, dx = x2 - x0, dy = y2 - y0, L = Math.hypot(dx, dy) || 1;
    const cx = mx + (-dy / L) * flight.bend, cy = my + (dx / L) * flight.bend - flight.lift;
    const u = 1 - e;
    const nx = u * u * x0 + 2 * u * e * cx + e * e * x2, ny = u * u * y0 + 2 * u * e * cy + e * e * y2;
    const vx = nx - px, vy = ny - py;
    px = nx; py = ny;
    rot = Math.max(-28, Math.min(28, vx * 1.6)) + flight.spin * e;
    sc = 1 + 0.22 * Math.sin(Math.PI * t);
    moving = true;
    if (t >= 1) { flight = null; pi.classList.remove('flying'); trailOn = false; }
  } else {
    const k = RM.matches ? 1 : 0.14;
    px += (tx - px) * k; py += (ty - py) * k;
    rot = Math.max(-14, Math.min(14, (tx - px) * 0.06));
    moving = Math.hypot(tx - px, ty - py) > 0.5;
  }
  pi.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
  rig.style.transform = `rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
  emit();
  if (moving || sparks.length) raf = requestAnimationFrame(frame);
}
function update() { computeTarget(); if (!raf) raf = requestAnimationFrame(frame); }

/* ---------- spark trail on its own canvas ---------- */
const cv = document.createElement('canvas'); cv.className = 'pi-trail'; cv.setAttribute('aria-hidden', 'true');
pi.before(cv);
const ctx = cv.getContext('2d');
let sparks = [], trailOn = false;
function sizeTrail() { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
sizeTrail();
function emit() {
  const s = SIZE(), cx = px + s / 2, cy = py + s / 2;
  if (trailOn) {
    const sp = Math.hypot(cx - prevX, cy - prevY);
    const n = Math.min(6, 1 + Math.floor(sp / 6));
    for (let i = 0; i < n; i++) {
      const f = i / n;
      sparks.push({ x: prevX + (cx - prevX) * f + (Math.random() - .5) * 14, y: prevY + (cy - prevY) * f + (Math.random() - .5) * 14,
        vx: (Math.random() - .5) * .6, vy: (Math.random() - .5) * .6 + .25, life: 1, r: 1 + Math.random() * 2.6, c: Math.random() < .7 ? '255,181,71' : '244,239,228' });
    }
  }
  prevX = cx; prevY = cy;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  sparks = sparks.filter(p => (p.life -= 0.022) > 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const p of sparks) {
    p.x += p.vx; p.y += p.vy;
    ctx.fillStyle = `rgba(${p.c},${(p.life * 0.85).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + p.life * 0.6), 0, 6.283); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

addEventListener('scroll', update, { passive: true, capture: true });
document.addEventListener('osp:screen', update);
addEventListener('resize', () => { sizeTrail(); update(); });
NARROW.addEventListener('change', update);
pi.style.left = '0'; pi.style.top = '0'; pi.style.right = 'auto'; pi.style.bottom = 'auto';
update();
/* entrance: Pi swoops in from the top-left on first visit */
if (!RM.matches) { px = -140; py = innerHeight * 0.22; prevX = px; prevY = py; launch(); if (!raf) raf = requestAnimationFrame(frame); }

window.Pi = { say, mood, cheer };
})();
