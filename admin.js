/* OSP team admin: sign in, edit olympiads, review registrations. Every write is checked again by the database rules. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = OSP.esc, db = OSP.client;
const login = $('#admLogin'), app = $('#admApp');
let olys = [], regs = [], editing = null;

const flash = (el, text, bad) => { el.className = 'form-msg' + (bad ? ' err' : ''); el.textContent = text; };

/* ---------- sign in ---------- */
if (!db) { $('#admDemo').hidden = false; }
login.addEventListener('submit', async e => {
  e.preventDefault();
  const m = $('#admLoginMsg');
  if (!db) return flash(m, 'Not connected yet. Add your Supabase details to config.js first.', true);
  const email = $('#a-email').value.trim(), password = $('#a-pass').value;
  if (!email || !password) return flash(m, 'Enter your email and password.', true);
  flash(m, 'Signing in…');
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return flash(m, 'That email and password did not match.', true);
  $('#a-pass').value = '';
  start();
});
$('#admOut').addEventListener('click', async () => { await db.auth.signOut(); location.reload(); });

async function start() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;
  const { data: me } = await db.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!me) { flash($('#admLoginMsg'), 'This account is signed in but is not on the admin list yet. Ask the project owner to add you.', true); await db.auth.signOut(); return; }
  login.hidden = true; app.hidden = false; $('#admUser').hidden = false; $('#admEmail').textContent = user.email;
  await Promise.all([loadOlys(), loadRegs(), loadAlert()]);
}
if (db) db.auth.getSession().then(({ data }) => { if (data.session) start(); });

/* ---------- tabs ---------- */
$$('.tab').forEach(t => t.addEventListener('click', () => {
  $$('.tab').forEach(x => { const on = x === t; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); $('#' + x.getAttribute('aria-controls')).hidden = !on; });
}));

/* ---------- olympiads ---------- */
async function loadOlys() {
  const { data, error } = await db.from('olympiads').select('*').order('sort_order').order('name');
  if (error) return flash($('#oformMsg'), error.message, true);
  olys = data;
  $('#olist').innerHTML = olys.map(o => `
    <div class="orow" style="--c:${esc(o.color)}">
      <span class="dot"></span>
      <div><b>${esc(o.subject)}</b><span>${esc(o.name)}</span></div>
      <span class="pill ${o.published ? 'live' : 'draft'} mono">${o.published ? 'Published' : 'Draft'}</span>
      <span class="mono st">${esc({ open: 'Open', coming_soon: 'Coming soon', closed: 'Closed' }[o.status])}</span>
      <button class="btn btn-line light sm" type="button" data-edit="${esc(o.id)}">Edit</button>
    </div>`).join('') || '<p class="hint">No olympiads yet.</p>';
  $('#rFilter').innerHTML = '<option value="">All</option>' + olys.map(o => `<option value="${esc(o.slug)}">${esc(o.subject)}</option>`).join('');
}
$('#olist').addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if (b) openForm(olys.find(o => o.id === b.dataset.edit)); });
$('#addO').addEventListener('click', () => openForm(null));

const F = $('#oform');
const rowTpl = {
  stats: (r = {}) => `<div class="re-row"><input data-k="value" placeholder="128" maxlength="12" value="${esc(r.value)}"><input data-k="label" placeholder="contestants last year" maxlength="60" value="${esc(r.label)}"><button type="button" class="x" aria-label="Remove">×</button></div>`,
  steps: (r = {}) => `<div class="re-row three"><input data-k="date" placeholder="2 May 2027" maxlength="40" value="${esc(r.date)}"><input data-k="title" placeholder="Contest day" maxlength="40" value="${esc(r.title)}"><input data-k="body" placeholder="What happens at this step" maxlength="240" value="${esc(r.body)}"><button type="button" class="x" aria-label="Remove">×</button></div>`
};
function openForm(o) {
  editing = o; F.hidden = false; F.reset();
  $('#oformH').textContent = o ? `Edit ${o.subject}` : 'Add olympiad';
  $('#oDelete').hidden = !o; $('#oDelete').textContent = 'Delete'; $('#oDelete').dataset.armed = '';
  const fields = ['name', 'short_name', 'subject', 'slug', 'color', 'sort_order', 'status', 'status_note', 'next_edition', 'eligibility', 'osp_deadline', 'osp_fee', 'headline', 'summary', 'official_url', 'source_note'];
  fields.forEach(k => { if (o && o[k] != null) F.elements[k].value = o[k]; });
  if (!o) { F.elements.status_note.value = 'Being brought to Pakistan'; F.elements.osp_deadline.value = '[To be announced]'; F.elements.osp_fee.value = '[To be announced]'; }
  F.elements.slug.readOnly = !!o;
  F.elements.published.checked = !!(o && o.published);
  $('#statsRows').innerHTML = ((o && o.stats) || []).map(rowTpl.stats).join('');
  $('#stepsRows').innerHTML = ((o && o.steps) || []).map(rowTpl.steps).join('');
  flash($('#oformMsg'), '');
  F.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
F.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) { const box = $('#' + add.dataset.add + 'Rows'); if (add.dataset.add === 'stats' && box.children.length >= 4) return; box.insertAdjacentHTML('beforeend', rowTpl[add.dataset.add]()); }
  if (e.target.classList.contains('x')) e.target.parentElement.remove();
});
F.elements.subject.addEventListener('input', () => { if (!editing && !F.elements.slug.dataset.touched) F.elements.slug.value = F.elements.subject.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); });
F.elements.slug.addEventListener('input', () => F.elements.slug.dataset.touched = '1');
$('#oCancel').addEventListener('click', () => { F.hidden = true; editing = null; });

const readRows = id => $$('#' + id + ' .re-row').map(r => Object.fromEntries($$('input', r).map(i => [i.dataset.k, i.value.trim()]))).filter(r => Object.values(r).some(Boolean));
F.addEventListener('submit', async e => {
  e.preventDefault();
  const m = $('#oformMsg'), el = F.elements;
  for (const k of ['name', 'short_name', 'subject', 'slug']) if (!el[k].value.trim()) { el[k].focus(); return flash(m, 'Name, short name, subject and web address name are required.', true); }
  if (!/^[a-z0-9-]{2,40}$/.test(el.slug.value)) { el.slug.focus(); return flash(m, 'Web address name: lowercase letters, numbers and dashes only.', true); }
  if (el.official_url.value && !/^https?:\/\//.test(el.official_url.value)) { el.official_url.focus(); return flash(m, 'The official website must start with https://', true); }
  const row = {
    name: el.name.value.trim(), short_name: el.short_name.value.trim(), subject: el.subject.value.trim(), slug: el.slug.value.trim(),
    color: el.color.value, sort_order: parseInt(el.sort_order.value, 10) || 100, status: el.status.value,
    status_note: el.status_note.value.trim() || null, next_edition: el.next_edition.value.trim() || null, eligibility: el.eligibility.value.trim() || null,
    osp_deadline: el.osp_deadline.value.trim() || null, osp_fee: el.osp_fee.value.trim() || null, headline: el.headline.value.trim() || null,
    summary: el.summary.value.trim() || null, official_url: el.official_url.value.trim() || null, source_note: el.source_note.value.trim() || null,
    stats: readRows('statsRows'), steps: readRows('stepsRows'), published: el.published.checked
  };
  flash(m, 'Saving…');
  const q = editing ? db.from('olympiads').update(row).eq('id', editing.id) : db.from('olympiads').insert(row);
  const { error } = await q;
  if (error) return flash(m, error.code === '23505' ? 'That web address name is already used by another olympiad.' : error.message, true);
  flash(m, row.published ? 'Saved. It is live on the site now.' : 'Saved as a draft. Tick Published when it is ready.');
  await loadOlys();
  editing = olys.find(o => o.slug === row.slug) || null; $('#oDelete').hidden = !editing; el.slug.readOnly = true;
});
$('#oDelete').addEventListener('click', async () => {
  const b = $('#oDelete');
  if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Really delete?'; return; }
  const { error } = await db.from('olympiads').delete().eq('id', editing.id);
  if (error) return flash($('#oformMsg'), error.message, true);
  F.hidden = true; editing = null; loadOlys();
});

/* ---------- registrations ---------- */
const STATUSES = ['new', 'contacted', 'confirmed', 'withdrawn'];
async function loadRegs() {
  const { data, error } = await db.from('registrations').select('*').order('created_at', { ascending: false }).limit(2000);
  if (error) return;
  regs = data; drawRegs();
}
function drawRegs() {
  const f = $('#rFilter').value, list = f ? regs.filter(r => r.olympiads.includes(f)) : regs;
  const name = s => (olys.find(o => o.slug === s) || {}).subject || s;
  $('#regCount').textContent = regs.length ? String(regs.length) : '';
  $('#rEmpty').hidden = list.length > 0;
  $('#rtable tbody').innerHTML = list.map(r => `<tr>
    <td class="mono">${esc(new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))}</td>
    <td><b>${esc(r.student_name)}</b><br><small>${esc(r.date_of_birth || '')}</small></td>
    <td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a><br><small>${esc(r.phone || '')}</small></td>
    <td>${esc(r.grade)}<br><small>${esc(r.school || '')}${r.city ? ', ' + esc(r.city) : ''}</small></td>
    <td>${esc(r.olympiads.map(name).join(', '))}</td>
    <td>${esc(r.parent_name || '')}<br><small>${esc(r.parent_phone || '')}</small></td>
    <td><select data-reg="${esc(r.id)}" aria-label="Status for ${esc(r.student_name)}">${STATUSES.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
  </tr>`).join('');
}
$('#rFilter').addEventListener('change', drawRegs);

/* where the email alert for each new registration goes (site_settings.alert_to) */
async function loadAlert() {
  const { data, error } = await db.from('site_settings').select('value').eq('key', 'alert_to').maybeSingle();
  if (error || !data) return;                 // alerts not set up in the database yet: keep the field hidden
  $('#alertTo').value = data.value || '';
  $('#alertForm').hidden = false;
}
$('#alertForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = $('#alertTo').value.split(',').map(x => x.trim()).filter(Boolean);
  const msg = $('#alertMsg');
  if (v.some(x => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))) { msg.textContent = 'Check the email address.'; return; }
  const { error } = await db.from('site_settings').update({ value: v.join(', ') }).eq('key', 'alert_to');
  msg.textContent = error ? 'Could not save. Try again.' : (v.length ? 'Saved. New registrations will be emailed there.' : 'Saved. Email alerts are off.');
});
$('#rtable').addEventListener('change', async e => {
  const s = e.target.closest('[data-reg]'); if (!s) return;
  const { error } = await db.from('registrations').update({ status: s.value }).eq('id', s.dataset.reg);
  if (!error) { const r = regs.find(x => x.id === s.dataset.reg); if (r) r.status = s.value; }
});
$('#rExport').addEventListener('click', () => {
  const cols = ['created_at', 'student_name', 'email', 'phone', 'date_of_birth', 'grade', 'school', 'city', 'olympiads', 'parent_name', 'parent_phone', 'heard_from', 'status'];
  const cell = v => { let s = Array.isArray(v) ? v.join('; ') : (v == null ? '' : String(v)); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const f = $('#rFilter').value, list = f ? regs.filter(r => r.olympiads.includes(f)) : regs;
  const csv = [cols.join(','), ...list.map(r => cols.map(c => cell(r[c])).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
  a.download = `osp-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

/* preview without a database: show the layout with the built-in olympiads */
if (!db) {
  login.querySelector('button').textContent = 'Sign in (needs Supabase)';
}
})();
