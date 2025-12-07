import React from 'react';
import './FilterRadioGroup.css';

/**
 * FilterRadioGroup - Single-select radio button group
 * 
 * @param {Array} options - Array of option objects: { value: string, label: string }
 * @param {string} selectedValue - Currently selected value
 * @param {function} onChange - Callback when selection changes: (newValue) => void
 * @param {string} label - Accessible label for the group
 * @param {string} name - Name attribute for radio group (defaults to label)
 */
const FilterRadioGroup = ({ 
  options, 
  selectedValue, 
  onChange, 
  label,
  name
}) => {
  const groupName = name || label?.replace(/\s+/g, '-').toLowerCase() || 'radio-group';

  const handleKeyDown = (e, value) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onChange(value);
    }
    // Arrow key navigation
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const currentIndex = options.findIndex(opt => opt.value === selectedValue);
      const nextIndex = (currentIndex + 1) % options.length;
      onChange(options[nextIndex].value);
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const currentIndex = options.findIndex(opt => opt.value === selectedValue);
      const prevIndex = (currentIndex - 1 + options.length) % options.length;
      onChange(options[prevIndex].value);
    }
  };

  return (
    <div className="filter-radio-group" role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <label 
          key={option.value} 
          className="filter-radio-item" 
          htmlFor={`${groupName}-${option.value}`}
        >
          <input
            id={`${groupName}-${option.value}`}
            type="radio"
            name={groupName}
            value={option.value}
            checked={selectedValue === option.value}
            onChange={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, option.value)}
            aria-label={option.label}
            tabIndex={selectedValue === option.value || (index === 0 && !selectedValue) ? 0 : -1}
          />
          <span className="filter-radio-label">{option.label}</span>
        </label>
      ))}
    </div>
  );
};

export default FilterRadioGroup;