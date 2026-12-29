// Firestore reads used by the public pages and by the command palette / terminal.
// Same collections as before: "posts" (published only) and "tracker".
import { db, configured } from "./firebase.js";
import { collection, getDocs, getDoc, doc, query, where }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { byDateDesc } from "./render.js";

export { configured };

export async function fetchPosts() {
  const snap = await getDocs(query(collection(db, "posts"), where("published", "==", true)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort(byDateDesc);
}
export async function fetchTracker() {
  const snap = await getDocs(collection(db, "tracker"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
}
export async function fetchPost(id) {
  const snap = await getDoc(doc(db, "posts", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
