import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  GoogleAuthProvider,
  linkWithPopup,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  persistentSingleTabManager,
  getFirestore,
  collection,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  where,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch
} from "firebase/firestore";

const manualConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAkhtbrwMz_PYOracCT6vB8T4pEm-5Txo8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "backofficedelfinacon.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "backofficedelfinacon",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "backofficedelfinacon.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "519349252286",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:519349252286:web:d4be083c9117e14aa9eeef",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-HHYG516JMK"
};

// Selección de configuración
let firebaseConfig = manualConfig;
if (typeof __firebase_config !== 'undefined') {
  try {
    firebaseConfig = JSON.parse(__firebase_config);
  } catch (e) {
    console.warn("Error parseando __firebase_config:", e);
  }
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Persistencia offline: multi-tab -> fallback single-tab (Safari iOS standalone) -> memoria
let db;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch (multiTabErr) {
  console.warn("Persistencia multi-tab no disponible, probando single-tab:", multiTabErr);
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentSingleTabManager()
      })
    });
  } catch (singleTabErr) {
    console.warn("No se pudo inicializar persistencia offline, usando memoria:", singleTabErr);
    db = getFirestore(app);
  }
}

const appId = typeof __app_id !== 'undefined' ? __app_id : 'delfina-concept-prod';

export {
  auth,
  db,
  appId,
  collection,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  where,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  GoogleAuthProvider,
  linkWithPopup,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
};
