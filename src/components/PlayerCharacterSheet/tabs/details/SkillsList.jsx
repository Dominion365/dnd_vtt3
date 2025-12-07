import React from 'react';
import { useGame } from '../../../../context/GameContext';
import { calculateSkillModifier, calculateAbilityModifier, getTotalAbilityScore, calculateProficiencyBonus } from '../../../../models/PlayerCharacter';
import { useDice } from '../../../../hooks/useDice';
import ClickableRoll from '../../ClickableRoll';
import BonusBadge from '../../BonusBadge';
import { getBonusSources } from '../../../../utils/bonusEngine';
import '../../PCSheet.css';

/**
 * SkillsList - Display all 18 D&D 5e skills with proficiency toggles and roll buttons
 * Phase 5-6: Details Tab
 */

// Skill configuration matching PlayerCharacter.js structure
const SKILLS_CONFIG = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'dexterity', abilityShort: 'DEX' },
  { key: 'animalHandling', label: 'Animal Handling', ability: 'wisdom', abilityShort: 'WIS' },
  { key: 'arcana', label: 'Arcana', ability: 'intelligence', abilityShort: 'INT' },
  { key: 'athletics', label: 'Athletics', ability: 'strength', abilityShort: 'STR' },
  { key: 'deception', label: 'Deception', ability: 'charisma', abilityShort: 'CHA' },
  { key: 'history', label: 'History', ability: 'intelligence', abilityShort: 'INT' },
  { key: 'insight', label: 'Insight', ability: 'wisdom', abilityShort: 'WIS' },
  { key: 'intimidation', label: 'Intimidation', ability: 'charisma', abilityShort: 'CHA' },
  { key: 'investigation', label: 'Investigation', ability: 'intelligence', abilityShort: 'INT' },
  { key: 'medicine', label: 'Medicine', ability: 'wisdom', abilityShort: 'WIS' },
  { key: 'nature', label: 'Nature', ability: 'intelligence', abilityShort: 'INT' },
  { key: 'perception', label: 'Perception', ability: 'wisdom', abilityShort: 'WIS' },
  { key: 'performance', label: 'Performance', ability: 'charisma', abilityShort: 'CHA' },
  { key: 'persuasion', label: 'Persuasion', ability: 'charisma', abilityShort: 'CHA' },
  { key: 'religion', label: 'Religion', ability: 'intelligence', abilityShort: 'INT' },
  { key: 'sleightOfHand', label: 'Sleight of Hand', ability: 'dexterity', abilityShort: 'DEX' },
  { key: 'stealth', label: 'Stealth', ability: 'dexterity', abilityShort: 'DEX' },
  { key: 'survival', label: 'Survival', ability: 'wisdom', abilityShort: 'WIS' }
];

const SkillsList = ({ character }) => {
  const { state, dispatch } = useGame();
  const { roll } = useDice();

  // Calculate skill bonus
  const calculateBonus = (skillKey) => {
    const skill = character.skills?.[skillKey];
    if (!skill) return 0;

    const abilityScoreData = character.abilityScores?.[skill.ability];
    if (!abilityScoreData) return 0;
    
    const abilityScore = getTotalAbilityScore(abilityScoreData);
    const abilityMod = calculateAbilityModifier(abilityScore);
    const profBonus = calculateProficiencyBonus(character.level);

    let bonus = abilityMod + (skill.bonus || 0);
    if (skill.expertise) {
      bonus += profBonus * 2;
    } else if (skill.proficient) {
      bonus += profBonus;
    }

    return bonus;
  };

  // Toggle proficiency (none -> proficient -> expertise -> none)
  const toggleProficiency = (skillKey) => {
    dispatch({
      type: 'TOGGLE_SKILL_PROFICIENCY',
      payload: { characterId: character.id, skillKey }
    });
  };

  // Roll skill check
  const rollSkill = (skillKey, skillLabel) => {
    const bonus = calculateBonus(skillKey);
    const notation = `1d20${bonus >= 0 ? '+' : ''}${bonus}`;
    
    const result = roll(notation, { character, forceRoll: true });
    
    // Handle both Promise (confirmation dialog) and direct result
    if (result && typeof result.then === 'function') {
      // It's a Promise - wait for it to resolve
      result.then(resolvedResult => {
        if (resolvedResult && resolvedResult.rolls && resolvedResult.rolls.length > 0) {
          dispatch({
            type: 'ADD_DICE_ROLL_LOG',
            payload: {
              id: `roll-${Date.now()}-${Math.random()}`,
              user: character.name || 'Player',
              character: character,
              purpose: `${skillLabel} Check`,
              rollType: 'skill',
              dieType: 'd20',
              notation: notation,
              modifier: bonus,
              result: resolvedResult,
              total: resolvedResult.total,
              timestamp: Date.now()
            }
          });
        }
      });
    } else if (result && result.rolls && result.rolls.length > 0) {
      // Direct result (2D dice or 3D dice disabled)
      dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `roll-${Date.now()}-${Math.random()}`,
          user: character.name || 'Player',
          character: character,
          purpose: `${skillLabel} Check`,
          rollType: 'skill',
          dieType: 'd20',
          notation: notation,
          modifier: bonus,
          result: result,
          total: result.total,
          timestamp: Date.now()
        }
      });
    }
  };

  // Get proficiency indicator
  const getProficiencyIndicator = (skill) => {
    if (!skill) return '○'; // Hollow circle for undefined skill
    if (skill.expertise) return '◆'; // Diamond for expertise
    if (skill.proficient) return '●'; // Filled circle for proficient
    return '○'; // Hollow circle for none
  };

  return (
    <div className="pc-skills-list">
      <div className="pc-skills-header">
        <h3>Skills</h3>
      </div>
      <div className="pc-skills-items">
        {SKILLS_CONFIG.map(config => {
          const skill = character.skills?.[config.key] || { proficient: false, expertise: false };
          const bonus = calculateBonus(config.key);
          const indicator = getProficiencyIndicator(skill);

          return (
            <ClickableRoll
              key={config.key}
              rollType="skill"
              label={`${config.label} Check`}
              modifier={bonus}
              onRoll={() => rollSkill(config.key, config.label)}
              disabled={state.editMode}
            >
              <div className="pc-skill-row">
                <button
                  className="pc-skill-proficiency-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleProficiency(config.key);
                  }}
                  title={skill.expertise ? 'Expertise' : skill.proficient ? 'Proficient' : 'Not Proficient'}
                >
                  {indicator}
                </button>
                <span className="pc-skill-name">
                  {config.label}
                  {skill.proficient && (
                    <span
                      className="prof-badge"
                      title={`Proficiency from ${skill.source || 'character creation'}`}
                    >
                      ●
                    </span>
                  )}
                </span>
                <span className="pc-skill-ability">
                  ({config.abilityShort})
                </span>
                <span className="pc-skill-bonus">
                  {bonus >= 0 ? '+' : ''}{bonus}
                  <BonusBadge
                    bonuses={getBonusSources(character, 'skills', config.key)}
                    statName={config.label}
                  />
                </span>
              </div>
            </ClickableRoll>
          );
        })}
      </div>
    </div>
  );
};

export default SkillsList;