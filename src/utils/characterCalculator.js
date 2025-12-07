/**
 * Character Calculator Utility
 * 
 * Centralized calculation system for all derived character stats
 * Implements bonus source tracking for transparency
 * 
 * Phase 2: Automated Calculation Engine Implementation
 */

import {
  calculateProficiencyBonus as calcProfBonus,
  calculateAbilityModifier,
  getTotalAbilityScore,
  calculateAC as calcAC,
  calculateInitiative as calcInit,
  calculateSkillModifier,
  calculatePassiveScore,
  calculateSpellSaveDC as calcSpellSaveDC,
  calculateSpellAttackBonus as calcSpellAttack
} from '../models/PlayerCharacter.js';

/**
 * Centralized Character Calculator
 * Calculates all derived stats and tracks bonus sources
 */
export const CharacterCalculator = {
  /**
   * Recalculate all derived stats for a character
   * @param {Object} character - Player character object
   * @returns {Object} Character with updated calculatedStats
   */
  recalculate(character) {
    if (!character) return character;

    const calculatedStats = {
      proficiencyBonus: this.calculateProficiencyBonus(character.level),
      abilityModifiers: this.calculateAllModifiers(character.abilityScores),
      ac: this.calculateAC(character),
      initiative: this.calculateInitiative(character),
      saves: this.calculateSaves(character),
      skills: this.calculateSkills(character),
      spellSaveDC: this.calculateSpellSaveDC(character),
      spellAttackBonus: this.calculateSpellAttackBonus(character),
      passivePerception: this.calculatePassivePerception(character)
    };

    return {
      ...character,
      calculatedStats,
      updatedAt: Date.now()
    };
  },

  /**
   * Get detailed breakdown of a stat showing all bonus sources
   * @param {Object} character - Player character object
   * @param {string} statType - Type of stat ('abilityScores', 'skills', 'saves', 'ac', etc.)
   * @param {string} statName - Name of the specific stat
   * @returns {Object} Breakdown object with base value and bonuses
   */
  getStatBreakdown(character, statType, statName) {
    if (!character.bonusSources) return { base: 0, bonuses: [], total: 0 };

    const breakdown = {
      base: 0,
      bonuses: [],
      total: 0
    };

    // Get base value based on stat type
    switch (statType) {
      case 'abilityScores':
        breakdown.base = character.abilityScores?.[statName]?.base || 10;
        breakdown.bonuses = character.bonusSources.abilityScores?.[statName] || [];
        break;
      
      case 'skills':
        const skill = character.skills?.[statName];
        if (skill) {
          const abilityMod = this.calculateAbilityModifier(
            getTotalAbilityScore(character.abilityScores[skill.ability])
          );
          breakdown.base = abilityMod;
          breakdown.bonuses = character.bonusSources.skills?.[statName] || [];
          
          // Add proficiency bonus
          if (skill.proficient) {
            const profBonus = this.calculateProficiencyBonus(character.level);
            breakdown.bonuses.push({
              source: 'Proficiency',
              value: profBonus,
              sourceType: 'proficiency'
            });
            
            // Add expertise bonus (double proficiency)
            if (skill.expertise) {
              breakdown.bonuses.push({
                source: 'Expertise',
                value: profBonus,
                sourceType: 'proficiency'
              });
            }
          }
        }
        break;
      
      case 'saves':
        const saveAbility = character.savingThrows?.[statName];
        if (saveAbility) {
          const abilityMod = this.calculateAbilityModifier(
            getTotalAbilityScore(character.abilityScores[statName])
          );
          breakdown.base = abilityMod;
          breakdown.bonuses = character.bonusSources.saves?.[statName] || [];
          
          // Add proficiency bonus
          if (saveAbility.proficient) {
            breakdown.bonuses.push({
              source: 'Proficiency',
              value: this.calculateProficiencyBonus(character.level),
              sourceType: 'proficiency'
            });
          }
        }
        break;
      
      case 'ac':
        breakdown.base = 10;
        breakdown.bonuses = character.bonusSources.ac || [];
        break;
      
      case 'initiative':
        const dexMod = this.calculateAbilityModifier(
          getTotalAbilityScore(character.abilityScores.dexterity)
        );
        breakdown.base = dexMod;
        breakdown.bonuses = character.bonusSources.initiative || [];
        
        // Add any initiative bonuses from combat section
        if (character.combat?.initiativeBonus) {
          breakdown.bonuses.push({
            source: 'Combat Bonus',
            value: character.combat.initiativeBonus,
            sourceType: 'misc'
          });
        }
        break;
      
      default:
        break;
    }

    // Calculate total
    breakdown.total = breakdown.base + breakdown.bonuses.reduce((sum, b) => sum + b.value, 0);

    return breakdown;
  },

  /**
   * Calculate proficiency bonus based on level
   * @param {number} level - Character level (1-20)
   * @returns {number} Proficiency bonus
   */
  calculateProficiencyBonus(level) {
    return calcProfBonus(level);
  },

  /**
   * Calculate ability modifier from score
   * @param {number} score - Ability score
   * @returns {number} Ability modifier
   */
  calculateAbilityModifier(score) {
    return calculateAbilityModifier(score);
  },

  /**
   * Calculate all ability modifiers
   * @param {Object} abilityScores - Object with ability scores
   * @returns {Object} Object with all ability modifiers
   */
  calculateAllModifiers(abilityScores) {
    const modifiers = {};
    
    ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ability => {
      if (abilityScores[ability]) {
        const totalScore = getTotalAbilityScore(abilityScores[ability]);
        modifiers[ability] = calculateAbilityModifier(totalScore);
      }
    });

    return modifiers;
  },

  /**
   * Calculate armor class
   * @param {Object} character - Player character object
   * @returns {number} Total AC
   */
  calculateAC(character) {
    return calcAC(character);
  },

  /**
   * Calculate initiative bonus
   * @param {Object} character - Player character object
   * @returns {number} Initiative bonus
   */
  calculateInitiative(character) {
    return calcInit(character);
  },

  /**
   * Calculate all saving throw bonuses
   * @param {Object} character - Player character object
   * @returns {Object} Object with all saving throw bonuses
   */
  calculateSaves(character) {
    const saves = {};
    
    ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].forEach(ability => {
      const abilityScore = getTotalAbilityScore(character.abilityScores[ability]);
      const abilityMod = calculateAbilityModifier(abilityScore);
      const profBonus = character.savingThrows[ability]?.proficient 
        ? this.calculateProficiencyBonus(character.level) 
        : 0;
      const bonus = character.savingThrows[ability]?.bonus || 0;
      
      saves[ability] = abilityMod + profBonus + bonus;
    });

    return saves;
  },

  /**
   * Calculate all skill bonuses
   * @param {Object} character - Player character object
   * @returns {Object} Object with all skill bonuses
   */
  calculateSkills(character) {
    const skills = {};
    
    Object.keys(character.skills || {}).forEach(skillName => {
      skills[skillName] = calculateSkillModifier(character, skillName);
    });

    return skills;
  },

  /**
   * Calculate spell save DC
   * @param {Object} character - Player character object
   * @returns {number} Spell save DC
   */
  calculateSpellSaveDC(character) {
    return calcSpellSaveDC(character);
  },

  /**
   * Calculate spell attack bonus
   * @param {Object} character - Player character object
   * @returns {number} Spell attack bonus
   */
  calculateSpellAttackBonus(character) {
    return calcSpellAttack(character);
  },

  /**
   * Calculate passive perception
   * @param {Object} character - Player character object
   * @returns {number} Passive perception score
   */
  calculatePassivePerception(character) {
    return calculatePassiveScore(character, 'perception');
  }
};