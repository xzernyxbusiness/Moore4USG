import { db, configured } from "./firebase.js";
import { collection, getDocs, getDoc, doc, query, where }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { h, formatDate, formatTimestamp, renderBody, safeUrl, badge, byDateDesc,
         PILLARS, TRACKER_STATUS, BILL_STATUS, POST_TYPES } from "./render.js";

const page = document.body.dataset.page;
const $ = id => document.getElementById(id);
const stateBox = $("state");
const setState = msg => { if (stateBox) { stateBox.textContent = msg; stateBox.hidden = !msg; } };

async function fetchPosts() {
  const snap = await getDocs(query(collection(db, "posts"), where("published", "==", true)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort(byDateDesc);
}
async function fetchTracker() {
  const snap = await getDocs(collection(db, "tracker"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

/* ---------- shared pieces ---------- */
const STATUS_ORDER = ["done", "in-progress", "blocked", "not-started", "dropped"];

function meterFor(items) {
  const counts = Object.fromEntries(STATUS_ORDER.map(s => [s, 0]));
  items.forEach(i => { counts[i.status in counts ? i.status : "not-started"]++; });
  const total = items.length || 1;
  const meter = h("div", { class: "meter", role: "img",
    "aria-label": `${counts.done} of ${items.length} commitments done, ${counts["in-progress"]} in progress` },
    STATUS_ORDER.filter(s => counts[s]).map(s =>
      h("span", { class: "m-" + s, style: `width:${(counts[s] / total) * 100}%` })));
  const legend = h("ul", { class: "legend" },
    STATUS_ORDER.filter(s => counts[s]).map(s =>
      h("li", {}, h("i", { class: "m-" + s }), `${TRACKER_STATUS[s]} ${counts[s]}`)));
  return { counts, meter, legend };
}

function postRow(p) {
  const meta = h("div", { class: "post-meta" }, h("span", { text: formatDate(p.date) }));
  if (p.type === "legislation" && BILL_STATUS[p.status]) meta.append(badge(p.status, BILL_STATUS[p.status]));
  if (p.type === "report" && p.quarter) meta.append(h("span", { text: p.quarter }));
  return h("article", { class: "post-row" }, meta,
    h("div", {}, h("h3", {}, h("a", { href: "post.html?id=" + encodeURIComponent(p.id), text: p.title })),
      p.summary ? h("p", { text: p.summary }) : null));
}

function fillList(container, posts, emptyText) {
  container.replaceChildren(...(posts.length ? posts.map(postRow) : [h("p", { class: "empty", text: emptyText })]));
}

/* ---------- tracker ---------- */
async function tracker() {
  const items = await fetchTracker();
  if (!items.length) { setState("No commitments have been posted yet. Check back soon."); return; }
  setState("");
  const { counts, meter, legend } = meterFor(items);
  const newest = items.map(i => i.updatedAt).filter(Boolean).sort((a, b) => b.seconds - a.seconds)[0];
  $("summary").replaceChildren(
    h("div", { class: "big-count" }, `${counts.done} of ${items.length}`, h("small", { text: "commitments done" })),
    h("div", {}, meter, legend,
      newest ? h("p", { class: "updated-note", text: "Last updated " + formatTimestamp(newest) }) : null));
  $("summary").hidden = false;

  let pillar = "All", status = "all";
  const chips = ["All", ...PILLARS.filter(p => items.some(i => i.pillar === p))];
  const sel = h("select", { "aria-label": "Filter by status", onchange: e => { status = e.target.value; draw(); } },
    h("option", { value: "all", text: "Any status" }),
    ...STATUS_ORDER.map(s => h("option", { value: s, text: TRACKER_STATUS[s] })));
  function drawChips() {
    $("filters").replaceChildren(...chips.map(c =>
      h("button", { type: "button", class: "chip", "aria-pressed": String(c === pillar),
        onclick: () => { pillar = c; drawChips(); draw(); }, text: c })), sel);
  }
  drawChips(); $("filters").hidden = false;

  function draw() {
    const shown = items.filter(i => (pillar === "All" || i.pillar === pillar) && (status === "all" || i.status === status));
    const groups = PILLARS.map(p => [p, shown.filter(i => i.pillar === p)]).filter(([, l]) => l.length);
    if (!groups.length) { $("tracker-list").replaceChildren(h("p", { class: "empty", text: "Nothing matches those filters." })); return; }
    $("tracker-list").replaceChildren(...groups.map(([p, list]) => {
      const done = list.filter(i => i.status === "done").length;
      return h("section", { class: "t-group" },
        h("h2", {}, p, h("small", { text: `${done} of ${list.length} done` })),
        h("div", {}, list.map(i => {
          const st = TRACKER_STATUS[i.status] ? i.status : "not-started";
          const pct = Math.max(0, Math.min(100, Number(i.progress) || 0));
          return h("article", { class: "t-item" },
            h("div", {}, h("h3", { text: i.title }),
              i.detail ? h("p", { text: i.detail }) : null,
              i.note ? h("p", { class: "t-note", text: i.note }) : null),
            h("div", { class: "t-side" }, badge(st, TRACKER_STATUS[st]),
              h("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100",
                "aria-valuenow": String(pct), "aria-label": i.title + " progress" }, h("span", { style: `width:${pct}%` })),
              h("span", { class: "t-meta", text: `${pct}% complete` }),
              i.target ? h("span", { class: "t-meta", text: "Target: " + i.target }) : null,
              i.updatedAt ? h("span", { class: "t-meta", text: "Updated " + formatTimestamp(i.updatedAt) }) : null));
        })));
    }));
  }
  draw();
}

/* ---------- updates & reports ---------- */
async function updates() {
  const posts = await fetchPosts();
  setState("");
  fillList($("reports"), posts.filter(p => p.type === "report"), "The first quarterly report will be posted here.");
  fillList($("updates"), posts.filter(p => p.type === "update"), "No updates yet. They'll show up here as work happens.");
}

/* ---------- legislation ---------- */
async function legislation() {
  const posts = (await fetchPosts()).filter(p => p.type === "legislation");
  setState("");
  fillList($("list"), posts, "No legislation or policy proposals have been posted yet.");
}

/* ---------- articles ---------- */
async function articles() {
  const posts = (await fetchPosts()).filter(p => p.type === "article");
  setState("");
  fillList($("list"), posts, "No articles yet. Check back soon.");
}

/* ---------- single post ---------- */
const BACK = { update: ["updates.html", "All updates"], report: ["updates.html", "All reports and updates"],
  legislation: ["legislation.html", "All legislation and policy"], article: ["articles.html", "All articles"] };

async function post() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { setState("That post link is missing an ID."); return; }
  let snap;
  try { snap = await getDoc(doc(db, "posts", id)); } catch { snap = null; }
  if (!snap || !snap.exists() || !snap.data().published) { setState("We couldn't find that post. It may have been unpublished."); return; }
  const p = snap.data();
  document.title = p.title + " | Chazlance Moore";
  const [href, label] = BACK[p.type] || ["index.html", "Home"];
  const bodyEl = h("div", { class: "post-body" });
  renderBody(bodyEl, p.body);
  const url = safeUrl(p.link);
  setState("");
  $("post").replaceChildren(
    h("a", { class: "back", href, text: label }),
    h("h1", { text: p.title }),
    h("div", { class: "byline" },
      p.type === "legislation" && BILL_STATUS[p.status] ? badge(p.status, BILL_STATUS[p.status]) : null,
      p.type === "report" && p.quarter ? h("span", { text: p.quarter }) : null,
      h("span", { text: [p.author, formatDate(p.date)].filter(Boolean).join(", ") })),
    bodyEl,
    url ? h("p", { class: "ext" }, h("a", { class: "btn", href: url, target: "_blank", rel: "noopener",
      text: p.type === "legislation" ? "Read the full text" : "Open the linked material" })) : null);
  $("post").hidden = false;
}

/* ---------- home page live section ---------- */
async function home() {
  const [items, posts] = await Promise.all([fetchTracker(), fetchPosts()]);
  if (!items.length && !posts.length) return;
  const wrap = $("home-live");
  if (items.length) {
    const { counts, meter, legend } = meterFor(items);
    $("home-tracker").replaceChildren(
      h("h3", { text: "Where my promises stand" }),
      h("div", { class: "big-count" }, `${counts.done} of ${items.length}`, h("small", { text: "commitments done" })),
      h("div", { style: "margin-top:16px" }, meter, legend),
      h("p", { style: "margin-top:12px" }, h("a", { class: "text-link", href: "tracker.html", text: "See the full tracker" })));
  }
  const latest = posts.filter(p => p.type !== "article").slice(0, 3);
  if (latest.length) {
    $("home-latest").replaceChildren(
      h("h3", { text: "Latest from the council" }),
      h("ul", {}, latest.map(p => h("li", {},
        h("a", { href: "post.html?id=" + encodeURIComponent(p.id), text: p.title }),
        h("small", { text: `${POST_TYPES[p.type] || ""}, ${formatDate(p.date)}` })))),
      h("p", { style: "margin-top:12px" }, h("a", { class: "text-link", href: "updates.html", text: "All reports and updates" })));
  }
  wrap.hidden = false;
}

/* ---------- run ---------- */
const routes = { tracker, updates, legislation, articles, post, home };
(async () => {
  if (!configured) { if (page !== "home") setState("This page fills in once the site is connected to Firebase. See SETUP.md."); return; }
  try { await routes[page]?.(); }
  catch (e) { console.error(e); if (page !== "home") setState("We couldn't load this page. Refresh to try again."); }
})();
