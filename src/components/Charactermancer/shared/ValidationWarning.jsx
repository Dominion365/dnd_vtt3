import React from 'react';
import './ValidationWarning.css';

/**
 * Reusable validation warning modal component for Charactermancer steps
 * Displays prominent warnings when required selections are incomplete
 */
const ValidationWarning = ({ message, isVisible, onDismiss }) => {
  if (!isVisible) return null;

  return (
    <div 
      className="validation-warning-overlay" 
      onClick={onDismiss}
    >
      <div 
        className="validation-warning-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="validation-warning-icon">⚠️</div>
        <div className="validation-warning-content">
          <h3>Incomplete Selection</h3>
          <p>{message}</p>
        </div>
        <button 
          className="validation-warning-dismiss"
          onClick={onDismiss}
        >
          Understood
        </button>
      </div>
    </div>
  );
};

export default ValidationWarning;