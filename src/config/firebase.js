import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCcYC7mVbYKyqxn3iSof2pMea2sFqVjzuE",
  authDomain: "appparejas-73323.firebaseapp.com",
  databaseURL: "https://appparejas-73323-default-rtdb.firebaseio.com",
  projectId: "appparejas-73323",
  storageBucket: "appparejas-73323.firebasestorage.app",
  messagingSenderId: "294347448141",
  appId: "1:294347448141:web:290c0fa03064e8a40e6104",
  measurementId: "G-BJM5FZGY3P"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
