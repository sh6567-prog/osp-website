/* OSP worlds: starfield, the orbit, world backdrops, olympiad stats, the APOAI journey and the Mendeleev route. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const DPR = () => Math.min(2, devicePixelRatio || 1);
const say = (t, ms) => window.Pi && Pi.say(t, ms);
const mood = (m, ms) => window.Pi && Pi.mood(m, ms);
const cheer = () => window.Pi && Pi.cheer();

/* A canvas loop that only runs while its element is on screen and the tab is visible. */
function loop(el, frame) {
  let on = false, id = null, last = 0;
  const step = t => { id = null; if (!on || document.hidden) return; const dt = Math.min(50, t - (last || t)); last = t; frame(dt, t); if (!RM.matches) id = requestAnimationFrame(step); };
  const start = () => { if (id === null && on) { last = 0; id = requestAnimationFrame(step); } };
  new IntersectionObserver(es => { on = es[0].isIntersecting; start(); }, { rootMargin: '100px' }).observe(el);
  document.addEventListener('visibilitychange', start);
  RM.addEventListener('change', start);
  return { kick: () => { if (id === null) id = requestAnimationFrame(step); } };
}
function fit(cv) {
  const r = cv.getBoundingClientRect(), d = DPR();
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { w, h, d };
}

/* =============== deep starfield (fixed environment) =============== */
(() => {
  const cv = $('#stars'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const N = innerWidth < 700 ? 220 : 520;
  const stars = Array.from({ length: N }, () => ({ x: (Math.random() - .5) * 2, y: (Math.random() - .5) * 2, z: Math.random(), w: Math.random() < .08 }));
  let mx = 0, my = 0, cx = 0, cy = 0, sy = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  addEventListener('scroll', () => { sy = scrollY; }, { passive: true });
  cv.style.position = 'fixed'; cv.style.inset = '0'; cv.style.width = '100%'; cv.style.height = '100%';
  const draw = (dt) => {
    const { w, h, d } = fit(cv);
    ctx.clearRect(0, 0, w, h);
    cx += (mx - cx) * .04; cy += (my - cy) * .04;
    const f = Math.min(w, h) * .9;
    for (const s of stars) {
      if (!RM.matches) { s.z -= dt * 0.000018; if (s.z <= .02) { s.z = 1; s.x = (Math.random() - .5) * 2; s.y = (Math.random() - .5) * 2; } }
      const k = 1 / s.z;
      const x = w / 2 + (s.x + cx * .25 * (1 - s.z)) * f * k * .5;
      const y = h / 2 + (s.y + cy * .25 * (1 - s.z)) * f * k * .5 - (sy * .02 * (1 - s.z) * d) % h;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const a = Math.min(1, (1 - s.z) * 1.4), r = (1 - s.z) * 1.6 * d + .3;
      ctx.fillStyle = s.w ? `rgba(255,200,120,${a})` : `rgba(235,238,255,${a * .85})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }
  };
  let id = null, last = 0;
  const step = t => { id = null; if (document.hidden) return; draw(Math.min(50, t - (last || t))); last = t; if (!RM.matches) id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && id === null) { last = 0; id = requestAnimationFrame(step); } });
  RM.addEventListener('change', () => { if (id === null) id = requestAnimationFrame(step); });
  addEventListener('resize', () => { if (RM.matches) draw(0); });
})();

/* =============== the orbit: 11 subject planets in 3D =============== */
(() => {
  const cv = $('#orbitCanvas'); if (!cv) return;
  const ctx = cv.getContext('2d'), tip = $('#orbitTip');
  const P = [
    ['Artificial Intelligence', '#3DD6F5', 1, '#world-ai'], ['Chemistry', '#E9508A', 1, '#world-chem'],
    ['Mathematics', '#2EC4B6'], ['Physics', '#FFD34E'], ['Astronomy', '#8B7CF6'], ['Biology', '#4CC26B'],
    ['Computer Science', '#39D98A'], ['Economics', '#E3B23C'], ['Logic', '#FF8A3D'], ['History', '#D9774B'], ['Philosophy', '#C48BB8']
  ].map((p, i) => ({ name: p[0], col: p[1], live: !!p[2], href: p[3], ring: 0.32 + (i % 4) * 0.17 + (i > 7 ? 0.08 : 0), ang: i * 2.39996, speed: 0.00006 + (i % 3) * 0.00002, size: p[2] ? 15 : 8 + (i % 3) * 2.5 }));
  let rot = 0.5, tilt = 1.12, vel = 0, drag = null, hover = null, screen = [];
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rot }; cv.setPointerCapture(e.pointerId); tip.classList.add('gone'); });
  cv.addEventListener('pointermove', e => {
    if (drag) { const nr = drag.r + (e.clientX - drag.x) * 0.008; vel = nr - rot; rot = nr; L.kick(); }
    const b = cv.getBoundingClientRect(), d = DPR(), x = (e.clientX - b.left) * d, y = (e.clientY - b.top) * d;
    const h = screen.find(s => Math.hypot(s.x - x, s.y - y) < s.r + 10 * d);
    hover = h ? h.p : null; cv.style.cursor = hover && hover.live ? 'pointer' : (drag ? 'grabbing' : 'grab'); L.kick();
  });
  const end = e => { if (drag && Math.abs(e.clientX - drag.x) < 4 && hover && hover.live) { if (hover.href.startsWith('#')) location.hash = hover.href; else location.href = hover.href; } drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', () => drag = null);
  cv.addEventListener('pointerleave', () => { hover = null; });
  const L = loop(cv, dt => {
    const { w, h, d } = fit(cv);
    ctx.clearRect(0, 0, w, h);
    if (!drag) { rot += vel; vel *= 0.94; rot += dt * 0.00005; }
    const cx = w / 2, cy = h / 2, R = Math.min(w * .47, h * 1.15);
    const proj = (a, ring) => { const x = Math.cos(a + rot) * ring * R, z = Math.sin(a + rot) * ring * R; return { x: cx + x, y: cy + z * 0.36, z }; };
    // rings
    for (const p of P) {
      ctx.beginPath();
      for (let k = 0; k <= 64; k++) { const q = proj(k / 64 * 6.283, p.ring); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.strokeStyle = p.live ? p.col + '55' : 'rgba(185,188,214,.12)'; ctx.lineWidth = (p.live ? 1.4 : 1) * d; ctx.stroke();
    }
    // planets sorted by depth, sun in the middle of the order
    screen = [];
    const items = P.map(p => { if (!RM.matches) p.ang += dt * p.speed * (drag ? 0 : 1); const q = proj(p.ang, p.ring); return { p, q }; });
    items.push({ sun: true, q: { x: cx, y: cy, z: 0 } });
    items.sort((a, b) => a.q.z - b.q.z);
    for (const it of items) {
      if (it.sun) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70 * d); g.addColorStop(0, 'rgba(255,181,71,.95)'); g.addColorStop(.35, 'rgba(255,181,71,.35)'); g.addColorStop(1, 'rgba(255,181,71,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 70 * d, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#1FA67A'; ctx.beginPath(); ctx.arc(cx, cy, 22 * d, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#F4EFE4'; ctx.font = `700 ${11 * d}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('OSP', cx, cy + 1);
        continue;
      }
      const { p, q } = it, depth = (q.z / R + 1) / 2, s = p.size * d * (0.75 + depth * 0.5);
      if (p.live) { const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, s * 3.2); g.addColorStop(0, p.col + 'aa'); g.addColorStop(1, p.col + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, s * 3.2, 0, 6.283); ctx.fill(); }
      const g2 = ctx.createRadialGradient(q.x - s * .35, q.y - s * .35, s * .1, q.x, q.y, s);
      g2.addColorStop(0, p.live ? '#ffffff' : p.col + 'cc'); g2.addColorStop(.35, p.live ? p.col : p.col + '88'); g2.addColorStop(1, p.live ? p.col + 'cc' : '#1B2150');
      ctx.globalAlpha = p.live ? 1 : 0.55 + depth * 0.25;
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(q.x, q.y, s, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
      if (hover === p) { ctx.strokeStyle = '#F4EFE4'; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.arc(q.x, q.y, s + 5 * d, 0, 6.283); ctx.stroke(); }
      const label = p.name + (p.live ? '' : ' · soon');
      ctx.font = `${p.live ? 600 : 500} ${(p.live ? 13 : 11) * d}px "Schibsted Grotesk", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = p.live ? '#F4EFE4' : `rgba(185,188,214,${0.45 + depth * 0.4})`;
      if (p.live || hover === p) ctx.fillText(label, q.x, q.y + s + 6 * d);
      screen.push({ p, x: q.x, y: q.y, r: s });
    }
  });
  addEventListener('resize', () => L.kick());
  /* planets light up from the olympiads in the database; a new subject gets its own planet */
  document.addEventListener('osp:olympiads', e => {
    (e.detail || []).forEach(o => {
      let p = P.find(x => x.name.toLowerCase() === String(o.subject).toLowerCase());
      if (!p) { const i = P.length; p = { name: o.subject, ring: 0.32 + (i % 4) * 0.17, ang: i * 2.39996, speed: 0.00007 }; P.push(p); }
      p.live = o.status !== 'closed'; p.col = o.color || p.col; p.size = 15; p.href = window.OSP ? OSP.pageFor(o) : '#';
    });
    L.kick();
  });
})();

/* =============== world backdrops: neural pulses and drifting hexagons =============== */
$$('.wsec-fx').forEach(cv => {
  const ctx = cv.getContext('2d'), kind = cv.dataset.fx;
  const col = kind === 'net' ? [61, 214, 245] : [233, 80, 138];
  const nodes = Array.from({ length: kind === 'net' ? 46 : 22 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .00003, vy: (Math.random() - .5) * .00003, r: Math.random() * 6.283 }));
  const pulses = [];
  loop(cv, (dt, t) => {
    const { w, h, d } = fit(cv);
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) { n.x += n.vx * dt; n.y += n.vy * dt; if (n.x < 0 || n.x > 1) n.vx *= -1; if (n.y < 0 || n.y > 1) n.vy *= -1; n.r += dt * 0.0002; }
    if (kind === 'net') {
      ctx.lineWidth = 1 * d;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], dx = (a.x - b.x) * w, dy = (a.y - b.y) * h, dist = Math.hypot(dx, dy);
        if (dist < 170 * d) { ctx.strokeStyle = `rgba(${col},${0.22 * (1 - dist / (170 * d))})`; ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
          if (Math.random() < 0.0008 * dt / 16) pulses.push({ a, b, t: 0 }); }
      }
      for (const n of nodes) { ctx.fillStyle = `rgba(${col},.75)`; ctx.beginPath(); ctx.arc(n.x * w, n.y * h, 2.2 * d, 0, 6.283); ctx.fill(); }
      for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i]; p.t += dt / 700; if (p.t > 1) { pulses.splice(i, 1); continue; }
        const x = (p.a.x + (p.b.x - p.a.x) * p.t) * w, y = (p.a.y + (p.b.y - p.a.y) * p.t) * h;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 10 * d); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 10 * d, 0, 6.283); ctx.fill(); }
    } else {
      for (const n of nodes) {
        const s = (26 + (n.x * 40)) * d, x = n.x * w, y = n.y * h;
        ctx.strokeStyle = `rgba(${col},.28)`; ctx.lineWidth = 1.4 * d; ctx.beginPath();
        for (let k = 0; k <= 6; k++) { const a = n.r + k * Math.PI / 3; const px = x + Math.cos(a) * s, py = y + Math.sin(a) * s; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
        for (let k = 0; k < 6; k += 2) { const a = n.r + k * Math.PI / 3; ctx.fillStyle = `rgba(${col},.6)`; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, 3 * d, 0, 6.283); ctx.fill(); }
      }
    }
  });
});


/* =============== stats: numbers count up once, the contest clock fills =============== */
(() => {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const box = e.target;
    box.classList.add('lit');
    $$('[data-count]', box).forEach(el => {
      const to = +el.dataset.count;
      if (RM.matches) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 1400 + Math.min(900, to * 6);
      const tick = t => { const k = Math.min(1, (t - t0) / dur), e2 = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(to * e2); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }), { threshold: 0.35 });
  $$('.stats').forEach(s => io.observe(s));
})();

/* =============== scroll-pinned scenes share one scroll handler =============== */
const scenes = [];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const progress = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const PIN = matchMedia('(max-width: 900px), (prefers-reduced-motion: reduce)');
let sRaf = null;
function runScenes() { sRaf = null; scenes.forEach(f => f()); }
addEventListener('scroll', () => { if (!sRaf) sRaf = requestAnimationFrame(runScenes); }, { passive: true });
addEventListener('resize', () => { if (!sRaf) sRaf = requestAnimationFrame(runScenes); });
PIN.addEventListener('change', runScenes);

/* =============== APOAI journey: a horizontal track driven by vertical scroll =============== */
$$('.journey').forEach(j => {
  const track = $('.j-track', j), stops = $$('.j-stop', track), bar = $('.j-bar i', j), vp = $('.j-viewport', j);
  const L = ['Step one: get picked for the national team.', 'Four contestants. One flag.', 'Practice round first. Breathe.', 'Six hours. Just you and the data.', 'And this is where medals happen!'];
  let lastActive = -1;
  scenes.push(() => {
    if (PIN.matches) { track.style.transform = ''; stops.forEach(s => s.classList.add('on')); return; }
    const p = progress(j);
    const max = Math.max(0, track.scrollWidth - vp.clientWidth);
    track.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    const active = Math.min(stops.length - 1, Math.floor(p * stops.length * 0.999));
    stops.forEach((s, i) => { s.classList.toggle('on', i <= active); s.classList.toggle('now', i === active); });
    if (active !== lastActive && p > 0.02 && p < 0.99) {
      lastActive = active;
      say(L[active], 3200); if (active === 4) window.Pi && Pi.cheer();
    }
  });
});

/* =============== Mendeleev route: the line draws itself as you scroll through 30 years =============== */
(() => {
  const R = $('.route'); if (!R) return;
  const D = [[1997,'Yerevan, Armenia',8,48],[1998,'Issyk-Kul, Kyrgyzstan',12,68],[1999,'Minsk, Belarus',11,65],[2000,'Baku, Azerbaijan',10,54],[2001,'Moscow, Russia',13,80],[2002,'Almaty, Kazakhstan',14,85],[2003,'Pushchino, Russia',12,76],[2004,'Chișinău, Moldova',14,77],[2005,'Dushanbe, Tajikistan',15,87],[2006,'Yerevan, Armenia',15,82],[2007,'Minsk, Belarus',16,91],[2008,'Tashkent, Uzbekistan',15,85],[2009,'Ashgabat, Turkmenistan',13,87],[2010,'Baku, Azerbaijan',14,87],[2011,'Moscow, Russia',15,96],[2012,'Astana, Kazakhstan',18,112],[2013,'Tashkent, Uzbekistan',17,118],[2014,'Moscow, Russia',16,104],[2015,'Yerevan, Armenia',15,95],[2016,'Moscow, Russia',21,114],[2017,'Astana, Kazakhstan',20,120],[2018,'Minsk, Belarus',22,135],[2019,'Saint Petersburg, Russia',28,150],[2020,'Online',27,130],[2021,'Online',28,145],[2022,'Tashkent, Uzbekistan',16,91],[2023,'Astana, Kazakhstan',21,113],[2024,'Shenzhen, China',30,151],[2025,'Belo Horizonte, Brazil',40,188],[2026,'Moscow, Russia',37,161]];
  const W = 1000, H = 380, top = 30, bot = 30, n = D.length;
  const X = i => 20 + i / (n - 1) * (W - 40), Y = c => H - bot - c / 42 * (H - top - bot);
  const pts = D.map((d, i) => [X(i), Y(d[2])]);
  const line = $('.r-line', R), area = $('.r-area', R), dots = $('.r-dots', R), head = $('.r-head-dot', R), grid = $('.r-grid', R);
  grid.innerHTML = [10, 20, 30, 40].map(c => `<line x1="0" x2="${W}" y1="${Y(c)}" y2="${Y(c)}"/>`).join('');
  const dPath = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  line.setAttribute('d', dPath);
  area.setAttribute('d', dPath + ` L${pts[n - 1][0]} ${H} L${pts[0][0]} ${H} Z`);
  dots.innerHTML = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="5" class="${D[i][1] === 'Online' ? 'online' : ''}"/>`).join('');
  const len = line.getTotalLength(); line.style.strokeDasharray = len;
  const year = $('.r-year', R), city = $('.r-city', R), meta = $('.r-meta', R), dotEls = $$('circle', dots);
  let last = -1;
  scenes.push(() => {
    const p = PIN.matches ? 1 : clamp(progress(R) * 1.08);
    const f = p * (n - 1), i = Math.min(n - 1, Math.round(f));
    const a = Math.floor(f), b = Math.min(n - 1, a + 1), t = f - a;
    const hx = pts[a][0] + (pts[b][0] - pts[a][0]) * t, hy = pts[a][1] + (pts[b][1] - pts[a][1]) * t;
    // the path is a polyline, so its length up to the head is the sum of the segments drawn so far
    let drawn = 0; for (let k = 0; k < a; k++) drawn += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
    drawn += Math.hypot(hx - pts[a][0], hy - pts[a][1]);
    line.style.strokeDashoffset = Math.max(0, len - drawn).toFixed(1);
    area.style.clipPath = `inset(0 ${((1 - hx / W) * 100).toFixed(2)}% 0 0)`;
    head.setAttribute('cx', hx.toFixed(1)); head.setAttribute('cy', hy.toFixed(1));
    dotEls.forEach((c, k) => c.classList.toggle('on', k <= i));
    if (i !== last) {
      last = i; const d = D[i];
      year.textContent = d[0]; city.textContent = d[1]; meta.textContent = `${d[2]} countries · ${d[3]} students`;
      R.classList.remove('flash'); void R.offsetWidth; R.classList.add('flash');
      if (!PIN.matches) {
        if (d[0] === 2020) say('In 2020 it went online. Chemistry did not stop.', 3000);
        else if (d[0] === 2025) { say('Brazil 2025: forty countries! The biggest yet.', 3200); window.Pi && Pi.mood('wow', 2200); }
        else if (d[0] === 2026) say('Sixty editions. Pakistan could be in the next one.', 3600);
      }
    }
  });
})();

/* =============== door fly-throughs: scroll scrubs the camera through each doorway =============== */
const DOOR_STATIC = ['(max-width: 720px)', '(orientation: portrait) and (max-width: 1024px)', '(orientation: portrait) and (pointer: coarse)',
  '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)', '(prefers-reduced-motion: reduce)'].map(q => matchMedia(q));
const doorStatic = () => DOOR_STATIC.some(m => m.matches);
$$('.door').forEach(d => {
  const v = $('video', d), cap = $('.door-cap', d);
  let ready = false, loading = false, want = 0, seeking = false, shown = 0, lerpRaf = null;
  const load = () => {
    if (loading || doorStatic()) return; loading = true;
    fetch(d.dataset.src).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => {
      v.src = URL.createObjectURL(b);
      v.addEventListener('loadeddata', () => { ready = true; d.classList.add('ready'); runScenes(); }, { once: true });
      v.load();
    }).catch(() => { loading = false; });
  };
  new IntersectionObserver(es => { if (es[0].isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(d);
  const seek = () => {
    if (!ready || seeking) return;
    if (Math.abs(shown - v.currentTime) < 0.02) return;
    seeking = true; v.currentTime = shown;
  };
  v.addEventListener('seeked', () => { seeking = false; seek(); });
  v.addEventListener('error', () => { seeking = false; });
  const step = () => {
    lerpRaf = null;
    shown += (want - shown) * 0.18;
    if (Math.abs(want - shown) < 0.004) shown = want;
    seek();
    if (shown !== want) lerpRaf = requestAnimationFrame(step);
  };
  DOOR_STATIC.forEach(m => m.addEventListener('change', () => { d.classList.toggle('static', doorStatic()); load(); runScenes(); }));
  d.classList.toggle('static', doorStatic());
  scenes.push(() => {
    if (doorStatic()) { cap.style.opacity = ''; cap.style.transform = ''; return; }
    const p = progress(d);
    want = p * Math.max(0, (v.duration || 6) - 0.05);
    if (!lerpRaf) lerpRaf = requestAnimationFrame(step);
    const k = clamp(1 - p / 0.4);
    cap.style.opacity = k.toFixed(3);
    cap.style.transform = `translate3d(0,${((1 - k) * -40).toFixed(1)}px,0) scale(${(1 + (1 - k) * 0.08).toFixed(3)})`;
  });
});

runScenes();
})();
