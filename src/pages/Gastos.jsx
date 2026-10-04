import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Receipt, Trash2, User, Edit2, Check, AlertTriangle, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import MoneyInput from '../components/MoneyInput';
import CurrencyToggle from '../components/CurrencyToggle';
import FixedExpenses from '../components/FixedExpenses';
import { formatMoney, numberToInput, parseAmount } from '../utils/money';
import {
  CATEGORIES,
  VARIABLE_CATEGORY_IDS,
  getCategory,
  categoryLabelOf,
  CustomCategoryIcon
} from '../utils/categories';
import './Gastos.css';

const variableCategories = VARIABLE_CATEGORY_IDS.map((id) => getCategory(id));

const Gastos = () => {
  const {
    countedExpenses,
    addExpense,
    deleteExpense,
    expensesTotals,
    budgets,
    expensesByCategory,
    setBudgetLimit,
    customCategories,
    deleteCustomCategory
  } = useData();
  const { coupleData } = useAuth();

  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('ARS');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('comida');
  const [customCategory, setCustomCategory] = useState('');
  const [expenseUser, setExpenseUser] = useState('');
  const [editingBudget, setEditingBudget] = useState(null);
  const [budgetInput, setBudgetInput] = useState('');

  useEffect(() => {
    if (coupleData && !expenseUser) {
      setExpenseUser(coupleData.person1);
    }
  }, [coupleData, expenseUser]);

  const getBudgetLimit = (key) => {
    const b = budgets.find((b) => b.id === key);
    return b ? parseFloat(b.limit) || 0 : 0;
  };

  const handleSaveBudget = (key) => {
    setBudgetLimit(key, budgetInput);
    setEditingBudget(null);
    setBudgetInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (parseAmount(amount) <= 0 || !description || !expenseUser) return;

    addExpense({
      amount,
      currency,
      description,
      category,
      customCategory,
      date: new Date().toISOString(),
      user: expenseUser
    });

    setAmount('');
    setDescription('');
    setCustomCategory('');
  };

  const getCategoryIcon = (expense) => {
    if (expense.category === 'otros' && expense.customCategory) return <CustomCategoryIcon size={20} />;
    const cat = getCategory(expense.category);
    const Icon = cat ? cat.icon : Receipt;
    return <Icon size={20} />;
  };

  // Tarjetas de presupuesto: las categorías de siempre + las que creó el usuario.
  // Alquiler, expensas y plataformas aparecen solo si ya tienen gasto o límite.
  const budgetCards = [
    ...CATEGORIES.filter((c) => {
      if (VARIABLE_CATEGORY_IDS.includes(c.id)) return true;
      return (expensesByCategory[c.id] || 0) > 0 || getBudgetLimit(c.id) > 0;
    }).map((c) => ({ key: c.id, label: c.label, icon: c.icon })),
    ...customCategories.map((c) => ({ key: `c_${c.id}`, label: c.name, icon: CustomCategoryIcon }))
  ];

  return (
    <div className="gastos-container">
      <motion.h1
        className="page-title"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        Control de Gastos
      </motion.h1>

      <div className="gastos-layout">
        {/* New Expense Form */}
        <motion.div
          className="glass-panel form-panel"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2>Nuevo Gasto</h2>
          <form onSubmit={handleSubmit} className="expense-form">
            <div className="form-group">
              <label>Monto</label>
              <div className="amount-row">
                <MoneyInput
                  value={amount}
                  onChange={setAmount}
                  placeholder="0,00"
                  required
                />
                <CurrencyToggle value={currency} onChange={setCurrency} />
              </div>
              <span className="field-help">Ej. 2.300 o 2.300,50 — los puntos se ponen solos.</span>
            </div>

            <div className="form-group">
              <label>Descripción</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Cena de aniversario"
                required
              />
            </div>

            <div className="form-group">
              <label>Categoría</label>
              <div className="category-grid">
                {variableCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`category-btn ${category === c.id ? 'active' : ''}`}
                    onClick={() => setCategory(c.id)}
                  >
                    <c.icon size={20} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>

              {category === 'otros' && (
                <div className="custom-category-box">
                  <label htmlFor="custom-category">¿Cómo se llama esta categoría?</label>
                  <input
                    id="custom-category"
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Ej. Luz, Agua, Mascota..."
                    maxLength={30}
                  />
                  {customCategories.length > 0 && (
                    <div className="custom-chips">
                      {customCategories.map((c) => (
                        <span key={c.id} className="custom-chip">
                          <button type="button" onClick={() => setCustomCategory(c.name)}>
                            {c.name}
                          </button>
                          <button
                            type="button"
                            className="chip-remove"
                            onClick={() => deleteCustomCategory(c.id)}
                            aria-label={`Quitar categoría ${c.name}`}
                            title="Quitar esta categoría de la lista"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="field-help">
                    Si lo dejás vacío se guarda como "Otros". Las categorías que crees quedan guardadas para la próxima.
                  </span>
                </div>
              )}
            </div>

            {coupleData?.person2 && (
              <div className="form-group">
                <label>¿Quién hizo el gasto?</label>
                <div className="category-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <button
                    type="button"
                    className={`category-btn ${expenseUser === coupleData.person1 ? 'active' : ''}`}
                    onClick={() => setExpenseUser(coupleData.person1)}
                  >
                    <User size={20} />
                    <span>{coupleData.person1}</span>
                  </button>
                  <button
                    type="button"
                    className={`category-btn ${expenseUser === coupleData.person2 ? 'active' : ''}`}
                    onClick={() => setExpenseUser(coupleData.person2)}
                  >
                    <User size={20} />
                    <span>{coupleData.person2}</span>
                  </button>
                </div>
              </div>
            )}

            <button type="submit" className="btn-primary w-100">
              <Plus size={20} /> Registrar Gasto
            </button>
          </form>
        </motion.div>

        {/* Expenses List */}
        <motion.div
          className="glass-panel list-panel"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="list-header">
            <h2>Historial del Mes</h2>
            <div className="monthly-summary">
              Total: <span>{formatMoney(expensesTotals.ARS)}</span>
              {expensesTotals.USD !== 0 && <span>{formatMoney(expensesTotals.USD, 'USD')}</span>}
            </div>
          </div>

          <div className="expenses-list">
            {countedExpenses.length === 0 ? (
              <p className="empty-state">No hay gastos registrados este mes. ¡Sigan así!</p>
            ) : (
              countedExpenses.map((expense, index) => (
                <motion.div
                  key={expense.id}
                  className="expense-item"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="expense-icon">
                    {getCategoryIcon(expense)}
                  </div>
                  <div className="expense-details">
                    <h4>{expense.description}</h4>
                    <span className="expense-meta">
                      <span className="category-pill">{categoryLabelOf(expense)}</span>
                      {expense.fixed && <span className="category-pill fixed-pill">Fijo</span>}
                      {new Date(expense.paidAt || expense.date).toLocaleDateString('es-AR')} • Por {expense.user || 'Sin asignar'}
                    </span>
                  </div>
                  <div className="expense-amount danger-text">
                    -{formatMoney(expense.amount, expense.currency)}
                  </div>
                  {!expense.fixed && (
                    <button
                      className="delete-expense-btn"
                      onClick={() => deleteExpense(expense.id)}
                      title="Eliminar gasto"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      <FixedExpenses />

      {/* Budgets Panel */}
      <motion.div
        className="glass-panel budgets-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="list-header">
          <h2>Presupuesto por Categoría</h2>
        </div>

        <div className="budgets-grid">
          {budgetCards.map((cat) => {
            const limit = getBudgetLimit(cat.key);
            const spent = expensesByCategory[cat.key] || 0;
            const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
            const isOver = limit > 0 && spent > limit;
            const isWarning = limit > 0 && !isOver && spent / limit >= 0.85;

            return (
              <div key={cat.key} className="budget-card">
                <div className="budget-card-header">
                  <div className="budget-card-title">
                    <cat.icon size={18} />
                    <span>{cat.label}</span>
                  </div>
                  {editingBudget === cat.key ? (
                    <button className="budget-edit-btn" onClick={() => handleSaveBudget(cat.key)} aria-label="Guardar límite">
                      <Check size={16} />
                    </button>
                  ) : (
                    <button
                      className="budget-edit-btn"
                      onClick={() => {
                        setEditingBudget(cat.key);
                        setBudgetInput(numberToInput(limit));
                      }}
                      aria-label={`Editar límite de ${cat.label}`}
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                </div>

                {editingBudget === cat.key ? (
                  <div className="budget-limit-input">
                    <MoneyInput
                      placeholder="Monto máximo"
                      value={budgetInput}
                      onChange={setBudgetInput}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveBudget(cat.key);
                        if (e.key === 'Escape') setEditingBudget(null);
                      }}
                    />
                  </div>
                ) : limit > 0 ? (
                  <>
                    <div className={`budget-amounts ${isOver ? 'over' : isWarning ? 'warning' : ''}`}>
                      <span className="spent">{formatMoney(spent)}</span>
                      <span>de {formatMoney(limit)}</span>
                    </div>
                    <div className="budget-bar-bg">
                      <div
                        className={`budget-bar-fill ${isOver ? 'over' : isWarning ? 'warning' : ''}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {isOver && (
                      <span className="budget-alert-text">
                        <AlertTriangle size={12} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                        Superaste el presupuesto
                      </span>
                    )}
                  </>
                ) : (
                  <span className="budget-no-limit">Sin límite definido</span>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export default Gastos;
