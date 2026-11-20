import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../config/firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser
} from 'firebase/auth';
import { doc, setDoc, onSnapshot, collection, getDocs, writeBatch, deleteDoc } from 'firebase/firestore';
import { TERMS_VERSION } from '../config/legal';

// Todas las colecciones que guarda la app dentro de cada cuenta (se borran al eliminar la cuenta)
const ACCOUNT_COLLECTIONS = [
  'global', 'expenses', 'goals', 'extraIncomes', 'history',
  'customCategories', 'fixedExpenses', 'savings'
];

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [coupleData, setCoupleData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeDoc = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        // Escuchar los datos adicionales de la pareja en tiempo real
        unsubscribeDoc = onSnapshot(doc(db, 'couples', user.uid), (docSnap) => {
          if (docSnap.exists()) {
            setCoupleData(docSnap.data());
          }
        });
      } else {
        if (unsubscribeDoc) unsubscribeDoc();
        setCoupleData(null);
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  const login = async (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email, password, person1, person2 = null) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Crear el documento de la cuenta (individual o en pareja) en Firestore
    await setDoc(doc(db, 'couples', user.uid), {
      email,
      person1,
      person2: person2 || null,
      accountType: person2 ? 'couple' : 'solo',
      createdAt: new Date().toISOString(),
      acceptedTermsAt: new Date().toISOString(),
      acceptedTermsVersion: TERMS_VERSION
    });

    return userCredential;
  };

  const logout = () => {
    return signOut(auth);
  };

  const resetPassword = (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  // Borra todos los datos de la cuenta y después el usuario. Pide la contraseña otra vez
  // porque Firebase exige un inicio de sesión reciente para eliminar una cuenta.
  const deleteAccount = async (password) => {
    const user = auth.currentUser;
    if (!user) throw new Error('No hay sesión iniciada');

    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);

    // Evita que la app vuelva a crear los ahorros de ejemplo mientras se borra todo
    sessionStorage.setItem('deletingAccount', '1');
    try {
      for (const name of ACCOUNT_COLLECTIONS) {
        const snap = await getDocs(collection(db, 'couples', user.uid, name));
        let batch = writeBatch(db);
        let count = 0;
        for (const d of snap.docs) {
          batch.delete(d.ref);
          count += 1;
          if (count === 400) {
            await batch.commit();
            batch = writeBatch(db);
            count = 0;
          }
        }
        if (count > 0) await batch.commit();
      }
      await deleteDoc(doc(db, 'couples', user.uid));
      await deleteUser(user);
    } finally {
      sessionStorage.removeItem('deletingAccount');
    }
  };

  const value = {
    currentUser,
    coupleData,
    login,
    register,
    logout,
    resetPassword,
    deleteAccount,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
