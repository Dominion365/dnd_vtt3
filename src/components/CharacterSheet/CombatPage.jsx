import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { getHPPercentage } from '../../utils/monsterDataParser';
import { CONDITIONS, EXHAUSTION_LEVELS } from '../../utils/conditions';
import { renderEntries, createRenderContext, parseInlineTags } from '../../utils/5etoolsRenderer';
import DiceSVG from '../GauntletHUD/components/DiceSVG';
import {
  SKILLS,
  calculateModifier,
  calculateSkillBonus,
  calculateSaveBonus,
  hasSkillProficiency,
  hasSaveProficiency,
  formatModifier as formatMod
} from '../../utils/skills';
import CollapsibleSection from './CollapsibleSection';
import HorizontalStatsTable from './HorizontalStatsTable';
import InlineStatRow from './InlineStatRow';
import StatBlockSection from './StatBlockSection';

/**
 * CombatPage - Complete stat block with integrated combat tracking
 * Refactored to match traditional D&D 5e stat block format
 */
const CombatPage = ({ template, instance, instanceId }) => {
  const { state, dispatch } = useGame();
  const [damageInput, setDamageInput] = useState('');
  const [tempHPInput, setTempHPInput] = useState('');
  const [hpFlash, setHpFlash] = useState(null); // 'damage' or 'heal'
  
  // Calculate HP percentage for bar (including temp HP display)
  const hpPercent = getHPPercentage(instance);
  const tempHP = instance.tempHP || 0;
  const deathSaves = instance.deathSaves || { successes: 0, failures: 0 };
  const exhaustionLevel = instance.exhaustionLevel || 0;
  
  // Determine bar color class with bloodied state
  const getHPBarClass = () => {
    if (hpPercent <= 25) return 'critical';
    if (hpPercent <= 50) return 'bloodied';
    return 'healthy';
  };
  
  // Show bloodied indicator
  const isBloodied = hpPercent <= 50 && instance.currentHP > 0;
  
  // Format modifier with + or -
  const formatModifier = (mod) => {
    if (mod >= 0) return `+${mod}`;
    return `${mod}`;
  };
  
  // Format type string for stat block header
  const getTypeString = () => {
    const parts = [];
    
    if (template.size) {
      const sizeMap = {
        'T': 'Tiny', 'S': 'Small', 'M': 'Medium',
        'L': 'Large', 'H': 'Huge', 'G': 'Gargantuan'
      };
      parts.push(sizeMap[template.size] || template.size);
    }
    
    if (template.type) {
      parts.push(template.type);
    }
    
    if (template.subtype) {
      parts.push(`(${template.subtype})`);
    }
    
    if (template.alignment) {
      const alignmentStr = typeof template.alignment === 'string' 
        ? template.alignment 
        : template.alignment.join(' ');
      parts.push(`, ${alignmentStr}`);
    }
    
    return parts.join(' ');
  };
  
  // Format saving throws string (only proficient saves)
  const formatSavingThrows = () => {
    if (!template.saves || Object.keys(template.saves).length === 0) return null;
    
    const saves = Object.entries(template.saves)
      .map(([ability, bonus]) => `${ability.toUpperCase()} ${formatModifier(bonus)}`)
      .join(', ');
    
    return saves;
  };
  
  // Format skills string (only proficient skills)
  const formatSkills = () => {
    if (!template.skills || Object.keys(template.skills).length === 0) return null;
    
    const skills = Object.entries(template.skills)
      .map(([skillName, bonus]) => {
        const capitalizedName = skillName.split('_')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        return `${capitalizedName} ${formatModifier(bonus)}`;
      })
      .join(', ');
    
    return skills;
  };
  
  // Format senses string
  const formatSenses = () => {
    if (!template.senses || Object.keys(template.senses).length === 0) return null;
    
    const senses = Object.entries(template.senses)
      .map(([sense, range]) => {
        if (sense === 'passive') return `passive Perception ${range}`;
        const senseName = sense.charAt(0).toUpperCase() + sense.slice(1);
        return `${senseName} ${range} ft.`;
      })
      .join(', ');
    
    return senses;
  };
  
  // HP Modification handlers
  const handleHPChange = (delta) => {
    const newHP = instance.currentHP + delta;
    dispatch({
      type: 'UPDATE_INSTANCE_HP',
      payload: { instanceId, currentHP: newHP }
    });
    
    // Flash animation
    setHpFlash(delta < 0 ? 'damage' : 'heal');
    setTimeout(() => setHpFlash(null), 500);
    
    // Auto-set unconscious if HP reaches 0
    if (newHP <= 0 && !instance.conditions.includes('Unconscious')) {
      dispatch({
        type: 'TOGGLE_CONDITION',
        payload: { instanceId, condition: 'Unconscious' }
      });
    }
  };
  
  const applyDamage = () => {
    const damage = parseInt(damageInput) || 0;
    if (damage <= 0) return;
    
    // Apply to temp HP first
    if (tempHP > 0) {
      const remainingDamage = Math.max(0, damage - tempHP);
      const newTempHP = Math.max(0, tempHP - damage);
      
      dispatch({
        type: 'UPDATE_TEMP_HP',
        payload: { instanceId, tempHP: newTempHP }
      });
      
      if (remainingDamage > 0) {
        handleHPChange(-remainingDamage);
      } else {
        setHpFlash('damage');
        setTimeout(() => setHpFlash(null), 500);
      }
    } else {
      handleHPChange(-damage);
    }
    
    setDamageInput('');
  };
  
  const applyHealing = () => {
    const healing = parseInt(damageInput) || 0;
    if (healing <= 0) return;
    
    handleHPChange(healing);
    setDamageInput('');
  };
  
  // Condition handlers
  const hasCondition = (conditionName) => {
    return instance.conditions.includes(conditionName);
  };
  
  const toggleCondition = (conditionName) => {
    dispatch({
      type: 'TOGGLE_CONDITION',
      payload: { instanceId, condition: conditionName }
    });
  };
  
  // Temp HP handler
  const applyTempHP = () => {
    const newTempHP = parseInt(tempHPInput) || 0;
    if (newTempHP < 0) return;
    
    dispatch({
      type: 'UPDATE_TEMP_HP',
      payload: { instanceId, tempHP: newTempHP }
    });
    
    setTempHPInput('');
  };
  
  // Death save handlers
  const toggleDeathSave = (type, index) => {
    const newDeathSaves = { ...deathSaves };
    
    if (type === 'success') {
      const current = newDeathSaves.successes || 0;
      newDeathSaves.successes = current === index + 1 ? index : index + 1;
    } else {
      const current = newDeathSaves.failures || 0;
      newDeathSaves.failures = current === index + 1 ? index : index + 1;
    }
    
    dispatch({
      type: 'UPDATE_DEATH_SAVES',
      payload: { instanceId, deathSaves: newDeathSaves }
    });
  };
  
  const resetDeathSaves = () => {
    dispatch({
      type: 'UPDATE_DEATH_SAVES',
      payload: { instanceId, deathSaves: { successes: 0, failures: 0 } }
    });
  };
  
  // Exhaustion handlers
  const changeExhaustion = (delta) => {
    const newLevel = Math.max(0, Math.min(6, exhaustionLevel + delta));
    dispatch({
      type: 'UPDATE_EXHAUSTION',
      payload: { instanceId, exhaustionLevel: newLevel }
    });
  };
  
  // Dice rolling handlers
  const rollAbilityCheck = (abilityName, modifier) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + modifier;
    
    dispatch({
      type: 'ADD_DICE_ROLL',
      payload: {
        user: instance.name,
        purpose: `${abilityName} Check`,
        dieType: 'd20',
        result: d20,
        modifier: modifier,
        total: total,
        timestamp: Date.now()
      }
    });
  };
  
  const rollSave = (abilityName, abilityShort, modifier) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + modifier;
    
    dispatch({
      type: 'ADD_DICE_ROLL',
      payload: {
        user: instance.name,
        purpose: `${abilityName} Save`,
        dieType: 'd20',
        result: d20,
        modifier: modifier,
        total: total,
        timestamp: Date.now()
      }
    });
  };
  
  // Format gear/equipment list from attachedItems
  const formatGear = () => {
    if (!template._raw?.attachedItems || template._raw.attachedItems.length === 0) {
      return null;
    }
    
    // Extract item names from format "itemname|source"
    const items = template._raw.attachedItems.map(item => {
      const [name] = item.split('|');
      return name.charAt(0).toUpperCase() + name.slice(1);
    });
    
    return items.join(', ');
  };
  
  // Create render context for 5etools entries
  const renderContext = createRenderContext({
    onDiceRoll: (formula) => {
      // Implement dice rolling from entries
    },
    onSpellClick: (spellName) => {
      // Spell lookup will be implemented in Phase 3
    }
  });
  
  // Render spellcasting with hierarchical spell list display
  const renderSpellcasting = (spellcastingData) => {
    if (!spellcastingData || spellcastingData.length === 0) return null;
    
    return spellcastingData.map((spellBlock, blockIdx) => {
      const { name, headerEntries, spells, footerEntries } = spellBlock;
      
      return (
        <div key={blockIdx} className="spellcasting-block">
          {name && <div className="trait-name"><strong>{name}.</strong></div>}
          
          {/* Render header (description of spellcasting ability) */}
          {headerEntries && (
            <div className="spellcasting-header">
              {renderEntries(headerEntries, renderContext)}
            </div>
          )}
          
          {/* Render spell list by level */}
          {spells && (
            <ul className="spell-list">
              {Object.entries(spells)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([level, spellData]) => {
                  const levelNum = Number(level);
                  const levelLabel = levelNum === 0
                    ? 'Cantrips (at will)'
                    : `${getOrdinal(levelNum)} level${spellData.slots ? ` (${spellData.slots} slots)` : ''}`;
                  
                  const spellList = spellData.spells || [];
                  
                  return (
                    <li key={level} className="spell-level-entry">
                      <span className="spell-level-label">{levelLabel}:</span>{' '}
                      <span className="spell-names">
                        {spellList.map((spell, idx) => (
                          <React.Fragment key={idx}>
                            {parseInlineTags(spell, renderContext)}
                            {idx < spellList.length - 1 ? ', ' : ''}
                          </React.Fragment>
                        ))}
                      </span>
                    </li>
                  );
                })}
            </ul>
          )}
          
          {/* Render footer notes */}
          {footerEntries && (
            <div className="spellcasting-footer">
              {renderEntries(footerEntries, renderContext)}
            </div>
          )}
        </div>
      );
    });
  };
  
  // Helper to get ordinal numbers (1st, 2nd, 3rd, etc.)
  const getOrdinal = (n) => {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };
  
  return (
    <div className="combat-page stat-block-layout">
      {/* Horizontal Stats Table */}
      <HorizontalStatsTable template={template} instance={instance} />
      
      <div className="stat-block-divider"></div>
      
      {/* Ability Scores Grid (2x3) */}
      <StatBlockSection>
        <div className="ability-scores-grid">
          {Object.entries(template.abilityScores).map(([ability, data]) => {
            const saveBonus = calculateSaveBonus(ability, template);
            const hasSaveProf = hasSaveProficiency(ability, template);
            const abilityNames = {
              str: 'Strength', dex: 'Dexterity', con: 'Constitution',
              int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma'
            };
            
            return (
              <div key={ability} className={`ability-score-card ${hasSaveProf ? 'proficient-save' : ''}`}>
                <div className="ability-name" title={abilityNames[ability]}>
                  {ability.toUpperCase()}
                </div>
                <div className="ability-value">{data.score}</div>
                <div className="ability-modifier">
                  ({formatModifier(data.modifier)})
                </div>
                {hasSaveProf && (
                  <div className="ability-save">
                    Save {formatModifier(saveBonus)}
                  </div>
                )}
                <div className="ability-actions">
                  <button
                    className="roll-btn ability-check-btn dice-svg-btn"
                    onClick={() => rollAbilityCheck(abilityNames[ability], data.modifier)}
                    title="Roll ability check"
                  >
                    <DiceSVG size={18} color="#ffd700" />
                  </button>
                  <button
                    className={`roll-btn save-btn dice-svg-btn ${hasSaveProf ? 'proficient' : ''}`}
                    onClick={() => rollSave(abilityNames[ability], ability, saveBonus)}
                    title={`Roll saving throw${hasSaveProf ? ' (proficient)' : ''}`}
                  >
                    <DiceSVG size={18} color={hasSaveProf ? '#64c8ff' : '#ffd700'} />
                    <span className="save-label">S</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </StatBlockSection>
      
      <div className="stat-block-divider"></div>
      
      {/* Inline Stats */}
      <StatBlockSection className="inline-stats-section">
        <InlineStatRow label="Saving Throws" value={formatSavingThrows()} />
        <InlineStatRow label="Skills" value={formatSkills()} />
        <InlineStatRow label="Gear" value={formatGear()} />
        <InlineStatRow label="Damage Resistances" value={template.damageResistances} />
        <InlineStatRow label="Damage Immunities" value={template.damageImmunities} />
        <InlineStatRow label="Damage Vulnerabilities" value={template.damageVulnerabilities} />
        <InlineStatRow label="Condition Immunities" value={template.conditionImmunities} />
        <InlineStatRow label="Senses" value={formatSenses()} />
        <InlineStatRow label="Languages" value={template.languages} />
      </StatBlockSection>
      
      {/* Only show divider if there are sections to display below */}
      {((template.traits && template.traits.length > 0) ||
        (template.spellcasting && template.spellcasting.length > 0) ||
        (template.actions && template.actions.length > 0) ||
        (template.bonusActions && template.bonusActions.length > 0) ||
        (template.reactions && template.reactions.length > 0) ||
        (template.legendaryActions && template.legendaryActions.length > 0) ||
        (template.mythicActions && template.mythicActions.length > 0) ||
        (template.lairActions && template.lairActions.length > 0) ||
        (template.regionalEffects && template.regionalEffects.length > 0) ||
        (template.variants && template.variants.length > 0)) && (
        <div className="stat-block-divider"></div>
      )}
      
      {/* Traits */}
      {template.traits && template.traits.length > 0 && (
        <CollapsibleSection
          title="Traits"
          icon="✨"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-traits`}
        >
          <div className="lore-text">
            {renderEntries(template.traits, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Spellcasting */}
      {template.spellcasting && template.spellcasting.length > 0 && (
        <CollapsibleSection
          title="Spellcasting"
          icon="🔮"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-spellcasting`}
        >
          <div className="lore-text spellcasting-section">
            {renderSpellcasting(template.spellcasting)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Actions */}
      {template.actions && template.actions.length > 0 && (
        <CollapsibleSection
          title="Actions"
          icon="⚔️"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-actions`}
        >
          <div className="lore-text">
            {renderEntries(template.actions, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Bonus Actions */}
      {template.bonusActions && template.bonusActions.length > 0 && (
        <CollapsibleSection
          title="Bonus Actions"
          icon="⚡"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-bonusActions`}
        >
          <div className="lore-text">
            {renderEntries(template.bonusActions, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Reactions */}
      {template.reactions && template.reactions.length > 0 && (
        <CollapsibleSection
          title="Reactions"
          icon="🛡️"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-reactions`}
        >
          <div className="lore-text">
            {renderEntries(template.reactions, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Legendary Actions */}
      {template.legendaryActions && template.legendaryActions.length > 0 && (
        <CollapsibleSection
          title="Legendary Actions"
          icon="👑"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-legendary`}
        >
          <div className="lore-text">
            {renderEntries(template.legendaryActions, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Mythic Actions */}
      {template.mythicActions && template.mythicActions.length > 0 && (
        <CollapsibleSection
          title="Mythic Actions"
          icon="⭐"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-mythic`}
        >
          <div className="lore-text">
            {renderEntries(template.mythicActions, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Lair Actions */}
      {template.lairActions && template.lairActions.length > 0 && (
        <CollapsibleSection
          title="Lair Actions"
          icon="🏰"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-lair`}
        >
          <div className="lore-text">
            {renderEntries(template.lairActions, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Regional Effects */}
      {template.regionalEffects && template.regionalEffects.length > 0 && (
        <CollapsibleSection
          title="Regional Effects"
          icon="🌍"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-regional`}
        >
          <div className="lore-text">
            {renderEntries(template.regionalEffects, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      {/* Variants */}
      {template.variants && template.variants.length > 0 && (
        <CollapsibleSection
          title="Variants"
          icon="🔄"
          defaultOpen={true}
          storageKey={`sheet-${instanceId}-variants`}
        >
          <div className="lore-text">
            {renderEntries(template.variants, renderContext)}
          </div>
        </CollapsibleSection>
      )}
      
      <div className="stat-block-divider"></div>
      
      {/* Combat Tracking Section */}
      <StatBlockSection className="combat-tracking-section">
        <h4 className="section-title">Combat Tracking</h4>
        
        {/* HP Bar with Temp HP */}
        <div className="hp-bar-container">
          <div className="hp-bar-label">
            Hit Points
            {tempHP > 0 && <span className="temp-hp-label"> (+{tempHP} temp)</span>}
          </div>
          <div className={`hp-bar ${hpFlash ? `${hpFlash}-flash` : ''}`}>
            <div
              className={`hp-bar-fill ${getHPBarClass()}`}
              style={{ width: `${hpPercent}%` }}
            >
              {isBloodied && <span className="bloodied-indicator">BLOODIED</span>}
            </div>
            <div className="hp-bar-text">
              {instance.currentHP} / {instance.maxHP}
            </div>
            <div className="hp-percentage">{Math.round(hpPercent)}%</div>
          </div>
          
          {/* HP Modification Controls */}
          <div className="hp-controls">
            <button className="hp-btn small" onClick={() => handleHPChange(-10)}>-10</button>
            <button className="hp-btn small" onClick={() => handleHPChange(-5)}>-5</button>
            <button className="hp-btn small" onClick={() => handleHPChange(-1)}>-1</button>
            
            <input 
              type="number" 
              className="hp-input"
              value={damageInput} 
              onChange={(e) => setDamageInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && applyDamage()}
              placeholder="Amount"
            />
            
            <button className="hp-btn damage" onClick={applyDamage}>Damage</button>
            <button className="hp-btn heal" onClick={applyHealing}>Heal</button>
            
            <button className="hp-btn small" onClick={() => handleHPChange(1)}>+1</button>
            <button className="hp-btn small" onClick={() => handleHPChange(5)}>+5</button>
            <button className="hp-btn small" onClick={() => handleHPChange(10)}>+10</button>
          </div>
          
          {/* Temp HP Input */}
          <div className="temp-hp-controls">
            <label>Temporary HP:</label>
            <input 
              type="number" 
              className="temp-hp-input"
              value={tempHPInput} 
              onChange={(e) => setTempHPInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && applyTempHP()}
              placeholder="0"
            />
            <button className="hp-btn apply" onClick={applyTempHP}>Set</button>
            {tempHP > 0 && (
              <button 
                className="hp-btn clear" 
                onClick={() => dispatch({ type: 'UPDATE_TEMP_HP', payload: { instanceId, tempHP: 0 } })}
              >
                Clear
              </button>
            )}
          </div>
        </div>
        
        {/* Conditions Tracker */}
        <div className="condition-tracker">
          <h4>Conditions</h4>
          <div className="condition-pills">
            {CONDITIONS.map(condition => (
              <div key={condition.name} className="condition-pill-wrapper">
                <button
                  className={`condition-pill ${hasCondition(condition.name) ? 'active' : ''}`}
                  onClick={() => toggleCondition(condition.name)}
                >
                  {condition.name}
                </button>
                <div className="condition-tooltip">
                  <div className="condition-tooltip-title">{condition.name}</div>
                  <div className="condition-tooltip-text">{condition.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Death Saves (shown when HP = 0) */}
        {instance.currentHP === 0 && (
          <div className="death-saves-container">
            <div className="death-saves-header">
              <h4>Death Saves</h4>
              <button className="reset-btn" onClick={resetDeathSaves}>Reset</button>
            </div>
            <div className="death-saves-grid">
              <div className="death-saves-row">
                <label>Successes:</label>
                <div className="death-save-checkboxes">
                  {[0, 1, 2].map(i => (
                    <button
                      key={`success-${i}`}
                      className={`death-save-box ${deathSaves.successes > i ? 'checked success' : ''}`}
                      onClick={() => toggleDeathSave('success', i)}
                    >
                      {deathSaves.successes > i && '✓'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="death-saves-row">
                <label>Failures:</label>
                <div className="death-save-checkboxes">
                  {[0, 1, 2].map(i => (
                    <button
                      key={`failure-${i}`}
                      className={`death-save-box ${deathSaves.failures > i ? 'checked failure' : ''}`}
                      onClick={() => toggleDeathSave('failure', i)}
                    >
                      {deathSaves.failures > i && '✗'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Exhaustion Level */}
        <div className="exhaustion-tracker">
          <div className="exhaustion-header">
            <h4>Exhaustion Level: {exhaustionLevel}</h4>
            <div className="exhaustion-controls">
              <button 
                className="hp-btn small" 
                onClick={() => changeExhaustion(-1)}
                disabled={exhaustionLevel === 0}
              >
                -
              </button>
              <button 
                className="hp-btn small" 
                onClick={() => changeExhaustion(1)}
                disabled={exhaustionLevel === 6}
              >
                +
              </button>
            </div>
          </div>
          {exhaustionLevel > 0 && (
            <div className="exhaustion-effect" title={EXHAUSTION_LEVELS[exhaustionLevel].effect}>
              <strong>Effect:</strong> {EXHAUSTION_LEVELS[exhaustionLevel].effect}
            </div>
          )}
        </div>
      </StatBlockSection>
    </div>
  );
};

export default CombatPage;
