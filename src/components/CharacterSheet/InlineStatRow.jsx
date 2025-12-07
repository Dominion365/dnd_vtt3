import React from 'react';

/**
 * InlineStatRow - Display inline stat rows matching traditional stat block format
 * Used for Skills, Senses, Languages, Resistances, etc.
 */
const InlineStatRow = ({ label, value, className = '' }) => {
  // Don't render if no value provided
  if (!value || (Array.isArray(value) && value.length === 0)) {
    return null;
  }
  
  // Convert array to comma-separated string if needed
  const displayValue = Array.isArray(value) ? value.join(', ') : value;
  
  return (
    <div className={`inline-stat-row ${className}`}>
      <span className="inline-stat-label">{label}</span>
      <span className="inline-stat-value">{displayValue}</span>
    </div>
  );
};

export default InlineStatRow;