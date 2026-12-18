/* Registration portal: four steps, validated one at a time, saved to Supabase. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const form = $('#reg'), msg = $('#regMsg'), back = $('#regBack'), next = $('#regNext'), submit = $('#regSubmit');
const steps = $$('.step', form), bar = $$('.steps-bar li');
const say = (t, ms) => window.Pi && Pi.say(t, ms), cheer = () => window.Pi && Pi.cheer();
const esc = OSP.esc;
let step = 1, olys = [];

if (!OSP.configured) $('#demoNote').hidden = false;

/* olympiad cards come from the database */
const want = new URLSearchParams(location.search).get('o');
OSP.list().then(list => {
  olys = list.filter(o => o.status !== 'closed');
  $('#olyChoices').innerHTML = olys.map(o => `
    <label class="oly" style="--c:${esc(o.color)}">
      <input type="checkbox" name="olympiads" value="${esc(o.slug)}" ${o.slug === want ? 'checked' : ''}>
      <span class="oly-card"><b class="display">${esc(o.subject)}</b><span>${esc(o.name)}</span><small class="mono">${esc(o.next_edition || '')}</small></span>
    </label>`).join('') || '<p class="hint">No olympiads are open right now.</p>';
});

const fieldsOf = n => $$('input,select,textarea', steps[n - 1]).filter(i => i.name && i.name !== 'website');
function problem(n) {
  if (n === 1) return $$('input[name=olympiads]:checked', form).length ? null : [null, 'Pick at least one olympiad.'];
  for (const i of fieldsOf(n)) {
    const v = i.type === 'checkbox' ? i.checked : i.value.trim();
    if (i.required && !v) return [i, i.type === 'checkbox' ? 'A parent or guardian needs to tick the consent box.' : 'Please fill in every field.'];
    if (i.type === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return [i, 'Please enter a valid email address.'];
    if (i.type === 'tel' && v && !/^[+\d][\d\s-]{6,}$/.test(v)) return [i, 'Please enter a valid phone number.'];
    if (i.type === 'date' && v) { const y = +v.slice(0, 4), now = new Date().getFullYear(); if (y < now - 25 || y > now - 8) return [i, 'Please check the date of birth.']; }
  }
  return null;
}
function show(n) {
  step = n;
  steps.forEach((s, i) => s.classList.toggle('on', i === n - 1));
  bar.forEach((b, i) => { b.classList.toggle('on', i <= n - 1); b.classList.toggle('done', i < n - 1); });
  back.hidden = n === 1; next.hidden = n === 4; submit.hidden = n !== 4;
  msg.textContent = ''; msg.className = 'form-msg';
  if (n === 4) review();
  const first = fieldsOf(n)[0] || $('input', steps[n - 1]);
  if (first) first.focus({ preventScroll: true });
  form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
function fail(p) { msg.className = 'form-msg err'; msg.textContent = p[1]; if (p[0]) p[0].focus(); window.Pi && Pi.mood('puzzled', 1800); }
function review() {
  const picked = $$('input[name=olympiads]:checked', form).map(c => (olys.find(o => o.slug === c.value) || {}).subject || c.value);
  const v = id => esc($(id).value.trim());
  $('#review').innerHTML = `<p class="mono">Check before you submit</p><dl>
    <div><dt>Olympiads</dt><dd>${esc(picked.join(', '))}</dd></div>
    <div><dt>Student</dt><dd>${v('#r-name')} · ${v('#r-email')}</dd></div>
    <div><dt>School</dt><dd>${v('#r-grade')} · ${v('#r-school')}, ${v('#r-city')}</dd></div></dl>`;
}
next.addEventListener('click', () => { const p = problem(step); if (p) return fail(p); show(step + 1); if (step === 2) say('Looking sharp. Now you are ready.', 2600); });
back.addEventListener('click', () => show(step - 1));
form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && step < 4) { e.preventDefault(); next.click(); } });

form.addEventListener('submit', async e => {
  e.preventDefault();
  for (let n = 1; n <= 4; n++) { const p = problem(n); if (p) { if (n !== step) show(n); return fail(p); } }
  if ($('#r-website').value) return; // bots fill the hidden field
  const row = {
    student_name: $('#r-name').value.trim(), email: $('#r-email').value.trim().toLowerCase(),
    phone: $('#r-phone').value.trim() || null, date_of_birth: $('#r-dob').value || null,
    grade: $('#r-grade').value, school: $('#r-school').value.trim(), city: $('#r-city').value.trim(),
    olympiads: $$('input[name=olympiads]:checked', form).map(c => c.value),
    parent_name: $('#r-pname').value.trim(), parent_phone: $('#r-pphone').value.trim(),
    parent_consent: $('#r-consent').checked, heard_from: $('#r-heard').value || null
  };
  submit.disabled = true; submit.textContent = 'Sending…';
  try {
    const res = await OSP.register(row);
    form.hidden = true; $('.steps-bar').hidden = true;
    const done = $('#regDone'); done.hidden = false;
    $('#doneName').textContent = row.student_name.split(' ')[0];
    $('#doneText').textContent = res.demo
      ? 'This is the preview, so nothing was saved. Once the database is connected, this is where registration is confirmed.'
      : 'You are on our list. We will email ' + row.email + ' with the selection details, dates and any fees before anything is confirmed.';
    done.focus(); say('Shabash! You are on the list.', 4000); cheer();
  } catch (err) {
    console.error(err);
    msg.className = 'form-msg err';
    msg.textContent = 'Something went wrong while saving. Please try again in a minute.';
  } finally { submit.disabled = false; submit.textContent = 'Submit registration'; }
});
})();
