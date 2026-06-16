/**
 * LevelUpPanel.jsx
 * Level up interface for Gauntlet mode
 * Shows HP increase, new spell slots, ASI choices at level 4, and new features
 */

import React, { useState, useMemo, useEffect } from 'react';
import { getSpellSlots, getMaxSpellLevel, getClassSpells } from '../../../utils/spellReference';
import './LevelUpPanel.css';

// Hit dice by class
const HIT_DICE = {
  'Barbarian': 12,
  'Fighter': 10,
  'Paladin': 10,
  'Ranger': 10,
  'Bard': 8,
  'Cleric': 8,
  'Druid': 8,
  'Monk': 8,
  'Rogue': 8,
  'Warlock': 8,
  'Sorcerer': 6,
  'Wizard': 6
};

// ASI levels by class (simplified - most classes get ASI at 4, 8, 12, 16, 19)
const ASI_LEVELS = [4, 8, 12, 16, 19];

// Standard ASI options
const ABILITY_SCORES = [
  { key: 'strength', label: 'Strength', abbr: 'STR' },
  { key: 'dexterity', label: 'Dexterity', abbr: 'DEX' },
  { key: 'constitution', label: 'Constitution', abbr: 'CON' },
  { key: 'intelligence', label: 'Intelligence', abbr: 'INT' },
  { key: 'wisdom', label: 'Wisdom', abbr: 'WIS' },
  { key: 'charisma', label: 'Charisma', abbr: 'CHA' }
];

// Common feats (simplified list for Gauntlet mode)
const COMMON_FEATS = [
  { id: 'alert', name: 'Alert', description: '+5 initiative, can\'t be surprised while conscious, no advantage on attacks from hidden creatures.' },
  { id: 'great-weapon-master', name: 'Great Weapon Master', description: 'On crit or kill, bonus action attack. Can take -5 to hit for +10 damage with heavy weapons.' },
  { id: 'sharpshooter', name: 'Sharpshooter', description: 'No disadvantage at long range, ignore half/3/4 cover, -5 to hit for +10 damage with ranged.' },
  { id: 'sentinel', name: 'Sentinel', description: 'Hit with opportunity attack reduces speed to 0. Can opportunity attack creatures that attack others.' },
  { id: 'war-caster', name: 'War Caster', description: 'Advantage on CON saves for concentration. Can cast spells for opportunity attacks.' },
  { id: 'resilient', name: 'Resilient', description: '+1 to chosen ability, gain proficiency in that ability\'s saving throws.' },
  { id: 'lucky', name: 'Lucky', description: '3 luck points per long rest to reroll any d20.' },
  { id: 'tough', name: 'Tough', description: 'Max HP increases by 2 per level (including this one).' },
  { id: 'mobile', name: 'Mobile', description: '+10 speed, Dash ignores difficult terrain, no opportunity attacks from creatures you attack.' },
  { id: 'polearm-master', name: 'Polearm Master', description: 'Bonus action attack with polearm butt (1d4). Opportunity attacks when creatures enter reach.' }
];

// Class features gained at specific levels (simplified)
const CLASS_FEATURES = {
  'Barbarian': {
    4: ['Ability Score Improvement'],
    5: ['Extra Attack', 'Fast Movement (+10 ft)']
  },
  'Fighter': {
    4: ['Ability Score Improvement'],
    5: ['Extra Attack']
  },
  'Paladin': {
    4: ['Ability Score Improvement'],
    5: ['Extra Attack']
  },
  'Ranger': {
    4: ['Ability Score Improvement'],
    5: ['Extra Attack']
  },
  'Monk': {
    4: ['Ability Score Improvement', 'Slow Fall'],
    5: ['Extra Attack', 'Stunning Strike']
  },
  'Rogue': {
    4: ['Ability Score Improvement'],
    5: ['Uncanny Dodge']
  },
  'Cleric': {
    4: ['Ability Score Improvement'],
    5: ['Destroy Undead (CR 1/2)']
  },
  'Wizard': {
    4: ['Ability Score Improvement'],
    5: []
  },
  'Sorcerer': {
    4: ['Ability Score Improvement'],
    5: []
  },
  'Warlock': {
    4: ['Ability Score Improvement'],
    5: []
  },
  'Bard': {
    4: ['Ability Score Improvement'],
    5: ['Bardic Inspiration (d8)', 'Font of Inspiration']
  },
  'Druid': {
    4: ['Ability Score Improvement'],
    5: []
  }
};

const LevelUpPanel = ({
  character,
  newLevel,
  onConfirmLevelUp,
  onClose
}) => {
  // State
  const [asiChoice, setAsiChoice] = useState('asi'); // 'asi' or 'feat'
  const [selectedAbilities, setSelectedAbilities] = useState([]);
  const [selectedFeat, setSelectedFeat] = useState(null);
  const [newSpellSelections, setNewSpellSelections] = useState([]);
  const [availableNewSpells, setAvailableNewSpells] = useState([]);
  const [showSpellSelection, setShowSpellSelection] = useState(false);
  const [hpChoice, setHpChoice] = useState(null); // null | 'average' | 'roll'
  const [rolledHp, setRolledHp] = useState(null);
  const [hasRerolled, setHasRerolled] = useState(false);
  const [hpRollLocked, setHpRollLocked] = useState(false);

  // Get class info
  const characterClass = character?.characterClass || character?.class || '';
  const currentLevel = character?.level || 3;
  const targetLevel = newLevel || currentLevel + 1;

  // Calculate if this is an ASI level
  const isASILevel = ASI_LEVELS.includes(targetLevel);

  // Get hit die for class
  const hitDie = useMemo(() => {
    const classKey = Object.keys(HIT_DICE).find(c =>
      characterClass.toLowerCase().includes(c.toLowerCase())
    );
    return HIT_DICE[classKey] || 8;
  }, [characterClass]);

  // Calculate HP increase
  const hpIncrease = useMemo(() => {
    const conScore = character?.abilityScores?.constitution;
    const conMod = conScore ? Math.floor(((conScore.base || 10) + (conScore.bonus || 0) - 10) / 2) : 0;

    if (hpChoice === 'roll' && rolledHp !== null) {
      return rolledHp + conMod;
    }
    const avgRoll = Math.floor(hitDie / 2) + 1;
    return avgRoll + conMod;
  }, [hitDie, character, hpChoice, rolledHp]);

  // Get current and new spell slots
  const currentSpellSlots = useMemo(() => {
    return getSpellSlots(characterClass, currentLevel);
  }, [characterClass, currentLevel]);

  const newSpellSlots = useMemo(() => {
    return getSpellSlots(characterClass, targetLevel);
  }, [characterClass, targetLevel]);

  // Calculate spell slot differences
  const slotChanges = useMemo(() => {
    const changes = {};
    for (let level = 1; level <= 9; level++) {
      const current = currentSpellSlots[level] || 0;
      const next = newSpellSlots[level] || 0;
      if (next > current) {
        changes[level] = { from: current, to: next, gained: next - current };
      } else if (next > 0 && current === 0) {
        changes[level] = { from: 0, to: next, gained: next, newLevel: true };
      }
    }
    return changes;
  }, [currentSpellSlots, newSpellSlots]);

  // Get new max spell level
  const currentMaxSpellLevel = getMaxSpellLevel(characterClass, currentLevel);
  const newMaxSpellLevel = getMaxSpellLevel(characterClass, targetLevel);
  const gainsNewSpellLevel = newMaxSpellLevel > currentMaxSpellLevel;

  // Get new class features
  const newFeatures = useMemo(() => {
    const classKey = Object.keys(CLASS_FEATURES).find(c =>
      characterClass.toLowerCase().includes(c.toLowerCase())
    );
    return CLASS_FEATURES[classKey]?.[targetLevel] || [];
  }, [characterClass, targetLevel]);

  // Load available new spells when gaining new spell level
  useEffect(() => {
    const loadNewSpells = async () => {
      if (gainsNewSpellLevel) {
        try {
          const allSpells = await getClassSpells(characterClass, newMaxSpellLevel);
          const newLevelSpells = allSpells.filter(s => s.level === newMaxSpellLevel);
          setAvailableNewSpells(newLevelSpells);
        } catch (error) {
          console.error('Failed to load new spells:', error);
          setAvailableNewSpells([]);
        }
      }
    };

    loadNewSpells();
  }, [characterClass, newMaxSpellLevel, gainsNewSpellLevel]);

  // Handle ASI selection
  const handleAbilitySelect = (abilityKey) => {
    if (asiChoice !== 'asi') return;

    const newSelections = [...selectedAbilities];
    const existingIndex = newSelections.indexOf(abilityKey);

    if (existingIndex >= 0) {
      // Already selected - remove it
      newSelections.splice(existingIndex, 1);
    } else if (newSelections.length < 2) {
      // Can add (max 2 points total, can be same ability twice)
      newSelections.push(abilityKey);
    }

    setSelectedAbilities(newSelections);
  };

  // Get current ability score
  const getAbilityScore = (key) => {
    const ability = character?.abilityScores?.[key];
    if (!ability) return 10;
    return (ability.base || 10) + (ability.bonus || 0);
  };

  // Calculate new ability score after ASI
  const getNewAbilityScore = (key) => {
    const current = getAbilityScore(key);
    const increases = selectedAbilities.filter(a => a === key).length;
    return Math.min(20, current + increases);
  };

  // HP Handlers
  const handleRollHp = () => {
    if (hpChoice !== 'roll') {
      setHpChoice('roll');
    }
    const roll = Math.floor(Math.random() * hitDie) + 1;
    setRolledHp(roll);
    setHpRollLocked(true); // Lock choice once rolled initially
  };

  const handleRerollHp = () => {
    if (!hasRerolled) {
      const roll = Math.floor(Math.random() * hitDie) + 1;
      setRolledHp(roll);
      setHasRerolled(true);
    }
  };

  const handleTakeAverage = () => {
    setHpChoice('average');
    setRolledHp(null);
  };

  // Validate level up can be confirmed
  const canConfirm = useMemo(() => {
    if (hpChoice === 'roll' && rolledHp === null) return false;

    if (isASILevel) {
      if (asiChoice === 'asi') {
        return selectedAbilities.length === 2;
      } else {
        return selectedFeat !== null;
      }
    }
    return true;
  }, [isASILevel, asiChoice, selectedAbilities, selectedFeat, hpChoice, rolledHp]);

  // Handle confirm level up
  const handleConfirm = () => {
    const levelUpData = {
      newLevel: targetLevel,
      hpIncrease,
      newSpellSlots,
      features: newFeatures,
      asiChoice: isASILevel ? {
        type: asiChoice,
        abilities: asiChoice === 'asi' ? selectedAbilities : null,
        feat: asiChoice === 'feat' ? selectedFeat : null
      } : null,
      newSpells: newSpellSelections
    };

    onConfirmLevelUp?.(levelUpData);
  };

  return (
    <div className="level-up-panel">
      {/* Header */}
      <div className="level-up-header">
        <div className="level-up-title">
          <span className="level-up-icon">⬆️</span>
          <span className="level-up-text">Level Up!</span>
        </div>
        <div className="level-up-subtitle">
          {character?.name} reaches Level {targetLevel}!
        </div>
      </div>

      {/* Character Summary */}
      <div className="level-up-character">
        <div className="character-portrait">
          <img
            src={character?.images?.token || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
            alt={character?.name}
          />
          <div className="level-badge old">{currentLevel}</div>
          <div className="level-arrow">→</div>
          <div className="level-badge new">{targetLevel}</div>
        </div>
        <div className="character-info">
          <div className="character-name">{character?.name}</div>
          <div className="character-class">{character?.race} {characterClass}</div>
        </div>
      </div>

      {/* HP Increase */}
      <div className="level-up-section hp-section">
        <div className="section-title">
          <span className="section-icon">❤️</span>
          Hit Points
        </div>

        <div className="hp-choice-container">
          <div className={`hp-choice-card ${hpChoice === 'average' || hpChoice === null ? 'selected' : ''} ${hpRollLocked && hpChoice !== 'average' ? 'disabled' : ''}`}
            onClick={() => !hpRollLocked && handleTakeAverage()}>
            <div className="hp-choice-title">Take Average</div>
            <div className="hp-choice-value">{Math.floor(hitDie / 2) + 1} + CON</div>
          </div>
          <div className={`hp-choice-card ${hpChoice === 'roll' ? 'selected' : ''}`}
            onClick={() => !hpRollLocked && handleRollHp()}>
            <div className="hp-choice-title">Roll 1d{hitDie}</div>
            {hpChoice === 'roll' && rolledHp !== null ? (
              <div className="hp-roll-result">
                <span className={`roll-value ${rolledHp === 1 ? 'nat1' : ''}`}>{rolledHp}</span>
                {rolledHp === 1 && !hasRerolled && (
                  <button className="reroll-btn" onClick={(e) => { e.stopPropagation(); handleRerollHp(); }}>Reroll 1</button>
                )}
                {rolledHp === 1 && hasRerolled && (
                  <span className="rerolled-badge">Rerolled</span>
                )}
              </div>
            ) : (
              <div className="hp-choice-value">Click to Roll</div>
            )}
          </div>
        </div>

        <div className="hp-increase-display">
          <div className="hp-current">
            {character?.hitPoints?.max || 0}
          </div>
          <div className="hp-arrow">+{hpIncrease}</div>
          <div className="hp-new">
            {(character?.hitPoints?.max || 0) + hpIncrease}
          </div>
        </div>
        <div className="hp-formula">
          {hpChoice === 'roll'
            ? `(Rolled ${rolledHp || '?'} from d${hitDie} + CON modifier)`
            : `(Average ${Math.floor(hitDie / 2) + 1} from d${hitDie} + CON modifier)`}
        </div>
      </div>

      {/* New Spell Slots */}
      {Object.keys(slotChanges).length > 0 && (
        <div className="level-up-section spell-slots-section">
          <div className="section-title">
            <span className="section-icon">✨</span>
            Spell Slots
          </div>
          <div className="spell-slot-changes">
            {Object.entries(slotChanges).map(([level, change]) => (
              <div key={level} className={`slot-change ${change.newLevel ? 'new-level' : ''}`}>
                <span className="slot-level">Level {level}</span>
                <span className="slot-values">
                  {change.from} → {change.to}
                  <span className="slot-gained">(+{change.gained})</span>
                </span>
                {change.newLevel && <span className="new-level-badge">NEW!</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Spell Level Access */}
      {gainsNewSpellLevel && (
        <div className="level-up-section new-spell-level-section">
          <div className="section-title">
            <span className="section-icon">📖</span>
            New Spell Level Unlocked!
          </div>
          <div className="new-spell-level-info">
            You can now cast <strong>Level {newMaxSpellLevel}</strong> spells!
          </div>
          {availableNewSpells.length > 0 && (
            <button
              className="view-new-spells-btn"
              onClick={() => setShowSpellSelection(true)}
            >
              View {availableNewSpells.length} New Spells Available
            </button>
          )}
        </div>
      )}

      {/* New Features */}
      {newFeatures.length > 0 && (
        <div className="level-up-section features-section">
          <div className="section-title">
            <span className="section-icon">⭐</span>
            New Features
          </div>
          <div className="features-list">
            {newFeatures.map((feature, idx) => (
              <div key={idx} className="new-feature">
                <span className="feature-icon">🔹</span>
                <span className="feature-name">{feature}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ASI or Feat Choice */}
      {isASILevel && (
        <div className="level-up-section asi-section">
          <div className="section-title">
            <span className="section-icon">💪</span>
            Ability Score Improvement
          </div>

          {/* Choice Toggle */}
          <div className="asi-choice-toggle">
            <button
              className={`asi-toggle-btn ${asiChoice === 'asi' ? 'active' : ''}`}
              onClick={() => {
                setAsiChoice('asi');
                setSelectedFeat(null);
              }}
            >
              +2 Ability Scores
            </button>
            <button
              className={`asi-toggle-btn ${asiChoice === 'feat' ? 'active' : ''}`}
              onClick={() => {
                setAsiChoice('feat');
                setSelectedAbilities([]);
              }}
            >
              Feat
            </button>
          </div>

          {/* ASI Selection */}
          {asiChoice === 'asi' && (
            <div className="asi-selection">
              <div className="asi-instructions">
                Select abilities to increase (+1 each, max 20). Click twice for +2 to one ability.
              </div>
              <div className="asi-remaining">
                Points remaining: {2 - selectedAbilities.length}
              </div>
              <div className="ability-grid">
                {ABILITY_SCORES.map(ability => {
                  const current = getAbilityScore(ability.key);
                  const newScore = getNewAbilityScore(ability.key);
                  const increases = selectedAbilities.filter(a => a === ability.key).length;
                  const isMaxed = current >= 20;
                  const canAdd = !isMaxed && (selectedAbilities.length < 2 || increases > 0) && newScore < 20;

                  return (
                    <div
                      key={ability.key}
                      className={`ability-card ${increases > 0 ? 'selected' : ''} ${isMaxed ? 'maxed' : ''} ${!canAdd && increases === 0 ? 'disabled' : ''}`}
                      onClick={() => canAdd && handleAbilitySelect(ability.key)}
                    >
                      <div className="ability-abbr">{ability.abbr}</div>
                      <div className="ability-name">{ability.label}</div>
                      <div className="ability-scores">
                        <span className="ability-current">{current}</span>
                        {increases > 0 && (
                          <>
                            <span className="ability-arrow">→</span>
                            <span className="ability-new">{newScore}</span>
                          </>
                        )}
                      </div>
                      {increases > 0 && (
                        <div className="ability-increase">+{increases}</div>
                      )}
                      {isMaxed && <div className="maxed-badge">MAX</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Feat Selection */}
          {asiChoice === 'feat' && (
            <div className="feat-selection">
              <div className="feat-instructions">
                Select a feat to gain:
              </div>
              <div className="feat-list">
                {COMMON_FEATS.map(feat => (
                  <div
                    key={feat.id}
                    className={`feat-card ${selectedFeat?.id === feat.id ? 'selected' : ''}`}
                    onClick={() => setSelectedFeat(feat)}
                  >
                    <div className="feat-name">{feat.name}</div>
                    <div className="feat-description">{feat.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirm Button */}
      <div className="level-up-actions">
        {hpRollLocked ? (
          <div className="level-up-locked-msg">Choices are locked. Complete level up.</div>
        ) : (
          <button className="level-up-cancel" onClick={onClose}>
            Cancel
          </button>
        )}
        <button
          className="level-up-confirm"
          onClick={handleConfirm}
          disabled={!canConfirm}
        >
          {canConfirm ? 'Confirm Level Up!' : (isASILevel ? 'Select ASI/Feat' : 'Confirm Level Up!')}
        </button>
      </div>

      {/* Spell Selection Modal */}
      {showSpellSelection && (
        <div className="spell-selection-overlay" onClick={() => setShowSpellSelection(false)}>
          <div className="spell-selection-modal" onClick={e => e.stopPropagation()}>
            <div className="spell-selection-header">
              <span>Level {newMaxSpellLevel} Spells</span>
              <button onClick={() => setShowSpellSelection(false)}>✕</button>
            </div>
            <div className="spell-selection-list">
              {availableNewSpells.map((spell, idx) => (
                <div key={spell.id || idx} className="spell-selection-item">
                  <div className="spell-selection-name">{spell.name}</div>
                  <div className="spell-selection-school">{spell.school}</div>
                  <div className="spell-selection-desc">
                    {spell.entries?.[0]?.substring?.(0, 100) || spell.description?.substring?.(0, 100)}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LevelUpPanel;
