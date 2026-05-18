import { motion } from 'framer-motion';
import { useData } from '../context/DataContext';
import { History, TrendingUp, TrendingDown, Wallet, Calendar } from 'lucide-react';
import './Historial.css';

const Historial = () => {
  const { history } = useData();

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
          {history.map((record) => (
            <motion.div 
              key={record.id} 
              className="glass-panel history-card"
              variants={itemVariants}
            >
              <div className="history-card-header">
                <div className="month-badge">
                  <Calendar size={16} />
                  <span>{record.month}</span>
                </div>
                <div className="final-balance">
                  <span className="label">Balance Final:</span>
                  <span className={`value ${record.balance >= 0 ? 'success-text' : 'danger-text'}`}>
                    ${record.balance.toLocaleString('es-AR')}
                  </span>
                </div>
              </div>

              <div className="history-stats">
                <div className="stat-item">
                  <div className="stat-icon income-bg">
                    <TrendingUp size={18} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Ingresos</span>
                    <span className="stat-value">${record.income.toLocaleString('es-AR')}</span>
                  </div>
                </div>

                <div className="stat-item">
                  <div className="stat-icon expense-bg">
                    <TrendingDown size={18} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Gastos</span>
                    <span className="stat-value">${record.expenses.toLocaleString('es-AR')}</span>
                  </div>
                </div>

                <div className="stat-item">
                  <div className="stat-icon balance-bg">
                    <Wallet size={18} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Diferencia</span>
                    <span className={`stat-value ${(record.income - record.expenses) >= 0 ? 'success-text' : 'danger-text'}`}>
                      ${(record.income - record.expenses).toLocaleString('es-AR')}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default Historial;
