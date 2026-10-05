import {
  Coffee,
  ShoppingBag,
  Car,
  Home as HomeIcon,
  Zap,
  Receipt,
  KeyRound,
  Building2,
  Tv,
  Tag
} from 'lucide-react';

export const CATEGORIES = [
  { id: 'comida', label: 'Comida', icon: Coffee },
  { id: 'compras', label: 'Compras', icon: ShoppingBag },
  { id: 'transporte', label: 'Transporte', icon: Car },
  { id: 'hogar', label: 'Hogar', icon: HomeIcon },
  { id: 'servicios', label: 'Servicios', icon: Zap },
  { id: 'alquiler', label: 'Alquiler', icon: KeyRound },
  { id: 'expensas', label: 'Expensas', icon: Building2 },
  { id: 'suscripciones', label: 'Plataformas', icon: Tv },
  { id: 'otros', label: 'Otros', icon: Receipt }
];

export const VARIABLE_CATEGORY_IDS = ['comida', 'compras', 'transporte', 'hogar', 'servicios', 'otros'];
export const FIXED_CATEGORY_IDS = ['alquiler', 'expensas', 'comida', 'servicios', 'suscripciones', 'otros'];

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id);

export const CustomCategoryIcon = Tag;

export const slugify = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// "  luz   del  hogar " -> "Luz del hogar"
export const normalizeCustomName = (name) => {
  const clean = String(name || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

export const customKey = (name) => `c_${slugify(name)}`;

// Clave con la que se agrupa un gasto en presupuestos y resúmenes:
// "otros" + nombre propio => una categoría nueva (ej. "c_luz").
export const categoryKeyOf = (expense) => {
  if (expense.category === 'otros' && expense.customCategory) {
    const slug = slugify(expense.customCategory);
    if (slug) return `c_${slug}`;
  }
  return expense.category || 'otros';
};

// Nombre visible de un gasto: el propio si lo escribió, o el de la categoría base.
export const categoryLabelOf = (expense) => {
  if (expense.category === 'otros' && expense.customCategory) return expense.customCategory;
  return getCategory(expense.category)?.label || 'Otros';
};

// Colores pastel para los gráficos (combinan con el turquesa de la app)
export const CATEGORY_COLORS = {
  alquiler: '#5FBDB8',
  comida: '#E0A857',
  servicios: '#8FA7E8',
  suscripciones: '#D68FB5',
  transporte: '#7FC8A9',
  hogar: '#C99BDB',
  compras: '#E39B7A',
  expensas: '#6FB1D9',
  otros: '#B9A58A'
};

const CUSTOM_PALETTE = ['#9AA5E8', '#E58FA6', '#86C8C0', '#D9B26F', '#B58FD6', '#7FB9E0', '#E0A08A'];

// Las categorías propias reciben siempre el mismo color según su nombre
export const colorForCategory = (key) => {
  if (CATEGORY_COLORS[key]) return CATEGORY_COLORS[key];
  let hash = 0;
  for (const ch of String(key)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CUSTOM_PALETTE[hash % CUSTOM_PALETTE.length];
};

export const labelForCategoryKey = (key, customCategories = []) => {
  const base = getCategory(key);
  if (base) return base.label;
  if (String(key).startsWith('c_')) {
    const found = customCategories.find((c) => `c_${c.id}` === key);
    if (found) return found.name;
    const raw = String(key).slice(2).replace(/-/g, ' ');
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return 'Otros';
};
