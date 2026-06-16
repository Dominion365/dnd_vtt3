/**
 * PaladinResourceDisplay.jsx
 * Displays Paladin's divine resources in the HUD:
 * - Lay on Hands pool
 * - Channel Divinity uses
 * - Aura indicators
 * - Subclass-specific features (Sacred Weapon, Vow of Enmity, etc.)
 */

import React from 'react';
import { 
  getLayOnHandsPool,
  getLayOnHandsConditions,
  hasRestoringTouch,
  getMaxChannelDivinityUses,
  getPaladinSaveDC,
  getCharismaModifier,
  hasDivineSense,
  hasAbjureFoes,
  getAbjureFoesDetails,
  getAuraOfProtection,
  hasAuraOfCourage,
  hasRadiantStrikes
} from '../../../utils/paladinUtils.js';
import './PaladinResourceDisplay.css';

const PaladinResourceDisplay = ({ 
  character, 
  onLayOnHands,
  onDivineSense,
  onAbjureFoes,
  onSacredWeapon,
  onVowOfEnmity,
  onTurnUnholy,
  onNaturesWrath,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Paladins
  if (!character || character.class !== 'Paladin') return null;
  
  const level = character.level || 1;
  
  // Get Lay on Hands from character
  const lohFeature = character.layOnHands || 
    character.features?.find(f => f.id === 'lay-on-hands' || f.name?.toLowerCase() === 'lay on hands');
  const maxLayOnHands = lohFeature?.pool?.max ?? getLayOnHandsPool(level);
  const currentLayOnHands = lohFeature?.pool?.current ?? lohFeature?.current ?? maxLayOnHands;
  
  // Get Channel Divinity from character features (Level 3+)
  const cdFeature = character.features?.find(f => 
    f.id === 'channel-divinity-paladin' || f.id === 'channel-divinity' || 
    f.name?.toLowerCase() === 'channel divinity'
  );
  const maxChannelDivinity = cdFeature?.uses?.max || getMaxChannelDivinityUses(level);
  const currentChannelDivinity = cdFeature?.uses?.current ?? maxChannelDivinity;
  
  // Get spell save DC
  const saveDC = getPaladinSaveDC(character);
  const chaMod = getCharismaModifier(character);
  
  // Get Aura info (Level 6+)
  const auraOfProtection = getAuraOfProtection(character);
  const hasAuraCourage = hasAuraOfCourage(level);
  
  // Check for Abjure Foes (Level 9+)
  const canAbjureFoes = hasAbjureFoes(level);
  const abjureDetails = getAbjureFoesDetails(character);
  
  // Check for Radiant Strikes (Level 11+)
  const hasRadiant = hasRadiantStrikes(level);
  
  // Detect subclass
  const subclass = character.subclass?.toLowerCase() || '';
  const isDevotion = subclass.includes('devotion');
  const isGlory = subclass.includes('glory');
  const isAncients = subclass.includes('ancients');
  const isVengeance = subclass.includes('vengeance');
  
  // Get Restoring Touch conditions (Level 14+)
  const conditions = getLayOnHandsConditions(level);
  const hasRestoring = hasRestoringTouch(level);
  
  // Check availability
  const canUseLayOnHands = currentLayOnHands >= 1 && isTurn && !turnState.bonusActionUsed;
  const canUseChannelDivinity = currentChannelDivinity > 0 && isTurn && !turnState.bonusActionUsed;
  const canUseAbjureFoes = currentChannelDivinity > 0 && isTurn && !turnState.actionUsed && canAbjureFoes;
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className="paladin-resources-compact">
        {/* Lay on Hands */}
        <button 
          className={`resource-compact-btn lay-on-hands ${canUseLayOnHands ? 'available' : 'unavailable'}`}
          onClick={() => onLayOnHands?.()}
          disabled={!canUseLayOnHands}
          title={canUseLayOnHands 
            ? `Lay on Hands: ${currentLayOnHands} HP pool (Bonus Action)`
            : `Lay on Hands: ${currentLayOnHands}/${maxLayOnHands} HP${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
          }
        >
          <span className="resource-icon">💚</span>
          <span className="resource-count">{currentLayOnHands}/{maxLayOnHands}</span>
        </button>
        
        {/* Channel Divinity (Level 3+) */}
        {level >= 3 && (
          <div className="channel-divinity-compact-group">
            <button 
              className={`resource-compact-btn divine-sense ${canUseChannelDivinity ? 'available' : 'unavailable'}`}
              onClick={() => onDivineSense?.()}
              disabled={!canUseChannelDivinity}
              title={canUseChannelDivinity 
                ? 'Divine Sense: Detect Celestials/Fiends/Undead 60ft (Bonus Action)'
                : `Divine Sense: ${currentChannelDivinity}/${maxChannelDivinity} CD${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
              }
            >
              <span className="resource-icon">🔍</span>
              <span className="resource-count">{currentChannelDivinity}/{maxChannelDivinity}</span>
            </button>
            
            {/* Abjure Foes (Level 9+) */}
            {canAbjureFoes && (
              <button 
                className={`resource-compact-btn abjure-foes ${canUseAbjureFoes ? 'available' : 'unavailable'}`}
                onClick={() => onAbjureFoes?.()}
                disabled={!canUseAbjureFoes}
                title={canUseAbjureFoes 
                  ? `Abjure Foes: ${abjureDetails?.maxTargets} creatures WIS DC ${saveDC} (Magic Action)`
                  : `Abjure Foes: ${currentChannelDivinity}/${maxChannelDivinity} CD${turnState.actionUsed ? ' - Action used' : ''}`
                }
              >
                <span className="resource-icon">😨</span>
              </button>
            )}
            
            {/* Subclass-specific CD options */}
            {isDevotion && (
              <>
                <button 
                  className={`resource-compact-btn sacred-weapon ${canUseChannelDivinity ? 'available' : 'unavailable'}`}
                  onClick={() => onSacredWeapon?.()}
                  disabled={!canUseChannelDivinity}
                  title={canUseChannelDivinity 
                    ? `Sacred Weapon: +${chaMod} to attacks, light 20ft (Bonus Action)`
                    : 'Sacred Weapon unavailable'
                  }
                >
                  <span className="resource-icon">✨⚔️</span>
                </button>
                <button 
                  className={`resource-compact-btn turn-unholy ${canUseChannelDivinity && !turnState.actionUsed ? 'available' : 'unavailable'}`}
                  onClick={() => onTurnUnholy?.()}
                  disabled={!canUseChannelDivinity || turnState.actionUsed}
                  title="Turn the Unholy: Turn Undead/Fiends (Magic Action)"
                >
                  <span className="resource-icon">☀️</span>
                </button>
              </>
            )}
            
            {isVengeance && (
              <button 
                className={`resource-compact-btn vow-of-enmity ${canUseChannelDivinity ? 'available' : 'unavailable'}`}
                onClick={() => onVowOfEnmity?.()}
                disabled={!canUseChannelDivinity}
                title={canUseChannelDivinity 
                  ? 'Vow of Enmity: Advantage on attacks vs target 1 min (Bonus Action)'
                  : 'Vow of Enmity unavailable'
                }
              >
                <span className="resource-icon">🎯</span>
              </button>
            )}
            
            {isAncients && (
              <button 
                className={`resource-compact-btn natures-wrath ${canUseChannelDivinity && !turnState.actionUsed ? 'available' : 'unavailable'}`}
                onClick={() => onNaturesWrath?.()}
                disabled={!canUseChannelDivinity || turnState.actionUsed}
                title="Nature's Wrath: Restrain creature 15ft (Magic Action)"
              >
                <span className="resource-icon">🌿</span>
              </button>
            )}
          </div>
        )}
        
        {/* Aura indicator */}
        {auraOfProtection && (
          <div className="aura-indicator-compact" title={`Aura of Protection: +${auraOfProtection.bonus} saves ${auraOfProtection.range}ft`}>
            <span className="resource-icon">🛡️</span>
            <span className="aura-info">+{auraOfProtection.bonus}</span>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className="paladin-resources-display">
      {/* Spell Save DC indicator */}
      <div className="paladin-save-dc">
        <span className="dc-icon">🎯</span>
        <span className="dc-label">Spell DC</span>
        <span className="dc-value">{saveDC}</span>
      </div>
      
      {/* Lay on Hands */}
      <div className={`paladin-resource lay-on-hands ${canUseLayOnHands ? 'available' : 'unavailable'}`}>
        <div className="resource-header">
          <span className="resource-icon">💚</span>
          <span className="resource-label">Lay on Hands</span>
          <span className="resource-count">{currentLayOnHands}/{maxLayOnHands} HP</span>
        </div>
        <div className="resource-bar">
          <div 
            className="resource-bar-fill" 
            style={{ width: `${(currentLayOnHands / maxLayOnHands) * 100}%` }}
          />
        </div>
        <div className="resource-info">
          <span className="info-text">
            Heal or remove: {conditions.map(c => c.name).slice(0, 3).join(', ')}
            {conditions.length > 3 ? '...' : ''}
          </span>
        </div>
        {isTurn && (
          <button 
            className="use-button lay-on-hands" 
            onClick={() => onLayOnHands?.()}
            disabled={!canUseLayOnHands}
            title="Bonus action: Heal HP or remove conditions"
          >
            💚 Heal (Bonus)
          </button>
        )}
      </div>
      
      {/* Channel Divinity (Level 3+) */}
      {level >= 3 && (
        <div className={`paladin-resource channel-divinity ${canUseChannelDivinity ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">✝️</span>
            <span className="resource-label">Channel Divinity</span>
            <span className="resource-count">{currentChannelDivinity}/{maxChannelDivinity}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: maxChannelDivinity }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip ${i < currentChannelDivinity ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">
              {level >= 11 ? 'Recharge: all on short/long rest' : 'Recharge: 1 short, all long'}
            </span>
          </div>
          {isTurn && (
            <div className="channel-divinity-buttons">
              <button 
                className="use-button divine-sense" 
                onClick={() => onDivineSense?.()}
                disabled={!canUseChannelDivinity}
                title="Detect Celestials, Fiends, Undead within 60ft for 10 minutes"
              >
                🔍 Sense (Bonus)
              </button>
              {canAbjureFoes && (
                <button 
                  className="use-button abjure-foes" 
                  onClick={() => onAbjureFoes?.()}
                  disabled={!canUseAbjureFoes}
                  title={`${abjureDetails?.maxTargets} creatures WIS DC ${saveDC} - Frightened, speed 0`}
                >
                  😨 Abjure (Magic)
                </button>
              )}
            </div>
          )}
          
          {/* Subclass CD buttons */}
          {isTurn && isDevotion && (
            <div className="subclass-cd-buttons">
              <button 
                className="use-button sacred-weapon" 
                onClick={() => onSacredWeapon?.()}
                disabled={!canUseChannelDivinity}
                title={`Weapon gains +${chaMod} to attacks, emits light 20ft for 1 minute`}
              >
                ✨ Sacred Weapon
              </button>
              <button 
                className="use-button turn-unholy" 
                onClick={() => onTurnUnholy?.()}
                disabled={!canUseChannelDivinity || turnState.actionUsed}
                title="Turn Undead and Fiends within 30ft"
              >
                ☀️ Turn Unholy
              </button>
            </div>
          )}
          
          {isTurn && isVengeance && (
            <div className="subclass-cd-buttons">
              <button 
                className="use-button vow-of-enmity" 
                onClick={() => onVowOfEnmity?.()}
                disabled={!canUseChannelDivinity}
                title="Mark target 30ft - advantage on attacks for 1 minute"
              >
                🎯 Vow of Enmity
              </button>
            </div>
          )}
          
          {isTurn && isAncients && (
            <div className="subclass-cd-buttons">
              <button 
                className="use-button natures-wrath" 
                onClick={() => onNaturesWrath?.()}
                disabled={!canUseChannelDivinity || turnState.actionUsed}
                title="Restrain creature within 15ft with vines"
              >
                🌿 Nature's Wrath
              </button>
            </div>
          )}
          
          {isTurn && isGlory && (
            <div className="subclass-cd-buttons">
              <button 
                className="use-button peerless-athlete" 
                onClick={() => {}} // TODO: Implement
                disabled={!canUseChannelDivinity}
                title="1 hour: advantage Athletics/Acrobatics, +10ft jump"
              >
                🏃 Peerless Athlete
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Aura of Protection (Level 6+) */}
      {auraOfProtection && (
        <div className="paladin-resource aura-of-protection">
          <div className="resource-header">
            <span className="resource-icon">🛡️</span>
            <span className="resource-label">Aura of Protection</span>
            <span className="resource-count">+{auraOfProtection.bonus}</span>
          </div>
          <div className="resource-info">
            <span className="info-text">
              +{auraOfProtection.bonus} to saves within {auraOfProtection.range}ft
            </span>
          </div>
        </div>
      )}
      
      {/* Aura of Courage (Level 10+) */}
      {hasAuraCourage && (
        <div className="paladin-resource aura-of-courage">
          <div className="resource-header">
            <span className="resource-icon">🦁</span>
            <span className="resource-label">Aura of Courage</span>
          </div>
          <div className="resource-info">
            <span className="info-text">
              Immune to Frightened within {auraOfProtection?.range || 10}ft
            </span>
          </div>
        </div>
      )}
      
      {/* Radiant Strikes (Level 11+) */}
      {hasRadiant && (
        <div className="radiant-strikes-indicator">
          <span className="rs-icon">⚔️✨</span>
          <span className="rs-label">Radiant Strikes</span>
          <span className="rs-info">+1d8 Radiant/hit</span>
        </div>
      )}
      
      {/* Subclass-specific auras */}
      {isDevotion && level >= 7 && (
        <div className="paladin-resource aura-of-devotion">
          <div className="resource-header">
            <span className="resource-icon">💛</span>
            <span className="resource-label">Aura of Devotion</span>
          </div>
          <div className="resource-info">
            <span className="info-text">
              Cannot be Charmed within {auraOfProtection?.range || 10}ft
            </span>
          </div>
        </div>
      )}
      
      {isVengeance && level >= 7 && (
        <div className="paladin-resource relentless-avenger">
          <div className="resource-header">
            <span className="resource-icon">🏃</span>
            <span className="resource-label">Relentless Avenger</span>
          </div>
          <div className="resource-info">
            <span className="info-text">
              Move half speed after opportunity attack hits
            </span>
          </div>
        </div>
      )}
      
      {isAncients && level >= 7 && (
        <div className="paladin-resource aura-of-warding">
          <div className="resource-header">
            <span className="resource-icon">🌿</span>
            <span className="resource-label">Aura of Warding</span>
          </div>
          <div className="resource-info">
            <span className="info-text">
              Resistance to spell damage within {auraOfProtection?.range || 10}ft
            </span>
          </div>
        </div>
      )}
      
      {isGlory && level >= 7 && (
        <div className="paladin-resource aura-of-alacrity">
          <div className="resource-header">
            <span className="resource-icon">⚡</span>
            <span className="resource-label">Aura of Alacrity</span>
          </div>
          <div className="resource-info">
            <span className="info-text">
              +10ft speed within {auraOfProtection?.range || 10}ft
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaladinResourceDisplay;
