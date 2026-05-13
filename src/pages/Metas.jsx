import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CheckCircle2, Circle, Trash2, Target } from 'lucide-react';
import { useData } from '../context/DataContext';
import './Metas.css';

const Metas = () => {
  const { goals, addGoal, toggleGoal, deleteGoal } = useData();
  const [newGoal, setNewGoal] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newGoal.trim()) {
      addGoal(newGoal.trim());
      setNewGoal('');
    }
  };

  const completedCount = goals.filter(g => g.completed).length;
  const progress = goals.length > 0 ? (completedCount / goals.length) * 100 : 0;

  return (
    <div className="metas-container">
      <motion.h1 
        className="page-title"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        Objetivos en Pareja
      </motion.h1>

      <div className="metas-layout">
        {/* Goals Progress & Form */}
        <motion.div 
          className="glass-panel goals-summary"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="summary-header">
            <Target size={32} className="target-icon" />
            <div>
              <h2>Nuestro Progreso</h2>
              <p>{completedCount} de {goals.length} metas completadas</p>
            </div>
          </div>
          
          <div className="progress-bar-container mt-4 mb-6">
            <div className="progress-bar-bg height-lg">
              <motion.div 
                className="progress-bar-fill primary-bg"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
            <span className="progress-text">{progress.toFixed(0)}%</span>
          </div>

          <form onSubmit={handleSubmit} className="add-goal-form">
            <input 
              type="text" 
              placeholder="Escribe una nueva meta..." 
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary icon-only">
              <Plus size={24} />
            </button>
          </form>
        </motion.div>

        {/* Goals List */}
        <motion.div 
          className="goals-list-container"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <AnimatePresence>
            {goals.length === 0 ? (
              <motion.div 
                className="empty-goals"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <p>Aún no hay metas definidas. ¡Piensen en grande y agreguen una!</p>
              </motion.div>
            ) : (
              goals.map((goal, index) => (
                <motion.div 
                  key={goal.id}
                  className={`glass-panel goal-item ${goal.completed ? 'completed' : ''}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <button 
                    className="toggle-btn"
                    onClick={() => toggleGoal(goal.id)}
                  >
                    {goal.completed ? (
                      <CheckCircle2 size={28} className="success" />
                    ) : (
                      <Circle size={28} className="pending" />
                    )}
                  </button>
                  
                  <span className="goal-title">{goal.title}</span>
                  
                  <button 
                    className="delete-btn"
                    onClick={() => deleteGoal(goal.id)}
                  >
                    <Trash2 size={20} />
                  </button>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};

export default Metas;
