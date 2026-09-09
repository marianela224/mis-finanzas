import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Receipt, Coffee, ShoppingBag, Car, Home as HomeIcon, Zap, Trash2, User, Edit2, Check, AlertTriangle } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import './Gastos.css';

const categories = [
  { id: 'comida', label: 'Comida', icon: Coffee },
  { id: 'compras', label: 'Compras', icon: ShoppingBag },
  { id: 'transporte', label: 'Transporte', icon: Car },
  { id: 'hogar', label: 'Hogar', icon: HomeIcon },
  { id: 'servicios', label: 'Servicios', icon: Zap },
  { id: 'otros', label: 'Otros', icon: Receipt },
];

const Gastos = () => {
  const { expenses, addExpense, deleteExpense, totalExpenses, budgets, expensesByCategory, setBudgetLimit } = useData();
  const { coupleData } = useAuth();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('comida');
  const [expenseUser, setExpenseUser] = useState('');
  const [editingBudget, setEditingBudget] = useState(null);
  const [budgetInput, setBudgetInput] = useState('');

  useEffect(() => {
    if (coupleData && !expenseUser) {
      setExpenseUser(coupleData.person1);
    }
  }, [coupleData, expenseUser]);

  const getBudgetLimit = (catId) => {
    const b = budgets.find(b => b.id === catId);
    return b ? parseFloat(b.limit) || 0 : 0;
  };

  const handleSaveBudget = (catId) => {
    setBudgetLimit(catId, budgetInput);
    setEditingBudget(null);
    setBudgetInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || !description || !expenseUser) return;

    addExpense({
      amount,
      description,
      category,
      date: new Date().toISOString(),
      user: expenseUser
    });

    setAmount('');
    setDescription('');
  };

  const getCategoryIcon = (catId) => {
    const cat = categories.find(c => c.id === catId);
    const Icon = cat ? cat.icon : Receipt;
    return <Icon size={20} />;
  };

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
              <label>Monto ($)</label>
              <input 
                type="number" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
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
                {categories.map(c => (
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
              Total: <span>${totalExpenses.toLocaleString('es-AR')}</span>
            </div>
          </div>

          <div className="expenses-list">
            {expenses.length === 0 ? (
              <p className="empty-state">No hay gastos registrados este mes. ¡Sigan así!</p>
            ) : (
              expenses.map((expense, index) => (
                <motion.div 
                  key={expense.id}
                  className="expense-item"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="expense-icon">
                    {getCategoryIcon(expense.category)}
                  </div>
                  <div className="expense-details">
                    <h4>{expense.description}</h4>
                    <span className="expense-meta">
                      {new Date(expense.date).toLocaleDateString('es-AR')} • Por {expense.user || 'Sin asignar'}
                    </span>
                  </div>
                  <div className="expense-amount danger-text">
                    -${parseFloat(expense.amount).toLocaleString('es-AR')}
                  </div>
                  <button 
                    className="delete-expense-btn"
                    onClick={() => deleteExpense(expense.id)}
                    title="Eliminar gasto"
                  >
                    <Trash2 size={18} />
                  </button>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>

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
          {categories.map(cat => {
            const limit = getBudgetLimit(cat.id);
            const spent = expensesByCategory[cat.id] || 0;
            const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
            const isOver = limit > 0 && spent > limit;
            const isWarning = limit > 0 && !isOver && spent / limit >= 0.85;

            return (
              <div key={cat.id} className="budget-card">
                <div className="budget-card-header">
                  <div className="budget-card-title">
                    <cat.icon size={18} />
                    <span>{cat.label}</span>
                  </div>
                  {editingBudget === cat.id ? (
                    <button className="budget-edit-btn" onClick={() => handleSaveBudget(cat.id)}>
                      <Check size={16} />
                    </button>
                  ) : (
                    <button
                      className="budget-edit-btn"
                      onClick={() => {
                        setEditingBudget(cat.id);
                        setBudgetInput(limit > 0 ? String(limit) : '');
                      }}
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                </div>

                {editingBudget === cat.id ? (
                  <div className="budget-limit-input">
                    <input
                      type="number"
                      placeholder="Monto máximo"
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(e.target.value)}
                      autoFocus
                    />
                  </div>
                ) : limit > 0 ? (
                  <>
                    <div className={`budget-amounts ${isOver ? 'over' : isWarning ? 'warning' : ''}`}>
                      <span className="spent">${spent.toLocaleString('es-AR')}</span>
                      <span>de ${limit.toLocaleString('es-AR')}</span>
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
