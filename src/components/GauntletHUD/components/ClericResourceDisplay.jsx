/**
 * ClericResourceDisplay.jsx
 * Displays Cleric's divine resources in the HUD:
 * - Channel Divinity uses
 * - Divine Intervention uses (Level 10+)
 * - Warding Flare uses (Light Domain)
 * - War Priest uses (War Domain)
 */

import React from 'react';
import { 
  getMaxChannelDivinityUses, 
  getClericSaveDC,
  getDivineSparkDice,
  hasSearUndead,
  hasDivineIntervention,
  getDivineInterventionMaxSpellLevel,
  hasBlessedStrikes,
  getWardingFlareUses,
  getWarPriestUses
} from '../../../utils/clericUtils.js';
import './ClericResourceDisplay.css';

const ClericResourceDisplay = ({ 
  character, 
  onDivineSpark, 
  onTurnUndead, 
  onDivineIntervention,
  onWardingFlare,
  onWarPriest,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Clerics
  if (!character || character.class !== 'Cleric') return null;
  
  const level = character.level || 1;
  
  // Get Channel Divinity from character features
  const cdFeature = character.features?.find(f => 
    f.id === 'channel-divinity' || f.name?.toLowerCase() === 'channel divinity'
  );
  const maxChannelDivinity = cdFeature?.uses?.max || getMaxChannelDivinityUses(level);
  const currentChannelDivinity = cdFeature?.uses?.current ?? maxChannelDivinity;
  
  // Get spell save DC
  const saveDC = getClericSaveDC(character);
  
  // Get Divine Spark dice
  const divineSparkDice = getDivineSparkDice(level);
  
  // Check for Sear Undead (Level 5+)
  const canSearUndead = hasSearUndead(level);
  
  // Get Divine Intervention from character features (Level 10+)
  const diFeature = character.features?.find(f => 
    f.id === 'divine-intervention' || f.name?.toLowerCase().includes('divine intervention')
  );
  const hasDI = hasDivineIntervention(level);
  const maxDI = diFeature?.uses?.max || (hasDI ? 1 : 0);
  const currentDI = diFeature?.uses?.current ?? maxDI;
  const diMaxSpellLevel = getDivineInterventionMaxSpellLevel(level);
  
  // Detect subclass
  const subclass = character.subclass?.toLowerCase() || '';
  const isLifeDomain = subclass.includes('life');
  const isLightDomain = subclass.includes('light');
  const isTrickeryDomain = subclass.includes('trickery');
  const isWarDomain = subclass.includes('war');
  
  // Light Domain - Warding Flare
  const wfFeature = character.features?.find(f => 
    f.id === 'warding-flare' || f.name?.toLowerCase() === 'warding flare'
  );
  const maxWardingFlare = wfFeature?.uses?.max || getWardingFlareUses(character);
  const currentWardingFlare = wfFeature?.uses?.current ?? maxWardingFlare;
  
  // War Domain - War Priest
  const wpFeature = character.features?.find(f => 
    f.id === 'war-priest' || f.name?.toLowerCase() === 'war priest'
  );
  const maxWarPriest = wpFeature?.uses?.max || getWarPriestUses(character);
  const currentWarPriest = wpFeature?.uses?.current ?? maxWarPriest;
  
  // Check availability
  const canUseChannelDivinity = currentChannelDivinity > 0 && isTurn && !turnState.actionUsed;
  const canUseDivineIntervention = currentDI > 0 && isTurn && !turnState.actionUsed;
  const canUseWardingFlare = currentWardingFlare > 0 && !turnState.reactionUsed;
  const canUseWarPriest = currentWarPriest > 0 && isTurn && !turnState.bonusActionUsed;
  
  // Compact mode - show resource counts with clickable buttons
  if (compact) {
    return (
      <div className="cleric-resources-compact">
        {level >= 2 && (
          <div className="channel-divinity-compact-group">
            <button 
              className={`resource-compact-btn divine-spark ${canUseChannelDivinity ? 'available' : 'unavailable'}`}
              onClick={() => onDivineSpark?.()}
              disabled={!canUseChannelDivinity}
              title={canUseChannelDivinity 
                ? `Divine Spark: Heal/Damage ${divineSparkDice}+WIS (30ft, Action)`
                : `Divine Spark: ${currentChannelDivinity}/${maxChannelDivinity} CD${turnState.actionUsed ? ' - Action used' : ''}`
              }
            >
              <span className="resource-icon">✨</span>
              <span className="resource-count">{currentChannelDivinity}/{maxChannelDivinity}</span>
            </button>
            <button 
              className={`resource-compact-btn turn-undead ${canUseChannelDivinity ? 'available' : 'unavailable'}`}
              onClick={() => onTurnUndead?.()}
              disabled={!canUseChannelDivinity}
              title={canUseChannelDivinity 
                ? `Turn Undead: WIS save DC ${saveDC}${canSearUndead ? ' + Sear damage' : ''} (30ft, Action)`
                : `Turn Undead: ${currentChannelDivinity}/${maxChannelDivinity} CD${turnState.actionUsed ? ' - Action used' : ''}`
              }
            >
              <span className="resource-icon">☀️</span>
            </button>
          </div>
        )}
        {hasDI && (
          <button 
            className={`resource-compact-btn divine-intervention ${canUseDivineIntervention ? 'available' : 'unavailable'}`}
            onClick={() => onDivineIntervention?.()}
            disabled={!canUseDivineIntervention}
            title={canUseDivineIntervention 
              ? `Divine Intervention: Cast Cleric spell L1-${diMaxSpellLevel} free (Action)`
              : `Divine Intervention: ${currentDI}/${maxDI}${turnState.actionUsed ? ' - Action used' : ''}`
            }
          >
            <span className="resource-icon">🙏</span>
            <span className="resource-count">{currentDI}/{maxDI}</span>
          </button>
        )}
        {isLightDomain && level >= 3 && (
          <button 
            className={`resource-compact-btn warding-flare ${canUseWardingFlare ? 'available' : 'unavailable'}`}
            onClick={() => onWardingFlare?.()}
            disabled={!canUseWardingFlare}
            title={canUseWardingFlare 
              ? 'Warding Flare: Impose disadvantage on attack (Reaction)'
              : `Warding Flare: ${currentWardingFlare}/${maxWardingFlare}${turnState.reactionUsed ? ' - Reaction used' : ''}`
            }
          >
            <span className="resource-icon">💡</span>
            <span className="resource-count">{currentWardingFlare}/{maxWardingFlare}</span>
          </button>
        )}
        {isWarDomain && level >= 3 && (
          <button 
            className={`resource-compact-btn war-priest ${canUseWarPriest ? 'available' : 'unavailable'}`}
            onClick={() => onWarPriest?.()}
            disabled={!canUseWarPriest}
            title={canUseWarPriest 
              ? 'War Priest: Extra weapon attack (Bonus Action)'
              : `War Priest: ${currentWarPriest}/${maxWarPriest}${turnState.bonusActionUsed ? ' - Bonus action used' : ''}`
            }
          >
            <span className="resource-icon">⚔️</span>
            <span className="resource-count">{currentWarPriest}/{maxWarPriest}</span>
          </button>
        )}
      </div>
    );
  }
  
  return (
    <div className="cleric-resources-display">
      {/* Spell Save DC indicator */}
      <div className="cleric-save-dc">
        <span className="dc-icon">🎯</span>
        <span className="dc-label">Spell DC</span>
        <span className="dc-value">{saveDC}</span>
      </div>
      
      {/* Channel Divinity */}
      {level >= 2 && (
        <div className={`cleric-resource channel-divinity ${canUseChannelDivinity ? 'available' : 'unavailable'}`}>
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
            <span className="info-text">Recharge: 1 short, all long</span>
          </div>
          {isTurn && (
            <div className="channel-divinity-buttons">
              <button 
                className="use-button divine-spark" 
                onClick={() => onDivineSpark?.()}
                disabled={!canUseChannelDivinity}
                title={`Divine Spark: Heal/Damage ${divineSparkDice}+WIS (30ft)`}
              >
                ✨ Spark ({divineSparkDice})
              </button>
              <button 
                className="use-button turn-undead" 
                onClick={() => onTurnUndead?.()}
                disabled={!canUseChannelDivinity}
                title={`Turn Undead: WIS save DC ${saveDC}${canSearUndead ? ' + Sear damage' : ''}`}
              >
                ☀️ Turn{canSearUndead ? '+Sear' : ''}
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Divine Intervention */}
      {hasDI && (
        <div className={`cleric-resource divine-intervention ${canUseDivineIntervention ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">🙏</span>
            <span className="resource-label">
              {level >= 20 ? 'Greater Divine Intervention' : 'Divine Intervention'}
            </span>
            <span className="resource-count">{currentDI}/{maxDI}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: maxDI }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip intervention ${i < currentDI ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">
              {level >= 20 ? 'Wish or L1-5 spell' : `L1-${diMaxSpellLevel} Cleric spell`}
            </span>
          </div>
          {isTurn && (
            <button 
              className="use-button intervention" 
              onClick={() => onDivineIntervention?.()}
              disabled={!canUseDivineIntervention}
              title="Cast a Cleric spell without slot or materials"
            >
              Invoke (Action)
            </button>
          )}
        </div>
      )}
      
      {/* Light Domain - Warding Flare */}
      {isLightDomain && level >= 3 && (
        <div className={`cleric-resource warding-flare ${canUseWardingFlare ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">💡</span>
            <span className="resource-label">Warding Flare</span>
            <span className="resource-count">{currentWardingFlare}/{maxWardingFlare}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: maxWardingFlare }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip flare ${i < currentWardingFlare ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">Reaction: Disadvantage on attack</span>
          </div>
        </div>
      )}
      
      {/* War Domain - War Priest */}
      {isWarDomain && level >= 3 && (
        <div className={`cleric-resource war-priest ${canUseWarPriest ? 'available' : 'unavailable'}`}>
          <div className="resource-header">
            <span className="resource-icon">⚔️</span>
            <span className="resource-label">War Priest</span>
            <span className="resource-count">{currentWarPriest}/{maxWarPriest}</span>
          </div>
          <div className="resource-pips">
            {Array.from({ length: maxWarPriest }, (_, i) => (
              <div 
                key={i} 
                className={`resource-pip war ${i < currentWarPriest ? 'filled' : 'empty'}`}
              />
            ))}
          </div>
          <div className="resource-info">
            <span className="info-text">Bonus: Extra weapon attack</span>
          </div>
          {isTurn && (
            <button 
              className="use-button war" 
              onClick={() => onWarPriest?.()}
              disabled={!canUseWarPriest}
              title="Bonus action extra weapon attack"
            >
              Strike (Bonus)
            </button>
          )}
        </div>
      )}
      
      {/* Life Domain indicator */}
      {isLifeDomain && level >= 3 && (
        <div className="cleric-resource life-domain-info">
          <div className="resource-header">
            <span className="resource-icon">💚</span>
            <span className="resource-label">Disciple of Life</span>
          </div>
          <div className="resource-info">
            <span className="info-text">+2+spell lvl healing</span>
          </div>
        </div>
      )}
      
      {/* Trickery Domain indicator */}
      {isTrickeryDomain && level >= 3 && (
        <div className="cleric-resource trickery-domain-info">
          <div className="resource-header">
            <span className="resource-icon">🎭</span>
            <span className="resource-label">Trickery Domain</span>
          </div>
          <div className="resource-info">
            <span className="info-text">Blessing + Duplicity</span>
          </div>
        </div>
      )}
      
      {/* Blessed Strikes indicator (Level 7+) */}
      {hasBlessedStrikes(level) && (
        <div className="blessed-strikes-indicator">
          <span className="bs-icon">⚔️✨</span>
          <span className="bs-label">Blessed Strikes</span>
          <span className="bs-info">{level >= 14 ? '2d8' : '1d8'}/turn</span>
        </div>
      )}
    </div>
  );
};

export default ClericResourceDisplay;
