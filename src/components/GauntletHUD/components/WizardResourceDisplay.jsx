/**
 * WizardResourceDisplay.jsx
 * Displays Wizard's combat resources in the HUD:
 * - Arcane Recovery indicator
 * - Spellbook access
 * - Subclass-specific abilities:
 *   - Abjurer: Arcane Ward HP, Projected Ward
 *   - Diviner: Portent dice values, Use Portent
 *   - Evoker: Sculpt Spells, Overchannel
 *   - Illusionist: Illusory Self, Malleable Illusions
 */

import React, { useState } from 'react';
import { 
  getWizardLevel,
  getSubclass,
  canUseArcaneRecovery,
  getArcaneRecoverySlots,
  canUseMemorizeSpell,
  getArcaneWard,
  canUseProjectedWard,
  hasSpellResistance,
  getPortentDice,
  getPortentDiceCount,
  canUseThirdEye,
  THIRD_EYE_OPTIONS,
  getSculptSpellCount,
  hasPotentCantrip,
  getEmpoweredEvocationBonus,
  canUseOverchannel,
  canUseIllusorySelf,
  canUseMalleableIllusions,
  canUseIllusoryReality,
  getSpellMasterySpells,
  getSignatureSpells,
  getWizardSpellDC,
  WIZARD_SUBCLASSES
} from '../../../utils/wizardUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter.js';
import './WizardResourceDisplay.css';

const WizardResourceDisplay = ({ 
  character, 
  onArcaneRecovery,
  onMemorizeSpell,
  onProjectedWard,
  onUsePortent,
  onThirdEye,
  onSculptSpells,
  onOverchannel,
  onIllusorySelf,
  onMalleableIllusions,
  onIllusoryReality,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  const [showPortentPanel, setShowPortentPanel] = useState(false);
  const [showThirdEyePanel, setShowThirdEyePanel] = useState(false);
  
  // Only show for Wizards
  if (!character || (character.class !== 'Wizard' && character.class !== 'wizard')) return null;
  
  const level = getWizardLevel(character);
  const subclass = getSubclass(character);
  const subclassData = WIZARD_SUBCLASSES[subclass];
  
  // Get INT modifier
  const intScore = getTotalAbilityScore(character.abilityScores?.intelligence) || 10;
  const intMod = calculateAbilityModifier(intScore);
  
  // Get Spell DC
  const spellDC = getWizardSpellDC(character);
  
  // Get Arcane Recovery status
  const arcaneRecoveryCheck = canUseArcaneRecovery(character);
  const maxRecoverySlots = getArcaneRecoverySlots(level);
  
  // Get Memorize Spell status (Level 5+)
  const memorizeCheck = canUseMemorizeSpell(character);
  
  // Subclass-specific checks
  // Abjurer
  const arcaneWard = getArcaneWard(character);
  const projectedWardCheck = canUseProjectedWard(character, turnState);
  const spellResistanceActive = hasSpellResistance(character);
  
  // Diviner
  const portentDice = getPortentDice(character);
  const thirdEyeCheck = canUseThirdEye(character);
  
  // Evoker
  const potentCantripActive = hasPotentCantrip(character);
  const empoweredBonus = getEmpoweredEvocationBonus(character);
  const overchannelCheck = canUseOverchannel(character);
  
  // Illusionist
  const illusorySelfCheck = canUseIllusorySelf(character, turnState);
  const malleableCheck = canUseMalleableIllusions(character);
  const illusoryRealityCheck = canUseIllusoryReality(character);
  
  // High Level Features
  const spellMastery = getSpellMasterySpells(character);
  const signatureSpells = getSignatureSpells(character);
  
  // Get subclass color
  const subclassColor = subclassData?.color || '#1a237e';
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className={`wizard-resources-compact subclass-${subclass || 'default'}`}>
        {/* Spell DC */}
        <div className="resource-compact-btn spell-dc-display" title={`Spell Save DC: ${spellDC}`}>
          <span className="resource-icon">🎯</span>
          <span className="resource-count">DC {spellDC}</span>
        </div>
        
        {/* Arcane Recovery */}
        <button 
          className={`resource-compact-btn arcane-recovery ${arcaneRecoveryCheck.canUse ? 'available' : 'unavailable'}`}
          onClick={() => arcaneRecoveryCheck.canUse && onArcaneRecovery?.()}
          disabled={!arcaneRecoveryCheck.canUse}
          title={arcaneRecoveryCheck.canUse 
            ? `Arcane Recovery: Recover up to ${maxRecoverySlots} slot levels`
            : `Arcane Recovery: ${arcaneRecoveryCheck.reason}`
          }
        >
          <span className="resource-icon">🔮</span>
          <span className="resource-count">{maxRecoverySlots}</span>
        </button>
        
        {/* Memorize Spell (Level 5+) */}
        {level >= 5 && (
          <button 
            className={`resource-compact-btn memorize-spell ${memorizeCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => memorizeCheck.canUse && onMemorizeSpell?.()}
            disabled={!memorizeCheck.canUse}
            title={memorizeCheck.canUse 
              ? 'Memorize Spell: Swap 1 prepared spell'
              : `Memorize Spell: ${memorizeCheck.reason}`
            }
          >
            <span className="resource-icon">📖</span>
          </button>
        )}
        
        {/* Abjurer: Arcane Ward */}
        {subclass === 'abjurer' && (
          <>
            <div 
              className={`resource-compact-btn arcane-ward ${arcaneWard.current > 0 ? 'available' : 'depleted'}`}
              title={`Arcane Ward: ${arcaneWard.current}/${arcaneWard.max} HP`}
            >
              <span className="resource-icon">🛡️</span>
              <span className="resource-count">{arcaneWard.current}/{arcaneWard.max}</span>
            </div>
            
            {level >= 6 && (
              <button 
                className={`resource-compact-btn projected-ward ${projectedWardCheck.canUse ? 'available' : 'unavailable'}`}
                onClick={() => projectedWardCheck.canUse && onProjectedWard?.()}
                disabled={!projectedWardCheck.canUse}
                title={projectedWardCheck.canUse 
                  ? 'Projected Ward: Protect ally with ward (Reaction)'
                  : `Projected Ward: ${projectedWardCheck.reason}`
                }
              >
                <span className="resource-icon">🔰</span>
              </button>
            )}
          </>
        )}
        
        {/* Diviner: Portent */}
        {subclass === 'diviner' && portentDice.length > 0 && (
          <button 
            className={`resource-compact-btn portent ${portentDice.length > 0 ? 'available' : 'unavailable'}`}
            onClick={() => setShowPortentPanel(!showPortentPanel)}
            title={`Portent Dice: ${portentDice.join(', ')}`}
          >
            <span className="resource-icon">👁️</span>
            <span className="resource-count">{portentDice.length}</span>
          </button>
        )}
        
        {/* Diviner: Third Eye (Level 10+) */}
        {subclass === 'diviner' && level >= 10 && (
          <button 
            className={`resource-compact-btn third-eye ${thirdEyeCheck.activeEye ? 'active' : thirdEyeCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => thirdEyeCheck.canUse && setShowThirdEyePanel(!showThirdEyePanel)}
            disabled={!thirdEyeCheck.canUse && !thirdEyeCheck.activeEye}
            title={thirdEyeCheck.activeEye 
              ? `Third Eye Active: ${THIRD_EYE_OPTIONS[thirdEyeCheck.activeEye]?.name}`
              : thirdEyeCheck.canUse ? 'Activate Third Eye' : thirdEyeCheck.reason
            }
          >
            <span className="resource-icon">{thirdEyeCheck.activeEye ? '✨' : '👁️‍🗨️'}</span>
          </button>
        )}
        
        {/* Evoker: Overchannel (Level 14+) */}
        {subclass === 'evoker' && level >= 14 && (
          <button 
            className={`resource-compact-btn overchannel ${overchannelCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => overchannelCheck.canUse && isTurn && onOverchannel?.()}
            disabled={!overchannelCheck.canUse || !isTurn}
            title={overchannelCheck.canUse 
              ? `Overchannel: Maximize L5- evocation${overchannelCheck.useCount > 0 ? ` (takes ${overchannelCheck.selfDamage} damage)` : ' (free)'}`
              : `Overchannel: ${overchannelCheck.reason}`
            }
          >
            <span className="resource-icon">💥</span>
            {overchannelCheck.useCount > 0 && <span className="resource-count">⚠️</span>}
          </button>
        )}
        
        {/* Illusionist: Illusory Self (Level 10+) */}
        {subclass === 'illusionist' && level >= 10 && (
          <button 
            className={`resource-compact-btn illusory-self ${illusorySelfCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => illusorySelfCheck.canUse && onIllusorySelf?.()}
            disabled={!illusorySelfCheck.canUse}
            title={illusorySelfCheck.canUse 
              ? 'Illusory Self: Negate attack (Reaction)'
              : `Illusory Self: ${illusorySelfCheck.reason}`
            }
          >
            <span className="resource-icon">👤</span>
          </button>
        )}
        
        {/* Portent Panel (dropdown) */}
        {showPortentPanel && portentDice.length > 0 && (
          <div className="portent-dropdown">
            <div className="portent-header">Portent Dice</div>
            <div className="portent-dice-list">
              {portentDice.map((value, index) => (
                <button 
                  key={index}
                  className={`portent-die-btn ${value <= 5 ? 'low' : value >= 16 ? 'high' : 'mid'}`}
                  onClick={() => {
                    onUsePortent?.(index, value);
                    setShowPortentPanel(false);
                  }}
                  title={`Use this ${value} to replace any d20 roll`}
                >
                  <span className="die-value">{value}</span>
                </button>
              ))}
            </div>
            <div className="portent-info">Click to use on any d20 roll</div>
          </div>
        )}
        
        {/* Third Eye Panel (dropdown) */}
        {showThirdEyePanel && thirdEyeCheck.canUse && (
          <div className="third-eye-dropdown">
            <div className="third-eye-header">Choose Third Eye</div>
            {Object.values(THIRD_EYE_OPTIONS).map(option => (
              <button 
                key={option.id}
                className="third-eye-option-btn"
                onClick={() => {
                  onThirdEye?.(option.id);
                  setShowThirdEyePanel(false);
                }}
                title={option.description}
              >
                <span className="option-icon">{option.icon}</span>
                <span className="option-name">{option.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  
  // Full display mode
  return (
    <div 
      className={`wizard-resource-display subclass-${subclass || 'default'}`}
      style={{ '--subclass-color': subclassColor }}
    >
      {/* Core Wizard Section */}
      <div className="wizard-resource core-section">
        <div className="resource-header">
          <span className="resource-icon">📚</span>
          <span className="resource-label">Wizard</span>
          <span className="spell-dc-badge">DC {spellDC}</span>
        </div>
        
        {/* Arcane Recovery */}
        <div className={`wizard-ability arcane-recovery-section ${arcaneRecoveryCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="ability-header">
            <span className="ability-icon">🔮</span>
            <span className="ability-name">Arcane Recovery</span>
            <span className="uses-badge">{arcaneRecoveryCheck.canUse ? '1' : '0'}/1</span>
          </div>
          <div className="ability-info">
            <span className="effect-info">Recover up to {maxRecoverySlots} slot levels</span>
            <span className="timing">Short Rest, 1/LR</span>
          </div>
          <button 
            className="ability-btn"
            onClick={() => onArcaneRecovery?.()}
            disabled={!arcaneRecoveryCheck.canUse}
            title={arcaneRecoveryCheck.canUse ? 'Use Arcane Recovery' : arcaneRecoveryCheck.reason}
          >
            <span className="btn-icon">🔮</span>
            <span className="btn-text">Recover</span>
          </button>
        </div>
        
        {/* Memorize Spell (Level 5+) */}
        {level >= 5 && (
          <div className={`wizard-ability memorize-section ${memorizeCheck.canUse ? 'available' : 'unavailable'}`}>
            <div className="ability-header">
              <span className="ability-icon">📖</span>
              <span className="ability-name">Memorize Spell</span>
              <span className="uses-badge">{memorizeCheck.canUse ? '1' : '0'}/1</span>
            </div>
            <div className="ability-info">
              <span className="effect-info">Swap 1 prepared spell</span>
              <span className="timing">Short Rest</span>
            </div>
            <button 
              className="ability-btn"
              onClick={() => onMemorizeSpell?.()}
              disabled={!memorizeCheck.canUse}
              title={memorizeCheck.canUse ? 'Memorize different spell' : memorizeCheck.reason}
            >
              <span className="btn-icon">📖</span>
              <span className="btn-text">Swap Spell</span>
            </button>
          </div>
        )}
      </div>
      
      {/* Subclass-Specific Sections */}
      
      {/* ABJURER */}
      {subclass === 'abjurer' && (
        <>
          <div className="wizard-resource subclass-section abjurer">
            <div className="resource-header">
              <span className="resource-icon">🛡️</span>
              <span className="resource-label">Arcane Ward</span>
            </div>
            <div className="ward-display">
              <div className="ward-bar-container">
                <div 
                  className="ward-bar-fill"
                  style={{ width: `${(arcaneWard.current / arcaneWard.max) * 100}%` }}
                />
                <span className="ward-text">{arcaneWard.current}/{arcaneWard.max}</span>
              </div>
              <div className="ward-info">
                <span className="recharge-info">Recharges when casting Abjuration</span>
              </div>
            </div>
          </div>
          
          {level >= 6 && (
            <div className={`wizard-resource subclass-section abjurer ${projectedWardCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">🔰</span>
                <span className="resource-label">Projected Ward</span>
                <span className="action-badge">Reaction</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Protect ally within 30ft with ward HP</span>
              </div>
              <button 
                className="ability-btn"
                onClick={() => onProjectedWard?.()}
                disabled={!projectedWardCheck.canUse}
                title={projectedWardCheck.canUse ? 'Use Projected Ward' : projectedWardCheck.reason}
              >
                <span className="btn-icon">🔰</span>
                <span className="btn-text">Protect Ally</span>
              </button>
            </div>
          )}
          
          {spellResistanceActive && (
            <div className="wizard-resource subclass-section abjurer passive">
              <div className="resource-header">
                <span className="resource-icon">✨</span>
                <span className="resource-label">Spell Resistance</span>
                <span className="passive-badge">Passive</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Advantage on saves vs spells, resistance to spell damage</span>
              </div>
            </div>
          )}
        </>
      )}
      
      {/* DIVINER */}
      {subclass === 'diviner' && (
        <>
          <div className="wizard-resource subclass-section diviner">
            <div className="resource-header">
              <span className="resource-icon">👁️</span>
              <span className="resource-label">Portent</span>
              <span className="count-badge">{portentDice.length} dice</span>
            </div>
            <div className="portent-display">
              {portentDice.length > 0 ? (
                <div className="portent-dice-row">
                  {portentDice.map((value, index) => (
                    <button 
                      key={index}
                      className={`portent-die ${value <= 5 ? 'low' : value >= 16 ? 'high' : 'mid'}`}
                      onClick={() => onUsePortent?.(index, value)}
                      title={`Use ${value} to replace any d20 roll`}
                    >
                      <span className="die-value">{value}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="portent-empty">All portent dice used</div>
              )}
              <div className="portent-info">
                <span className="effect-info">Replace any d20 roll before it's rolled</span>
              </div>
            </div>
          </div>
          
          {level >= 10 && (
            <div className={`wizard-resource subclass-section diviner ${thirdEyeCheck.canUse || thirdEyeCheck.activeEye ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">👁️‍🗨️</span>
                <span className="resource-label">The Third Eye</span>
                {thirdEyeCheck.activeEye && (
                  <span className="active-badge">{THIRD_EYE_OPTIONS[thirdEyeCheck.activeEye]?.name}</span>
                )}
              </div>
              {!thirdEyeCheck.activeEye && thirdEyeCheck.canUse && (
                <div className="third-eye-options">
                  {Object.values(THIRD_EYE_OPTIONS).map(option => (
                    <button 
                      key={option.id}
                      className="third-eye-btn"
                      onClick={() => onThirdEye?.(option.id)}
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
        </>
      )}
      
      {/* EVOKER */}
      {subclass === 'evoker' && (
        <>
          <div className="wizard-resource subclass-section evoker passive">
            <div className="resource-header">
              <span className="resource-icon">🎯</span>
              <span className="resource-label">Sculpt Spells</span>
              <span className="passive-badge">Passive</span>
            </div>
            <div className="ability-info">
              <span className="effect-info">Protect 1+spell level allies from AoE</span>
            </div>
          </div>
          
          {potentCantripActive && (
            <div className="wizard-resource subclass-section evoker passive">
              <div className="resource-header">
                <span className="resource-icon">⚡</span>
                <span className="resource-label">Potent Cantrip</span>
                <span className="passive-badge">Passive</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Cantrips deal half damage on save</span>
              </div>
            </div>
          )}
          
          {empoweredBonus > 0 && (
            <div className="wizard-resource subclass-section evoker passive">
              <div className="resource-header">
                <span className="resource-icon">💪</span>
                <span className="resource-label">Empowered Evocation</span>
                <span className="bonus-badge">+{empoweredBonus}</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Add INT to evocation damage</span>
              </div>
            </div>
          )}
          
          {level >= 14 && (
            <div className={`wizard-resource subclass-section evoker ${overchannelCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">💥</span>
                <span className="resource-label">Overchannel</span>
                {overchannelCheck.useCount > 0 && (
                  <span className="warning-badge">⚠️ {overchannelCheck.useCount}x used</span>
                )}
              </div>
              <div className="ability-info">
                <span className="effect-info">Maximize L5- evocation damage</span>
                {overchannelCheck.useCount > 0 && (
                  <span className="damage-warning">Next use: {overchannelCheck.selfDamage} necrotic damage</span>
                )}
              </div>
              {isTurn && (
                <button 
                  className={`ability-btn ${overchannelCheck.useCount > 0 ? 'dangerous' : ''}`}
                  onClick={() => onOverchannel?.()}
                  disabled={!overchannelCheck.canUse}
                  title={overchannelCheck.canUse ? 'Use Overchannel' : overchannelCheck.reason}
                >
                  <span className="btn-icon">💥</span>
                  <span className="btn-text">{overchannelCheck.useCount > 0 ? 'Overchannel!' : 'Overchannel'}</span>
                </button>
              )}
            </div>
          )}
        </>
      )}
      
      {/* ILLUSIONIST */}
      {subclass === 'illusionist' && (
        <>
          <div className="wizard-resource subclass-section illusionist passive">
            <div className="resource-header">
              <span className="resource-icon">🎭</span>
              <span className="resource-label">Improved Minor Illusion</span>
              <span className="passive-badge">Passive</span>
            </div>
            <div className="ability-info">
              <span className="effect-info">Create sound + image simultaneously</span>
            </div>
          </div>
          
          {level >= 6 && (
            <div className={`wizard-resource subclass-section illusionist ${malleableCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">🔄</span>
                <span className="resource-label">Malleable Illusions</span>
                <span className="action-badge">Action</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Change active illusion's nature</span>
              </div>
              {isTurn && (
                <button 
                  className="ability-btn"
                  onClick={() => onMalleableIllusions?.()}
                  disabled={!malleableCheck.canUse}
                  title={malleableCheck.canUse ? 'Modify Illusion' : malleableCheck.reason}
                >
                  <span className="btn-icon">🔄</span>
                  <span className="btn-text">Modify</span>
                </button>
              )}
            </div>
          )}
          
          {level >= 10 && (
            <div className={`wizard-resource subclass-section illusionist ${illusorySelfCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">👤</span>
                <span className="resource-label">Illusory Self</span>
                <span className="action-badge">Reaction</span>
                <span className="uses-badge">{illusorySelfCheck.canUse ? '1' : '0'}/1</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Cause attack to miss you</span>
                <span className="timing">1/Short Rest</span>
              </div>
            </div>
          )}
          
          {level >= 14 && (
            <div className={`wizard-resource subclass-section illusionist ${illusoryRealityCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">✨</span>
                <span className="resource-label">Illusory Reality</span>
                <span className="action-badge">Bonus</span>
              </div>
              <div className="ability-info">
                <span className="effect-info">Make one illusion object real for 1 min</span>
              </div>
              {isTurn && (
                <button 
                  className="ability-btn"
                  onClick={() => onIllusoryReality?.()}
                  disabled={!illusoryRealityCheck.canUse}
                  title={illusoryRealityCheck.canUse ? 'Make Real' : illusoryRealityCheck.reason}
                >
                  <span className="btn-icon">✨</span>
                  <span className="btn-text">Make Real</span>
                </button>
              )}
            </div>
          )}
        </>
      )}
      
      {/* High Level Features */}
      {level >= 18 && (spellMastery.level1 || spellMastery.level2) && (
        <div className="wizard-resource high-level-section">
          <div className="resource-header">
            <span className="resource-icon">⭐</span>
            <span className="resource-label">Spell Mastery</span>
            <span className="passive-badge">At-Will</span>
          </div>
          <div className="mastery-spells">
            {spellMastery.level1 && (
              <span className="mastery-spell">L1: {spellMastery.level1}</span>
            )}
            {spellMastery.level2 && (
              <span className="mastery-spell">L2: {spellMastery.level2}</span>
            )}
          </div>
        </div>
      )}
      
      {level >= 20 && (signatureSpells.spell1 || signatureSpells.spell2) && (
        <div className="wizard-resource high-level-section">
          <div className="resource-header">
            <span className="resource-icon">📜</span>
            <span className="resource-label">Signature Spells</span>
            <span className="uses-badge">1/SR each</span>
          </div>
          <div className="signature-spells">
            {signatureSpells.spell1 && (
              <span className={`signature-spell ${signatureSpells.spell1.used ? 'used' : 'available'}`}>
                {signatureSpells.spell1.id} {signatureSpells.spell1.used ? '✓' : '○'}
              </span>
            )}
            {signatureSpells.spell2 && (
              <span className={`signature-spell ${signatureSpells.spell2.used ? 'used' : 'available'}`}>
                {signatureSpells.spell2.id} {signatureSpells.spell2.used ? '✓' : '○'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WizardResourceDisplay;
