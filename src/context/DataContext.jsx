import { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../config/firebase';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs,
  increment,
  query,
  orderBy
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
    currentMonth: '',
    expenses: [],
    extraIncomes: [],
    history: [],
    savings: DEFAULT_SAVINGS,
    goals: []
  });
  const [loading, setLoading] = useState(true);
  const listenersReadyRef = { current: 0 }; // Usamos una referencia para evitar renderizados innecesarios del contador

  useEffect(() => {
    const unsubscribes = [];
    const TOTAL_LISTENERS = 6;

    const markReady = () => {
      listenersReadyRef.current += 1;
      if (listenersReadyRef.current >= TOTAL_LISTENERS) setLoading(false);
    };

    // --- Global: Ingresos y Saldo ---
    const unsubGlobal = onSnapshot(collection(db, 'global'), 
      (snapshot) => {
        let newGlobal = { income: 0, balance: 0, currentMonth: '' };
        snapshot.forEach((d) => {
          if (d.id === 'income') newGlobal.income = d.data().value || 0;
          if (d.id === 'balance') newGlobal.balance = d.data().value || 0;
          if (d.id === 'month') newGlobal.currentMonth = d.data().name || '';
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

    // --- Ingresos Extra ---
    const unsubExtra = onSnapshot(collection(db, 'extraIncomes'), 
      (snapshot) => {
        const extraIncomes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, extraIncomes }));
        markReady();
      },
      (err) => { console.error('Error extra incomes:', err); markReady(); }
    );
    unsubscribes.push(unsubExtra);

    // --- Historial ---
    const historyQuery = query(collection(db, 'history'), orderBy('timestamp', 'desc'));
    const unsubHistory = onSnapshot(historyQuery, 
      (snapshot) => {
        const history = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, history }));
        markReady();
      },
      (err) => { console.error('Error historial:', err); markReady(); }
    );
    unsubscribes.push(unsubHistory);

    // Failsafe: si Firebase tarda más de 5 segundos en responder, quitar el loading
    const failsafeTimer = setTimeout(() => setLoading(false), 5000);

    return () => {
      clearTimeout(failsafeTimer);
      unsubscribes.forEach(unsub => unsub());
    };
  }, []);

  // ─── Acciones ──────────────────────────────────────────────

  const updateIncome = async (amount) => {
    await setDoc(doc(db, 'global', 'income'), { value: parseFloat(amount) || 0 });
  };

  const updateBalance = async (amount) => {
    await setDoc(doc(db, 'global', 'balance'), { value: parseFloat(amount) || 0 });
  };

  const addExpense = async (expense) => {
    await addDoc(collection(db, 'expenses'), expense);
  };

  const deleteExpense = async (id) => {
    await deleteDoc(doc(db, 'expenses', id));
  };

  const updateCurrentMonth = async (monthName) => {
    await setDoc(doc(db, 'global', 'month'), { name: monthName });
  };

  const addExtraIncome = async (extra) => {
    await addDoc(collection(db, 'extraIncomes'), {
      ...extra,
      amount: parseFloat(extra.amount) || 0,
      date: new Date().toISOString()
    });
  };

  const deleteExtraIncome = async (id) => {
    await deleteDoc(doc(db, 'extraIncomes', id));
  };

  const closeMonth = async () => {
    const totalExtra = data.extraIncomes.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
    const totalInc = (parseFloat(data.income) || 0) + totalExtra;
    const totalExp = data.expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    
    // 1. Guardar en el historial
    await addDoc(collection(db, 'history'), {
      month: data.currentMonth,
      income: totalInc,
      expenses: totalExp,
      balance: (parseFloat(data.balance) || 0) + totalInc,
      timestamp: new Date().toISOString()
    });

    // 2. Limpiar gastos del mes actual
    const expenseDocs = await getDocs(collection(db, 'expenses'));
    for (const d of expenseDocs.docs) {
      await deleteDoc(doc(db, 'expenses', d.id));
    }

    // 3. Limpiar ingresos extra del mes actual
    const extraDocs = await getDocs(collection(db, 'extraIncomes'));
    for (const d of extraDocs.docs) {
      await deleteDoc(doc(db, 'extraIncomes', d.id));
    }

    console.log('Mes cerrado con éxito.');
  };

  const addSavingContribution = async (id, amount) => {
    await updateDoc(doc(db, 'savings', id), {
      current: increment(parseFloat(amount) || 0)
    });
  };

  const addSaving = async (savingData) => {
    const { id, ...dataToSave } = savingData;
    // Si no tiene id, generamos uno basado en el nombre
    const docId = id || `saving-${Date.now()}`;
    await setDoc(doc(db, 'savings', docId), {
      ...dataToSave,
      current: dataToSave.current || 0,
      order: dataToSave.order || (data.savings.length + 1)
    });
  };

  const deleteSaving = async (id) => {
    await deleteDoc(doc(db, 'savings', id));
  };

  const updateSavingTarget = async (id, newTarget) => {
    await updateDoc(doc(db, 'savings', id), {
      target: parseFloat(newTarget) || 0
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

  const totalExtraIncome = data.extraIncomes.reduce(
    (sum, inc) => sum + (parseFloat(inc.amount) || 0), 0
  );
  const totalIncome = (parseFloat(data.income) || 0) + totalExtraIncome;
  
  const totalExpenses = data.expenses.reduce(
    (sum, exp) => sum + (parseFloat(exp.amount) || 0), 0
  );
  const availableBalance =
    (parseFloat(data.balance) || 0) + totalIncome;

  const value = {
    ...data,
    totalExpenses,
    availableBalance,
    updateIncome,
    updateBalance,
    addExpense,
    deleteExpense,
    updateCurrentMonth,
    addExtraIncome,
    deleteExtraIncome,
    closeMonth,
    addSavingContribution,
    addSaving,
    deleteSaving,
    updateSavingTarget,
    addGoal,
    toggleGoal,
    deleteGoal,
    totalExtraIncome,
    totalIncome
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
