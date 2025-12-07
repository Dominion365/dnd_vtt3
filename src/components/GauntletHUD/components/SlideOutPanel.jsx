/**
 * SlideOutPanel.jsx
 * Full-sized HUD panel that slides out next to the main HUD
 * Matches main HUD dimensions and scaling
 */

import React from 'react';

const SlideOutPanel = ({ title, direction = 'right', corner = 'bottomLeft', onClose, children, isRotated = false }) => {
  // Build panel classes - matches main HUD structure
  const panelClasses = [
    'slide-out-panel',
    corner,
    isRotated ? 'rotated' : '',
    direction
  ].filter(Boolean).join(' ');
  
  return (
    <>
      {/* Overlay */}
      <div className="slide-out-overlay" onClick={onClose} />
      
      {/* Panel - same size and scale as main HUD */}
      <div className={panelClasses}>
        <div className="slide-out-header">
          <span className="slide-out-title">{title}</span>
          <button className="slide-out-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="slide-out-content">
          {children}
        </div>
      </div>
    </>
  );
};

export default SlideOutPanel;
