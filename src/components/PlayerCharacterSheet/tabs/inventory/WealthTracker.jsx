import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';

/**
 * WealthTracker - Display and edit character currency
 * Phase 7-8: Five currency types (CP, SP, EP, GP, PP) with total in GP
 */
const WealthTracker = ({ character }) => {
  const { dispatch } = useGame();
  const [editingCurrency, setEditingCurrency] = useState(null);

  const currency = character.inventory || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };

  // Currency conversion rates to GP
  const conversionRates = {
    cp: 0.01,  // 100 CP = 1 GP
    sp: 0.1,   // 10 SP = 1 GP
    ep: 0.5,   // 2 EP = 1 GP
    gp: 1,     // 1 GP = 1 GP
    pp: 10     // 1 PP = 10 GP
  };

  // Calculate total wealth in GP
  const totalGP = Object.entries(currency).reduce((total, [type, amount]) => {
    if (conversionRates[type]) {
      return total + (amount || 0) * conversionRates[type];
    }
    return total;
  }, 0);

  const handleCurrencyChange = (currencyType, newValue) => {
    const value = parseInt(newValue) || 0;
    
    dispatch({
      type: 'UPDATE_PC_CURRENCY',
      payload: {
        characterId: character.id,
        currencyType,
        value
      }
    });
    
    setEditingCurrency(null);
  };

  const handleCurrencyClick = (currencyType) => {
    setEditingCurrency(currencyType);
  };

  const handleKeyPress = (e, currencyType) => {
    if (e.key === 'Enter') {
      handleCurrencyChange(currencyType, e.target.value);
    } else if (e.key === 'Escape') {
      setEditingCurrency(null);
    }
  };

  const currencyTypes = [
    { key: 'pp', label: 'PP', name: 'Platinum', color: '#e5e7eb' },
    { key: 'gp', label: 'GP', name: 'Gold', color: '#fbbf24' },
    { key: 'ep', label: 'EP', name: 'Electrum', color: '#a3e635' },
    { key: 'sp', label: 'SP', name: 'Silver', color: '#d1d5db' },
    { key: 'cp', label: 'CP', name: 'Copper', color: '#fb923c' }
  ];

  return (
    <div className="pc-inventory-section pc-wealth-tracker">
      <div className="pc-inventory-section-header">
        <h3 className="pc-inventory-section-title">Currency</h3>
      </div>
      
      <div className="pc-wealth-tracker-content">
        <div className="pc-currency-grid">
          {currencyTypes.map(({ key, label, name, color }) => (
            <div key={key} className="pc-currency-row">
              <span 
                className="pc-currency-label"
                style={{ color }}
                title={name}
              >
                {label}:
              </span>
              {editingCurrency === key ? (
                <input
                  type="number"
                  className="pc-currency-input"
                  defaultValue={currency[key] || 0}
                  onBlur={(e) => handleCurrencyChange(key, e.target.value)}
                  onKeyDown={(e) => handleKeyPress(e, key)}
                  autoFocus
                  min="0"
                />
              ) : (
                <span 
                  className="pc-currency-value"
                  onClick={() => handleCurrencyClick(key)}
                  title="Click to edit"
                >
                  {currency[key] || 0}
                </span>
              )}
            </div>
          ))}
        </div>
        
        <div className="pc-wealth-total">
          <span className="pc-wealth-total-label">Total Wealth:</span>
          <span className="pc-wealth-total-value">{totalGP.toFixed(2)} GP</span>
        </div>
        
        <div className="pc-wealth-converter-hint">
          <span className="pc-wealth-hint-icon">💡</span>
          <span className="pc-wealth-hint-text">Click any value to edit</span>
        </div>
      </div>
    </div>
  );
};

export default WealthTracker;