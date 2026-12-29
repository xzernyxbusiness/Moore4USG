import { fetchPosts, fetchTracker, fetchPost, configured } from "./data.js";
import { h, formatDate, formatTimestamp, renderBody, safeUrl, badge,
         PILLARS, TRACKER_STATUS, BILL_STATUS, POST_TYPES, isAnnual } from "./render.js";
import { $, esc, dlJSON, copyText, hash7, reduce } from "./lib.js";

const page = document.body.dataset.page;
const stateBox = $("#state");
const setState = msg => { if (stateBox) { stateBox.textContent = msg; stateBox.hidden = !msg; } };
const SITE = "https://chazlance.com";
const postHref = id => "/usg/post/?id=" + encodeURIComponent(id);

/* ---------- helpers ---------- */
const STATUS_ORDER = ["done", "in-progress", "blocked", "not-started", "dropped"];

function meterFor(items) {
  const counts = Object.fromEntries(STATUS_ORDER.map(s => [s, 0]));
  items.forEach(i => { counts[i.status in counts ? i.status : "not-started"]++; });
  const total = items.length || 1;
  const meter = h("div", { class: "meter", role: "img",
    "aria-label": `${counts.done} of ${items.length} commitments done, ${counts["in-progress"]} in progress` },
    STATUS_ORDER.filter(s => counts[s]).map(s => h("span", { class: "m-" + s, style: `width:${(counts[s] / total) * 100}%` })));
  const legend = h("ul", { class: "legend" },
    STATUS_ORDER.filter(s => counts[s]).map(s => h("li", {}, h("i", { class: "m-" + s }), `${TRACKER_STATUS[s]} ${counts[s]}`)));
  return { counts, meter, legend };
}

function publicPost(p) {
  return { id: p.id, type: p.type, status: p.status || null, title: p.title, date: p.date, author: p.author || null,
    period: p.quarter || null, summary: p.summary || "", link: safeUrl(p.link), url: SITE + postHref(p.id), body: p.body || "" };
}
function publicItem(i) {
  return { id: i.id, pillar: i.pillar, title: i.title, status: i.status, progress: Number(i.progress) || 0,
    target: i.target || null, detail: i.detail || "", note: i.note || "",
    updated: i.updatedAt && i.updatedAt.toDate ? i.updatedAt.toDate().toISOString().slice(0, 10) : null };
}
async function downloadAll() {
  const [items, posts] = await Promise.all([fetchTracker(), fetchPosts()]);
  dlJSON("chazlance-usg-open-data.json", { generated: new Date().toISOString().slice(0, 10), source: SITE + "/usg/",
    tracker: items.map(publicItem), posts: posts.map(publicPost) });
}
function dlButton(label = "Download data (JSON)") {
  return h("button", { class: "btn sm", type: "button", text: label, onclick: () => downloadAll().catch(() => alert("Could not load the data.")) });
}

function cardLink(p, cta) {
  const meta = [formatDate(p.date), p.type === "report" && p.quarter ? p.quarter : ""].filter(Boolean).join("  |  ");
  return h("a", { class: "acard", href: postHref(p.id) },
    h("span", { class: "m", text: meta }),
    h("h3", { text: p.title }),
    p.summary ? h("p", { text: p.summary }) : h("p", { text: "" }),
    h("span", { style: "font:500 .78rem var(--mono);color:var(--ac)", text: cta }));
}

/* ---------- home (/usg/) ---------- */
async function home() {
  const [items, posts] = await Promise.all([fetchTracker(), fetchPosts()]);
  const wrap = $("#home-live"); if (!wrap) return;
  const tr = $("#home-tracker"), lt = $("#home-latest");
  if (items.length) {
    const { counts, meter, legend } = meterFor(items);
    tr.replaceChildren(
      h("h3", { text: "where my promises stand" }),
      h("div", { class: "big-count" }, `${counts.done} of ${items.length}`, h("small", { text: "commitments done" })),
      h("div", { style: "margin-top:18px" }, meter, legend),
      h("p", { style: "margin-top:16px" }, h("a", { class: "btn sm", href: "/usg/tracker/", text: "Open the tracker" })));
  } else tr.replaceChildren(h("h3", { text: "where my promises stand" }), h("p", { class: "empty", text: "The tracker fills in as commitments are posted." }));
  const latest = posts.slice(0, 4);
  lt.replaceChildren(h("h3", { text: "latest" }),
    latest.length ? h("ul", { class: "latest" }, latest.map(p => h("li", {},
      h("a", { href: postHref(p.id), text: p.title }),
      h("small", { text: `${POST_TYPES[p.type] || ""}  |  ${formatDate(p.date)}` })))) : h("p", { class: "empty", text: "Resolutions, reports, and articles will appear here as they are published." }));
}

/* ---------- resolutions ---------- */
async function resolutions() {
  const posts = (await fetchPosts()).filter(p => p.type === "legislation");
  setState("");
  const list = $("#list"), chips = $("#chips"), tools = $("#tools");
  tools.replaceChildren(dlButton());
  let filter = "all";
  const present = ["all", ...Object.keys(BILL_STATUS).filter(s => posts.some(p => (p.status || "drafting") === s))];
  function drawChips() {
    chips.replaceChildren(h("span", { class: "lab", text: "Show" }), ...present.map(s =>
      h("button", { class: "chip", type: "button", "aria-pressed": String(s === filter), text: s === "all" ? "All" : BILL_STATUS[s],
        onclick: () => { filter = s; drawChips(); draw(); } })));
  }
  function item(p, open) {
    const st = p.status || "drafting";
    const doc = h("div", { class: "docv" },
      h("h5", { text: "summary" }), h("p", { text: p.summary || "No summary yet." }),
      h("div", { style: "display:flex;gap:10px;flex-wrap:wrap;margin-top:16px" },
        h("a", { class: "btn sm solid", href: postHref(p.id), text: "Read the full post" }),
        safeUrl(p.link) ? h("a", { class: "btn sm", href: safeUrl(p.link), target: "_blank", rel: "noopener", text: "Read the full text" }) : null));
    const json = JSON.stringify(publicPost(p), null, 2);
    const jbox = h("div", { class: "jbox" }, h("pre", { class: "json" }, h("code", { text: json })),
      h("div", { class: "jtools" },
        h("button", { class: "btn sm", type: "button", text: "Copy", onclick: e => { copyText(json); e.target.textContent = "Copied"; setTimeout(() => e.target.textContent = "Copy", 1400); } }),
        h("button", { class: "btn sm", type: "button", text: "Download", onclick: () => dlJSON("resolution-" + p.id + ".json", publicPost(p)) })));
    const vt = h("div", { class: "vt", role: "group", "aria-label": "View as" },
      h("button", { type: "button", class: "on", "data-v": "doc", text: "Document" }), h("button", { type: "button", "data-v": "json", text: "JSON" }));
    const box = h("dl", { class: "box" },
      h("div", {}, h("dt", { text: "status" }), h("dd", { text: BILL_STATUS[st] || st })),
      h("div", {}, h("dt", { text: "date" }), h("dd", { text: formatDate(p.date) })),
      p.author ? h("div", {}, h("dt", { text: "author" }), h("dd", { text: p.author })) : null);
    const el = h("article", { class: "item" + (open ? " open" : ""), id: "r-" + p.id },
      h("button", { class: "ih", type: "button", "aria-expanded": String(!!open) },
        h("div", {}, h("div", { class: "m" }, badge(st, BILL_STATUS[st] || st), h("span", { text: formatDate(p.date) })), h("div", { class: "t", text: p.title })),
        h("span", { class: "pl", "aria-hidden": "true" })),
      h("div", { class: "ib" }, h("div", {}, h("div", { class: "ibi" }, h("div", {}, vt, doc, jbox), box))));
    el.querySelector(".ih").addEventListener("click", e => { const o = !el.classList.contains("open"); el.classList.toggle("open", o); e.currentTarget.setAttribute("aria-expanded", String(o)); });
    vt.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; el.classList.toggle("json", b.dataset.v === "json"); [...vt.children].forEach(x => x.classList.toggle("on", x === b)); });
    return el;
  }
  function draw() {
    const shown = posts.filter(p => filter === "all" || (p.status || "drafting") === filter);
    list.replaceChildren(...(shown.length ? shown.map((p, i) => item(p, i === 0 && filter === "all")) : [h("p", { class: "empty", text: posts.length ? "Nothing matches that filter." : "Resolutions I write or back will be posted here, with where each one stands." })]));
  }
  drawChips(); draw();
  const hash = location.hash.replace("#r-", ""); if (hash) { const el = document.getElementById("r-" + hash); if (el) { el.classList.add("open"); setTimeout(() => el.scrollIntoView({ block: "center" }), 200); } }
}

/* ---------- articles ---------- */
async function articles() {
  const posts = (await fetchPosts()).filter(p => p.type === "article");
  setState("");
  $("#list").replaceChildren(...(posts.length ? posts.map(p => cardLink(p, "Read the article")) : [h("p", { class: "empty", text: "No articles yet. Check back soon." })]));
}

/* ---------- reports ---------- */
async function reports() {
  const all = (await fetchPosts()).filter(p => p.type === "report");
  setState("");
  const host = $("#list"), tabs = $("#subtabs"); let kind = "quarterly";
  function draw() {
    const shown = all.filter(p => (kind === "annual") === isAnnual(p));
    host.replaceChildren(...(shown.length ? shown.map(p => cardLink(p, "Read the report")) :
      [h("p", { class: "empty", text: kind === "annual" ? "The annual report will be posted here at the end of the year." : "The first quarterly report will be posted here." })]));
    [...tabs.children].forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === kind)));
  }
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { kind = b.dataset.k; draw(); } });
  draw();
}

/* ---------- tracker ---------- */
async function tracker() {
  const items = await fetchTracker();
  if (!items.length) { setState("No commitments have been posted yet. Check back soon."); return; }
  setState("");
  const { counts, meter, legend } = meterFor(items);
  const newest = items.map(i => i.updatedAt).filter(Boolean).sort((a, b) => b.seconds - a.seconds)[0];
  $("#summary").replaceChildren(
    h("div", { class: "big-count" }, `${counts.done} of ${items.length}`, h("small", { text: "commitments done" })),
    h("div", {}, meter, legend, newest ? h("p", { class: "updated-note", text: "last updated " + formatTimestamp(newest) }) : null));
  $("#summary").hidden = false;

  let pillar = "All", status = "all", view = "cards";
  const chips = ["All", ...PILLARS.filter(p => items.some(i => i.pillar === p))];
  const sel = h("select", { "aria-label": "Filter by status", onchange: e => { status = e.target.value; draw(); } },
    h("option", { value: "all", text: "Any status" }), ...STATUS_ORDER.map(s => h("option", { value: s, text: TRACKER_STATUS[s] })));
  const vt = h("div", { class: "vt", style: "margin:0 0 0 auto", role: "group", "aria-label": "View as" },
    h("button", { type: "button", class: "on", "data-v": "cards", text: "Cards" }), h("button", { type: "button", "data-v": "log", text: "Commit log" }));
  vt.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; view = b.dataset.v; [...vt.children].forEach(x => x.classList.toggle("on", x === b)); draw(); });
  function drawChips() {
    $("#filters").replaceChildren(...chips.map(c => h("button", { type: "button", class: "chip", "aria-pressed": String(c === pillar),
      onclick: () => { pillar = c; drawChips(); draw(); }, text: c })), sel, vt, dlButton());
  }
  drawChips(); $("#filters").hidden = false;

  function draw() {
    const shown = items.filter(i => (pillar === "All" || i.pillar === pillar) && (status === "all" || i.status === status));
    const host = $("#tracker-list");
    if (!shown.length) { host.replaceChildren(h("p", { class: "empty", text: "Nothing matches those filters." })); return; }
    if (view === "log") {
      const rows = shown.slice().sort((a, b) => ((b.updatedAt && b.updatedAt.seconds) || 0) - ((a.updatedAt && a.updatedAt.seconds) || 0));
      host.replaceChildren(h("p", { class: "clogh" }, h("b", { text: "$" }), " git log --oneline --decorate  ", h("span", { style: "opacity:.7", text: "(latest update to each commitment, newest first)" })),
        h("ol", { class: "clog" }, rows.map((i, n) => h("li", {},
          h("span", { class: "h", text: hash7(i.id + ((i.updatedAt && i.updatedAt.seconds) || ""))}),
          h("span", { class: "m" }, i.title, h("span", { class: "ref" + (n === 0 ? " head" : ""), text: (n === 0 ? "HEAD \u2192 " : "") + i.pillar.toLowerCase() }),
            i.note ? h("small", { style: "display:block;color:var(--t3);margin-top:4px;font-size:.86rem", text: i.note }) : null),
          h("span", { class: "d", text: i.updatedAt ? formatTimestamp(i.updatedAt) : TRACKER_STATUS[i.status] || "" })))));
      return;
    }
    const groups = PILLARS.map(p => [p, shown.filter(i => i.pillar === p)]).filter(([, l]) => l.length);
    host.replaceChildren(...groups.map(([p, list]) => {
      const done = list.filter(i => i.status === "done").length;
      return h("section", { class: "t-group" },
        h("h2", {}, p, h("small", { text: `${done} of ${list.length} done` })),
        h("div", {}, list.map(i => {
          const st = TRACKER_STATUS[i.status] ? i.status : "not-started";
          const pct = Math.max(0, Math.min(100, Number(i.progress) || 0));
          return h("article", { class: "t-item" },
            h("div", {}, h("h3", { text: i.title }), i.detail ? h("p", { text: i.detail }) : null, i.note ? h("p", { class: "t-note", text: i.note }) : null),
            h("div", { class: "t-side" }, badge(st, TRACKER_STATUS[st]),
              h("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct), "aria-label": i.title + " progress" }, h("span", { style: `width:${pct}%` })),
              h("span", { text: `${pct}% complete` }),
              i.target ? h("span", { text: "target: " + i.target }) : null,
              i.updatedAt ? h("span", { text: "updated " + formatTimestamp(i.updatedAt) }) : null));
        })));
    }));
  }
  draw();
}

/* ---------- single post ---------- */
const BACK = { update: ["/usg/", "Student Government home"], report: ["/usg/reports/", "All reports"], legislation: ["/usg/resolutions/", "All resolutions"], article: ["/usg/articles/", "All articles"] };
async function post() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { setState("That post link is missing an ID."); return; }
  let p = null;
  try { p = await fetchPost(id); } catch { p = null; }
  if (!p || !p.published) { setState("We couldn't find that post. It may have been unpublished."); return; }
  document.title = p.title + " | Chazlance Moore";
  const [href, label] = BACK[p.type] || ["/usg/", "Student Government home"];
  const bodyEl = h("div", { class: "post-body" }); renderBody(bodyEl, p.body);
  const url = safeUrl(p.link); setState("");
  $("#post").replaceChildren(
    h("a", { class: "back", href, text: "\u2190 " + label }),
    h("h1", { text: p.title }),
    h("div", { class: "byline" },
      p.type === "legislation" && BILL_STATUS[p.status] ? badge(p.status, BILL_STATUS[p.status]) : null,
      p.type === "report" && p.quarter ? h("span", { text: p.quarter }) : null,
      h("span", { text: [p.author, formatDate(p.date)].filter(Boolean).join("  |  ") })),
    bodyEl,
    url ? h("p", { class: "ext" }, h("a", { class: "btn solid", href: url, target: "_blank", rel: "noopener", text: p.type === "legislation" ? "Read the full text" : "Open the linked material" })) : null);
  $("#post").hidden = false;
}

/* ---------- run ---------- */
const routes = { home, resolutions, articles, reports, tracker, post };
(async () => {
  if (!configured) { if (page !== "home") setState("This page fills in once the site is connected to Firebase."); return; }
  try { await routes[page]?.(); }
  catch (e) { console.error(e); if (page !== "home") setState("We couldn't load this page. Refresh to try again."); }
})();
