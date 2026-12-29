import { app, db, configured, MASTER_EMAIL } from "./firebase.js";
import { h, formatDate, formatTimestamp, badge, safeUrl, byDateDesc, TRACKER_STATUS, BILL_STATUS, POST_TYPES } from "./render.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
         sendEmailVerification, sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithPopup }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = id => document.getElementById(id);
const show = (id, on) => { $(id).hidden = !on; };
const PANELS = ["auth-panel", "verify-panel", "noaccess-panel", "dash"];
const showOnly = id => PANELS.forEach(p => show(p, p === id));

if (!configured) { show("config-warning", true); throw new Error("Firebase not configured"); }

const auth = getAuth(app);
let user = null, role = null;

function say(id, text, kind) { const el = $(id); el.textContent = text; el.className = "msg" + (kind ? " " + kind : ""); }

function friendly(e) {
  const map = {
    "auth/invalid-credential": "That email or password is incorrect.",
    "auth/invalid-email": "That doesn't look like a valid email address.",
    "auth/email-already-in-use": "An account with that email already exists. Try signing in instead.",
    "auth/weak-password": "Use a password with at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed before finishing.",
    "auth/popup-blocked": "Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.",
    "auth/account-exists-with-different-credential": "That email already has a password account. Sign in with your password instead.",
    "auth/operation-not-allowed": "That sign-in method isn't turned on in Firebase yet.",
    "auth/unauthorized-domain": "This domain isn't authorized in Firebase yet. In the Firebase console, open Authentication, then Settings, then Authorized domains, and add chazlance.com.",
    "permission-denied": "You don't have permission to do that."
  };
  if (e.code === "bad-link") return e.message;
  return map[e.code] || `Something went wrong (${e.code || e.message}).`;
}

/* ---------- auth ---------- */
$("auth-form").addEventListener("submit", async e => {
  e.preventDefault(); say("auth-msg", "");
  try { await signInWithEmailAndPassword(auth, $("a-email").value.trim(), $("a-pass").value); }
  catch (err) { say("auth-msg", friendly(err), "err"); }
});
$("btn-google").addEventListener("click", async () => {
  say("auth-msg", "");
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (err) { if (err.code !== "auth/cancelled-popup-request") say("auth-msg", friendly(err), "err"); }
});
$("btn-create").addEventListener("click", async () => {
  say("auth-msg", "");
  const email = $("a-email").value.trim(), pass = $("a-pass").value;
  if (!email || pass.length < 8) { say("auth-msg", "Enter your email and a password of at least 8 characters.", "err"); return; }
  try { const c = await createUserWithEmailAndPassword(auth, email, pass); await sendEmailVerification(c.user); }
  catch (err) { say("auth-msg", friendly(err), "err"); }
});
$("btn-reset").addEventListener("click", async () => {
  const email = $("a-email").value.trim();
  if (!email) { say("auth-msg", "Enter your email above first.", "err"); return; }
  try { await sendPasswordResetEmail(auth, email); say("auth-msg", "Password reset link sent. Check your email.", "ok"); }
  catch (err) { say("auth-msg", friendly(err), "err"); }
});
document.querySelectorAll("[data-signout]").forEach(b => b.addEventListener("click", () => signOut(auth)));
$("btn-resend").addEventListener("click", async () => {
  try { await sendEmailVerification(user); say("verify-msg", "Sent. Check your inbox and spam folder.", "ok"); }
  catch (err) { say("verify-msg", friendly(err), "err"); }
});
$("btn-verified").addEventListener("click", async () => {
  try { await user.reload(); await user.getIdToken(true); await handleUser(auth.currentUser); }
  catch (err) { say("verify-msg", friendly(err), "err"); }
});

onAuthStateChanged(auth, u => handleUser(u));

async function handleUser(u) {
  user = u; role = null;
  if (!u) { showOnly("auth-panel"); return; }
  if (!u.emailVerified) { $("verify-email").textContent = u.email; showOnly("verify-panel"); return; }
  const email = u.email.toLowerCase();
  if (email === MASTER_EMAIL.toLowerCase()) role = "master";
  else {
    try { if ((await getDoc(doc(db, "editors", email))).exists()) role = "editor"; } catch { role = null; }
  }
  if (!role) { $("noaccess-email").textContent = u.email; showOnly("noaccess-panel"); return; }
  $("who").textContent = u.email;
  $("role").textContent = role === "master" ? "Master" : "Editor";
  $("tab-team-btn").hidden = role !== "master";
  showOnly("dash");
  loadTracker(); loadPosts(); if (role === "master") loadTeam();
}

/* ---------- tabs ---------- */
document.querySelectorAll(".tabs .chip").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tabs .chip").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
  ["tracker", "posts", "team"].forEach(t => show("tab-" + t, t === btn.dataset.tab));
  say("msg", "");
}));

async function run(fn, okText) {
  say("msg", "");
  try { await fn(); if (okText) say("msg", okText, "ok"); }
  catch (err) { console.error(err); say("msg", friendly(err), "err"); }
}

/* ---------- tracker ---------- */
const STARTER = [
  ["Community", "Improve and expand third spaces", "Add furniture and gathering spaces in underused halls and buildings, building on current Ida Noyes projects. Goal: 10 new or improved spaces.", "Spring Quarter"],
  ["Community", "Raise the dorm guest limit from 2 to 4 UChicago-affiliated guests", "Survey students, bring data and a written proposal to Housing and Residence Life.", "Spring Quarter"],
  ["Access", "Expand emergency laundry assistance", "A recurring $15 laundry support card every 2 weeks for students who qualify.", "Spring Quarter"],
  ["Access", "Free printing at any campus printer", "Up to 75 free pages at any printer for students who set up an account with CCSS.", "Spring Quarter"],
  ["Access", "Accept Maroon Dollars for laundry and printing", "Build on the existing USG resolution on Maroon Dollar laundry payment.", "Spring Quarter"],
  ["Access", "Free menstrual products in dorm restrooms", "Petition through USG and work with administration on wellness and facilities funding.", "Spring Quarter"],
  ["Access", "Re-evaluate gendered bathroom placement in dorms", "Starting with South, where some coed floors only have single-gendered bathrooms.", "Spring Quarter"],
  ["Transparency", "Public receipts for all Student Government Finance Committee purchases", "Build on the USG funding website. Receipts posted within 72 hours of each purchase.", "Spring Quarter"],
  ["Transparency", "Detailed online cost of attendance breakdown", "Make the case to Financial Aid and the Office of the Bursar, linked from the USG site.", "Spring Quarter"],
  ["Accountability", "Progress tracker and video within the first 60 days", "This tracker, plus a video breaking down progress.", ""],
  ["Accountability", "Public report every quarter", "Posted on the reports page.", "Every quarter"],
  ["Accountability", "End-of-term account", "What got done, what didn't, and why.", "End of term"],
  ["Accountability", "Publish how many students use each assistance program", "Reported each quarter.", "Every quarter"]
];

const tForm = $("t-form");
function resetTracker() {
  tForm.reset(); $("t-id").value = ""; $("t-form-title").textContent = "Add or update a commitment"; show("t-cancel", false);
}
$("t-cancel").addEventListener("click", resetTracker);

tForm.addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    const status = $("t-status").value;
    const data = {
      title: $("t-title").value.trim(), pillar: $("t-pillar").value, detail: $("t-detail").value.trim(),
      status, progress: status === "done" ? 100 : Math.max(0, Math.min(100, Number($("t-progress").value) || 0)),
      target: $("t-target").value.trim(), note: $("t-note").value.trim(),
      updatedAt: serverTimestamp(), updatedBy: user.email
    };
    const id = $("t-id").value;
    if (id) await updateDoc(doc(db, "tracker", id), data);
    else await addDoc(collection(db, "tracker"), { ...data, order: Date.now(), createdAt: serverTimestamp() });
    resetTracker(); await loadTracker();
  }, "Saved. The public tracker is updated.");
});

$("btn-seed").addEventListener("click", () => run(async () => {
  const base = Date.now();
  for (let i = 0; i < STARTER.length; i++) {
    const [pillar, title, detail, target] = STARTER[i];
    await addDoc(collection(db, "tracker"), { pillar, title, detail, target, status: "not-started", progress: 0, note: "",
      order: base + i, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), updatedBy: user.email });
  }
  await loadTracker();
}, "Added. Edit any of them to set status and progress."));

async function loadTracker() {
  const snap = await getDocs(collection(db, "tracker"));
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
  show("seed-row", items.length === 0);
  $("t-list").replaceChildren(...items.map(i => h("div", { class: "admin-row" },
    h("div", {}, h("strong", { text: i.title }),
      h("small", { text: `${i.pillar}, ${TRACKER_STATUS[i.status] || i.status}, ${i.progress || 0}%` + (i.updatedAt ? `, updated ${formatTimestamp(i.updatedAt)}` : "") })),
    h("div", { class: "acts" },
      h("button", { class: "linkbtn", type: "button", text: "Edit", onclick: () => {
        $("t-id").value = i.id; $("t-title").value = i.title || ""; $("t-pillar").value = i.pillar || "Community";
        $("t-status").value = i.status || "not-started"; $("t-progress").value = i.progress || 0;
        $("t-target").value = i.target || ""; $("t-detail").value = i.detail || ""; $("t-note").value = i.note || "";
        $("t-form-title").textContent = "Editing: " + i.title; show("t-cancel", true); tForm.scrollIntoView({ behavior: "smooth" });
      } }),
      h("button", { class: "linkbtn", type: "button", text: "Delete", onclick: () => {
        if (confirm(`Delete "${i.title}" from the public tracker?`)) run(async () => { await deleteDoc(doc(db, "tracker", i.id)); await loadTracker(); }, "Deleted.");
      } })))));
}

/* ---------- posts ---------- */
const pForm = $("p-form");
function syncPostFields() {
  const t = $("p-type").value;
  show("f-quarter", t === "report"); show("f-status", t === "legislation");
}
$("p-type").addEventListener("change", syncPostFields);
function resetPost() {
  pForm.reset(); $("p-id").value = ""; $("p-date").value = new Date().toISOString().slice(0, 10);
  $("p-form-title").textContent = "Write a post"; show("p-cancel", false); syncPostFields();
}
$("p-cancel").addEventListener("click", resetPost);
resetPost();

pForm.addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    const link = $("p-link").value.trim();
    if (link && !safeUrl(link)) throw { code: "bad-link", message: "The link must start with http:// or https://" };
    const type = $("p-type").value;
    const data = {
      type, title: $("p-title").value.trim(), date: $("p-date").value, summary: $("p-summary").value.trim(),
      body: $("p-body").value, author: $("p-author").value.trim(), link,
      quarter: type === "report" ? $("p-quarter").value.trim() : "",
      status: type === "legislation" ? $("p-status").value : "",
      published: $("p-published").checked, updatedAt: serverTimestamp(), updatedBy: user.email
    };
    const id = $("p-id").value;
    if (id) await updateDoc(doc(db, "posts", id), data);
    else await addDoc(collection(db, "posts"), { ...data, createdAt: serverTimestamp(), createdBy: user.email });
    resetPost(); await loadPosts();
  }, "Saved.");
});

async function loadPosts() {
  const snap = await getDocs(collection(db, "posts"));
  const posts = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort(byDateDesc);
  $("p-list").replaceChildren(...(posts.length ? posts.map(p => h("div", { class: "admin-row" },
    h("div", {}, h("strong", { text: p.title }),
      h("small", { text: `${POST_TYPES[p.type] || p.type}, ${formatDate(p.date)}` }),
      " ", p.published ? null : badge("draft", "Draft")),
    h("div", { class: "acts" },
      p.published ? h("a", { class: "linkbtn", href: "/usg/post/?id=" + encodeURIComponent(p.id), target: "_blank", rel: "noopener", text: "View" }) : null,
      h("button", { class: "linkbtn", type: "button", text: "Edit", onclick: () => {
        $("p-id").value = p.id; $("p-type").value = p.type || "update"; syncPostFields();
        $("p-date").value = p.date || ""; $("p-title").value = p.title || ""; $("p-summary").value = p.summary || "";
        $("p-quarter").value = p.quarter || ""; $("p-status").value = p.status || "drafting";
        $("p-author").value = p.author || ""; $("p-link").value = p.link || ""; $("p-body").value = p.body || "";
        $("p-published").checked = !!p.published; $("p-form-title").textContent = "Editing: " + p.title;
        show("p-cancel", true); pForm.scrollIntoView({ behavior: "smooth" });
      } }),
      h("button", { class: "linkbtn", type: "button", text: "Delete", onclick: () => {
        if (confirm(`Delete "${p.title}"? This can't be undone.`)) run(async () => { await deleteDoc(doc(db, "posts", p.id)); await loadPosts(); }, "Deleted.");
      } })))) : [h("p", { class: "empty", text: "No posts yet. Write your first one above." })]));
}

/* ---------- team (master only) ---------- */
$("e-form").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    const email = $("e-email").value.trim().toLowerCase();
    await setDoc(doc(db, "editors", email), { email, name: $("e-name").value.trim(), addedBy: user.email, addedAt: serverTimestamp() });
    $("e-form").reset(); await loadTeam();
  }, "Added. They can now sign in and edit.");
});
async function loadTeam() {
  const snap = await getDocs(collection(db, "editors"));
  const list = snap.docs.map(d => d.data());
  $("e-list").replaceChildren(...(list.length ? list.map(p => h("div", { class: "admin-row" },
    h("div", {}, h("strong", { text: p.name || p.email }), h("small", { text: p.email })),
    h("div", { class: "acts" }, h("button", { class: "linkbtn", type: "button", text: "Remove", onclick: () => {
      if (confirm(`Remove ${p.email} from the team?`)) run(async () => { await deleteDoc(doc(db, "editors", p.email)); await loadTeam(); }, "Removed.");
    } })))) : [h("p", { class: "empty", text: "No teammates yet. It's just you." })]));
}
