/* One page template for any olympiad in the database: olympiad.html?o=<slug> */
(() => {
'use strict';
const $ = s => document.querySelector(s), esc = OSP.esc;
const slug = new URLSearchParams(location.search).get('o') || '';
OSP.bySlug(slug).then(o => {
  if (!o) {
    $('#oName').textContent = 'Olympiad not found';
    $('#oSummary').innerHTML = 'This olympiad is not on the site yet. <a href="index.html#worlds">See the open olympiads</a>.';
    return;
  }
  document.title = `${o.subject} Olympiad · Olympiad Society of Pakistan`;
  document.documentElement.style.setProperty('--w', o.color);
  $('#opage').style.setProperty('--w', o.color);
  $('#oTag').textContent = `${o.short_name || ''} · ${o.subject}`;
  $('#oName').textContent = o.name;
  $('#oHeadline').textContent = o.headline || '';
  $('#oSummary').textContent = o.summary || '';
  const facts = [['Next edition', o.next_edition], ['Who can enter', o.eligibility], ['OSP deadline', o.osp_deadline], ['OSP fee', o.osp_fee]].filter(f => f[1]);
  $('#oFacts').innerHTML = facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('') +
    `<div><dt>Status</dt><dd><span class="pill tbc">${esc(o.status_note || (o.status === 'open' ? 'Open' : 'Coming soon'))}</span></dd></div>`;
  $('#oRegister').href = 'register.html?o=' + encodeURIComponent(o.slug);
  if (o.status === 'closed') { $('#oRegister').textContent = 'Registration closed'; $('#oRegister').removeAttribute('href'); $('#oRegister').classList.add('disabled'); }
  if (o.official_url && /^https?:\/\//.test(o.official_url)) { $('#oOfficial').href = o.official_url; $('#oOfficial').hidden = false; }
  const stats = Array.isArray(o.stats) ? o.stats.slice(0, 4) : [];
  $('#oStats').innerHTML = stats.map(s => `<div class="stat"><b class="display">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('');
  requestAnimationFrame(() => $('#oStats').classList.add('lit'));
  const steps = Array.isArray(o.steps) ? o.steps : [];
  if (steps.length) {
    $('#oStepsWrap').hidden = false;
    $('#oSteps').innerHTML = steps.map((s, i) => `<li class="j-stop on"><span class="j-num display">${String(i + 1).padStart(2, '0')}</span><p class="j-date mono">${esc(s.date)}</p><h4>${esc(s.title)}</h4><p>${esc(s.body)}</p></li>`).join('');
  }
  $('#oSource').textContent = o.source_note || '';
  window.Pi && Pi.say(`The ${o.subject} Olympiad. Here is how it works.`, 4200);
});
})();
