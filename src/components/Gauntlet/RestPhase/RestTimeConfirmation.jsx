import React from 'react';
import './RestTimeConfirmation.css';

const RestTimeConfirmation = ({ activity, cost = 1, available = 0, onConfirm, onCancel }) => {
  const canAfford = available >= cost;
  return (
    <div className="rest-time-confirmation" role="dialog" aria-modal="true" aria-label="Confirm time cost">
      <div className="rest-time-confirmation-card">
        <div className="rest-time-confirmation-icon">⌛</div>
        <h3>{activity}</h3>
        <p>This commitment costs <strong>{'●'.repeat(cost)} {cost} time</strong>.</p>
        <div className={`rest-time-balance ${canAfford ? '' : 'insufficient'}`}>
          {'●'.repeat(Math.max(0, available)) || '○'}
          <span>{available} available</span>
        </div>
        {canAfford ? (
          <small>You will have {available - cost} time left. Up to 2 unused time carries into the next rest.</small>
        ) : (
          <small>You do not have enough time for this activity.</small>
        )}
        <div className="rest-time-confirmation-actions">
          <button type="button" onClick={onCancel}>Not now</button>
          <button type="button" className="confirm" onClick={onConfirm} disabled={!canAfford}>Spend time</button>
        </div>
      </div>
    </div>
  );
};

export default RestTimeConfirmation;
