/* OSP labs: the two hands-on pieces inside each olympiad world.
   AI: a tiny neural network trains live in the browser and separates two groups of points.
   Chemistry: 3D ball-and-stick molecules you can turn with your finger.
   Also: old #/o/... links, and the count-up in About. Plain JS, no libraries. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const DPR = () => Math.min(2, devicePixelRatio || 1);

/* old app links (#/o/ai, #/o/chemistry) land on the right olympiad */
(() => {
  const m = location.hash.match(/^#\/o\/([^/]+)/);
  if (!m) return;
  const slug = decodeURIComponent(m[1]);
  const sec = { ai: '#enter-ai', chemistry: '#enter-chem' }[slug];
  if (sec) { history.replaceState(null, '', sec); addEventListener('load', () => { const el = $(sec); el && el.scrollIntoView(); }); }
  else location.replace('olympiad.html?o=' + encodeURIComponent(slug));
})();

/* run a frame function only while the element is on screen and the tab is visible */
function loop(el, frame) {
  let on = false, id = null, last = 0;
  const step = t => { id = null; if (!on || document.hidden) return; const dt = Math.min(50, t - (last || t)); last = t; frame(dt, t); id = requestAnimationFrame(step); };
  const start = () => { if (id === null && on && !document.hidden) { last = 0; id = requestAnimationFrame(step); } };
  new IntersectionObserver(es => { on = es[0].isIntersecting; start(); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', start);
  return { once: () => frame(16, performance.now()) };
}
function fit(cv) {
  const r = cv.getBoundingClientRect(), d = DPR();
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { w, h, d };
}

/* About numbers count up once */
(() => {
  const box = $('.about-stats'); if (!box) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target); box.classList.add('lit');
    $$('[data-count]', box).forEach(el => {
      const to = +el.dataset.count; if (RM.matches) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 1300 + Math.min(900, to * 6);
      const tick = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
      el.textContent = 0; requestAnimationFrame(tick);
    });
  }), { threshold: 0.35 });
  io.observe(box);
})();

/* =================== AI: a model learning, live =================== */
(() => {
  const cv = $('#labCanvas'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const stepEl = $('#labStep'), accEl = $('#labAcc');
  const H1 = 10, H2 = 8;
  const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  let net, pts = [], steps = 0, pick = 1, puzzle = -1;

  function newNet() {
    const mk = (r, c, s) => Array.from({ length: r }, () => Array.from({ length: c }, () => rnd(s)));
    net = { W1: mk(H1, 2, 1.2), b1: Array(H1).fill(0).map(() => rnd(.5)), W2: mk(H2, H1, .7), b2: Array(H2).fill(0), W3: mk(1, H2, .7)[0], b3: 0 };
  }
  function fwd(x, y, keep) {
    const a1 = new Array(H1), a2 = new Array(H2);
    for (let i = 0; i < H1; i++) a1[i] = Math.tanh(net.W1[i][0] * x + net.W1[i][1] * y + net.b1[i]);
    for (let i = 0; i < H2; i++) { let s = net.b2[i]; for (let j = 0; j < H1; j++) s += net.W2[i][j] * a1[j]; a2[i] = Math.tanh(s); }
    let o = net.b3; for (let j = 0; j < H2; j++) o += net.W3[j] * a2[j];
    const p = 1 / (1 + Math.exp(-o));
    return keep ? { a1, a2, p } : p;
  }
  function train(lr) {
    const n = pts.length; if (!n) return;
    const g = { W1: net.W1.map(r => r.map(() => 0)), b1: Array(H1).fill(0), W2: net.W2.map(r => r.map(() => 0)), b2: Array(H2).fill(0), W3: Array(H2).fill(0), b3: 0 };
    for (const q of pts) {
      const { a1, a2, p } = fwd(q.x, q.y, true);
      const d3 = p - q.c;
      g.b3 += d3;
      const d2 = new Array(H2);
      for (let j = 0; j < H2; j++) { g.W3[j] += d3 * a2[j]; d2[j] = d3 * net.W3[j] * (1 - a2[j] * a2[j]); }
      const d1 = new Array(H1).fill(0);
      for (let i = 0; i < H2; i++) { g.b2[i] += d2[i]; for (let j = 0; j < H1; j++) { g.W2[i][j] += d2[i] * a1[j]; d1[j] += d2[i] * net.W2[i][j]; } }
      for (let j = 0; j < H1; j++) { const dd = d1[j] * (1 - a1[j] * a1[j]); g.b1[j] += dd; g.W1[j][0] += dd * q.x; g.W1[j][1] += dd * q.y; }
    }
    const k = lr / n;
    net.b3 -= k * g.b3;
    for (let j = 0; j < H2; j++) net.W3[j] -= k * g.W3[j];
    for (let i = 0; i < H2; i++) { net.b2[i] -= k * g.b2[i]; for (let j = 0; j < H1; j++) net.W2[i][j] -= k * g.W2[i][j]; }
    for (let j = 0; j < H1; j++) { net.b1[j] -= k * g.b1[j]; net.W1[j][0] -= k * g.W1[j][0]; net.W1[j][1] -= k * g.W1[j][1]; }
    steps++;
  }
  /* four puzzles: two rings, two moons, a chequerboard, a spiral */
  function makePuzzle() {
    puzzle = (puzzle + 1) % 4; pts = []; steps = 0; newNet();
    const N = 70, add = (x, y, c) => pts.push({ x: Math.max(-.95, Math.min(.95, x)), y: Math.max(-.92, Math.min(.92, y)), c });
    for (let i = 0; i < N; i++) {
      const c = i % 2, t = Math.random() * Math.PI * 2, n = () => rnd(.08);
      if (puzzle === 0) { const r = c ? .25 + Math.random() * .18 : .62 + Math.random() * .2; add(Math.cos(t) * r * 1.15 + n(), Math.sin(t) * r + n(), c); }
      else if (puzzle === 1) { const u = Math.random() * Math.PI; c ? add(Math.cos(u) * .55 - .25 + n(), Math.sin(u) * .55 - .15 + n(), 1) : add(.25 - Math.cos(u) * .55 + n(), .15 - Math.sin(u) * .55 + n(), 0); }
      else if (puzzle === 2) { const x = rnd(.9), y = rnd(.85); add(x, y, (x > 0) === (y > 0) ? 1 : 0); }
      else { const s = Math.random(), a = s * 3.4 + (c ? Math.PI : 0), r = .12 + s * .72; add(Math.cos(a) * r * 1.15 + n() * .6, Math.sin(a) * r + n() * .6, c); }
    }
  }
  makePuzzle(); /* starts on the rings */

  const off = document.createElement('canvas'), GW = 56, GH = 36; off.width = GW; off.height = GH;
  const octx = off.getContext('2d'), img = octx.createImageData(GW, GH);
  const A = [61, 214, 245], B = [255, 181, 71], BG = [10, 15, 44];
  const toW = (x, w) => (x + 1) / 2 * w, toH = (y, h) => (1 - (y + 1) / 2) * h;
  let shownAcc = 0, pulse = [];

  const L = loop(cv, dt => {
    const { w, h, d } = fit(cv);
    const iters = RM.matches ? 0 : (steps < 500 ? 1 : 3);
    for (let i = 0; i < iters; i++) train(steps < 200 ? 0.35 : 1.2);
    if (RM.matches && steps === 0) for (let i = 0; i < 1500; i++) train(1.6);
    /* the learned map */
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx / (GW - 1) * 2 - 1, y = 1 - gy / (GH - 1) * 2, p = fwd(x, y);
      const k = Math.abs(p - .5) * 2, c = p > .5 ? A : B, m = .12 + k * .42, o = (gy * GW + gx) * 4;
      const edge = Math.abs(p - .5) < .035 ? .55 : 0;
      img.data[o] = BG[0] + (c[0] - BG[0]) * m + edge * 200; img.data[o + 1] = BG[1] + (c[1] - BG[1]) * m + edge * 200; img.data[o + 2] = BG[2] + (c[2] - BG[2]) * m + edge * 200; img.data[o + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, w, h);
    /* faint grid */
    ctx.strokeStyle = 'rgba(244,239,228,.06)'; ctx.lineWidth = 1 * d;
    for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(w * i / 8, 0); ctx.lineTo(w * i / 8, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, h * i / 8); ctx.lineTo(w, h * i / 8); ctx.stroke(); }
    /* points */
    let right = 0;
    for (const q of pts) {
      const p = fwd(q.x, q.y), ok = (p > .5) === !!q.c; if (ok) right++;
      const x = toW(q.x, w), y = toH(q.y, h), r = 5.2 * d, c = q.c ? A : B;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283);
      ctx.fillStyle = `rgb(${c})`; ctx.fill();
      ctx.lineWidth = (ok ? 1.5 : 2.4) * d; ctx.strokeStyle = ok ? 'rgba(10,15,44,.85)' : '#fff'; ctx.stroke();
    }
    for (let i = pulse.length - 1; i >= 0; i--) {
      const u = pulse[i]; u.t += dt / 600; if (u.t > 1) { pulse.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(toW(u.x, w), toH(u.y, h), (6 + u.t * 26) * d, 0, 6.283);
      ctx.strokeStyle = `rgba(255,255,255,${1 - u.t})`; ctx.lineWidth = 2 * d; ctx.stroke();
    }
    const acc = pts.length ? right / pts.length * 100 : 0;
    shownAcc += (acc - shownAcc) * .15;
    stepEl.textContent = steps.toLocaleString('en');
    accEl.textContent = Math.round(shownAcc) + '%';
    accEl.parentElement.parentElement.classList.toggle('solved', acc >= 99);
  });

  const picks = $$('#aiLab .lab-pick');
  picks.forEach(b => b.addEventListener('click', () => { pick = +b.dataset.cls; picks.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }));
  $('#labNew').addEventListener('click', () => { makePuzzle(); L.once(); });
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
    pts.push({ x, y, c: pick }); pulse.push({ x, y, t: 0 });
    $('#aiLab').classList.add('touched');
    if (pts.length > 220) pts.shift();
    L.once();
  });
})();

/* =================== Chemistry: molecules in 3D =================== */
(() => {
  const cv = $('#molCanvas'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const EL = { H: { c: '#F4F4F4', r: .27 }, C: { c: '#4A4F63', r: .42 }, O: { c: '#F2546B', r: .4 }, N: { c: '#5B8CFF', r: .41 } };
  const t = .63, hx = 2.48;
  const benz = (() => {
    const a = [], b = [];
    for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3; a.push(['C', Math.cos(g) * 1.39, Math.sin(g) * 1.39, 0]); }
    for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3; a.push(['H', Math.cos(g) * hx, Math.sin(g) * hx, 0]); }
    for (let i = 0; i < 6; i++) { b.push([i, (i + 1) % 6, i % 2 ? 1 : 2]); b.push([i, i + 6, 1]); }
    return { a, b };
  })();
  const M = {
    water: { f: 'H<sub>2</sub>O', fact: 'Bent shape, about 104.5° between the two hydrogens. That bend is why water molecules stick together so well.',
      a: [['O', 0, -.12, 0], ['H', .76, .47, 0], ['H', -.76, .47, 0]], b: [[0, 1, 1], [0, 2, 1]] },
    methane: { f: 'CH<sub>4</sub>', fact: 'A perfect tetrahedron: four hydrogens as far apart as they can get, 109.5° from each other.',
      a: [['C', 0, 0, 0], ['H', t, t, t], ['H', t, -t, -t], ['H', -t, t, -t], ['H', -t, -t, t]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
    ammonia: { f: 'NH<sub>3</sub>', fact: 'A low pyramid. A pair of electrons sits on top of the nitrogen and pushes the three hydrogens down.',
      a: [['N', 0, -.25, 0], ['H', .94, .15, 0], ['H', -.47, .15, .81], ['H', -.47, .15, -.81]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    co2: { f: 'CO<sub>2</sub>', fact: 'Perfectly straight, with a double bond on each side. The two pulls cancel out, so the molecule is non-polar.',
      a: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], b: [[0, 1, 2], [0, 2, 2]] },
    ethanol: { f: 'C<sub>2</sub>H<sub>5</sub>OH', fact: 'Two carbons and an –OH group. That small –OH is what makes it an alcohol and lets it mix with water.',
      a: [['C', -1.2, -.25, 0], ['C', .1, .55, 0], ['O', 1.22, -.3, 0], ['H', 1.98, .28, 0], ['H', -1.2, -.9, .89], ['H', -1.2, -.9, -.89], ['H', -2.08, .4, 0], ['H', .1, 1.2, .89], ['H', .1, 1.2, -.89]],
      b: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]] },
    benzene: { f: 'C<sub>6</sub>H<sub>6</sub>', fact: 'A flat ring of six carbons. Its electrons are shared around the whole ring, which makes it unusually stable.', a: benz.a, b: benz.b }
  };
  let cur = M.water, born = performance.now(), yaw = .6, pitch = -.35, vy = 0, vp = 0, drag = null, auto = true;
  const fEl = $('#molFormula'), factEl = $('#molFact');
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, f = v => Math.round(Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; };

  const L = loop(cv, (dt, now) => {
    const { w, h, d } = fit(cv);
    ctx.clearRect(0, 0, w, h);
    if (!drag) { yaw += vy; pitch += vp; vy *= .94; vp *= .94; if (auto && !RM.matches) yaw += dt * .00045; }
    pitch = Math.max(-1.4, Math.min(1.4, pitch));
    const span = Math.max(...cur.a.map(a => Math.hypot(a[1], a[2], a[3]))) + .6;
    const S = Math.min(w, h) * .4 / span, cx = w / 2, cy = h / 2;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const age = RM.matches ? 1e9 : now - born;
    const P = cur.a.map((a, i) => {
      const k = Math.min(1, Math.max(0, (age - i * 55) / 650)), e = 1 - Math.pow(1 - k, 3), wob = 1 + Math.sin(k * Math.PI) * .18;
      let x = a[1] * e * wob, y = a[2] * e * wob, z = a[3] * e * wob;
      const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const persp = 4.2 / (4.2 + z2 * .5);
      return { x: cx + x1 * S * persp, y: cy + y2 * S * persp, z: z2, s: persp, el: EL[a[0]], k };
    });
    /* soft glow behind */
    const g0 = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * .5);
    g0.addColorStop(0, 'rgba(233,80,138,.22)'); g0.addColorStop(1, 'rgba(233,80,138,0)');
    ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    const items = [];
    cur.b.forEach(b => items.push({ z: (P[b[0]].z + P[b[1]].z) / 2 - .01, bond: b }));
    P.forEach((p, i) => items.push({ z: p.z, atom: i }));
    items.sort((a, b) => b.z - a.z);
    for (const it of items) {
      if (it.bond) {
        const [i, j, o] = it.bond, A = P[i], B = P[j];
        const dx = B.x - A.x, dy = B.y - A.y, L2 = Math.hypot(dx, dy) || 1, nx = -dy / L2, ny = dx / L2;
        const offs = o === 2 ? [-1, 1] : [0];
        ctx.lineCap = 'round';
        for (const s of offs) {
          const ox = nx * s * 5 * d, oy = ny * s * 5 * d, mx = (A.x + B.x) / 2 + ox, my = (A.y + B.y) / 2 + oy;
          ctx.lineWidth = (o === 2 ? 4.5 : 7) * d * (A.s + B.s) / 2;
          ctx.strokeStyle = shade(A.el.c, -.25); ctx.beginPath(); ctx.moveTo(A.x + ox, A.y + oy); ctx.lineTo(mx, my); ctx.stroke();
          ctx.strokeStyle = shade(B.el.c, -.25); ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(B.x + ox, B.y + oy); ctx.stroke();
        }
      } else {
        const p = P[it.atom], r = p.el.r * S * p.s * (.4 + .6 * p.k);
        const g = ctx.createRadialGradient(p.x - r * .35, p.y - r * .4, r * .08, p.x, p.y, r);
        g.addColorStop(0, shade(p.el.c, .75)); g.addColorStop(.45, p.el.c); g.addColorStop(1, shade(p.el.c, -.55));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
      }
    }
  });

  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; auto = false; cv.setPointerCapture(e.pointerId); $('#molLab').classList.add('touched'); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    vy = (e.clientX - drag.x) * .01; vp = (e.clientY - drag.y) * .01;
    yaw += vy; pitch += vp; drag = { x: e.clientX, y: e.clientY }; L.once();
  });
  const end = () => { drag = null; setTimeout(() => { if (!drag) auto = true; }, 2500); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  const picks = $$('#molLab .lab-pick');
  picks.forEach(b => b.addEventListener('click', () => {
    cur = M[b.dataset.mol]; born = performance.now();
    picks.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    fEl.innerHTML = cur.f; factEl.textContent = cur.fact;
    const info = $('#molLab .mol-info'); info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
    L.once();
  }));
})();
})();
