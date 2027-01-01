import { initializeApp } from "firebase/app";
import {
  getAuth, GoogleAuthProvider,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signOut, onAuthStateChanged
} from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { getMessaging, getToken, isSupported } from "firebase/messaging";

// Firebase Web config (public client configuration; Firestore Rules protect user data).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyD7zSd65y4y5QP9sgwuNKd4pahRpvRtUEc",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "planner-2027-9c3b6.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "planner-2027-9c3b6",
  messagingSenderId: "678560645853",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:678560645853:web:cf2f367a1bedce01111134"
};
export const firebaseReady = Object.values(firebaseConfig).every(Boolean);
const app = firebaseReady ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const watchAuth = (callback) => auth ? onAuthStateChanged(auth, callback) : () => callback(null);
export const registerEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const loginEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const loginGoogle = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);
// Web Push: the VAPID key is public and is safe to ship in the client.
export const enablePlannerPush = async () => {
  if (!app || !auth?.currentUser || !db || typeof window === "undefined" || !("serviceWorker" in navigator)) {
    throw new Error("push-not-supported");
  }
  if (!(await isSupported())) throw new Error("push-not-supported");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("permission-denied");
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: "BB1Z37tf0HaXHPXf_GhjCnHtz0XAjVknTGcGgynzNhC0IZja0XHDRcyojGg_nR7JyVi_JCvELztRHOWjT0bAcM8",
    serviceWorkerRegistration: registration
  });
  if (!token) throw new Error("token-unavailable");
  const tokenId = encodeURIComponent(token).slice(0, 900);
  await setDoc(doc(db, "users", auth.currentUser.uid, "pushTokens", tokenId), {
    token, platform: "web", updatedAt: serverTimestamp(), enabled: true
  }, { merge: true });
  return true;
};
