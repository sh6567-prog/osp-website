/* OSP motion: background scenes (neural network for AI, drifting hexagons for chemistry), numbers that count up,
   gentle reveal on scroll, and the door fly-through when you open an olympiad. */
(() => {
'use strict';
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = () => Math.min(2, devicePixelRatio || 1);
const LITE = matchMedia('(max-width: 900px)').matches || !!(navigator.connection && navigator.connection.saveData);

function fit(cv) {
  const r = cv.getBoundingClientRect(), d = DPR();
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { w, h, d };
}
/* a canvas loop that runs only while it is on screen */
function loop(el, frame) {
  let on = false, id = null, last = 0;
  const step = t => { id = null; if (!on || document.hidden) return; const dt = Math.min(50, t - (last || t)); last = t; frame(dt); if (!RM) id = requestAnimationFrame(step); };
  const start = () => { if (id === null && on) { last = 0; id = requestAnimationFrame(step); } };
  new IntersectionObserver(es => { on = es[0].isIntersecting; start(); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', start);
}
function scene(cv) {
  const ctx = cv.getContext('2d'), kind = cv.dataset.fx;
  const col = cv.dataset.col || (kind === 'net' ? '61,214,245' : '233,80,138'), alpha = +(cv.dataset.alpha || 1);
  const nodes = Array.from({ length: kind === 'net' ? (LITE ? 26 : 44) : (LITE ? 12 : 20) }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .00003, vy: (Math.random() - .5) * .00003, r: Math.random() * 6.283 }));
  const pulses = [];
  loop(cv, dt => {
    const { w, h, d } = fit(cv);
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) { n.x += n.vx * dt; n.y += n.vy * dt; if (n.x < 0 || n.x > 1) n.vx *= -1; if (n.y < 0 || n.y > 1) n.vy *= -1; n.r += dt * 0.0002; }
    if (kind === 'net') {
      ctx.lineWidth = d;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], dist = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
        if (dist < 160 * d) {
          ctx.strokeStyle = `rgba(${col},${0.3 * alpha * (1 - dist / (160 * d))})`; ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
          if (Math.random() < 0.0008 * dt / 16) pulses.push({ a, b, t: 0 });
        }
      }
      for (const n of nodes) { ctx.fillStyle = `rgba(${col},${.8 * alpha})`; ctx.beginPath(); ctx.arc(n.x * w, n.y * h, 2.4 * d, 0, 6.283); ctx.fill(); }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]; p.t += dt / 700; if (p.t > 1) { pulses.splice(i, 1); continue; }
        const x = (p.a.x + (p.b.x - p.a.x) * p.t) * w, y = (p.a.y + (p.b.y - p.a.y) * p.t) * h;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9 * d); g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9 * d, 0, 6.283); ctx.fill();
      }
    } else {
      for (const n of nodes) {
        const s = (22 + n.x * 36) * d, x = n.x * w, y = n.y * h;
        ctx.strokeStyle = `rgba(${col},${.35 * alpha})`; ctx.lineWidth = 1.4 * d; ctx.beginPath();
        for (let k = 0; k <= 6; k++) { const a = n.r + k * Math.PI / 3; const px = x + Math.cos(a) * s, py = y + Math.sin(a) * s; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
        for (let k = 0; k < 6; k += 2) { const a = n.r + k * Math.PI / 3; ctx.fillStyle = `rgba(${col},${.7 * alpha})`; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, 3 * d, 0, 6.283); ctx.fill(); }
      }
    }
  });
}
function scenes(root = document) { $$('canvas[data-fx]:not([data-on])', root).forEach(cv => { cv.dataset.on = '1'; scene(cv); }); }

/* numbers count up the first time they are seen */
const counter = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; counter.unobserve(e.target);
  const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '';
  if (RM) { el.textContent = to + suf; return; }
  const t0 = performance.now(), dur = 1300 + Math.min(900, to * 5);
  const tick = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))) + suf; if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), { threshold: 0.4 });
function counters(root = document) { $$('[data-count]:not([data-seen])', root).forEach(el => { el.dataset.seen = '1'; counter.observe(el); }); }

/* reveal on scroll */
const reveal = RM ? null : new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
function reveals(root = document) { $$('.rv:not(.in)', root).forEach((el, i) => { if (RM) { el.classList.add('in'); return; } el.style.setProperty('--d', (i % 5) * 0.09 + 's'); reveal.observe(el); }); }

/* the door: the card grows to fill the screen and the camera flies through, then the olympiad page opens */
const DOOR = { ai: 'door-ai', chemistry: 'door-chem' };
function door(card, slug, href) {
  if (RM) { location.href = href; return; }
  const r = card.getBoundingClientRect();
  const fly = document.createElement('div'); fly.className = 'door-fly';
  fly.style.cssText = `--t:${r.top}px;--l:${r.left}px;--r:${innerWidth - r.right}px;--b:${innerHeight - r.bottom}px`;
  const img = card.querySelector('img'); const src = DOOR[slug];
  fly.innerHTML = `<img src="${img ? img.getAttribute('src') : 'assets/doors.jpg'}" alt="">` + (src ? `<video muted playsinline preload="auto" src="assets/${src}${LITE ? '-m' : ''}.mp4"></video>` : '') + `<button type="button" class="door-skip">Skip <span aria-hidden="true">→</span></button>`;
  document.body.appendChild(fly);
  let gone = false; const go = () => { if (gone) return; gone = true; fly.classList.add('out'); setTimeout(() => { location.href = href; }, 250); };
  fly.querySelector('.door-skip').addEventListener('click', go);
  requestAnimationFrame(() => requestAnimationFrame(() => fly.classList.add('open')));
  const v = fly.querySelector('video');
  setTimeout(() => {
    if (!v) { fly.classList.add('zoom'); setTimeout(go, 1300); return; }
    v.playbackRate = 1.4; v.onended = go;
    v.play().then(() => fly.classList.add('playing')).catch(() => { fly.classList.add('zoom'); setTimeout(go, 1300); });
    setTimeout(go, 5200);
  }, 650);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-door]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault(); door(a, a.dataset.door, a.getAttribute('href'));
});
// coming back with the browser's back button: clear any leftover door
addEventListener('pageshow', () => $$('.door-fly').forEach(f => f.remove()));

function all(root) { scenes(root); counters(root); reveals(root); }
window.OSPfx = { all };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => all()); else all();
})();
