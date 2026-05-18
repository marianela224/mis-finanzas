// Script para inicializar la base de datos Firestore con los datos base de la app pareja
// Ejecutar con: node init-db.cjs

const { initializeApp } = require('firebase/app');
const { getFirestore, setDoc, doc, getDoc } = require('firebase/firestore');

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

async function initDB() {
  console.log('🚀 Inicializando base de datos Firebase...\n');

  // --- Global: Ingresos y Saldo ---
  const incomeRef = doc(db, 'global', 'income');
  const incomeSnap = await getDoc(incomeRef);
  if (!incomeSnap.exists()) {
    await setDoc(incomeRef, { value: 0 });
    console.log('✅ global/income creado (value: 0)');
  } else {
    console.log('ℹ️  global/income ya existe:', incomeSnap.data());
  }

  const balanceRef = doc(db, 'global', 'balance');
  const balanceSnap = await getDoc(balanceRef);
  if (!balanceSnap.exists()) {
    await setDoc(balanceRef, { value: 0 });
    console.log('✅ global/balance creado (value: 0)');
  } else {
    console.log('ℹ️  global/balance ya existe:', balanceSnap.data());
  }

  // --- Ahorros ---
  const defaultSavings = [
    { id: 'ahorro-viajes', name: 'Viajes',  target: 5000,  current: 0, icon: 'Plane', order: 1 },
    { id: 'ahorro-auto',   name: 'Auto',    target: 15000, current: 0, icon: 'Car',   order: 2 },
    { id: 'ahorro-casa',   name: 'Casa',    target: 50000, current: 0, icon: 'Home',  order: 3 }
  ];

  for (const saving of defaultSavings) {
    const { id, ...data } = saving;
    const ref = doc(db, 'savings', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, data);
      console.log(`✅ savings/${id} creado`);
    } else {
      console.log(`ℹ️  savings/${id} ya existe:`, snap.data());
    }
  }

  console.log('\n🎉 ¡Base de datos inicializada correctamente!');
  console.log('   Colecciones creadas: global, savings');
  console.log('   Las colecciones "expenses" y "goals" se crearán cuando agregues datos.');
  process.exit(0);
}

initDB().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
