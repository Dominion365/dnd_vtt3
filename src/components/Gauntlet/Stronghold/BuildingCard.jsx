/**
 * BuildingCard.jsx - Display individual building information
 */

import React from 'react';
import { getBuilding, getBuildingCost, getBuildingEffects, getMutuallyExclusiveBuildings } from './StrongholdBuildings';
import './BuildingCard.css';

const BuildingCard = ({ 
  buildingId, 
  builtTier, 
  isBuilt, 
  isAvailable, 
  onClick,
  onUpgradeClick,
  showUpgradeCost = false
}) => {
  const building = getBuilding(buildingId);
  if (!building) return null;

  const cost = showUpgradeCost 
    ? getBuildingCost(buildingId, builtTier + 1) 
    : getBuildingCost(buildingId, builtTier);
  
  const effects = getBuildingEffects(buildingId, builtTier || 1);
  const conflictingBuildings = getMutuallyExclusiveBuildings(buildingId);
  const maxTier = building.maxTier || 1;

  // Format cost display
  const formatCost = () => {
    if (!cost) return '';
    const parts = [];
    if (cost.gold > 0) parts.push(`${cost.gold} 💰`);
    if (cost.green > 0) parts.push(`${cost.green} 🌿`);
    if (cost.blue > 0) parts.push(`${cost.blue} 💎`);
    if (cost.red > 0) parts.push(`${cost.red} 🔴`);
    return parts.join(' + ');
  };

  const getCardClass = () => {
    const classes = ['building-card'];
    if (isBuilt) classes.push('built');
    if (!isAvailable) classes.push('locked');
    if (showUpgradeCost) classes.push('upgrade');
    return classes.join(' ');
  };

  const getTierDisplay = () => {
    if (isBuilt && builtTier) {
      return <span className="tier-badge">Tier {builtTier}/{maxTier}</span>;
    }
    return <span className="tier-badge">Tier {building.tier}</span>;
  };

  return (
    <div 
      className={getCardClass()} 
      onClick={isAvailable && !isBuilt ? onClick : undefined}
    >
      {/* Header */}
      <div className="building-header">
        <div className="building-icon">{building.icon}</div>
        <div className="building-title-section">
          <h3 className="building-name">{building.name}</h3>
          <div className="building-meta">
            <span className={`building-type ${building.type}`}>{building.type}</span>
            {getTierDisplay()}
          </div>
        </div>
        {isBuilt && (
          <div className="building-status built">✓ Built</div>
        )}
      </div>

      {/* Description */}
      <p className="building-description">{building.description}</p>

      {/* Effects */}
      <div className="building-effects">
        <h4 className="effects-title">Effects:</h4>
        <ul className="effects-list">
          {effects.map((effect, index) => (
            <li key={index} className="effect-item">
              <span className="effect-type-badge">{effect.type}</span>
              <span className="effect-description">{effect.description}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Cost */}
      {cost && (
        <div className="building-cost">
          <span className="cost-label">
            {showUpgradeCost ? 'Upgrade Cost:' : 'Cost:'}
          </span>
          <span className="cost-value">{formatCost()}</span>
        </div>
      )}

      {/* Mutually Exclusive Buildings */}
      {conflictingBuildings.length > 0 && !isBuilt && (
        <div className="building-conflicts">
          <span className="conflicts-label">Conflicts with:</span>
          <div className="conflicts-list">
            {conflictingBuildings.map(conflict => (
              <span key={conflict.id} className="conflict-item">
                {conflict.icon} {conflict.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Button */}
      {isAvailable && !isBuilt && !showUpgradeCost && (
        <button className="build-button">
          Build {building.name}
        </button>
      )}

      {isBuilt && builtTier < maxTier && (
        <button
          className="upgrade-button"
          onClick={(event) => {
            event.stopPropagation();
            onUpgradeClick?.();
          }}
        >
          Upgrade to Tier {builtTier + 1}
        </button>
      )}

      {isBuilt && builtTier >= maxTier && (
        <div className="max-tier-badge">Max Tier</div>
      )}

      {/* Locked State */}
      {!isAvailable && !isBuilt && (
        <div className="locked-overlay">
          <span className="locked-icon">🔒</span>
          <span className="locked-text">Locked</span>
        </div>
      )}
    </div>
  );
};

export default BuildingCard;
