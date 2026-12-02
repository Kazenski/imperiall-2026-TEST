// Ponto único de acesso a dados. O nome ficou por compatibilidade: por baixo é
// SUPABASE (Postgres + Auth + Storage + Realtime) via js/core/*-compat.js, que
// emulam a API do Firebase que o restante do código importa. Não reintroduza o SDK
// do Firebase aqui — toda a camada está documentada no AGENTS.md (§4).
import { supabase } from './supabase.js';
import * as authCompat from './auth-compat.js';
import {
    collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc,
    query, where, serverTimestamp, documentId, increment, runTransaction,
    writeBatch, orderBy, limit, deleteField, onSnapshot, addDoc,
    arrayUnion, arrayRemove, Timestamp
} from './firestore-compat.js';
import { ref, uploadBytes, getDownloadURL, deleteObject } from './storage-compat.js';
import {
    ref as rtdbRef, push, set, onValue, off, query as rtdbQuery,
    limitToLast, serverTimestamp as rtdbServerTimestamp
} from './rtdb-compat.js';

// `auth` aceita tanto o estilo modular (onAuthStateChanged(auth, cb)) quanto
// auth.onAuthStateChanged(cb) / auth.currentUser.
const auth = new Proxy(supabase.auth, {
    get(target, prop) {
        if (Object.prototype.hasOwnProperty.call(authCompat, prop)) {
            const v = authCompat[prop];
            if (typeof v === 'function') return v.bind(null, target);
        }
        return target[prop];
    }
});

const {
    signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut,
    signInWithPopup, GoogleAuthProvider, signInWithGoogle
} = authCompat;

export { supabase };
export const app = supabase;
export const db = supabase;
export { auth };
export const storage = supabase.storage;
export const rtdb = supabase;

export {
    collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc,
    query, where, serverTimestamp, documentId, increment, runTransaction,
    writeBatch, orderBy, limit, deleteField, onSnapshot, addDoc,
    arrayUnion, arrayRemove, Timestamp,
    ref, uploadBytes, getDownloadURL, deleteObject,
    signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut,
    signInWithPopup, GoogleAuthProvider, signInWithGoogle
};

export { rtdbRef, push, set, onValue, off, rtdbQuery, limitToLast, rtdbServerTimestamp };
