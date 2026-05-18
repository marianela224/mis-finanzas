import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plane, Car, Home as HomeIcon, Plus, Edit2, Check, Trash2, Heart, Gift, Coffee, ShoppingBag, Zap, Briefcase } from 'lucide-react';
import { useData } from '../context/DataContext';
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
    const val = parseFloat(tempTarget);
    if (!isNaN(val)) {
      updateSavingTarget(id, val);
    }
    setEditingTarget(null);
  };

  const handleCreateSaving = (e) => {
    e.preventDefault();
    if (newName && newTarget) {
      addSaving({
        name: newName,
        target: parseFloat(newTarget),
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
          const progress = Math.min((parseFloat(saving.current) / parseFloat(saving.target)) * 100, 100);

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
                <input 
                  type="number" 
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  placeholder="0.00"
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
