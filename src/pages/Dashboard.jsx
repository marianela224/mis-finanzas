import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wallet, TrendingDown, Target, Edit2, Check, Plus, Trash2, Calendar, Archive, LineChart, Repeat, PieChart, ArrowLeftRight } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import TrendChart from '../components/TrendChart';
import MoneyInput from '../components/MoneyInput';
import CurrencyToggle from '../components/CurrencyToggle';
import CategoryDonut from '../components/CategoryDonut';
import CategoryComparison from '../components/CategoryComparison';
import { colorForCategory, labelForCategoryKey } from '../utils/categories';
import { formatMoney, numberToInput, parseAmount } from '../utils/money';
import './Dashboard.css';

const amountSizeClass = (text) => {
  if (text.length > 17) return 'is-xlong';
  if (text.length > 13) return 'is-long';
  return '';
};

const EditableMoney = ({
  label, hint, value, currency, isEditing, tempValue,
  onTempChange, onStart, onSave, onCancel
}) => (
  <div className="editable-field">
    <div className="field-text">
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
    {isEditing ? (
      <div className="edit-group">
        <MoneyInput
          value={tempValue}
          onChange={onTempChange}
          className="edit-input"
          placeholder="0,00"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSave();
            if (e.key === 'Escape') onCancel();
          }}
        />
        <button onClick={onSave} className="icon-btn success" aria-label="Guardar">
          <Check size={16} />
        </button>
      </div>
    ) : (
      <div className="view-group">
        <span>{formatMoney(value, currency)}</span>
        <button onClick={onStart} className="icon-btn" aria-label={`Editar ${label}`}>
          <Edit2 size={14} />
        </button>
      </div>
    )}
  </div>
);

const Dashboard = () => {
  const {
    balance,
    balanceUsd,
    rate,
    usesUsd,
    currentMonth,
    availableTotals,
    expensesTotals,
    incomeTotals,
    monthMoneyTotals,
    pendingFixedTotals,
    pendingFixedCount,
    countedExpenses,
    expensesByCategory,
    customCategories,
    toArsEquivalent,
    extraIncomes,
    savings,
    history,
    updateBalance,
    updateRate,
    updateCurrentMonth,
    addExtraIncome,
    deleteExtraIncome,
    closeMonth,
    deleteExpense
  } = useData();

  const { coupleData } = useAuth();

  const [editing, setEditing] = useState(null); // 'month' | 'balance' | 'balanceUsd' | 'rate'
  const [tempValue, setTempValue] = useState('');
  const [forceUsd, setForceUsd] = useState(false);
  const [showExtraForm, setShowExtraForm] = useState(false);
  const [extraAmount, setExtraAmount] = useState('');
  const [extraDesc, setExtraDesc] = useState('');
  const [extraCurrency, setExtraCurrency] = useState('ARS');

  const showUsdFields = usesUsd || forceUsd;

  const startEdit = (field, current) => {
    setEditing(field);
    setTempValue(field === 'month' ? current : numberToInput(current));
  };

  const cancelEdit = () => setEditing(null);

  const saveEdit = () => {
    if (editing === 'month') updateCurrentMonth(tempValue);
    if (editing === 'balance') updateBalance(tempValue, 'ARS');
    if (editing === 'balanceUsd') updateBalance(tempValue, 'USD');
    if (editing === 'rate') updateRate(tempValue);
    setEditing(null);
  };

  const handleAddExtra = (e) => {
    e.preventDefault();
    if (parseAmount(extraAmount) > 0 && extraDesc) {
      addExtraIncome({ amount: extraAmount, description: extraDesc, currency: extraCurrency });
      setExtraAmount('');
      setExtraDesc('');
      setShowExtraForm(false);
    }
  };

  const handleCloseMonth = () => {
    const pendingNote = pendingFixedCount > 0
      ? `\n\nOjo: quedan ${pendingFixedCount} gasto(s) fijo(s) sin pagar; no se descuentan del saldo.`
      : '';
    if (window.confirm(
      `¿Cerrar el mes "${currentMonth}"?\n\nSe guardan los totales en el historial, se limpian los gastos e ingresos del mes y lo que sobre pasa como "dinero en cuenta" del mes siguiente.${pendingNote}`
    )) {
      closeMonth();
    }
  };

  const totalSavingsTarget = savings.reduce((sum, s) => sum + (parseFloat(s.target) || 0), 0);
  const totalSavingsCurrent = savings.reduce((sum, s) => sum + (parseFloat(s.current) || 0), 0);
  const savingsProgress = totalSavingsTarget > 0 ? (totalSavingsCurrent / totalSavingsTarget) * 100 : 0;

  const spentEquivalent = toArsEquivalent(expensesTotals);
  const monthMoneyEquivalent = toArsEquivalent(monthMoneyTotals);
  const spentPct = monthMoneyEquivalent > 0 ? (spentEquivalent / monthMoneyEquivalent) * 100 : 0;
  const hasUnconvertedUsd = !rate && (expensesTotals.USD !== 0 || monthMoneyTotals.USD !== 0);
  const availableEquivalent = toArsEquivalent(availableTotals);

  const shortLabel = (name) => {
    const s = (name || '').trim();
    if (!s) return '—';
    return s.charAt(0).toUpperCase() + s.slice(1, 3).toLowerCase();
  };

  const trendData = useMemo(() => {
    const chronological = [...history].reverse().slice(-5).map((h) => ({
      label: shortLabel(h.month),
      fullLabel: h.month || 'Mes anterior',
      income: parseFloat(h.income) || 0,
      expenses: parseFloat(h.expenses) || 0
    }));
    const current = {
      label: shortLabel(currentMonth || 'Actual'),
      fullLabel: currentMonth || 'Mes actual',
      income: toArsEquivalent(incomeTotals),
      expenses: spentEquivalent,
      isCurrent: true
    };
    return [...chronological, current];
  }, [history, currentMonth, incomeTotals, spentEquivalent, toArsEquivalent]);

  // Dona: categorías de mayor a menor; las más chicas se juntan en "Resto"
  const donutData = useMemo(() => {
    const entries = Object.entries(expensesByCategory)
      .filter(([, amount]) => amount > 0)
      .map(([key, amount]) => ({ key, label: labelForCategoryKey(key, customCategories), amount, color: colorForCategory(key) }))
      .sort((a, b) => b.amount - a.amount);
    if (entries.length <= 7) return entries;
    const head = entries.slice(0, 6);
    const restAmount = entries.slice(6).reduce((sum, e) => sum + e.amount, 0);
    return [...head, { key: 'resto', label: 'Resto', amount: restAmount, color: '#9FB3B0' }];
  }, [expensesByCategory, customCategories]);
  const donutTotal = donutData.reduce((sum, e) => sum + e.amount, 0);

  // Comparación contra el último mes cerrado (si guardó el detalle por categoría)
  const lastClosed = history[0];
  const compareRows = useMemo(() => {
    if (!lastClosed?.byCategory) return [];
    const prevMap = Object.fromEntries(lastClosed.byCategory.map((c) => [c.key, c]));
    const keys = new Set([...Object.keys(expensesByCategory), ...Object.keys(prevMap)]);
    return [...keys]
      .map((key) => ({
        key,
        label: prevMap[key]?.label || labelForCategoryKey(key, customCategories),
        cur: expensesByCategory[key] || 0,
        prev: prevMap[key]?.amount || 0
      }))
      .filter((r) => r.cur > 0 || r.prev > 0)
      .sort((a, b) => Math.max(b.cur, b.prev) - Math.max(a.cur, a.prev))
      .slice(0, 6);
  }, [lastClosed, expensesByCategory, customCategories]);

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

  const availableText = formatMoney(availableTotals.ARS);
  const expensesText = formatMoney(expensesTotals.ARS);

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
          {editing === 'month' ? (
            <div className="edit-group">
              <input
                type="text"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                placeholder="Mes..."
                className="edit-input-month"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') cancelEdit();
                }}
              />
              <button onClick={saveEdit} className="icon-btn success" aria-label="Guardar mes">
                <Check size={18} />
              </button>
            </div>
          ) : (
            <div className="view-group">
              <span className="current-month-text">{currentMonth || 'Definir Mes'}</span>
              <button onClick={() => startEdit('month', currentMonth)} className="icon-btn" aria-label="Editar mes">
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
          <div className={`card-amount main-amount ${amountSizeClass(availableText)}`}>
            {availableText}
          </div>
          {showUsdFields && (
            <div className="usd-lines">
              <span className="usd-main">{formatMoney(availableTotals.USD, 'USD')}</span>
              {rate > 0 && availableTotals.USD !== 0 && (
                <span className="usd-equivalent">
                  ≈ {formatMoney(availableEquivalent)} en total
                </span>
              )}
            </div>
          )}

          <div className="fields-stack mt-4">
            <EditableMoney
              label="Dinero en cuenta"
              hint="Lo que tenían al empezar el mes"
              value={balance}
              currency="ARS"
              isEditing={editing === 'balance'}
              tempValue={tempValue}
              onTempChange={setTempValue}
              onStart={() => startEdit('balance', balance)}
              onSave={saveEdit}
              onCancel={cancelEdit}
            />

            {showUsdFields ? (
              <>
                <EditableMoney
                  label="Dinero en cuenta (US$)"
                  value={balanceUsd}
                  currency="USD"
                  isEditing={editing === 'balanceUsd'}
                  tempValue={tempValue}
                  onTempChange={setTempValue}
                  onStart={() => startEdit('balanceUsd', balanceUsd)}
                  onSave={saveEdit}
                  onCancel={cancelEdit}
                />
                <EditableMoney
                  label="Cotización del dólar"
                  hint="1 US$ equivale a… (para sumar todo en pesos)"
                  value={rate}
                  currency="ARS"
                  isEditing={editing === 'rate'}
                  tempValue={tempValue}
                  onTempChange={setTempValue}
                  onStart={() => startEdit('rate', rate)}
                  onSave={saveEdit}
                  onCancel={cancelEdit}
                />
              </>
            ) : (
              <button type="button" className="use-usd-link" onClick={() => setForceUsd(true)}>
                <Plus size={14} /> Usar también dólares
              </button>
            )}
          </div>

          <div className="extra-income-section mt-4">
            <div className="section-header">
              <span className="field-label">Ingresos del mes:</span>
              <button className="add-extra-btn" onClick={() => setShowExtraForm(!showExtraForm)} aria-label="Agregar ingreso">
                <Plus size={14} />
              </button>
            </div>

            {showExtraForm && (
              <form onSubmit={handleAddExtra} className="extra-form-mini extra-form-stack">
                <input
                  type="text"
                  placeholder="Ej. Sueldo, venta..."
                  value={extraDesc}
                  onChange={(e) => setExtraDesc(e.target.value)}
                  required
                />
                <div className="amount-row">
                  <MoneyInput
                    placeholder="0,00"
                    value={extraAmount}
                    onChange={setExtraAmount}
                    required
                  />
                  <CurrencyToggle value={extraCurrency} onChange={setExtraCurrency} />
                  <button type="submit" className="icon-btn success" aria-label="Guardar ingreso">
                    <Check size={16} />
                  </button>
                </div>
              </form>
            )}

            <div className="extra-list">
              {extraIncomes.length === 0 ? (
                <span className="empty-text">Todavía no registraron ingresos este mes</span>
              ) : (
                extraIncomes.map((inc) => (
                  <div key={inc.id} className="extra-item">
                    <span className="extra-desc">{inc.description}</span>
                    <div className="extra-val-group">
                      <span className="extra-amount">+{formatMoney(inc.amount, inc.currency)}</span>
                      <button onClick={() => deleteExtraIncome(inc.id)} className="delete-mini" aria-label="Eliminar ingreso">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {(incomeTotals.ARS > 0 || incomeTotals.USD > 0) && (
              <div className="total-extra-footer">
                Total ingresos:{' '}
                {incomeTotals.ARS > 0 && <span>+{formatMoney(incomeTotals.ARS)}</span>}
                {incomeTotals.USD > 0 && <span>+{formatMoney(incomeTotals.USD, 'USD')}</span>}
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
          <div className={`card-amount danger-text ${amountSizeClass(expensesText)}`}>
            {expensesText}
          </div>
          {expensesTotals.USD !== 0 && (
            <div className="usd-lines">
              <span className="usd-main danger-text">{formatMoney(expensesTotals.USD, 'USD')}</span>
            </div>
          )}
          {pendingFixedCount > 0 && (
            <Link to="/gastos" className="pending-fixed-chip">
              <Repeat size={14} />
              <span>
                Fijos por pagar: {pendingFixedTotals.ARS > 0 && formatMoney(pendingFixedTotals.ARS)}
                {pendingFixedTotals.ARS > 0 && pendingFixedTotals.USD > 0 && ' + '}
                {pendingFixedTotals.USD > 0 && formatMoney(pendingFixedTotals.USD, 'USD')}
                {' '}({pendingFixedCount})
              </span>
            </Link>
          )}
          <div className="progress-bar-container mt-4">
            <div className="progress-bar-bg">
              <motion.div
                className="progress-bar-fill danger-bg"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(spentPct, 100)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <span className="progress-text">
              {spentPct.toFixed(1)}% del dinero del mes
            </span>
            {hasUnconvertedUsd && (
              <span className="progress-hint">
                Cargá la cotización del dólar para sumar los dólares al porcentaje.
              </span>
            )}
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
              {formatMoney(totalSavingsCurrent)} / {formatMoney(totalSavingsTarget)}
            </span>
          </div>
        </motion.div>
        {/* Donut: en qué se va la plata */}
        <motion.div
          className="glass-panel summary-card donut-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.4 }}
          layout
        >
          <div className="card-header">
            <PieChart className="card-icon" size={24} />
            <h3>¿En qué se va la plata?</h3>
          </div>
          <CategoryDonut data={donutData} total={donutTotal} usdNote={!rate && expensesTotals.USD !== 0} />
        </motion.div>

        {/* Comparación con el mes anterior */}
        <motion.div
          className="glass-panel summary-card compare-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.5 }}
          layout
        >
          <div className="card-header">
            <ArrowLeftRight className="card-icon" size={24} />
            <h3>Este mes vs. el anterior</h3>
          </div>
          <CategoryComparison rows={compareRows} prevLabel={lastClosed ? (lastClosed.month || 'Mes anterior') : ''} />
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
          <Link to="/gastos" className="view-all-link">Ver todos</Link>
        </div>

        <div className="recent-expenses-list">
          {countedExpenses.length === 0 ? (
            <div className="empty-recent">
              <p>No hay gastos registrados este mes.</p>
            </div>
          ) : (
            countedExpenses.slice(0, 5).map((expense, index) => (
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
                    {new Date(expense.paidAt || expense.date).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
                    {expense.fixed && ' · fijo'}
                  </span>
                </div>
                <div className="expense-side">
                  <span className="expense-amount danger-text">
                    -{formatMoney(expense.amount, expense.currency)}
                  </span>
                  {!expense.fixed && (
                    <button onClick={() => deleteExpense(expense.id)} className="delete-mini" aria-label="Eliminar gasto">
                      <Trash2 size={14} />
                    </button>
                  )}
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
