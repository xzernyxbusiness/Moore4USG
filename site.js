/* Shared shell for every page: navigation, footer, page-transition curtain,
   command palette, terminal, keyboard shortcuts, and status bar. */
import { $, $$, reduce, fine, clamp, esc, MOD, dlJSON, ABSTRACT, PDF_URL } from "./lib.js";

const SECTION = document.body.dataset.section || "home";   // home | room | usg
const NAVKEY = document.body.dataset.nav || "";
const EMAIL = "moorecj@uchicago.edu", IG = "https://www.instagram.com/moore4usg/";
const LABEL = { home: "Portfolio", room: "Reading room", usg: "Student Government" };

export const sectionOf = p => {
  p = p.replace(/index\.html$/, "");
  return p.startsWith("/reading-room") ? "room" : p.startsWith("/usg") ? "usg" : p === "/" ? "home" : "other";
};

/* ============ page-transition curtain ============ */
let curtain = null, busy = false;
function ensureCurtain() {
  if (curtain) return curtain;
  curtain = document.createElement("div"); curtain.id = "curtain"; curtain.setAttribute("aria-hidden", "true");
  curtain.innerHTML = '<span id="curLabel"></span>'; document.body.appendChild(curtain); return curtain;
}
export function go(url, from) {
  const u = new URL(url, location.href);
  if (u.origin !== location.origin) { location.href = u.href; return; }
  const to = sectionOf(u.pathname), cur = sectionOf(location.pathname);
  if (reduce || busy || to === cur || to === "other") { location.href = u.href; return; }
  busy = true;
  const c = ensureCurtain(), r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
  const cx = r ? r.left + r.width / 2 : innerWidth / 2, cy = r ? r.top + r.height / 2 : innerHeight / 2, R = Math.hypot(innerWidth, innerHeight);
  $("#curLabel").textContent = LABEL[to];
  c.classList.add("on"); c.style.transition = "none"; c.style.clipPath = `circle(0px at ${cx}px ${cy}px)`; void c.offsetWidth;
  c.style.transition = "clip-path .8s cubic-bezier(.7,0,.2,1)"; c.style.clipPath = `circle(${R}px at ${cx}px ${cy}px)`;
  setTimeout(() => { try { sessionStorage.setItem("curtain", LABEL[to]); } catch (e) {} location.href = u.href; }, 820);
}
(function arrive() {
  let label = null;
  try { label = sessionStorage.getItem("curtain"); sessionStorage.removeItem("curtain"); } catch (e) {}
  if (!label) { document.documentElement.classList.remove("curtain-in"); return; }
  const c = ensureCurtain(); $("#curLabel").textContent = label;
  c.classList.add("on", "label"); c.style.transition = "none"; c.style.clipPath = "circle(150vmax at 50% 50%)";
  document.documentElement.classList.remove("curtain-in");
  setTimeout(() => { c.style.transition = "clip-path .95s cubic-bezier(.7,0,.2,1)"; c.style.clipPath = "circle(0px at 50% 50%)"; setTimeout(() => c.classList.remove("on", "label"), 980); }, 480);
})();
addEventListener("pageshow", e => { if (e.persisted && curtain) { curtain.classList.remove("on", "label"); busy = false; } });
document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a[href]"); if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
  const to = sectionOf(u.pathname), cur = sectionOf(location.pathname);
  if (to !== cur && to !== "other" && !/\.pdf$/i.test(u.pathname)) { e.preventDefault(); go(u.href, a); }
});

/* ============ header + footer ============ */
const NAVS = {
  home: [["Focus", "/#focus"], ["Projects", "/#projects"], ["Student Government", "/usg/"], ["Reading room", "/reading-room/"], ["About", "/#about"]],
  room: [["Portfolio", "/"], ["Projects", "/#projects"], ["Student Government", "/usg/"]],
  usg: [["Home", "/usg/", "home"], ["Policy", "/usg/resolutions/", "policy"], ["Tracker", "/usg/tracker/", "tracker"], ["Reports", "/usg/reports/", "reports"], ["Ask", "/usg/ask/", "ask"], ["About", "/usg/about/", "about"]]
};
function chrome() {
  const top = $("#topbar");
  if (top) {
    const items = NAVS[SECTION] || [];
    const tools = `<button class="ibtn" type="button" data-act="palette" aria-label="Search and commands"><span class="lbl">Search</span><kbd>${MOD} K</kbd></button><button class="ibtn" type="button" data-act="terminal" aria-label="Open terminal">&gt;_</button>`;
    const cta = SECTION === "usg" ? '<a class="btn solid sm" href="/">Back to portfolio</a>' : '<a class="btn solid sm" href="/usg/">Student Government</a>';
    top.innerHTML = `<a class="brand" href="${SECTION === "usg" ? "/usg/" : "/"}"><b>Chazlance Moore</b>${SECTION === "usg" ? "<i>Student Government</i>" : ""}</a>
      <nav class="links" id="nav" aria-label="Main">${items.map(([n, h, k]) => `<a href="${h}" ${k ? `data-key="${k}"` : ""} ${k && k === NAVKEY ? 'aria-current="page" class="on"' : ""}>${n}</a>`).join("")}<i class="ind" id="ind"></i></nav>
      <div class="top-r">${tools}${cta}</div><i class="prog" id="prog"></i>`;
    placeInd();
  }
  const foot = $("#sitefoot");
  if (foot) foot.innerHTML = `<div class="wrap"><p>Personal website of Chazlance Moore. This is not an official University of Chicago website, and the views expressed are my own.</p>
    <p class="flinks"><a href="mailto:${EMAIL}">${EMAIL}</a>  |  <a href="${IG}" target="_blank" rel="noopener">@moore4usg on Instagram</a>  |  <a href="/usg/admin/">Team login</a></p>
    <p class="built">Built by hand in HTML, CSS, and JavaScript, with no framework and no tracking. Press <kbd>?</kbd> for keyboard shortcuts.</p></div>`;
}
function placeInd() {
  const ind = $("#ind"), a = $("#nav a.on"); if (!ind) return;
  if (!a) { ind.style.width = "0"; return; }
  ind.style.width = a.offsetWidth + "px"; ind.style.transform = `translateX(${a.offsetLeft}px)`;
}
function spy() {
  if (SECTION !== "home" || sectionOf(location.pathname) !== "home") return;
  const links = $$("#nav a"); let cur = "";
  ["focus", "projects", "about"].forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * .4) cur = id; });
  links.forEach(a => { const on = cur && a.getAttribute("href") === "/#" + cur; a.classList.toggle("on", on); });
  placeInd();
}
function status() {
  const p = $("#stPath"); if (p) p.textContent = "~" + location.pathname.replace(/index\.html$/, "").replace(/\/$/, "") + (location.hash || "");
  const max = document.documentElement.scrollHeight - innerHeight, pc = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
  const s = $("#stScroll"); if (s) s.textContent = Math.round(pc * 100) + "%";
  const bar = $("#prog"); if (bar) bar.style.transform = `scaleX(${pc})`;
}
addEventListener("scroll", () => { spy(); status(); }, { passive: true });
addEventListener("resize", placeInd); addEventListener("hashchange", status);

/* ============ overlays (palette, terminal, keys, status bar) ============ */
const ov = document.createElement("div");
ov.innerHTML = `<div class="pal" id="pal" aria-hidden="true"><div class="pal-box" role="dialog" aria-modal="true" aria-label="Command palette"><div class="pal-in"><span>&gt;</span><input id="palIn" type="text" placeholder="Search pages, projects, resolutions, or run a command" autocomplete="off" spellcheck="false" aria-controls="palList"></div><ul id="palList" role="listbox"></ul><div class="foot"><span>&uarr;&darr; move</span><span>Enter open</span><span>Esc close</span></div></div></div>
<div id="term" aria-hidden="true" role="dialog" aria-label="Terminal"><div class="term-h"><span>chazlance@portfolio: ~</span><button id="termClose" type="button">close (Esc)</button></div><div id="termOut" aria-live="polite"></div><div class="term-in"><span>chazlance@portfolio:~$</span><input id="termIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command"></div></div>
<div class="keys" id="keys" aria-hidden="true"><div class="keys-box" role="dialog" aria-label="Keyboard shortcuts"><h3>Keyboard shortcuts</h3>
<div><span><kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>&#8984;</kbd> <kbd>K</kbd></span>Command palette</div><div><span><kbd>\`</kbd></span>Open the terminal</div><div><span><kbd>/</kbd></span>Search the report (reading room) or open the palette</div><div><span><kbd>g</kbd> then <kbd>h</kbd></span>Portfolio home</div><div><span><kbd>g</kbd> then <kbd>r</kbd></span>Reading room</div><div><span><kbd>g</kbd> then <kbd>u</kbd></span>Student Government</div><div><span><kbd>g</kbd> then <kbd>p</kbd> or <kbd>t</kbd></span>Resolutions or Tracker</div><div><span><kbd>Esc</kbd></span>Close anything open</div></div></div>
<div id="status" role="contentinfo"><span id="stPath">~</span><span class="sp"></span><span>scroll <b id="stScroll">0%</b></span><button type="button" data-act="palette"><b>${MOD} K</b> commands</button><button type="button" data-act="terminal"><b>\`</b> terminal</button><button type="button" data-act="keys"><b>?</b> shortcuts</button></div>`;
while (ov.firstChild) document.body.appendChild(ov.firstChild);

/* ---- command palette ---- */
const pal = { el: $("#pal"), inp: $("#palIn"), list: $("#palList"), sel: 0, items: [], shown: [], dyn: null };
const STATIC = [
  ["Go to", "Portfolio home", "/", "g h"], ["Go to", "Focus", "/#focus"], ["Go to", "How the work connects (graph)", "/#graph"], ["Go to", "Projects", "/#projects"], ["Go to", "About", "/#about"],
  ["Go to", "Reading room", "/reading-room/", "g r"], ["Document", "Read the Angola report", "/reading-room/#angola"], ["Document", "Search inside the Angola report", "/reading-room/?search=1#angola", "/"], ["Document", "Research overview and abstract", "/reading-room/#research"],
  ["Project", "Human rights report on Angola", "/#projects:angola"], ["Project", "Independent research: campus sexual assault policy", "/#projects:research"], ["Project", "Fair Courts in Chicago", "/#projects:courts"], ["Project", "Misdemeanor Courts Project", "/#projects:courts"], ["Project", "Building Court Project", "/#projects:courts"],
  ["Go to", "Student Government home", "/usg/", "g u"], ["Go to", "Resolutions", "/usg/resolutions/", "g p"], ["Go to", "Articles", "/usg/articles/"], ["Go to", "Tracker", "/usg/tracker/", "g t"], ["Go to", "Reports", "/usg/reports/"], ["Go to", "Ask a question", "/usg/ask/"], ["Go to", "About the office", "/usg/about/"], ["Go to", "Platform", "/usg/about/platform/"], ["Go to", "Get involved", "/usg/about/#get-involved"], ["Go to", "Committees (SGFC and HAWC)", "/usg/#committees"], ["Go to", "Team login", "/usg/admin/"]
];
function fuzzy(q, s) { q = q.toLowerCase(); const t = s.toLowerCase(); const x = t.indexOf(q); if (x >= 0) return { score: 100 - x * .1 - t.length * .02 + (x === 0 || " -/".includes(t[x - 1]) ? 10 : 0), hit: [...Array(q.length).keys()].map(k => x + k) }; let i = 0, score = 0, last = -2; const hit = []; for (let j = 0; j < t.length && i < q.length; j++) { if (t[j] === q[i]) { hit.push(j); score += j === last + 1 ? 5 : 1; if (j === 0 || " -/".includes(t[j - 1])) score += 3; last = j; i++; } } return i === q.length ? { score: score - t.length * .02, hit } : null; }
function palItems() {
  const I = STATIC.map(([grp, name, url, key]) => ({ grp, name, key: key || "", run: () => go(url) }));
  I.push({ grp: "Action", name: "Download the Angola report (PDF)", key: "", run: () => { const a = document.createElement("a"); a.href = PDF_URL; a.download = ""; document.body.appendChild(a); a.click(); a.remove(); } });
  I.push({ grp: "Action", name: "Open the terminal", key: "`", run: () => termToggle(true) });
  I.push({ grp: "Action", name: "Download Student Government open data (JSON)", key: "", run: () => dlData() });
  I.push({ grp: "Action", name: "Keyboard shortcuts", key: "?", run: () => keysToggle(true) });
  if (pal.dyn) I.push(...pal.dyn);
  return I;
}
async function loadDyn() {
  if (pal.dyn) return; pal.dyn = [];
  try {
    const { fetchPosts, fetchTracker, configured } = await import("./data.js"); if (!configured) return;
    const [posts, items] = await Promise.all([fetchPosts(), fetchTracker()]);
    const G = { legislation: "Resolution", article: "Article", report: "Report", update: "Update" };
    pal.dyn = [...posts.map(p => ({ grp: G[p.type] || "Post", name: p.title, key: "", run: () => go("/usg/post/?id=" + encodeURIComponent(p.id)) })),
      ...items.map(i => ({ grp: "Tracker", name: i.title, key: "", run: () => go("/usg/tracker/") }))];
    if (pal.el.classList.contains("open")) { pal.items = palItems(); palRender(); }
  } catch (e) { /* offline or not configured */ }
}
function palRender() {
  const q = pal.inp.value.trim();
  pal.shown = (q ? pal.items.map(it => { const m = fuzzy(q, it.name + " " + it.grp); return m ? { it, m } : null; }).filter(Boolean).sort((a, b) => b.m.score - a.m.score) : pal.items.map(it => ({ it, m: null }))).slice(0, 40);
  pal.sel = Math.min(pal.sel, Math.max(0, pal.shown.length - 1));
  const hl = (name, m) => { if (!m) return esc(name); const set = new Set(m.hit); return [...name].map((c, i) => set.has(i) ? `<mark>${esc(c)}</mark>` : esc(c)).join(""); };
  pal.list.innerHTML = pal.shown.length ? pal.shown.map(({ it, m }, i) => `<li role="option" data-i="${i}" aria-selected="${i === pal.sel}"><span class="g">${it.grp}</span><span>${hl(it.name, m)}</span><span class="k">${it.key}</span></li>`).join("") : '<li class="none">Nothing matches. Try a project, a resolution, or a page name.</li>';
  const s = $('[aria-selected="true"]', pal.list); s && s.scrollIntoView({ block: "nearest" });
}
function palToggle(o) {
  const open = o === undefined ? !pal.el.classList.contains("open") : o;
  if (open) { closeAll(true); pal.items = palItems(); pal.sel = 0; pal.inp.value = ""; palRender(); pal.el.classList.add("open"); pal.el.setAttribute("aria-hidden", "false"); setTimeout(() => pal.inp.focus(), 30); loadDyn(); }
  else { pal.el.classList.remove("open"); pal.el.setAttribute("aria-hidden", "true"); }
}
function palRun(i) { const s = pal.shown[i]; if (!s) return; palToggle(false); setTimeout(s.it.run, 80); }
pal.inp.addEventListener("input", () => { pal.sel = 0; palRender(); });
pal.inp.addEventListener("keydown", e => {
  if (e.key === "ArrowDown") { e.preventDefault(); pal.sel = Math.min(pal.sel + 1, pal.shown.length - 1); palRender(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); pal.sel = Math.max(pal.sel - 1, 0); palRender(); }
  else if (e.key === "Enter") { e.preventDefault(); palRun(pal.sel); }
});
pal.list.addEventListener("click", e => { const li = e.target.closest("li[data-i]"); if (li) palRun(+li.dataset.i); });
pal.el.addEventListener("click", e => { if (e.target === pal.el) palToggle(false); });

/* ---- keys overlay ---- */
const keysEl = $("#keys");
function keysToggle(o) { const open = o === undefined ? !keysEl.classList.contains("open") : o; if (open) closeAll(true); keysEl.classList.toggle("open", open); keysEl.setAttribute("aria-hidden", String(!open)); }
keysEl.addEventListener("click", e => { if (e.target === keysEl) keysToggle(false); });
function closeAll(keep) { palToggle(false); termToggle(false); keysEl.classList.remove("open"); if (!keep) { const r = $("#sres"); if (r) r.hidden = true; } }

/* ---- open data download (live from Firestore) ---- */
async function dlData() {
  try {
    const { fetchPosts, fetchTracker } = await import("./data.js");
    const [items, posts] = await Promise.all([fetchTracker(), fetchPosts()]);
    dlJSON("chazlance-usg-open-data.json", { generated: new Date().toISOString().slice(0, 10), tracker: items.map(i => ({ id: i.id, pillar: i.pillar, title: i.title, status: i.status, progress: i.progress || 0, target: i.target || null, note: i.note || "" })), posts: posts.map(p => ({ id: p.id, type: p.type, title: p.title, date: p.date, status: p.status || null, summary: p.summary || "", url: "https://chazlance.com/usg/post/?id=" + p.id })) });
  } catch (e) { termPrint("Could not load the data.", "dim"); }
}

/* ---- terminal ---- */
const term = { el: $("#term"), out: $("#termOut"), inp: $("#termIn"), hist: [], hi: 0, greeted: false };
const CMDS = ["help", "whoami", "focus", "projects", "open", "cat", "usg", "committees", "resolutions", "tracker", "json", "date", "clear", "exit"];
const OPENS = { angola: "/reading-room/#angola", report: "/reading-room/#angola", research: "/reading-room/#research", room: "/reading-room/", courts: "/#projects:courts", usg: "/usg/", resolutions: "/usg/resolutions/", tracker: "/usg/tracker/", reports: "/usg/reports/", articles: "/usg/articles/", ask: "/usg/ask/", about: "/usg/about/", platform: "/usg/about/platform/", graph: "/#graph", focus: "/#focus", home: "/", admin: "/usg/admin/" };
function termPrint(html, cls) { const d = document.createElement("div"); if (cls) d.className = cls; d.innerHTML = html; term.out.appendChild(d); term.out.scrollTop = term.out.scrollHeight; }
const c = (cmd, label) => `<span class="cmd" data-c="${cmd}">${label || cmd}</span>`;
function termToggle(o) {
  const open = o === undefined ? !term.el.classList.contains("open") : o;
  if (open) { palToggle(false); keysToggle(false); }
  term.el.classList.toggle("open", open); term.el.setAttribute("aria-hidden", String(!open));
  if (open) { if (!term.greeted) { term.greeted = true; termPrint('<span class="pr">Welcome.</span> This is a command line for the site. Type ' + c("help") + ', or click any <span class="cmd">underlined command</span>. Press Esc to close.', "dim"); } setTimeout(() => term.inp.focus(), 60); }
}
async function termRun(raw) {
  const line = raw.trim(); termPrint(`<span class="pr">chazlance@portfolio</span>:<span class="am">~</span>$ ${esc(raw)}`); if (!line) return;
  term.hist.push(line); term.hi = term.hist.length;
  const [cmd, ...a] = line.split(/\s+/), arg = a.join(" ").toLowerCase();
  const nav = url => { termPrint(`<span class="ok">opening ${esc(url)}\u2026</span>`); setTimeout(() => { termToggle(false); go(url); }, 420); };
  switch (cmd.toLowerCase()) {
    case "help": termPrint(["<span class=\"am\">Commands</span>", ` ${c("whoami")}             who this is`, ` ${c("focus")}              the three main focuses`, ` ${c("projects")}           list the projects`, ` ${c("committees")}         committees I serve on`, ` ${c("open angola")}         open a page  (also: research, courts, room, usg, platform, about, graph)`, ` ${c("cat abstract")}        print the research abstract  (also: cat angola)`, ` ${c("usg tracker")}         jump into Student Government  (also: resolutions, reports, articles, ask, about)`, ` ${c("resolutions")}         list resolutions, live from the site`, ` ${c("tracker")}             list tracked commitments, live`, ` ${c("json")}                download all open data as JSON`, ` ${c("date")}  ${c("clear")}  ${c("exit")}`].join("\n")); break;
    case "whoami": termPrint("Chazlance Moore\nPolitical Science and Economics, University of Chicago (Class of 2030).\nCollege Council member. SGFC and HAWC member.\nUN NGO Representative (AccessibilityAtlas). Works with Chicago Appleseed."); break;
    case "focus": termPrint('<span class="ok">\u2713</span> Institutional Accountability\n<span class="ok">\u2713</span> Protecting Human Rights\n<span class="ok">\u2713</span> Upholding the Law'); break;
    case "committees": termPrint('<span class="ok">\u2713</span> Student Government Finance Committee (SGFC), member\n<span class="ok">\u2713</span> Health and Wellness Committee (HAWC), member'); break;
    case "ls": case "projects": termPrint([`<span class="dim">drwxr-xr-x</span> ${c("open angola", "angola-report/")}           UN report, 81st CESCR session`, `<span class="dim">drwxr-xr-x</span> ${c("open research", "campus-policy-research/")}  independent research`, `<span class="dim">drwxr-xr-x</span> ${c("open courts", "fair-courts-chicago/")}     misdemeanor courts, Building Court`, `<span class="dim">drwxr-xr-x</span> ${c("open usg", "student-government/")}       resolutions, tracker, reports`].join("\n")); break;
    case "open": { const u = OPENS[arg]; if (u) nav(u); else termPrint(`open: unknown target "${esc(arg)}". Try ${c("open angola")}, ${c("open research")}, ${c("open courts")}, ${c("open usg")}.`); break; }
    case "cat": if (arg === "abstract" || arg === "research") termPrint(esc(ABSTRACT)); else if (arg === "angola") termPrint("Report on the Rights to Work, WASH, and Assistive Aids of Persons with Disabilities in Angola.\nSubmitted by AccessibilityAtlas to the UN Committee on Economic, Social and Cultural Rights for its 81st session, 8 to 24 February 2027. Authored by Chazlance Moore."); else termPrint(`cat: try ${c("cat abstract")} or ${c("cat angola")}.`); break;
    case "usg": case "sg": { const m = { "": "/usg/", resolutions: "/usg/resolutions/", policy: "/usg/resolutions/", tracker: "/usg/tracker/", reports: "/usg/reports/", articles: "/usg/articles/", ask: "/usg/ask/", about: "/usg/about/" }; if (arg in m) nav(m[arg]); else termPrint(`usg: unknown page. Try ${c("usg tracker")}.`); break; }
    case "resolutions": case "tracker": {
      termPrint('<span class="dim">fetching live data\u2026</span>');
      try {
        const d = await import("./data.js"); if (!d.configured) throw 0;
        if (cmd === "tracker") { const t = await d.fetchTracker(); termPrint(t.length ? t.map(i => `<span class="am">${(i.status || "not-started").padEnd(12)}</span> ${String(i.progress || 0).padStart(3)}%  ${esc(i.title)}`).join("\n") + `\n${c("usg tracker", "open the tracker")}` : "No commitments posted yet."); }
        else { const p = (await d.fetchPosts()).filter(x => x.type === "legislation"); termPrint(p.length ? p.map(x => `<span class="am">${(x.status || "drafting").padEnd(11)}</span> ${esc(x.date || "")}  ${esc(x.title)}`).join("\n") + `\n${c("usg resolutions", "open the full list")}` : "No resolutions posted yet."); }
      } catch (e) { termPrint("Could not load live data right now."); }
      break;
    }
    case "json": termPrint('<span class="ok">preparing open data\u2026</span>'); dlData(); break;
    case "date": termPrint(new Date().toString()); break;
    case "clear": term.out.innerHTML = ""; break;
    case "exit": case "quit": termToggle(false); break;
    case "sudo": termPrint("Nice try. Permission denied."); break;
    default: termPrint(`command not found: ${esc(cmd)}. Type ${c("help")}.`);
  }
}
term.inp.addEventListener("keydown", e => {
  if (e.key === "Enter") { const v = term.inp.value; term.inp.value = ""; termRun(v); }
  else if (e.key === "ArrowUp") { e.preventDefault(); if (term.hi > 0) { term.hi--; term.inp.value = term.hist[term.hi]; } }
  else if (e.key === "ArrowDown") { e.preventDefault(); if (term.hi < term.hist.length - 1) { term.hi++; term.inp.value = term.hist[term.hi]; } else { term.hi = term.hist.length; term.inp.value = ""; } }
  else if (e.key === "Tab") {
    e.preventDefault(); const v = term.inp.value.trim();
    if (!v.includes(" ")) { const m = CMDS.filter(x => x.startsWith(v)); if (m.length === 1) term.inp.value = m[0] + " "; else if (m.length) termPrint(m.join("  "), "dim"); }
    else { const [h, ...r] = v.split(/\s+/), opts = h === "open" ? Object.keys(OPENS) : h === "usg" ? ["resolutions", "tracker", "reports", "articles", "ask", "about"] : h === "cat" ? ["abstract", "angola"] : [], m = opts.filter(x => x.startsWith(r.join(" "))); if (m.length === 1) term.inp.value = h + " " + m[0]; }
  }
});
term.out.addEventListener("click", e => { const s = e.target.closest(".cmd"); if (s && s.dataset.c) { termRun(s.dataset.c); term.inp.focus(); } });
$("#termClose").addEventListener("click", () => termToggle(false));

/* ---- global keys + actions ---- */
let gAt = 0;
addEventListener("keydown", e => {
  const tag = (e.target.tagName || "").toLowerCase(), typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palToggle(); return; }
  if (e.key === "Escape") { if (pal.el.classList.contains("open") || term.el.classList.contains("open") || keysEl.classList.contains("open")) closeAll(); else { const r = $("#sres"); if (r) r.hidden = true; } return; }
  if (typing) return;
  if (e.key === "`") { e.preventDefault(); termToggle(); return; }
  if (e.key === "?") { keysToggle(); return; }
  if (e.key === "/") { e.preventDefault(); const q = $("#pdfq"); if (q && q.offsetParent) q.focus(); else palToggle(true); return; }
  if (e.key === "g") { gAt = Date.now(); return; }
  if (Date.now() - gAt < 900) { const m = { h: "/", r: "/reading-room/", u: "/usg/", p: "/usg/resolutions/", t: "/usg/tracker/" }; if (m[e.key]) { go(m[e.key]); gAt = 0; } }
});
document.addEventListener("click", e => { const a = e.target.closest("[data-act]"); if (!a) return; const k = a.dataset.act; if (k === "palette") palToggle(true); if (k === "terminal") termToggle(); if (k === "keys") keysToggle(true); });

chrome(); spy(); status();
document.fonts && document.fonts.ready.then(placeInd);
