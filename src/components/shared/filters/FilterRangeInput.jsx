import React from 'react';
import './FilterRangeInput.css';

/**
 * FilterRangeInput - Min/max range input for numeric values
 * 
 * @param {number} min - Minimum allowed value
 * @param {number} max - Maximum allowed value
 * @param {object} value - Current value: { min: number|null, max: number|null }
 * @param {function} onChange - Callback when value changes: (newValue) => void
 * @param {string} label - Label for the range input
 * @param {number} step - Step increment for number input
 */
const FilterRangeInput = ({ 
  min = 0, 
  max = 100, 
  value, 
  onChange, 
  label,
  step = 1
}) => {
  const handleMinChange = (e) => {
    const newMin = e.target.value ? parseFloat(e.target.value) : null;
    onChange({ ...value, min: newMin });
  };

  const handleMaxChange = (e) => {
    const newMax = e.target.value ? parseFloat(e.target.value) : null;
    onChange({ ...value, max: newMax });
  };

  const handleKeyDown = (e) => {
    // Allow: backspace, delete, tab, escape, enter, decimal point
    if ([46, 8, 9, 27, 13, 110, 190].indexOf(e.keyCode) !== -1 ||
      // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
      (e.keyCode === 65 && e.ctrlKey === true) ||
      (e.keyCode === 67 && e.ctrlKey === true) ||
      (e.keyCode === 86 && e.ctrlKey === true) ||
      (e.keyCode === 88 && e.ctrlKey === true) ||
      // Allow: home, end, left, right, down, up
      (e.keyCode >= 35 && e.keyCode <= 40)) {
      return;
    }
    // Ensure that it is a number and stop the keypress
    if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
      e.preventDefault();
    }
  };

  return (
    <div className="filter-range-input" role="group" aria-label={label}>
      <div className="filter-input-group">
        <label htmlFor={`${label}-min`} className="filter-input-label">
          Min {label}
        </label>
        <input
          id={`${label}-min`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value.min ?? ''}
          onChange={handleMinChange}
          onKeyDown={handleKeyDown}
          placeholder={min.toString()}
          className="filter-number-input"
          aria-label={`Minimum ${label}`}
        />
      </div>
      <div className="filter-range-separator">—</div>
      <div className="filter-input-group">
        <label htmlFor={`${label}-max`} className="filter-input-label">
          Max {label}
        </label>
        <input
          id={`${label}-max`}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value.max ?? ''}
          onChange={handleMaxChange}
          onKeyDown={handleKeyDown}
          placeholder={max.toString()}
          className="filter-number-input"
          aria-label={`Maximum ${label}`}
        />
      </div>
    </div>
  );
};

export default FilterRangeInput;