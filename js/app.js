/* The page around the house: it turns scrolling into a place on the route, and keeps words, map, header and booking in step. */
import { rooms, order, paints, key } from './data.js';
import * as scene from './scene.js';
import * as booking from './booking.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), upright = matchMedia('(max-aspect-ratio: 115/100)'), euro = v => '€' + v, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const { stay } = scene, stage = $('#stage'), canvas = $('#gl'), stops = $$('.stop'), names = stops.map(s => s.id), climb = n => n ? `${n} steps` : 'No stairs';

/* ---------- parts drawn from the room list ---------- */
$('#chips').innerHTML = [...order].map(r => `<a href="#${r}"><i style="--c:${rooms[r].hue}"></i>${rooms[r].name.split(' ')[0]}</a>`).join('');
$('#menurack').innerHTML = order.map(r => `<a href="#${r}">${key(rooms[r].hue)}<span>${rooms[r].name}</span></a>`).join('');
for (const el of $$('.stop.room')) { const r = rooms[el.dataset.room], w = $('.words', el); $('h2', w).insertAdjacentHTML('afterend', `<p class="mt" lang="mt">${r.mt}</p>`); w.insertAdjacentHTML('beforeend', `<dl class="facts"><div><dt>Bed</dt><dd>${r.bed.split(',')[0]}</dd></div><div><dt>Bathroom</dt><dd>${r.wash.split(',')[0]}</dd></div><div><dt>Climb</dt><dd>${climb(r.steps)}</dd></div></dl><p class="offer"><a class="btn" href="#book" data-room="${el.dataset.room}">Check dates</a><span>from <b>${euro(r.rate[0])}</b> a night</span></p>`); }
$('#paints').insertAdjacentHTML('beforeend', Object.entries(paints).map(([n, c], i) => `<label title="${n}"><input type="radio" name="paint" value="${c}" aria-label="${n}"${i ? '' : ' checked'}><i style="--c:${c}"></i></label>`).join(''));
$('#paints').addEventListener('change', e => { stay.paint = e.target.value; root.style.setProperty('--paint', e.target.value); });
$('#rates').innerHTML = order.map(r => `<tr><th scope="row" class="name">${rooms[r].name}</th>${rooms[r].rate.map(v => `<td>${euro(v)}</td>`).join('')}</tr>`).join('');

/* six doors side by side; the open one shows the whole room */
const six = $('#six'), about = $('#about'); let shown;
six.innerHTML = order.map(r => `<button type="button" role="tab" id="tab-${r}" aria-controls="about" data-r="${r}" style="--c:${rooms[r].hue}"><img src="img/${r}.webp" width="1260" height="840" loading="lazy" decoding="async" alt="${rooms[r].name}: ${rooms[r].bed.toLowerCase()}. ${rooms[r].look}."><span>${rooms[r].name.split(' ')[0]}</span></button>`).join('');
function showRoom(r, move) {
  shown = r; const q = rooms[r]; for (const b of six.children) { const on = b.dataset.r === r; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
  about.setAttribute('aria-labelledby', 'tab-' + r); about.innerHTML = `<div><h3>${q.name}</h3><p class="mt" lang="mt">${q.mt}</p></div><dl><div><dt>Bed</dt><dd>${q.bed}</dd></div><div><dt>Bathroom</dt><dd>${q.wash}</dd></div><div><dt>View</dt><dd>${q.look}</dd></div><div><dt>Climb</dt><dd>${climb(q.steps)} from the front door</dd></div><div><dt>Size</dt><dd>${q.size} square metres</dd></div><div><dt>Good for</dt><dd>${q.good}</dd></div></dl><div class="ask"><span>from <b>${euro(q.rate[0])}</b> a night</span><a class="btn" href="#book" data-room="${r}">Check dates</a></div>`;
  if (move) six.scrollTo({ left: $('#tab-' + r).offsetLeft - (six.clientWidth - $('#tab-' + r).clientWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
}
six.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showRoom(b.dataset.r, true); });
six.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const r = order[(order.indexOf(shown) + d + 6) % 6]; showRoom(r, true); $('#tab-' + r).focus({ preventScroll: true }); });
let settle; six.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { if (six.scrollWidth <= six.clientWidth + 4) return; const c = six.scrollLeft + six.clientWidth / 2, near = [...six.children].reduce((a, b) => Math.abs(a.offsetLeft + a.clientWidth / 2 - c) < Math.abs(b.offsetLeft + b.clientWidth / 2 - c) ? a : b); if (near.dataset.r !== shown) showRoom(near.dataset.r); }, 90); }, { passive: true });
showRoom(matchMedia('(max-width: 640px)').matches ? order[0] : 'red');

/* the little section of the house */
const cells = [['roof', 'Roof terrace', 'M1 26V12h21v14Z'], ['white', 'White Room', 'M40 26V2h21v24Z', '#c9c2b2'], ['blue', 'Blue Room', 'M1 53V29h21v24Z', rooms.blue.hue], ['yellow', 'Yellow Room', 'M40 53V29h21v24Z', rooms.yellow.hue], ['red', 'Red Room', 'M1 80V56h21v24Z', rooms.red.hue], ['green', 'Green Room', 'M40 80V56h21v24Z', rooms.green.hue], ['open', 'The whole house', 'M1 107V83h21v24Z'], ['courtyard', 'Courtyard', 'M25 107V83h12v24Z', '#4f7d3a'], ['pink', 'Pink Room', 'M40 107V83h21v24Z', rooms.pink.hue], ['cellar', 'Cellar', 'M1 134v-12a10.500 10.500 0 0 1 21 0v12Z', '#8a4a2a'], ['well', 'The well', 'M46.500 113h8v9c7 3 9 12 9 24 0 13-4 22-13 22s-13-9-13-22c0-12 2-21 9-24Z', '#3f9fb5']];
$('#floors').innerHTML = `<svg viewBox="0 0 64 172"><path d="M25 53V29h12v24Z"/><path d="M25 80V56h12v24Z"/><path d="M25 26V12h12v14Z"/>${cells.map(([id, t, d, c]) => `<a href="#${id}" data-id="${id}" aria-label="${t}"${c ? ` style="--c:${c}"` : ''}><title>${t}</title><path d="${d}"/></a>`).join('')}</svg>`;
const spots = $$('#floors a'), lifts = { top: ['ground'], open: ['roof', 'top', 'second', 'first', 'ground', 'cellar'], roof: ['roof'], white: ['top'], yellow: ['second'], blue: ['second'], red: ['first'], green: ['first'], pink: ['ground'], courtyard: ['ground'], well: ['cellar'], cellar: ['cellar'], book: ['roof', 'top', 'second', 'first', 'ground', 'cellar'] };

/* ---------- from scrolling to a place on the route ---------- */
let marks = [], bandsAt = [], H = 1, pagesTop = 0, pagesEnd = 0, bookTop = 0, endTop = 0, place = '', lastY = -1, was = 0, inBook = false, flatPage = false;
const topOf = el => el.getBoundingClientRect().top + scrollY;
function measure() {
  H = innerHeight; marks = []; stops.forEach((el, i) => { const a = topOf(el), b = a + el.offsetHeight - el.firstElementChild.offsetHeight; marks.push([a, i ? i - .05 : 0], [Math.max(b, a + 1), i + .05]); });
  pagesTop = topOf($('#pages')); pagesEnd = pagesTop + $('#pages').offsetHeight; bookTop = topOf($('#book')); endTop = topOf($('footer')); bandsAt = $$('.band').map(b => [topOf(b), b]); lastY = -1;
}
function along(y) { let i = 0; while (i < marks.length - 2 && y > marks[i + 1][0]) i++; const [a, s] = marks[i], [b, t] = marks[i + 1], u = clamp((y - a) / (b - a)); return i % 2 ? s + (t - s) * (u * .35 + u * u * (3 - 2 * u) * .65) : s + (t - s) * u; }
const bar = $('#bar'), load = $('#load'), pins = stops.map(s => s.firstElementChild);
function tone(v) { if (root.dataset.tone !== v) { root.dataset.tone = v; root.style.setProperty('--tone', v === 'night' ? '#fff' : 'var(--ink)'); } }
function at(id) { if (place === id) return; place = id; for (const a of spots) a.dataset.id === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); const on = lifts[id] || []; for (const f of $$('.fl')) f.classList.toggle('on', on.includes(f.dataset.f)); if (flatPage) still(id); }
/* on tall screens the house moves into a window above the dates; the page hides the change */
const room = $('#window'); function rehouse() { const want = inBook && upright.matches; if (want === (stage.parentElement === room)) return; stay.window = want; if (want) room.append(stage, $('#back')); else { document.body.insertBefore(stage, $('#floors')); $('#book').append($('#back')); } scene.resize(); }
function update() {
  const y = scrollY; if (y === lastY) return; const down = y > lastY; lastY = y;
  const book = y > bookTop - H * 1.12, covered = y >= pagesTop - 2 && y <= pagesEnd - H + 2 || y >= endTop;
  if (book !== inBook) { inBook = book; rehouse(); if (book) { scene.untouch(); scene.snap(12); } else { stay.focus = null; $('#back').hidden = true; scene.snap(11); } document.body.classList.toggle('booking', book); if (!calm.matches || book) stay.s = book ? 12 : 11; }
  const s = book ? 12 : Math.min(along(y), 11.05), n = Math.round(s); stay.hidden = covered || menuOpen; stay.s = stay.rooms || flatPage ? s : Math.min(s, .25);
  if (calm.matches && !book) { stay.s = n; if (n !== was) { was = n; blink(() => scene.snap(n)); } }
  pins.forEach((p, i) => { const d = Math.abs(s - i), o = i > 11 ? 1 : clamp((.40 - d) / .24); if (p._o !== o) { p._o = o; p.style.opacity = o; p.style.visibility = o > .01 || p.contains(document.activeElement) ? '' : 'hidden'; } });
  const under = y + 40; let t = s > 8.55 ? 'night' : 'day', skin = 'transparent'; for (const [b, el] of bandsAt) if (under >= b) { t = el.classList.contains('white') ? 'day' : 'night'; skin = getComputedStyle(el).backgroundColor; } if (under >= bookTop) { t = 'night'; skin = 'transparent'; } if (under >= endTop) skin = getComputedStyle($('footer')).backgroundColor; tone(t); bar.style.backgroundColor = skin; root.dataset.bar = under >= bookTop && under < endTop ? 'book' : ''; if (y < pagesTop) root.style.setProperty('--mist', scene.mist(stay.s)); root.dataset.mist = y < pagesTop - 60 ? 'on' : '';
  bar.classList.toggle('away', down && y > pagesTop && y < bookTop - H * .5 && !bar.contains(document.activeElement)); $('#floors').classList.toggle('off', y > pagesTop - H * .55 || s < .5);
  at(book ? 'book' : names[n]); load.hidden = !(s > .22 && !stay.rooms && !flatPage && y < pagesTop);
}
let blinkT; function blink(fn) { stage.classList.add('blink'); clearTimeout(blinkT); blinkT = setTimeout(() => { fn(); requestAnimationFrame(() => stage.classList.remove('blink')); }, 200); }

/* links inside the page: near things slide into view, far ones cross-fade */
let tabbed = 0; addEventListener('keydown', e => { if (e.key === 'Tab') tabbed = performance.now(); });
function go(id, quiet) {
  const el = $('#' + CSS.escape(id)); if (!el) return; const i = names.indexOf(id), y = i >= 0 ? marks[i * 2][0] + (i ? (marks[i * 2 + 1][0] - marks[i * 2][0]) * .5 : 0) : topOf(el) + (id === 'book' && upright.matches ? 1 : 0), far = Math.abs(y - scrollY) > H * 2.2;
  const h = $('h1, h2', el) || el, from = performance.now(), look = () => { if (tabbed < from) h.focus({ preventScroll: true }); }, land = () => { scrollTo({ top: y, behavior: 'instant' }); lastY = -1; update(); if (i >= 0) scene.snap(i); requestAnimationFrame(look); }; h.tabIndex = -1;
  if (quiet) land(); else if (!far && !calm.matches) { scrollTo({ top: y, behavior: 'smooth' }); setTimeout(look, 700); } else { document.body.classList.add('fade'); stage.classList.add('blink'); setTimeout(() => { land(); requestAnimationFrame(() => { document.body.classList.remove('fade'); stage.classList.remove('blink'); }); }, 220); }
  try { history.replaceState(null, '', '#' + id); } catch { /* not allowed in some frames */ }
}
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; const id = a.getAttribute('href').slice(1); if (!document.getElementById(id)) return; e.preventDefault(); if (menuOpen) menu(false); if (a.dataset.room) { booking.prefer(a.dataset.room); measure(); } go(id); });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== place && document.getElementById(id)) go(id); });

/* ---------- menu ---------- */
const sheet = $('#menu'), opener = $('#openmenu'); var menuOpen = false;
function menu(on) { menuOpen = on; sheet.hidden = !on; opener.setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : ''; for (const el of [$('main'), $('footer'), bar]) el.inert = on; if (on) $('#closemenu').focus(); else opener.focus({ preventScroll: true }); lastY = -1; }
opener.onclick = () => menu(true); $('#closemenu').onclick = () => menu(false); addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) menu(false); });

/* ---------- pointing at things in the house ---------- */
const tip = $('#tip'); let hot = null, moved = false, mx = 0, my = 0;
const local = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; scene.point(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); mx = e.clientX; my = e.clientY; hot = e; moved = true; }, { passive: true });
function under() {
  if (!moved) return; moved = false; const e = hot; if (e.target !== canvas) { canvas.style.cursor = ''; tip.hidden = true; return; } const [x, y] = local(e);
  if (inBook) { const r = stay.focus ? null : scene.roomAt(x, y), t = r && booking.label(r); canvas.style.cursor = r ? 'pointer' : ''; tip.hidden = !t; if (t) { tip.textContent = t[0]; const s = document.createElement('small'); s.textContent = t[1]; tip.append(s); tip.style.transform = `translate(${Math.min(mx + 18, innerWidth - tip.offsetWidth - 12)}px, ${my + 20}px)`; } } else { tip.hidden = true; canvas.style.cursor = stay.s > 1.5 && scene.lampAt(x, y) ? 'pointer' : ''; }
}
canvas.addEventListener('click', e => { const [x, y] = local(e); if (inBook) { const r = scene.roomAt(x, y); if (r && !stay.focus) booking.press(r); else if (stay.focus) { const l = scene.lampAt(x, y); if (l) scene.toggle(l); } } else if (stay.s > 1.5) { const l = scene.lampAt(x, y); if (l) scene.toggle(l); } });

/* ---------- when 3D is not possible: a picture for every stop ---------- */
const poster = $('#poster'); function still(id) { const i = id === 'book' ? 12 : names.indexOf(id), im = new Image(), src = `img/s${i}-${upright.matches ? i > 11 ? 'b' : 't' : 'w'}.webp`; im.alt = ''; im.onload = () => { im.onload = null; im.style.opacity = 0; poster.append(im); requestAnimationFrame(() => requestAnimationFrame(() => im.style.opacity = 1)); setTimeout(() => { for (const o of [...poster.children].slice(0, -1)) o.remove(); }, 600); }; im.src = src; }
function flat() { if (flatPage) return; flatPage = true; root.classList.remove('live'); root.classList.add('flat'); $('#paints').hidden = true; load.hidden = true; const p = place; place = ''; at(p || 'top'); }

/* ---------- go ---------- */
stay.calm = calm.matches; stay.onlost = flat; const loop = () => { update(); under(); requestAnimationFrame(loop); };
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { measure(); rehouse(); scene.resize(); }, 60); }); new ResizeObserver(() => { const y = topOf($('footer')); if (Math.abs(y - endTop) > 2) measure(); }).observe($('main'));
measure(); booking.start(scene, () => { }); const go0 = location.hash.slice(1); if (go0 && document.getElementById(go0)) go(go0, true); loop(); document.fonts?.ready.then(measure);
if (navigator.connection?.saveData || typeof DecompressionStream === 'undefined') flat(); else scene.start(canvas, '', k => { load.textContent = `Unlocking the rooms, ${Math.round(k * 100)}%`; }, () => { root.classList.add('live'); lastY = -1; }).then(() => { lastY = -1; }).catch(e => { console.warn(e); flat(); });
