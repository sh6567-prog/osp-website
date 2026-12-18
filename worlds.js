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


const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const onPane = (root, show, hide) => document.addEventListener('osp:pane', e => { if (e.detail.pane.contains(root)) show(); else if (e.detail.view.contains(root)) hide && hide(); });
document.addEventListener('osp:screen', () => { $$('.journey').forEach(j => { if (!j.offsetParent && j._stop) j._stop(); }); });

/* =============== APOAI journey: five stops that play on their own, with buttons and swipe =============== */
$$('.journey').forEach(j => {
  const track = $('.j-track', j), stops = $$('.j-stop', track), bar = $('.j-bar i', j), vp = $('.j-viewport', j);
  const L = ['Step one: get picked for the national team.', 'Four contestants. One flag.', 'Practice round first. Breathe.', 'Six hours. Just you and the data.', 'And this is where medals happen!'];
  const ctrl = document.createElement('div'); ctrl.className = 'j-ctrl';
  ctrl.innerHTML = `<button class="j-btn" type="button" data-d="-1" aria-label="Previous stop">←</button><div class="j-dots">${stops.map((s, i) => `<button class="j-dot" type="button" data-i="${i}" aria-label="Stop ${i + 1}: ${s.querySelector('h4').textContent}"></button>`).join('')}</div><button class="j-btn" type="button" data-d="1" aria-label="Next stop">→</button><button class="j-play mono" type="button">Pause</button>`;
  $('.j-sticky', j).appendChild(ctrl);
  const dots = $$('.j-dot', ctrl), playBtn = $('.j-play', ctrl);
  let i = 0, timer = null;
  function show(n, talk = true) {
    i = clamp(n, 0, stops.length - 1);
    const max = Math.max(0, track.scrollWidth - vp.clientWidth + 2);
    const x = Math.min(max, stops[i].offsetLeft - stops[0].offsetLeft);
    track.style.transform = `translate3d(${-x}px,0,0)`;
    bar.style.transform = `scaleX(${((i + 1) / stops.length).toFixed(3)})`;
    stops.forEach((s, k) => { s.classList.toggle('on', k <= i); s.classList.toggle('now', k === i); });
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    if (talk) { say(L[i], 3000); if (i === stops.length - 1) cheer(); }
  }
  function stop() { clearInterval(timer); timer = null; playBtn.textContent = 'Play'; }
  function play() {
    stop(); if (RM.matches) return;
    playBtn.textContent = 'Pause';
    timer = setInterval(() => { if (i >= stops.length - 1) { stop(); return; } show(i + 1); }, 4200);
  }
  j._stop = stop;
  ctrl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b === playBtn) { if (timer) stop(); else { if (i >= stops.length - 1) show(0); play(); } return; }
    stop();
    if (b.dataset.d) show(i + +b.dataset.d); else show(+b.dataset.i);
  });
  let sx = null;
  vp.addEventListener('pointerdown', e => { sx = e.clientX; });
  vp.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) { stop(); show(i + (dx < 0 ? 1 : -1)); } });
  onPane(j, () => { show(0); play(); }, stop);
  addEventListener('resize', () => show(i, false));
  show(0, false);
});

/* =============== Mendeleev route: thirty years draw themselves =============== */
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
  const segs = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1])), len = segs.reduce((a, b) => a + b, 0);
  line.style.strokeDasharray = len;
  const year = $('.r-year', R), city = $('.r-city', R), meta = $('.r-meta', R), dotEls = $$('circle', dots);
  const replay = document.createElement('button'); replay.type = 'button'; replay.className = 'r-replay mono'; replay.textContent = 'Play again';
  $('.r-head', R).appendChild(replay);
  let last = -1, raf = null, t0 = 0, talk = false;
  function draw(p) {
    const f = p * (n - 1), i = Math.min(n - 1, Math.round(f)), a = Math.floor(f), b = Math.min(n - 1, a + 1), t = f - a;
    const hx = pts[a][0] + (pts[b][0] - pts[a][0]) * t, hy = pts[a][1] + (pts[b][1] - pts[a][1]) * t;
    let drawn = 0; for (let k = 0; k < a; k++) drawn += segs[k];
    drawn += Math.hypot(hx - pts[a][0], hy - pts[a][1]);
    line.style.strokeDashoffset = Math.max(0, len - drawn).toFixed(1);
    area.style.clipPath = `inset(0 ${((1 - hx / W) * 100).toFixed(2)}% 0 0)`;
    head.setAttribute('cx', hx.toFixed(1)); head.setAttribute('cy', hy.toFixed(1));
    dotEls.forEach((c, k) => c.classList.toggle('on', k <= i));
    if (i !== last) {
      last = i; const d = D[i];
      year.textContent = d[0]; city.textContent = d[1]; meta.textContent = `${d[2]} countries · ${d[3]} students`;
      R.classList.remove('flash'); void R.offsetWidth; R.classList.add('flash');
      if (talk) {
        if (d[0] === 2020) say('In 2020 it went online. Chemistry did not stop.', 2600);
        else if (d[0] === 2025) { say('Brazil 2025: forty countries! The biggest yet.', 2600); mood('wow', 2200); }
        else if (d[0] === 2026) say('Sixty editions. Pakistan could be in the next one.', 3600);
      }
    }
  }
  const DUR = 9000, ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  function frame(now) { raf = null; const k = clamp((now - t0) / DUR); draw(ease(k)); if (k < 1) raf = requestAnimationFrame(frame); }
  function play() { cancelAnimationFrame(raf); last = -1; talk = true; if (RM.matches) { draw(1); return; } t0 = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = null; talk = false; }
  replay.addEventListener('click', play);
  onPane(R, play, stop);
  draw(1);
})();
})();
