import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plane, Car, Home as HomeIcon, Plus, Edit2, Check } from 'lucide-react';
import { useData } from '../context/DataContext';
import './Ahorros.css';

const iconMap = {
  Plane,
  Car,
  Home: HomeIcon
};

const Ahorros = () => {
  const { savings, addSavingContribution, updateSavingTarget } = useData();
  const [contributions, setContributions] = useState({});
  const [editingTarget, setEditingTarget] = useState(null);
  const [tempTarget, setTempTarget] = useState('');

  const handleContributionChange = (id, value) => {
    setContributions(prev => ({ ...prev, [id]: value }));
  };

  const handleAddContribution = (id) => {
    const amount = contributions[id];
    if (amount && !isNaN(amount) && Number(amount) > 0) {
      addSavingContribution(id, amount);
      setContributions(prev => ({ ...prev, [id]: '' }));
    }
  };

  const startEditingTarget = (saving) => {
    setEditingTarget(saving.id);
    setTempTarget(saving.target);
  };

  const saveTarget = (id) => {
    if (tempTarget && !isNaN(tempTarget) && Number(tempTarget) > 0) {
      updateSavingTarget(id, tempTarget);
    }
    setEditingTarget(null);
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 }
  };

  return (
    <div className="ahorros-container">
      <motion.h1 
        className="page-title"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        Gestor de Ahorros
      </motion.h1>

      <div className="savings-grid">
        {savings.map((saving, index) => {
          const Icon = iconMap[saving.icon] || Plane;
          const progress = Math.min((parseFloat(saving.current) / parseFloat(saving.target)) * 100, 100);

          return (
            <motion.div 
              key={saving.id}
              className="glass-panel saving-card"
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              transition={{ delay: index * 0.1, duration: 0.4 }}
            >
              <div className="saving-header">
                <div className="saving-icon-wrapper">
                  <Icon size={28} />
                </div>
                <h3>{saving.name}</h3>
              </div>

              <div className="saving-details">
                <div className="detail-row">
                  <span className="label">Ahorrado:</span>
                  <span className="value success-text">${parseFloat(saving.current).toLocaleString('es-AR')}</span>
                </div>
                
                <div className="detail-row meta-row">
                  <span className="label">Meta:</span>
                  {editingTarget === saving.id ? (
                    <div className="edit-target-group">
                      <input 
                        type="number"
                        value={tempTarget}
                        onChange={(e) => setTempTarget(e.target.value)}
                        className="target-input"
                      />
                      <button onClick={() => saveTarget(saving.id)} className="icon-btn success">
                        <Check size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="view-target-group">
                      <span className="value">${parseFloat(saving.target).toLocaleString('es-AR')}</span>
                      <button onClick={() => startEditingTarget(saving)} className="icon-btn">
                        <Edit2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="saving-progress">
                <div className="progress-header">
                  <span>Progreso</span>
                  <span>{progress.toFixed(1)}%</span>
                </div>
                <div className="progress-bar-bg">
                  <motion.div 
                    className="progress-bar-fill primary-bg"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                </div>
                <div className="remaining-text">
                  Faltan ${ (parseFloat(saving.target) - parseFloat(saving.current) > 0 
                    ? parseFloat(saving.target) - parseFloat(saving.current) 
                    : 0).toLocaleString('es-AR') }
                </div>
              </div>

              <div className="contribution-action">
                <input 
                  type="number" 
                  placeholder="Sumar al fondo..."
                  value={contributions[saving.id] || ''}
                  onChange={(e) => handleContributionChange(saving.id, e.target.value)}
                />
                <button 
                  className="btn-primary small-btn"
                  onClick={() => handleAddContribution(saving.id)}
                >
                  <Plus size={18} />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Ahorros;
