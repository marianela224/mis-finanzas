const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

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

async function checkDB() {
  console.log('--- GLOBAL ---');
  const globalSnap = await getDocs(collection(db, 'global'));
  globalSnap.forEach(doc => console.log(`${doc.id}:`, doc.data()));

  console.log('\n--- EXPENSES ---');
  const expensesSnap = await getDocs(collection(db, 'expenses'));
  let total = 0;
  expensesSnap.forEach(doc => {
    const data = doc.data();
    console.log(`${doc.id}:`, data);
    total += parseFloat(data.amount || 0);
  });
  console.log('TOTAL EXPENSES:', total);

  process.exit(0);
}

checkDB().catch(console.error);
