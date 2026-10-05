import { createContext, useContext, useState, useEffect, useRef } from 'react';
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
  orderBy,
  writeBatch,
  runTransaction
} from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { round2, parseAmount } from '../utils/money';
import { categoryKeyOf, categoryLabelOf, slugify, normalizeCustomName } from '../utils/categories';
import { fixedInstanceId } from '../utils/fixed';

const DataContext = createContext();

export const useData = () => useContext(DataContext);

const DEFAULT_SAVINGS = [
  { id: 'ahorro-viajes', name: 'Viajes', target: 5000, current: 0, icon: 'Plane', order: 1 },
  { id: 'ahorro-auto',   name: 'Auto',   target: 15000, current: 0, icon: 'Car',   order: 2 },
  { id: 'ahorro-casa',   name: 'Casa',   target: 50000, current: 0, icon: 'Home',  order: 3 }
];

const EMPTY_DATA = {
  balance: 0,
  balanceUsd: 0,
  rate: 0,
  currentMonth: '',
  expenses: [],
  extraIncomes: [],
  history: [],
  savings: DEFAULT_SAVINGS,
  goals: [],
  budgets: [],
  customCategories: [],
  fixedExpenses: []
};

const TOTAL_LISTENERS = 9;
const BATCH_LIMIT = 400;

const currencyOf = (item) => (item.currency === 'USD' ? 'USD' : 'ARS');

const sumBy = (list, currency) =>
  round2(
    list
      .filter((item) => currencyOf(item) === currency)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  );

const totalsOf = (list) => ({ ARS: sumBy(list, 'ARS'), USD: sumBy(list, 'USD') });

// Un gasto fijo recién se descuenta del saldo cuando se marca como pagado.
const isCounted = (expense) => !expense.fixed || expense.status === 'paid';

const instanceFromTemplate = (template) => ({
  fixed: true,
  fixedId: template.id,
  status: 'pending',
  paidBy: null,
  user: null,
  paidAt: null,
  description: template.name,
  amount: Number(template.amount) || 0,
  currency: currencyOf(template),
  category: template.category || 'otros',
  customCategory: template.customCategory || null,
  platform: template.platform || null,
  dueDay: template.dueDay || null,
  defaultPayer: template.defaultPayer || 'p1',
  date: new Date().toISOString()
});

export const DataProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const creatingInstances = useRef(new Set());

  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      setData(EMPTY_DATA);
      return;
    }

    setLoading(true);
    const uid = currentUser.uid;
    const unsubscribes = [];
    let listenersReady = 0;

    const markReady = () => {
      listenersReady += 1;
      if (listenersReady >= TOTAL_LISTENERS) setLoading(false);
    };

    const coupleRef = doc(db, 'couples', uid);

    const listenCollection = (name, key, q = collection(coupleRef, name)) => {
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setData((prev) => ({ ...prev, [key]: items }));
          markReady();
        },
        (err) => { console.error(`Error ${name}:`, err); markReady(); }
      );
      unsubscribes.push(unsub);
    };

    // --- Global (saldo en pesos/dólares, cotización, mes) ---
    unsubscribes.push(onSnapshot(
      collection(coupleRef, 'global'),
      (snapshot) => {
        const next = { balance: 0, balanceUsd: 0, rate: 0, currentMonth: '' };
        snapshot.forEach((d) => {
          if (d.id === 'balance') next.balance = Number(d.data().value) || 0;
          if (d.id === 'balanceUsd') next.balanceUsd = Number(d.data().value) || 0;
          if (d.id === 'rate') next.rate = Number(d.data().value) || 0;
          if (d.id === 'month') next.currentMonth = d.data().name || '';
        });
        setData((prev) => ({ ...prev, ...next }));
        markReady();
      },
      (err) => { console.error('Error global:', err); markReady(); }
    ));

    listenCollection('expenses', 'expenses', query(collection(coupleRef, 'expenses'), orderBy('date', 'desc')));
    listenCollection('goals', 'goals', query(collection(coupleRef, 'goals'), orderBy('createdAt', 'desc')));
    listenCollection('extraIncomes', 'extraIncomes');
    listenCollection('history', 'history', query(collection(coupleRef, 'history'), orderBy('timestamp', 'desc')));
    listenCollection('budgets', 'budgets');
    listenCollection('customCategories', 'customCategories');
    listenCollection('fixedExpenses', 'fixedExpenses');

    // --- Ahorros (crea los de ejemplo la primera vez) ---
    unsubscribes.push(onSnapshot(
      collection(coupleRef, 'savings'),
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
          const savings = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          savings.sort((a, b) => (a.order || 0) - (b.order || 0));
          setData((prev) => ({ ...prev, savings }));
        }
        markReady();
      },
      (err) => { console.error('Error ahorros:', err); markReady(); }
    ));

    const failsafeTimer = setTimeout(() => setLoading(false), 5000);

    return () => {
      clearTimeout(failsafeTimer);
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [currentUser]);

  // Helpers para generar referencias correctas
  const getGlobalDoc = (id) => doc(db, 'couples', currentUser.uid, 'global', id);
  const getCol = (colName) => collection(db, 'couples', currentUser.uid, colName);
  const getColDoc = (colName, id) => doc(db, 'couples', currentUser.uid, colName, id);

  // --- Gastos fijos: cada mes (período) se crea sola una copia pendiente ---
  useEffect(() => {
    if (!currentUser || loading) return;
    data.fixedExpenses
      .filter((t) => t.active !== false)
      .forEach((template) => {
        const instanceId = fixedInstanceId(template.id);
        if (data.expenses.some((e) => e.id === instanceId)) return;
        if (creatingInstances.current.has(instanceId)) return;
        creatingInstances.current.add(instanceId);
        const ref = getColDoc('expenses', instanceId);
        runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists()) tx.set(ref, instanceFromTemplate(template));
        })
          .catch((e) => console.error('Error creando gasto fijo del mes:', e))
          .finally(() => creatingInstances.current.delete(instanceId));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, loading, data.fixedExpenses, data.expenses]);

  const deleteDocsInBatches = async (refs) => {
    for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
      const batch = writeBatch(db);
      refs.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  };

  // --- Saldo, cotización y mes ---
  const updateBalance = async (amount, currency = 'ARS') => {
    if (!currentUser) return;
    const docId = currency === 'USD' ? 'balanceUsd' : 'balance';
    await setDoc(getGlobalDoc(docId), { value: parseAmount(amount) });
  };

  const updateRate = async (amount) => {
    if (!currentUser) return;
    await setDoc(getGlobalDoc('rate'), { value: parseAmount(amount) });
  };

  const updateCurrentMonth = async (monthName) => {
    if (!currentUser) return;
    await setDoc(getGlobalDoc('month'), { name: monthName });
  };

  // --- Categorías propias ("Otros" con nombre) ---
  const rememberCustomCategory = async (name) => {
    if (!currentUser) return;
    const clean = normalizeCustomName(name);
    const slug = slugify(clean);
    if (!slug) return;
    if (data.customCategories.some((c) => c.id === slug)) return;
    await setDoc(getColDoc('customCategories', slug), {
      name: clean,
      createdAt: new Date().toISOString()
    });
  };

  const deleteCustomCategory = async (slug) => {
    if (!currentUser) return;
    await deleteDoc(getColDoc('customCategories', slug));
    await deleteDoc(getColDoc('budgets', `c_${slug}`));
  };

  // --- Gastos ---
  const addExpense = async (expense) => {
    if (!currentUser) return;
    const customCategory = expense.category === 'otros' ? normalizeCustomName(expense.customCategory) : '';
    await addDoc(getCol('expenses'), {
      ...expense,
      amount: parseAmount(expense.amount),
      currency: expense.currency === 'USD' ? 'USD' : 'ARS',
      customCategory: customCategory || null
    });
    if (customCategory) await rememberCustomCategory(customCategory);
  };

  const deleteExpense = async (id) => {
    if (!currentUser) return;
    await deleteDoc(getColDoc('expenses', id));
  };

  // --- Ingresos del mes ---
  const addExtraIncome = async (extra) => {
    if (!currentUser) return;
    await addDoc(getCol('extraIncomes'), {
      ...extra,
      amount: parseAmount(extra.amount),
      currency: extra.currency === 'USD' ? 'USD' : 'ARS',
      date: new Date().toISOString()
    });
  };

  const deleteExtraIncome = async (id) => {
    if (!currentUser) return;
    await deleteDoc(getColDoc('extraIncomes', id));
  };

  // --- Gastos fijos ---
  const addFixedExpense = async (fixed) => {
    if (!currentUser) return;
    const ref = doc(getCol('fixedExpenses'));
    const template = {
      name: fixed.name,
      amount: parseAmount(fixed.amount),
      currency: fixed.currency === 'USD' ? 'USD' : 'ARS',
      category: fixed.category || 'otros',
      customCategory: fixed.category === 'otros' ? normalizeCustomName(fixed.customCategory) || null : null,
      platform: fixed.platform || null,
      dueDay: fixed.dueDay ? Number(fixed.dueDay) : null,
      defaultPayer: fixed.defaultPayer || 'p1',
      active: true,
      createdAt: new Date().toISOString()
    };
    const batch = writeBatch(db);
    batch.set(ref, template);
    batch.set(getColDoc('expenses', fixedInstanceId(ref.id)), instanceFromTemplate({ id: ref.id, ...template }));
    await batch.commit();
    if (template.customCategory) await rememberCustomCategory(template.customCategory);
  };

  // scope 'month': solo la copia de este mes · 'forward': de acá en adelante
  const updateFixedExpense = async (id, changes, scope = 'forward') => {
    if (!currentUser) return;
    const clean = {};
    if (changes.name !== undefined) clean.name = changes.name;
    if (changes.amount !== undefined) clean.amount = parseAmount(changes.amount);
    if (changes.currency !== undefined) clean.currency = changes.currency === 'USD' ? 'USD' : 'ARS';
    if (changes.dueDay !== undefined) clean.dueDay = changes.dueDay ? Number(changes.dueDay) : null;
    if (changes.defaultPayer !== undefined) clean.defaultPayer = changes.defaultPayer;

    const instanceChanges = { ...clean };
    if (clean.name !== undefined) {
      instanceChanges.description = clean.name;
      delete instanceChanges.name;
    }
    delete instanceChanges.defaultPayer;
    const instance = data.expenses.find((e) => e.id === fixedInstanceId(id));

    if (scope === 'forward') {
      await updateDoc(getColDoc('fixedExpenses', id), clean);
      if (instance && instance.status !== 'paid' && Object.keys(instanceChanges).length) {
        await updateDoc(getColDoc('expenses', instance.id), instanceChanges);
      }
    } else if (instance && Object.keys(instanceChanges).length) {
      await updateDoc(getColDoc('expenses', instance.id), instanceChanges);
    }
  };

  const payFixedExpense = async (id, payerKey, payerName) => {
    if (!currentUser) return;
    await updateDoc(getColDoc('expenses', fixedInstanceId(id)), {
      status: 'paid',
      paidBy: payerKey,
      user: payerName,
      paidAt: new Date().toISOString()
    });
  };

  const unpayFixedExpense = async (id) => {
    if (!currentUser) return;
    await updateDoc(getColDoc('expenses', fixedInstanceId(id)), {
      status: 'pending',
      paidBy: null,
      user: null,
      paidAt: null
    });
  };

  const dropPendingInstance = async (id) => {
    const instance = data.expenses.find((e) => e.id === fixedInstanceId(id));
    if (instance && instance.status !== 'paid') {
      await deleteDoc(getColDoc('expenses', instance.id));
    }
  };

  const pauseFixedExpense = async (id) => {
    if (!currentUser) return;
    await updateDoc(getColDoc('fixedExpenses', id), { active: false });
    await dropPendingInstance(id);
  };

  const resumeFixedExpense = async (id) => {
    if (!currentUser) return;
    await updateDoc(getColDoc('fixedExpenses', id), { active: true });
  };

  // Al dar de baja, un pago ya hecho este mes se conserva como gasto común.
  const deleteFixedExpense = async (id) => {
    if (!currentUser) return;
    const instance = data.expenses.find((e) => e.id === fixedInstanceId(id));
    if (instance && instance.status === 'paid') {
      await updateDoc(getColDoc('expenses', instance.id), { fixed: false, fixedId: null });
    } else if (instance) {
      await deleteDoc(getColDoc('expenses', instance.id));
    }
    await deleteDoc(getColDoc('fixedExpenses', id));
  };

  // --- Cierre y borrado de meses ---
  const closeMonth = async () => {
    if (!currentUser) return;
    const counted = data.expenses.filter(isCounted);
    const expenseTotals = totalsOf(counted);
    const incomeTotals = totalsOf(data.extraIncomes);
    const finalArs = round2(data.balance + incomeTotals.ARS - expenseTotals.ARS);
    const finalUsd = round2(data.balanceUsd + incomeTotals.USD - expenseTotals.USD);
    const rate = data.rate > 0 ? data.rate : 0;
    const toArsEq = (t) => round2(t.ARS + (rate ? t.USD * rate : 0));

    const byCategory = {};
    counted.forEach((e) => {
      const amount = currencyOf(e) === 'USD' ? (rate ? Number(e.amount) * rate : 0) : Number(e.amount) || 0;
      const key = categoryKeyOf(e);
      if (!byCategory[key]) byCategory[key] = { key, label: categoryLabelOf(e), amount: 0 };
      byCategory[key].amount = round2(byCategory[key].amount + amount);
    });

    await addDoc(getCol('history'), {
      month: data.currentMonth,
      income: toArsEq(incomeTotals),
      expenses: toArsEq(expenseTotals),
      incomeArs: incomeTotals.ARS,
      incomeUsd: incomeTotals.USD,
      expensesArs: expenseTotals.ARS,
      expensesUsd: expenseTotals.USD,
      balance: finalArs,
      balanceUsd: finalUsd,
      rate,
      byCategory: Object.values(byCategory).filter((c) => c.amount > 0),
      timestamp: new Date().toISOString()
    });

    const expenseDocs = await getDocs(getCol('expenses'));
    const extraDocs = await getDocs(getCol('extraIncomes'));
    await deleteDocsInBatches([...expenseDocs.docs, ...extraDocs.docs].map((d) => d.ref));

    // Lo que sobra pasa como "dinero en cuenta" del mes siguiente
    await setDoc(getGlobalDoc('balance'), { value: finalArs });
    await setDoc(getGlobalDoc('balanceUsd'), { value: finalUsd });
  };

  const deleteHistoryRecord = async (id) => {
    if (!currentUser) return null;
    const record = data.history.find((h) => h.id === id);
    await deleteDoc(getColDoc('history', id));
    return record || null;
  };

  const restoreHistoryRecord = async (record) => {
    if (!currentUser || !record) return;
    const { id, ...rest } = record;
    await setDoc(getColDoc('history', id), rest);
  };

  // --- Ahorros ---
  const addSavingContribution = async (id, amount) => {
    if (!currentUser) return;
    const value = parseAmount(amount);
    const saving = data.savings.find((s) => s.id === id);
    const update = {
      current: increment(value),
      contributedTotal: increment(value)
    };
    if (!saving?.firstContributionAt) update.firstContributionAt = new Date().toISOString();
    await updateDoc(getColDoc('savings', id), update);
  };

  const addSaving = async (savingData) => {
    if (!currentUser) return;
    const { id, ...dataToSave } = savingData;
    const docId = id || `saving-${Date.now()}`;
    await setDoc(getColDoc('savings', docId), {
      ...dataToSave,
      current: dataToSave.current || 0,
      order: dataToSave.order || (data.savings.length + 1)
    });
  };

  const deleteSaving = async (id) => {
    if (!currentUser) return;
    await deleteDoc(getColDoc('savings', id));
  };

  const updateSavingTarget = async (id, newTarget) => {
    if (!currentUser) return;
    await updateDoc(getColDoc('savings', id), {
      target: parseAmount(newTarget)
    });
  };

  // --- Metas ---
  const addGoal = async (title) => {
    if (!currentUser) return;
    await addDoc(getCol('goals'), {
      title,
      completed: false,
      createdAt: new Date().toISOString()
    });
  };

  const toggleGoal = async (id) => {
    if (!currentUser) return;
    const goal = data.goals.find((g) => g.id === id);
    if (goal) {
      await updateDoc(getColDoc('goals', id), {
        completed: !goal.completed
      });
    }
  };

  const deleteGoal = async (id) => {
    if (!currentUser) return;
    await deleteDoc(getColDoc('goals', id));
  };

  // --- Presupuestos por categoría ---
  const setBudgetLimit = async (category, limit) => {
    if (!currentUser) return;
    await setDoc(getColDoc('budgets', category), {
      category,
      limit: parseAmount(limit)
    });
  };

  const deleteBudgetLimit = async (category) => {
    if (!currentUser) return;
    await deleteDoc(getColDoc('budgets', category));
  };

  // --- Totales (siempre separados por moneda) ---
  const rate = data.rate > 0 ? data.rate : 0;
  const countedExpenses = data.expenses.filter(isCounted);
  const pendingFixedList = data.expenses.filter((e) => e.fixed && e.status !== 'paid');

  const expensesTotals = totalsOf(countedExpenses);
  const incomeTotals = totalsOf(data.extraIncomes);
  const pendingFixedTotals = totalsOf(pendingFixedList);
  const availableTotals = {
    ARS: round2(data.balance + incomeTotals.ARS - expensesTotals.ARS),
    USD: round2(data.balanceUsd + incomeTotals.USD - expensesTotals.USD)
  };
  const monthMoneyTotals = {
    ARS: round2(data.balance + incomeTotals.ARS),
    USD: round2(data.balanceUsd + incomeTotals.USD)
  };

  // Pesos "equivalentes" usando la cotización que cargaron (si no hay, los dólares no se convierten)
  const toArsEquivalent = (totals) => round2(totals.ARS + (rate ? totals.USD * rate : 0));
  const amountToArs = (item) => {
    const amount = Number(item.amount) || 0;
    if (currencyOf(item) === 'USD') return rate ? amount * rate : 0;
    return amount;
  };

  const usesUsd =
    data.balanceUsd !== 0 ||
    rate > 0 ||
    data.expenses.some((e) => currencyOf(e) === 'USD') ||
    data.extraIncomes.some((i) => currencyOf(i) === 'USD') ||
    data.fixedExpenses.some((f) => currencyOf(f) === 'USD');

  const expensesByCategory = countedExpenses.reduce((acc, exp) => {
    const key = categoryKeyOf(exp);
    acc[key] = round2((acc[key] || 0) + amountToArs(exp));
    return acc;
  }, {});

  const value = {
    ...data,
    rate,
    usesUsd,
    expensesTotals,
    incomeTotals,
    availableTotals,
    monthMoneyTotals,
    pendingFixedTotals,
    pendingFixedCount: pendingFixedList.length,
    countedExpenses,
    toArsEquivalent,
    expensesByCategory,
    updateBalance,
    updateRate,
    updateCurrentMonth,
    addExpense,
    deleteExpense,
    addExtraIncome,
    deleteExtraIncome,
    rememberCustomCategory,
    deleteCustomCategory,
    addFixedExpense,
    updateFixedExpense,
    payFixedExpense,
    unpayFixedExpense,
    pauseFixedExpense,
    resumeFixedExpense,
    deleteFixedExpense,
    closeMonth,
    deleteHistoryRecord,
    restoreHistoryRecord,
    addSavingContribution,
    addSaving,
    deleteSaving,
    updateSavingTarget,
    addGoal,
    toggleGoal,
    deleteGoal,
    setBudgetLimit,
    deleteBudgetLimit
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
            border: '4px solid rgba(95, 189, 184, 0.25)',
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
