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
import { useAuth } from './AuthContext';

const DataContext = createContext();

export const useData = () => useContext(DataContext);

const DEFAULT_SAVINGS = [
  { id: 'ahorro-viajes', name: 'Viajes', target: 5000, current: 0, icon: 'Plane', order: 1 },
  { id: 'ahorro-auto',   name: 'Auto',   target: 15000, current: 0, icon: 'Car',   order: 2 },
  { id: 'ahorro-casa',   name: 'Casa',   target: 50000, current: 0, icon: 'Home',  order: 3 }
];

export const DataProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [data, setData] = useState({
    income: 0,
    balance: 0,
    currentMonth: '',
    expenses: [],
    extraIncomes: [],
    history: [],
    savings: DEFAULT_SAVINGS,
    goals: [],
    budgets: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      setData({
        income: 0,
        balance: 0,
        currentMonth: '',
        expenses: [],
        extraIncomes: [],
        history: [],
        savings: DEFAULT_SAVINGS,
        goals: [],
        budgets: []
      });
      return;
    }

    setLoading(true);
    const uid = currentUser.uid;
    const unsubscribes = [];
    const TOTAL_LISTENERS = 7;
    let listenersReady = 0;

    const markReady = () => {
      listenersReady += 1;
      if (listenersReady >= TOTAL_LISTENERS) setLoading(false);
    };

    const coupleRef = doc(db, 'couples', uid);

    // --- Global ---
    const unsubGlobal = onSnapshot(collection(coupleRef, 'global'), 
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
    const expensesQuery = query(collection(coupleRef, 'expenses'), orderBy('date', 'desc'));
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
    const goalsQuery = query(collection(coupleRef, 'goals'), orderBy('createdAt', 'desc'));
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
    const unsubSavings = onSnapshot(collection(coupleRef, 'savings'), 
      async (snapshot) => {
        if (snapshot.empty) {
          for (const saving of DEFAULT_SAVINGS) {
            const { id, ...dataToSave } = saving;
            try {
              await setDoc(doc(coupleRef, 'savings', id), dataToSave);
            } catch (e) {
              console.error('Error guardando ahorro inicial:', e);
            }
          }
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
    const unsubExtra = onSnapshot(collection(coupleRef, 'extraIncomes'), 
      (snapshot) => {
        const extraIncomes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, extraIncomes }));
        markReady();
      },
      (err) => { console.error('Error extra incomes:', err); markReady(); }
    );
    unsubscribes.push(unsubExtra);

    // --- Historial ---
    const historyQuery = query(collection(coupleRef, 'history'), orderBy('timestamp', 'desc'));
    const unsubHistory = onSnapshot(historyQuery, 
      (snapshot) => {
        const history = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, history }));
        markReady();
      },
      (err) => { console.error('Error historial:', err); markReady(); }
    );
    unsubscribes.push(unsubHistory);

    // --- Presupuestos por categoría ---
    const unsubBudgets = onSnapshot(collection(coupleRef, 'budgets'),
      (snapshot) => {
        const budgets = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, budgets }));
        markReady();
      },
      (err) => { console.error('Error presupuestos:', err); markReady(); }
    );
    unsubscribes.push(unsubBudgets);

    const failsafeTimer = setTimeout(() => setLoading(false), 5000);

    return () => {
      clearTimeout(failsafeTimer);
      unsubscribes.forEach(unsub => unsub());
    };
  }, [currentUser]);

  // Helpers para generar referencias correctas
  const getGlobalDoc = (id) => doc(db, 'couples', currentUser.uid, 'global', id);
  const getCol = (colName) => collection(db, 'couples', currentUser.uid, colName);
  const getColDoc = (colName, id) => doc(db, 'couples', currentUser.uid, colName, id);

  const updateIncome = async (amount) => {
    if(!currentUser) return;
    await setDoc(getGlobalDoc('income'), { value: parseFloat(amount) || 0 });
  };

  const updateBalance = async (amount) => {
    if(!currentUser) return;
    await setDoc(getGlobalDoc('balance'), { value: parseFloat(amount) || 0 });
  };

  const addExpense = async (expense) => {
    if(!currentUser) return;
    await addDoc(getCol('expenses'), expense);
  };

  const deleteExpense = async (id) => {
    if(!currentUser) return;
    await deleteDoc(getColDoc('expenses', id));
  };

  const updateCurrentMonth = async (monthName) => {
    if(!currentUser) return;
    await setDoc(getGlobalDoc('month'), { name: monthName });
  };

  const addExtraIncome = async (extra) => {
    if(!currentUser) return;
    await addDoc(getCol('extraIncomes'), {
      ...extra,
      amount: parseFloat(extra.amount) || 0,
      date: new Date().toISOString()
    });
  };

  const deleteExtraIncome = async (id) => {
    if(!currentUser) return;
    await deleteDoc(getColDoc('extraIncomes', id));
  };

  const closeMonth = async () => {
    if(!currentUser) return;
    const totalExtra = data.extraIncomes.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
    const totalInc = (parseFloat(data.income) || 0) + totalExtra;
    const totalExp = data.expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    
    await addDoc(getCol('history'), {
      month: data.currentMonth,
      income: totalInc,
      expenses: totalExp,
      balance: (parseFloat(data.balance) || 0) + totalInc,
      timestamp: new Date().toISOString()
    });

    const expenseDocs = await getDocs(getCol('expenses'));
    for (const d of expenseDocs.docs) {
      await deleteDoc(d.ref);
    }

    const extraDocs = await getDocs(getCol('extraIncomes'));
    for (const d of extraDocs.docs) {
      await deleteDoc(d.ref);
    }
  };

  const addSavingContribution = async (id, amount) => {
    if(!currentUser) return;
    await updateDoc(getColDoc('savings', id), {
      current: increment(parseFloat(amount) || 0)
    });
  };

  const addSaving = async (savingData) => {
    if(!currentUser) return;
    const { id, ...dataToSave } = savingData;
    const docId = id || `saving-${Date.now()}`;
    await setDoc(getColDoc('savings', docId), {
      ...dataToSave,
      current: dataToSave.current || 0,
      order: dataToSave.order || (data.savings.length + 1)
    });
  };

  const deleteSaving = async (id) => {
    if(!currentUser) return;
    await deleteDoc(getColDoc('savings', id));
  };

  const updateSavingTarget = async (id, newTarget) => {
    if(!currentUser) return;
    await updateDoc(getColDoc('savings', id), {
      target: parseFloat(newTarget) || 0
    });
  };

  const addGoal = async (title) => {
    if(!currentUser) return;
    await addDoc(getCol('goals'), {
      title,
      completed: false,
      createdAt: new Date().toISOString()
    });
  };

  const toggleGoal = async (id) => {
    if(!currentUser) return;
    const goal = data.goals.find(g => g.id === id);
    if (goal) {
      await updateDoc(getColDoc('goals', id), {
        completed: !goal.completed
      });
    }
  };

  const deleteGoal = async (id) => {
    if(!currentUser) return;
    await deleteDoc(getColDoc('goals', id));
  };

  const setBudgetLimit = async (category, limit) => {
    if(!currentUser) return;
    await setDoc(getColDoc('budgets', category), {
      category,
      limit: parseFloat(limit) || 0
    });
  };

  const deleteBudgetLimit = async (category) => {
    if(!currentUser) return;
    await deleteDoc(getColDoc('budgets', category));
  };

  const totalExtraIncome = data.extraIncomes.reduce(
    (sum, inc) => sum + (parseFloat(inc.amount) || 0), 0
  );
  const totalIncome = (parseFloat(data.income) || 0) + totalExtraIncome;
  
  const totalExpenses = data.expenses.reduce(
    (sum, exp) => sum + (parseFloat(exp.amount) || 0), 0
  );
  const availableBalance =
    (parseFloat(data.balance) || 0) + totalIncome;

  const expensesByCategory = data.expenses.reduce((acc, exp) => {
    const cat = exp.category || 'otros';
    acc[cat] = (acc[cat] || 0) + (parseFloat(exp.amount) || 0);
    return acc;
  }, {});

  const value = {
    ...data,
    totalExpenses,
    availableBalance,
    expensesByCategory,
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
    setBudgetLimit,
    deleteBudgetLimit,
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
          background: 'var(--bg-main, #EAF6F5)',
          color: 'var(--primary-color, #5FBDB8)'
        }}>
          <div style={{
            width: '48px', height: '48px',
            border: '4px solid #D3EDEB',
            borderTop: '4px solid #5FBDB8',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>Cargando datos...</p>
        </div>
      )}
    </DataContext.Provider>
  );
};
