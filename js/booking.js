/* The demo booking. Nights are plain day numbers, so no clock change or time zone can move a stay. */
import { rooms, order, extras, season, key } from './data.js';

const $ = q => document.querySelector(q), DAY = 864e5, MIN = 2;
const day = (y, m, d) => Math.round(Date.UTC(y, m, d) / DAY), at = n => new Date(n * DAY);
const fmt = o => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }); return n => f.format(at(n)); };
const long = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), mid = fmt({ weekday: 'short', day: 'numeric', month: 'short' }), short = fmt({ day: 'numeric', month: 'long' }), month = fmt({ month: 'long', year: 'numeric' }), num = fmt({ day: 'numeric' });
const euro = v => '€' + v.toLocaleString('en-GB', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const now = new Date(), today = day(now.getFullYear(), now.getMonth(), now.getDate()), last = today + 400, Y27 = day(2027, 0, 1);

/* made-up guests: each room gets its own run of stays, the same on every visit, with a few quiet days a month outside summer */
const taken = {};
order.forEach((name, i) => {
  let x = 7919 * (i + 3); const r = () => (x = (x * 48271) % 2147483647) / 2147483647, set = taken[name] = new Set();
  for (let n = day(2026, 11, 1) + Math.floor(r() * 5); n < last + 30;) { const busy = season(at(n).getUTCMonth()), stay = 2 + Math.floor(r() * 4); let quiet = false; for (let k = 0; k < stay; k++) quiet ||= busy < 2 && (n + k) % 26 < 4; if (!quiet) for (let k = 0; k < stay; k++) set.add(n + k); n += stay + Math.floor(r() * [12, 7, 4][busy]); }
});
const free = (name, a, b) => { for (let n = a; n < b; n++) if (taken[name].has(n)) return false; return true; };
const rate = (name, n) => rooms[name].rate[season(at(n).getUTCMonth())];
const stayCost = (name, a, b) => { let v = 0; for (let n = a; n < b; n++) v += rate(name, n); return v; };

export const state = { a: null, b: null, guests: 2, only: null, picks: [], extras: {}, form: {}, month: null, done: null };
let house = { stay: {} }, tell = () => {};
const need = () => Math.ceil(state.guests / 2), pool = () => state.only ? [state.only] : order;
const enough = (a, b) => state.only ? free(state.only, a, b) : order.filter(r => free(r, a, b)).length >= need();
const canStart = n => n >= today && n < last && enough(n, n + MIN), canStay = (a, b) => b - a >= MIN && b - a <= 28 && enough(a, b);
const open = () => state.b ? order.filter(r => free(r, state.a, state.b)) : [];

/* ---------- calendar ---------- */
let cur = null, hover = null;
function calendar(focus) {
  const f = at(state.month), y = f.getUTCFullYear(), m = f.getUTCMonth(), first = day(y, m, 1), days = day(y, m + 1, 1) - first, lead = (f.getUTCDay() + 6) % 7, rows = [];
  if (cur === null || cur < first || cur >= first + days) cur = Math.max(first, today); if (focus) cur = focus;
  for (let i = -lead; i < days; i += 7) rows.push(`<tr>${[0, 1, 2, 3, 4, 5, 6].map(k => { const n = first + i + k; if (i + k < 0 || i + k >= days) return '<td></td>'; return `<td>${cell(n)}</td>`; }).join('')}</tr>`);
  $('#cal').innerHTML = `<div class="calhead"><button type="button" id="prev" aria-label="Earlier month"${first <= today ? ' disabled' : ''}><svg viewBox="0 0 13 20"><path d="M11 2 3 10l8 8"/></svg></button><b aria-live="polite">${month(first)}</b><button type="button" id="later" aria-label="Later month"${first + days > last - 31 ? ' disabled' : ''}><svg viewBox="0 0 13 20"><path d="m2 2 8 8-8 8"/></svg></button></div>
  <table><thead><tr>${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  paint(); if (focus) $(`#cal [data-n="${focus}"]`)?.focus({ preventScroll: true });
}
function cell(n) {
  const out = state.a !== null && state.b === null && canStay(state.a, n), ok = canStart(n) || out || n === state.a || n === state.b, f = pool().filter(r => !taken[r].has(n)), low = f.length ? Math.min(...f.map(r => rate(r, n))) : 0, show = ok && low && n >= today;
  return `<button type="button" data-n="${n}" tabindex="${n === cur ? 0 : -1}"${ok ? '' : ' aria-disabled="true"'} aria-label="${long(n)}${ok ? show ? `, from ${euro(low)}` : '' : ', not free'}">${num(n)}${show ? `<small>${low}</small>` : '<small> </small>'}</button>`;
}
function paint() {
  const { a, b } = state, end = b ?? (a !== null && hover !== null && canStay(a, hover) ? hover : null);
  document.querySelectorAll('#cal [data-n]').forEach(q => { const n = +q.dataset.n, c = q.parentElement.classList; c.toggle('a', n === a); c.toggle('b', n === end && end !== null); c.toggle('in', a !== null && end !== null && n > a && n < end); q.setAttribute('aria-pressed', n === a || n === b); });
}
function pick(n) {
  const { a, b } = state; let word = '';
  if (n < today) return;
  if (a !== null && b === null && n > a && n - a < MIN) word = 'Two nights or more, please.';
  else if (a !== null && b === null && canStay(a, n)) { state.b = n; }
  else if (canStart(n)) { if (a !== null && b === null && n > a) word = `Nothing is free right through from ${short(a)} to ${short(n)}, so this starts again on ${short(n)}.`; state.a = n; state.b = null; }
  else word = state.only ? `The ${rooms[state.only].name} is taken that night.` : 'Not enough rooms are free that night.';
  state.picks = state.b ? state.picks.filter(r => free(r, state.a, state.b)) : []; if (state.b && state.only && !state.picks.length && need() === 1) state.picks = [state.only];
  cur = n; hover = null; calendar(n); refresh(word); if (state.b && state.picks.length) focusOn(state.picks[0]);
}

/* ---------- everything that follows from the choices ---------- */
function focusOn(name) { house.stay.focus = name; $('#back').hidden = !name || !!state.done; }
function refresh(word) {
  const { a, b, guests, picks } = state, k = b ? b - a : 0, f = open(), n = need(), ready = b && picks.length >= n;
  $('#guests').textContent = guests; $('#less').disabled = guests <= 1; $('#more').disabled = guests >= 12; $('#need').textContent = guests > 2 ? `You need ${many(n, 'room')}` : '';
  $('#saydates').textContent = word || (b ? `${mid(a)} to ${mid(b)}, ${many(k, 'night')}` : a !== null ? `Arriving ${mid(a)}. Now pick the day you leave.` : 'Pick the day you arrive. The small number is the cheapest room free that night.');
  $('#only').hidden = !state.only; if (state.only) $('#only').innerHTML = `Showing nights when the ${rooms[state.only].name} is free. <button type="button" class="link" id="anyroom">Show every room</button>`;
  /* the house answers: free rooms keep their lights on */
  if (state.done) house.stay.free = Object.fromEntries(order.map(r => [rooms[r].id, picks.includes(r)])); else if (a === null) house.stay.free = null; else { const e = b ?? a + MIN; house.stay.free = Object.fromEntries(order.map(r => [rooms[r].id, free(r, a, e)])); }
  for (const s of ['rooms']) $(`#step-${s}`).hidden = !b; for (const s of ['extras', 'price', 'you']) $(`#step-${s}`).hidden = !ready;
  if (b) {
    $('#sayrooms').textContent = f.length < n ? `Only ${many(f.length, 'room is', 'rooms are')} free on all of those nights.` : picks.length ? picks.length < n ? `One more thing: you’re ${guests}, so take ${many(n - picks.length, 'more key', 'more keys')}.` : `${list(picks.map(r => rooms[r].name))}, for ${many(k, 'night')}.` : n > 1 ? `Take ${n} keys. An empty hook means somebody else has the room.` : 'Take one. An empty hook means somebody else has the room.';
    $('#keys').innerHTML = order.map(r => { const ok = f.includes(r); return `<button type="button" data-r="${r}" aria-pressed="${picks.includes(r)}"${ok ? '' : ' aria-disabled="true"'}>${key(rooms[r].hue, !ok)}<span>${rooms[r].name}<small>${ok ? euro(stayCost(r, a, b)) : 'Taken'}</small></span></button>`; }).join('');
    const all = f.length === 6; $('#whole').hidden = !all; if (all) $('#whole').innerHTML = picks.length === 6 ? 'The whole house is yours, all six rooms.' : `All six are free on these nights. <button type="button" class="link" id="takeall">Take the whole house for ${euro(order.reduce((v, r) => v + stayCost(r, a, b), 0))}</button>`;
  }
  if (ready) bill();
  const sum = $('#sum'); sum.hidden = !b || !!state.done; if (b) { $('#sumprice').textContent = picks.length ? euro(total()) : many(k, 'night'); $('#sumwhat').textContent = picks.length ? `${picks.length > 2 ? many(picks.length, 'room') : list(picks.map(r => rooms[r].name))}, ${mid(a)} to ${mid(b)}` : `${mid(a)} to ${mid(b)}`; $('#next').textContent = ready ? 'Continue' : 'Choose a key'; }
  save(); tell();
}
const extraCost = k => extras[k].price * (extras[k].each ? state.guests : 1), total = () => state.picks.reduce((v, r) => v + stayCost(r, state.a, state.b), 0) + Object.keys(extras).filter(k => state.extras[k]).reduce((v, k) => v + extraCost(k), 0);
export const eco = (a, b, g) => { let v = 0; for (let n = a; n < b; n++) v += n < Y27 ? 1.5 : 8; return Math.min(v, b <= Y27 ? 22.5 : 64) * g; };
function lines() {
  const { a, b, picks } = state, L = [];
  for (const r of picks) { const run = []; for (let n = a; n < b; n++) { const p = rate(r, n); run.length && run.at(-1)[0] === p ? run.at(-1)[1]++ : run.push([p, 1]); } for (const [p, k] of run) L.push([`${rooms[r].name}, ${many(k, 'night')} at ${euro(p)}`, p * k]); }
  for (const k in extras) if (state.extras[k]) L.push([extras[k].name + (extras[k].each ? ` for ${state.guests}` : ''), extraCost(k)]); return L;
}
function bill() {
  const { a, b, guests } = state, e = eco(a, b, guests); $('#bill').innerHTML = lines().map(([t, v]) => `<div><dt>${t}</dt><dd>${v ? euro(v) : 'Free'}</dd></div>`).join('') + `<div class="all"><dt>Total, breakfast included</dt><dd>${euro(total())}</dd></div>`;
  $('#eco').textContent = `Malta’s eco-contribution is paid at the house: ${euro(e)} for ${many(guests, 'adult')}, ${many(b - a, 'night')}.`;
}
function choose(r) {
  if (state.done || !state.b) return false; const f = open(), p = state.picks;
  if (!f.includes(r)) { let n = state.a; const k = state.b - state.a; while (n < last && !free(r, n, n + k)) n++; $('#sayrooms').textContent = n < last ? `Somebody has the ${rooms[r].name}. It’s next free for ${many(k, 'night')} from ${short(n)}.` : `Somebody has the ${rooms[r].name}.`; return false; }
  state.picks = need() === 1 ? p[0] === r && p.length === 1 ? [] : [r] : p.includes(r) ? p.filter(x => x !== r) : [...p, r]; focusOn(state.picks.includes(r) ? r : null); refresh(); $(`#keys [data-r="${r}"]`)?.focus({ preventScroll: true }); return true;
}

/* ---------- details, checks and the last screen ---------- */
const checks = { who: v => v.trim().length > 1 ? '' : 'Please write the name the booking should be under.', mail: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : v.trim() ? 'That email address looks incomplete. It needs an @ and a domain, like name@example.com.' : 'Please add an email address, so the confirmation has somewhere to go.' };
function check(id) { const el = $('#' + id), e = checks[id](el.value), p = $(`#${id}-e`); p.textContent = e; p.hidden = !e; el.setAttribute('aria-invalid', !!e); return !e; }
function finish() {
  const { a, b, guests, picks } = state, w = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ref = 'SU-' + Array.from({ length: 5 }, () => w[Math.floor(Math.random() * w.length)]).join('');
  state.done = ref; const el = $('#done'), name = state.form.who?.trim().split(/\s+/)[0] || ''; el.innerHTML = `<h2></h2><p></p><dl><div><dt>Reference</dt><dd class="ref">${ref}</dd></div><div><dt>Arriving</dt><dd>${long(a)}<br><span></span></dd></div><div><dt>Leaving</dt><dd>${long(b)}, by 11:00</dd></div><div><dt>Total</dt><dd>${euro(total())}, and ${euro(eco(a, b, guests))} eco-contribution at the house</dd></div></dl><p class="note">Remember, this is a design concept. No room was booked, nothing was charged, and what you typed never left this page.</p><p class="go"><button type="button" class="btn lamp" id="again">Start again</button><button type="button" class="btn line" id="change">Change something</button></p>`;
  el.querySelector('h2').textContent = 'We’ll leave the light on'; el.querySelector('p').textContent = `${name ? name + ', the' : 'The'} ${list(picks.map(r => rooms[r].name))} ${picks.length > 1 ? 'are' : 'is'} yours for ${many(b - a, 'night')}, for ${many(guests, 'guest')}. Look at the house: that’s your window.`; el.querySelector('dd span').textContent = state.form.when || '';
  show(); el.focus({ preventScroll: true }); $('#panel').scrollIntoView({ block: 'start' });
}
function show() { const d = !!state.done; $('#steps').hidden = d; $('#done').hidden = !d; $('#bookhead').hidden = d; document.querySelectorAll('#panel > .intro, #panel > .demo').forEach(p => p.hidden = d); if (d) focusOn(null); refresh(); }
function reset() { Object.assign(state, { a: null, b: null, guests: 2, only: null, picks: [], extras: {}, form: {}, month: null, done: null }); $('#step-you').reset(); fields(); state.month = first(today); cur = null; calendar(); show(); }
const first = n => { const t = at(n); return day(t.getUTCFullYear(), t.getUTCMonth(), 1); };
function fields() { document.querySelectorAll('#extras input').forEach(i => i.checked = !!state.extras[i.value]); for (const k of ['who', 'mail', 'when', 'ask']) if (state.form[k]) $('#' + k).value = state.form[k]; }

/* dates and rooms survive a reload in this tab; names and addresses are not kept */
const KEY = 'sular-draft', save = () => { try { const { a, b, guests, only, picks, extras } = state; sessionStorage.setItem(KEY, JSON.stringify({ a, b, guests, only, picks, extras })); } catch { /* private window */ } };
const usable = d => d && (d.a === null || d.a >= today) && (!d.b || order.filter(r => free(r, d.a, d.b)).length);

export const prefer = name => { if (state.done) reset(); state.only = name; if (state.b && !free(name, state.a, state.b)) state.a = state.b = null; state.picks = state.b && need() === 1 ? [name] : []; if (need() > 1) state.guests = 2; calendar(); refresh(); if (state.picks.length) focusOn(name); };
export const press = name => { if (!state.b) { if (!state.done) { const s = house.stay; focusOn(s.focus === name ? null : name); } return; } choose(name); };
export const label = name => { if (state.done) return state.picks.includes(name) ? ['Yours', rooms[name].name] : null; if (!state.b) return [rooms[name].name, `From ${euro(rooms[name].rate[0])} a night`]; return free(name, state.a, state.b) ? [rooms[name].name, `${euro(stayCost(name, state.a, state.b))} for ${many(state.b - state.a, 'night')}`] : [rooms[name].name, 'Taken on those nights']; };

export function start(scene, changed) {
  house = scene; tell = changed; let old = null; try { old = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* nothing kept */ }
  $('#extras').innerHTML = Object.entries(extras).map(([k, x]) => `<label><input type="checkbox" id="x-${k}" value="${k}"><span><b>${x.name}</b><span class="note">${x.note}</span></span><b>${x.price ? euro(x.price) + (x.each ? ' each' : '') : 'Free'}</b></label>`).join('');
  $('#cal').addEventListener('click', e => { const q = e.target.closest('button'); if (!q) return; if (q.dataset.n) return pick(+q.dataset.n); const t = at(state.month); state.month = day(t.getUTCFullYear(), t.getUTCMonth() + (q.id === 'later' ? 1 : -1), 1); cur = null; calendar(); $('#' + q.id)?.focus({ preventScroll: true }); });
  $('#cal').addEventListener('pointerover', e => { const q = e.target.closest('[data-n]'); if (e.pointerType === 'mouse' && q && state.a !== null && state.b === null) { hover = +q.dataset.n; paint(); } });
  $('#cal').addEventListener('keydown', e => { const q = e.target.closest('[data-n]'); if (!q) return; let n = +q.dataset.n; const t = at(n), step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (step) n += step; else if (e.key === 'Home') n -= (t.getUTCDay() + 6) % 7; else if (e.key === 'End') n += 6 - (t.getUTCDay() + 6) % 7; else if (e.key === 'PageUp') n = Math.min(day(t.getUTCFullYear(), t.getUTCMonth(), 0), day(t.getUTCFullYear(), t.getUTCMonth() - 1, t.getUTCDate())); else if (e.key === 'PageDown') n = Math.min(day(t.getUTCFullYear(), t.getUTCMonth() + 2, 0), day(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())); else return; e.preventDefault(); n = Math.max(today, Math.min(last - 32, n)); state.month = first(n); hover = state.a !== null && state.b === null ? n : null; calendar(n); });
  const guests = d => { state.guests = Math.max(1, Math.min(12, state.guests + d)); if (state.guests > 2) state.only = null; if (state.b && state.picks.length > need()) state.picks = state.picks.slice(0, need()); calendar(); refresh(); }; $('#less').onclick = () => guests(-1); $('#more').onclick = () => guests(1);
  $('#steps').addEventListener('click', e => { const q = e.target.closest('button'); if (!q) return; if (q.id === 'anyroom') { state.only = null; calendar(); refresh(); } else if (q.id === 'takeall') { state.picks = [...order]; state.guests = Math.max(state.guests, 2); focusOn(null); refresh(); } else if (q.dataset.r) choose(q.dataset.r); });
  $('#extras').addEventListener('change', e => { state.extras[e.target.value] = e.target.checked; refresh(); });
  const form = $('#step-you'); form.addEventListener('input', e => { state.form[e.target.id] = e.target.value; if (checks[e.target.id] && e.target.getAttribute('aria-invalid') === 'true') check(e.target.id); }); form.addEventListener('focusin', e => document.body.classList.toggle('typing', e.target.matches('input, textarea'))); form.addEventListener('focusout', e => { document.body.classList.remove('typing'); if (checks[e.target.id] && e.target.value) check(e.target.id); });
  form.addEventListener('submit', e => { e.preventDefault(); for (const k of ['who', 'mail', 'when', 'ask']) state.form[k] = $('#' + k).value; const bad = ['who', 'mail'].filter(k => !check(k)); if (bad.length) return $('#' + bad[0]).focus(); finish(); });
  $('#next').onclick = () => { const H = innerHeight, S = ['rooms', 'extras', 'price', 'you'].map(k => $('#step-' + k)).filter(s => !s.hidden), t = S.find(s => s.getBoundingClientRect().top > H * .62) || S.at(-1); go(t); };
  $('#back').onclick = () => { focusOn(null); };
  $('#done').addEventListener('click', e => { if (e.target.id === 'again') { reset(); go($('#panel')); } if (e.target.id === 'change') { state.done = null; show(); go($('#step-dates')); } });
  new IntersectionObserver(([e]) => $('#sum').classList.toggle('low', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(form);
  const begin = d => { d = d?.month ? d : usable(old) ? old : null; if (d) Object.assign(state, d); state.month = state.month && state.month >= first(today) ? state.month : first(state.a ?? today); fields(); if (state.a !== null && !usable(state)) { state.a = state.b = null; state.picks = []; } calendar(); if (state.done) finish(); else show(); };
  const hot = window.claude?.hot; hot?.snapshot?.(() => state); if (hot?.ready) hot.ready(begin); else begin(hot?.data);
}
const go = el => { const y = el.getBoundingClientRect().top + scrollY - (matchMedia('(max-aspect-ratio: 115/100)').matches ? innerHeight * .47 + 18 : 96); scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
