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
import { getItemType } from './itemUtils.js';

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

    // Phase 2.1: Sync equipment slots from inventory items' equipped flags
    // This ensures that character.equipment is always up-to-date with inventory.items
    const items = character.inventory?.items || [];
    const syncEquipment = {
      armor: null,
      shield: null,
      mainHand: null,
      offHand: null,
      ring1: null,
      ring2: null,
      necklace: null,
      cloak: null,
      boots: null,
      gloves: null,
      belt: null,
      headband: null,
      wondrous: []
    };

    // Calculate total weight
    let totalWeight = 0;
    items.forEach(item => {
      // Calculate weight for this item stack
      const weight = (item.weight || 0) * (item.quantity || 1);
      totalWeight += weight;

      if (!item.equipped) return;

      // Use the slot the item claims it is in, or fall back to determining it
      const slot = item.equippedSlot || this._determineSlot(item);
      if (!slot) return;

      if (slot === 'wondrous') {
        syncEquipment.wondrous = [...(syncEquipment.wondrous || []), item];
      } else if (slot.startsWith('ring')) {
        // Handle dual ring slots
        if (slot === 'ring1') syncEquipment.ring1 = item;
        else if (slot === 'ring2') syncEquipment.ring2 = item;
        else if (!syncEquipment.ring1) syncEquipment.ring1 = item;
        else syncEquipment.ring2 = item;
      } else if (slot === 'mainHand' || slot === 'offHand') {
        // Specific weapon slot handling
        if (slot === 'mainHand') syncEquipment.mainHand = item;
        else syncEquipment.offHand = item;
      } else if (!syncEquipment[slot]) {
        // Standard slot assignment
        syncEquipment[slot] = item;
      }
    });

    // Auto-slotting logic removed to prevent "Ghost Items" bug.
    // If an item has equipped:true but no slot, it should NOT be equipped.
    // The reducer ensures all valid equips have slots.
    // If we really need this for migration, it must only run if slot is strictly compatible.
    // For now: DISABLED.

    const updatedCharacter = {
      ...character,
      equipment: syncEquipment
    };

    const calculatedAC = this.calculateAC(updatedCharacter);
    const calculatedStats = {
      proficiencyBonus: this.calculateProficiencyBonus(updatedCharacter.level),
      abilityModifiers: this.calculateAllModifiers(updatedCharacter.abilityScores),
      ac: calculatedAC,
      initiative: this.calculateInitiative(updatedCharacter),
      saves: this.calculateSaves(updatedCharacter),
      skills: this.calculateSkills(updatedCharacter),
      spellSaveDC: this.calculateSpellSaveDC(updatedCharacter),
      spellAttackBonus: this.calculateSpellAttackBonus(updatedCharacter),
      spellAttackBonus: this.calculateSpellAttackBonus(updatedCharacter),
      passivePerception: this.calculatePassivePerception(updatedCharacter),
      totalWeight: parseFloat(totalWeight.toFixed(1))
    };

    return {
      ...updatedCharacter,
      armorClass: {
        ...(updatedCharacter.armorClass || {}),
        total: calculatedAC
      },
      calculatedStats,
      updatedAt: Date.now()
    };
  },

  /**
   * Internal helper to determine equipment slot based on item properties
   * @private
   */
  _determineSlot(item) {
    if (item.type === 'armor' || ['LA', 'MA', 'HA'].includes(item.type)) {
      return 'armor';
    }
    if (item.subtype === 'shield' || item.type === 'S' || item.type === 'shield') {
      return 'shield';
    }
    if (item.type === 'weapon') {
      // Don't force mainHand here if we can avoid it, but we need a default
      // Returning 'weapon' might be better if the caller can handle it, but for now default to mainHand
      // and let the equip logic handle offHand assignment
      return 'mainHand';
    }
    if (item.subtype === 'ring') return 'ring1';
    if (item.subtype === 'necklace') return 'necklace';
    if (item.subtype === 'cloak') return 'cloak';
    if (item.subtype === 'boots') return 'boots';
    if (item.subtype === 'gloves') return 'gloves';
    if (item.subtype === 'belt') return 'belt';
    if (item.subtype === 'headband') return 'headband';
    if (item.subtype === 'wondrous') return 'wondrous';
    return null;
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
        // Start with base 10 or armor base AC
        const equippedArmor = character.equipment?.armor;
        const armorAC = equippedArmor?.armorData?.ac || equippedArmor?.ac;
        if (armorAC) {
          breakdown.base = armorAC;
          breakdown.bonuses.push({
            source: equippedArmor.name || 'Armor',
            value: 0, // Base already included
            sourceType: 'equipment'
          });
        } else {
          breakdown.base = 10;
        }

        // Add DEX modifier
        const dexScore = getTotalAbilityScore(character.abilityScores?.dexterity);
        let dexMod = this.calculateAbilityModifier(dexScore);

        // Apply armor restrictions on DEX bonus
        const armorType = equippedArmor?.armorData?.armorType || equippedArmor?.armorType;
        if (equippedArmor) {
          if (armorType === 'heavy') {
            dexMod = 0; // Heavy armor: no DEX bonus
          } else if (armorType === 'medium') {
            const maxDex = equippedArmor.armorData?.maxDexBonus || equippedArmor.maxDexBonus || 2;
            dexMod = Math.min(dexMod, maxDex);
          }
        }

        if (dexMod !== 0) {
          breakdown.bonuses.push({
            source: 'DEX Modifier',
            value: dexMod,
            sourceType: 'ability'
          });
        }

        // Add shield bonus
        const equippedShield = character.equipment?.shield;
        const shieldAC = equippedShield?.armorData?.ac || equippedShield?.ac;
        if (shieldAC) {
          breakdown.bonuses.push({
            source: equippedShield.name || 'Shield',
            value: shieldAC,
            sourceType: 'equipment'
          });
        }
        else if (character.armorClass?.shield) {
          breakdown.bonuses.push({
            source: 'Shield',
            value: character.armorClass.shield,
            sourceType: 'equipment'
          });
        }

        // Add misc bonus (Fighting Style: Defense, etc.)
        if (character.armorClass?.bonus) {
          breakdown.bonuses.push({
            source: 'Misc Bonus',
            value: character.armorClass.bonus,
            sourceType: 'misc'
          });
        }

        // Add bonuses from bonusSources
        const acBonusSources = character.bonusSources?.ac || [];
        breakdown.bonuses.push(...acBonusSources);
        break;

      case 'initiative':
        const initDexMod = this.calculateAbilityModifier(
          getTotalAbilityScore(character.abilityScores.dexterity)
        );
        breakdown.base = initDexMod;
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
