// 1) In the Firebase console: Project settings > General > Your apps > Web app (</>)
// 2) Copy the config values it shows you into the object below.
// These values are safe to publish; the Firestore rules are what protect your data.

export const firebaseConfig = {
  apiKey: "AIzaSyA9sLjc6hT2YktffsLmH5JB62pywHGUk34",
  authDomain: "moore4usg-87f0e.firebaseapp.com",
  projectId: "moore4usg-87f0e",
  storageBucket: "moore4usg-87f0e.firebasestorage.app",
  messagingSenderId: "424221878390",
  appId: "1:424221878390:web:33bcd3d5ed6c16fffc9757",
  measurementId: "G-SG07RZCKRF"
};

// The master account. Must match the email in firestore.rules.
export const MASTER_EMAIL = "moorecj@uchicago.edu";
