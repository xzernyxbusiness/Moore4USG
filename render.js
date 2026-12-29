// Small DOM helpers. Everything user-written goes through textContent, never innerHTML.

export const PILLARS = ["Community", "Access", "Transparency", "Accountability"];
export const TRACKER_STATUS = {
  "done": "Done",
  "in-progress": "In progress",
  "blocked": "Blocked",
  "not-started": "Not started",
  "dropped": "Dropped"
};
export const BILL_STATUS = {
  drafting: "Drafting",
  introduced: "Introduced",
  passed: "Passed",
  failed: "Failed",
  withdrawn: "Withdrawn"
};
export const POST_TYPES = {
  update: "Update",
  report: "Report",
  legislation: "Resolution",
  article: "Article"
};

export function h(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function formatTimestamp(ts) {
  if (!ts || !ts.toDate) return "";
  return ts.toDate().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function safeUrl(u) {
  return typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : null;
}

export function badge(key, label) {
  return h("span", { class: "badge s-" + key, text: label });
}

// Text with bare http(s) links turned into anchors.
function linkify(text, parent) {
  const parts = text.split(/(https?:\/\/[^\s<]+)/g);
  parts.forEach((part, i) => {
    if (i % 2 === 0) { if (part) parent.append(part); return; }
    const m = part.match(/^(.*?)([.,;:!?)]*)$/);
    parent.append(h("a", { href: m[1], rel: "noopener", target: "_blank", text: m[1] }), m[2]);
  });
}

// Paragraphs are separated by blank lines. A line starting with "## " is a subheading.
export function renderBody(container, text) {
  container.replaceChildren();
  (text || "").split(/\n\s*\n/).forEach(block => {
    const t = block.trim();
    if (!t) return;
    if (t.startsWith("## ")) { container.append(h("h3", { text: t.slice(3).trim() })); return; }
    const p = h("p");
    t.split("\n").forEach((line, i) => { if (i) p.append(document.createElement("br")); linkify(line, p); });
    container.append(p);
  });
}

export const byDateDesc = (a, b) => (b.date || "").localeCompare(a.date || "");

// A report counts as annual when its period or title says so; everything else is quarterly.
export const isAnnual = p => /annual/i.test((p.quarter || "") + " " + (p.title || ""));
