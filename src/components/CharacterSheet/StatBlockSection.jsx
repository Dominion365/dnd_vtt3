import React from 'react';

/**
 * StatBlockSection - Wrapper component for stat block sections
 * Provides consistent spacing and dividers between sections
 */
const StatBlockSection = ({ children, className = '', withDivider = false }) => {
  return (
    <>
      {withDivider && <div className="stat-block-divider"></div>}
      <div className={`stat-block-section ${className}`}>
        {children}
      </div>
    </>
  );
};

export default StatBlockSection;