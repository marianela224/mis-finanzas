import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Wallet, TrendingDown, Target, Edit2, Check, Plus, Trash2, Calendar, Archive, Users, LineChart } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import TrendChart from '../components/TrendChart';
import './Dashboard.css';

const Dashboard = () => {
  const { 
    balance, 
    income, 
    currentMonth,
    availableBalance, 
    totalExpenses, 
    totalExtraIncome,
    totalIncome,
    extraIncomes,
    expenses,
    savings,
    history,
    updateBalance,
    updateIncome,
    updateCurrentMonth,
    addExtraIncome,
    deleteExtraIncome,
    closeMonth,
    deleteExpense
  } = useData();

  const { coupleData } = useAuth();

  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [isEditingMonth, setIsEditingMonth] = useState(false);
  const [showExtraForm, setShowExtraForm] = useState(false);

  const [tempBalance, setTempBalance] = useState(balance);
  const [tempIncome, setTempIncome] = useState(income);
  const [tempMonth, setTempMonth] = useState(currentMonth);

  const [extraAmount, setExtraAmount] = useState('');
  const [extraDesc, setExtraDesc] = useState('');

  useEffect(() => {
    if (!isEditingBalance) setTempBalance(balance);
  }, [balance, isEditingBalance]);

  useEffect(() => {
    if (!isEditingIncome) setTempIncome(income);
  }, [income, isEditingIncome]);

  useEffect(() => {
    if (!isEditingMonth) setTempMonth(currentMonth);
  }, [currentMonth, isEditingMonth]);

  const handleSaveBalance = () => {
    updateBalance(tempBalance);
    setIsEditingBalance(false);
  };

  const handleSaveIncome = () => {
    updateIncome(tempIncome);
    setIsEditingIncome(false);
  };

  const handleSaveMonth = () => {
    updateCurrentMonth(tempMonth);
    setIsEditingMonth(false);
  };

  const handleAddExtra = (e) => {
    e.preventDefault();
    if (extraAmount && extraDesc) {
      addExtraIncome({ amount: extraAmount, description: extraDesc });
      setExtraAmount('');
      setExtraDesc('');
      setShowExtraForm(false);
    }
  };

  const handleCloseMonth = () => {
    if (window.confirm(`¿Estás seguro de cerrar el mes "${currentMonth}"? Esto guardará los totales en el historial y limpiará los gastos actuales.`)) {
      closeMonth();
    }
  };

  const totalSavingsTarget = savings.reduce((sum, s) => sum + parseFloat(s.target), 0);
  const totalSavingsCurrent = savings.reduce((sum, s) => sum + parseFloat(s.current), 0);
  const savingsProgress = totalSavingsTarget > 0 ? (totalSavingsCurrent / totalSavingsTarget) * 100 : 0;

  const shortLabel = (name) => {
    const s = (name || '').trim();
    if (!s) return '—';
    return s.charAt(0).toUpperCase() + s.slice(1, 3).toLowerCase();
  };

  const trendData = useMemo(() => {
    const chronological = [...history].reverse().slice(-5).map(h => ({
      label: shortLabel(h.month),
      fullLabel: h.month || 'Mes anterior',
      income: parseFloat(h.income) || 0,
      expenses: parseFloat(h.expenses) || 0
    }));
    const current = {
      label: shortLabel(currentMonth || 'Actual'),
      fullLabel: currentMonth || 'Mes actual',
      income: totalIncome,
      expenses: totalExpenses,
      isCurrent: true
    };
    return [...chronological, current];
  }, [history, currentMonth, totalIncome, totalExpenses]);

  const cardVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { 
        type: "spring",
        stiffness: 100,
        damping: 15,
        duration: 0.6 
      } 
    },
    hover: {
      y: -10,
      scale: 1.02,
      boxShadow: "0 30px 60px -14px rgba(61, 156, 151, 0.25)",
      transition: { duration: 0.4, ease: "easeOut" }
    }
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <motion.h1 
          className="page-title"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          Resumen General
        </motion.h1>

        <motion.div 
          className="month-selector glass-panel"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Calendar size={20} className="calendar-icon" />
          {isEditingMonth ? (
            <div className="edit-group">
              <input 
                type="text" 
                value={tempMonth} 
                onChange={(e) => setTempMonth(e.target.value)}
                placeholder="Mes..."
                className="edit-input-month"
              />
              <button onClick={handleSaveMonth} className="icon-btn success">
                <Check size={18} />
              </button>
            </div>
          ) : (
            <div className="view-group">
              <span className="current-month-text">{currentMonth || 'Definir Mes'}</span>
              <button onClick={() => setIsEditingMonth(true)} className="icon-btn">
                <Edit2 size={16} />
              </button>
            </div>
          )}
          <button className="btn-close-month" onClick={handleCloseMonth} title="Cerrar Mes">
            <Archive size={18} />
            <span>Cerrar</span>
          </button>
        </motion.div>
      </div>

      <div className="summary-grid">
        {/* Available Balance Card */}
        <motion.div 
          className="glass-panel summary-card balance-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          whileHover="hover"
          layout
        >
          <div className="card-header">
            <Wallet className="card-icon" size={24} />
            <h3>Saldo Disponible</h3>
          </div>
          <div className="card-amount main-amount">
            ${availableBalance.toLocaleString('es-AR')}
          </div>
          
          <div className="editable-field mt-4">
            <span className="field-label">Base en cuenta:</span>
            {isEditingBalance ? (
              <div className="edit-group">
                <input 
                  type="number" 
                  value={tempBalance} 
                  onChange={(e) => setTempBalance(e.target.value)}
                  className="edit-input"
                />
                <button onClick={handleSaveBalance} className="icon-btn success">
                  <Check size={16} />
                </button>
              </div>
            ) : (
              <div className="view-group">
                <span>${parseFloat(balance).toLocaleString('es-AR')}</span>
                <button onClick={() => setIsEditingBalance(true)} className="icon-btn">
                  <Edit2 size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="editable-field">
            <span className="field-label">Ingreso Base:</span>
            {isEditingIncome ? (
              <div className="edit-group">
                <input 
                  type="number" 
                  value={tempIncome} 
                  onChange={(e) => setTempIncome(e.target.value)}
                  className="edit-input"
                />
                <button onClick={handleSaveIncome} className="icon-btn success">
                  <Check size={16} />
                </button>
              </div>
            ) : (
              <div className="view-group">
                <span>${parseFloat(income).toLocaleString('es-AR')}</span>
                <button onClick={() => setIsEditingIncome(true)} className="icon-btn">
                  <Edit2 size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="extra-income-section mt-4">
            <div className="section-header">
              <span className="field-label">Ingresos Extras:</span>
              <button className="add-extra-btn" onClick={() => setShowExtraForm(!showExtraForm)}>
                <Plus size={14} />
              </button>
            </div>

            {showExtraForm && (
              <form onSubmit={handleAddExtra} className="extra-form-mini">
                <input 
                  type="text" 
                  placeholder="Desc." 
                  value={extraDesc}
                  onChange={(e) => setExtraDesc(e.target.value)}
                  required
                />
                <input 
                  type="number" 
                  placeholder="$" 
                  value={extraAmount}
                  onChange={(e) => setExtraAmount(e.target.value)}
                  required
                />
                <button type="submit" className="icon-btn success"><Check size={16} /></button>
              </form>
            )}

            <div className="extra-list">
              {extraIncomes.length === 0 ? (
                <span className="empty-text">Sin extras registrados</span>
              ) : (
                extraIncomes.map(inc => (
                  <div key={inc.id} className="extra-item">
                    <span className="extra-desc">{inc.description}</span>
                    <div className="extra-val-group">
                      <span className="extra-amount">+${parseFloat(inc.amount).toLocaleString('es-AR')}</span>
                      <button onClick={() => deleteExtraIncome(inc.id)} className="delete-mini">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {totalExtraIncome > 0 && (
              <div className="total-extra-footer">
                Total Extra: <span>+${totalExtraIncome.toLocaleString('es-AR')}</span>
              </div>
            )}
          </div>
        </motion.div>

        {/* Shared Wallet Widget */}
        <motion.div 
          className="glass-panel shared-wallet-widget"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          whileHover="hover"
          transition={{ delay: 0.1 }}
          layout
        >
          <div className="wallet-profiles">
            <div className="profile-icon profile-1">
              {coupleData?.person1 ? coupleData.person1.charAt(0).toUpperCase() : 'P1'}
            </div>
            {coupleData?.person2 && (
              <>
                <div className="connection-line"></div>
                <div className="profile-icon profile-2">
                  {coupleData.person2.charAt(0).toUpperCase()}
                </div>
              </>
            )}
          </div>
          <div className="wallet-label">
            {coupleData?.person2 ? 'Billetera Compartida' : 'Mi Billetera'}
          </div>
          <div className="wallet-subtitle">
            {coupleData?.person2 ? 'Conectados y sincronizados' : 'Tus finanzas, a tu manera'}
          </div>
        </motion.div>

        {/* Expenses Card */}
        <motion.div 
          className="glass-panel summary-card expenses-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          whileHover="hover"
          transition={{ delay: 0.2 }}
          layout
        >
          <div className="card-header">
            <TrendingDown className="card-icon danger-text" size={24} />
            <h3>Gastos del Mes</h3>
          </div>
          <div className="card-amount danger-text">
            ${totalExpenses.toLocaleString('es-AR')}
          </div>
          <div className="progress-bar-container mt-4">
            <div className="progress-bar-bg">
              <motion.div 
                className="progress-bar-fill danger-bg"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((totalExpenses / (parseFloat(totalIncome) || 1)) * 100, 100)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <span className="progress-text">
              {((totalExpenses / (parseFloat(totalIncome) || 1)) * 100).toFixed(1)}% de los ingresos
            </span>
          </div>
        </motion.div>

        {/* Savings Card */}
        <motion.div 
          className="glass-panel summary-card savings-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          whileHover="hover"
          transition={{ delay: 0.3 }}
          layout
        >
          <div className="card-header">
            <Target className="card-icon success-text" size={24} />
            <h3>Progreso de Ahorros</h3>
          </div>
          <div className="card-amount success-text">
            {savingsProgress.toFixed(1)}%
          </div>
          <div className="progress-bar-container mt-4">
            <div className="progress-bar-bg">
              <motion.div 
                className="progress-bar-fill success-bg"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(savingsProgress, 100)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <span className="progress-text">
              ${totalSavingsCurrent.toLocaleString('es-AR')} / ${totalSavingsTarget.toLocaleString('es-AR')}
            </span>
          </div>
        </motion.div>
      </div>

      {/* Recent Expenses Section */}
      <motion.div 
        className="glass-panel recent-expenses-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="section-header">
          <div className="header-title">
            <TrendingDown className="card-icon danger-text" size={20} />
            <h2>Gastos Recientes</h2>
          </div>
          <a href="/gastos" className="view-all-link">Ver todos</a>
        </div>

        <div className="recent-expenses-list">
          {expenses.length === 0 ? (
            <div className="empty-recent">
              <p>No hay gastos registrados este mes.</p>
            </div>
          ) : (
            expenses.slice(0, 5).map((expense, index) => (
              <motion.div 
                key={expense.id} 
                className="recent-expense-item"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + (index * 0.05) }}
              >
                <div className="expense-main">
                  <span className="expense-desc">{expense.description}</span>
                  <span className="expense-date">
                    {new Date(expense.date).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
                <div className="expense-side">
                  <span className="expense-amount danger-text">
                    -${parseFloat(expense.amount).toLocaleString('es-AR')}
                  </span>
                  <button onClick={() => deleteExpense(expense.id)} className="delete-mini">
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>

      {/* Trend Chart Section */}
      <motion.div
        className="glass-panel trend-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="section-header">
          <div className="header-title">
            <LineChart className="card-icon" size={20} />
            <h2>Tendencia de Ingresos y Gastos</h2>
          </div>
        </div>
        <TrendChart data={trendData} />
      </motion.div>
    </div>
  );
};

export default Dashboard;
