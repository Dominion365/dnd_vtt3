/**
 * BarbarianResourceDisplay Component
 * Displays Barbarian's Rage uses as a compact resource indicator in the HUD header
 * Full Barbarian features (Rage, Reckless Attack, etc.) appear in the Actions tab
 */

import React from 'react';
import { getMaxRageUses, getRageDamageBonus, getInstinctivePounceMovement, getBarbarianSaveDC } from '../../../utils/barbarianUtils.js';
import './BarbarianResourceDisplay.css';

const BarbarianResourceDisplay = ({ 
  character, 
  onRage,
  onEndRage,
  onRecklessAttack,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Barbarians
  if (!character || character.class !== 'Barbarian') return null;
  
  const level = character.level || 1;
  
  // Get Rage feature
  const rageFeature = character.features?.find(f => 
    f.id === 'rage' || f.name?.toLowerCase() === 'rage'
  );
  
  // Get current rage state
  const isRaging = character.conditions?.includes('raging') || character.rageState?.active;
  const rageDamageBonus = getRageDamageBonus(level);
  const maxRageUses = rageFeature?.uses?.max || getMaxRageUses(level);
  const currentRageUses = rageFeature?.uses?.current ?? maxRageUses;
  
  // Get additional barbarian features
  const instinctivePounceMovement = getInstinctivePounceMovement(level);
  const saveDC = getBarbarianSaveDC(character);
  
  // Check for Reckless Attack state
  const isReckless = character.conditions?.includes('reckless') || turnState.recklessAttack;
  
  // Check availability
  const canUseRage = currentRageUses > 0 && !isRaging && isTurn && !turnState.bonusActionUsed;
  const canEndRage = isRaging && isTurn;
  const canUseReckless = isTurn && !turnState.firstAttackMade; // Must be before first attack
  
  // Compact display (for header) - show rage uses with clickable buttons
  if (compact) {
    return (
      <div className="barbarian-resources-compact">
        {isRaging ? (
          <button 
            className="resource-compact-btn rage active"
            onClick={onEndRage}
            disabled={!canEndRage}
            title={`End Rage (currently +${rageDamageBonus} damage, resistance to B/P/S)`}
          >
            <span className="resource-icon">🔥</span>
            <span className="resource-count">{currentRageUses}/{maxRageUses}</span>
            <span className="raging-badge-compact">+{rageDamageBonus}</span>
          </button>
        ) : (
          <button 
            className={`resource-compact-btn rage ${canUseRage ? 'available' : 'unavailable'}`}
            onClick={onRage}
            disabled={!canUseRage}
            title={canUseRage 
              ? `Rage: +${rageDamageBonus} damage, resistance to B/P/S${instinctivePounceMovement ? `, move ${instinctivePounceMovement}ft` : ''} (Bonus Action)`
              : `Rage: ${currentRageUses}/${maxRageUses}${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
            }
          >
            <span className="resource-icon">😤</span>
            <span className="resource-count">{currentRageUses}/{maxRageUses}</span>
          </button>
        )}
        {level >= 2 && (
          <button 
            className={`resource-compact-btn reckless ${isReckless ? 'active' : canUseReckless ? 'available' : 'unavailable'}`}
            onClick={onRecklessAttack}
            disabled={!canUseReckless && !isReckless}
            title={isReckless 
              ? 'Reckless Attack: Active (advantage on STR attacks, enemies have advantage on you)'
              : canUseReckless 
                ? 'Reckless Attack: Gain advantage on STR melee attacks, enemies gain advantage on you (Free, before first attack)'
                : 'Reckless Attack: Must use before first attack'
            }
          >
            <span className="resource-icon">💥</span>
            {isReckless && <span className="reckless-active">ON</span>}
          </button>
        )}
      </div>
    );
  }
  
  // Create pip array for visual display
  const pips = [];
  for (let i = 0; i < maxRageUses; i++) {
    pips.push(i < currentRageUses);
  }
  
  return (
    <div className="barbarian-resource-display">
      <div className="rage-header">
        <span className="rage-icon">{isRaging ? '🔥' : '😤'}</span>
        <span className="rage-label">Rage</span>
        {isRaging && <span className="raging-indicator">RAGING (+{rageDamageBonus})</span>}
      </div>
      
      <div className="rage-pips-bar">
        <div className="rage-pips">
          {pips.map((filled, index) => (
            <div 
              key={index}
              className={`rage-pip ${filled ? 'filled' : 'empty'} ${isRaging ? 'raging' : ''}`}
              title={filled ? 'Available' : 'Used'}
            />
          ))}
        </div>
        <div className="rage-count-display">
          <span className="rage-current">{currentRageUses}</span>
          <span className="rage-separator">/</span>
          <span className="rage-max">{maxRageUses}</span>
        </div>
      </div>
    </div>
  );
};

export default BarbarianResourceDisplay;
