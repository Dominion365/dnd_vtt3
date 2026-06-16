/**
 * BardResourceDisplay.jsx
 * Displays Bard's combat resources in the HUD:
 * - Bardic Inspiration dice pool
 * - Inspiration die size indicator
 * - Uses counter
 * - Give Inspiration button
 * - Font of Inspiration (L5+)
 * - Countercharm reaction (L7+)
 * - Subclass-specific abilities
 * - Inspired Allies tracker
 */

import React, { useState } from 'react';
import { 
  getBardLevel,
  getBardicInspirationDie,
  getBardicInspirationUses,
  hasBardicInspiration,
  canGiveBardicInspiration,
  hasFontOfInspiration,
  canUseFontOfInspiration,
  hasCountercharm,
  canUseCountercharm,
  getSubclass,
  canUseCuttingWords,
  canUseMantleOfInspiration,
  canUseMantleOfMajesty,
  canUseDancingSteps,
  canUseLeadingEvasion,
  hasExtraAttack,
  canUseBattleMagic,
  canUsePeerlessSkill,
  canUseUnbreakableMajesty,
  getInspiredAllies,
  getBardSpellDC,
  BARD_SUBCLASSES
} from '../../../utils/bardUtils.js';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../../models/PlayerCharacter.js';
import './BardResourceDisplay.css';

const BardResourceDisplay = ({ 
  character, 
  allCharacters,
  onGiveInspiration,
  onFontOfInspiration,
  onCountercharm,
  onCuttingWords,
  onMantleOfInspiration,
  onMantleOfMajesty,
  onDancingSteps,
  onLeadingEvasion,
  onBattleMagic,
  onPeerlessSkill,
  onUnbreakableMajesty,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  const [showInspiredAllies, setShowInspiredAllies] = useState(false);
  const [showFontConvert, setShowFontConvert] = useState(false);
  
  // Only show for Bards
  if (!character || (character.class !== 'Bard' && character.class !== 'bard')) return null;
  
  const level = getBardLevel(character);
  const subclass = getSubclass(character);
  const subclassData = BARD_SUBCLASSES[subclass];
  
  // Get CHA modifier
  const chaScore = getTotalAbilityScore(character.abilityScores?.charisma) || 10;
  const chaMod = calculateAbilityModifier(chaScore);
  
  // Get Bardic Inspiration
  const maxUses = getBardicInspirationUses(character);
  const die = getBardicInspirationDie(level);
  const bardicInspiration = character.bardicInspiration || character.classResources?.bardicInspiration || {
    die,
    uses: { max: maxUses, current: maxUses }
  };
  
  // Get Spell DC
  const spellDC = getBardSpellDC(character);
  
  // Get canUse checks
  const giveInspirationCheck = canGiveBardicInspiration(character, turnState);
  const fontCheck = canUseFontOfInspiration(character);
  const countercharmCheck = canUseCountercharm(character, turnState);
  
  // Subclass-specific checks
  const cuttingWordsCheck = canUseCuttingWords(character, turnState);
  const mantleOfInspirationCheck = canUseMantleOfInspiration(character, turnState);
  const mantleOfMajestyCheck = canUseMantleOfMajesty(character, turnState);
  const dancingStepsCheck = canUseDancingSteps(character, turnState);
  const leadingEvasionCheck = canUseLeadingEvasion(character, turnState);
  const battleMagicCheck = canUseBattleMagic(character, turnState);
  const peerlessSkillCheck = canUsePeerlessSkill(character);
  const unbreakableMajestyCheck = canUseUnbreakableMajesty(character, turnState);
  
  // Get inspired allies
  const inspiredAllies = getInspiredAllies(character, allCharacters);
  
  // Get subclass color
  const subclassColor = subclassData?.color || '#9b59b6';
  
  // Check Mantle of Majesty active state
  const mantleOfMajestyActive = character.glamour?.mantleOfMajesty?.active || 
    character.classResources?.glamour?.mantleOfMajesty?.active;
  
  // Check Unbreakable Majesty active state
  const unbreakableMajestyActive = character.glamour?.unbreakableMajesty?.active ||
    character.classResources?.glamour?.unbreakableMajesty?.active;
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className={`bard-resources-compact subclass-${subclass || 'default'}`}>
        {/* Bardic Inspiration */}
        <div 
          className={`resource-compact-btn bardic-inspiration ${bardicInspiration.uses.current > 0 ? 'available' : 'empty'}`}
          onClick={() => inspiredAllies.length > 0 && setShowInspiredAllies(!showInspiredAllies)}
          title={`Bardic Inspiration (${bardicInspiration.die}): ${bardicInspiration.uses.current}/${bardicInspiration.uses.max}`}
        >
          <span className="resource-icon">🎵</span>
          <span className="resource-count">{bardicInspiration.uses.current}/{bardicInspiration.uses.max}</span>
          <span className="die-size">{bardicInspiration.die}</span>
        </div>
        
        {/* Give Inspiration Button */}
        <button 
          className={`resource-compact-btn give-inspiration ${giveInspirationCheck.canUse ? 'available' : 'unavailable'}`}
          onClick={() => giveInspirationCheck.canUse && isTurn && onGiveInspiration?.()}
          disabled={!giveInspirationCheck.canUse || !isTurn}
          title={giveInspirationCheck.canUse 
            ? 'Give Bardic Inspiration to an ally (Bonus Action)'
            : `Give Inspiration: ${giveInspirationCheck.reason}`
          }
        >
          <span className="resource-icon">🎁</span>
        </button>
        
        {/* Font of Inspiration (Level 5+) */}
        {level >= 5 && (
          <button 
            className={`resource-compact-btn font-of-inspiration ${fontCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => setShowFontConvert(!showFontConvert)}
            title={fontCheck.canUse 
              ? 'Font of Inspiration: Spend spell slot to regain 1 use'
              : `Font of Inspiration: ${fontCheck.reason}`
            }
          >
            <span className="resource-icon">🔄</span>
          </button>
        )}
        
        {/* Countercharm (Level 7+) */}
        {level >= 7 && (
          <button 
            className={`resource-compact-btn countercharm ${countercharmCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => countercharmCheck.canUse && onCountercharm?.()}
            disabled={!countercharmCheck.canUse}
            title={countercharmCheck.canUse 
              ? 'Countercharm: Ally rerolls charm/frighten save with Advantage (Reaction)'
              : `Countercharm: ${countercharmCheck.reason}`
            }
          >
            <span className="resource-icon">🎼</span>
          </button>
        )}
        
        {/* Dance: Dancing Steps */}
        {subclass === 'dance' && (
          <button 
            className={`resource-compact-btn dancing-steps ${dancingStepsCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => dancingStepsCheck.canUse && isTurn && onDancingSteps?.()}
            disabled={!dancingStepsCheck.canUse || !isTurn}
            title={dancingStepsCheck.canUse 
              ? 'Dancing Steps: Ally moves half speed without OA (Bonus Action)'
              : `Dancing Steps: ${dancingStepsCheck.reason}`
            }
          >
            <span className="resource-icon">💃</span>
          </button>
        )}
        
        {/* Dance: Leading Evasion (Level 6+) */}
        {subclass === 'dance' && level >= 6 && (
          <button 
            className={`resource-compact-btn leading-evasion ${leadingEvasionCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => leadingEvasionCheck.canUse && isTurn && onLeadingEvasion?.()}
            disabled={!leadingEvasionCheck.canUse || !isTurn}
            title={leadingEvasionCheck.canUse 
              ? 'Leading Evasion: Dodge + ally Disengage (Bonus Action)'
              : `Leading Evasion: ${leadingEvasionCheck.reason}`
            }
          >
            <span className="resource-icon">🩰</span>
          </button>
        )}
        
        {/* Glamour: Mantle of Inspiration */}
        {subclass === 'glamour' && (
          <button 
            className={`resource-compact-btn mantle-inspiration ${mantleOfInspirationCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => mantleOfInspirationCheck.canUse && isTurn && onMantleOfInspiration?.()}
            disabled={!mantleOfInspirationCheck.canUse || !isTurn}
            title={mantleOfInspirationCheck.canUse 
              ? `Mantle of Inspiration: Up to ${Math.max(1, chaMod)} allies gain ${level * 2} temp HP + move (Bonus Action)`
              : `Mantle of Inspiration: ${mantleOfInspirationCheck.reason}`
            }
          >
            <span className="resource-icon">👑</span>
          </button>
        )}
        
        {/* Glamour: Mantle of Majesty (Level 6+) */}
        {subclass === 'glamour' && level >= 6 && (
          <button 
            className={`resource-compact-btn mantle-majesty ${mantleOfMajestyActive ? 'active' : ''} ${mantleOfMajestyCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => mantleOfMajestyCheck.canUse && isTurn && onMantleOfMajesty?.()}
            disabled={!mantleOfMajestyCheck.canUse || !isTurn}
            title={mantleOfMajestyActive 
              ? 'Mantle of Majesty: Active! Cast Command as bonus action'
              : mantleOfMajestyCheck.canUse 
                ? 'Mantle of Majesty: Command as bonus action for 1 min (1/LR)'
                : `Mantle of Majesty: ${mantleOfMajestyCheck.reason}`
            }
          >
            <span className="resource-icon">{mantleOfMajestyActive ? '✨' : '👸'}</span>
          </button>
        )}
        
        {/* Glamour: Unbreakable Majesty (Level 14+) */}
        {subclass === 'glamour' && level >= 14 && (
          <button 
            className={`resource-compact-btn unbreakable-majesty ${unbreakableMajestyActive ? 'active' : ''} ${unbreakableMajestyCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => unbreakableMajestyCheck.canUse && isTurn && onUnbreakableMajesty?.()}
            disabled={!unbreakableMajestyCheck.canUse || !isTurn}
            title={unbreakableMajestyActive 
              ? 'Unbreakable Majesty: Active! Attacks have disadvantage'
              : unbreakableMajestyCheck.canUse 
                ? 'Unbreakable Majesty: Attacks have disadvantage for 1 min (1/SR)'
                : `Unbreakable Majesty: ${unbreakableMajestyCheck.reason}`
            }
          >
            <span className="resource-icon">{unbreakableMajestyActive ? '💫' : '💎'}</span>
          </button>
        )}
        
        {/* Lore: Cutting Words */}
        {subclass === 'lore' && (
          <button 
            className={`resource-compact-btn cutting-words ${cuttingWordsCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => cuttingWordsCheck.canUse && onCuttingWords?.()}
            disabled={!cuttingWordsCheck.canUse}
            title={cuttingWordsCheck.canUse 
              ? `Cutting Words: Subtract ${die} from enemy roll (Reaction)`
              : `Cutting Words: ${cuttingWordsCheck.reason}`
            }
          >
            <span className="resource-icon">📜</span>
          </button>
        )}
        
        {/* Lore: Peerless Skill (Level 14+) */}
        {subclass === 'lore' && level >= 14 && (
          <button 
            className={`resource-compact-btn peerless-skill ${peerlessSkillCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => peerlessSkillCheck.canUse && onPeerlessSkill?.()}
            disabled={!peerlessSkillCheck.canUse}
            title={peerlessSkillCheck.canUse 
              ? `Peerless Skill: Add ${die} to own ability check`
              : `Peerless Skill: ${peerlessSkillCheck.reason}`
            }
          >
            <span className="resource-icon">🎓</span>
          </button>
        )}
        
        {/* Valor: Extra Attack indicator (Level 6+) */}
        {subclass === 'valor' && level >= 6 && (
          <div 
            className="resource-compact-btn extra-attack passive"
            title="Extra Attack: Attack twice per Attack action"
          >
            <span className="resource-icon">⚔️</span>
            <span className="resource-count">x2</span>
          </div>
        )}
        
        {/* Valor: Battle Magic (Level 14+) */}
        {subclass === 'valor' && level >= 14 && (
          <button 
            className={`resource-compact-btn battle-magic ${battleMagicCheck.canUse ? 'available' : 'unavailable'}`}
            onClick={() => battleMagicCheck.canUse && isTurn && onBattleMagic?.()}
            disabled={!battleMagicCheck.canUse || !isTurn}
            title={battleMagicCheck.canUse 
              ? 'Battle Magic: Bonus action weapon attack after casting'
              : `Battle Magic: ${battleMagicCheck.reason}`
            }
          >
            <span className="resource-icon">🗡️✨</span>
          </button>
        )}
        
        {/* Inspired Allies indicator */}
        {inspiredAllies.length > 0 && (
          <button 
            className="resource-compact-btn inspired-allies-toggle"
            onClick={() => setShowInspiredAllies(!showInspiredAllies)}
            title={`${inspiredAllies.length} ally(s) have inspiration`}
          >
            <span className="resource-icon">👥</span>
            <span className="resource-count">{inspiredAllies.length}</span>
          </button>
        )}
        
        {/* Inspired Allies Dropdown */}
        {showInspiredAllies && inspiredAllies.length > 0 && (
          <div className="inspired-allies-dropdown">
            <div className="dropdown-header">Inspired Allies</div>
            {inspiredAllies.map(ally => (
              <div key={ally.id} className="inspired-ally-item">
                <span className="ally-name">{ally.name}</span>
                <span className="ally-die">{ally.die}</span>
              </div>
            ))}
          </div>
        )}
        
        {/* Font Conversion Dropdown */}
        {showFontConvert && level >= 5 && (
          <div className="font-conversion-dropdown">
            <div className="dropdown-header">Spend Slot → Inspiration</div>
            {[1, 2, 3, 4, 5].map(slotLevel => {
              const spellSlots = character.spellSlots || character.spellcasting?.slots || {};
              const slotKey = `level${slotLevel}`;
              const currentSlots = spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0;
              const hasSlot = currentSlots > 0;
              return (
                <button 
                  key={slotLevel}
                  className={`conversion-btn ${hasSlot ? 'available' : 'unavailable'}`}
                  onClick={() => hasSlot && onFontOfInspiration?.(slotLevel)}
                  disabled={!hasSlot}
                  title={`Spend ${slotLevel}${getOrdinal(slotLevel)} level slot to regain 1 Bardic Inspiration`}
                >
                  L{slotLevel} ({currentSlots})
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
      className={`bard-resource-display subclass-${subclass || 'default'}`}
      style={{ '--subclass-color': subclassColor }}
    >
      {/* Bardic Inspiration Section */}
      <div className="bard-resource bardic-inspiration-section">
        <div className="resource-header">
          <span className="resource-icon">🎵</span>
          <span className="resource-label">Bardic Inspiration</span>
          <span className="die-badge">{bardicInspiration.die}</span>
          <span className="uses-count">{bardicInspiration.uses.current}/{bardicInspiration.uses.max}</span>
        </div>
        <div className="inspiration-bar-container">
          <div 
            className="inspiration-bar-fill"
            style={{ width: `${(bardicInspiration.uses.current / bardicInspiration.uses.max) * 100}%` }}
          />
          {Array.from({ length: bardicInspiration.uses.max }, (_, i) => (
            <div 
              key={i} 
              className={`inspiration-pip ${i < bardicInspiration.uses.current ? 'filled' : 'empty'}`}
            />
          ))}
        </div>
        <div className="inspiration-info">
          <span className="spell-dc">DC {spellDC}</span>
          <span className="reset-info">{level >= 5 ? 'Short Rest' : 'Long Rest'}</span>
        </div>
        {isTurn && (
          <button 
            className="give-inspiration-btn"
            onClick={() => onGiveInspiration?.()}
            disabled={!giveInspirationCheck.canUse}
            title={giveInspirationCheck.canUse ? 'Give Bardic Inspiration to an ally' : giveInspirationCheck.reason}
          >
            <span className="btn-icon">🎁</span>
            <span className="btn-text">Give Inspiration</span>
          </button>
        )}
      </div>
      
      {/* Inspired Allies Section */}
      {inspiredAllies.length > 0 && (
        <div className="bard-resource inspired-allies-section">
          <div 
            className="resource-header clickable"
            onClick={() => setShowInspiredAllies(!showInspiredAllies)}
          >
            <span className="resource-icon">👥</span>
            <span className="resource-label">Inspired Allies</span>
            <span className="count-badge">{inspiredAllies.length}</span>
            <span className="expand-icon">{showInspiredAllies ? '▼' : '▶'}</span>
          </div>
          {showInspiredAllies && (
            <div className="inspired-allies-list">
              {inspiredAllies.map(ally => (
                <div key={ally.id} className="inspired-ally">
                  <span className="ally-name">{ally.name}</span>
                  <span className="ally-die">{ally.die}</span>
                  {ally.expiresAt && (
                    <span className="expire-timer">
                      {Math.max(0, Math.floor((ally.expiresAt - Date.now()) / 60000))}m
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Font of Inspiration Section (Level 5+) */}
      {level >= 5 && (
        <div className={`bard-resource font-of-inspiration-section ${fontCheck.canUse ? 'available' : 'unavailable'}`}>
          <div 
            className="resource-header clickable"
            onClick={() => setShowFontConvert(!showFontConvert)}
          >
            <span className="resource-icon">🔄</span>
            <span className="resource-label">Font of Inspiration</span>
            <span className="expand-icon">{showFontConvert ? '▼' : '▶'}</span>
          </div>
          <div className="font-info">
            <span className="effect-info">Spend spell slot → Regain 1 use</span>
          </div>
          {showFontConvert && (
            <div className="font-conversion-panel">
              {[1, 2, 3, 4, 5].map(slotLevel => {
                const spellSlots = character.spellSlots || character.spellcasting?.slots || {};
                const slotKey = `level${slotLevel}`;
                const currentSlots = spellSlots[slotKey]?.current ?? spellSlots[slotKey] ?? 0;
                const hasSlot = currentSlots > 0;
                return (
                  <button 
                    key={slotLevel}
                    className={`convert-btn ${hasSlot ? 'available' : 'unavailable'}`}
                    onClick={() => hasSlot && onFontOfInspiration?.(slotLevel)}
                    disabled={!hasSlot}
                  >
                    <span className="slot-level">L{slotLevel}</span>
                    <span className="slot-count">({currentSlots})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      
      {/* Countercharm Section (Level 7+) */}
      {level >= 7 && (
        <div className={`bard-resource countercharm-section ${countercharmCheck.canUse ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🎼</span>
            <span className="resource-label">Countercharm</span>
            <span className="action-badge">Reaction</span>
          </div>
          <div className="countercharm-info">
            <span className="effect-info">Ally rerolls charm/frighten save with Advantage</span>
          </div>
        </div>
      )}
      
      {/* Subclass-Specific Sections */}
      
      {/* Dance Subclass */}
      {subclass === 'dance' && (
        <>
          <div className={`bard-resource subclass-section dance ${dancingStepsCheck.canUse ? 'available' : 'unavailable'}`}>
            <div className="resource-header">
              <span className="resource-icon">💃</span>
              <span className="resource-label">Dancing Steps</span>
              <span className="action-badge">Bonus</span>
            </div>
            <div className="dance-info">
              <span className="effect-info">Ally moves half speed without OA</span>
            </div>
            {isTurn && (
              <button 
                className="subclass-btn"
                onClick={() => onDancingSteps?.()}
                disabled={!dancingStepsCheck.canUse}
                title={dancingStepsCheck.canUse ? 'Use Dancing Steps' : dancingStepsCheck.reason}
              >
                <span className="btn-icon">💃</span>
                <span className="btn-text">Dancing Steps</span>
              </button>
            )}
          </div>
          
          {level >= 6 && (
            <div className={`bard-resource subclass-section dance ${leadingEvasionCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">🩰</span>
                <span className="resource-label">Leading Evasion</span>
                <span className="uses-badge">{leadingEvasionCheck.canUse ? '1' : '0'}/1</span>
              </div>
              <div className="dance-info">
                <span className="effect-info">Dodge + ally Disengage</span>
                <span className="reset-info">Short Rest</span>
              </div>
              {isTurn && (
                <button 
                  className="subclass-btn"
                  onClick={() => onLeadingEvasion?.()}
                  disabled={!leadingEvasionCheck.canUse}
                  title={leadingEvasionCheck.canUse ? 'Use Leading Evasion' : leadingEvasionCheck.reason}
                >
                  <span className="btn-icon">🩰</span>
                  <span className="btn-text">Lead Evasion</span>
                </button>
              )}
            </div>
          )}
        </>
      )}
      
      {/* Glamour Subclass */}
      {subclass === 'glamour' && (
        <>
          <div className={`bard-resource subclass-section glamour ${mantleOfInspirationCheck.canUse ? 'available' : 'unavailable'}`}>
            <div className="resource-header">
              <span className="resource-icon">👑</span>
              <span className="resource-label">Mantle of Inspiration</span>
              <span className="action-badge">Bonus</span>
            </div>
            <div className="glamour-info">
              <span className="effect-info">Up to {Math.max(1, chaMod)} allies gain {level * 2} temp HP + move</span>
              <span className="cost-info">Uses Bardic Inspiration</span>
            </div>
            {isTurn && (
              <button 
                className="subclass-btn"
                onClick={() => onMantleOfInspiration?.()}
                disabled={!mantleOfInspirationCheck.canUse}
                title={mantleOfInspirationCheck.canUse ? 'Use Mantle of Inspiration' : mantleOfInspirationCheck.reason}
              >
                <span className="btn-icon">👑</span>
                <span className="btn-text">Inspire</span>
              </button>
            )}
          </div>
          
          {level >= 6 && (
            <div className={`bard-resource subclass-section glamour ${mantleOfMajestyActive ? 'active' : ''} ${mantleOfMajestyCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">{mantleOfMajestyActive ? '✨' : '👸'}</span>
                <span className="resource-label">Mantle of Majesty</span>
                <span className="uses-badge">{mantleOfMajestyCheck.canUse || mantleOfMajestyActive ? '1' : '0'}/1</span>
              </div>
              <div className="glamour-info">
                {mantleOfMajestyActive ? (
                  <span className="active-effect">Active! Cast Command as bonus action</span>
                ) : (
                  <>
                    <span className="effect-info">Command as bonus for 1 minute</span>
                    <span className="reset-info">Long Rest</span>
                  </>
                )}
              </div>
              {isTurn && !mantleOfMajestyActive && (
                <button 
                  className="subclass-btn"
                  onClick={() => onMantleOfMajesty?.()}
                  disabled={!mantleOfMajestyCheck.canUse}
                  title={mantleOfMajestyCheck.canUse ? 'Activate Mantle of Majesty' : mantleOfMajestyCheck.reason}
                >
                  <span className="btn-icon">👸</span>
                  <span className="btn-text">Majesty</span>
                </button>
              )}
            </div>
          )}
          
          {level >= 14 && (
            <div className={`bard-resource subclass-section glamour ${unbreakableMajestyActive ? 'active' : ''} ${unbreakableMajestyCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">{unbreakableMajestyActive ? '💫' : '💎'}</span>
                <span className="resource-label">Unbreakable Majesty</span>
                <span className="uses-badge">{unbreakableMajestyCheck.canUse || unbreakableMajestyActive ? '1' : '0'}/1</span>
              </div>
              <div className="glamour-info">
                {unbreakableMajestyActive ? (
                  <span className="active-effect">Active! Attacks have disadvantage</span>
                ) : (
                  <>
                    <span className="effect-info">Attacks have disadvantage for 1 min</span>
                    <span className="reset-info">Short Rest</span>
                  </>
                )}
              </div>
              {isTurn && !unbreakableMajestyActive && (
                <button 
                  className="subclass-btn"
                  onClick={() => onUnbreakableMajesty?.()}
                  disabled={!unbreakableMajestyCheck.canUse}
                  title={unbreakableMajestyCheck.canUse ? 'Activate Unbreakable Majesty' : unbreakableMajestyCheck.reason}
                >
                  <span className="btn-icon">💎</span>
                  <span className="btn-text">Unbreakable</span>
                </button>
              )}
            </div>
          )}
        </>
      )}
      
      {/* Lore Subclass */}
      {subclass === 'lore' && (
        <>
          <div className={`bard-resource subclass-section lore ${cuttingWordsCheck.canUse ? 'available' : 'unavailable'}`}>
            <div className="resource-header">
              <span className="resource-icon">📜</span>
              <span className="resource-label">Cutting Words</span>
              <span className="action-badge">Reaction</span>
            </div>
            <div className="lore-info">
              <span className="effect-info">Subtract {die} from enemy roll</span>
              <span className="cost-info">Uses Bardic Inspiration</span>
            </div>
          </div>
          
          {level >= 14 && (
            <div className={`bard-resource subclass-section lore ${peerlessSkillCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">🎓</span>
                <span className="resource-label">Peerless Skill</span>
                <span className="passive-badge">Passive</span>
              </div>
              <div className="lore-info">
                <span className="effect-info">Add {die} to own ability check</span>
                <span className="cost-info">Uses Bardic Inspiration</span>
              </div>
            </div>
          )}
        </>
      )}
      
      {/* Valor Subclass */}
      {subclass === 'valor' && (
        <>
          <div className="bard-resource subclass-section valor passive">
            <div className="resource-header">
              <span className="resource-icon">⚔️</span>
              <span className="resource-label">Combat Inspiration</span>
              <span className="passive-badge">Passive</span>
            </div>
            <div className="valor-info">
              <span className="effect-info">Ally adds {die} to damage or AC</span>
            </div>
          </div>
          
          {level >= 6 && (
            <div className="bard-resource subclass-section valor passive">
              <div className="resource-header">
                <span className="resource-icon">⚔️⚔️</span>
                <span className="resource-label">Extra Attack</span>
                <span className="passive-badge">Passive</span>
              </div>
              <div className="valor-info">
                <span className="effect-info">Attack twice per Attack action</span>
              </div>
            </div>
          )}
          
          {level >= 14 && (
            <div className={`bard-resource subclass-section valor ${battleMagicCheck.canUse ? 'available' : 'unavailable'}`}>
              <div className="resource-header">
                <span className="resource-icon">🗡️✨</span>
                <span className="resource-label">Battle Magic</span>
                <span className="action-badge">Bonus</span>
              </div>
              <div className="valor-info">
                <span className="effect-info">Bonus action attack after spell</span>
              </div>
              {isTurn && (
                <button 
                  className="subclass-btn"
                  onClick={() => onBattleMagic?.()}
                  disabled={!battleMagicCheck.canUse}
                  title={battleMagicCheck.canUse ? 'Use Battle Magic' : battleMagicCheck.reason}
                >
                  <span className="btn-icon">🗡️</span>
                  <span className="btn-text">Battle Magic</span>
                </button>
              )}
            </div>
          )}
        </>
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

export default BardResourceDisplay;
