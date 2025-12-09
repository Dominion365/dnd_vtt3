/**
 * MerchantSelector.jsx - Choose Which Merchant to Visit
 * 
 * Displays all available merchants with their specialties,
 * allowing players to select which one to shop at.
 */

import React from 'react';
import { getAllMerchants, getMerchant } from './MerchantData';
import { useGauntlet } from '../../../../context/GauntletContext';
import './MerchantSelector.css';

/**
 * MerchantCard - Individual merchant selection card
 */
const MerchantCard = ({ 
  merchant, 
  relation, 
  onClick,
  isLocked 
}) => {
  const hasDiscount = relation?.priceModifier < 1;
  const hasMarkup = relation?.priceModifier > 1;
  
  return (
    <div 
      className={`merchant-card ${isLocked ? 'locked' : ''}`}
      onClick={isLocked ? undefined : onClick}
    >
      <div className="merchant-card-icon">{merchant.icon}</div>
      
      <div className="merchant-card-info">
        <h3 className="merchant-card-name">{merchant.name}</h3>
        <p className="merchant-card-specialty">{merchant.specialty}</p>
        <p className="merchant-card-location">📍 {merchant.location}</p>
      </div>
      
      {/* Price Modifier Badge */}
      {(hasDiscount || hasMarkup) && (
        <div className={`price-badge ${hasDiscount ? 'discount' : 'markup'}`}>
          {hasDiscount 
            ? `${Math.round((1 - relation.priceModifier) * 100)}% OFF`
            : `+${Math.round((relation.priceModifier - 1) * 100)}%`
          }
        </div>
      )}
      
      {/* Locked Overlay */}
      {isLocked && (
        <div className="locked-overlay">
          <span className="locked-icon">🔒</span>
          <span className="locked-text">Unavailable</span>
        </div>
      )}
      
      {!isLocked && (
        <div className="visit-btn">
          Visit →
        </div>
      )}
    </div>
  );
};

/**
 * MerchantSelector - Main component
 */
const MerchantSelector = ({ 
  onSelectMerchant,
  character 
}) => {
  const { state } = useGauntlet();
  
  const merchants = getAllMerchants();
  const currentWave = state.wave || 1;
  
  // Check if merchant is locked (from failed haggle)
  const isMerchantLocked = (merchantId) => {
    const relation = state.merchantRelations?.[merchantId];
    if (relation?.lockedUntilWave && currentWave < relation.lockedUntilWave) {
      return true;
    }
    return false;
  };
  
  return (
    <div className="merchant-selector">
      <div className="selector-header">
        <h2>🏪 Choose a Merchant</h2>
        <p className="selector-subtitle">
          Visit the arena's finest vendors for gear, potions, and magical items.
        </p>
      </div>
      
      <div className="merchant-cards">
        {merchants.map(merchant => (
          <MerchantCard
            key={merchant.id}
            merchant={merchant}
            relation={state.merchantRelations?.[merchant.id]}
            onClick={() => onSelectMerchant(merchant.id)}
            isLocked={isMerchantLocked(merchant.id)}
          />
        ))}
      </div>
      
      <div className="selector-footer">
        <p className="tip">
          💡 Tip: Build faction standing to unlock discounts with affiliated merchants!
        </p>
      </div>
    </div>
  );
};

export default MerchantSelector;
