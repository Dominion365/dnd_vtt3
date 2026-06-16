/**
 * RangerResourceDisplay.jsx
 * Displays Ranger's resources in the HUD:
 * - Hunter's Mark status and uses (Favored Enemy)
 * - Tireless uses (Level 10+)
 * - Nature's Veil uses (Level 14+)
 * - Beast Companion status (Beast Master)
 * - Subclass-specific indicators
 */

import React from 'react';
import { 
  getHuntersMarkUses,
  getHuntersMarkDamageDie,
  hasUnlimitedHuntersMark,
  getRangerSaveDC,
  getWisdomModifier,
  hasTireless,
  getTirelessUses,
  hasNaturesVeil,
  getNaturesVeilUses,
  hasRoving,
  hasRelentlessHunter,
  hasPreciseHunter,
  hasFeralSenses,
  isBeastMaster,
  getBeastCompanionStats,
  isGloomStalker,
  getDreadAmbusherDetails,
  hasStalkersFlurry,
  hasShadowyDodge,
  isHunter,
  getHuntersPreyChoice,
  getDefensiveTacticsChoice,
  isFeyWanderer,
  getDreadfulStrikesDetails,
  hasBeguilingTwist,
  hasMistyWanderer
} from '../../../utils/rangerUtils.js';
import './RangerResourceDisplay.css';

const RangerResourceDisplay = ({ 
  character, 
  onCastHuntersMark,
  onMoveHuntersMark,
  onEndHuntersMark,
  onUseTireless,
  onNaturesVeil,
  onSummonCompanion,
  onCommandCompanion,
  onDismissCompanion,
  onMistyWanderer,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Rangers
  if (!character || character.class !== 'Ranger') return null;
  
  const level = character.level || 1;
  
  // Get Hunter's Mark / Favored Enemy info
  const maxHuntersMarkUses = getHuntersMarkUses(level);
  const isUnlimited = hasUnlimitedHuntersMark(level);
  const damageDie = getHuntersMarkDamageDie(level);
  const favoredEnemy = character.favoredEnemy || { 
    uses: { max: maxHuntersMarkUses === -1 ? 999 : maxHuntersMarkUses, current: maxHuntersMarkUses === -1 ? 999 : maxHuntersMarkUses } 
  };
  const currentHMUses = favoredEnemy.uses?.current ?? (isUnlimited ? 999 : maxHuntersMarkUses);
  const huntersMark = character.huntersMark || { active: false };
  
  // Get Tireless info (Level 10+)
  const canUseTireless = hasTireless(level);
  const tireless = character.tireless || { uses: { max: getTirelessUses(character), current: getTirelessUses(character) } };
  const tirelessUses = tireless.uses?.current ?? getTirelessUses(character);
  const tirelessMax = tireless.uses?.max ?? getTirelessUses(character);
  
  // Get Nature's Veil info (Level 14+)
  const canUseNaturesVeil = hasNaturesVeil(level);
  const naturesVeil = character.naturesVeil || { uses: { max: getNaturesVeilUses(character), current: getNaturesVeilUses(character) } };
  const naturesVeilUses = naturesVeil.uses?.current ?? getNaturesVeilUses(character);
  const naturesVeilMax = naturesVeil.uses?.max ?? getNaturesVeilUses(character);
  
  // Get spell save DC and WIS mod
  const saveDC = getRangerSaveDC(character);
  const wisMod = getWisdomModifier(character);
  
  // Subclass detection
  const isBM = isBeastMaster(character);
  const isGS = isGloomStalker(character);
  const isH = isHunter(character);
  const isFW = isFeyWanderer(character);
  
  // Beast Master companion
  const companion = character.companion || { summoned: false };
  const companionStats = getBeastCompanionStats(character);
  
  // Gloom Stalker
  const dreadAmbusher = getDreadAmbusherDetails(character);
  const canStalkersFlurry = hasStalkersFlurry(level);
  const canShadowyDodge = hasShadowyDodge(level);
  
  // Hunter
  const huntersPreyChoice = getHuntersPreyChoice(character);
  const defensiveTactics = getDefensiveTacticsChoice(character);
  
  // Fey Wanderer
  const dreadfulStrikes = getDreadfulStrikesDetails(character);
  const canBeguilingTwist = hasBeguilingTwist(level);
  const canMistyWanderer = hasMistyWanderer(level);
  const mistyWandererUsed = character.mistyWanderer?.usedThisLongRest || false;
  
  // Check availability
  const canCastHuntersMark = (isUnlimited || currentHMUses > 0) && isTurn && !turnState.bonusActionUsed && !huntersMark.active;
  const canMoveHM = huntersMark.active && isTurn && !turnState.bonusActionUsed;
  const canActivateTireless = canUseTireless && tirelessUses > 0 && isTurn && !turnState.actionUsed;
  const canActivateNaturesVeil = canUseNaturesVeil && naturesVeilUses > 0 && isTurn && !turnState.bonusActionUsed;
  const canUseMistyWanderer = canMistyWanderer && !mistyWandererUsed && isTurn && !turnState.bonusActionUsed;
  const canSummon = isBM && !companion.summoned;
  const canCommand = isBM && companion.summoned && !companion.actedThisTurn && isTurn && !turnState.bonusActionUsed;
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className="ranger-resources-compact">
        {/* Hunter's Mark Status */}
        {huntersMark.active ? (
          <div className="hunters-mark-active-compact" title={`Hunter's Mark on ${huntersMark.targetName}`}>
            <span className="resource-icon">🎯</span>
            <span className="mark-target">{huntersMark.targetName?.slice(0, 8) || 'Target'}</span>
            {canMoveHM && (
              <button 
                className="move-mark-btn"
                onClick={() => onMoveHuntersMark?.()}
                title="Move Hunter's Mark (Bonus Action)"
              >
                🔄
              </button>
            )}
          </div>
        ) : (
          <button 
            className={`resource-compact-btn hunters-mark ${canCastHuntersMark ? 'available' : 'unavailable'}`}
            onClick={() => onCastHuntersMark?.()}
            disabled={!canCastHuntersMark}
            title={canCastHuntersMark 
              ? `Hunter's Mark: +1${damageDie} damage (Bonus Action)`
              : `Hunter's Mark: ${isUnlimited ? '∞' : `${currentHMUses}/${maxHuntersMarkUses}`} uses${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
            }
          >
            <span className="resource-icon">🎯</span>
            <span className="resource-count">
              {isUnlimited ? '∞' : `${currentHMUses}/${maxHuntersMarkUses}`}
            </span>
          </button>
        )}
        
        {/* Tireless (Level 10+) */}
        {canUseTireless && (
          <button 
            className={`resource-compact-btn tireless ${canActivateTireless ? 'available' : 'unavailable'}`}
            onClick={() => onUseTireless?.()}
            disabled={!canActivateTireless}
            title={canActivateTireless 
              ? `Tireless: 1d8+${wisMod} temp HP (Magic Action)`
              : `Tireless: ${tirelessUses}/${tirelessMax} uses${turnState.actionUsed ? ' - Action used' : ''}`
            }
          >
            <span className="resource-icon">💪</span>
            <span className="resource-count">{tirelessUses}/{tirelessMax}</span>
          </button>
        )}
        
        {/* Nature's Veil (Level 14+) */}
        {canUseNaturesVeil && (
          <button 
            className={`resource-compact-btn natures-veil ${canActivateNaturesVeil ? 'available' : 'unavailable'}`}
            onClick={() => onNaturesVeil?.()}
            disabled={!canActivateNaturesVeil}
            title={canActivateNaturesVeil 
              ? "Nature's Veil: Invisible until end of next turn (Bonus Action)"
              : `Nature's Veil: ${naturesVeilUses}/${naturesVeilMax} uses${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
            }
          >
            <span className="resource-icon">👻</span>
            <span className="resource-count">{naturesVeilUses}/{naturesVeilMax}</span>
          </button>
        )}
        
        {/* Beast Master Companion */}
        {isBM && companion.summoned && (
          <div className="companion-compact-indicator" title={`Companion HP: ${companion.hp}/${companion.maxHp}`}>
            <span className="resource-icon">🐻</span>
            <span className="companion-hp">{companion.hp}/{companion.maxHp}</span>
            {canCommand && (
              <button 
                className="command-btn"
                onClick={() => onCommandCompanion?.()}
                title="Command Companion (Bonus Action)"
              >
                🐾
              </button>
            )}
          </div>
        )}
        
        {/* Fey Wanderer: Misty Wanderer (Level 15+) */}
        {canMistyWanderer && (
          <button 
            className={`resource-compact-btn misty-wanderer ${canUseMistyWanderer ? 'available' : 'unavailable'}`}
            onClick={() => onMistyWanderer?.()}
            disabled={!canUseMistyWanderer}
            title={canUseMistyWanderer 
              ? "Misty Wanderer: Free Misty Step, can bring ally (Bonus Action)"
              : `Misty Wanderer: ${mistyWandererUsed ? 'Used' : 'Available'}${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
            }
          >
            <span className="resource-icon">🌫️</span>
            <span className="resource-count">{mistyWandererUsed ? '✗' : '✓'}</span>
          </button>
        )}
        
        {/* Passive indicators */}
        {hasRelentlessHunter(level) && (
          <div className="passive-indicator-compact" title="Relentless Hunter: Damage can't break concentration on Hunter's Mark">
            <span className="passive-icon">🛡️</span>
          </div>
        )}
        
        {hasPreciseHunter(level) && (
          <div className="passive-indicator-compact" title="Precise Hunter: Advantage on attacks vs marked target">
            <span className="passive-icon">🎯+</span>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className="ranger-resources-display">
      {/* Spell Save DC indicator */}
      <div className="ranger-save-dc">
        <span className="dc-icon">🎯</span>
        <span className="dc-label">Spell DC</span>
        <span className="dc-value">{saveDC}</span>
      </div>
      
      {/* Hunter's Mark / Favored Enemy */}
      <div className={`ranger-resource hunters-mark ${huntersMark.active ? 'active' : ''}`}>
        <div className="resource-header">
          <span className="resource-icon">🎯</span>
          <span className="resource-label">Hunter's Mark</span>
          <span className="resource-count">
            {isUnlimited ? '∞' : `${currentHMUses}/${maxHuntersMarkUses}`}
          </span>
        </div>
        
        {huntersMark.active ? (
          <div className="hunters-mark-active">
            <div className="mark-target-info">
              <span className="mark-label">Marked:</span>
              <span className="mark-target-name">{huntersMark.targetName}</span>
            </div>
            <div className="mark-damage">
              <span className="damage-label">Bonus damage:</span>
              <span className="damage-dice">+1{damageDie}</span>
            </div>
            {level >= 17 && (
              <div className="precise-hunter-bonus">
                <span className="bonus-icon">⚔️</span>
                <span className="bonus-text">Advantage on attacks</span>
              </div>
            )}
            {isTurn && (
              <div className="mark-actions">
                <button 
                  className="use-button move-mark" 
                  onClick={() => onMoveHuntersMark?.()}
                  disabled={!canMoveHM}
                  title="Move mark to new target (Bonus Action)"
                >
                  🔄 Move Mark
                </button>
                <button 
                  className="use-button end-mark" 
                  onClick={() => onEndHuntersMark?.()}
                  title="End concentration on Hunter's Mark"
                >
                  ✕ End
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="resource-info">
              <span className="info-text">
                {isUnlimited ? 'Unlimited free casts (L13+)' : `Free casts: ${currentHMUses} remaining`}
              </span>
            </div>
            {isTurn && (
              <button 
                className="use-button cast-hunters-mark" 
                onClick={() => onCastHuntersMark?.()}
                disabled={!canCastHuntersMark}
                title="Cast Hunter's Mark (Bonus Action)"
              >
                🎯 Cast Hunter's Mark
              </button>
            )}
          </>
        )}
      </div>
      
      {/* Tireless (Level 10+) */}
      {canUseTireless && (
        <div className={`ranger-resource tireless ${canActivateTireless ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">💪</span>
            <span className="resource-label">Tireless</span>
            <span className="resource-count">{tirelessUses}/{tirelessMax}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: tirelessMax }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip ${i < tirelessUses ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">
              Magic Action: 1d8 + {wisMod} temp HP
            </span>
          </div>
          {isTurn && (
            <button 
              className="use-button tireless-btn" 
              onClick={() => onUseTireless?.()}
              disabled={!canActivateTireless}
              title="Use Tireless (Magic Action)"
            >
              💪 Gain Temp HP
            </button>
          )}
        </div>
      )}
      
      {/* Nature's Veil (Level 14+) */}
      {canUseNaturesVeil && (
        <div className={`ranger-resource natures-veil ${canActivateNaturesVeil ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">👻</span>
            <span className="resource-label">Nature's Veil</span>
            <span className="resource-count">{naturesVeilUses}/{naturesVeilMax}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: naturesVeilMax }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip ${i < naturesVeilUses ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">
              Invisible until end of next turn
            </span>
          </div>
          {isTurn && (
            <button 
              className="use-button natures-veil-btn" 
              onClick={() => onNaturesVeil?.()}
              disabled={!canActivateNaturesVeil}
              title="Use Nature's Veil (Bonus Action)"
            >
              👻 Go Invisible
            </button>
          )}
        </div>
      )}
      
      {/* Beast Master: Companion */}
      {isBM && (
        <div className="ranger-resource companion">
          <div className="resource-header">
            <span className="resource-icon">🐻</span>
            <span className="resource-label">Beast Companion</span>
          </div>
          {companion.summoned ? (
            <div className="companion-info">
              <div className="companion-stats">
                <span className="companion-type">{companion.type || 'Beast'}</span>
                <span className="companion-hp">HP: {companion.hp}/{companion.maxHp}</span>
                <span className="companion-ac">AC: {companionStats?.ac || companion.ac}</span>
              </div>
              {companionStats?.multiattack && (
                <div className="companion-feature">
                  <span className="feature-icon">⚔️⚔️</span>
                  <span className="feature-text">Multiattack</span>
                </div>
              )}
              {isTurn && (
                <div className="companion-actions">
                  <button 
                    className="use-button command-companion" 
                    onClick={() => onCommandCompanion?.()}
                    disabled={!canCommand}
                    title="Command Companion (Bonus Action)"
                  >
                    🐾 Command
                  </button>
                  <button 
                    className="use-button dismiss-companion" 
                    onClick={() => onDismissCompanion?.()}
                    title="Dismiss Companion"
                  >
                    ✕ Dismiss
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="resource-info">
                <span className="info-text">No companion summoned</span>
              </div>
              {isTurn && (
                <button 
                  className="use-button summon-companion" 
                  onClick={() => onSummonCompanion?.()}
                  disabled={!canSummon}
                  title="Summon Beast Companion"
                >
                  🐻 Summon
                </button>
              )}
            </>
          )}
        </div>
      )}
      
      {/* Gloom Stalker Features */}
      {isGS && (
        <div className="ranger-resource gloom-stalker">
          <div className="resource-header">
            <span className="resource-icon">🌑</span>
            <span className="resource-label">Gloom Stalker</span>
          </div>
          <div className="subclass-features">
            {dreadAmbusher && (
              <div className="feature-item">
                <span className="feature-icon">⚡</span>
                <span className="feature-name">Dread Ambusher</span>
                <span className="feature-detail">+{dreadAmbusher.initiativeBonus} Init, +{dreadAmbusher.speedBonus}ft</span>
              </div>
            )}
            <div className="feature-item">
              <span className="feature-icon">👁️</span>
              <span className="feature-name">Umbral Sight</span>
              <span className="feature-detail">Invisible in darkness</span>
            </div>
            {canStalkersFlurry && (
              <div className="feature-item">
                <span className="feature-icon">🔄</span>
                <span className="feature-name">Stalker's Flurry</span>
                <span className="feature-detail">Extra attack on miss</span>
              </div>
            )}
            {canShadowyDodge && (
              <div className="feature-item">
                <span className="feature-icon">👤</span>
                <span className="feature-name">Shadowy Dodge</span>
                <span className="feature-detail">Reaction: Disadvantage</span>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Hunter Features */}
      {isH && (
        <div className="ranger-resource hunter">
          <div className="resource-header">
            <span className="resource-icon">🏹</span>
            <span className="resource-label">Hunter</span>
          </div>
          <div className="subclass-features">
            {huntersPreyChoice && (
              <div className="feature-item">
                <span className="feature-icon">
                  {huntersPreyChoice === 'colossus-slayer' ? '💥' : 
                   huntersPreyChoice === 'giant-killer' ? '🗡️' : '⚔️'}
                </span>
                <span className="feature-name">
                  {huntersPreyChoice === 'colossus-slayer' ? 'Colossus Slayer' : 
                   huntersPreyChoice === 'giant-killer' ? 'Giant Killer' : 'Horde Breaker'}
                </span>
                <span className="feature-detail">
                  {huntersPreyChoice === 'colossus-slayer' ? '+1d8 vs wounded' : 
                   huntersPreyChoice === 'giant-killer' ? 'Reaction vs Large+' : 'Extra attack'}
                </span>
              </div>
            )}
            {defensiveTactics && (
              <div className="feature-item">
                <span className="feature-icon">🛡️</span>
                <span className="feature-name">
                  {defensiveTactics === 'escape-horde' ? 'Escape the Horde' : 
                   defensiveTactics === 'multiattack-defense' ? 'Multiattack Defense' : 'Steel Will'}
                </span>
                <span className="feature-detail">
                  {defensiveTactics === 'escape-horde' ? 'Disengage bonus' : 
                   defensiveTactics === 'multiattack-defense' ? '+4 AC after hit' : 'Adv vs frightened'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Fey Wanderer Features */}
      {isFW && (
        <div className="ranger-resource fey-wanderer">
          <div className="resource-header">
            <span className="resource-icon">🧚</span>
            <span className="resource-label">Fey Wanderer</span>
          </div>
          <div className="subclass-features">
            {dreadfulStrikes && (
              <div className="feature-item">
                <span className="feature-icon">💜</span>
                <span className="feature-name">Dreadful Strikes</span>
                <span className="feature-detail">+1d4 psychic/target/turn</span>
              </div>
            )}
            <div className="feature-item">
              <span className="feature-icon">✨</span>
              <span className="feature-name">Otherworldly Glamour</span>
              <span className="feature-detail">+{wisMod} CHA checks</span>
            </div>
            {canBeguilingTwist && (
              <div className="feature-item">
                <span className="feature-icon">🌀</span>
                <span className="feature-name">Beguiling Twist</span>
                <span className="feature-detail">Redirect saves</span>
              </div>
            )}
            {canMistyWanderer && (
              <div className="feature-item misty-wanderer-feature">
                <span className="feature-icon">🌫️</span>
                <span className="feature-name">Misty Wanderer</span>
                <span className={`feature-status ${mistyWandererUsed ? 'used' : 'available'}`}>
                  {mistyWandererUsed ? 'Used' : 'Available'}
                </span>
                {isTurn && !mistyWandererUsed && (
                  <button 
                    className="use-button misty-wanderer-btn" 
                    onClick={() => onMistyWanderer?.()}
                    disabled={!canUseMistyWanderer}
                    title="Free Misty Step (Bonus Action)"
                  >
                    🌫️ Teleport
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Passive Features */}
      <div className="ranger-passives">
        {hasRoving(level) && (
          <div className="passive-indicator" title="Roving: +10ft speed, climb/swim = walk">
            <span className="passive-icon">🏃</span>
            <span className="passive-label">Roving +10ft</span>
          </div>
        )}
        {hasRelentlessHunter(level) && (
          <div className="passive-indicator" title="Relentless Hunter: Damage can't break concentration">
            <span className="passive-icon">🛡️</span>
            <span className="passive-label">Relentless</span>
          </div>
        )}
        {hasPreciseHunter(level) && (
          <div className="passive-indicator" title="Precise Hunter: Advantage vs marked">
            <span className="passive-icon">🎯</span>
            <span className="passive-label">Precise</span>
          </div>
        )}
        {hasFeralSenses(level) && (
          <div className="passive-indicator" title="Feral Senses: Blindsight 30ft">
            <span className="passive-icon">👁️</span>
            <span className="passive-label">Blindsight 30ft</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RangerResourceDisplay;
