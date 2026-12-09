import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Repeat, Plus, Pencil, Pause, Play, Trash2, Check, Undo2, CalendarClock, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import MoneyInput from './MoneyInput';
import CurrencyToggle from './CurrencyToggle';
import PlatformLogo from './PlatformLogo';
import { PLATFORMS } from '../utils/platforms';
import { formatMoney, numberToInput, parseAmount, round2 } from '../utils/money';
import {
  FIXED_CATEGORY_IDS,
  getCategory,
  categoryLabelOf,
  CustomCategoryIcon
} from '../utils/categories';
import './FixedExpenses.css';

const fixedGroups = FIXED_CATEGORY_IDS.map((id) => getCategory(id));

const DEFAULT_NAMES = { alquiler: 'Alquiler', expensas: 'Expensas', comida: 'Comida' };

const formatTotals = (totals) => {
  const parts = [];
  if (totals.ARS !== 0) parts.push(formatMoney(totals.ARS));
  if (totals.USD !== 0) parts.push(formatMoney(totals.USD, 'USD'));
  return parts.length ? parts.join(' + ') : formatMoney(0);
};

const sumTotals = (items) => ({
  ARS: round2(items.filter((i) => i.currency !== 'USD').reduce((s, i) => s + (Number(i.amount) || 0), 0)),
  USD: round2(items.filter((i) => i.currency === 'USD').reduce((s, i) => s + (Number(i.amount) || 0), 0))
});

const usePayers = () => {
  const { coupleData } = useAuth();
  const isCouple = Boolean(coupleData?.person2);
  const options = isCouple
    ? [
        { key: 'p1', label: coupleData.person1 },
        { key: 'p2', label: coupleData.person2 },
        { key: 'both', label: 'Los dos' }
      ]
    : [{ key: 'p1', label: coupleData?.person1 || 'Yo' }];
  const labelOf = (key) => options.find((o) => o.key === key)?.label || '';
  return { isCouple, options, labelOf };
};

const PayerChips = ({ options, value, onChange }) => (
  <div className="payer-chips" role="group" aria-label="Quién paga">
    {options.map((o) => (
      <button
        key={o.key}
        type="button"
        className={`payer-chip ${value === o.key ? 'active' : ''}`}
        onClick={() => onChange(o.key)}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const RowIcon = ({ item }) => {
  if (item.platform) return <PlatformLogo platformId={item.platform} size={46} />;
  const isCustom = item.category === 'otros' && item.customCategory;
  const Icon = isCustom ? CustomCategoryIcon : getCategory(item.category)?.icon || CustomCategoryIcon;
  return (
    <span className="fixed-icon">
      <Icon size={22} />
    </span>
  );
};

/* ---------- Formulario: nuevo gasto fijo ---------- */
const NewFixedForm = ({ onClose, payers }) => {
  const { addFixedExpense } = useData();
  const [category, setCategory] = useState('alquiler');
  const [platform, setPlatform] = useState(null);
  const [name, setName] = useState(DEFAULT_NAMES.alquiler);
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('ARS');
  const [dueDay, setDueDay] = useState('');
  const [defaultPayer, setDefaultPayer] = useState('p1');
  const [saving, setSaving] = useState(false);

  const pickCategory = (id) => {
    setCategory(id);
    setPlatform(null);
    setName(DEFAULT_NAMES[id] || '');
  };

  const pickPlatform = (p) => {
    setPlatform(p.id);
    setName(p.name);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || parseAmount(amount) <= 0 || saving) return;
    setSaving(true);
    try {
      await addFixedExpense({
        name: name.trim(),
        amount,
        currency,
        category,
        customCategory,
        platform,
        dueDay,
        defaultPayer
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.form
      className="fixed-form"
      onSubmit={handleSubmit}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
    >
      <div className="form-group">
        <label>¿Qué tipo de gasto fijo es?</label>
        <div className="fixed-group-grid">
          {fixedGroups.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`category-btn ${category === g.id ? 'active' : ''}`}
              onClick={() => pickCategory(g.id)}
            >
              <g.icon size={20} />
              <span>{g.label}</span>
            </button>
          ))}
        </div>
      </div>

      {category === 'suscripciones' && (
        <div className="form-group">
          <label>Elegí la plataforma</label>
          <div className="platform-grid">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`platform-btn ${platform === p.id ? 'active' : ''}`}
                onClick={() => pickPlatform(p)}
              >
                <PlatformLogo platformId={p.id} size={40} />
                <span>{p.name}</span>
              </button>
            ))}
            <button
              type="button"
              className={`platform-btn ${platform === null ? 'active' : ''}`}
              onClick={() => { setPlatform(null); setName(''); }}
            >
              <span className="fixed-icon small"><Plus size={18} /></span>
              <span>Otra</span>
            </button>
          </div>
        </div>
      )}

      {category === 'otros' && (
        <div className="form-group">
          <label>¿Cómo se llama la categoría?</label>
          <input
            type="text"
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            placeholder="Ej. Colegio, Seguro, Gimnasio..."
            maxLength={30}
          />
        </div>
      )}

      <div className="form-group">
        <label>Nombre</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={category === 'servicios' ? 'Ej. Luz, Gas, Internet' : 'Ej. Nombre del gasto'}
          maxLength={40}
          required
        />
      </div>

      <div className="fixed-form-row">
        <div className="form-group grow">
          <label>Monto por mes</label>
          <div className="amount-row">
            <MoneyInput value={amount} onChange={setAmount} placeholder="0,00" required />
            <CurrencyToggle value={currency} onChange={setCurrency} />
          </div>
        </div>
        <div className="form-group day-field">
          <label>Vence el día</label>
          <input
            type="number"
            min="1"
            max="31"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            placeholder="1-31"
          />
        </div>
      </div>

      {payers.isCouple && (
        <div className="form-group">
          <label>¿Quién lo paga habitualmente?</label>
          <PayerChips options={payers.options} value={defaultPayer} onChange={setDefaultPayer} />
        </div>
      )}

      <p className="field-help">
        Se repite solo todos los meses. Podés cambiar el monto cuando suba, pausarlo o darlo de baja.
      </p>

      <div className="fixed-form-actions">
        <button type="button" className="fixed-btn ghost" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          <Plus size={18} /> Guardar gasto fijo
        </button>
      </div>
    </motion.form>
  );
};

/* ---------- Ventana: editar un gasto fijo ---------- */
const EditFixedModal = ({ instance, template, payers, onClose }) => {
  const { updateFixedExpense, deleteFixedExpense } = useData();
  const source = instance || template;
  const [name, setName] = useState(source.description || source.name || '');
  const [amount, setAmount] = useState(numberToInput(source.amount));
  const [currency, setCurrency] = useState(source.currency === 'USD' ? 'USD' : 'ARS');
  const [dueDay, setDueDay] = useState(source.dueDay ? String(source.dueDay) : '');
  const [defaultPayer, setDefaultPayer] = useState(template?.defaultPayer || source.defaultPayer || 'p1');
  const [scope, setScope] = useState('forward');
  const [saving, setSaving] = useState(false);

  const templateId = template?.id || instance?.fixedId;
  const isPaid = instance?.status === 'paid';

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || parseAmount(amount) <= 0 || saving) return;
    setSaving(true);
    try {
      const changes = { name: name.trim(), amount, currency, dueDay };
      if (scope === 'forward') changes.defaultPayer = defaultPayer;
      await updateFixedExpense(templateId, changes, scope);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`¿Dar de baja "${name}"? Deja de repetirse todos los meses.`)) {
      await deleteFixedExpense(templateId);
      onClose();
    }
  };

  return createPortal(
    <div className="fixed-modal-backdrop" onClick={onClose}>
      <motion.form
        className="fixed-modal glass-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Editar gasto fijo"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSave}
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
      >
        <div className="fixed-modal-head">
          <h3>Editar gasto fijo</h3>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="form-group">
          <label>Nombre</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        </div>

        <div className="fixed-form-row">
          <div className="form-group grow">
            <label>Monto</label>
            <div className="amount-row">
              <MoneyInput value={amount} onChange={setAmount} placeholder="0,00" required />
              <CurrencyToggle value={currency} onChange={setCurrency} />
            </div>
          </div>
          <div className="form-group day-field">
            <label>Vence el día</label>
            <input type="number" min="1" max="31" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
          </div>
        </div>

        {payers.isCouple && scope === 'forward' && (
          <div className="form-group">
            <label>¿Quién lo paga habitualmente?</label>
            <PayerChips options={payers.options} value={defaultPayer} onChange={setDefaultPayer} />
          </div>
        )}

        <div className="form-group">
          <label>¿Desde cuándo vale el cambio?</label>
          <div className="scope-options">
            <label className={`scope-option ${scope === 'forward' ? 'active' : ''}`}>
              <input type="radio" name="scope" checked={scope === 'forward'} onChange={() => setScope('forward')} />
              <span>
                <strong>De acá en adelante</strong>
                <small>
                  {isPaid
                    ? 'Este mes ya está pagado: vale desde el mes que viene.'
                    : 'Este mes y todos los próximos.'}
                </small>
              </span>
            </label>
            <label className={`scope-option ${scope === 'month' ? 'active' : ''}`}>
              <input type="radio" name="scope" checked={scope === 'month'} onChange={() => setScope('month')} />
              <span>
                <strong>Solo este mes</strong>
                <small>Los próximos meses siguen igual que antes.</small>
              </span>
            </label>
          </div>
        </div>

        <div className="fixed-form-actions spread">
          <button type="button" className="fixed-btn danger" onClick={handleDelete}>
            <Trash2 size={15} /> Dar de baja
          </button>
          <div className="actions-right">
            <button type="button" className="fixed-btn ghost" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Check size={18} /> Guardar
            </button>
          </div>
        </div>
      </motion.form>
    </div>,
    document.body
  );
};

/* ---------- Panel principal ---------- */
const FixedExpenses = () => {
  const {
    expenses,
    fixedExpenses,
    pendingFixedTotals,
    pendingFixedCount,
    payFixedExpense,
    unpayFixedExpense,
    pauseFixedExpense,
    resumeFixedExpense,
    deleteFixedExpense
  } = useData();
  const payers = usePayers();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [payingId, setPayingId] = useState(null);
  const [showPaused, setShowPaused] = useState(false);

  const instances = expenses
    .filter((e) => e.fixed)
    .sort((a, b) => (a.dueDay || 99) - (b.dueDay || 99) || String(a.description).localeCompare(String(b.description)));
  const paidInstances = instances.filter((e) => e.status === 'paid');
  const paused = fixedExpenses.filter((t) => t.active === false);
  const platformTemplates = fixedExpenses.filter((t) => t.active !== false && t.category === 'suscripciones');
  const platformMonthly = sumTotals(platformTemplates);
  const platformYearly = { ARS: round2(platformMonthly.ARS * 12), USD: round2(platformMonthly.USD * 12) };

  const editingInstance = editingId ? instances.find((i) => i.fixedId === editingId) : null;
  const editingTemplate = editingId ? fixedExpenses.find((t) => t.id === editingId) : null;

  const handlePay = (instance) => {
    if (!payers.isCouple) {
      payFixedExpense(instance.fixedId, 'p1', payers.labelOf('p1'));
      return;
    }
    setPayingId(payingId === instance.fixedId ? null : instance.fixedId);
  };

  const confirmPay = (instance, key) => {
    payFixedExpense(instance.fixedId, key, payers.labelOf(key));
    setPayingId(null);
  };

  const handleDeletePaused = (template) => {
    if (window.confirm(`¿Eliminar "${template.name}" para siempre?`)) deleteFixedExpense(template.id);
  };

  return (
    <motion.div
      id="fijos"
      className="glass-panel fixed-panel"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <div className="list-header fixed-header">
        <div className="fixed-title">
          <Repeat size={22} className="fixed-title-icon" />
          <div>
            <h2>Gastos fijos del mes</h2>
            <span className="fixed-subtitle">Se repiten solos cada mes · alquiler, expensas, servicios, plataformas…</span>
          </div>
        </div>
        <button className="btn-primary fixed-add-btn" onClick={() => setShowForm((v) => !v)}>
          {showForm ? <><X size={18} /> Cerrar</> : <><Plus size={18} /> Nuevo gasto fijo</>}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showForm && <NewFixedForm key="new-form" onClose={() => setShowForm(false)} payers={payers} />}
      </AnimatePresence>

      {instances.length > 0 && (
        <div className="fixed-summary">
          <div className="summary-pill paid">
            <span>Pagados</span>
            <strong>{formatTotals(sumTotals(paidInstances))}</strong>
          </div>
          <div className="summary-pill pending">
            <span>Por pagar ({pendingFixedCount})</span>
            <strong>{formatTotals(pendingFixedTotals)}</strong>
          </div>
        </div>
      )}

      <div className="fixed-list">
        {instances.length === 0 ? (
          <p className="empty-state">
            Todavía no cargaron gastos fijos. Sumá el alquiler, las expensas o una plataforma y se repetirán solos cada mes.
          </p>
        ) : (
          instances.map((item) => {
            const isPaid = item.status === 'paid';
            return (
              <div key={item.id} className={`fixed-row ${isPaid ? 'is-paid' : ''}`}>
                <RowIcon item={item} />
                <div className="fixed-info">
                  <h4>{item.description}</h4>
                  <span className="fixed-meta">
                    <span className="category-pill">{categoryLabelOf(item)}</span>
                    {item.dueDay && (
                      <span className="meta-item"><CalendarClock size={12} /> vence el {item.dueDay}</span>
                    )}
                    {isPaid ? (
                      <span className="meta-item paid-by">
                        <Check size={12} /> Pagó {payers.labelOf(item.paidBy) || item.user}
                        {item.paidAt && ` · ${new Date(item.paidAt).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}`}
                      </span>
                    ) : (
                      payers.isCouple && <span className="meta-item">Suele pagar: {payers.labelOf(item.defaultPayer)}</span>
                    )}
                  </span>
                </div>
                <div className="fixed-amount">{formatMoney(item.amount, item.currency)}</div>
                <div className="fixed-actions">
                  {isPaid ? (
                    <button className="fixed-btn ghost" onClick={() => unpayFixedExpense(item.fixedId)}>
                      <Undo2 size={15} /> Deshacer
                    </button>
                  ) : (
                    <button className="fixed-btn primary" onClick={() => handlePay(item)}>
                      <Check size={15} /> Pagado
                    </button>
                  )}
                  <button className="fixed-icon-btn" onClick={() => setEditingId(item.fixedId)} title="Editar" aria-label={`Editar ${item.description}`}>
                    <Pencil size={16} />
                  </button>
                  <button className="fixed-icon-btn" onClick={() => pauseFixedExpense(item.fixedId)} title="Pausar (deja de repetirse)" aria-label={`Pausar ${item.description}`}>
                    <Pause size={16} />
                  </button>
                </div>

                {payingId === item.fixedId && !isPaid && (
                  <div className="payer-chooser">
                    <span>¿Quién lo pagó?</span>
                    <div className="payer-chips">
                      {payers.options.map((o) => (
                        <button
                          key={o.key}
                          type="button"
                          className={`payer-chip ${item.defaultPayer === o.key ? 'suggested' : ''}`}
                          onClick={() => confirmPay(item, o.key)}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {(platformMonthly.ARS > 0 || platformMonthly.USD > 0) && (
        <div className="platform-insight">
          <strong>Plataformas:</strong> {formatTotals(platformMonthly)} por mes, {formatTotals(platformYearly)} al año.
          <span> ¿Las usan todas? Pausá las que no.</span>
        </div>
      )}

      {paused.length > 0 && (
        <div className="paused-section">
          <button className="paused-toggle" onClick={() => setShowPaused((v) => !v)}>
            <Pause size={14} /> Pausados ({paused.length}) {showPaused ? '▲' : '▼'}
          </button>
          {showPaused && (
            <div className="paused-list">
              {paused.map((t) => (
                <div key={t.id} className="paused-row">
                  {t.platform ? <PlatformLogo platformId={t.platform} size={34} /> : null}
                  <span className="paused-name">{t.name}</span>
                  <span className="paused-amount">{formatMoney(t.amount, t.currency)}</span>
                  <button className="fixed-btn ghost" onClick={() => resumeFixedExpense(t.id)}>
                    <Play size={14} /> Reanudar
                  </button>
                  <button className="fixed-icon-btn" onClick={() => handleDeletePaused(t)} title="Eliminar" aria-label={`Eliminar ${t.name}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editingId && (editingInstance || editingTemplate) && (
        <EditFixedModal
          key={editingId}
          instance={editingInstance}
          template={editingTemplate}
          payers={payers}
          onClose={() => setEditingId(null)}
        />
      )}
    </motion.div>
  );
};

export default FixedExpenses;
