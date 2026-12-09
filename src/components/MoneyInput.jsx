import { useLayoutEffect, useRef } from 'react';
import { formatAmountInput } from '../utils/money';
import './MoneyInput.css';

const isAmountChar = (ch) => /[\d,]/.test(ch);

// Campo de monto con puntos de miles automáticos: se escribe 2300 y se ve 2.300.
// "value" y "onChange" trabajan con el texto ya formateado; usá parseAmount()
// para convertirlo a número al guardar.
const MoneyInput = ({ value, onChange, className = '', ...rest }) => {
  const inputRef = useRef(null);
  const pendingCaret = useRef(null);

  useLayoutEffect(() => {
    if (pendingCaret.current !== null && inputRef.current) {
      inputRef.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
  }, [value]);

  const handleChange = (e) => {
    const el = e.target;
    let raw = el.value;
    let caret = el.selectionStart ?? raw.length;

    // Los puntos de miles los pone la app, así que un punto escrito a mano
    // significa "decimales": lo convertimos en coma si todavía no hay una.
    if (e.nativeEvent?.data === '.' && !raw.includes(',')) {
      raw = `${raw.slice(0, caret - 1)},${raw.slice(caret)}`;
    }

    const charsBeforeCaret = [...raw.slice(0, caret)].filter(isAmountChar).length;
    const formatted = formatAmountInput(raw);

    let newCaret = 0;
    let seen = 0;
    while (newCaret < formatted.length && seen < charsBeforeCaret) {
      if (isAmountChar(formatted[newCaret])) seen += 1;
      newCaret += 1;
    }

    pendingCaret.current = newCaret;
    if (formatted === value) {
      requestAnimationFrame(() => {
        if (inputRef.current) inputRef.current.setSelectionRange(newCaret, newCaret);
      });
    }
    onChange(formatted);
  };

  return (
    <input
      {...rest}
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={handleChange}
      className={`money-input ${className}`.trim()}
    />
  );
};

export default MoneyInput;
