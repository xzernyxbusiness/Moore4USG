/* Reading room: the Angola report (pdf.js viewer with search) and the research overview. */
import { $, $$, reduce, clamp, esc, getPdf, PDF_URL, FIGS, SECTIONS, ASKS, RECS, ABSTRACT, REPORTS_PER_YEAR, LENSES, DEMANDS } from "./lib.js";

let roomSec = 'angola', angolaPdf = null;
let zoom = 1, token = 0, pageEls = [], roomInit = false, dem = false;
function setRoom(sec, first){
  roomSec = sec; $$('#rtabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.sec === sec));
  $('#secAngola').classList.toggle('show', sec === 'angola'); $('#secResearch').classList.toggle('show', sec === 'research');
  if (!first) scrollTo(0, 0);
  document.title = (sec === 'angola' ? 'Report on Angola' : 'Sexual assault policy research') + ' | Reading room | Chazlance Moore';
  if (sec === 'angola') loadAngola(); else initResearch();
  if (!roomInit){ roomInit = true; initGlance(); }
}
$('#rtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = '#' + b.dataset.sec; });
function initGlance(){
  $('#stats').innerHTML = FIGS.map((f, i) => `<button class="stat" type="button" data-p="${f.p}"><b>${f.n}</b><span>${f.l}</span><em>Page ${f.p}</em></button>`).join('');
  $('#stats').addEventListener('click', e => { const b = e.target.closest('.stat'); if (b) gotoPage(+b.dataset.p); });
  const acc = (host, list, title) => { host.insertAdjacentHTML('beforeend', list.map((x, i) => `<div class="acc"><button type="button" aria-expanded="false">${esc(x.q.length > 92 ? x.q.slice(0, 89).replace(/\s+\S*$/, '') + '\u2026' : x.q)}</button><div class="ab"><div><p>${esc(x.q)}</p><p><a data-pg="${x.p}">Go to page ${x.p}</a></p></div></div></div>`).join('')); };
  acc($('#asks'), ASKS); acc($('#recs'), RECS);
  $$('#asks .acc button, #recs .acc button').forEach(b => b.addEventListener('click', () => { const a = b.parentElement, o = !a.classList.contains('open'); a.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }));
  $$('#asks [data-pg], #recs [data-pg]').forEach(a => a.addEventListener('click', () => gotoPage(+a.dataset.pg)));
  $('#secChips').innerHTML = SECTIONS.map(s => `<button type="button" data-p="${s.p}">${s.n}</button>`).join('');
  $('#secChips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) gotoPage(+b.dataset.p); });
  // countdown
  const open = new Date(2027, 1, 8), now = new Date(), d = Math.ceil((open - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5), cd = $('#cd');
  if (d > 0){ cd.innerHTML = `${d}<small>days until the session opens</small>`; } else if (d > -17){ cd.innerHTML = `Now<small>the session is under way</small>`; } else { cd.innerHTML = `Held<small>the session has taken place</small>`; }
}
async function loadAngola(){
  if (pageEls.length) return; const my = ++token; const msg = $('#pdfMsg');
  try { angolaPdf = await getPdf(); if (my !== token) return; msg.style.display = 'none'; await layout(my); }
  catch (err){ $('#pdfPages').innerHTML = `<iframe class="rd-frame" title="Report on Angola" src="${PDF_URL}"></iframe>`; msg.style.display = 'block'; msg.textContent = 'The page viewer could not load, so your browser\u2019s own PDF viewer is shown. If nothing appears, use Download PDF.'; }
}
async function layout(my){
  const pdf = angolaPdf, host = $('#pdfPages'), dpr = Math.min(devicePixelRatio || 1, 2), avail = Math.min($('#pdfStage').clientWidth - 2 * parseFloat(getComputedStyle($('#pdfStage')).paddingLeft), 860) * zoom;
  host.innerHTML = ''; pageEls = []; pvp = []; const slots = [];
  for (let i = 1; i <= pdf.numPages; i++){ const page = await pdf.getPage(i); if (my !== token) return; const v1 = page.getViewport({ scale:1 }), s = avail / v1.width; pvp.push(page.getViewport({ scale:s })); const w = document.createElement('div'); w.className = 'pg'; w.dataset.p = i; w.style.width = avail + 'px'; w.style.height = (v1.height * s) + 'px'; const c = document.createElement('canvas'); w.appendChild(c); host.appendChild(w); pageEls.push(w); slots.push({ page, s, c, w }); }
  $('#zVal').textContent = Math.round(zoom * 100) + '%'; updatePageInd();
  for (let k = 0; k < slots.length; k++){ const { page, s, c, w } = slots[k], vp = page.getViewport({ scale:s * dpr }); c.width = vp.width; c.height = vp.height; await page.render({ canvasContext:c.getContext('2d'), viewport:vp }).promise; if (my !== token) return; setTimeout(() => w.classList.add('ready'), reduce ? 0 : Math.min(k, 3) * 120); }
  if (pm.length) applyHL();
}
function gotoPage(n){ const el = pageEls[n - 1]; if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block:'start' }); }
function updatePageInd(){
  if (!pageEls.length) return; let n = 1; const line = innerHeight * .4; pageEls.forEach((p, i) => { if (p.getBoundingClientRect().top < line) n = i + 1; });
  $('#pgInd').textContent = n + ' / ' + pageEls.length;
  let cur = 0; SECTIONS.forEach((s, i) => { if (s.p <= n) cur = i; }); $$('#secChips button').forEach((b, i) => b.classList.toggle('on', i === cur));
}
function setZoom(z){ zoom = clamp(z, .6, 1.6); const my = ++token; pageEls = []; $('#zVal').textContent = Math.round(zoom * 100) + '%'; clearTimeout(setZoom.t); setZoom.t = setTimeout(() => layout(my), 80); }
$('#zIn').addEventListener('click', () => setZoom(zoom + .2)); $('#zOut').addEventListener('click', () => setZoom(zoom - .2));
let rz; addEventListener('resize', () => { if (roomSec !== 'angola' || !angolaPdf) return; clearTimeout(rz); rz = setTimeout(() => { const my = ++token; layout(my); }, 250); });

let resInit = false;
function initResearch(){
  if (resInit) return; resInit = true;
  $('#abstractText').textContent = ABSTRACT;
  // chart
  const svg = $('#chartReports'), W = 640, H = 280, L = 36, B = 40, T = 24, bw = (W - L - 8) / REPORTS_PER_YEAR.length, max = 120, Y = v => T + (H - T - B) * (1 - v / max);
  let s = ''; for (let g = 0; g <= 4; g++){ const v = max * g / 4; s += `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(244,225,228,.14)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; }
  REPORTS_PER_YEAR.forEach(([y, v], i) => { const x = L + i * bw + 8, w = bw - 16, h = H - B - Y(v); s += `<g class="g" data-i="${i}"><rect class="bar" style="--i:${i}" x="${x}" y="${Y(v)}" width="${w}" height="${h}" rx="4" fill="${y === 2022 ? '#F0C9CF' : 'rgba(240,201,207,.36)'}"/><text class="val" x="${x + w / 2}" y="${Y(v) - 7}" text-anchor="middle">${v}</text><text x="${x + w / 2}" y="${H - B + 20}" text-anchor="middle">${y}</text></g>`; });
  svg.innerHTML = s; const cap = $('#chartCap'), base = cap.textContent;
  svg.addEventListener('pointerover', e => { const g = e.target.closest('.g'); if (!g) return; const [y, v] = REPORTS_PER_YEAR[+g.dataset.i]; cap.textContent = `${y}: ${v} reports.${y === 2022 ? ' In 2022, only 6 of the 70 reports were formally pursued.' : ''}`; });
  svg.addEventListener('pointerleave', () => cap.textContent = base);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting){ svg.classList.add('go'); o.disconnect(); } }, { threshold:.3 }).observe(svg);
  // lenses
  $('#lensT').innerHTML = LENSES.map((l, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-i="${i}">${l.t}</button>`).join('');
  $('#lensP').innerHTML = LENSES.map((l, i) => `<div class="lens-p ${i === 0 ? 'show' : ''}" data-i="${i}">${l.b}</div>`).join('');
  $('#lensT').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#lensT button').forEach(x => x.setAttribute('aria-selected', x === b)); $$('.lens-p').forEach(p => p.classList.toggle('show', p.dataset.i === b.dataset.i)); });
  // demands
  $('#dem').innerHTML = DEMANDS.map((d, i) => `<div class="acc ${i === 0 ? 'open' : ''}"><button type="button" aria-expanded="${i === 0}">${d[0]}</button><div class="ab"><div><p>${d[1]}</p></div></div></div>`).join('');
  $$('#dem .acc button').forEach(b => b.addEventListener('click', () => { const a = b.parentElement, o = !a.classList.contains('open'); a.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }));
  // jump chips
  const ids = [['r-question','The question'],['r-why','Why it matters'],['r-approach','Approach'],['r-lenses','Lenses'],['r-case','Case study'],['r-next','Next']];
  $('#jumpR').innerHTML = ids.map(([id, n]) => `<span role="button" tabindex="0" data-id="${id}" style="cursor:pointer">${n}</span>`).join('');
  $('#jumpR').addEventListener('click', e => { const s = e.target.closest('[data-id]'); if (s) document.getElementById(s.dataset.id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
}


/* ---- PDF search ---- */
let ptext = null, pvp = [], pm = [], pcur = -1, pq = '';
async function buildText(){ if (ptext) return ptext; const pdf = await getPdf(); ptext = []; for (let i = 1; i <= pdf.numPages; i++){ const pg = await pdf.getPage(i), ct = await pg.getTextContent(); ptext.push(ct.items.filter(x => x.str && x.str.trim()).map(x => ({ s:x.str, t:x.transform, w:x.width }))); } return ptext; }
function clearHL(){ $$('.pg .hl').forEach(h => h.remove()); }
function applyHL(){
  clearHL(); if (!pm.length || !pvp.length || !ptext) return;
  pm.forEach((m, mi) => { const pgEl = pageEls[m.p - 1], vp = pvp[m.p - 1]; if (!pgEl || !vp) return; const it = ptext[m.p - 1][m.i], tr = pdfjsLib.Util.transform(vp.transform, it.t), fs = Math.hypot(tr[2], tr[3]), W = it.w * vp.scale, len = it.s.length, d = document.createElement('div'); d.className = 'hl' + (mi === pcur ? ' cur' : ''); d.style.left = (tr[4] + W * m.k / len - 1) + 'px'; d.style.width = (W * pq.length / len + 2) + 'px'; d.style.top = (tr[5] - fs * .86) + 'px'; d.style.height = (fs * 1.1) + 'px'; d.dataset.m = mi; pgEl.appendChild(d); });
}
function snippet(m){ const items = ptext[m.p - 1], it = items[m.i], pre = (items[m.i - 1] ? items[m.i - 1].s + ' ' : ''), post = (items[m.i + 1] ? ' ' + items[m.i + 1].s : ''), full = pre + it.s + post, off = pre.length + m.k, a = Math.max(0, off - 48), b = Math.min(full.length, off + pq.length + 70); return (a ? '\u2026' : '') + esc(full.slice(a, off)) + '<mark>' + esc(full.slice(off, off + pq.length)) + '</mark>' + esc(full.slice(off + pq.length, b)) + (b < full.length ? '\u2026' : ''); }
async function runSearch(q){
  pq = q; const res = $('#sres'), cnt = $('#pdfCnt'); pm = []; pcur = -1;
  if (q.length < 2){ res.hidden = true; cnt.textContent = ''; clearHL(); return; }
  cnt.textContent = '\u2026'; const T = await buildText(); if (q !== pq) return; const ql = q.toLowerCase();
  T.forEach((items, pi) => items.forEach((it, ii) => { const s = it.s.toLowerCase(); let from = 0, k; while ((k = s.indexOf(ql, from)) >= 0){ pm.push({ p:pi + 1, i:ii, k }); from = k + ql.length; } }));
  cnt.textContent = pm.length ? `${pm.length} match${pm.length === 1 ? '' : 'es'}` : 'no matches';
  res.hidden = false; res.innerHTML = pm.length ? pm.slice(0, 40).map((m, i) => `<button type="button" data-m="${i}"><b>p. ${m.p}</b><span>${snippet(m)}</span></button>`).join('') + (pm.length > 40 ? `<div class="none">Showing the first 40 of ${pm.length}.</div>` : '') : '<div class="none">No matches in the report text.</div>';
  applyHL();
}
function goMatch(i){ if (!pm.length) return; pcur = (i + pm.length) % pm.length; applyHL(); const el = $(`.pg .hl[data-m="${pcur}"]`); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block:'center' }); $$('#sres button').forEach(b => b.classList.toggle('on', +b.dataset.m === pcur)); }
(function(){
  const inp = $('#pdfq'); let t = 0;
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => runSearch(inp.value.trim()), 160); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); if (!pm.length) runSearch(inp.value.trim()); else goMatch(e.shiftKey ? pcur - 1 : pcur + 1); } });
  inp.addEventListener('focus', () => { if (pm.length) $('#sres').hidden = false; });
  $('#sres').addEventListener('click', e => { const b = e.target.closest('button'); if (b){ goMatch(+b.dataset.m); $('#sres').hidden = true; } });
  document.addEventListener('click', e => { if (!e.target.closest('.psearch')) $('#sres').hidden = true; });
})();


addEventListener('scroll', updatePageInd, { passive:true });
function secFromHash(){ return location.hash === '#research' ? 'research' : 'angola'; }
addEventListener('hashchange', () => setRoom(secFromHash()));
setRoom(secFromHash(), true);
if (new URLSearchParams(location.search).has('search')) setTimeout(() => { const q = $('#pdfq'); q && q.focus(); }, 1200);
