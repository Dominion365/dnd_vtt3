import React from 'react';
import './PCSheet.css';

/**
 * EditableValue Component
 * 
 * A reusable wrapper component that renders either an editable input or a read-only display
 * based on the current edit mode state.
 * 
 * Props:
 * - value: The current value to display/edit
 * - onChange: Callback function when value changes (receives new value)
 * - editMode: Boolean indicating if edit mode is active
 * - type: Input type (default: 'number')
 * - min: Minimum value for number inputs
 * - max: Maximum value for number inputs
 * - className: Additional CSS classes for styling
 */
const EditableValue = ({ 
  value, 
  onChange, 
  editMode, 
  type = 'number', 
  min, 
  max,
  className = ''
}) => {
  const handleChange = (e) => {
    const newValue = type === 'number' ? parseInt(e.target.value, 10) : e.target.value;
    
    // Validate min/max for number inputs
    if (type === 'number') {
      if (min !== undefined && newValue < min) return;
      if (max !== undefined && newValue > max) return;
    }
    
    onChange(newValue);
  };

  if (editMode) {
    return (
      <input
        type={type}
        value={value}
        onChange={handleChange}
        min={min}
        max={max}
        className={`editable-value-input ${className}`}
      />
    );
  }

  return (
    <span className={`editable-value-display ${className}`}>
      {value}
    </span>
  );
};

export default EditableValue;