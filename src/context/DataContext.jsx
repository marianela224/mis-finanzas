import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../config/firebase';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  increment,
  query,
  orderBy,
  enableNetwork,
  disableNetwork
} from 'firebase/firestore';

const DataContext = createContext();

export const useData = () => useContext(DataContext);

// Valores por defecto de ahorros (se muestran inmediatamente mientras carga Firebase)
const DEFAULT_SAVINGS = [
  { id: 'ahorro-viajes', name: 'Viajes', target: 5000, current: 0, icon: 'Plane', order: 1 },
  { id: 'ahorro-auto',   name: 'Auto',   target: 15000, current: 0, icon: 'Car',   order: 2 },
  { id: 'ahorro-casa',   name: 'Casa',   target: 50000, current: 0, icon: 'Home',  order: 3 }
];

export const DataProvider = ({ children }) => {
  const [data, setData] = useState({
    income: 0,
    balance: 0,
    expenses: [],
    savings: DEFAULT_SAVINGS, // ← Mostramos los ahorros INMEDIATAMENTE sin esperar a Firebase
    goals: []
  });
  const [loading, setLoading] = useState(true);
  const [listenersReady, setListenersReady] = useState(0); // Contador de listeners listos

  useEffect(() => {
    const unsubscribes = [];
    const TOTAL_LISTENERS = 4;

    const markReady = () => {
      setListenersReady(prev => {
        const next = prev + 1;
        if (next >= TOTAL_LISTENERS) setLoading(false); // Quitar loading cuando todos respondan
        return next;
      });
    };

    // --- Global: Ingresos y Saldo ---
    const unsubGlobal = onSnapshot(collection(db, 'global'), 
      (snapshot) => {
        let newGlobal = { income: 0, balance: 0 };
        snapshot.forEach((d) => {
          if (d.id === 'income') newGlobal.income = d.data().value || 0;
          if (d.id === 'balance') newGlobal.balance = d.data().value || 0;
        });
        setData(prev => ({ ...prev, ...newGlobal }));
        markReady();
      },
      (err) => { console.error('Error global:', err); markReady(); }
    );
    unsubscribes.push(unsubGlobal);

    // --- Gastos ---
    const expensesQuery = query(collection(db, 'expenses'), orderBy('date', 'desc'));
    const unsubExpenses = onSnapshot(expensesQuery, 
      (snapshot) => {
        const expenses = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, expenses }));
        markReady();
      },
      (err) => { console.error('Error gastos:', err); markReady(); }
    );
    unsubscribes.push(unsubExpenses);

    // --- Metas ---
    const goalsQuery = query(collection(db, 'goals'), orderBy('createdAt', 'desc'));
    const unsubGoals = onSnapshot(goalsQuery, 
      (snapshot) => {
        const goals = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, goals }));
        markReady();
      },
      (err) => { console.error('Error metas:', err); markReady(); }
    );
    unsubscribes.push(unsubGoals);

    // --- Ahorros ---
    const unsubSavings = onSnapshot(collection(db, 'savings'), 
      async (snapshot) => {
        if (snapshot.empty) {
          // Base de datos vacía: inicializar con datos por defecto
          for (const saving of DEFAULT_SAVINGS) {
            const { id, ...dataToSave } = saving;
            try {
              await setDoc(doc(db, 'savings', id), dataToSave);
            } catch (e) {
              console.error('Error guardando ahorro inicial:', e);
            }
          }
          // El propio listener recibirá el update cuando se guarden
        } else {
          const savings = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          savings.sort((a, b) => (a.order || 0) - (b.order || 0));
          setData(prev => ({ ...prev, savings }));
        }
        markReady();
      },
      (err) => { console.error('Error ahorros:', err); markReady(); }
    );
    unsubscribes.push(unsubSavings);

    // Failsafe: si Firebase tarda más de 5 segundos en responder, quitar el loading
    const failsafeTimer = setTimeout(() => setLoading(false), 5000);

    return () => {
      clearTimeout(failsafeTimer);
      unsubscribes.forEach(unsub => unsub());
    };
  }, []);

  // ─── Acciones ──────────────────────────────────────────────

  const updateIncome = async (amount) => {
    await setDoc(doc(db, 'global', 'income'), { value: parseFloat(amount) });
  };

  const updateBalance = async (amount) => {
    await setDoc(doc(db, 'global', 'balance'), { value: parseFloat(amount) });
  };

  const addExpense = async (expense) => {
    await addDoc(collection(db, 'expenses'), expense);
  };

  const addSavingContribution = async (id, amount) => {
    await updateDoc(doc(db, 'savings', id), {
      current: increment(parseFloat(amount))
    });
  };

  const updateSavingTarget = async (id, newTarget) => {
    await updateDoc(doc(db, 'savings', id), {
      target: parseFloat(newTarget)
    });
  };

  const addGoal = async (title) => {
    await addDoc(collection(db, 'goals'), {
      title,
      completed: false,
      createdAt: new Date().toISOString()
    });
  };

  const toggleGoal = async (id) => {
    const goal = data.goals.find(g => g.id === id);
    if (goal) {
      await updateDoc(doc(db, 'goals', id), {
        completed: !goal.completed
      });
    }
  };

  const deleteGoal = async (id) => {
    await deleteDoc(doc(db, 'goals', id));
  };

  // ─── Cálculos derivados ───────────────────────────────────

  const totalExpenses = data.expenses.reduce(
    (sum, exp) => sum + parseFloat(exp.amount || 0), 0
  );
  const availableBalance =
    parseFloat(data.balance) + parseFloat(data.income) - totalExpenses;

  const value = {
    ...data,
    totalExpenses,
    availableBalance,
    updateIncome,
    updateBalance,
    addExpense,
    addSavingContribution,
    updateSavingTarget,
    addGoal,
    toggleGoal,
    deleteGoal
  };

  return (
    <DataContext.Provider value={value}>
      {!loading ? children : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          gap: '16px',
          background: 'var(--bg-color, #f7f5fa)',
          color: 'var(--primary-color, #a388e8)'
        }}>
          <div style={{
            width: '48px', height: '48px',
            border: '4px solid #e8e0f7',
            borderTop: '4px solid #a388e8',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>Conectando con la nube...</p>
        </div>
      )}
    </DataContext.Provider>
  );
};
