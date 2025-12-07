import React from 'react';
import './SourcebookFilter.css';

/**
 * FilterButton.jsx
 * 
 * Button component to open the sourcebook filter modal
 * Can be placed in step toolbars
 */

function FilterButton({ onClick }) {
  return (
    <button className="filter-button" onClick={onClick} title="Filter Sourcebooks">
      <svg 
        width="16" 
        height="16" 
        viewBox="0 0 16 16" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="filter-icon"
      >
        <path 
          d="M0 2h16L10 9v5l-4 2V9L0 2z" 
          fill="currentColor"
        />
      </svg>
      <span>Filter Sources</span>
    </button>
  );
}

export default FilterButton;