/* OSP app mode: the intro film plays on its own, then you move around with buttons.
   Routes: #/ home · #/intro · #/o/<slug>[/<tab>] an olympiad's own world · #/how #/why #/dates #/about #/faq pop-up panels */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const body = document.body;
const say = (t, ms) => window.Pi && Pi.say(t, ms);
const cheer = () => window.Pi && Pi.cheer();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SHEETS = ['how', 'why', 'dates', 'about', 'faq', 'parents', 'schools'];
const BUILT = { ai: '#world-ai', chemistry: '#world-chem' };
const IMG = { ai: 'assets/4-ai-lab.jpg', chemistry: 'assets/5-chemistry-lab.jpg' };
// phones and data-saver get lighter videos
const LITE = matchMedia('(max-width: 900px)').matches || !!(navigator.connection && navigator.connection.saveData);
const VID = LITE ? { ai: 'assets/door-ai-m.mp4', chemistry: 'assets/door-chem-m.mp4' } : { ai: 'assets/door-ai.mp4', chemistry: 'assets/door-chem.mp4' };
const screenEvent = () => document.dispatchEvent(new CustomEvent('osp:screen'));

/* ---------- split headline text into words and letters (seeded, identical every load) ---------- */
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
    ws.className = 'w'; ws.style.setProperty('--th', (wi / words.length * 0.5).toFixed(3));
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

/* =============== the olympiad cards on the home screen =============== */
let olys = (window.OSP && OSP.BUILT_IN) || [];
const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
function renderCards() {
  const box = $('#ocards'); if (!box) return;
  const live = olys.filter(o => o.status !== 'closed');
  box.innerHTML = olys.map((o, i) => {
    const img = IMG[o.slug] || 'assets/doors.jpg';
    const st = o.status === 'open' ? 'Open now' : o.status === 'closed' ? 'Closed' : 'Coming soon';
    return `<button class="ocard" type="button" role="listitem" data-slug="${esc(o.slug)}" style="--c:${esc(o.color || '#FFB547')};--i:${i}" aria-label="${esc(o.subject)}: ${esc(o.name)}. ${st}. Open">
      <span class="ocard-img"><img src="${esc(img)}" alt="" loading="eager"></span>
      <span class="o-pill">${st}</span>
      <span class="mono o-n">Olympiad ${String(i + 1).padStart(2, '0')}${o.short_name ? ' · ' + esc(o.short_name) : ''}</span>
      <h3>${esc(o.subject)}</h3>
      <p class="o-full">${esc(o.name)}</p>
      <span class="o-go">Step inside <i aria-hidden="true">→</i></span>
    </button>`;
  }).join('') + `<div class="ocard soon" role="listitem" style="--i:${olys.length}"><span class="soon-orbs" aria-hidden="true"><i></i><i></i><i></i></span><h3>More olympiads</h3><p class="o-full">New subjects open here as soon as each one is confirmed.</p></div>`;
  const sub = $('#homeSub');
  if (sub) { const n = live.length; sub.textContent = `${words[n] || n} olympiad${n === 1 ? ' is' : 's are'} open to Pakistani students. Pick one to step inside.`; }
  $$('.ocard[data-slug]', box).forEach(card => {
    card.addEventListener('click', () => openOlympiad(card.dataset.slug, card));
    if (!RM.matches && matchMedia('(pointer:fine)').matches) {
      card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; card.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); card.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg'); });
      card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
    }
  });
}
renderCards();
document.addEventListener('osp:olympiads', e => {
  olys = e.detail || olys; renderCards();
  if (curKey.startsWith('o-') && !BUILT[curKey.slice(2)]) { const o = olys.find(x => 'o-' + x.slug === curKey); if (o) fillGeneric(o); }
});

/* =============== screens and transitions =============== */
let cur = null, curKey = '', pendingCard = null;
function swap(el, key) {
  const prev = cur;
  if (prev === el) return;
  el.hidden = false; el.scrollTop = 0;
  if (!RM.matches) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); setTimeout(() => el.classList.remove('enter'), 1600); }
  if (prev) {
    if (RM.matches) prev.hidden = true;
    else { prev.classList.add('leave'); setTimeout(() => { if (prev !== cur) prev.hidden = true; prev.classList.remove('leave'); screenEvent(); }, 460); }
    if (prev.id === 'intro') stopIntro();
  }
  cur = el; curKey = key;
  body.classList.toggle('in-intro', key === 'intro');
  body.classList.toggle('in-oview', key.startsWith('o-'));
  const cta = $('.nav-cta'); if (cta) cta.href = key.startsWith('o-') ? 'register.html?o=' + encodeURIComponent(key.slice(2)) : 'register.html';
  body.dataset.screen = key;
  setDock();
  el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
  screenEvent();
}
function setDock() {
  const k = openSheetKey || (curKey === 'home' ? 'home' : '');
  $$('.dock button').forEach(b => b.setAttribute('aria-current', String(b.dataset.k === k)));
}

/* =============== intro film: plays by itself, captions follow the film =============== */
const intro = $('#intro'), stage = $('#stage'), video = $('#heroVideo'), bar = $('#introBar');
const bands = $$('.band', intro).map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, op: -1, k: -1 }));
const INTRO_MS = 6000, INTRO_RATE = 2; // the 12 s film plays at double speed: about 6 seconds
let introRaf = null, introT0 = 0, introDone = false, introStarted = false;
function captions(p) {
  bands.forEach((bd, i) => {
    const { a, b } = bd, f = 0.025, last = i === bands.length - 1;
    let op = smoothstep(p, a, a + f) * (last ? 1 : 1 - smoothstep(p, b - f, b));
    const k = clamp((p - a) / ((b - a) * 0.4), 0, 1);
    if (Math.abs(op - bd.op) > 0.004) { bd.el.style.opacity = op.toFixed(3); bd.el.style.visibility = op < 0.01 ? 'hidden' : 'visible'; bd.op = op; }
    if (Math.abs(k - bd.k) > 0.006 || (k === 1 && bd.k !== 1)) { bd.el.style.setProperty('--k', k.toFixed(3)); bd.k = k; }
  });
}
function introTick(now) {
  introRaf = null;
  const playing = stage.classList.contains('video-ready') && video.duration && !video.paused;
  const p = playing ? clamp(video.currentTime / video.duration, 0, 1) : clamp((now - introT0) / INTRO_MS, 0, 1);
  captions(p);
  bar.style.transform = `scaleX(${p.toFixed(4)})`;
  if (p >= 1) { finishIntro(1100); return; }
  introRaf = requestAnimationFrame(introTick);
}
function startIntro() {
  introDone = false;
  bands.forEach(b => { b.op = -1; b.k = -1; });
  captions(0);
  if (!video.src) {
    video.src = LITE ? 'assets/hero-scrub-m.mp4' : 'assets/hero-scrub.mp4';
    video.addEventListener('playing', () => stage.classList.add('video-ready'));
    video.addEventListener('error', () => stage.classList.add('video-failed'));
  }
  try { video.currentTime = 0; } catch (e) {}
  introT0 = performance.now();
  video.playbackRate = INTRO_RATE; video.defaultPlaybackRate = INTRO_RATE;
  const pr = video.play(); if (pr) pr.then(() => { introT0 = performance.now() - video.currentTime * 1000 / INTRO_RATE; }).catch(() => {});
  introStarted = true;
  if (!introRaf) introRaf = requestAnimationFrame(introTick);
  try { localStorage.setItem('osp-intro', '1'); sessionStorage.setItem('osp-intro', '1'); } catch (e) {}
}
function stopIntro() { if (introRaf) cancelAnimationFrame(introRaf); introRaf = null; video.pause(); }
function finishIntro(delay = 0) {
  if (introDone) return; introDone = true;
  setTimeout(() => { if (curKey === 'intro') location.replace('#/'); }, delay);
}
$('#skipIntro').addEventListener('click', () => finishIntro(0));
video.addEventListener('ended', () => finishIntro(900));

/* =============== the door: the card grows into a doorway and the camera flies through =============== */
const fly = $('#doorFly'), flyPoster = $('.door-poster', fly);
const vids = {};
function preloadDoors() {
  Object.entries(VID).forEach(([slug, src]) => {
    if (vids[slug]) return;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.src = src; v.tabIndex = -1;
    vids[slug] = v;
  });
}
let flyDone = null, seen = {};
function playDoor(o, rect) {
  return new Promise(resolve => {
    if (RM.matches) { resolve(); return; }
    const idx = Math.max(0, olys.findIndex(x => x.slug === o.slug));
    $('#doorKick').textContent = `Olympiad ${String(idx + 1).padStart(2, '0')}`;
    $('#doorTitle').textContent = o.subject;
    fly.style.setProperty('--w', o.color || '#FFB547');
    fly.classList.remove('open', 'playing', 'zoom', 'out');
    const old = $('video', fly); const v = vids[o.slug] || null;
    if (v) { old.replaceWith(v); } else if (old) old.removeAttribute('src');
    const r = rect || { top: innerHeight * .3, left: innerWidth * .3, right: innerWidth * .7, bottom: innerHeight * .7 };
    fly.style.transition = 'none';
    fly.style.setProperty('--t', r.top + 'px'); fly.style.setProperty('--l', r.left + 'px');
    fly.style.setProperty('--r', (innerWidth - r.right) + 'px'); fly.style.setProperty('--b', (innerHeight - r.bottom) + 'px');
    fly.style.setProperty('--rad', '26px');
    fly.hidden = false; void fly.offsetWidth; fly.style.transition = '';
    requestAnimationFrame(() => { ['--t', '--l', '--r', '--b'].forEach(k => fly.style.setProperty(k, '0px')); fly.style.setProperty('--rad', '0px'); fly.classList.add('open'); });
    let finished = false, timer = null;
    const finish = () => {
      if (finished) return; finished = true; clearTimeout(timer);
      resolve();
      fly.classList.add('out');
      setTimeout(() => { fly.hidden = true; fly.classList.remove('open', 'playing', 'zoom', 'out'); if (v) { v.pause(); } }, 600);
    };
    flyDone = finish;
    const fast = seen[o.slug]; seen[o.slug] = true;
    setTimeout(() => {
      if (finished) return;
      if (v) {
        try { v.currentTime = 0; } catch (e) {}
        v.playbackRate = fast ? 1.6 : 1;
        v.onended = finish;
        v.play().then(() => fly.classList.add('playing')).catch(() => { fly.classList.add('zoom'); timer = setTimeout(finish, 1800); });
        timer = setTimeout(finish, fast ? 4200 : 6500);
      } else { fly.classList.add('zoom'); timer = setTimeout(finish, 1900); }
      say('Here we go!', 2600);
    }, 720);
  });
}
$('#doorSkip').addEventListener('click', e => { e.stopPropagation(); flyDone && flyDone(); });
fly.addEventListener('click', () => flyDone && flyDone());

function openOlympiad(slug, card) {
  pendingCard = card || null;
  go('#/o/' + slug);
}

/* =============== an olympiad's own world: tabs that slide =============== */
function initView(el) {
  if (el._init) return; el._init = true;
  const tabs = $$('.ov-tab', el), ink = $('.ov-ink', el), prev = $('.ov-prev', el), next = $('.ov-next', el);
  el._tabs = tabs;
  tabs.forEach(t => t.addEventListener('click', () => setTab(el, t.dataset.tab, true)));
  $('.ov-tabs', el).addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const vis = tabs.filter(t => !t.hidden), i = vis.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const n = vis[(i + (e.key === 'ArrowRight' ? 1 : -1) + vis.length) % vis.length]; setTab(el, n.dataset.tab, true); n.focus();
  });
  prev.addEventListener('click', () => step(el, -1));
  next.addEventListener('click', () => step(el, 1));
  el._ink = () => { const t = tabs.find(x => x.getAttribute('aria-selected') === 'true'); if (!t || !ink) return; ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft}px)`; };
  addEventListener('resize', () => el._ink());
}
function step(el, d) {
  const vis = el._tabs.filter(t => !t.hidden), i = vis.findIndex(t => t.getAttribute('aria-selected') === 'true'), n = vis[i + d];
  if (n) setTab(el, n.dataset.tab, true);
  else if (d > 0) location.href = 'register.html?o=' + encodeURIComponent(el.dataset.slug || el.dataset.olympiad);
}
function setTab(el, tab, user) {
  initView(el);
  const vis = el._tabs.filter(t => !t.hidden);
  const ALIAS = { numbers: 'overview', journey: 'how', history: 'how', rounds: 'how', steps: 'how' };
  tab = ALIAS[tab] || tab;
  let t = vis.find(x => x.dataset.tab === tab) || vis[0];
  const panes = $$('.ov-pane', el);
  const oldI = vis.findIndex(x => x.getAttribute('aria-selected') === 'true'), newI = vis.indexOf(t);
  const dir = oldI < 0 ? 1 : Math.sign(newI - oldI) || 1;
  el._tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
  panes.forEach(p => {
    const on = p.dataset.pane === t.dataset.tab;
    if (on && (p.hidden || oldI !== newI)) {
      p.hidden = false; p.style.setProperty('--dir', dir);
      if (!RM.matches) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }
      document.dispatchEvent(new CustomEvent('osp:pane', { detail: { pane: p, view: el } }));
    } else if (!on) { p.hidden = true; p.classList.remove('in'); }
  });
  // pager labels
  const pv = vis[newI - 1], nx = vis[newI + 1], prev = $('.ov-prev', el), next = $('.ov-next', el);
  prev.classList.toggle('ghost', !pv); if (pv) $('.lbl', prev).textContent = pv.textContent;
  $('.lbl', next).textContent = nx ? nx.textContent : 'Register for this olympiad';
  next.classList.toggle('to-reg', !nx);
  el._ink();
  if (user) {
    const slug = el.dataset.slug || el.dataset.olympiad;
    history.replaceState(null, '', `#/o/${slug}/${t.dataset.tab}`);
    el.scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
  }
  setTimeout(screenEvent, 60);
}

/* any olympiad added in admin gets this generic world */
function fillGeneric(o) {
  const el = $('#world-gen'); el.dataset.slug = o.slug;
  el.style.setProperty('--w', o.color || '#2EC4B6');
  el.setAttribute('aria-label', o.name);
  $('.wsec-bg img', el).src = IMG[o.slug] || 'assets/doors.jpg';
  const g = k => $(`[data-g="${k}"]`, el);
  g('tag').textContent = `${o.short_name ? o.short_name + ' · ' : ''}${o.subject}`;
  g('headline').textContent = o.headline || o.name;
  g('summary').textContent = o.summary || '';
  const facts = [['Next edition', o.next_edition], ['Who can enter', o.eligibility], ['OSP deadline', o.osp_deadline], ['OSP fee', o.osp_fee]].filter(f => f[1]);
  g('facts').innerHTML = facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('') + (o.status_note ? `<div><dt>Status</dt><dd><span class="pill tbc">${esc(o.status_note)}</span></dd></div>` : '');
  g('source').textContent = o.source_note || '';
  let links = $('.o-links', el);
  if (!links) { links = document.createElement('div'); links.className = 'o-links'; g('facts').after(links); }
  links.innerHTML = `<a class="btn btn-spark" href="register.html?o=${encodeURIComponent(o.slug)}">Register for this olympiad</a>` + (o.official_url && /^https?:\/\//.test(o.official_url) ? `<a class="btn btn-line light" href="${esc(o.official_url)}" target="_blank" rel="noopener">Official website</a>` : '');
  const stats = Array.isArray(o.stats) ? o.stats.slice(0, 4) : [];
  g('stats').innerHTML = stats.map(s => `<div class="stat"><b class="display">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('');
  g('stats').classList.add('lit');
  const steps = Array.isArray(o.steps) ? o.steps : [];
  g('steps').innerHTML = steps.map((s, i) => `<article class="round"><span class="r-ico" aria-hidden="true">${i + 1}</span><p class="mono j-date">${esc(s.date)}</p><h4>${esc(s.title)}</h4><p>${esc(s.body)}</p></article>`).join('');
  $$('.ov-tab', el).forEach(t => { t.hidden = t.dataset.tab === 'how' && !steps.length; });
}

async function showOlympiad(slug, tab) {
  let el = BUILT[slug] ? $(BUILT[slug]) : null, o = olys.find(x => x.slug === slug);
  if (!o && window.OSP) { try { o = await OSP.bySlug(slug); } catch (e) {} }
  if (!o) { location.replace('#/'); return; }
  if (!el) { el = $('#world-gen'); fillGeneric(o); }
  initView(el);
  const key = 'o-' + slug;
  if (curKey === key) { setTab(el, tab); return; }
  const card = pendingCard; pendingCard = null;
  if (card && cur && cur.id === 'home') {
    const r = card.getBoundingClientRect(); card.classList.add('launching');
    await playDoor(o, r);
    card.classList.remove('launching');
  }
  setTab(el, tab);
  swap(el, key);
  requestAnimationFrame(() => el._ink());
  if (BUILT[slug]) el.querySelectorAll('[data-field]').forEach(f => { const v = o[f.dataset.field]; if (v) f.textContent = v; });
}

/* =============== pop-up panels =============== */
let openSheetKey = null, sheetEl = null, lastFocus = null;
function openSheet(key) {
  const el = $('#sheet-' + key); if (!el) return;
  if (sheetEl && sheetEl !== el) { sheetEl.hidden = true; sheetEl.classList.remove('closing'); }
  if (sheetEl !== el) lastFocus = document.activeElement;
  sheetEl = el; openSheetKey = key; el.classList.remove('closing'); el.hidden = false;
  const fl = $('#flightDraw', el); if (fl) { const L = fl.getTotalLength(); fl.style.strokeDasharray = L; fl.style.setProperty('--len', L); }
  $('.sheet', el).scrollTop = 0; $('.sheet', el).focus({ preventScroll: true });
  setDock(); screenEvent(); setTimeout(screenEvent, 650);
}
function closeSheet(instant) {
  if (!sheetEl) return;
  const el = sheetEl; sheetEl = null; openSheetKey = null; setDock();
  if (instant || RM.matches) el.hidden = true;
  else { el.classList.add('closing'); setTimeout(() => { el.hidden = true; el.classList.remove('closing'); screenEvent(); }, 300); }
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  screenEvent();
}
let baseHash = '#/';
let sheetPushed = false;
function dismissSheet() { if (sheetPushed) { sheetPushed = false; history.back(); } else location.replace(baseHash); }
$$('.sheet-wrap').forEach(w => w.addEventListener('click', e => { if (e.target.closest('[data-close]')) dismissSheet(); }));
// keep keyboard focus inside an open panel
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (sheetEl) dismissSheet(); else if (curKey.startsWith('o-')) go('#/'); else if (curKey === 'intro') finishIntro(0); return; }
  if (e.key === 'Tab' && sheetEl) {
    const f = $$('a[href],button:not([disabled]),summary,[tabindex]:not([tabindex="-1"])', $('.sheet', sheetEl)).filter(x => x.offsetParent);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* =============== the router =============== */
const LEGACY = { 'world-ai': '/o/ai', 'enter-ai': '/o/ai', 'world-chem': '/o/chemistry', 'enter-chem': '/o/chemistry', worlds: '/', top: '/', register: '/', board: '/dates', how: '/how', why: '/why', about: '/about', faq: '/faq' };
function parse(h) {
  h = (h || '').replace(/^#/, '');
  if (LEGACY[h]) h = LEGACY[h];
  const p = h.replace(/^\//, '').split('/').filter(Boolean);
  if (!p.length) return { screen: 'home' };
  if (p[0] === 'intro') return { screen: 'intro' };
  if (p[0] === 'o' && p[1]) return { screen: 'o', slug: decodeURIComponent(p[1]), tab: p[2] };
  if (SHEETS.includes(p[0])) return { sheet: p[0] };
  return { screen: 'home' };
}
function go(h) {
  if (location.hash === h) { route(); return; }
  const toSheet = SHEETS.includes(h.slice(2));
  if (sheetEl && toSheet) { history.replaceState(null, '', h); route(); return; }
  if (toSheet) { baseHash = location.hash || '#/'; sheetPushed = true; }
  location.hash = h;
}
function route() {
  const r = parse(location.hash);
  if (r.sheet) {
    if (!cur) { swap($('#home'), 'home'); preloadDoors(); }
    openSheet(r.sheet); return;
  }
  closeSheet();
  if (r.screen === 'intro') { if (curKey === 'intro') return; swap(intro, 'intro'); startIntro(); baseHash = '#/'; return; }
  if (r.screen === 'o') { baseHash = location.hash; showOlympiad(r.slug, r.tab); return; }
  baseHash = '#/'; swap($('#home'), 'home'); preloadDoors();
}
addEventListener('hashchange', () => { if (!SHEETS.includes(location.hash.slice(2))) sheetPushed = false; route(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  e.preventDefault();
  const h = b.dataset.go;
  if (h === '#/' && curKey === 'home' && sheetEl) { dismissSheet(); return; }
  go(h);
});
// plain in-page links like href="#/faq" inside panels
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]'); if (!a || a.dataset.go) return;
  e.preventDefault(); go(a.getAttribute('href'));
});

/* =============== the one interactive moment: hold to put on the blazer =============== */
const holdBtn = $('#holdBtn'), gains = $('#gains'), whySheet = $('#sheet-why');
let hp = 0, holding = false, holdRaf = null, holdLast = 0, won = false;
function holdTick(now) {
  const dt = Math.min(50, now - (holdLast || now)); holdLast = now;
  hp = clamp(hp + (holding ? dt / 1500 : -dt / 700), 0, 1);
  holdBtn.style.setProperty('--hp', hp.toFixed(3));
  if (hp >= 1 && !won) { won = true; gains.classList.add('lit'); whySheet.classList.add('won'); holdBtn.querySelector('span').innerHTML = 'Blazer<br>on.'; say('Looking sharp. Now you are ready.'); cheer(); }
  if ((holding && hp < 1) || (!holding && hp > 0 && !won)) holdRaf = requestAnimationFrame(holdTick); else { holdRaf = null; holdLast = 0; }
}
if (holdBtn) {
  const start = e => { if (won) return; e.preventDefault(); holding = true; if (!holdRaf) holdRaf = requestAnimationFrame(holdTick); };
  const end = () => { holding = false; if (!holdRaf && !won) holdRaf = requestAnimationFrame(holdTick); };
  holdBtn.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => holdBtn.addEventListener(ev, end));
  holdBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') end(); });
  if (RM.matches) { holdBtn.style.setProperty('--hp', 1); gains.classList.add('lit'); }
}
document.addEventListener('visibilitychange', () => body.classList.toggle('paused', document.hidden));

/* =============== start =============== */
let seenIntro = false; try { seenIntro = localStorage.getItem('osp-intro') === '1' || sessionStorage.getItem('osp-intro') === '1'; } catch (e) {}
if (!location.hash && !seenIntro && !RM.matches) location.replace('#/intro');
route();
})();
