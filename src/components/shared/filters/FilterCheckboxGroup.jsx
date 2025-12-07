import React, { useState, useMemo } from 'react';
import './FilterCheckboxGroup.css';

/**
 * FilterCheckboxGroup - Multi-select checkbox group with search
 * 
 * @param {Array} options - Array of option objects: { value: string, label: string, count?: number }
 * @param {Array} selectedValues - Array of selected values
 * @param {function} onChange - Callback when selection changes: (newSelectedValues) => void
 * @param {boolean} searchable - Whether to show search input
 * @param {string} label - Accessible label for the group
 * @param {boolean} showCheckAll - Whether to show Check All/Uncheck All buttons
 */
const FilterCheckboxGroup = ({ 
  options, 
  selectedValues, 
  onChange, 
  searchable = false, 
  label,
  showCheckAll = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter options based on search term
  const filteredOptions = useMemo(() => {
    if (!searchable || !searchTerm) return options;
    
    const lowerSearch = searchTerm.toLowerCase();
    return options.filter(option => 
      option.label.toLowerCase().includes(lowerSearch) ||
      option.value.toLowerCase().includes(lowerSearch)
    );
  }, [options, searchTerm, searchable]);

  const handleToggle = (value) => {
    const newValues = selectedValues.includes(value)
      ? selectedValues.filter(v => v !== value)
      : [...selectedValues, value];
    onChange(newValues);
  };

  const handleCheckAll = () => {
    onChange(options.map(opt => opt.value));
  };

  const handleUncheckAll = () => {
    onChange([]);
  };

  const handleKeyDown = (e, value) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle(value);
    }
  };

  return (
    <div className="filter-checkbox-group-container" role="group" aria-label={label}>
      {searchable && (
        <div className="filter-search-container">
          <input
            type="text"
            className="filter-search-input"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label={`Search ${label}`}
          />
        </div>
      )}
      
      {showCheckAll && (
        <div className="filter-action-buttons">
          <button 
            className="filter-action-btn" 
            onClick={handleCheckAll}
            aria-label="Check all options"
          >
            Check All
          </button>
          <button 
            className="filter-action-btn" 
            onClick={handleUncheckAll}
            aria-label="Uncheck all options"
          >
            Uncheck All
          </button>
        </div>
      )}

      <div className="filter-checkbox-group">
        {filteredOptions.length === 0 ? (
          <div className="filter-no-results">No matching options</div>
        ) : (
          filteredOptions.map(option => (
            <label 
              key={option.value} 
              className="filter-checkbox-item" 
              htmlFor={`filter-${label}-${option.value}`}
            >
              <input
                id={`filter-${label}-${option.value}`}
                type="checkbox"
                checked={selectedValues.includes(option.value)}
                onChange={() => handleToggle(option.value)}
                onKeyDown={(e) => handleKeyDown(e, option.value)}
                aria-label={option.label}
              />
              <span className="filter-checkbox-label">
                {option.label}
                {option.count !== undefined && ` (${option.count})`}
              </span>
            </label>
          ))
        )}
      </div>
    </div>
  );
};

export default FilterCheckboxGroup;