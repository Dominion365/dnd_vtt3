/**
 * ActiveEffectsDisplay.jsx
 * Displays active buff/debuff effects on a character in the HUD
 * Shows effect icons, durations, and concentration status
 */

import React from 'react';
import { useGame } from '../../../context/GameContext';
import { getActiveEffects, getConcentrationSpell, EFFECT_TYPES } from '../../../systems/SpellEffectManager';
import './ActiveEffectsDisplay.css';

// Effect icon mapping for visual display
const EFFECT_ICONS = {
  // Generic types
  buff: { icon: '✨', color: '#4CAF50', label: 'Buff' },
  debuff: { icon: '💔', color: '#F44336', label: 'Debuff' },
  healing: { icon: '💚', color: '#8BC34A', label: 'Healing' },
  
  // Specific spell icons
  'Bless': { icon: '✝️', color: '#FFD700', label: 'Bless' },
  'Bane': { icon: '💀', color: '#8B0000', label: 'Bane' },
  'Shield of Faith': { icon: '🛡️', color: '#4169E1', label: 'Shield of Faith' },
  'Mage Armor': { icon: '🔮', color: '#9370DB', label: 'Mage Armor' },
  'Shield': { icon: '🛡️', color: '#87CEEB', label: 'Shield' },
  'Haste': { icon: '⚡', color: '#FFD700', label: 'Haste' },
  'Slow': { icon: '🐌', color: '#808080', label: 'Slow' },
  'Hex': { icon: '🎯', color: '#800080', label: 'Hex' },
  "Hunter's Mark": { icon: '🎯', color: '#228B22', label: "Hunter's Mark" },
  'Hold Person': { icon: '🔒', color: '#FF4500', label: 'Hold Person' },
  'Hold Monster': { icon: '🔒', color: '#FF4500', label: 'Hold Monster' },
  'Invisibility': { icon: '👻', color: '#ADD8E6', label: 'Invisibility' },
  'Greater Invisibility': { icon: '👻', color: '#E6E6FA', label: 'Greater Invisibility' },
  'Blur': { icon: '💨', color: '#B0C4DE', label: 'Blur' },
  'Mirror Image': { icon: '🪞', color: '#C0C0C0', label: 'Mirror Image' },
  'Heroism': { icon: '⚔️', color: '#DAA520', label: 'Heroism' },
  'Aid': { icon: '❤️', color: '#FF69B4', label: 'Aid' },
  'Death Ward': { icon: '☠️', color: '#FFD700', label: 'Death Ward' },
  'Barkskin': { icon: '🌳', color: '#8B4513', label: 'Barkskin' },
  'Spirit Guardians': { icon: '👼', color: '#FFD700', label: 'Spirit Guardians' },
  'Guidance': { icon: '🌟', color: '#FFD700', label: 'Guidance' },
  'Resistance': { icon: '🔰', color: '#32CD32', label: 'Resistance' },
  'Faerie Fire': { icon: '🌈', color: '#FF69B4', label: 'Faerie Fire' }
};

/**
 * Get effect display config
 */
const getEffectConfig = (effect) => {
  if (EFFECT_ICONS[effect.spellName]) {
    return EFFECT_ICONS[effect.spellName];
  }
  
  if (effect.effectType === EFFECT_TYPES.BUFF || effect.effectType === EFFECT_TYPES.HEALING) {
    return EFFECT_ICONS.buff;
  } else if (effect.effectType === EFFECT_TYPES.DEBUFF) {
    return EFFECT_ICONS.debuff;
  }
  
  return { icon: '⭐', color: '#AAAAAA', label: effect.spellName || 'Effect' };
};

/**
 * Format bonus text for display
 */
const formatBonuses = (bonuses) => {
  if (!bonuses || bonuses.length === 0) return null;
  
  return bonuses.map((bonus, idx) => {
    const typeLabels = {
      attackRoll: 'Attack',
      savingThrow: 'Save',
      abilityCheck: 'Check',
      ac: 'AC',
      damage: 'Damage',
      speed: 'Speed',
      maxHP: 'Max HP',
      tempHP: 'Temp HP'
    };
    
    const label = typeLabels[bonus.type] || bonus.type;
    const valueStr = typeof bonus.value === 'string' ? bonus.value : (bonus.value > 0 ? `+${bonus.value}` : bonus.value);
    
    return `${label}: ${valueStr}`;
  }).join(', ');
};

/**
 * Single Effect Badge Component
 */
const EffectBadge = ({ effect, currentRound, isConcentrating }) => {
  const config = getEffectConfig(effect);
  const roundsRemaining = effect.expiresRound ? Math.max(0, effect.expiresRound - currentRound) : null;
  const isExpiring = roundsRemaining !== null && roundsRemaining <= 2;
  
  return (
    <div 
      className={`effect-badge ${effect.effectType} ${isConcentrating ? 'concentrating' : ''} ${isExpiring ? 'expiring' : ''}`}
      style={{ '--effect-color': config.color }}
      title={`${effect.spellName}${effect.casterName ? ` (from ${effect.casterName})` : ''}${roundsRemaining !== null ? ` - ${roundsRemaining} rounds remaining` : ''}`}
    >
      <span className="effect-icon">{config.icon}</span>
      <span className="effect-name">{effect.spellName}</span>
      {roundsRemaining !== null && (
        <span className="effect-duration">{roundsRemaining}</span>
      )}
      {isConcentrating && (
        <span className="concentration-indicator" title="You are concentrating on this spell">⚡</span>
      )}
    </div>
  );
};

/**
 * Expanded Effect Details
 */
const EffectDetails = ({ effect, currentRound }) => {
  const config = getEffectConfig(effect);
  const roundsRemaining = effect.expiresRound ? Math.max(0, effect.expiresRound - currentRound) : null;
  const bonusText = formatBonuses(effect.bonuses);
  
  return (
    <div className="effect-details" style={{ '--effect-color': config.color }}>
      <div className="effect-details-header">
        <span className="effect-icon-large">{config.icon}</span>
        <div className="effect-info">
          <span className="effect-name-large">{effect.spellName}</span>
          {effect.casterName && (
            <span className="effect-caster">from {effect.casterName}</span>
          )}
        </div>
      </div>
      
      <div className="effect-details-body">
        {bonusText && (
          <div className="effect-bonuses">
            <span className="bonus-label">Effects:</span> {bonusText}
          </div>
        )}
        
        {effect.conditions && effect.conditions.length > 0 && (
          <div className="effect-conditions">
            <span className="condition-label">Conditions:</span> {effect.conditions.join(', ')}
          </div>
        )}
        
        {roundsRemaining !== null && (
          <div className="effect-timer">
            <span className="timer-label">Duration:</span>
            <div className="timer-bar">
              <div 
                className="timer-fill"
                style={{ 
                  width: `${(roundsRemaining / (effect.durationRounds || 10)) * 100}%`,
                  backgroundColor: roundsRemaining <= 2 ? '#FF4444' : config.color
                }}
              />
            </div>
            <span className="timer-text">{roundsRemaining} rounds</span>
          </div>
        )}
        
        {effect.concentration && (
          <div className="effect-concentration">
            ⚡ Concentration Required
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Main Active Effects Display Component
 */
const ActiveEffectsDisplay = ({ characterId, compact = false, showDetails = false }) => {
  const { state } = useGame();
  const [expandedEffect, setExpandedEffect] = React.useState(null);
  
  const activeEffects = state.activeEffects || {};
  const currentRound = state.rightPanel?.round || 1;
  
  // Get effects for this character
  const characterEffects = getActiveEffects(activeEffects, characterId);
  
  // Check if character is concentrating on anything
  const concentrationSpell = getConcentrationSpell(activeEffects, characterId);
  
  // Separate buffs and debuffs
  const buffs = characterEffects.filter(e => e.effectType === EFFECT_TYPES.BUFF || e.effectType === EFFECT_TYPES.HEALING);
  const debuffs = characterEffects.filter(e => e.effectType === EFFECT_TYPES.DEBUFF);
  const others = characterEffects.filter(e => 
    e.effectType !== EFFECT_TYPES.BUFF && 
    e.effectType !== EFFECT_TYPES.HEALING && 
    e.effectType !== EFFECT_TYPES.DEBUFF
  );
  
  if (characterEffects.length === 0 && !concentrationSpell) {
    return null; // Don't render if no effects
  }
  
  if (compact) {
    return (
      <div className="active-effects-compact">
        {concentrationSpell && (
          <div className="concentration-badge" title={`Concentrating on ${concentrationSpell.spellName}`}>
            ⚡ {concentrationSpell.spellName}
          </div>
        )}
        <div className="effects-row">
          {characterEffects.slice(0, 6).map((effect, idx) => (
            <EffectBadge 
              key={effect.id || idx}
              effect={effect}
              currentRound={currentRound}
              isConcentrating={concentrationSpell?.id === effect.id}
            />
          ))}
          {characterEffects.length > 6 && (
            <span className="more-effects">+{characterEffects.length - 6}</span>
          )}
        </div>
      </div>
    );
  }
  
  return (
    <div className="active-effects-display">
      {/* Concentration Section */}
      {concentrationSpell && (
        <div className="concentration-section">
          <div className="section-header">
            <span className="section-icon">⚡</span>
            <span className="section-title">Concentrating</span>
          </div>
          <EffectBadge 
            effect={concentrationSpell}
            currentRound={currentRound}
            isConcentrating={true}
          />
        </div>
      )}
      
      {/* Buffs Section */}
      {buffs.length > 0 && (
        <div className="effects-section buffs">
          <div className="section-header">
            <span className="section-icon">✨</span>
            <span className="section-title">Buffs ({buffs.length})</span>
          </div>
          <div className="effects-list">
            {buffs.map((effect, idx) => (
              <div key={effect.id || idx} onClick={() => showDetails && setExpandedEffect(expandedEffect === effect.id ? null : effect.id)}>
                <EffectBadge 
                  effect={effect}
                  currentRound={currentRound}
                  isConcentrating={concentrationSpell?.id === effect.id}
                />
                {showDetails && expandedEffect === effect.id && (
                  <EffectDetails effect={effect} currentRound={currentRound} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Debuffs Section */}
      {debuffs.length > 0 && (
        <div className="effects-section debuffs">
          <div className="section-header">
            <span className="section-icon">💔</span>
            <span className="section-title">Debuffs ({debuffs.length})</span>
          </div>
          <div className="effects-list">
            {debuffs.map((effect, idx) => (
              <div key={effect.id || idx} onClick={() => showDetails && setExpandedEffect(expandedEffect === effect.id ? null : effect.id)}>
                <EffectBadge 
                  effect={effect}
                  currentRound={currentRound}
                  isConcentrating={false}
                />
                {showDetails && expandedEffect === effect.id && (
                  <EffectDetails effect={effect} currentRound={currentRound} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Other Effects Section */}
      {others.length > 0 && (
        <div className="effects-section other">
          <div className="section-header">
            <span className="section-icon">🔮</span>
            <span className="section-title">Other ({others.length})</span>
          </div>
          <div className="effects-list">
            {others.map((effect, idx) => (
              <div key={effect.id || idx} onClick={() => showDetails && setExpandedEffect(expandedEffect === effect.id ? null : effect.id)}>
                <EffectBadge 
                  effect={effect}
                  currentRound={currentRound}
                  isConcentrating={concentrationSpell?.id === effect.id}
                />
                {showDetails && expandedEffect === effect.id && (
                  <EffectDetails effect={effect} currentRound={currentRound} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveEffectsDisplay;
