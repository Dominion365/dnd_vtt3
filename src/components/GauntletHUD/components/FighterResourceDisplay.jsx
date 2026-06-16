/**
 * FighterResourceDisplay.jsx
 * Displays Fighter's combat resources in the HUD:
 * - Second Wind uses
 * - Action Surge uses
 * - Indomitable uses (Level 9+)
 * - Subclass resources (Superiority Dice, Psionic Energy Dice)
 */

import React from 'react';
import { 
  getMaxSecondWindUses, 
  getSecondWindHealing,
  getTacticalShiftSpeed,
  getMaxActionSurgeUses,
  getMaxIndomitableUses,
  getSuperiorityDiceCount,
  getSuperiorityDieType,
  getManeuverSaveDC,
  getPsionicEnergyDiceCount,
  getPsionicEnergyDieType,
  getPsionicSaveDC,
  getExtraAttackCount,
  getChampionCritRange
} from '../../../utils/fighterUtils.js';
import './FighterResourceDisplay.css';

const FighterResourceDisplay = ({ 
  character, 
  onSecondWind, 
  onActionSurge, 
  onUseIndomitable,
  onSpendSuperiorityDie,
  onSpendPsionicDie,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Fighters
  if (!character || character.class !== 'Fighter') return null;
  
  const level = character.level || 1;
  
  // Get Second Wind from character features
  const secondWindFeature = character.features?.find(f => 
    f.id === 'second-wind' || f.name?.toLowerCase() === 'second wind'
  );
  const maxSecondWind = secondWindFeature?.uses?.max || getMaxSecondWindUses(level);
  const currentSecondWind = secondWindFeature?.uses?.current ?? maxSecondWind;
  const secondWindHealing = getSecondWindHealing(level);
  const tacticalShiftSpeed = getTacticalShiftSpeed(character);
  
  // Get Action Surge from character features
  const actionSurgeFeature = character.features?.find(f => 
    f.id === 'action-surge' || f.name?.toLowerCase() === 'action surge'
  );
  const maxActionSurge = actionSurgeFeature?.uses?.max || getMaxActionSurgeUses(level);
  const currentActionSurge = actionSurgeFeature?.uses?.current ?? maxActionSurge;
  
  // Get Indomitable from character features (Level 9+)
  const indomitableFeature = character.features?.find(f => 
    f.id === 'indomitable' || f.name?.toLowerCase() === 'indomitable'
  );
  const maxIndomitable = indomitableFeature?.uses?.max || getMaxIndomitableUses(level);
  const currentIndomitable = indomitableFeature?.uses?.current ?? maxIndomitable;
  
  // Detect subclass
  const subclass = character.subclass?.toLowerCase() || '';
  const isBattleMaster = subclass.includes('battle') || subclass.includes('master');
  const isPsiWarrior = subclass.includes('psi') || subclass.includes('warrior');
  const isChampion = subclass.includes('champion');
  const isEldritchKnight = subclass.includes('eldritch') || subclass.includes('knight');
  
  // Battle Master - Superiority Dice
  const superiorityFeature = character.features?.find(f => 
    f.id === 'combat-superiority' || f.name?.toLowerCase() === 'combat superiority'
  );
  const maxSuperiorityDice = superiorityFeature?.superiorityDice?.count || getSuperiorityDiceCount(level);
  const currentSuperiorityDice = superiorityFeature?.superiorityDice?.current ?? maxSuperiorityDice;
  const superiorityDie = superiorityFeature?.superiorityDice?.die || getSuperiorityDieType(level);
  const maneuverDC = getManeuverSaveDC(character);
  
  // Psi Warrior - Psionic Energy Dice
  const psionicFeature = character.features?.find(f => 
    f.id === 'psionic-power' || f.name?.toLowerCase() === 'psionic power'
  );
  const maxPsionicDice = psionicFeature?.psionicDice?.count || getPsionicEnergyDiceCount(level);
  const currentPsionicDice = psionicFeature?.psionicDice?.current ?? maxPsionicDice;
  const psionicDie = psionicFeature?.psionicDice?.die || getPsionicEnergyDieType(level);
  const psionicDC = getPsionicSaveDC(character);
  
  // Champion - Critical Range
  const critRange = isChampion ? getChampionCritRange(level) : 20;
  
  // Extra Attack count
  const extraAttacks = getExtraAttackCount(level);
  
  // Check availability
  const canUseSecondWind = currentSecondWind > 0 && isTurn && !turnState.bonusActionUsed;
  const canUseActionSurge = currentActionSurge > 0 && isTurn && !turnState.actionSurgeUsedThisTurn;
  const canUseIndomitable = currentIndomitable > 0;
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className="fighter-resources-compact">
        <button 
          className={`resource-compact-btn ${canUseSecondWind ? 'available' : 'unavailable'}`}
          onClick={onSecondWind}
          disabled={!canUseSecondWind}
          title={canUseSecondWind 
            ? `Second Wind: Heal ${secondWindHealing.formula}${tacticalShiftSpeed ? ` + Move ${tacticalShiftSpeed}ft` : ''} (Bonus Action)`
            : `Second Wind: ${currentSecondWind}/${maxSecondWind}${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
          }
        >
          <span className="resource-icon">💨</span>
          <span className="resource-count">{currentSecondWind}/{maxSecondWind}</span>
        </button>
        {level >= 2 && (
          <button 
            className={`resource-compact-btn surge ${canUseActionSurge ? 'available' : 'unavailable'}`}
            onClick={onActionSurge}
            disabled={!canUseActionSurge}
            title={canUseActionSurge 
              ? 'Action Surge: Extra Action this turn (Free)'
              : `Action Surge: ${currentActionSurge}/${maxActionSurge}${turnState.actionSurgeUsedThisTurn ? ' - Already used this turn' : ''}`
            }
          >
            <span className="resource-icon">⚡</span>
            <span className="resource-count">{currentActionSurge}/{maxActionSurge}</span>
          </button>
        )}
        {isBattleMaster && level >= 3 && (
          <div className="resource-compact" title={`Superiority Dice: ${currentSuperiorityDice}/${maxSuperiorityDice} (${superiorityDie}) DC ${maneuverDC}`}>
            <span className="resource-icon">🎖️</span>
            <span className="resource-count">{currentSuperiorityDice}/{maxSuperiorityDice}</span>
          </div>
        )}
        {isPsiWarrior && level >= 3 && (
          <div className="resource-compact" title={`Psionic Dice: ${currentPsionicDice}/${maxPsionicDice} (${psionicDie}) DC ${psionicDC}`}>
            <span className="resource-icon">🧠</span>
            <span className="resource-count">{currentPsionicDice}/{maxPsionicDice}</span>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className="fighter-resources-display">
      {/* Extra Attack indicator */}
      {level >= 5 && (
        <div className="extra-attack-indicator">
          <span className="ea-icon">⚔️</span>
          <span className="ea-label">Extra Attack</span>
          <span className="ea-count">{extraAttacks}x</span>
        </div>
      )}
      
      {/* Second Wind */}
      <div className={`fighter-resource second-wind ${canUseSecondWind ? 'available' : 'unavailable'}`}>
        <div className="resource-header">
          <span className="resource-icon">💨</span>
          <span className="resource-label">Second Wind</span>
          <span className="resource-count">{currentSecondWind}/{maxSecondWind}</span>
        </div>
        <div className="resource-pips">
          {Array.from({ length: maxSecondWind }, (_, i) => (
            <div 
              key={i} 
              className={`resource-pip ${i < currentSecondWind ? 'filled' : 'empty'}`}
            />
          ))}
        </div>
        <div className="resource-info">
          <span className="info-text">Heal {secondWindHealing.formula}</span>
          {tacticalShiftSpeed && (
            <span className="info-text bonus">+{tacticalShiftSpeed}ft (no OA)</span>
          )}
        </div>
        {isTurn && (
          <button 
            className="use-button" 
            onClick={onSecondWind}
            disabled={!canUseSecondWind}
            title={turnState.bonusActionUsed ? "Bonus action already used" : "Use Second Wind (Bonus Action)"}
          >
            Use (Bonus)
          </button>
        )}
      </div>
      
      {/* Action Surge */}
      {level >= 2 && (
        <div className={`fighter-resource action-surge ${canUseActionSurge ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">⚡</span>
            <span className="resource-label">Action Surge</span>
            <span className="resource-count">{currentActionSurge}/{maxActionSurge}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: maxActionSurge }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip surge ${i < currentActionSurge ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">Extra Action (1/turn)</span>
          </div>
          {isTurn && (
            <button 
              className="use-button surge" 
              onClick={onActionSurge}
              disabled={!canUseActionSurge}
              title={turnState.actionSurgeUsedThisTurn ? "Already used this turn" : "Use Action Surge (Free)"}
            >
              Use (Free)
            </button>
          )}
        </div>
      )}
      
      {/* Indomitable */}
      {level >= 9 && (
        <div className={`fighter-resource indomitable ${canUseIndomitable ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🛡️</span>
            <span className="resource-label">Indomitable</span>
            <span className="resource-count">{currentIndomitable}/{maxIndomitable}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: maxIndomitable }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip indom ${i < currentIndomitable ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">Reroll save +{level}</span>
          </div>
        </div>
      )}
      
      {/* Battle Master - Superiority Dice */}
      {isBattleMaster && level >= 3 && (
        <div className={`fighter-resource superiority ${currentSuperiorityDice > 0 ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🎖️</span>
            <span className="resource-label">Superiority Dice</span>
            <span className="resource-count">{currentSuperiorityDice}/{maxSuperiorityDice}</span>
          </div>
          <div className="resource-pips dice-pips">
            {Array.from({ length: maxSuperiorityDice }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip die ${i < currentSuperiorityDice ? 'filled' : 'empty'}`}
                title={`${superiorityDie}`}
              >
                {superiorityDie.replace('d', '')}
              </div>
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">DC {maneuverDC}</span>
            <span className="info-text">{superiorityDie}</span>
          </div>
        </div>
      )}
      
      {/* Psi Warrior - Psionic Energy Dice */}
      {isPsiWarrior && level >= 3 && (
        <div className={`fighter-resource psionic ${currentPsionicDice > 0 ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🧠</span>
            <span className="resource-label">Psionic Energy</span>
            <span className="resource-count">{currentPsionicDice}/{maxPsionicDice}</span>
          </div>
          <div className="resource-pips dice-pips">
            {Array.from({ length: maxPsionicDice }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip psi ${i < currentPsionicDice ? 'filled' : 'empty'}`}
                title={`${psionicDie}`}
              >
                {psionicDie.replace('d', '')}
              </div>
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">DC {psionicDC}</span>
            <span className="info-text">{psionicDie}</span>
          </div>
        </div>
      )}
      
      {/* Champion - Crit Range */}
      {isChampion && level >= 3 && (
        <div className="fighter-resource champion-crit">
          <div className="resource-header">
            <span className="resource-icon">💥</span>
            <span className="resource-label">Critical Hit</span>
            <span className="resource-count">{critRange}-20</span>
          </div>
          <div className="crit-range-display">
            {Array.from({ length: 21 - critRange }, (_, i) => (
              <span key={i} className="crit-number">{critRange + i}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FighterResourceDisplay;
