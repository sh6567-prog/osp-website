/* Pi, the OSP guide.
   On a laptop Pi rides a glowing rail down the right edge of the page, tracing the visitor's path section by section,
   leaving a trail of sparks and pointing the way on. On a phone Pi sits in the corner with a progress ring.
   Pi talks in a small bubble that never covers text (if there is no clear space, a dot on Pi says "tap me"),
   looks at the pointer, reacts to what the visitor does, and can speak out loud with the speaker button (off by default). */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const WIDE = matchMedia('(min-width: 1100px)');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- the script: one line per stop, in page order. v = recorded voice clip number ---------- */
const STOPS = [
  { id: 'top', label: 'Welcome', t: 'Welcome! I am Pi, your guide to the world of olympiads.', v: 33, rail: 1 },
  { id: 'worlds', label: 'Olympiads', t: 'Two olympiads are coming to Pakistan. Tap a glowing planet, or drag to spin.', rail: 1 },
  { id: 'enter-ai', label: 'AI door', t: 'Through the blue door. Hold on!', v: 4 },
  { id: 'world-ai', label: 'AI Olympiad', t: 'The first Asia-Pacific AI Olympiad had 128 contestants. Pakistan wants in.', v: 7, rail: 1 },
  { id: 'aiLab', label: 'AI lab', t: 'Tap the board to add a point, then watch the model learn.' },
  { sel: '#world-ai .journey', label: 'AI journey', t: 'Contest day is six hours long, and you work on your own.', v: 37 },
  { id: 'enter-chem', label: 'Chemistry door', t: 'Pink door next. Chemistry!', v: 5 },
  { id: 'world-chem', label: 'Chemistry Olympiad', t: 'Two theory rounds, then the real lab. My favourite part.', v: 12, rail: 1 },
  { id: 'molLab', label: 'Molecules', t: 'Drag the molecule to turn it. Try benzene!' },
  { sel: '#world-chem .route', label: 'History', t: 'Watch thirty years of the Mendeleev Olympiad draw itself.', v: 42 },
  { id: 'dates', label: 'Dates', t: 'Dates land here the moment they are confirmed.', v: 13, rail: 1 },
  { id: 'how', label: 'How it works', t: 'Four stops. I will be with you at every one.', v: 14, rail: 1 },
  { id: 'why', label: 'Why take part', t: 'Go on. Press and hold the green button.', v: 15, rail: 1 },
  { id: 'about', label: 'About', t: 'Curious? Good. That is the whole idea.', v: 25, rail: 1 },
  { id: 'parents', label: 'Parents and schools', t: 'Parents: privacy, consent and fees are all explained right here.', rail: 1 },
  { id: 'faq', label: 'FAQ', t: 'Ask away. Parents ask the best questions.', v: 17, rail: 1 },
  { id: 'join', label: 'Register', t: 'Be the first to hear. It takes about two minutes, and nothing is charged.', rail: 1 }
].map(s => ({ ...s, el: s.sel ? $(s.sel) : document.getElementById(s.id) })).filter(s => s.el);
const clipFor = n => n ? 'assets/voice/pi-' + String(n).padStart(2, '0') + '.mp3' : null;
const EXTRA = { blazer: ['Looking sharp. Now you are ready.', 22], idle: ['Keep scrolling, there is more to find.', 26], hello: ['Hi! I am Pi, your guide.', 24], here: ['Here we go!', 49],
  j: [['Step one: get picked for the national team.', 28], ['Four contestants. One flag.', 29], ['Practice round first. Breathe.', 30], ['Six hours. Just you and the data.', 31], ['And this is where medals happen!', 32]],
  y2020: ['In 2020 it went online. Chemistry did not stop.', 19], y2025: ['Brazil 2025: forty countries! The biggest yet.', 20], y2026: ['Sixty editions. Pakistan could be in the next one.', 21] };

/* ---------- build Pi ---------- */
const SVG = `<svg class="pg-body" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="pgCore" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#FFD27A"/><stop offset="1" stop-color="#C9822A"/></radialGradient></defs>
<polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="#1B2150" stroke="#FFB547" stroke-width="2.5"/><polygon points="50,4 90,27 50,40 10,27" fill="#2A3270"/><polygon points="10,27 50,40 30,72 10,73" fill="#222A62"/><polygon points="90,27 90,73 70,72 50,40" fill="#141A45"/><polygon points="50,40 70,72 30,72" fill="url(#pgCore)" opacity=".9"/><polygon points="30,72 70,72 50,96 10,73" fill="#1B2150"/><polygon points="70,72 90,73 50,96" fill="#10153A"/>
<g stroke="#FFB547" stroke-width="1.2" fill="none" opacity=".85"><path d="M50 4 L50 40 L10 27 M50 40 L90 27 M50 40 L30 72 L10 73 M50 40 L70 72 L90 73 M30 72 L70 72 M30 72 L50 96 L70 72"/></g>
<g class="pg-eye"><circle class="pg-white" cx="50" cy="52" r="13" fill="#F4EFE4"/><circle class="pg-pupil" cx="50" cy="52" r="6.5" fill="#0E1330"/><circle class="pg-glint" cx="47.5" cy="49.5" r="2" fill="#fff"/><path class="pg-happy" d="M38 55 Q50 41 62 55" fill="none" stroke="#F4EFE4" stroke-width="5" stroke-linecap="round"/><rect class="pg-lid" x="36" y="37" width="28" height="0" fill="#2A3270"/></g></svg>`;
const rail = document.createElement('nav'); rail.className = 'pg-rail'; rail.setAttribute('aria-label', 'Page map');
rail.innerHTML = `<div class="pg-line"><i></i></div>` + STOPS.filter(s => s.rail).map(s => `<a class="pg-dot" href="#${s.el.id}" data-for="${s.el.id}"><span>${s.label}</span></a>`).join('');
const pi = document.createElement('div'); pi.className = 'pg'; pi.id = 'pi';
pi.innerHTML = `<button type="button" class="pg-hit" aria-label="Pi, your guide. Tap for a tip.">${SVG}<svg class="pg-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><circle class="f" cx="20" cy="20" r="18" pathLength="100"/></svg></button>
<span class="pg-arrow" aria-hidden="true"></span><span class="pg-ping" aria-hidden="true"></span>
<button type="button" class="pg-voice" aria-pressed="false" aria-label="Let Pi speak out loud"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="x" d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
const bubble = document.createElement('div'); bubble.className = 'pg-bubble'; bubble.setAttribute('role', 'status'); bubble.setAttribute('aria-live', 'polite');
bubble.innerHTML = `<p class="pg-text"></p><button type="button" class="pg-next"></button><button type="button" class="pg-x" aria-label="Close">×</button>`;
const spark = document.createElement('canvas'); spark.className = 'pg-sparks'; spark.setAttribute('aria-hidden', 'true');
document.body.append(spark, rail, bubble, pi);
document.body.classList.add('has-pi');
const fill = $('.pg-line i', rail), dotsEls = $$('.pg-dot', rail), textEl = $('.pg-text', bubble), nextBtn = $('.pg-next', bubble);
const pupil = $('.pg-pupil', pi), glint = $('.pg-glint', pi), ringF = $('.pg-ring .f', pi), voiceBtn = $('.pg-voice', pi);

/* ---------- voice (recorded clips only, never robotic). Off until the visitor taps the speaker ---------- */
let voiceOn = false, clip = null;
try { voiceOn = localStorage.getItem('osp-pi-voice2') === 'on'; } catch (e) {}
function play(n) {
  if (!voiceOn || !n || document.hidden) return;
  if (clip) { clip.onpause = null; clip.pause(); }
  clip = new Audio(clipFor(n)); clip.volume = .9;
  clip.onplaying = () => pi.classList.add('speaking');
  clip.onended = clip.onerror = clip.onpause = () => pi.classList.remove('speaking');
  clip.play().catch(() => pi.classList.remove('speaking'));
}
function setVoice(on) {
  voiceOn = on; pi.classList.toggle('voice-on', on); voiceBtn.setAttribute('aria-pressed', String(on));
  voiceBtn.setAttribute('aria-label', on ? 'Mute Pi' : 'Let Pi speak out loud');
  try { localStorage.setItem('osp-pi-voice2', on ? 'on' : 'off'); } catch (e) {}
  if (on) say(EXTRA.hello[0], { v: EXTRA.hello[1], force: true }); else if (clip) clip.pause();
}
voiceBtn.addEventListener('click', e => { e.stopPropagation(); setVoice(!voiceOn); });
pi.classList.toggle('voice-on', voiceOn);
document.addEventListener('visibilitychange', () => { if (document.hidden && clip) clip.pause(); });

/* ---------- where can the bubble go without covering text? ---------- */
const TEXTY = 'p,h1,h2,h3,h4,li,dt,dd,summary,label,a,button,input,select,textarea,figcaption,blockquote,td,th,.stat,.r-now,.j-stop,.round,.p-panel,.lab-board,.board-table,canvas#orbitCanvas';
function clearAt(x, y, w, h) {
  if (x < 6 || y < 70 || x + w > innerWidth - 6 || y + h > innerHeight - 6) return false;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) {
    const px = x + w * i / 4, py = y + h * j / 2;
    for (const el of document.elementsFromPoint(px, py)) {
      if (el === bubble || bubble.contains(el) || pi.contains(el) || rail.contains(el) || el === spark) continue;
      if (el.closest(TEXTY)) return false;
      if (el.closest('.door-stage,.stage')) break;               // film and doors are pictures: fine to talk over
      if (el.matches('section,main,body,html,.wsec-bg,.wsec-fx,.env,.env-stars')) break;
    }
  }
  return true;
}

/* ---------- speaking ---------- */
let hideT = null, typeT = null, cur = -1, said = new Set(), lastSay = 0, pending = null;
function place() {
  const r = pi.getBoundingClientRect(), w = bubble.offsetWidth, h = bubble.offsetHeight;
  const tries = WIDE.matches
    ? [[r.left - w - 14, r.top + r.height / 2 - h / 2], [r.left - w - 14, r.top - h + 10], [r.left - w - 14, r.bottom - 10], [r.left - w - 14, r.top - h - 60], [r.left - w - 14, r.bottom + 50]]
    : [[innerWidth - w - 12, r.top - h - 12], [12, r.top - h - 12]];
  for (const [x, y] of tries) if (clearAt(x, y, w, h)) { bubble.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`; bubble.classList.toggle('below', y > r.top); return true; }
  return false;
}
function say(text, o = {}) {
  if (!text) return;
  const now = performance.now();
  if (!o.force && now - lastSay < 1800) { pending = [text, o]; return; }
  lastSay = now; pending = null;
  clearTimeout(hideT); clearInterval(typeT);
  textEl.textContent = text;
  nextBtn.hidden = !o.next; if (o.next) { nextBtn.textContent = 'Next: ' + o.next.label + ' →'; nextBtn.onclick = () => go(o.next); }
  bubble.classList.add('measuring');
  const ok = place() || o.force;
  bubble.classList.remove('measuring');
  if (!ok) { pi.classList.add('has-msg'); pending = [text, { ...o, force: true }]; return; }   /* no clear space: a dot invites a tap instead */
  if (o.force && !place()) bubble.style.transform = WIDE.matches ? `translate3d(${Math.round(innerWidth - bubble.offsetWidth - 110)}px,${Math.round(innerHeight - bubble.offsetHeight - 120)}px,0)` : `translate3d(12px,${Math.round(pi.getBoundingClientRect().top - bubble.offsetHeight - 12)}px,0)`;
  pi.classList.remove('has-msg');
  if (!RM.matches) { let i = 0; textEl.textContent = ''; typeT = setInterval(() => { i++; textEl.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typeT); }, 20); }
  bubble.classList.add('on'); pi.classList.add('talk');
  if (o.mood) mood(o.mood);
  play(o.v);
  hideT = setTimeout(hide, (o.next ? 6500 : 3800) + text.length * 30);
}
function hide() { bubble.classList.remove('on'); pi.classList.remove('talk'); }
$('.pg-x', bubble).addEventListener('click', hide);
let moodT = null;
function mood(m) { pi.classList.remove('m-happy', 'm-wow', 'm-spin'); void pi.offsetWidth; pi.classList.add('m-' + m); clearTimeout(moodT); moodT = setTimeout(() => pi.classList.remove('m-happy', 'm-wow', 'm-spin'), 2200); }
function go(s) { hide(); mood('spin'); play(EXTRA.here[1]); const y = s.el.getBoundingClientRect().top + scrollY - 70; scrollTo({ top: y, behavior: RM.matches ? 'auto' : 'smooth' }); }

/* tap Pi: hear the tip for where you are, with a button to the next stop */
$('.pg-hit', pi).addEventListener('click', () => {
  if (pending && pi.classList.contains('has-msg')) { const [t, o] = pending; say(t, { ...o, force: true }); return; }
  const s = STOPS[Math.max(0, cur)], nx = STOPS.slice(Math.max(0, cur) + 1).find(x => x.rail) || null;
  say(s.t, { v: s.v, next: nx, force: true, mood: 'happy' });
});

/* ---------- riding the rail ---------- */
let y = 0, ty = 0, raf = null, lastY = 0, film = !$('#stage') ? false : !$('#stage').classList.contains('film-done');
const SZ = () => pi.offsetWidth || 64;
function railBox() { const top = 96, bot = innerHeight - 70; return { top, bot, h: bot - top }; }
function progress() { const max = Math.max(1, document.documentElement.scrollHeight - innerHeight); return clamp(scrollY / max, 0, 1); }
function layoutDots() {
  const { top, h } = railBox(), max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  dotsEls.forEach(d => { const el = document.getElementById(d.dataset.for); const p = clamp((el.getBoundingClientRect().top + scrollY - innerHeight * .35) / max, 0, 1); d.style.top = (top + p * h) + 'px'; d.dataset.p = p; });
}
const parts = [];
function frame() {
  raf = null;
  const p = progress(), { top, h } = railBox();
  ty = WIDE.matches ? top + p * h - SZ() / 2 : innerHeight - SZ() - 18;
  const k = RM.matches ? 1 : 0.14;
  y += (ty - y) * k; if (Math.abs(ty - y) < .4) y = ty;
  const x = WIDE.matches ? innerWidth - SZ() - 22 : innerWidth - SZ() - 14;
  const vel = y - lastY; lastY = y;
  pi.style.transform = `translate3d(${x}px,${y.toFixed(1)}px,0) rotate(${clamp(vel * 1.6, -18, 18).toFixed(1)}deg)`;
  fill.style.transform = `scaleY(${p.toFixed(4)})`;
  ringF.style.strokeDashoffset = (100 - p * 100).toFixed(1);
  dotsEls.forEach(d => d.classList.toggle('past', +d.dataset.p <= p + .002));
  /* sparks trail behind Pi while it moves */
  if (!RM.matches && Math.abs(vel) > .6 && WIDE.matches) for (let i = 0; i < 2; i++) parts.push({ x: x + SZ() / 2 + (Math.random() - .5) * 14, y: y + SZ() / 2 - Math.sign(vel) * SZ() * .3, vx: (Math.random() - .5) * .6, vy: -vel * .08 + (Math.random() - .5) * .4, life: 1 });
  drawSparks();
  if (bubble.classList.contains('on') && !place()) hide();
  if (Math.abs(ty - y) > .4 || parts.length) raf = requestAnimationFrame(frame);
}
const sctx = spark.getContext('2d');
function drawSparks() {
  const d = Math.min(2, devicePixelRatio || 1);
  if (spark.width !== innerWidth * d) { spark.width = innerWidth * d; spark.height = innerHeight * d; }
  sctx.setTransform(d, 0, 0, d, 0, 0); sctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i]; q.life -= .035; if (q.life <= 0) { parts.splice(i, 1); continue; }
    q.x += q.vx; q.y += q.vy;
    sctx.fillStyle = `rgba(255,${180 + Math.round(q.life * 50)},71,${q.life.toFixed(2)})`;
    sctx.beginPath(); sctx.arc(q.x, q.y, 1 + q.life * 2.4, 0, 6.283); sctx.fill();
  }
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

/* ---------- which stop are we at? ---------- */
let idleT = null, idleCount = 0;
function check() {
  kick();
  if (bubble.classList.contains('on') && !place()) hide();   /* scrolling never lets the bubble sit on text */
  const mark = innerHeight * .45;
  let idx = -1;
  STOPS.forEach((s, i) => { const r = s.el.getBoundingClientRect(); if (r.top <= mark && r.bottom > innerHeight * .2) idx = i; });
  if (idx === -1 || idx === cur) return;
  cur = idx;
  const s = STOPS[idx];
  dotsEls.forEach(d => d.classList.toggle('now', d.dataset.for === (STOPS.slice(0, idx + 1).reverse().find(x => x.rail) || {}).el?.id));
  pi.classList.add('arrive'); setTimeout(() => pi.classList.remove('arrive'), 700);
  if (!film && !said.has(idx)) { said.add(idx); setTimeout(() => { if (cur === idx) say(s.t, { v: s.v, mood: idx % 3 ? 'happy' : 'wow' }); }, 450); }
  clearTimeout(idleT);
  if (idleCount < 2 && !film) idleT = setTimeout(() => { if (cur === idx && scrollY < document.documentElement.scrollHeight - innerHeight * 1.5) { idleCount++; pi.classList.add('nudge'); say(EXTRA.idle[0], { v: EXTRA.idle[1] }); setTimeout(() => pi.classList.remove('nudge'), 2600); } }, 14000);
}
addEventListener('scroll', check, { passive: true });
addEventListener('resize', () => { layoutDots(); kick(); });
setInterval(() => { if (bubble.classList.contains("on") && !place()) hide(); if (pending && !pi.classList.contains('has-msg') && performance.now() - lastSay > 1800) { const [t, o] = pending; say(t, o); } }, 900);

/* ---------- the eye follows the pointer; Pi blinks ---------- */
let er = null;
addEventListener('pointermove', e => {
  if (RM.matches) return;
  const r = pi.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .52), dd = Math.hypot(dx, dy) || 1, m = Math.min(4.5, dd / 60);
  if (!er) er = requestAnimationFrame(() => { er = null; const t = `translate(${(dx / dd * m).toFixed(1)}px,${(dy / dd * m).toFixed(1)}px)`; pupil.style.transform = t; glint.style.transform = t; });
}, { passive: true });
(function blink() { setTimeout(() => { if (!document.hidden && !RM.matches) { pi.classList.add('blink'); setTimeout(() => pi.classList.remove('blink'), 140); } blink(); }, 2800 + Math.random() * 3200); })();

/* ---------- Pi reacts to what the visitor does ---------- */
document.addEventListener('osp:blazer', () => say(EXTRA.blazer[0], { v: EXTRA.blazer[1], mood: 'spin', force: true }));
let jSaid = new Set();
document.addEventListener('osp:stop', e => { const i = e.detail; if (STOPS[cur] && STOPS[cur].sel === '#world-ai .journey' && !jSaid.has(i) && i > 0) { jSaid.add(i); say(EXTRA.j[i][0], { v: EXTRA.j[i][1] }); } });
const ai = $('#labCanvas'); ai && ai.addEventListener('pointerdown', () => { if (!said.has('ai-tap')) { said.add('ai-tap'); say('Nice! Watch the coloured map bend to fit your point.', { mood: 'wow' }); } });
$$('#molLab .lab-pick').forEach(b => b.addEventListener('click', () => { if (b.dataset.mol === 'benzene' && !said.has('benz')) { said.add('benz'); say('Benzene! Six carbons in a perfect flat ring.', { mood: 'wow' }); } }));
$$('a[href^="register.html"]').forEach(a => a.addEventListener('pointerenter', () => { if (!said.has('reg')) { said.add('reg'); say('That button saves your spot. Nothing is charged.', { mood: 'happy' }); } }));
$$('#faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open && !said.has('faq')) { said.add('faq'); mood('happy'); } }));

/* ---------- wait for the intro film, then fly in ---------- */
function arrive() {
  film = false; document.body.classList.add('pi-in'); layoutDots(); y = -120; kick();
  cur = -1; check();
}
if (film) { document.addEventListener('osp:film-done', arrive, { once: true }); setTimeout(() => film && arrive(), 14000); }
else arrive();
document.addEventListener('osp:olympiads', () => setTimeout(layoutDots, 300));
addEventListener('load', layoutDots);
})();
