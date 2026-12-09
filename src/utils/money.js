export const CURRENCIES = {
  ARS: { id: 'ARS', symbol: '$', label: 'Pesos' },
  USD: { id: 'USD', symbol: 'US$', label: 'Dólares' }
};

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const groupThousands = (intStr) => intStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Formato es-AR hecho a mano para que el punto de los miles aparezca siempre
// (Intl omite el separador en números de 4 cifras: 2300 -> "2300").
export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0,00';
  const abs = Math.abs(round2(n));
  const [int, dec] = abs.toFixed(2).split('.');
  const sign = n < 0 && abs !== 0 ? '-' : '';
  return `${sign}${groupThousands(int)},${dec}`;
}

export function formatMoney(value, currency = 'ARS') {
  const symbol = currency === 'USD' ? CURRENCIES.USD.symbol : CURRENCIES.ARS.symbol;
  const formatted = formatNumber(value);
  if (formatted.startsWith('-')) return `-${symbol} ${formatted.slice(1)}`;
  return `${symbol} ${formatted}`;
}

// "2.300,50" -> 2300.5   (punto = miles, coma = decimales)
export function parseAmount(input) {
  if (typeof input === 'number') return Number.isFinite(input) ? round2(input) : 0;
  if (!input) return 0;
  const cleaned = String(input).replace(/[^\d,]/g, '');
  const normalized = cleaned.replace(',', '.');
  const n = parseFloat(normalized);
  return Number.isFinite(n) ? round2(n) : 0;
}

// Normaliza lo que va escribiendo la persona: solo dígitos y una coma,
// máximo 2 decimales, puntos de miles automáticos.
export function formatAmountInput(raw) {
  const s = String(raw ?? '').replace(/[^\d,]/g, '');
  const commaIdx = s.indexOf(',');
  let intPart = commaIdx === -1 ? s : s.slice(0, commaIdx);
  const decPart = commaIdx === -1 ? null : s.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2);
  intPart = intPart.replace(/^0+(?=\d)/, '');
  const grouped = groupThousands(intPart);
  if (decPart === null) return grouped;
  return `${grouped || '0'},${decPart}`;
}

// Para precargar un input con un número guardado (2300.5 -> "2.300,5").
export function numberToInput(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return '';
  const [int, dec] = round2(n).toFixed(2).split('.');
  const trimmedDec = dec.replace(/0+$/, '');
  return trimmedDec ? `${groupThousands(int)},${trimmedDec}` : groupThousands(int);
}
