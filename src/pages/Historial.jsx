import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useData } from '../context/DataContext';
import { History, TrendingUp, TrendingDown, Wallet, Calendar, Trash2, Undo2, X } from 'lucide-react';
import { formatMoney } from '../utils/money';
import './Historial.css';

const UNDO_MS = 8000;

// Los meses cerrados antes de existir los dólares solo traen income/expenses/balance.
const readRecord = (r) => ({
  income: Number(r.incomeArs ?? r.income) || 0,
  incomeUsd: Number(r.incomeUsd) || 0,
  expenses: Number(r.expensesArs ?? r.expenses) || 0,
  expensesUsd: Number(r.expensesUsd) || 0,
  balance: Number(r.balance) || 0,
  balanceUsd: Number(r.balanceUsd) || 0
});

const Money = ({ ars, usd, className = '' }) => (
  <span className={`money-stack ${className}`.trim()}>
    <span>{formatMoney(ars)}</span>
    {usd !== 0 && <span className="usd-sub">{formatMoney(usd, 'USD')}</span>}
  </span>
);

const Historial = () => {
  const { history, deleteHistoryRecord, restoreHistoryRecord } = useData();
  const [confirmingId, setConfirmingId] = useState(null);
  const [undoItems, setUndoItems] = useState([]);
  const timers = useRef({});

  useEffect(() => {
    const pending = timers.current;
    return () => Object.values(pending).forEach(clearTimeout);
  }, []);

  const dismissUndo = (id) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setUndoItems((items) => items.filter((i) => i.id !== id));
  };

  const handleDelete = async (record) => {
    setConfirmingId(null);
    const removed = await deleteHistoryRecord(record.id);
    if (!removed) return;
    setUndoItems((items) => [...items.filter((i) => i.id !== record.id), { id: record.id, record: removed }]);
    clearTimeout(timers.current[record.id]);
    timers.current[record.id] = setTimeout(() => dismissUndo(record.id), UNDO_MS);
  };

  const handleUndo = async (item) => {
    dismissUndo(item.id);
    await restoreHistoryRecord(item.record);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="historial-container">
      <motion.h1
        className="page-title"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        Meses Anteriores
      </motion.h1>

      {history.length === 0 ? (
        <motion.div
          className="glass-panel empty-history"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <History size={48} className="empty-icon" />
          <h3>Aún no hay registros históricos</h3>
          <p>Cuando cierres tu primer mes desde el Dashboard, aparecerá aquí.</p>
        </motion.div>
      ) : (
        <motion.div
          className="history-list"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {history.map((record) => {
            const r = readRecord(record);
            const diff = r.income - r.expenses;
            const diffUsd = r.incomeUsd - r.expensesUsd;
            const monthName = record.month || 'Mes sin nombre';
            const isConfirming = confirmingId === record.id;

            return (
              <motion.div
                key={record.id}
                className="glass-panel history-card"
                variants={itemVariants}
              >
                <div className="history-card-header">
                  <div className="month-badge">
                    <Calendar size={16} />
                    <span>{monthName}</span>
                  </div>

                  {!isConfirming && (
                    <button
                      className="history-delete-btn"
                      onClick={() => setConfirmingId(record.id)}
                      title="Borrar este mes"
                      aria-label={`Borrar ${monthName}`}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>

                {isConfirming && (
                  <div className="delete-confirm" role="alertdialog" aria-label={`Confirmar borrado de ${monthName}`}>
                    <p>¿Borrar <strong>{monthName}</strong> del historial? Podés deshacerlo unos segundos después.</p>
                    <div className="delete-confirm-actions">
                      <button className="confirm-btn ghost" onClick={() => setConfirmingId(null)}>Cancelar</button>
                      <button className="confirm-btn danger" onClick={() => handleDelete(record)}>
                        <Trash2 size={14} /> Sí, borrar
                      </button>
                    </div>
                  </div>
                )}

                <div className="final-balance">
                  <span className="label">Balance final</span>
                  <Money
                    ars={r.balance}
                    usd={r.balanceUsd}
                    className={`value ${r.balance >= 0 ? 'success-text' : 'danger-text'}`}
                  />
                </div>

                <div className="history-stats">
                  <div className="stat-item">
                    <div className="stat-icon income-bg">
                      <TrendingUp size={18} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-label">Ingresos</span>
                      <Money ars={r.income} usd={r.incomeUsd} className="stat-value" />
                    </div>
                  </div>

                  <div className="stat-item">
                    <div className="stat-icon expense-bg">
                      <TrendingDown size={18} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-label">Gastos</span>
                      <Money ars={r.expenses} usd={r.expensesUsd} className="stat-value" />
                    </div>
                  </div>

                  <div className="stat-item">
                    <div className="stat-icon balance-bg">
                      <Wallet size={18} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-label">Diferencia</span>
                      <Money
                        ars={diff}
                        usd={diffUsd}
                        className={`stat-value ${diff >= 0 ? 'success-text' : 'danger-text'}`}
                      />
                    </div>
                  </div>
                </div>

                {record.timestamp && (
                  <span className="closed-on">
                    Cerrado el {new Date(record.timestamp).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {createPortal(
        <div className="undo-toast-stack" aria-live="polite">
          <AnimatePresence>
            {undoItems.map((item) => (
              <motion.div
                key={item.id}
                className="undo-toast"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <span>Se borró <strong>{item.record.month || 'el mes'}</strong></span>
                <button className="undo-btn" onClick={() => handleUndo(item)}>
                  <Undo2 size={15} /> Deshacer
                </button>
                <button className="undo-close" onClick={() => dismissUndo(item.id)} aria-label="Cerrar aviso">
                  <X size={15} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Historial;
