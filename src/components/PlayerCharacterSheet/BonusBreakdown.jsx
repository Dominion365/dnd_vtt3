import React from 'react';

/**
 * Displays detailed breakdown of all bonuses for a stat.
 * Styled via the shared `.pc-sidebar-tooltip` class so AC, Initiative,
 * Speed, and ability-score popovers all share the same look.
 *
 * @param {Object} breakdown - Breakdown object from CharacterCalculator.getStatBreakdown()
 * @param {string} statName - Display name of the stat
 */
const BonusBreakdown = ({ breakdown, statName, show }) => {
  if (!show || !breakdown) return null;

  return (
    <div className="pc-sidebar-tooltip pc-sidebar-tooltip--centered">
      <div className="pc-sidebar-tooltip-title">{statName}</div>
      <div className="pc-sidebar-tooltip-content">
        <div className="pc-bonus-breakdown-calc">
          <span className="pc-speed-breakdown-label">Base:</span>
          <span className="pc-speed-breakdown-value">{breakdown.base}</span>
        </div>
        {breakdown.bonuses.map((bonus, idx) => (
          <div key={idx} className="pc-speed-breakdown-row">
            <span className="pc-speed-breakdown-label">{bonus.source}</span>
            <span className="pc-speed-breakdown-value">
              {bonus.value >= 0 ? '+' : ''}{bonus.value}
            </span>
          </div>
        ))}
        <div className="pc-speed-breakdown-divider" />
        <div className="pc-speed-breakdown-row">
          <span className="pc-speed-breakdown-label">Total</span>
          <span className="pc-speed-breakdown-value total">
            {breakdown.total >= 0 ? '+' : ''}{breakdown.total}
          </span>
        </div>
      </div>
    </div>
  );
};

export default BonusBreakdown;
