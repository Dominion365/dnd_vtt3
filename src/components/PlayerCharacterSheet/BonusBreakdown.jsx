import React from 'react';

/**
 * Displays detailed breakdown of all bonuses for a stat
 * @param {Object} breakdown - Breakdown object from CharacterCalculator.getStatBreakdown()
 * @param {string} statName - Display name of the stat
 */
const BonusBreakdown = ({ breakdown, statName, show }) => {
  if (!show || !breakdown) return null;
  
  return (
    <div
      className="bonus-breakdown-tooltip"
      style={{
        position: 'absolute',
        zIndex: 10000,
        background: 'rgba(30, 30, 40, 0.98)',
        border: '1px solid rgba(100, 100, 120, 0.9)',
        borderRadius: '2px',
        padding: '6px 10px',
        minWidth: '180px',
        maxWidth: '300px',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(2px)',
        pointerEvents: 'none',
        fontFamily: 'Segoe UI, Tahoma, sans-serif',
        fontSize: '11px',
        lineHeight: '1.3',
        color: 'rgba(255, 255, 255, 0.95)'
      }}
    >
      <div
        className="tooltip-header"
        style={{
          fontFamily: 'Segoe UI, Tahoma, sans-serif',
          fontSize: '11px',
          fontWeight: '600',
          color: 'rgba(255, 255, 255, 0.95)',
          marginBottom: '4px',
          textTransform: 'none',
          letterSpacing: 'normal',
          borderBottom: '1px solid rgba(100, 100, 120, 0.6)',
          paddingBottom: '2px'
        }}
      >
        {statName}
      </div>
      <div
        className="tooltip-calculation"
        style={{
          fontFamily: 'Segoe UI, Tahoma, sans-serif',
          fontSize: '10px',
          color: 'rgba(200, 200, 200, 0.9)',
          marginBottom: '4px',
          lineHeight: '1.2'
        }}
      >
        Base: {breakdown.base}
        {breakdown.bonuses.map((bonus, idx) => (
          <span key={idx}> + {bonus.value} ({bonus.source})</span>
        ))}
        = Total: {breakdown.total}
      </div>
      <div
        className="tooltip-sources"
        style={{
          borderTop: '1px solid rgba(100, 100, 120, 0.4)',
          paddingTop: '4px',
          marginTop: '2px'
        }}
      >
        {breakdown.bonuses.map((bonus, idx) => (
          <div
            key={idx}
            className={`source-line source-${bonus.sourceType}`}
            style={{
              fontFamily: 'Segoe UI, Tahoma, sans-serif',
              fontSize: '10px',
              margin: '2px 0',
              color: 'rgba(180, 180, 180, 0.9)'
            }}
          >
            • {bonus.source}: +{bonus.value}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BonusBreakdown;