/**
 * RogueResourceDisplay.jsx
 * Displays Rogue's combat resources in the HUD:
 * - Sneak Attack indicator (dice count)
 * - Cunning Action options (Dash, Disengage, Hide)
 * - Steady Aim (Level 3+)
 * - Stroke of Luck (Level 20)
 * - Subclass features (Soulknife Psionic dice, etc.)
 */

import React, { useState } from 'react';
import { 
  getSneakAttackDice,
  getSneakAttackFormula,
  canUseCunningAction,
  canUseSteadyAim,
  CUNNING_ACTION_OPTIONS,
  getAvailableCunningStrikeEffects,
  getCunningStrikeDC,
  hasStrokeOfLuck,
  getStrokeOfLuckUses,
  getPsionicEnergyDice,
  ROGUE_SUBCLASSES
} from '../../../utils/rogueUtils.js';
import './RogueResourceDisplay.css';

const RogueResourceDisplay = ({ 
  character, 
  onCunningAction,
  onSteadyAim,
  onStrokeOfLuck,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  const [showCunningMenu, setShowCunningMenu] = useState(false);
  
  // Only show for Rogues
  if (!character || character.class !== 'Rogue') return null;
  
  const level = character.level || 1;
  
  // Get Sneak Attack info
  const sneakAttackDice = getSneakAttackDice(level);
  const sneakAttackFormula = getSneakAttackFormula(level);
  const sneakAttackUsed = turnState?.sneakAttackUsed || false;
  
  // Get Cunning Strike DC
  const cunningStrikeDC = getCunningStrikeDC(character);
  
  // Check Cunning Action availability (Level 2+)
  const cunningActionCheck = canUseCunningAction(character, turnState);
  const canUseCunning = cunningActionCheck.canUse && isTurn;
  
  // Check Steady Aim availability (Level 3+)
  const steadyAimCheck = canUseSteadyAim(character, turnState);
  const canUseSteady = steadyAimCheck.canUse && isTurn;
  const steadyAimActive = turnState?.steadyAimActive || false;
  
  // Get Stroke of Luck (Level 20)
  const hasStroke = hasStrokeOfLuck(level);
  const strokeUses = getStrokeOfLuckUses(character);
  
  // Detect subclass
  const subclass = character.subclass?.toLowerCase() || '';
  const isArcaneTrickster = subclass.includes('arcane') || subclass.includes('trickster');
  const isAssassin = subclass.includes('assassin');
  const isSoulknife = subclass.includes('soul') || subclass.includes('knife');
  const isThief = subclass.includes('thief');
  
  // Soulknife Psionic Energy
  const psionicDice = isSoulknife ? getPsionicEnergyDice(level) : null;
  const psionicFeature = character.features?.find(f => 
    f.id === 'psionic-power' || f.name?.toLowerCase().includes('psionic')
  );
  const currentPsionicDice = psionicFeature?.uses?.current ?? psionicDice?.count ?? 0;
  
  // Handle Cunning Action selection
  const handleCunningAction = (actionId) => {
    setShowCunningMenu(false);
    onCunningAction?.(actionId);
  };
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className="rogue-resources-compact">
        {/* Sneak Attack Indicator */}
        <div 
          className={`resource-compact-btn sneak-attack ${sneakAttackUsed ? 'used' : 'available'}`}
          title={sneakAttackUsed 
            ? `Sneak Attack: Used this turn`
            : `Sneak Attack: ${sneakAttackFormula} extra damage`
          }
        >
          <span className="resource-icon">🗡️</span>
          <span className="resource-count">{sneakAttackFormula}</span>
        </div>
        
        {/* Cunning Action (Level 2+) */}
        {level >= 2 && (
          <div className="cunning-action-compact-group">
            <button 
              className={`resource-compact-btn cunning-action ${canUseCunning ? 'available' : 'unavailable'}`}
              onClick={() => canUseCunning && setShowCunningMenu(!showCunningMenu)}
              disabled={!canUseCunning}
              title={canUseCunning 
                ? 'Cunning Action: Dash, Disengage, or Hide (Bonus)'
                : `Cunning Action: ${cunningActionCheck.reason || 'Unavailable'}`
              }
            >
              <span className="resource-icon">🏃</span>
              <span className="resource-label">Cunning</span>
            </button>
            
            {/* Cunning Action Menu */}
            {showCunningMenu && canUseCunning && (
              <div className="cunning-action-menu">
                {Object.values(CUNNING_ACTION_OPTIONS).map(option => (
                  <button
                    key={option.id}
                    className="cunning-menu-option"
                    onClick={() => handleCunningAction(option.id)}
                    title={option.description}
                  >
                    <span className="option-icon">{option.icon}</span>
                    <span className="option-name">{option.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        
        {/* Steady Aim (Level 3+) */}
        {level >= 3 && (
          <button 
            className={`resource-compact-btn steady-aim ${steadyAimActive ? 'active' : canUseSteady ? 'available' : 'unavailable'}`}
            onClick={() => canUseSteady && onSteadyAim?.()}
            disabled={!canUseSteady}
            title={steadyAimActive 
              ? 'Steady Aim: Active - Advantage on next attack!'
              : canUseSteady 
                ? 'Steady Aim: Advantage on next attack (Bonus, no move)'
                : `Steady Aim: ${steadyAimCheck.reason || 'Unavailable'}`
            }
          >
            <span className="resource-icon">🎯</span>
          </button>
        )}
        
        {/* Stroke of Luck (Level 20) */}
        {hasStroke && (
          <button 
            className={`resource-compact-btn stroke-of-luck ${strokeUses.current > 0 ? 'available' : 'unavailable'}`}
            onClick={() => strokeUses.current > 0 && onStrokeOfLuck?.()}
            disabled={strokeUses.current <= 0}
            title={strokeUses.current > 0 
              ? 'Stroke of Luck: Turn failed d20 into natural 20!'
              : 'Stroke of Luck: Used (recharge on short/long rest)'
            }
          >
            <span className="resource-icon">🍀</span>
            <span className="resource-count">{strokeUses.current}/{strokeUses.max}</span>
          </button>
        )}
        
        {/* Soulknife Psionic Dice */}
        {isSoulknife && psionicDice && (
          <div 
            className="resource-compact-btn psionic-dice"
            title={`Psionic Energy: ${currentPsionicDice}/${psionicDice.count} ${psionicDice.size}`}
          >
            <span className="resource-icon">🔮</span>
            <span className="resource-count">{currentPsionicDice}/{psionicDice.count}</span>
          </div>
        )}
      </div>
    );
  }
  
  // Full display mode
  return (
    <div className="rogue-resource-display">
      {/* Sneak Attack Section */}
      <div className={`rogue-resource sneak-attack-section ${sneakAttackUsed ? 'used' : ''}`}>
        <div className="resource-header">
          <span className="resource-icon">🗡️</span>
          <span className="resource-label">Sneak Attack</span>
          <span className="resource-dice">{sneakAttackFormula}</span>
        </div>
        <div className="sneak-attack-info">
          <div className="dice-display">
            {Array.from({ length: sneakAttackDice }, (_, i) => (
              <span 
                key={i} 
                className={`die-pip ${sneakAttackUsed ? 'used' : ''}`}
              >
                🎲
              </span>
            ))}
          </div>
          <div className="status-text">
            {sneakAttackUsed ? '✓ Used this turn' : 'Ready'}
          </div>
        </div>
        {level >= 5 && (
          <div className="cunning-strike-info">
            <span className="cs-label">Cunning Strike DC:</span>
            <span className="cs-dc">{cunningStrikeDC}</span>
          </div>
        )}
      </div>
      
      {/* Cunning Action Section (Level 2+) */}
      {level >= 2 && (
        <div className={`rogue-resource cunning-action-section ${canUseCunning ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🏃</span>
            <span className="resource-label">Cunning Action</span>
            <span className="resource-cost">Bonus</span>
          </div>
          {isTurn && (
            <div className="cunning-action-buttons">
              {Object.values(CUNNING_ACTION_OPTIONS).map(option => (
                <button
                  key={option.id}
                  className={`cunning-btn ${option.id}`}
                  onClick={() => handleCunningAction(option.id)}
                  disabled={!canUseCunning}
                  title={option.description}
                >
                  <span className="btn-icon">{option.icon}</span>
                  <span className="btn-text">{option.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Steady Aim Section (Level 3+) */}
      {level >= 3 && (
        <div className={`rogue-resource steady-aim-section ${steadyAimActive ? 'active' : canUseSteady ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🎯</span>
            <span className="resource-label">Steady Aim</span>
            <span className="resource-cost">Bonus</span>
          </div>
          {steadyAimActive ? (
            <div className="steady-aim-active">
              <span className="active-icon">✨</span>
              <span className="active-text">Advantage on next attack!</span>
            </div>
          ) : (
            <div className="steady-aim-info">
              <span className="info-text">No move → Advantage on next attack</span>
            </div>
          )}
          {isTurn && !steadyAimActive && (
            <button 
              className="steady-aim-btn"
              onClick={() => onSteadyAim?.()}
              disabled={!canUseSteady}
              title={canUseSteady ? 'Use Steady Aim' : steadyAimCheck.reason}
            >
              <span className="btn-icon">🎯</span>
              <span className="btn-text">Take Aim</span>
            </button>
          )}
        </div>
      )}
      
      {/* Stroke of Luck (Level 20) */}
      {hasStroke && (
        <div className={`rogue-resource stroke-of-luck-section ${strokeUses.current > 0 ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🍀</span>
            <span className="resource-label">Stroke of Luck</span>
            <span className="resource-count">{strokeUses.current}/{strokeUses.max}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: strokeUses.max }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip luck ${i < strokeUses.current ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">Failed d20 → Natural 20!</span>
          </div>
        </div>
      )}
      
      {/* Subclass Sections */}
      
      {/* Soulknife - Psionic Energy */}
      {isSoulknife && psionicDice && (
        <div className="rogue-resource subclass-section soulknife">
          <div className="resource-header">
            <span className="resource-icon">🔮</span>
            <span className="resource-label">Psionic Energy</span>
            <span className="resource-count">{currentPsionicDice}/{psionicDice.count}</span>
          </div>
          <div className="psionic-dice-info">
            <span className="dice-size">{psionicDice.size}</span>
            <div className="resource-pips">
              {Array.from({ length: psionicDice.count }, (_, i) => (
                <div 
                  key={i} 
                  className={`resource-pip psionic ${i < currentPsionicDice ? 'filled' : 'empty'}`}
                />
              ))}
            </div>
          </div>
          <div className="psychic-blades-info">
            <span className="feature-icon">⚔️</span>
            <span className="feature-name">Psychic Blades</span>
            <span className="feature-damage">1d6 / 1d4 + DEX</span>
          </div>
        </div>
      )}
      
      {/* Assassin indicator */}
      {isAssassin && level >= 3 && (
        <div className="rogue-resource subclass-section assassin">
          <div className="resource-header">
            <span className="resource-icon">☠️</span>
            <span className="resource-label">Assassin</span>
          </div>
          <div className="passive-feature">
            <span className="feature-icon">💀</span>
            <span className="feature-name">Assassinate</span>
            <span className="feature-info">Adv + Crit vs Surprised</span>
          </div>
          {level >= 17 && (
            <div className="passive-feature">
              <span className="feature-icon">💀💀</span>
              <span className="feature-name">Death Strike</span>
              <span className="feature-info">Double damage vs Surprised</span>
            </div>
          )}
        </div>
      )}
      
      {/* Thief indicator */}
      {isThief && level >= 3 && (
        <div className="rogue-resource subclass-section thief">
          <div className="resource-header">
            <span className="resource-icon">🎒</span>
            <span className="resource-label">Thief</span>
          </div>
          <div className="passive-feature">
            <span className="feature-icon">✋</span>
            <span className="feature-name">Fast Hands</span>
            <span className="feature-info">Sleight/Tools as Cunning</span>
          </div>
          {level >= 9 && (
            <div className="passive-feature">
              <span className="feature-icon">🤫</span>
              <span className="feature-name">Supreme Sneak</span>
              <span className="feature-info">Adv on Stealth (half speed)</span>
            </div>
          )}
        </div>
      )}
      
      {/* Arcane Trickster indicator */}
      {isArcaneTrickster && level >= 3 && (
        <div className="rogue-resource subclass-section arcane-trickster">
          <div className="resource-header">
            <span className="resource-icon">✨</span>
            <span className="resource-label">Arcane Trickster</span>
          </div>
          <div className="passive-feature">
            <span className="feature-icon">🖐️</span>
            <span className="feature-name">Mage Hand Legerdemain</span>
            <span className="feature-info">Invisible pickpocket</span>
          </div>
          {level >= 9 && (
            <div className="passive-feature">
              <span className="feature-icon">🌑</span>
              <span className="feature-name">Magical Ambush</span>
              <span className="feature-info">Disadv saves if hidden</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RogueResourceDisplay;
