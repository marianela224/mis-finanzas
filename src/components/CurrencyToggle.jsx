import './MoneyInput.css';

const CurrencyToggle = ({ value, onChange }) => (
  <div className="currency-toggle" role="group" aria-label="Moneda">
    <button
      type="button"
      className={value === 'ARS' ? 'active' : ''}
      onClick={() => onChange('ARS')}
    >
      $
    </button>
    <button
      type="button"
      className={value === 'USD' ? 'active' : ''}
      onClick={() => onChange('USD')}
    >
      US$
    </button>
  </div>
);

export default CurrencyToggle;
