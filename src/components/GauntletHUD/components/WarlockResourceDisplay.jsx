/**
 * WarlockResourceDisplay.jsx
 * Displays Warlock's combat resources in the HUD:
 * - Pact Magic slots (recover on short rest)
 * - Eldritch Blast quick-cast button
 * - Hex indicator (when active)
 * - Magical Cunning button
 * - Mystic Arcanum section (Level 11+)
 * - Patron-specific abilities
 */

import React, { useState } from 'react';
import { 
  getPactSlotInfo,
  getEldritchBlastBeams,
  calculateEldritchBlastDamage,
  hasInvocation,
  getMysticArcanumSlots,
  getHealingLightPool,
  canUseFeyPresence,
  canUseEntropicWard,
  canUseHealingLight,
  canUseMagicalCunning,
  getHexInfo,
  getPatron,
  getWarlockSpellDC,
  WARLOCK_PATRONS,
  ELDRITCH_INVOCATIONS
} from '../../../utils/warlockUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter.js';
import './WarlockResourceDisplay.css';

const WarlockResourceDisplay = ({ 
  character, 
  onCastEldritchBlast,
  onCastHex,
  onMoveHex,
  onMagicalCunning,
  onCastMysticArcanum,
  onHealingLight,
  onFeyPresence,
  onEntropicWard,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  const [showInvocations, setShowInvocations] = useState(false);
  const [showMysticArcanum, setShowMysticArcanum] = useState(false);
  
  // Only show for Warlocks
  if (!character || (character.class !== 'Warlock' && character.class !== 'warlock')) return null;
  
  const level = character.level || 1;
  const patron = getPatron(character);
  const patronData = WARLOCK_PATRONS[patron];
  
  // Get Pact Magic info
  const pactSlotInfo = getPactSlotInfo(level);
  const pactSlots = character.pactMagicSlots || character.classResources?.pactMagicSlots || {
    level: pactSlotInfo.level,
    max: pactSlotInfo.count,
    current: pactSlotInfo.count
  };
  
  // Get CHA modifier for damage calculations
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  // Get Eldritch Blast info
  const beamCount = getEldritchBlastBeams(level);
  const hasAgonizing = hasInvocation(character, 'agonizing-blast');
  const hasRepelling = hasInvocation(character, 'repelling-blast');
  const ebDamage = calculateEldritchBlastDamage(level, hasAgonizing, chaMod);
  
  // Get Spell DC
  const spellDC = getWarlockSpellDC(character);
  
  // Get Hex info
  const hexInfo = getHexInfo(character);
  
  // Get Magical Cunning availability
  const magicalCunningCheck = canUseMagicalCunning(character);
  
  // Get Mystic Arcanum (Level 11+)
  const arcanumSlots = getMysticArcanumSlots(level);
  const mysticArcanum = character.mysticArcanum || character.classResources?.mysticArcanum || {};
  
  // Get invocations
  const invocations = character.invocations || character.warlockInvocations || [];
  
  // Patron-specific checks
  const healingLightCheck = canUseHealingLight(character, turnState);
  const feyPresenceCheck = canUseFeyPresence(character, turnState);
  const entropicWardCheck = canUseEntropicWard(character, turnState);
  
  // Fiend: Dark One's Blessing (passive indicator)
  const hasDarkOnesBlessing = patron === 'fiend' && level >= 3;
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className="warlock-resources-compact">
        {/* Pact Slots */}
        <div 
          className={`resource-compact-btn pact-slots ${pactSlots.current > 0 ? 'available' : 'empty'}`}
          title={`Pact Slots: ${pactSlots.current}/${pactSlots.max} (${pactSlotInfo.level}${getOrdinal(pactSlotInfo.level)} level)`}
        >
          <span className="resource-icon">🔮</span>
          <span className="resource-count">{pactSlots.current}/{pactSlots.max}</span>
          <span className="slot-level">L{pactSlotInfo.level}</span>
        </div>
        
        {/* Eldritch Blast */}
        <button 
          className={`resource-compact-btn eldritch-blast ${isTurn ? 'available' : 'unavailable'}`}
          onClick={() => isTurn && onCastEldritchBlast?.()}
          disabled={!isTurn}
          title={`Eldritch Blast: ${beamCount} beam(s), ${ebDamage.formula} force`}
        >
          <span className="resource-icon">💀</span>
          <span className="beam-count">×{beamCount}</span>
        </button>
        
        {/* Hex Indicator */}
        {hexInfo.active && (
          <div 
            className="resource-compact-btn hex-active"
            title={`Hex Active - ${hexInfo.ability?.toUpperCase() || 'ability'} checks disadvantage`}
          >
            <span className="resource-icon">🎯</span>
            <span className="resource-label">HEX</span>
          </div>
        )}
        
        {/* Magical Cunning (Level 2+) */}
        {level >= 2 && (
          <button 
            className={`resource-compact-btn magical-cunning ${magicalCunningCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => magicalCunningCheck.canUse && onMagicalCunning?.()}
            disabled={!magicalCunningCheck.canUse}
            title={magicalCunningCheck.canUse 
              ? `Magical Cunning: Restore ${magicalCunningCheck.slotsToRestore} slot(s)`
              : `Magical Cunning: ${magicalCunningCheck.reason}`
            }
          >
            <span className="resource-icon">✨</span>
          </button>
        )}
        
        {/* Patron-specific compact buttons */}
        
        {/* Celestial: Healing Light */}
        {patron === 'celestial' && (
          <button 
            className={`resource-compact-btn healing-light ${healingLightCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => healingLightCheck.canUse && isTurn && onHealingLight?.()}
            disabled={!healingLightCheck.canUse || !isTurn}
            title={healingLightCheck.canUse 
              ? `Healing Light: ${healingLightCheck.poolRemaining}d6 available`
              : `Healing Light: ${healingLightCheck.reason}`
            }
          >
            <span className="resource-icon">💛</span>
            <span className="resource-count">{healingLightCheck.poolRemaining}d6</span>
          </button>
        )}
        
        {/* Archfey: Fey Presence */}
        {patron === 'archfey' && (
          <button 
            className={`resource-compact-btn fey-presence ${feyPresenceCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => feyPresenceCheck.canUse && isTurn && onFeyPresence?.()}
            disabled={!feyPresenceCheck.canUse || !isTurn}
            title={feyPresenceCheck.canUse 
              ? 'Fey Presence: Charm or frighten in 10ft cube'
              : `Fey Presence: ${feyPresenceCheck.reason}`
            }
          >
            <span className="resource-icon">🧚</span>
          </button>
        )}
        
        {/* GOO: Entropic Ward (Level 6+) */}
        {patron === 'great-old-one' && level >= 6 && (
          <button 
            className={`resource-compact-btn entropic-ward ${entropicWardCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => entropicWardCheck.canUse && onEntropicWard?.()}
            disabled={!entropicWardCheck.canUse}
            title={entropicWardCheck.canUse 
              ? 'Entropic Ward: Impose disadvantage on attack (Reaction)'
              : `Entropic Ward: ${entropicWardCheck.reason}`
            }
          >
            <span className="resource-icon">🛡️</span>
          </button>
        )}
        
        {/* Mystic Arcanum (Level 11+) */}
        {arcanumSlots.length > 0 && (
          <div 
            className="resource-compact-btn mystic-arcanum"
            onClick={() => setShowMysticArcanum(!showMysticArcanum)}
            title="Mystic Arcanum - Click to expand"
          >
            <span className="resource-icon">📜</span>
            <span className="resource-count">{arcanumSlots.length}</span>
          </div>
        )}
      </div>
    );
  }
  
  // Full display mode
  return (
    <div className={`warlock-resource-display ${patron ? `patron-${patron}` : ''}`}>
      {/* Pact Magic Section */}
      <div className="warlock-resource pact-magic-section">
        <div className="resource-header">
          <span className="resource-icon">🔮</span>
          <span className="resource-label">Pact Magic</span>
          <span className="slot-level-badge">{pactSlotInfo.level}{getOrdinal(pactSlotInfo.level)}</span>
        </div>
        <div className="pact-slots-display">
          {Array.from({ length: pactSlots.max }, (_, i) => (
            <div 
              key={i} 
              className={`pact-slot ${i < pactSlots.current ? 'filled' : 'empty'}`}
              title={i < pactSlots.current ? 'Available' : 'Expended'}
            />
          ))}
        </div>
        <div className="pact-info">
          <span className="reset-info">⏱️ Recover on Short Rest</span>
          <span className="spell-dc">DC {spellDC}</span>
        </div>
      </div>
      
      {/* Eldritch Blast Section */}
      <div className="warlock-resource eldritch-blast-section">
        <div className="resource-header">
          <span className="resource-icon">💀</span>
          <span className="resource-label">Eldritch Blast</span>
          <span className="beam-badge">{beamCount} beam{beamCount > 1 ? 's' : ''}</span>
        </div>
        <div className="eldritch-blast-info">
          <div className="damage-formula">{ebDamage.formula} force</div>
          <div className="invocation-tags">
            {hasAgonizing && <span className="invocation-tag agonizing">+CHA</span>}
            {hasRepelling && <span className="invocation-tag repelling">Push</span>}
            {hasInvocation(character, 'eldritch-spear') && <span className="invocation-tag spear">300ft</span>}
            {hasInvocation(character, 'grasp-of-hadar') && <span className="invocation-tag hadar">Pull</span>}
            {hasInvocation(character, 'lance-of-lethargy') && <span className="invocation-tag lethargy">Slow</span>}
          </div>
        </div>
        {isTurn && (
          <button 
            className="eldritch-blast-btn"
            onClick={() => onCastEldritchBlast?.()}
            title="Cast Eldritch Blast"
          >
            <span className="btn-icon">💀</span>
            <span className="btn-text">Cast Eldritch Blast</span>
          </button>
        )}
      </div>
      
      {/* Hex Indicator (when active) */}
      {hexInfo.active && (
        <div className="warlock-resource hex-section active">
          <div className="resource-header">
            <span className="resource-icon">🎯</span>
            <span className="resource-label">Hex Active</span>
            <span className="concentration-badge">⚡ Concentration</span>
          </div>
          <div className="hex-info">
            <span className="hex-ability">{hexInfo.ability?.toUpperCase() || 'ABILITY'} checks disadvantage</span>
            <span className="hex-damage">+1d6 necrotic on hits</span>
          </div>
          {isTurn && (
            <button 
              className="move-hex-btn"
              onClick={() => onMoveHex?.()}
              title="Move Hex to new target (if current target dies)"
            >
              Move Hex
            </button>
          )}
        </div>
      )}
      
      {/* Magical Cunning (Level 2+) */}
      {level >= 2 && (
        <div className={`warlock-resource magical-cunning-section ${magicalCunningCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">✨</span>
            <span className="resource-label">Magical Cunning</span>
            <span className="uses-badge">{magicalCunningCheck.canUse ? '1' : '0'}/1</span>
          </div>
          <div className="magical-cunning-info">
            <span className="restore-info">Restore {level >= 20 ? 'all' : 'half'} Pact slots</span>
            <span className="ritual-info">1 minute ritual</span>
          </div>
          <button 
            className="magical-cunning-btn"
            onClick={() => onMagicalCunning?.()}
            disabled={!magicalCunningCheck.canUse}
            title={magicalCunningCheck.canUse 
              ? `Restore ${magicalCunningCheck.slotsToRestore} slot(s)` 
              : magicalCunningCheck.reason
            }
          >
            <span className="btn-icon">✨</span>
            <span className="btn-text">Use Magical Cunning</span>
          </button>
        </div>
      )}
      
      {/* Invocations List (Collapsible) */}
      {invocations.length > 0 && (
        <div className="warlock-resource invocations-section">
          <div 
            className="resource-header clickable"
            onClick={() => setShowInvocations(!showInvocations)}
          >
            <span className="resource-icon">📖</span>
            <span className="resource-label">Invocations</span>
            <span className="count-badge">{invocations.length}</span>
            <span className="expand-icon">{showInvocations ? '▼' : '▶'}</span>
          </div>
          {showInvocations && (
            <div className="invocations-list">
              {invocations.map((inv, index) => {
                const invData = ELDRITCH_INVOCATIONS[inv] || ELDRITCH_INVOCATIONS[inv?.id];
                const name = invData?.name || inv?.name || inv;
                return (
                  <div key={index} className="invocation-item">
                    <span className="invocation-name">{name}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      
      {/* Mystic Arcanum (Level 11+) */}
      {arcanumSlots.length > 0 && (
        <div className="warlock-resource mystic-arcanum-section">
          <div 
            className="resource-header clickable"
            onClick={() => setShowMysticArcanum(!showMysticArcanum)}
          >
            <span className="resource-icon">📜</span>
            <span className="resource-label">Mystic Arcanum</span>
            <span className="expand-icon">{showMysticArcanum ? '▼' : '▶'}</span>
          </div>
          {showMysticArcanum && (
            <div className="arcanum-list">
              {arcanumSlots.map(spellLevel => {
                const arcanum = mysticArcanum[spellLevel] || { spell: null, used: false };
                return (
                  <div 
                    key={spellLevel} 
                    className={`arcanum-slot ${arcanum.used ? 'used' : 'available'}`}
                  >
                    <span className="arcanum-level">{spellLevel}{getOrdinal(spellLevel)}</span>
                    <span className="arcanum-spell">{arcanum.spell || 'Not set'}</span>
                    <span className="arcanum-status">{arcanum.used ? '✓ Used' : '○ Ready'}</span>
                    {!arcanum.used && isTurn && arcanum.spell && (
                      <button 
                        className="cast-arcanum-btn"
                        onClick={() => onCastMysticArcanum?.(spellLevel)}
                      >
                        Cast
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      
      {/* Patron-Specific Sections */}
      
      {/* Celestial: Healing Light */}
      {patron === 'celestial' && (
        <div className={`warlock-resource patron-section celestial ${healingLightCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">💛</span>
            <span className="resource-label">Healing Light</span>
            <span className="pool-badge">{healingLightCheck.poolRemaining}d6</span>
          </div>
          <div className="healing-light-info">
            <span className="pool-display">
              Pool: {healingLightCheck.poolRemaining} / {getHealingLightPool(level)}
            </span>
            <span className="action-type">Bonus Action</span>
          </div>
          {isTurn && (
            <button 
              className="healing-light-btn"
              onClick={() => onHealingLight?.()}
              disabled={!healingLightCheck.canUse}
              title={healingLightCheck.canUse ? 'Use Healing Light' : healingLightCheck.reason}
            >
              <span className="btn-icon">💛</span>
              <span className="btn-text">Heal Ally</span>
            </button>
          )}
        </div>
      )}
      
      {/* Archfey: Fey Presence */}
      {patron === 'archfey' && (
        <div className={`warlock-resource patron-section archfey ${feyPresenceCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🧚</span>
            <span className="resource-label">Fey Presence</span>
            <span className="uses-badge">{feyPresenceCheck.canUse ? '1' : '0'}/1</span>
          </div>
          <div className="fey-presence-info">
            <span className="effect-info">10ft cube: Charm OR Frighten</span>
            <span className="save-info">WIS save DC {spellDC}</span>
          </div>
          {isTurn && (
            <button 
              className="fey-presence-btn"
              onClick={() => onFeyPresence?.()}
              disabled={!feyPresenceCheck.canUse}
              title={feyPresenceCheck.canUse ? 'Use Fey Presence' : feyPresenceCheck.reason}
            >
              <span className="btn-icon">🧚</span>
              <span className="btn-text">Fey Presence</span>
            </button>
          )}
        </div>
      )}
      
      {/* Fiend: Dark One's Blessing (Passive) */}
      {hasDarkOnesBlessing && (
        <div className="warlock-resource patron-section fiend passive">
          <div className="resource-header">
            <span className="resource-icon">🔥</span>
            <span className="resource-label">Dark One's Blessing</span>
            <span className="passive-badge">Passive</span>
          </div>
          <div className="dark-ones-blessing-info">
            <span className="effect-info">On kill: +{chaMod + level} temp HP</span>
          </div>
        </div>
      )}
      
      {/* Great Old One: Entropic Ward (Level 6+) */}
      {patron === 'great-old-one' && level >= 6 && (
        <div className={`warlock-resource patron-section goo ${entropicWardCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🛡️</span>
            <span className="resource-label">Entropic Ward</span>
            <span className="uses-badge">{entropicWardCheck.canUse ? '1' : '0'}/1</span>
          </div>
          <div className="entropic-ward-info">
            <span className="effect-info">Reaction: Disadvantage on attack</span>
            <span className="bonus-info">If miss: Advantage on next attack</span>
          </div>
        </div>
      )}
      
      {/* Great Old One: Awakened Mind (Level 3+) */}
      {patron === 'great-old-one' && level >= 3 && (
        <div className="warlock-resource patron-section goo passive">
          <div className="resource-header">
            <span className="resource-icon">🧠</span>
            <span className="resource-label">Awakened Mind</span>
            <span className="passive-badge">Passive</span>
          </div>
          <div className="awakened-mind-info">
            <span className="effect-info">Telepathy 30ft</span>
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

export default WarlockResourceDisplay;
