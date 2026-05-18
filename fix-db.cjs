const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyCcYC7mVbYKyqxn3iSof2pMea2sFqVjzuE",
  authDomain: "appparejas-73323.firebaseapp.com",
  projectId: "appparejas-73323",
  storageBucket: "appparejas-73323.firebasestorage.app",
  messagingSenderId: "294347448141",
  appId: "1:294347448141:web:290c0fa03064e8a40e6104"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function fixDB() {
  console.log('Fixing global/income...');
  await setDoc(doc(db, 'global', 'income'), { value: 0 });
  console.log('Fixed!');
  process.exit(0);
}

fixDB().catch(console.error);
