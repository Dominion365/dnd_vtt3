import React from 'react';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../../models/PlayerCharacter';
import '../../PCSheet.css';

/**
 * CarryingCapacity - Display and track carrying capacity
 * Phase 7-8: Max capacity = STR × 15 lbs, color-coded encumbrance levels
 */
const CarryingCapacity = ({ character }) => {
  // Calculate max carrying capacity (STR × 15)
  const strScore = getTotalAbilityScore(character.abilityScores.strength);
  const maxCapacity = strScore * 15;

  // Calculate current weight from all items
  const currentWeight = character.inventory?.items?.reduce((total, item) => {
    return total + (item.weight || 0) * (item.quantity || 1);
  }, 0) || 0;

  // Calculate encumbrance levels
  const normalLimit = maxCapacity;
  const encumberedLimit = maxCapacity * 2;
  const heavilyEncumberedLimit = maxCapacity * 3;

  // Determine encumbrance status
  let encumbranceStatus = 'normal';
  let encumbranceColor = '#4ade80'; // Green
  let encumbranceEffect = '';

  if (currentWeight > heavilyEncumberedLimit) {
    encumbranceStatus = 'overloaded';
    encumbranceColor = '#ef4444'; // Red
    encumbranceEffect = 'Cannot move';
  } else if (currentWeight > encumberedLimit) {
    encumbranceStatus = 'heavily-encumbered';
    encumbranceColor = '#f97316'; // Orange
    encumbranceEffect = 'Speed -20 ft, Disadvantage on ability checks, attack rolls, and saving throws that use STR, DEX, or CON';
  } else if (currentWeight > normalLimit) {
    encumbranceStatus = 'encumbered';
    encumbranceColor = '#fbbf24'; // Yellow
    encumbranceEffect = 'Speed -10 ft';
  }

  // Calculate progress percentage (capped at 100%)
  const progressPercent = Math.min((currentWeight / maxCapacity) * 100, 100);

  return (
    <div className="pc-inventory-section pc-carrying-capacity">
      <div className="pc-inventory-section-header">
        <h3 className="pc-inventory-section-title">Carrying Capacity</h3>
      </div>
      
      <div className="pc-carrying-capacity-content">
        <div className="pc-carrying-capacity-bar-container">
          <div
            className="pc-carrying-capacity-bar"
            style={{
              width: `${progressPercent}%`,
              background: progressPercent <= 33
                ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                : progressPercent <= 66
                ? 'linear-gradient(90deg, #fbbf24, #f97316)'
                : 'linear-gradient(90deg, #f97316, #ef4444)'
            }}
          />
        </div>
        
        <div className="pc-carrying-capacity-stats">
          <span className="pc-carrying-capacity-current">{currentWeight.toFixed(1)} lbs</span>
          <span className="pc-carrying-capacity-separator">/</span>
          <span className="pc-carrying-capacity-max">{maxCapacity} lbs</span>
        </div>
        
        <div 
          className={`pc-carrying-capacity-status pc-encumbrance-${encumbranceStatus}`}
          style={{ color: encumbranceColor }}
        >
          <span className="pc-encumbrance-label">
            {encumbranceStatus === 'normal' && 'Unencumbered'}
            {encumbranceStatus === 'encumbered' && 'Encumbered'}
            {encumbranceStatus === 'heavily-encumbered' && 'Heavily Encumbered'}
            {encumbranceStatus === 'overloaded' && 'Overloaded'}
          </span>
        </div>
        
        {encumbranceEffect && (
          <div 
            className="pc-encumbrance-effect"
            title={encumbranceEffect}
          >
            <span className="pc-encumbrance-effect-icon">⚠️</span>
            <span className="pc-encumbrance-effect-text">{encumbranceEffect}</span>
          </div>
        )}
        
        <div className="pc-carrying-capacity-breakdown">
          <div className="pc-capacity-threshold">
            <span className="pc-capacity-threshold-label">Normal:</span>
            <span className="pc-capacity-threshold-value">0 - {normalLimit} lbs</span>
          </div>
          <div className="pc-capacity-threshold">
            <span className="pc-capacity-threshold-label">Encumbered:</span>
            <span className="pc-capacity-threshold-value">{normalLimit + 1} - {encumberedLimit} lbs</span>
          </div>
          <div className="pc-capacity-threshold">
            <span className="pc-capacity-threshold-label">Heavily Enc.:</span>
            <span className="pc-capacity-threshold-value">{encumberedLimit + 1} - {heavilyEncumberedLimit} lbs</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CarryingCapacity;