/* One page for each olympiad: olympiad.html?o=<slug>. Facts come from the database; the first two olympiads add their own detail. */
(() => {
'use strict';
const $ = s => document.querySelector(s), esc = OSP.esc;
const slug = new URLSearchParams(location.search).get('o') || '';
const tbc = v => !v || /\[|to be announced|tba/i.test(v);
const shown = v => tbc(v) ? 'Coming soon' : v;

/* plain-language text for the first two olympiads */
const RICH = {
  ai: {
    headline: 'Practical AI tasks, solved on your own.',
    summary: 'A contest for secondary-school students across the Asia-Pacific region. You solve practical machine-learning and AI tasks, to the same standard as the International Olympiad in AI.',
    img: 'assets/4-ai-lab.jpg',
    more: `
      <section class="o-sec">
        <p class="kicker mono">APOAI 2027</p>
        <h2 class="display">From selection to medals</h2>
        <ol class="o-journey">
          <li><span class="o-n">1</span><p class="o-when">At home · dates coming soon</p><h3>Get selected</h3><p>No one enters alone. Each country's official organiser picks its team. We will share how the Pakistan selection works once it is confirmed.</p></li>
          <li><span class="o-n">2</span><p class="o-when">Team named · March 2027</p><h3>Make the team</h3><p>Up to four students, one team leader and an optional deputy. Teams compete in person in Moscow, or online from one supervised venue at home.</p></li>
          <li><span class="o-n">3</span><p class="o-when">1 May 2027</p><h3>Arrive and warm up</h3><p>Opening ceremony, a practice round to test the setup, and a welcome evening with the other teams.</p></li>
          <li><span class="o-n">4</span><p class="o-when">2 May 2027 · 10:00–16:00</p><h3>Contest day</h3><p>Six hours of individual machine-learning tasks with real data, all in English.</p></li>
          <li><span class="o-n">5</span><p class="o-when">3 May 2027</p><h3>Medals</h3><p>Solutions are reviewed, then the closing ceremony awards gold, silver, bronze and honourable mentions.</p></li>
        </ol>
      </section>`
  },
  chemistry: {
    headline: 'Two theory rounds, then a real lab.',
    summary: 'An international chemistry olympiad for high-school students, held for the 60th time in 2026. Students sit two written theory papers and one hands-on lab round.',
    img: 'assets/5-chemistry-lab.jpg',
    more: `
      <section class="o-sec">
        <p class="kicker mono">How it runs</p>
        <h2 class="display">Three rounds</h2>
        <div class="o-rounds">
          <article><span class="o-n">1</span><h3>Theory round one</h3><p>Written problems that reward reasoning over memory: structures, reactions and the numbers behind them.</p></article>
          <article><span class="o-n">2</span><h3>Theory round two</h3><p>A second written paper that goes deeper across the branches of chemistry.</p></article>
          <article><span class="o-n">3</span><h3>Lab round</h3><p>Real reagents and glassware. You run the experiment and explain your results.</p></article>
        </div>
        <p class="o-tip">The official site publishes past papers with solutions: <a href="https://mendeleevolympiad.org" target="_blank" rel="noopener">mendeleevolympiad.org</a></p>
      </section>
      <section class="o-sec">
        <p class="kicker mono">History</p>
        <h2 class="display">Thirty years of growth</h2>
        <p class="o-chart-cap">Countries taking part each year, 1997 to 2026</p>
        <div class="o-chart" id="oChart"></div>
      </section>`
  }
};
const HIST = [[1997,8],[1998,12],[1999,11],[2000,10],[2001,13],[2002,14],[2003,12],[2004,14],[2005,15],[2006,15],[2007,16],[2008,15],[2009,13],[2010,14],[2011,15],[2012,18],[2013,17],[2014,16],[2015,15],[2016,21],[2017,20],[2018,22],[2019,28],[2020,27],[2021,28],[2022,16],[2023,21],[2024,30],[2025,40],[2026,37]];
function chart(el) {
  const W = 1000, H = 300, n = HIST.length, X = i => 30 + i / (n - 1) * (W - 60), Y = c => H - 40 - c / 42 * (H - 70);
  const d = HIST.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
  const notes = [[23, '2020: online'], [28, '2025: 40 countries'], [29, '2026: 37 countries']];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Countries taking part in the Mendeleev Olympiad each year, from 8 in 1997 to a peak of 40 in 2025 and 37 in 2026.">
    ${[10, 20, 30, 40].map(c => `<line class="g" x1="30" x2="${W - 30}" y1="${Y(c)}" y2="${Y(c)}"/><text class="t" x="0" y="${Y(c) + 4}">${c}</text>`).join('')}
    <path class="a" d="${d} L${X(n - 1)} ${H - 40} L${X(0)} ${H - 40} Z"/><path class="l" d="${d}" pathLength="1"/>
    ${HIST.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p[1])}" r="4"/>`).join('')}
    ${notes.map(([i, t]) => `<text class="n" x="${X(i) - 8}" y="${Y(HIST[i][1]) - 14}" text-anchor="end">${t}</text>`).join('')}
    ${[0, 9, 19, 29].map(i => `<text class="t" x="${X(i)}" y="${H - 12}" text-anchor="middle">${HIST[i][0]}</text>`).join('')}
  </svg>`;
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.3 });
  io.observe(el);
}

OSP.bySlug(slug).then(o => {
  if (!o) {
    $('#oName').textContent = 'Olympiad not found';
    $('#oSummary').innerHTML = 'This olympiad is not on the site yet. <a href="index.html#olympiads">See the olympiads</a>.';
    return;
  }
  const R = RICH[o.slug] || {};
  document.title = `${o.name} · Olympiad Society of Pakistan`;
  /* each olympiad gets its own search description and canonical address */
  const desc = (R.summary || o.summary || '').slice(0, 300);
  const setMeta = (sel, attr, v) => { const m = document.querySelector(sel); if (m && v) m.setAttribute(attr, v); };
  const url = 'https://www.olympiadsocietyofpakistan.com/olympiad.html?o=' + encodeURIComponent(o.slug);
  setMeta('meta[name="description"]', 'content', desc);
  setMeta('meta[property="og:description"]', 'content', desc);
  setMeta('meta[name="twitter:description"]', 'content', desc);
  setMeta('meta[property="og:title"]', 'content', document.title);
  setMeta('meta[name="twitter:title"]', 'content', document.title);
  setMeta('link[rel="canonical"]', 'href', url);
  setMeta('meta[property="og:url"]', 'content', url);
  document.documentElement.style.setProperty('--w', o.color);
  $('#opage').style.setProperty('--w', o.color);
  $('#oTag').textContent = `${o.short_name ? o.short_name + ' · ' : ''}${o.subject}`;
  $('#oName').textContent = o.name;
  $('#oHeadline').textContent = R.headline || o.headline || '';
  $('#oSummary').textContent = R.summary || o.summary || '';
  if (R.img) { $('#oArt').src = R.img; $('#oArtWrap').hidden = false; }
  const facts = [['Next edition', shown(o.next_edition)], ['Who can enter', shown(o.eligibility)], ['OSP deadline', shown(o.osp_deadline)], ['Fee', tbc(o.osp_fee) ? 'Shown before you pay' : o.osp_fee]];
  $('#oFacts').innerHTML = facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('') +
    `<div><dt>Status</dt><dd><span class="pill tbc">${esc(o.status === 'closed' ? 'Registration closed' : 'Coming to Pakistan')}</span></dd></div>`;
  $('#oRegister').href = 'register.html?o=' + encodeURIComponent(o.slug);
  if (o.status === 'closed') { $('#oRegister').textContent = 'Registration closed'; $('#oRegister').removeAttribute('href'); $('#oRegister').classList.add('disabled'); }
  if (o.official_url && /^https?:\/\//.test(o.official_url)) { $('#oOfficial').href = o.official_url; $('#oOfficial').hidden = false; }
  const stats = Array.isArray(o.stats) ? o.stats.slice(0, 4) : [];
  const num = v => { const m = String(v).match(/^(\d+)(\D{0,3})$/); return m ? ` data-count="${m[1]}" data-suffix="${esc(m[2])}"` : ''; };
  $('#oStats').innerHTML = stats.map(s => `<div class="stat rv"><b class="display"${num(s.value)}>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('');
  requestAnimationFrame(() => $('#oStats').classList.add('lit'));
  if (R.more) { $('#oMore').innerHTML = R.more.replace(/<li>/g, '<li class="rv">').replace(/<article>/g, '<article class="rv">'); const c = $('#oChart'); if (c) chart(c); }
  else {
    const steps = Array.isArray(o.steps) ? o.steps : [];
    if (steps.length) $('#oMore').innerHTML = `<section class="o-sec"><p class="kicker mono">How it works</p><h2 class="display">From selection to medals</h2><ol class="o-journey">${steps.map((s, i) => `<li><span class="o-n">${i + 1}</span><p class="o-when">${esc(s.date)}</p><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p></li>`).join('')}</ol></section>`;
  }
  $('#oSource').textContent = o.source_note || '';
  const fx = $('#oFx'); fx.dataset.fx = o.slug === 'chemistry' ? 'hex' : 'net';
  const hex = String(o.color || '#1FA67A').replace('#', ''); fx.dataset.col = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) || 0).join(',');
  fx.dataset.alpha = '.6';
  const start = () => window.OSPfx && OSPfx.all(); if (window.OSPfx) start(); else addEventListener('load', start);
});
})();
