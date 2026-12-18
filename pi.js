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
  { id: 'purpose', label: 'What OSP does', t: 'Here is the whole idea in three steps. Register your interest, and we take it from there.', rail: 1 },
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
/* Blocks of words (headings, paragraphs, list items) count only where their letters actually are,
   so Pi can sit in the empty space after a short heading. Widgets (cards, buttons, boards) count as a whole. */
const WORDS = 'p,h1,h2,h3,h4,li,dt,dd,summary,label,figcaption,blockquote,td,th';
const BOXES = '.about-stats li,.lab-read,.facts div,.mol-info,a,button,input,select,textarea,.stat,.r-now,.j-stop,.round,.p-panel,.lab-board,.board-table,.purpose-steps li,.wbar,canvas#orbitCanvas';
const lineCache = new Map();
function lines(el) {
  const k = el; const c = lineCache.get(k); const now = performance.now();
  if (c && now - c.t < 120) return c.r;
  const rg = document.createRange(); rg.selectNodeContents(el);
  const r = [...rg.getClientRects()].filter(q => q.width > 1 && q.height > 1);
  lineCache.set(k, { t: now, r }); if (lineCache.size > 200) lineCache.clear();
  return r;
}
function clearAt(x, y, w, h) {
  if (x < 6 || y < 70 || x + w > innerWidth - 6 || y + h > innerHeight - 6) return false;
  const seen = new Set();
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) {
    const sx = x + w * i / 8, sy = y + h * j / 4;
    for (const el of document.elementsFromPoint(sx, sy)) {
      if (el === bubble || bubble.contains(el) || pi.contains(el) || rail.contains(el) || el === spark) continue;
      if (el.closest(BOXES)) return false;
      const wd = el.closest(WORDS);
      if (wd) { seen.add(wd); continue; }
      if (el.closest('.door-stage,.stage')) break;               // film and doors are pictures: fine to talk over
      if (el.matches('section,main,body,html,.wsec-bg,.wsec-fx,.env,.env-stars')) break;
    }
  }
  /* words count where their letters are, with a little breathing room */
  for (const wd of seen) for (const q of lines(wd)) if (q.right + 10 > x && q.left - 10 < x + w && q.bottom + 8 > y && q.top - 8 < y + h) return false;
  return true;
}

/* ---------- speaking ---------- */
let hideT = null, typeT = null, cur = -1, said = new Set(), lastSay = 0, pending = null;
function place() {
  const r = pi.getBoundingClientRect(), w = bubble.offsetWidth, h = bubble.offsetHeight;
  const out = pi.classList.contains('out');
  const tries = out
    ? [[r.right + 14, r.top + r.height / 2 - h / 2], [r.left - w - 14, r.top + r.height / 2 - h / 2], [r.left, r.bottom + 12], [r.right - w, r.bottom + 12], [r.left, r.top - h - 12], [r.right - w, r.top - h - 12]]
    : WIDE.matches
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
  bubble.classList.add('on'); pi.classList.add('talk'); kick();
  if (o.mood) mood(o.mood);
  play(o.v);
  hideT = setTimeout(hide, (o.next ? 6500 : 3800) + text.length * 30);
}
function hide() { bubble.classList.remove('on'); pi.classList.remove('talk'); kick(); }
$('.pg-x', bubble).addEventListener('click', hide);
let moodT = null;
function mood(m) { pi.classList.remove('m-happy', 'm-wow', 'm-spin'); void pi.offsetWidth; pi.classList.add('m-' + m); clearTimeout(moodT); moodT = setTimeout(() => pi.classList.remove('m-happy', 'm-wow', 'm-spin'), 2200); }
function go(s) { hide(); mood('spin'); play(EXTRA.here[1]); const y = s.el.getBoundingClientRect().top + scrollY - 70; scrollTo({ top: y, behavior: RM.matches ? 'auto' : 'smooth' }); }

/* tap Pi: hear the tip for where you are, with a button to the next stop */
$('.pg-hit', pi).addEventListener('click', () => {
  awakeUntil = performance.now() + 6000; kick();
  burst(px + SZ() / 2, py + SZ() / 2, 22); mood('spin');
  if (pending && pi.classList.contains('has-msg')) { const [t, o] = pending; say(t, { ...o, force: true }); return; }
  const s = STOPS[Math.max(0, cur)], nx = STOPS.slice(Math.max(0, cur) + 1).find(x => x.rail) || null;
  say(s.t, { v: s.v, next: nx, force: true, mood: 'happy' });
});

/* ---------- flight: Pi rides the rail, and flies out to land beside each section's heading ---------- */
let px = -300, py = -300, vx = 0, vy = 0, raf = null, film = !$('#stage') ? false : !$('#stage').classList.contains('film-done');
let awakeUntil = 0, exc = null, back = null, arrow = null, fcount = 0, lastT = 0;
const SZ = () => pi.offsetWidth || 64;
function railBox() { const top = 96, bot = innerHeight - 70; return { top, bot, h: bot - top }; }
function progress() { const max = Math.max(1, document.documentElement.scrollHeight - innerHeight); return clamp(scrollY / max, 0, 1); }
function layoutDots() {
  const { top, h } = railBox(), max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  dotsEls.forEach(d => { const el = document.getElementById(d.dataset.for); const p = clamp((el.getBoundingClientRect().top + scrollY - innerHeight * .35) / max, 0, 1); d.style.top = (top + p * h) + 'px'; d.dataset.p = p; });
}
function railSpot() {
  const p = progress(), { top, h } = railBox(), s = SZ();
  /* on a phone Pi peeks in from the edge so it does not sit on words, and slides out when it has something to say */
  const peek = !pi.classList.contains('talk') && performance.now() > awakeUntil;
  return WIDE.matches ? { x: innerWidth - s - 22, y: top + p * h - s / 2 } : { x: peek ? innerWidth - s * 0.42 : innerWidth - s - 12, y: innerHeight - s - 18 };
}
/* a free spot just after the last line of a heading, or just under it; never on text, never under the rail */
function textBox(el) {
  const rg = document.createRange(); rg.selectNodeContents(el);
  const rs = [...rg.getClientRects()].filter(r => r.width > 2 && r.height > 2);
  if (!rs.length) return null;
  const last = rs.reduce((a, b) => (b.bottom > a.bottom + 4 || (Math.abs(b.bottom - a.bottom) < 4 && b.right > a.right)) ? b : a);
  const top = Math.min(...rs.map(r => r.top)), bottom = Math.max(...rs.map(r => r.bottom)), left = Math.min(...rs.map(r => r.left)), right = Math.max(...rs.map(r => r.right));
  return { last, top, bottom, left, right };
}
function spotBeside(el) {
  const b = textBox(el); if (!b) return null;
  const s = SZ(), lim = innerWidth - (WIDE.matches ? 120 : 12) - s;
  const tries = [[b.last.right + 26, b.last.top + b.last.height / 2 - s / 2], [b.right + 26, b.top + (b.bottom - b.top) / 2 - s / 2], [b.left, b.bottom + 22]];
  for (const [x, y] of tries) if (x <= lim && y > 80 && y + s < innerHeight - 20 && clearAt(x - 8, y - 8, s + 16, s + 16)) return { x, y };
  return null;
}
function headingOf(s) { return s.id === 'top' ? s.el.querySelector('h1') : s.el.querySelector('.door-title,h1,h2,h3'); }
/* fly to a heading, stay with it while it is on screen, then glide back to the rail */
function excursion(s, line) {
  const h = headingOf(s);
  if (!h || RM.matches) { if (line) say(line.t, line.o); return; }
  const t0 = performance.now();
  const first = spotBeside(h);
  if (first) {
    exc = { h, t0, until: t0 + 8000, said: false, line, pos: first };
    pi.classList.add('out'); burst(px + SZ() / 2, py + SZ() / 2, 14);
  } else {
    /* no room beside it: point at it from the rail with a glowing arrow instead */
    const b = textBox(h); if (b) arrow = { el: h, t0, until: t0 + 5200 };
    if (line) say(line.t, line.o);
  }
}
function endExcursion() { if (!exc) return; exc = null; pi.classList.remove('out'); back = { y: py }; }

const parts = [];
function burst(x, y, n, col) { if (RM.matches) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 1 + Math.random() * 3; parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: col || (Math.random() < .5 ? '255,181,71' : (Math.random() < .5 ? '61,214,245' : '255,122,176')), r: 1.5 + Math.random() * 2.5 }); } kick(); }
function frame(now) {
  raf = null;
  const dt = Math.min(40, now - (lastT || now)) / 16.67; lastT = now; fcount++;
  const s = SZ(), p = progress();
  let tgt = railSpot();
  if (back && !exc) { if (Math.abs(px - tgt.x) > 24 && WIDE.matches) tgt = { x: tgt.x, y: clamp(back.y, 70, innerHeight - s - 10) }; else back = null; }   /* home the same way: sideways first */
  if (exc) {
    const r = exc.h.getBoundingClientRect();
    if (now > exc.until || r.bottom < 70 || r.top > innerHeight - 40) endExcursion();
    else {
      if (fcount % 8 === 0) { const sp = spotBeside(exc.h); if (sp) exc.pos = sp; else if (exc.said) endExcursion(); }
      if (exc) {
        const b = textBox(exc.h);
        tgt = { x: exc.pos.x, y: exc.pos.y };
        /* travel along the empty right-hand side first, then glide straight in, so Pi never crosses text on the way */
        if (exc.phase !== 'in') { const rx = railSpot().x; if (Math.abs(py - exc.pos.y) > 24 && WIDE.matches) tgt = { x: rx, y: exc.pos.y }; else exc.phase = 'in'; }
        if (!exc.said && Math.hypot(px - tgt.x, py - tgt.y) < 30) { exc.said = true; pi.classList.add('landed'); setTimeout(() => pi.classList.remove('landed'), 700); burst(px + s / 2, py + s / 2, 18); if (exc.line) say(exc.line.t, exc.line.o); }
      }
    }
  }
  if (RM.matches) { px = tgt.x; py = tgt.y; vx = vy = 0; }
  else {
    /* a spring: Pi swoops and overshoots a little, like something alive */
    const k = exc ? 0.022 : 0.03, damp = exc ? 0.78 : 0.8;
    vx = (vx + (tgt.x - px) * k * dt) * Math.pow(damp, dt);
    vy = (vy + (tgt.y - py) * k * dt) * Math.pow(damp, dt);
    if (exc && !exc.said && exc.phase === 'in') { vy += Math.cos(now / 140) * 0.18; }   /* a loop-de-loop on the way out */
    px += vx * dt; py += vy * dt;
  }
  const speed = Math.hypot(vx, vy);
  pi.classList.toggle('moving', speed > 2.2);
  pi.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${clamp(vx * 1.4, -24, 24).toFixed(1)}deg)`;
  fill.style.transform = `scaleY(${p.toFixed(4)})`;
  ringF.style.strokeDashoffset = (100 - p * 100).toFixed(1);
  dotsEls.forEach(d => d.classList.toggle('past', +d.dataset.p <= p + .002));
  /* comet trail */
  if (!RM.matches && speed > 1.2) for (let i = 0; i < Math.min(4, speed / 2); i++) parts.push({ x: px + s / 2 - vx * 2 + (Math.random() - .5) * 10, y: py + s * .62 - vy * 2 + (Math.random() - .5) * 10, vx: -vx * .15 + (Math.random() - .5) * .5, vy: -vy * .15 + (Math.random() - .5) * .5 + .2, life: 1, c: Math.random() < .7 ? '255,181,71' : '255,240,200', r: 1 + Math.random() * 2.6 });
  drawFx(now);
  if (bubble.classList.contains('on') && fcount % 6 === 0 && !place()) hide();
  const busy = exc || back || arrow || parts.length || speed > .05 || Math.hypot(tgt.x - px, tgt.y - py) > .5;
  if (busy && !document.hidden) raf = requestAnimationFrame(frame);
}
const sctx = spark.getContext('2d');
function drawFx(now) {
  const d = Math.min(2, devicePixelRatio || 1);
  if (spark.width !== Math.round(innerWidth * d) || spark.height !== Math.round(innerHeight * d)) { spark.width = Math.round(innerWidth * d); spark.height = Math.round(innerHeight * d); }
  sctx.setTransform(d, 0, 0, d, 0, 0); sctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i]; q.life -= .028; if (q.life <= 0) { parts.splice(i, 1); continue; }
    q.x += q.vx; q.y += q.vy; q.vx *= .96; q.vy *= .96;
    sctx.fillStyle = `rgba(${q.c},${q.life.toFixed(2)})`;
    sctx.beginPath(); sctx.arc(q.x, q.y, q.r * (.4 + q.life * .6), 0, 6.283); sctx.fill();
  }
  /* the guiding arrow: a glowing dashed curve from Pi to the end of the heading */
  if (arrow) {
    const b = textBox(arrow.el), left = arrow.until - now;
    if (!b || left <= 0) { arrow = null; return; }
    const a = Math.min(1, (now - arrow.t0) / 500, left / 500);
    const sx = px + SZ() * .1, sy = py + SZ() / 2, ex = b.last.right + 14, ey = b.last.top + b.last.height / 2;
    const cx = (sx + ex) / 2, cy = Math.min(sy, ey) - 90;
    const grow = Math.min(1, (now - arrow.t0) / 700);
    sctx.save(); sctx.globalAlpha = a; sctx.lineWidth = 2.5; sctx.strokeStyle = '#FFB547'; sctx.shadowColor = 'rgba(255,181,71,.9)'; sctx.shadowBlur = 10;
    sctx.setLineDash([8, 8]); sctx.lineDashOffset = -now / 30;
    sctx.beginPath();
    const N = 40, pts = [];
    for (let i = 0; i <= N * grow; i++) { const t = i / N, x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex, y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey; pts.push([x, y]); i ? sctx.lineTo(x, y) : sctx.moveTo(x, y); }
    sctx.stroke(); sctx.setLineDash([]);
    if (grow >= 1 && pts.length > 2) { const [x2, y2] = pts[pts.length - 1], [x1, y1] = pts[pts.length - 3], an = Math.atan2(y2 - y1, x2 - x1);
      sctx.fillStyle = '#FFB547'; sctx.beginPath(); sctx.moveTo(x2, y2); sctx.lineTo(x2 - 13 * Math.cos(an - .45), y2 - 13 * Math.sin(an - .45)); sctx.lineTo(x2 - 13 * Math.cos(an + .45), y2 - 13 * Math.sin(an + .45)); sctx.closePath(); sctx.fill(); }
    sctx.restore();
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
  if (!film && !said.has(idx)) { said.add(idx); setTimeout(() => { if (cur === idx) excursion(s, { t: s.t, o: { v: s.v, mood: idx % 3 ? 'happy' : 'wow' } }); }, 350); }
  else if (exc && exc.h && !s.el.contains(exc.h)) endExcursion();
  clearTimeout(idleT);
  if (idleCount < 2 && !film) idleT = setTimeout(() => { if (cur === idx && scrollY < document.documentElement.scrollHeight - innerHeight * 1.5) { idleCount++; pi.classList.add('nudge'); say(EXTRA.idle[0], { v: EXTRA.idle[1] }); setTimeout(() => pi.classList.remove('nudge'), 2600); } }, 14000);
}
addEventListener('scroll', check, { passive: true });
addEventListener('resize', () => { layoutDots(); kick(); });
setInterval(() => { if (!WIDE.matches) kick(); if (bubble.classList.contains("on") && !place()) hide(); if (pending && !pi.classList.contains('has-msg') && performance.now() - lastSay > 1800) { const [t, o] = pending; say(t, o); } }, 350);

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
  film = false; document.body.classList.add('pi-in'); layoutDots();
  px = innerWidth / 2 - SZ() / 2; py = innerHeight / 2 - SZ() / 2; vx = 0; vy = -6;
  pi.classList.add('m-spin'); setTimeout(() => pi.classList.remove('m-spin'), 900);
  burst(px + SZ() / 2, py + SZ() / 2, 40); kick();
  cur = -1; check();
}
if (film) { document.addEventListener('osp:film-done', arrive, { once: true }); setTimeout(() => film && arrive(), 14000); }
else arrive();
document.addEventListener('osp:olympiads', () => setTimeout(layoutDots, 300));
addEventListener('load', layoutDots);
})();
