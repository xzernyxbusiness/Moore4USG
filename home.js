/* Portfolio home: typed code card, project tabs, timeline, graph of the work. */
import { $, $$, reduce, fine, clamp, esc, getPdf } from "./lib.js";
import { go } from "./site.js";

function placeProjInd(){ const b = $('#ptabs [aria-selected="true"]'), i = $('#pind'); if (b && i){ i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; } }
function setProject(id){ $$('#ptabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.p === id)); $$('.pp').forEach(p => p.classList.toggle('show', p.dataset.pp === id)); placeProjInd(); if (id === 'courts') setTimeout(() => $('#gantt').classList.add('in'), 120); }
$('#ptabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setProject(b.dataset.p); });
(function(){
  const t = $('#gtoday'), now = new Date(), mi = (now.getFullYear() - 2026) * 12 + now.getMonth() - 10;
  if (mi >= 0 && mi < 8){ const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); t.style.display = 'block'; t.style.left = (((mi + (now.getDate() - 1) / dim) / 8) * 100) + '%'; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold:.4 });
  $$('.fc').forEach(f => io.observe(f)); io.observe($('#gantt'));
  document.fonts && document.fonts.ready.then(placeProjInd); setTimeout(placeProjInd, 200);
})();

/* thumbnail of the report on home */
(async function(){
  const io = new IntersectionObserver(async (es, o) => { if (!es[0].isIntersecting) return; o.disconnect();
    try { const pdf = await getPdf(), page = await pdf.getPage(1), vp0 = page.getViewport({ scale:1 }), vp = page.getViewport({ scale:420 / vp0.width }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await page.render({ canvasContext:c.getContext('2d'), viewport:vp }).promise; $('#thAngola').appendChild(c); } catch (err) { $('#thAngola').style.background = 'var(--m2)'; } }, { rootMargin:'400px' });
  io.observe($('#thAngola'));
})();


function openProject(id){ setProject(id); $('#projects').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
document.addEventListener('click', e => { const pj = e.target.closest('[data-proj]'); if (pj){ openProject(pj.dataset.proj); } });
addEventListener('resize', placeProjInd);
function fromHash(){ const m = /^#projects:(angola|research|courts)$/.exec(location.hash); if (m){ setProject(m[1]); setTimeout(() => $('#projects').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 60); } }
addEventListener('hashchange', fromHash); fromHash();

/* ---- typed code card ---- */
(function(){
  const pre = $('#codePre'); if (!pre) return;
  const L = ['<span class="c">// profile.ts</span>', '<span class="k">export const</span> <span class="v">chazlance</span> = {', '  school: <span class="s">"University of Chicago"</span>,', '  major: [<span class="s">"Political Science"</span>, <span class="s">"Economics"</span>],', '  focus: [', '    <span class="s">"Institutional Accountability"</span>,', '    <span class="s">"Protecting Human Rights"</span>,', '    <span class="s">"Upholding the Law"</span>,', '  ],', '};'];
  const html = L.map(l => `<span class="ln">${l}</span>`).join(''), tok = html.match(/<[^>]+>|[\s\S]/g);
  if (reduce){ pre.innerHTML = html; return; }
  let i = 0; const caret = '<i class="caret"></i>';
  pre.innerHTML = caret;
  setTimeout(function step(){ i = Math.min(tok.length, i + 3); pre.innerHTML = tok.slice(0, i).join('') + caret; if (i < tok.length) requestAnimationFrame(() => setTimeout(step, 14)); }, 900);
})();

/* ---- graph of the work ---- */
const GN = [
  { id:'acc', l:'Institutional Accountability', t:'focus', d:'How institutions make rules, enforce them, and answer for the results.' },
  { id:'hr', l:'Protecting Human Rights', t:'focus', d:'Documenting where rights fall short in practice, and what governments can do about it.' },
  { id:'law', l:'Upholding the Law', t:'focus', d:'Court watching, legal compliance, and procedural fairness.' },
  { id:'angola', l:'Angola report', t:'project', d:'Report to the UN Committee on Economic, Social and Cultural Rights on work, water and sanitation, and assistive aids for persons with disabilities.', a:() => openProject('angola'), al:'Open project' },
  { id:'res', l:'Campus policy research', t:'project', d:'Independent research on how effective sexual assault policy is made at the University of Chicago.', a:() => openProject('research'), al:'Open project' },
  { id:'mis', l:'Misdemeanor Courts Project', t:'project', d:'Reimagining misdemeanor courts with pre-charge deflection and community-based conflict resolution hubs.', a:() => openProject('courts'), al:'Open project' },
  { id:'bld', l:'Building Court Project', t:'project', d:'Court observation and interviews to improve how Building Court works for tenants.', a:() => openProject('courts'), al:'Open project' },
  { id:'sg', l:'Student Government', t:'project', d:'Resolutions, an initiative tracker, reports, and a place to ask questions.', a:() => go('/usg/'), al:'Enter Student Government' },
  { id:'a6', l:'ICESCR Art. 6', t:'law', d:'The right to work.' },
  { id:'a11', l:'ICESCR Art. 11', t:'law', d:'The right to an adequate standard of living.' },
  { id:'a12', l:'ICESCR Art. 12', t:'law', d:'The right to the highest attainable standard of physical and mental health.' },
  { id:'t9', l:'Title IX', t:'law', d:'The 1972 federal civil rights law prohibiting sex-based discrimination in education programs and activities.' },
  { id:'clery', l:'Clery Act', t:'law', d:'The 1990 federal law requiring colleges to disclose campus crime statistics and safety policies.' },
  { id:'ferpa', l:'FERPA', t:'law', d:'The federal law protecting the privacy of student education records.' },
  { id:'ilcs', l:'110 ILCS 155', t:'law', d:'Illinois law requiring universities to define consent, provide protective measures, expand reporting options, and report annually.' },
  { id:'proc', l:'Procedural fairness', t:'law', d:'Impartial decision-makers, an equal opportunity to be heard, defined evidentiary standards, and access to appeals.' },
  { id:'cescr', l:'UN CESCR', t:'org', d:'The UN Committee on Economic, Social and Cultural Rights, which reviews Angola at its 81st session in February 2027.' },
  { id:'aa', l:'AccessibilityAtlas', t:'org', d:'A non-profit organization of young persons advancing disability rights throughout the world.' },
  { id:'apple', l:'Chicago Appleseed', t:'org', d:'The organization behind both Fair Courts in Chicago projects.' },
  { id:'sgfc', l:'Student Gov. Finance Committee', t:'org', d:'The Student Government Finance Committee (SGFC), where I serve as a member.' },
  { id:'hawc', l:'Health and Wellness Committee', t:'org', d:'The Health and Wellness Committee (HAWC), where I serve as a member.' },
  { id:'cc', l:'College Council', t:'org', d:'The legislative, voting body of the University of Chicago\u2019s Undergraduate Student Government.' },
  { id:'lcbh', l:'Law Center for Better Housing', t:'org', d:'A collaborator on the Building Court Project.' },
  { id:'uplc', l:'Uptown People\u2019s Law Center', t:'org', d:'A collaborator on the Building Court Project.' }
];
const GE = [['acc','res'],['acc','sg'],['acc','mis'],['acc','bld'],['hr','angola'],['law','mis'],['law','bld'],['law','res'],['angola','cescr'],['angola','aa'],['angola','a6'],['angola','a11'],['angola','a12'],['res','t9'],['res','clery'],['res','ferpa'],['res','ilcs'],['res','proc'],['res','cc'],['sg','cc'],['sg','sgfc'],['sg','hawc'],['mis','apple'],['bld','apple'],['bld','lcbh'],['bld','uplc']];
(function(){
  const cv = $('#gc'); if (!cv) return; const g = cv.getContext('2d'), info = $('#ginfo');
  const TYPES = { focus:{ n:'Focus', c:'#F0C9CF', r:17 }, project:{ n:'Project', c:'#FFFFFF', r:12 }, law:{ n:'Law and standards', c:'#F4D58D', r:7 }, org:{ n:'Organizations', c:'#E39AA8', r:8 } };
  const nodes = GN.map(n => ({ ...n, x:0, y:0, vx:0, vy:0, r:TYPES[n.t].r })), idx = Object.fromEntries(nodes.map((n, i) => [n.id, i])), edges = GE.map(([a, b]) => ({ a:idx[a], b:idx[b] }));
  const adj = nodes.map(() => new Set()); edges.forEach(e => { adj[e.a].add(e.b); adj[e.b].add(e.a); });
  const show = { focus:true, project:true, law:true, org:true };
  let W = 0, H = 0, dpr = 1, hover = -1, sel = -1, dragN = -1, alpha = 1, vis = false, raf = 0, moved = 0, down = null, placed = false;
  $('#gleg').innerHTML = Object.entries(TYPES).map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="true"><i style="background:${t.c}"></i>${t.n}</button>`).join('');
  $('#gleg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; show[b.dataset.k] = !show[b.dataset.k]; b.setAttribute('aria-pressed', show[b.dataset.k]); alpha = .6; });
  function size(){ const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!placed && W){ place(); placed = true; } }
  function place(){
    const cx = W / 2, cy = H / 2, narrow = W < 640;
    const ring = (list, rx, ry, off) => list.forEach((n, i) => { const a = off + i / list.length * Math.PI * 2; n.x = cx + Math.cos(a) * rx; n.y = cy + 14 + Math.sin(a) * ry; });
    ring(nodes.filter(n => n.t === 'focus'), W * (narrow ? .14 : .12), H * .15, -Math.PI / 2);
    ring(nodes.filter(n => n.t === 'project'), W * (narrow ? .26 : .27), H * .27, -Math.PI / 5);
    ring(nodes.filter(n => n.t === 'law'), W * (narrow ? .34 : .40), H * .38, .35);
    ring(nodes.filter(n => n.t === 'org'), W * (narrow ? .38 : .43), H * .41, 1.2);
    if (reduce){ for (let i = 0; i < 500; i++) step(); }
  }
  function step(){
    const k = Math.max(.7, Math.min(W / 900, H / 520)), cx = W / 2, cy = H / 2 + 12;
    for (let i = 0; i < nodes.length; i++){
      const a = nodes[i]; if (!show[a.t]) continue;
      for (let j = i + 1; j < nodes.length; j++){ const b = nodes[j]; if (!show[b.t]) continue; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 80; const f = 16000 * k * k / d2, d = Math.sqrt(d2); dx /= d; dy /= d; const near = 78 * k - d, ex = near > 0 ? near * .09 : 0; a.vx += dx * (f + ex); a.vy += dy * (f + ex); b.vx -= dx * (f + ex); b.vy -= dy * (f + ex); }
    }
    edges.forEach(e => { const a = nodes[e.a], b = nodes[e.b]; if (!show[a.t] || !show[b.t]) return; const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, rest = ((a.t === 'focus' || b.t === 'focus') ? 210 : 130) * k, f = (d - rest) * .012; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; });
    nodes.forEach((n, i) => { if (!show[n.t] || i === dragN) return; const gm = n.t === 'focus' ? 3.4 : n.t === 'project' ? 1.7 : 1; n.vx += (cx - n.x) * .0006 * gm; n.vy += (cy - n.y) * .0024 * gm; n.vx *= .84; n.vy *= .84; n.x = Math.max(30, Math.min(W - 30, n.x + n.vx * alpha)); n.y = Math.max(58, Math.min(H - 26, n.y + n.vy * alpha)); });
    alpha = Math.max(alpha * .993, .12);
  }
  function active(){ return sel >= 0 ? sel : hover; }
  function draw(){
    g.clearRect(0, 0, W, H); const act = active(), narrow = W < 640;
    edges.forEach(e => { const a = nodes[e.a], b = nodes[e.b]; if (!show[a.t] || !show[b.t]) return; const hot = act >= 0 && (e.a === act || e.b === act); g.strokeStyle = hot ? 'rgba(240,201,207,.9)' : act >= 0 ? 'rgba(240,201,207,.07)' : 'rgba(240,201,207,.2)'; g.lineWidth = hot ? 1.8 : 1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
    nodes.forEach((n, i) => {
      if (!show[n.t]) return; const t = TYPES[n.t], near = act < 0 || i === act || adj[act].has(i), isAct = i === act; g.globalAlpha = near ? 1 : .22;
      if (isAct){ g.beginPath(); g.arc(n.x, n.y, n.r + 7, 0, 6.283); g.fillStyle = 'rgba(240,201,207,.18)'; g.fill(); }
      g.beginPath();
      if (n.t === 'law'){ g.save(); g.translate(n.x, n.y); g.rotate(Math.PI / 4); g.rect(-n.r * .8, -n.r * .8, n.r * 1.6, n.r * 1.6); g.restore(); } else g.arc(n.x, n.y, n.r, 0, 6.283);
      g.fillStyle = n.t === 'project' ? '#3A0A16' : t.c; g.fill(); if (n.t === 'project'){ g.lineWidth = 3; g.strokeStyle = t.c; g.stroke(); }
      const label = n.t === 'focus' || n.t === 'project' || (!narrow && true) || near && act >= 0;
      if (label){
        g.font = n.t === 'focus' ? `500 ${narrow ? 14 : 17}px Newsreader, Georgia, serif` : n.t === 'project' ? `500 ${narrow ? 12.5 : 15}px Newsreader, Georgia, serif` : `500 ${narrow ? 9.5 : 11}px 'JetBrains Mono', monospace`;
        g.fillStyle = n.t === 'law' ? '#F4D58D' : n.t === 'org' ? '#F3BCC6' : '#F8EEF0'; g.textBaseline = 'middle';
        const right = n.x < W * (narrow ? .5 : .72), tx = right ? n.x + n.r + 8 : n.x - n.r - 8; g.textAlign = right ? 'left' : 'right'; g.fillText(n.l, tx, n.y);
      }
      g.globalAlpha = 1;
    });
  }
  function infoUpdate(){
    const a = active();
    if (a < 0){ info.innerHTML = '<div><span class="tp">graph</span><h4>Hover a node, or drag it.</h4><p>Lines connect each focus to the projects that serve it, and each project to the laws, standards, and organizations behind it.</p></div>'; return; }
    const n = nodes[a], con = [...adj[a]].map(i => nodes[i]);
    info.innerHTML = `<div><span class="tp">${TYPES[n.t].n.toLowerCase()} \u00b7 ${con.length} connection${con.length === 1 ? '' : 's'}</span><h4>${n.l}</h4><p>${n.d}</p><div class="con">${con.map(c => `<button type="button" data-id="${c.id}">${c.l}</button>`).join('')}</div></div>${n.a ? `<div><button class="btn solid sm" type="button" id="gAct">${n.al}</button></div>` : ''}`;
  }
  let lastAct = -2; function loop(){ raf = 0; if (!vis) return; step(); draw(); const a = active(); if (a !== lastAct){ lastAct = a; infoUpdate(); } raf = requestAnimationFrame(loop); }
  function start(){ if (!raf && !reduce) raf = requestAnimationFrame(loop); }
  function at(e){ const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 1e9; nodes.forEach((n, i) => { if (!show[n.t]) return; const d = Math.hypot(n.x - x, n.y - y); if (d < n.r + 14 && d < bd){ bd = d; best = i; } }); return { i:best, x, y }; }
  cv.addEventListener('pointermove', e => { const p = at(e); if (dragN >= 0){ moved += Math.abs(e.movementX) + Math.abs(e.movementY); nodes[dragN].x = p.x; nodes[dragN].y = p.y; nodes[dragN].vx = nodes[dragN].vy = 0; alpha = .8; } else { hover = p.i; cv.style.cursor = p.i >= 0 ? 'pointer' : 'grab'; } if (reduce){ draw(); const a = active(); if (a !== lastAct){ lastAct = a; infoUpdate(); } } });
  cv.addEventListener('pointerdown', e => { const p = at(e); if (p.i >= 0){ dragN = p.i; moved = 0; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); } });
  const up = () => { if (dragN >= 0){ if (moved < 5) sel = sel === dragN ? -1 : dragN; dragN = -1; cv.classList.remove('drag'); alpha = .8; if (reduce){ draw(); lastAct = -2; infoUpdate(); } } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { hover = -1; });
  info.addEventListener('click', e => { const b = e.target.closest('.con button'); if (b){ sel = idx[b.dataset.id]; lastAct = -2; infoUpdate(); } if (e.target.closest('#gAct')){ const a = active(); nodes[a].a(); } });
  new ResizeObserver(() => { size(); if (reduce) draw(); }).observe(cv);
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis){ if (reduce){ draw(); infoUpdate(); } else start(); } }, { threshold:.05 }).observe(cv);
  size(); infoUpdate();
})();


/* ---- hero parallax and the floating Student Government button ---- */
(function(){
  const ph = $('#photo img'), fl = $('#sgFloat'), vv = id => { const el = document.getElementById(id); if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  function onScroll(){
    if (ph && scrollY < innerHeight * 1.2 && !reduce) ph.style.setProperty('--py', (scrollY * .06).toFixed(1) + 'px');
    if (fl) fl.classList.toggle('show', scrollY > innerHeight * .9 && !(vv('sg-band') || vv('graph')));
  }
  addEventListener('scroll', onScroll, { passive:true }); onScroll();
})();
