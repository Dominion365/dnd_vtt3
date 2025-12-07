import React from 'react';
import './FilterSection.css';

/**
 * FilterSection - Collapsible filter group with header and content
 * 
 * @param {string} title - Section title
 * @param {boolean} isExpanded - Whether section is expanded
 * @param {function} onToggle - Callback when section is toggled
 * @param {ReactNode} children - Section content
 * @param {number|string} count - Optional badge count for active filters
 */
const FilterSection = ({ 
  title, 
  isExpanded, 
  onToggle, 
  children, 
  count 
}) => {
  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <div className="filter-section">
      <div 
        className="filter-section-header"
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-label={`${title} filter section`}
      >
        <span className="filter-section-title">
          {isExpanded ? '▼' : '▶'} {title}
        </span>
        {count !== undefined && count !== null && count !== 0 && (
          <span className="filter-active-badge" aria-label={`${count} active filters`}>
            {count}
          </span>
        )}
      </div>
      {isExpanded && (
        <div className="filter-section-content">
          {children}
        </div>
      )}
    </div>
  );
};

export default FilterSection;