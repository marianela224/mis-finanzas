import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plane, Car, Home as HomeIcon, Plus, Edit2, Check, Trash2, Heart, Gift, Coffee, ShoppingBag, Zap, Briefcase } from 'lucide-react';
import { useData } from '../context/DataContext';
import MoneyInput from '../components/MoneyInput';
import ProgressRing from '../components/ProgressRing';
import { formatMoney, numberToInput, parseAmount } from '../utils/money';
import './Ahorros.css';

const iconMap = {
  Plane,
  Car,
  Home: HomeIcon,
  Heart,
  Gift,
  Coffee,
  ShoppingBag,
  Zap,
  Briefcase
};

const iconOptions = [
  { id: 'Plane', icon: Plane, label: 'Viaje' },
  { id: 'Car', icon: Car, label: 'Auto' },
  { id: 'Home', icon: HomeIcon, label: 'Casa' },
  { id: 'Heart', icon: Heart, label: 'Salud' },
  { id: 'Gift', icon: Gift, label: 'Regalo' },
  { id: 'Coffee', icon: Coffee, label: 'Ocio' },
  { id: 'ShoppingBag', icon: ShoppingBag, label: 'Compras' },
  { id: 'Zap', icon: Zap, label: 'Servicios' },
  { id: 'Briefcase', icon: Briefcase, label: 'Trabajo' }
];

const MONTH_MS = 30.44 * 24 * 60 * 60 * 1000;

// Estima cuándo llegan a la meta según el ritmo al que fueron aportando
const savingEta = (saving) => {
  const target = parseFloat(saving.target) || 0;
  const current = parseFloat(saving.current) || 0;
  if (target > 0 && current >= target) return { text: '¡Meta cumplida! 🎉', done: true };
  const contributed = parseFloat(saving.contributedTotal) || 0;
  if (!contributed || !saving.firstContributionAt) {
    return { text: 'Sumen al fondo y les calculo cuándo llegan.', done: false };
  }
  const months = Math.max((Date.now() - new Date(saving.firstContributionAt).getTime()) / MONTH_MS, 1);
  const pace = contributed / months;
  const needed = Math.ceil((target - current) / pace);
  if (needed <= 1) return { text: 'A este ritmo llegan el mes que viene.', done: false };
  if (needed < 12) return { text: `A este ritmo llegan en ${needed} meses.`, done: false };
  const years = Math.floor(needed / 12);
  const rest = needed % 12;
  const yearsText = `${years} ${years === 1 ? 'año' : 'años'}`;
  return { text: rest ? `A este ritmo llegan en ${yearsText} y ${rest} ${rest === 1 ? 'mes' : 'meses'}.` : `A este ritmo llegan en ${yearsText}.`, done: false };
};

const Ahorros = () => {
  const { savings, addSavingContribution, updateSavingTarget, addSaving, deleteSaving } = useData();
  const [contributions, setContributions] = useState({});
  const [editingTarget, setEditingTarget] = useState(null);
  const [tempTarget, setTempTarget] = useState('');
  
  // States for new saving goal
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newIcon, setNewIcon] = useState('Plane');

  const handleContributionChange = (id, value) => {
    setContributions(prev => ({ ...prev, [id]: value }));
  };

  const handleAddContribution = (id) => {
    const amount = parseAmount(contributions[id]);
    if (amount > 0) {
      addSavingContribution(id, amount);
      setContributions(prev => ({ ...prev, [id]: '' }));
    }
  };

  const startEditingTarget = (saving) => {
    setEditingTarget(saving.id);
    setTempTarget(numberToInput(saving.target));
  };

  const saveTarget = (id) => {
    const val = parseAmount(tempTarget);
    if (val > 0) {
      updateSavingTarget(id, val);
    }
    setEditingTarget(null);
  };

  const handleCreateSaving = (e) => {
    e.preventDefault();
    if (newName && parseAmount(newTarget) > 0) {
      addSaving({
        name: newName,
        target: parseAmount(newTarget),
        icon: newIcon,
        current: 0
      });
      setNewName('');
      setNewTarget('');
      setShowAddForm(false);
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { duration: 0.4, ease: "easeOut" }
    },
    hover: {
      y: -10,
      scale: 1.02,
      transition: { duration: 0.3 }
    }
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
          const targetValue = parseFloat(saving.target) || 0;
          const progress = targetValue > 0 ? Math.min(((parseFloat(saving.current) || 0) / targetValue) * 100, 100) : 0;
          const eta = savingEta(saving);

          return (
            <motion.div 
              key={saving.id}
              className="glass-panel saving-card"
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              whileHover="hover"
              transition={{ delay: index * 0.1 }}
              layout
            >
              <div className="saving-header">
                <div className="saving-icon-wrapper">
                  <Icon size={28} />
                </div>
                <h3>{saving.name}</h3>
                <button 
                  className="delete-saving-btn"
                  onClick={() => deleteSaving(saving.id)}
                  title="Eliminar meta de ahorro"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="saving-body">
                <ProgressRing percent={progress} size={96} />
                <div className="saving-details">
                  <div className="detail-row">
                    <span className="label">Ahorrado:</span>
                    <span className="value success-text">{formatMoney(saving.current)}</span>
                  </div>
                  
                  <div className="detail-row meta-row">
                    <span className="label">Meta:</span>
                    {editingTarget === saving.id ? (
                      <div className="edit-target-group">
                        <MoneyInput
                          value={tempTarget}
                          onChange={setTempTarget}
                          className="target-input"
                          placeholder="0,00"
                        />
                        <button onClick={() => saveTarget(saving.id)} className="icon-btn success">
                          <Check size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="view-target-group">
                        <span className="value">{formatMoney(saving.target)}</span>
                        <button onClick={() => startEditingTarget(saving)} className="icon-btn">
                          <Edit2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="detail-row remaining-row">
                    <span className="label">Faltan:</span>
                    <span className="value">{formatMoney(Math.max(targetValue - (parseFloat(saving.current) || 0), 0))}</span>
                  </div>
                </div>
              </div>

              <p className={`saving-eta ${eta.done ? 'is-done' : ''}`}>{eta.text}</p>

              <div className="contribution-action">
                <MoneyInput
                  placeholder="Sumar al fondo..."
                  value={contributions[saving.id] || ''}
                  onChange={(value) => handleContributionChange(saving.id, value)}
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

        {/* Add New Saving Goal Button/Form */}
        {!showAddForm ? (
          <motion.button 
            className="glass-panel add-saving-card"
            onClick={() => setShowAddForm(true)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="add-icon-wrapper">
              <Plus size={32} />
            </div>
            <span>Nueva Meta de Ahorro</span>
          </motion.button>
        ) : (
          <motion.div 
            className="glass-panel saving-card add-form-card"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="saving-header">
              <h3>Configurar Meta</h3>
              <button className="close-btn" onClick={() => setShowAddForm(false)}>×</button>
            </div>
            
            <form onSubmit={handleCreateSaving} className="add-saving-form">
              <div className="form-group">
                <label>Nombre</label>
                <input 
                  type="text" 
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Boda"
                  required
                />
              </div>
              
              <div className="form-group">
                <label>Meta ($)</label>
                <MoneyInput
                  value={newTarget}
                  onChange={setNewTarget}
                  placeholder="0,00"
                  required
                />
              </div>

              <div className="form-group">
                <label>Icono</label>
                <div className="icon-selector">
                  {iconOptions.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`icon-opt ${newIcon === opt.id ? 'active' : ''}`}
                      onClick={() => setNewIcon(opt.id)}
                      title={opt.label}
                    >
                      <opt.icon size={20} />
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn-primary w-100">
                Crear Meta
              </button>
            </form>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Ahorros;
