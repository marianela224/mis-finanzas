// Script para migrar datos desde las colecciones root hacia una cuenta específica de pareja
// Ejecutar con: node migrate-db.cjs <EMAIL> <PASSWORD>

const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, setDoc, doc } = require('firebase/firestore');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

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
const auth = getAuth(app);

async function migrateDB() {
  const args = process.argv.slice(2);
  const email = args[0];
  const password = args[1];

  if (!email || !password) {
    console.error('❌ Error: Debes proporcionar el correo y la contraseña.');
    console.error('Uso: node migrate-db.cjs <EMAIL> <PASSWORD>');
    return;
  }

  console.log(`🔐 Autenticando como ${email}...`);
  let uid;
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    uid = userCredential.user.uid;
    console.log(`✅ Autenticado exitosamente. UID: ${uid}`);
  } catch (error) {
    console.error('❌ Error de autenticación:', error.message);
    console.error('👉 Asegúrate de escribir tu correo y contraseña reales, NO "tu_correo@ejemplo.com".');
    return;
  }

  console.log(`\n🚀 Iniciando migración de datos para la pareja...`);

  const coupleRef = doc(db, 'couples', uid);
  const collectionsToMigrate = ['global', 'expenses', 'savings', 'goals', 'extraIncomes', 'history'];

  try {
    for (const colName of collectionsToMigrate) {
      console.log(`Migrando colección: ${colName}...`);
      const rootColRef = collection(db, colName);
      const snapshot = await getDocs(rootColRef);
      
      if (snapshot.empty) {
        console.log(`  - No hay documentos en '${colName}'`);
        continue;
      }

      const destColRef = collection(coupleRef, colName);
      
      for (const document of snapshot.docs) {
        const data = document.data();
        const destDocRef = doc(destColRef, document.id);
        await setDoc(destDocRef, data);
        console.log(`  ✅ Migrado: ${colName}/${document.id}`);
      }
    }

    console.log('\n🎉 ¡Migración completada con éxito!');
    console.log('Nota: Los datos antiguos en las colecciones root aún existen.');
    console.log('Puedes borrarlos manualmente desde Firebase Console cuando confirmes que todo funciona bien.');
    
    // Cerramos el proceso de forma limpia después de un pequeño retraso para evitar el assertion error
    setTimeout(() => process.exit(0), 500);
  } catch (error) {
    console.error('❌ Error durante la migración:', error.message);
    console.error('💡 Nota: Si dice "PERMISSION_DENIED", significa que Firebase aún está usando las reglas de seguridad antiguas en el servidor.');
    console.error('Por favor ve a Firebase Console > Firestore Database > Rules, y copia ahí el contenido actual del archivo firestore.rules de tu proyecto, luego dale a "Publicar".');
    
    setTimeout(() => process.exit(1), 500);
  }
}

migrateDB();
