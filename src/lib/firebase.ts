import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, collection, addDoc, query, where, onSnapshot, deleteDoc, doc, updateDoc, getDoc, getDocs, setDoc, orderBy, Timestamp } from 'firebase/firestore';

// We'll try to import the config. If it doesn't exist, we'll use a mock or handle it gracefully.
import firebaseConfig from '../../firebase-applet-config.json';

const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null;
export const googleProvider = new GoogleAuthProvider();

export const signIn = async () => {
  if (!auth) throw new Error('Firebase not initialized');
  return signInWithPopup(auth, googleProvider);
};

export const logOut = async () => {
  if (!auth) throw new Error('Firebase not initialized');
  return signOut(auth);
};

export { onAuthStateChanged };
export type { User };
