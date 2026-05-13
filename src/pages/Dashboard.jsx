import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet, TrendingDown, Target, Edit2, Check } from 'lucide-react';
import { useData } from '../context/DataContext';
import './Dashboard.css';

const Dashboard = () => {
  const { 
    balance, 
    income, 
    availableBalance, 
    totalExpenses, 
    savings, 
    updateBalance, 
    updateIncome 
  } = useData();

  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [tempBalance, setTempBalance] = useState(balance);
  const [tempIncome, setTempIncome] = useState(income);

  const handleSaveBalance = () => {
    updateBalance(tempBalance);
    setIsEditingBalance(false);
  };

  const handleSaveIncome = () => {
    updateIncome(tempIncome);
    setIsEditingIncome(false);
  };

  // Calculate total savings progress
  const totalSavingsTarget = savings.reduce((sum, s) => sum + parseFloat(s.target), 0);
  const totalSavingsCurrent = savings.reduce((sum, s) => sum + parseFloat(s.current), 0);
  const savingsProgress = totalSavingsTarget > 0 ? (totalSavingsCurrent / totalSavingsTarget) * 100 : 0;

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div className="dashboard-container">
      <motion.h1 
        className="page-title"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        Resumen General
      </motion.h1>

      <div className="summary-grid">
        {/* Available Balance Card */}
        <motion.div 
          className="glass-panel summary-card balance-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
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
            <span className="field-label">Ingresos del mes:</span>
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
        </motion.div>

        {/* Expenses Card */}
        <motion.div 
          className="glass-panel summary-card expenses-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.1 }}
        >
          <div className="card-header">
            <TrendingDown className="card-icon danger" size={24} />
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
                animate={{ width: `${Math.min((totalExpenses / (parseFloat(income) || 1)) * 100, 100)}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <span className="progress-text">
              {((totalExpenses / (parseFloat(income) || 1)) * 100).toFixed(1)}% de los ingresos
            </span>
          </div>
        </motion.div>

        {/* Savings Card */}
        <motion.div 
          className="glass-panel summary-card savings-card"
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.2 }}
        >
          <div className="card-header">
            <Target className="card-icon success" size={24} />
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
    </div>
  );
};

export default Dashboard;
