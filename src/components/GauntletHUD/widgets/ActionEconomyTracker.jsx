/**
 * ActionEconomyTracker.jsx
 * Visual indicator of available actions during combat turn
 * Shows Action, Bonus Action, Reaction, and Movement
 */

import React from 'react';

const ActionEconomyTracker = ({ 
  actionUsed = false,
  bonusActionUsed = false,
  reactionUsed = false,
  movementUsed = 0,
  movementMax = 30,
  isCurrentTurn = false,
  compact = false
}) => {
  const movementRemaining = Math.max(0, movementMax - movementUsed);
  const movementPercent = (movementRemaining / movementMax) * 100;

  const ActionDot = ({ label, icon, used, type }) => (
    <div className={`action-economy-item ${type} ${used ? 'used' : 'available'}`}>
      <div className="action-economy-dot">
        {used ? '○' : '●'}
      </div>
      {!compact && (
        <>
          <div className="action-economy-icon">{icon}</div>
          <div className="action-economy-label">{label}</div>
          <div className="action-economy-status">
            {used ? 'Used' : 'Available'}
          </div>
        </>
      )}
      {compact && (
        <div className="action-economy-compact-label" title={label}>
          {icon}
        </div>
      )}
    </div>
  );

  if (!isCurrentTurn) {
    return (
      <div className="action-economy-tracker waiting">
        <div className="action-economy-waiting-text">
          Waiting for your turn...
        </div>
      </div>
    );
  }

  return (
    <div className={`action-economy-tracker ${compact ? 'compact' : ''}`}>
      {/* Action */}
      <ActionDot 
        label="Action"
        icon="⚔️"
        used={actionUsed}
        type="action"
      />

      {/* Bonus Action */}
      <ActionDot 
        label="Bonus"
        icon="⚡"
        used={bonusActionUsed}
        type="bonus"
      />

      {/* Reaction */}
      <ActionDot 
        label="Reaction"
        icon="🛡️"
        used={reactionUsed}
        type="reaction"
      />

      {/* Movement */}
      <div className={`action-economy-item movement ${movementRemaining === 0 ? 'used' : 'available'}`}>
        <div className="action-economy-movement">
          <div className="action-economy-movement-bar">
            <div 
              className="action-economy-movement-fill"
              style={{ width: `${movementPercent}%` }}
            />
          </div>
          {!compact && (
            <div className="action-economy-movement-text">
              {movementRemaining}/{movementMax} ft
            </div>
          )}
          {compact && (
            <div className="action-economy-movement-compact">
              {movementRemaining}ft
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActionEconomyTracker;
