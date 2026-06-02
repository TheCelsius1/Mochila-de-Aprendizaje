import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore, collection, addDoc, serverTimestamp, query, where, onSnapshot, orderBy } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD5a5wXaFrO_Z95dbgtsKxFyKCVyjZxhDU",
  authDomain: "mochilaaprendizaje.firebaseapp.com",
  projectId: "mochilaaprendizaje",
  storageBucket: "mochilaaprendizaje.firebasestorage.app",
  messagingSenderId: "851592969729",
  appId: "1:851592969729:web:901711fe3e7a3daee64a00",
  measurementId: "G-M23VSQGFRS"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export { auth, db, googleProvider, signInWithPopup, signOut, collection, addDoc, serverTimestamp, query, where, onSnapshot, orderBy };
