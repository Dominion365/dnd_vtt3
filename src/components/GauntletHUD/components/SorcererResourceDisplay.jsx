/**
 * SorcererResourceDisplay.jsx
 * Displays Sorcerer's combat resources in the HUD:
 * - Sorcery Points pool
 * - Innate Sorcery indicator
 * - Metamagic quick-select buttons
 * - Font of Magic (slot ↔ SP conversion)
 * - Subclass-specific abilities
 */

import React, { useState } from 'react';
import { 
  getSorcererLevel,
  getSorceryPoints,
  getSpellSlotCost,
  getSlotToSpCost,
  getMetamagicOptions,
  getMetamagicCost,
  canApplyMetamagic,
  canUseInnateSorcery,
  canUseSorcerousRestoration,
  getSubclass,
  canUseBendLuck,
  canUseTranceOfOrder,
  getDraconicElement,
  hasDragonWings,
  getSorcererSpellDC,
  METAMAGIC_OPTIONS,
  SORCERER_SUBCLASSES
} from '../../../utils/sorcererUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter.js';
import './SorcererResourceDisplay.css';

const SorcererResourceDisplay = ({ 
  character, 
  onInnateSorcery,
  onConvertSlotToSP,
  onCreateSlotFromSP,
  onApplyMetamagic,
  onSorcerousRestoration,
  onBendLuck,
  onDragonWings,
  onTranceOfOrder,
  onTidesOfChaos,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  const [showConversion, setShowConversion] = useState(false);
  const [showMetamagic, setShowMetamagic] = useState(false);
  
  // Only show for Sorcerers
  if (!character || (character.class !== 'Sorcerer' && character.class !== 'sorcerer')) return null;
  
  const level = getSorcererLevel(character);
  const subclass = getSubclass(character);
  const subclassData = SORCERER_SUBCLASSES[subclass];
  
  // Get CHA modifier
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  // Get Sorcery Points
  const maxSP = getSorceryPoints(level);
  const sorceryPoints = character.sorceryPoints || character.classResources?.sorceryPoints || {
    max: maxSP,
    current: maxSP
  };
  
  // Get Spell DC
  const spellDC = getSorcererSpellDC(character);
  
  // Get Innate Sorcery
  const innateSorceryCheck = canUseInnateSorcery(character);
  const innateSorceryActive = character.innateSorcery?.active || character.classResources?.innateSorcery?.active;
  
  // Get Sorcerous Restoration (Level 5+)
  const restorationCheck = canUseSorcerousRestoration(character);
  
  // Get metamagic options
  const metamagicOptions = getMetamagicOptions(character);
  
  // Subclass-specific checks
  const bendLuckCheck = canUseBendLuck(character, turnState);
  const tranceCheck = canUseTranceOfOrder(character);
  const draconicElement = getDraconicElement(character);
  const wingsActive = hasDragonWings(character);
  
  // Wild Magic state
  const wildMagic = character.wildMagic || character.classResources?.wildMagic || {};
  const tidesAvailable = subclass === 'wildMagic' && !wildMagic.tidesOfChaos?.used;
  
  // Get subclass color
  const subclassColor = subclassData?.color || '#9b59b6';
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className={`sorcerer-resources-compact subclass-${subclass || 'default'}`}>
        {/* Sorcery Points */}
        <div 
          className={`resource-compact-btn sorcery-points ${sorceryPoints.current > 0 ? 'available' : 'empty'}`}
          onClick={() => level >= 2 && setShowConversion(!showConversion)}
          title={`Sorcery Points: ${sorceryPoints.current}/${sorceryPoints.max}`}
        >
          <span className="resource-icon">💎</span>
          <span className="resource-count">{sorceryPoints.current}/{sorceryPoints.max}</span>
        </div>
        
        {/* Innate Sorcery */}
        <button 
          className={`resource-compact-btn innate-sorcery ${innateSorceryActive ? 'active' : ''} ${innateSorceryCheck.canUse ? 'available' : 'unavailable'}`}
          onClick={() => innateSorceryCheck.canUse && isTurn && onInnateSorcery?.()}
          disabled={!innateSorceryCheck.canUse || !isTurn}
          title={innateSorceryCheck.canUse 
            ? `Innate Sorcery: +1 DC, Adv on attacks (${innateSorceryCheck.usesRemaining}/2)`
            : innateSorceryActive ? 'Active!' : `Innate Sorcery: ${innateSorceryCheck.reason}`
          }
        >
          <span className="resource-icon">{innateSorceryActive ? '✨' : '⭐'}</span>
          {!innateSorceryActive && <span className="resource-count">{innateSorceryCheck.usesRemaining}/2</span>}
        </button>
        
        {/* Metamagic Toggle */}
        {metamagicOptions.length > 0 && (
          <button 
            className={`resource-compact-btn metamagic-toggle ${showMetamagic ? 'active' : ''}`}
            onClick={() => setShowMetamagic(!showMetamagic)}
            title="Toggle Metamagic Options"
          >
            <span className="resource-icon">🔮</span>
            <span className="resource-count">{metamagicOptions.length}</span>
          </button>
        )}
        
        {/* Sorcerous Restoration (Level 5+) */}
        {level >= 5 && (
          <button 
            className={`resource-compact-btn sorcerous-restoration ${restorationCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => restorationCheck.canUse && isTurn && onSorcerousRestoration?.()}
            disabled={!restorationCheck.canUse || !isTurn}
            title={restorationCheck.canUse 
              ? `Sorcerous Restoration: Regain ${restorationCheck.spToRestore} SP`
              : `Sorcerous Restoration: ${restorationCheck.reason}`
            }
          >
            <span className="resource-icon">♻️</span>
          </button>
        )}
        
        {/* Subclass-specific compact buttons */}
        
        {/* Wild Magic: Tides of Chaos */}
        {subclass === 'wildMagic' && (
          <button 
            className={`resource-compact-btn tides-of-chaos ${tidesAvailable ? 'available' : 'unavailable'}`}
            onClick={() => tidesAvailable && isTurn && onTidesOfChaos?.()}
            disabled={!tidesAvailable || !isTurn}
            title={tidesAvailable 
              ? 'Tides of Chaos: Gain advantage on a roll'
              : 'Tides of Chaos: Used (regain on surge)'
            }
          >
            <span className="resource-icon">🌊</span>
          </button>
        )}
        
        {/* Wild Magic: Bend Luck (Level 6+) */}
        {subclass === 'wildMagic' && level >= 6 && (
          <button 
            className={`resource-compact-btn bend-luck ${bendLuckCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => bendLuckCheck.canUse && onBendLuck?.()}
            disabled={!bendLuckCheck.canUse}
            title={bendLuckCheck.canUse 
              ? 'Bend Luck: ±1d4 to any roll (1 SP, Reaction)'
              : `Bend Luck: ${bendLuckCheck.reason}`
            }
          >
            <span className="resource-icon">🍀</span>
          </button>
        )}
        
        {/* Draconic: Dragon Wings (Level 14+) */}
        {subclass === 'draconic' && level >= 14 && (
          <button 
            className={`resource-compact-btn dragon-wings ${wingsActive ? 'active' : ''}`}
            onClick={() => isTurn && onDragonWings?.(!wingsActive)}
            disabled={!isTurn}
            title={wingsActive ? 'Retract Wings' : 'Sprout Dragon Wings (Flying speed)'}
          >
            <span className="resource-icon">🐉</span>
          </button>
        )}
        
        {/* Clockwork: Trance of Order (Level 14+) */}
        {subclass === 'clockwork' && level >= 14 && (
          <button 
            className={`resource-compact-btn trance-of-order ${tranceCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => tranceCheck.canUse && isTurn && onTranceOfOrder?.()}
            disabled={!tranceCheck.canUse || !isTurn}
            title={tranceCheck.canUse 
              ? 'Trance of Order: Treat d20 ≤9 as 10'
              : `Trance of Order: ${tranceCheck.reason}`
            }
          >
            <span className="resource-icon">⚙️</span>
          </button>
        )}
        
        {/* Conversion Panel (dropdown) */}
        {showConversion && level >= 2 && (
          <div className="conversion-dropdown">
            <div className="conversion-header">Font of Magic</div>
            <div className="conversion-section">
              <div className="conversion-label">Slot → SP</div>
              {[1, 2, 3, 4, 5].map(slotLevel => {
                const spGained = getSlotToSpCost(slotLevel);
                const spellSlots = character.spellSlots || character.spellcasting?.slots || {};
                const slotKey = `level${slotLevel}`;
                const hasSlot = (spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0) > 0;
                return (
                  <button 
                    key={slotLevel}
                    className={`conversion-btn ${hasSlot ? 'available' : 'unavailable'}`}
                    onClick={() => hasSlot && onConvertSlotToSP?.(slotLevel)}
                    disabled={!hasSlot}
                    title={`${slotLevel}${getOrdinal(slotLevel)} level → ${spGained} SP`}
                  >
                    L{slotLevel}→{spGained}
                  </button>
                );
              })}
            </div>
            <div className="conversion-section">
              <div className="conversion-label">SP → Slot</div>
              {[1, 2, 3, 4, 5].map(slotLevel => {
                const spCost = getSpellSlotCost(slotLevel);
                const canAfford = sorceryPoints.current >= spCost;
                return (
                  <button 
                    key={slotLevel}
                    className={`conversion-btn ${canAfford ? 'available' : 'unavailable'}`}
                    onClick={() => canAfford && onCreateSlotFromSP?.(slotLevel)}
                    disabled={!canAfford}
                    title={`${spCost} SP → ${slotLevel}${getOrdinal(slotLevel)} level slot`}
                  >
                    {spCost}→L{slotLevel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        
        {/* Metamagic Panel (dropdown) */}
        {showMetamagic && metamagicOptions.length > 0 && (
          <div className="metamagic-dropdown">
            <div className="metamagic-header">Metamagic</div>
            {metamagicOptions.map(mm => {
              const cost = getMetamagicCost(mm.id, 1);
              const canUse = sorceryPoints.current >= cost;
              return (
                <button 
                  key={mm.id}
                  className={`metamagic-option-btn ${canUse ? 'available' : 'unavailable'}`}
                  onClick={() => canUse && onApplyMetamagic?.(mm.id)}
                  disabled={!canUse}
                  title={mm.description}
                >
                  <span className="mm-icon">{mm.icon}</span>
                  <span className="mm-name">{mm.name}</span>
                  <span className="mm-cost">{mm.cost === 'variable' ? '1+' : mm.cost} SP</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  
  // Full display mode
  return (
    <div 
      className={`sorcerer-resource-display subclass-${subclass || 'default'}`}
      style={{ '--subclass-color': typeof subclassColor === 'string' && !subclassColor.includes('gradient') ? subclassColor : '#9b59b6' }}
    >
      {/* Sorcery Points Section */}
      <div className="sorcerer-resource sorcery-points-section">
        <div className="resource-header">
          <span className="resource-icon">💎</span>
          <span className="resource-label">Sorcery Points</span>
          <span className="sp-count">{sorceryPoints.current}/{sorceryPoints.max}</span>
        </div>
        <div className="sp-bar-container">
          <div 
            className="sp-bar-fill"
            style={{ width: `${(sorceryPoints.current / sorceryPoints.max) * 100}%` }}
          />
          {Array.from({ length: sorceryPoints.max }, (_, i) => (
            <div 
              key={i} 
              className={`sp-pip ${i < sorceryPoints.current ? 'filled' : 'empty'}`}
            />
          )).slice(0, 10)} {/* Show max 10 pips, rest is just bar */}
        </div>
        <div className="sp-info">
          <span className="spell-dc">DC {spellDC}</span>
          {innateSorceryActive && <span className="innate-bonus">+1 DC Active!</span>}
        </div>
      </div>
      
      {/* Innate Sorcery Section */}
      <div className={`sorcerer-resource innate-sorcery-section ${innateSorceryActive ? 'active' : ''}`}>
        <div className="resource-header">
          <span className="resource-icon">{innateSorceryActive ? '✨' : '⭐'}</span>
          <span className="resource-label">Innate Sorcery</span>
          <span className="uses-badge">{innateSorceryCheck.usesRemaining}/2</span>
        </div>
        <div className="innate-sorcery-info">
          {innateSorceryActive ? (
            <span className="active-effect">+1 DC, Advantage on spell attacks!</span>
          ) : (
            <span className="effect-info">+1 Spell DC, Advantage on spell attacks (1 min)</span>
          )}
        </div>
        {isTurn && !innateSorceryActive && (
          <button 
            className="innate-sorcery-btn"
            onClick={() => onInnateSorcery?.()}
            disabled={!innateSorceryCheck.canUse}
            title={innateSorceryCheck.canUse ? 'Activate Innate Sorcery' : innateSorceryCheck.reason}
          >
            <span className="btn-icon">✨</span>
            <span className="btn-text">Activate</span>
          </button>
        )}
      </div>
      
      {/* Font of Magic Section (Level 2+) */}
      {level >= 2 && (
        <div className="sorcerer-resource font-of-magic-section">
          <div 
            className="resource-header clickable"
            onClick={() => setShowConversion(!showConversion)}
          >
            <span className="resource-icon">🔮</span>
            <span className="resource-label">Font of Magic</span>
            <span className="expand-icon">{showConversion ? '▼' : '▶'}</span>
          </div>
          {showConversion && (
            <div className="conversion-panel">
              <div className="conversion-row">
                <span className="conversion-title">Slot → SP</span>
                <div className="conversion-buttons">
                  {[1, 2, 3, 4, 5].map(slotLevel => {
                    const spGained = getSlotToSpCost(slotLevel);
                    const spellSlots = character.spellSlots || character.spellcasting?.slots || {};
                    const slotKey = `level${slotLevel}`;
                    const currentSlots = spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0;
                    const hasSlot = currentSlots > 0;
                    return (
                      <button 
                        key={slotLevel}
                        className={`convert-btn ${hasSlot ? 'available' : 'unavailable'}`}
                        onClick={() => hasSlot && onConvertSlotToSP?.(slotLevel)}
                        disabled={!hasSlot}
                      >
                        <span className="slot-level">L{slotLevel}</span>
                        <span className="arrow">→</span>
                        <span className="sp-gain">+{spGained}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="conversion-row">
                <span className="conversion-title">SP → Slot</span>
                <div className="conversion-buttons">
                  {[1, 2, 3, 4, 5].map(slotLevel => {
                    const spCost = getSpellSlotCost(slotLevel);
                    const canAfford = sorceryPoints.current >= spCost;
                    return (
                      <button 
                        key={slotLevel}
                        className={`convert-btn ${canAfford ? 'available' : 'unavailable'}`}
                        onClick={() => canAfford && onCreateSlotFromSP?.(slotLevel)}
                        disabled={!canAfford}
                      >
                        <span className="sp-cost">-{spCost}</span>
                        <span className="arrow">→</span>
                        <span className="slot-level">L{slotLevel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Metamagic Section */}
      {metamagicOptions.length > 0 && (
        <div className="sorcerer-resource metamagic-section">
          <div 
            className="resource-header clickable"
            onClick={() => setShowMetamagic(!showMetamagic)}
          >
            <span className="resource-icon">⚡</span>
            <span className="resource-label">Metamagic</span>
            <span className="count-badge">{metamagicOptions.length}</span>
            <span className="expand-icon">{showMetamagic ? '▼' : '▶'}</span>
          </div>
          {showMetamagic && (
            <div className="metamagic-list">
              {metamagicOptions.map(mm => {
                const cost = mm.id === 'twinned' ? '1+lvl' : mm.cost;
                const canUse = sorceryPoints.current >= (mm.cost === 'variable' ? 1 : mm.cost);
                return (
                  <div 
                    key={mm.id} 
                    className={`metamagic-item ${canUse ? 'available' : 'unavailable'}`}
                    onClick={() => canUse && isTurn && onApplyMetamagic?.(mm.id)}
                  >
                    <span className="mm-icon">{mm.icon}</span>
                    <div className="mm-details">
                      <span className="mm-name">{mm.name}</span>
                      <span className="mm-desc">{mm.description}</span>
                    </div>
                    <span className="mm-cost">{cost} SP</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      
      {/* Sorcerous Restoration (Level 5+) */}
      {level >= 5 && (
        <div className={`sorcerer-resource restoration-section ${restorationCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">♻️</span>
            <span className="resource-label">Sorcerous Restoration</span>
            <span className="uses-badge">{restorationCheck.canUse ? '1' : '0'}/1</span>
          </div>
          <div className="restoration-info">
            <span className="restore-amount">Regain {restorationCheck.spToRestore} SP</span>
            <span className="action-type">Bonus Action</span>
          </div>
          {isTurn && (
            <button 
              className="restoration-btn"
              onClick={() => onSorcerousRestoration?.()}
              disabled={!restorationCheck.canUse}
              title={restorationCheck.canUse ? 'Use Sorcerous Restoration' : restorationCheck.reason}
            >
              <span className="btn-icon">♻️</span>
              <span className="btn-text">Restore SP</span>
            </button>
          )}
        </div>
      )}
      
      {/* Subclass-Specific Sections */}
      
      {/* Wild Magic */}
      {subclass === 'wildMagic' && (
        <>
          <div className={`sorcerer-resource subclass-section wild-magic ${tidesAvailable ? 'available' : 'unavailable'}`}>
            <div className="resource-header">
              <span className="resource-icon">🌊</span>
              <span className="resource-label">Tides of Chaos</span>
              <span className="uses-badge">{tidesAvailable ? '1' : '0'}/1</span>
            </div>
            <div className="tides-info">
              <span className="effect-info">Gain advantage on one roll</span>
              <span className="reset-info">Resets on Wild Magic Surge</span>
            </div>
            {isTurn && tidesAvailable && (
              <button 
                className="tides-btn"
                onClick={() => onTidesOfChaos?.()}
              >
                <span className="btn-icon">🌊</span>
                <span className="btn-text">Use Tides</span>
              </button>
            )}
          </div>
          
          {level >= 6 && (
            <div className={`sorcerer-resource subclass-section wild-magic ${bendLuckCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">🍀</span>
                <span className="resource-label">Bend Luck</span>
                <span className="cost-badge">1 SP</span>
              </div>
              <div className="bend-luck-info">
                <span className="effect-info">Add/subtract 1d4 to any roll</span>
                <span className="action-type">Reaction</span>
              </div>
            </div>
          )}
          
          {wildMagic.lastSurgeRoll && (
            <div className="surge-indicator">
              <span className="surge-label">Last Surge:</span>
              <span className="surge-roll">{wildMagic.lastSurgeRoll}</span>
            </div>
          )}
        </>
      )}
      
      {/* Draconic */}
      {subclass === 'draconic' && (
        <>
          <div className="sorcerer-resource subclass-section draconic">
            <div className="resource-header">
              <span className="resource-icon" style={{ color: draconicElement.color }}>🐲</span>
              <span className="resource-label">Draconic Ancestry</span>
              <span className="element-badge" style={{ backgroundColor: draconicElement.color }}>
                {draconicElement.element}
              </span>
            </div>
            <div className="draconic-info">
              <span className="effect-info">+CHA to {draconicElement.element} damage</span>
              {level >= 6 && <span className="resist-info">Spend 1 SP for resistance</span>}
            </div>
          </div>
          
          {level >= 14 && (
            <div className={`sorcerer-resource subclass-section draconic wings ${wingsActive ? 'active' : ''}`}>
              <div className="resource-header">
                <span className="resource-icon">🐉</span>
                <span className="resource-label">Dragon Wings</span>
                {wingsActive && <span className="active-badge">ACTIVE</span>}
              </div>
              <div className="wings-info">
                <span className="effect-info">Flying speed: {character.speed || 30} ft</span>
              </div>
              {isTurn && (
                <button 
                  className={`wings-btn ${wingsActive ? 'retract' : 'sprout'}`}
                  onClick={() => onDragonWings?.(!wingsActive)}
                >
                  <span className="btn-icon">{wingsActive ? '🔽' : '🐉'}</span>
                  <span className="btn-text">{wingsActive ? 'Retract' : 'Sprout Wings'}</span>
                </button>
              )}
            </div>
          )}
        </>
      )}
      
      {/* Clockwork */}
      {subclass === 'clockwork' && level >= 14 && (
        <div className={`sorcerer-resource subclass-section clockwork ${tranceCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">⚙️</span>
            <span className="resource-label">Trance of Order</span>
            <span className="uses-badge">{tranceCheck.canUse ? '✓' : '✗'}</span>
          </div>
          <div className="trance-info">
            <span className="effect-info">d20 rolls of 9 or lower count as 10</span>
            <span className="cost-info">{tranceCheck.reason === 'Costs 5 SP' ? '5 SP' : '1/LR'}</span>
          </div>
          {isTurn && (
            <button 
              className="trance-btn"
              onClick={() => onTranceOfOrder?.()}
              disabled={!tranceCheck.canUse}
              title={tranceCheck.canUse ? 'Enter Trance of Order' : tranceCheck.reason}
            >
              <span className="btn-icon">⚙️</span>
              <span className="btn-text">Enter Trance</span>
            </button>
          )}
        </div>
      )}
      
      {/* Aberrant - Passive indicator */}
      {subclass === 'aberrant' && (
        <div className="sorcerer-resource subclass-section aberrant passive">
          <div className="resource-header">
            <span className="resource-icon">🧠</span>
            <span className="resource-label">Psionic Sorcery</span>
            <span className="passive-badge">Passive</span>
          </div>
          <div className="aberrant-info">
            <span className="effect-info">Cast psionic spells using SP (no components)</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function for ordinal suffixes
function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

export default SorcererResourceDisplay;
