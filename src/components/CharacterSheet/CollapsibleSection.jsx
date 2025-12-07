import React, { useState, useEffect } from 'react';
import './CollapsibleSection.css';

/**
 * CollapsibleSection - Reusable collapsible section component
 * Supports localStorage persistence and smooth animations
 */
const CollapsibleSection = ({ 
  title, 
  children, 
  defaultOpen = true,
  icon = null,
  storageKey = null 
}) => {
  const [isOpen, setIsOpen] = useState(() => {
    if (storageKey) {
      const saved = localStorage.getItem(storageKey);
      return saved !== null ? saved === 'true' : defaultOpen;
    }
    return defaultOpen;
  });

  const toggleOpen = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    if (storageKey) {
      localStorage.setItem(storageKey, newState.toString());
    }
  };

  return (
    <div className="collapsible-section">
      <div className="collapsible-header dnd-fantasy-header" onClick={toggleOpen}>
        <span className="collapse-icon">{isOpen ? '▼' : '▶'}</span>
        {icon && <span className="section-icon">{icon}</span>}
        <span className="section-title">{title}</span>
      </div>
      <div className={`collapsible-content ${isOpen ? 'open' : 'closed'}`}>
        {children}
      </div>
    </div>
  );
};

export default CollapsibleSection;