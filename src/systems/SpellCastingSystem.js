/**
 * SpellCastingSystem.js
 * Phase 7: Spell Casting Automation System
 * 
 * Core spell casting logic for both Player Characters and Monster NPCs
 * Handles targeting, attack rolls, damage rolls, saving throws, and effects
 */

import { rollDice } from '../utils/dice';
import { calculateAbilityModifier } from '../models/PlayerCharacter';
import { getSpellAnimationConfig, getSpellChargeEffectType, getSpellColor } from '../utils/spellEffects';
import { getEffectiveArmorClass } from '../utils/combatStats';
import {
  getSpellEffectType,
  getSpellEffectDefinition,
  createSpellEffect,
  isLastingSpell,
  calculateHealing,
  EFFECT_TYPES
} from './SpellEffectManager';

/**
 * SpellCastingSystem
 * Manages all spell casting operations for PCs and monsters
 */
export class SpellCastingSystem {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
  }

  /**
   * Extract caster statistics regardless of source (PC or Monster)
   * @param {Object} caster - PlayerCharacter or EntityInstance
   * @returns {Object} { spellAttackBonus, spellSaveDC, spellcastingAbility }
   */
  extractCasterStats(caster) {
    // Check if it's a PlayerCharacter
    if (caster.spellcasting && caster.abilityScores) {
      const abilityName = caster.spellcasting.ability;
      const abilityScore = caster.abilityScores[abilityName]?.base || 10;
      const abilityMod = calculateAbilityModifier(abilityScore);
      const profBonus = caster.proficiencyBonus || 2;

      return {
        spellAttackBonus: abilityMod + profBonus,
        spellSaveDC: 8 + abilityMod + profBonus,
        spellcastingAbility: abilityName,
        abilityModifier: abilityMod
      };
    }

    // Check if it's a Monster EntityInstance
    if (caster.template && caster.template.spellcasting) {
      const spellcasting = caster.template.spellcasting;

      // Extract spell save DC and attack bonus from monster data
      const spellSaveDC = spellcasting.dc || 10;
      const spellAttackBonus = spellcasting.attackBonus || 0;
      const spellcastingAbility = spellcasting.ability || 'int';

      return {
        spellAttackBonus,
        spellSaveDC,
        spellcastingAbility,
        abilityModifier: spellAttackBonus - (caster.template.proficiencyBonus || 2)
      };
    }

    // Fallback for entities without spellcasting
    console.warn('[SpellCastingSystem] Caster has no spellcasting data:', caster);
    return {
      spellAttackBonus: 0,
      spellSaveDC: 10,
      spellcastingAbility: 'int',
      abilityModifier: 0
    };
  }

  /**
   * Check if caster can cast the spell
   * @param {Object} caster - PlayerCharacter or EntityInstance
   * @param {Object} spell - Spell object
   * @param {number} spellLevel - Level to cast at
   * @returns {Object} { canCast: boolean, reason: string }
   */
  canCastSpell(caster, spell, spellLevel) {
    // Cantrips can always be cast
    if (spell.level === 0) {
      return { canCast: true };
    }

    // For PCs: Check spell slots
    if (caster.spellcasting && caster.spellcasting.spellSlots) {
      const slots = caster.spellcasting.spellSlots[spellLevel];
      // Handle different slot data formats
      if (!slots) {
        return { canCast: false, reason: 'No spell slots available at this level' };
      }
      // Plain number format: slots = 4 (total available)
      if (typeof slots === 'number') {
        if (slots <= 0) return { canCast: false, reason: 'No spell slots available' };
      }
      // Object format: { current: 2, max: 4 } where current = remaining
      else if (typeof slots === 'object') {
        const remaining = slots.remaining ?? slots.current ?? (slots.max - (slots.used || 0));
        if (remaining <= 0) return { canCast: false, reason: 'No spell slots available' };
      }

      // Check if prepared (for preparation classes)
      const preparationClasses = ['wizard', 'cleric', 'druid', 'paladin', 'artificer'];
      const isPreparationClass = preparationClasses.some(
        cls => caster.class?.toLowerCase().includes(cls)
      );

      if (isPreparationClass && spell.level > 0) {
        const preparedSpells = caster.spellcasting.preparedSpells || [];
        if (!preparedSpells.includes(spell.id)) {
          return { canCast: false, reason: 'Spell not prepared' };
        }
      }

      return { canCast: true };
    }

    // For Monsters: Check innate casting limits
    if (caster.template && caster.template.spellcasting) {
      const innateSpells = caster.innateSpells || {};
      const spellKey = spell.id || spell.name;

      if (innateSpells[spellKey]) {
        if (innateSpells[spellKey].current >= innateSpells[spellKey].max) {
          return { canCast: false, reason: 'No more uses today' };
        }
      }

      return { canCast: true };
    }

    return { canCast: false, reason: 'Caster cannot cast spells' };
  }

  /**
   * Initiate spell casting workflow
   * @param {Object} caster - PlayerCharacter or EntityInstance
   * @param {Object} spell - Spell object
   * @param {number} spellLevel - Level to cast at (default: spell.level)
   * @returns {Object} Spell casting state
   */
  initiateSpellCast(caster, spell, spellLevel = spell.level) {
    console.log(`[SpellCastingSystem] Initiating ${spell.name} cast by ${caster.name || caster.role}`);

    const canCast = this.canCastSpell(caster, spell, spellLevel);
    if (!canCast.canCast) {
      console.warn(`[SpellCastingSystem] Cannot cast: ${canCast.reason}`);
      return { error: canCast.reason };
    }

    const casterStats = this.extractCasterStats(caster);

    // Determine targeting requirements
    const targetingMode = this.getTargetingMode(spell);

    // Trigger spell charge animation
    this.triggerSpellChargeAnimation(caster, spell);

    // Dispatch to GameContext to activate spell casting overlay
    this.dispatch({
      type: 'INITIATE_SPELL_CAST',
      payload: {
        casterId: caster.id,
        spell,
        spellLevel,
        casterStats,
        targetingMode
      }
    });

    return {
      casterId: caster.id,
      spell,
      spellLevel,
      casterStats,
      targetingMode
    };
  }

  /**
   * Trigger spell charge animation before the actual spell cast
   * @param {Object} caster - Caster entity
   * @param {Object} spell - Spell object
   */
  triggerSpellChargeAnimation(caster, spell) {
    // Determine charge effect type based on spell properties
    const chargeEffectType = getSpellChargeEffectType(spell);

    // Get appropriate colors for this spell type
    const damageType = spell.damageType || (spell.damageInflict && spell.damageInflict[0]);
    const colorConfig = getSpellColor(damageType, spell.school);

    // Dispatch charge animation event
    this.dispatch({
      type: 'TRIGGER_SPELL_CHARGE',
      payload: {
        casterId: caster.id,
        casterPosition: {
          gridX: caster.gridX,
          gridY: caster.gridY
        },
        spellName: spell.name,
        chargeEffectType,
        colorConfig
      }
    });
  }

  /**
   * Determine targeting mode for spell
   * @param {Object} spell - Spell object
   * @returns {Object} { type: 'single'|'multi'|'aoe', shape: string, range: number }
   */
  getTargetingMode(spell) {
    const range = this.parseRange(spell.range);

    // Check for AoE spells
    if (spell.aoe) {
      return {
        type: 'aoe',
        shape: spell.aoe.type, // 'sphere', 'cone', 'line', 'cube', 'cylinder'
        size: spell.aoe.size,
        range
      };
    }

    // Check for XPHB structured range/area data (fallback or primary)
    if (spell.range && typeof spell.range === 'object') {
      if (['cone', 'sphere', 'line', 'radius'].includes(spell.range.type)) {
        return {
          type: 'aoe',
          shape: spell.range.type,
          size: spell.range.distance.amount,
          range: 0 // Usually self origin for cones/lines in this format?
        };
      }
    }

    // Check for multi-target spells (e.g., Magic Missile)
    if (spell.targets && spell.targets > 1) {
      return {
        type: 'multi',
        count: spell.targets,
        range
      };
    }

    // Single target spell
    return {
      type: 'single',
      range
    };
  }

  /**
   * Parse spell range to feet
   * @param {string|number|object} range - Range data
   * @returns {number|string} Range in feet or 'touch'/'self'
   */
  parseRange(range) {
    if (typeof range === 'number') return range;

    if (typeof range === 'string') {
      if (range.toLowerCase().includes('self')) return 'self';
      if (range.toLowerCase().includes('touch')) return 'touch';

      const match = range.match(/(\d+)/);
      return match ? parseInt(match[1], 10) : 60;
    }

    if (typeof range === 'object') {
      // XPHB format: { type: 'point', distance: { type: 'feet', amount: 60 } }
      if (range.distance) {
        if (range.distance.type === 'touch') return 'touch';
        if (range.distance.type === 'self') return 'self';
        if (range.distance.amount) return range.distance.amount;
      }
    }

    return 60;
  }

  /**
   * Suggest valid targets based on spell type
   * @param {Object} spell - Spell object
   * @param {Object} caster - Caster object
   * @param {Object} gameState - Current game state
   * @returns {Array} Array of valid target entities
   */
  suggestTargets(spell, caster, gameState) {
    const range = this.parseRange(spell.range);
    const entitiesInRange = this.getEntitiesInRange(caster, range, gameState);

    // Filter by spell intent
    const spellIntent = this.determineSpellIntent(spell);

    return entitiesInRange.filter(entity => {
      if (spellIntent === 'healing' || spellIntent === 'buff') {
        // Suggest allies
        return entity.isPlayer === caster.isPlayer;
      } else if (spellIntent === 'damage' || spellIntent === 'debuff') {
        // Suggest enemies
        return entity.isPlayer !== caster.isPlayer;
      }
      // Neutral spells suggest all
      return true;
    });
  }

  /**
   * Determine spell intent from spell properties
   * @param {Object} spell - Spell object
   * @returns {string} 'healing' | 'damage' | 'buff' | 'debuff' | 'utility'
   */
  determineSpellIntent(spell) {
    const name = spell.name.toLowerCase();
    const description = (spell.description || '').toLowerCase();

    // Healing spells
    if (name.includes('cure') || name.includes('heal') || name.includes('restoration') ||
      name.includes('revivify') || name.includes('mass heal') ||
      description.includes('regain hit points') || description.includes('restore')) {
      return 'healing';
    }

    // Buff spells (check before damage since some buffs may have savingThrow)
    const buffSpells = ['bless', 'shield of faith', 'heroism', 'aid', 'haste',
      'stoneskin', 'barkskin', 'mirror image', 'invisibility', 'fly',
      'greater invisibility', 'protection from', 'mage armor', 'shield',
      'enhance ability', 'longstrider', 'freedom of movement', 'death ward'];
    if (buffSpells.some(b => name.includes(b)) ||
      description.includes('grant') || description.includes('bonus to')) {
      return 'buff';
    }

    // Debuff spells (check before damage since debuffs often have savingThrow)
    const debuffSpells = ['bane', 'hold person', 'hold monster', 'blindness',
      'deafness', 'bestow curse', 'hex', 'slow', 'faerie fire',
      'entangle', 'web', 'command', 'sleep', 'suggestion',
      'dominate', 'banishment', 'confusion', 'phantasmal'];
    if (debuffSpells.some(d => name.includes(d)) ||
      (spell.savingThrow && !spell.damage && !spell.damageInflict)) {
      return 'debuff';
    }

    // Damage spells
    if (spell.damage || spell.attackRoll || spell.damageInflict ||
      (spell.spellAttack && spell.damageInflict)) {
      return 'damage';
    }

    // Saving throw spells that also have damage
    if (spell.savingThrow && (spell.damage || spell.damageInflict)) {
      return 'damage';
    }

    return 'utility';
  }

  /**
   * Get all entities within range of caster
   * @param {Object} caster - Caster object
   * @param {number|string} range - Range in feet or 'touch'/'self'
   * @param {Object} gameState - Current game state
   * @returns {Array} Array of entities in range
   */
  getEntitiesInRange(caster, range, gameState) {
    let rangeInSquares = 60 / 5;
    if (typeof range === 'number') {
      rangeInSquares = Math.ceil(range / 5);
    } else if (range === 'touch') {
      rangeInSquares = 1.5; // Adjacent (incl diagonals slightly)
    } else if (range === 'self') {
      return [caster];
    }

    const entities = [];

    // Collect all entities (PCs and monsters)
    const allEntities = [
      ...Array.from(gameState.playerCharacters.values()),
      ...Array.from(gameState.entityInstances.values())
    ];

    allEntities.forEach(entity => {
      if (entity.id === caster.id) return; // Skip self for now (handled above if 'self')

      const distance = this.calculateDistance(caster, entity, gameState);
      if (distance <= rangeInSquares) {
        entities.push({ ...entity, distance });
      }
    });

    return entities;
  }

  /**
   * Calculate grid distance between two entities
   * @param {Object} entity1 - First entity
   * @param {Object} entity2 - Second entity
   * @param {Object} gameState - Current game state
   * @returns {number} Distance in grid squares
   */
  calculateDistance(entity1, entity2, gameState) {
    const dx = Math.abs(entity1.gridX - entity2.gridX);
    const dy = Math.abs(entity1.gridY - entity2.gridY);
    return Math.max(dx, dy); // Chebyshev distance (D&D 5e grid)
  }

  /**
   * Validate if target is valid for spell
   * @param {Object} spell - Spell object
   * @param {Object} target - Target entity
   * @param {Object} caster - Caster entity
   * @returns {boolean} True if valid target
   */
  validateTarget(spell, target, caster) {
    // Can't target dead entities
    if (target.hp <= 0) return false;

    // Check range
    const range = this.parseRange(spell.range);

    if (range === 'self') return target.id === caster.id;

    const distance = this.calculateDistance(caster, target, this.gameState);

    if (range === 'touch') {
      return distance <= 1.5;
    }

    if (typeof range === 'number') {
      return distance * 5 <= range;
    }

    return true;
  }

  /**
   * Create AoE template for spell
   * @param {Object} spell - Spell object
   * @param {Object} position - { gridX, gridY } origin position
   * @param {Object} gameState - Current game state
   * @returns {Object} AoE template with affected cells
   */
  createAoETemplate(spell, position, gameState) {
    if (!spell.aoe && (!spell.range || typeof spell.range !== 'object')) return null;

    let type = 'sphere';
    let size = 20;

    if (spell.aoe) {
      type = spell.aoe.type;
      size = spell.aoe.size;
    } else if (spell.range && typeof spell.range === 'object') {
      // XPHB structure support
      if (['cone', 'sphere', 'radius', 'cube', 'line'].includes(spell.range.type)) {
        type = spell.range.type;
        size = spell.range.distance.amount;
      }
    }

    const radiusInSquares = Math.ceil(size / 5);

    switch (type.toLowerCase()) {
      case 'sphere':
      case 'circle':
      case 'radius':
        return this.createCircleTemplate(position, radiusInSquares);

      case 'cone':
        return this.createConeTemplate(position, radiusInSquares);

      case 'line':
        return this.createLineTemplate(position, radiusInSquares, 5);

      case 'cube':
      case 'square':
        return this.createCubeTemplate(position, radiusInSquares);

      default:
        console.warn(`[SpellCastingSystem] Unknown AoE type: ${type}`);
        return this.createCircleTemplate(position, radiusInSquares);
    }
  }

  /**
   * Create circle AoE template
   */
  createCircleTemplate(position, radius) {
    const cells = [];
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance <= radius) {
          cells.push({
            gridX: position.gridX + dx,
            gridY: position.gridY + dy
          });
        }
      }
    }
    return { type: 'circle', cells, origin: position, radius };
  }

  /**
   * Create cone AoE template
   */
  createConeTemplate(position, length) {
    // Simplified cone: 90-degree arc
    const cells = [];
    for (let i = 0; i <= length; i++) {
      const width = Math.ceil(i / 2);
      for (let w = -width; w <= width; w++) {
        cells.push({
          gridX: position.gridX + i,
          gridY: position.gridY + w
        });
      }
    }
    return { type: 'cone', cells, origin: position, length };
  }

  /**
   * Create line AoE template
   */
  createLineTemplate(position, length, width) {
    const cells = [];
    const widthSquares = Math.ceil(width / 5);

    for (let i = 0; i <= length; i++) {
      for (let w = -Math.floor(widthSquares / 2); w <= Math.floor(widthSquares / 2); w++) {
        cells.push({
          gridX: position.gridX + i,
          gridY: position.gridY + w
        });
      }
    }
    return { type: 'line', cells, origin: position, length, width: widthSquares };
  }

  /**
   * Create cube/square AoE template
   */
  createCubeTemplate(position, size) {
    const cells = [];
    for (let dx = 0; dx < size; dx++) {
      for (let dy = 0; dy < size; dy++) {
        cells.push({
          gridX: position.gridX + dx - Math.floor(size / 2),
          gridY: position.gridY + dy - Math.floor(size / 2)
        });
      }
    }
    return { type: 'cube', cells, origin: position, size };
  }

  /**
   * Get all entities in AoE template
   * @param {Object} template - AoE template from createAoETemplate
   * @param {Object} gameState - Current game state
   * @returns {Array} Array of entities in AoE
   */
  getEntitiesInAoE(template, gameState) {
    if (!template) return [];

    const entities = [];
    const allEntities = [
      ...Array.from(gameState.playerCharacters.values()),
      ...Array.from(gameState.entityInstances.values())
    ];

    template.cells.forEach(cell => {
      allEntities.forEach(entity => {
        if (entity.gridX === cell.gridX && entity.gridY === cell.gridY) {
          if (!entities.find(e => e.id === entity.id)) {
            entities.push(entity);
          }
        }
      });
    });

    return entities;
  }

  /**
   * Roll spell attack
   * @param {Object} caster - Caster object
   * @param {Object} spell - Spell object
   * @param {Object} casterStats - Extracted caster stats
   * @returns {Object} Attack roll result
   */
  rollSpellAttack(caster, spell, casterStats) {
    const d20Roll = rollDice('1d20');
    const total = d20Roll.total + casterStats.spellAttackBonus;

    const result = {
      ...d20Roll,
      total,
      bonus: casterStats.spellAttackBonus,
      crit: d20Roll.rolls[0] === 20,
      critFail: d20Roll.rolls[0] === 1
    };

    return result;
  }

  /**
   * Roll spell damage
   * @param {Object} spell - Spell object
   * @param {number} spellLevel - Level spell is cast at
   * @param {boolean} isCrit - Critical hit
   * @returns {Object} Damage roll result
   */
  rollSpellDamage(spell, spellLevel, isCrit = false) {
    if (!spell.damage && !spell.damageInflict) return null;

    let damageFormula = null;
    let damageType = 'force';

    // Handle different damage formats
    if (typeof spell.damage === 'string') {
      // Simple string format: "2d8"
      damageFormula = spell.damage;
      damageType = spell.damageType || 'force';
    } else if (typeof spell.damage === 'object' && spell.damage !== null) {
      // Object format from 5e tools: { type: 'thunder', dice: '2d8', scalingDice: [...] }
      damageType = spell.damage.type || 'force';

      // Check for scalingDice array (level-based damage)
      if (spell.damage.scalingDice && Array.isArray(spell.damage.scalingDice)) {
        // Find the appropriate scaling for the spell level
        const scalingEntry = spell.damage.scalingDice.find(s =>
          s.level === spellLevel || (s.scaling && s.scaling.includes(spellLevel))
        );
        damageFormula = scalingEntry?.dice || spell.damage.dice;
      } else {
        damageFormula = spell.damage.dice;
      }

      // If dice is "varies" or missing, try to get from damageInflict
      if (!damageFormula || damageFormula === 'varies') {
        // For spells like Thunderwave, damage is often in entries
        // Default fallback based on spell level
        const defaultDamage = {
          0: '1d8',  // Cantrip
          1: '2d8',  // 1st level
          2: '3d8',  // 2nd level
          3: '5d8',  // 3rd level
          4: '6d8',  // 4th level
          5: '8d8',  // 5th level
        };
        damageFormula = defaultDamage[spell.level] || '2d8';
      }
    } else if (spell.damageInflict && Array.isArray(spell.damageInflict)) {
      // Some spells store damage type in damageInflict array
      damageType = spell.damageInflict[0] || 'force';
      // Need to extract damage from spell entries or use default
      const defaultDamage = {
        0: '1d8',
        1: '2d8',
        2: '3d8',
        3: '5d8',
        4: '6d8',
        5: '8d8',
      };
      damageFormula = defaultDamage[spell.level] || '2d8';
    }

    if (!damageFormula) {
      console.warn('[SpellCastingSystem] Could not determine damage formula for spell:', spell.name);
      return null;
    }

    // Apply upcasting
    if (spellLevel > spell.level && spell.damagePerLevel) {
      const extraLevels = spellLevel - spell.level;
      damageFormula = `${damageFormula}+${extraLevels}${spell.damagePerLevel}`;
    }

    // Double dice on crit
    if (isCrit) {
      const diceMatch = damageFormula.match(/(\d+)d(\d+)/);
      if (diceMatch) {
        const diceCount = parseInt(diceMatch[1]) * 2;
        damageFormula = damageFormula.replace(/(\d+)d(\d+)/, `${diceCount}d${diceMatch[2]}`);
      }
    }

    const damageRoll = rollDice(damageFormula);

    return {
      ...damageRoll,
      damageType
    };
  }

  /**
   * Roll saving throws for all targets
   * @param {Array} targets - Array of target entities
   * @param {Object} spell - Spell object
   * @param {Object} casterStats - Caster stats with spell DC
   * @returns {Array} Array of save results
   */
  rollSavingThrows(targets, spell, casterStats) {
    if (!spell.savingThrow) return [];

    let saveType = 'dex';
    if (Array.isArray(spell.savingThrow)) {
      saveType = spell.savingThrow[0].toLowerCase();
    } else if (typeof spell.savingThrow === 'string') {
      saveType = spell.savingThrow.toLowerCase();
    }

    const dc = casterStats.spellSaveDC;

    return targets.map(target => {
      const saveModifier = this.getSaveModifier(target, saveType);
      const saveRoll = rollDice('1d20');
      const total = saveRoll.total + saveModifier;
      const success = total >= dc;


      return {
        target,
        saveType,
        roll: saveRoll,
        modifier: saveModifier,
        total,
        dc,
        success
      };
    });
  }

  /**
   * Get saving throw modifier for entity
   * @param {Object} entity - Target entity
   * @param {string} saveType - Save type ('dex', 'con', etc.)
   * @returns {number} Save modifier
   */
  getSaveModifier(entity, saveType) {
    // For PCs
    if (entity.savingThrows && entity.savingThrows[saveType]) {
      return entity.savingThrows[saveType].modifier || 0;
    }

    // For monsters
    if (entity.template && entity.template.saves) {
      const save = entity.template.saves[saveType];
      return save || 0;
    }

    // Fallback to ability modifier
    if (entity.abilityScores && entity.abilityScores[saveType]) {
      return calculateAbilityModifier(entity.abilityScores[saveType].base);
    }

    if (entity.template && entity.template.abilityScores) {
      const score = entity.template.abilityScores[saveType] || 10;
      return calculateAbilityModifier(score);
    }

    return 0;
  }

  /**
   * Execute spell by effect type (buff, debuff, healing, utility, or damage)
   * Routes to appropriate dispatch action based on spell's effect type
   * @param {Object} spell - Spell object
   * @param {Object} caster - Caster entity
   * @param {Array} targets - Target entities
   * @param {number} spellLevel - Level to cast at
   * @param {number} currentRound - Current combat round (for effect duration)
   * @returns {Object} Spell execution results
   */
  executeSpellByEffectType(spell, caster, targets, spellLevel, currentRound = 1) {
    const effectType = getSpellEffectType(spell);
    const casterStats = this.extractCasterStats(caster);

    console.log(`[SpellCastingSystem] Executing ${spell.name} (${effectType}) at level ${spellLevel}`);

    switch (effectType) {
      case EFFECT_TYPES.BUFF: {
        // Create the buff effect
        const effect = createSpellEffect(spell, caster, targets, spellLevel, currentRound);

        // Dispatch APPLY_BUFF action
        this.dispatch({
          type: 'APPLY_BUFF',
          payload: {
            effect,
            targets,
            caster
          }
        });

        // Trigger visual effects
        this.triggerBuffVisualEffects(spell, caster, targets);

        return {
          spell,
          caster,
          targets: targets.map(t => ({ target: t, buffApplied: true })),
          spellLevel,
          effectType
        };
      }

      case EFFECT_TYPES.DEBUFF: {
        // Get the spell definition for save info
        const definition = getSpellEffectDefinition(spell);
        let saveResults = [];

        // Roll saves for each target if spell requires
        if (definition.savingThrow) {
          saveResults = this.rollSavingThrows(targets, spell, casterStats);
        }

        // Create the debuff effect
        const effect = createSpellEffect(spell, caster, targets, spellLevel, currentRound);

        // Dispatch APPLY_DEBUFF action
        this.dispatch({
          type: 'APPLY_DEBUFF',
          payload: {
            effect,
            targets,
            caster,
            saveResults
          }
        });

        // Trigger visual effects
        this.triggerDebuffVisualEffects(spell, caster, targets, saveResults);

        return {
          spell,
          caster,
          targets: targets.map((t, i) => ({
            target: t,
            saveResult: saveResults[i],
            debuffApplied: !saveResults[i]?.success
          })),
          spellLevel,
          effectType
        };
      }

      case EFFECT_TYPES.HEALING: {
        // Calculate healing for each target
        const healingRolls = targets.map(() => calculateHealing(spell, caster, spellLevel));

        // Dispatch APPLY_HEALING action
        this.dispatch({
          type: 'APPLY_HEALING',
          payload: {
            caster,
            targets,
            spellName: spell.name,
            healingRolls
          }
        });

        // Trigger visual effects
        this.triggerHealingVisualEffects(spell, caster, targets, healingRolls);

        return {
          spell,
          caster,
          targets: targets.map((t, i) => ({
            target: t,
            healing: healingRolls[i]
          })),
          spellLevel,
          effectType
        };
      }

      case EFFECT_TYPES.UTILITY:
      case EFFECT_TYPES.MOVEMENT:
      case EFFECT_TYPES.SUMMONING: {
        // Dispatch CAST_UTILITY_SPELL action
        this.dispatch({
          type: 'CAST_UTILITY_SPELL',
          payload: {
            caster,
            spell,
            spellLevel,
            targets
          }
        });

        if (isLastingSpell(spell)) {
          const effectTargets = targets.length > 0 ? targets : [caster];
          this.dispatch({
            type: 'APPLY_PERSISTENT_EFFECT',
            payload: {
              effect: createSpellEffect(spell, caster, effectTargets, spellLevel, currentRound),
              targets: effectTargets,
              caster
            }
          });
        }

        // Trigger visual effects
        this.triggerUtilityVisualEffects(spell, caster, targets);

        return {
          spell,
          caster,
          targets: targets.map(t => ({ target: t, utilityApplied: true })),
          spellLevel,
          effectType
        };
      }

      case EFFECT_TYPES.DAMAGE:
      case EFFECT_TYPES.CONTROL:
      default: {
        const result = this.executeDamageSpell(spell, caster, targets, spellLevel, casterStats);
        if (isLastingSpell(spell)) {
          const effectTargets = targets.length > 0 ? targets : [caster];
          this.dispatch({
            type: 'APPLY_PERSISTENT_EFFECT',
            payload: {
              effect: createSpellEffect(spell, caster, effectTargets, spellLevel, currentRound),
              targets: effectTargets,
              caster
            }
          });
        }
        return result;
      }
    }
  }

  /**
   * Execute a damage-dealing spell
   * @param {Object} spell - Spell object
   * @param {Object} caster - Caster entity
   * @param {Array} targets - Target entities
   * @param {number} spellLevel - Level to cast at
   * @param {Object} casterStats - Pre-extracted caster stats
   * @returns {Object} Complete spell execution results
   */
  executeDamageSpell(spell, caster, targets, spellLevel, casterStats) {
    const results = {
      spell,
      caster,
      targets: [],
      spellLevel,
      effectType: EFFECT_TYPES.DAMAGE
    };

    // Handle spell attack spells
    if (spell.attackRoll || spell.spellAttack) {
      targets.forEach(target => {
        const attackRoll = this.rollSpellAttack(caster, spell, casterStats);
        const hit = attackRoll.total >= getEffectiveArmorClass(target, this.gameState);

        let damage = null;
        if (hit || attackRoll.crit) {
          damage = this.rollSpellDamage(spell, spellLevel, attackRoll.crit);
        }

        results.targets.push({
          target,
          attackRoll,
          hit,
          damage
        });
      });
    }
    // Handle saving throw spells
    else if (spell.savingThrow) {
      const saveResults = this.rollSavingThrows(targets, spell, casterStats);

      saveResults.forEach(saveResult => {
        let damage = null;
        if (spell.damage || (spell.damageInflict && spell.damageInflict.length > 0)) {
          const fullDamage = this.rollSpellDamage(spell, spellLevel);
          if (fullDamage) {
            // Half damage on successful save (if applicable)
            const halfOnSave = spell.halfDamageOnSave !== false; // default true if damage spell
            damage = {
              ...fullDamage,
              total: halfOnSave && saveResult.success
                ? Math.floor(fullDamage.total / 2)
                : fullDamage.total
            };
          }
        }

        results.targets.push({
          target: saveResult.target,
          saveResult,
          damage
        });
      });
    }
    // Automatic effect spells (no attack or save)
    else {
      targets.forEach(target => {
        let damage = null;
        if (spell.damage || (spell.damageInflict && spell.damageInflict.length > 0)) {
          damage = this.rollSpellDamage(spell, spellLevel);
        }

        results.targets.push({
          target,
          damage,
          autoHit: true
        });
      });
    }

    // Apply effects
    this.applySpellEffects(results);

    // Trigger visual effects
    this.triggerVisualEffects(results);

    return results;
  }

  /**
   * Trigger visual effects for buff spells
   */
  triggerBuffVisualEffects(spell, caster, targets) {
    const animationConfig = getSpellAnimationConfig(spell);

    this.dispatch({
      type: 'TRIGGER_SPELL_ANIMATION',
      payload: {
        spellName: spell.name,
        animationConfig: { ...animationConfig, effectType: 'buff' },
        caster: {
          id: caster.id,
          gridX: caster.gridX,
          gridY: caster.gridY
        },
        targets: targets.map(t => ({
          id: t.id,
          gridX: t.gridX,
          gridY: t.gridY,
          hit: true,
          buffed: true
        }))
      }
    });
  }

  /**
   * Trigger visual effects for debuff spells
   */
  triggerDebuffVisualEffects(spell, caster, targets, saveResults) {
    const animationConfig = getSpellAnimationConfig(spell);

    this.dispatch({
      type: 'TRIGGER_SPELL_ANIMATION',
      payload: {
        spellName: spell.name,
        animationConfig: { ...animationConfig, effectType: 'debuff' },
        caster: {
          id: caster.id,
          gridX: caster.gridX,
          gridY: caster.gridY
        },
        targets: targets.map((t, i) => ({
          id: t.id,
          gridX: t.gridX,
          gridY: t.gridY,
          hit: !saveResults[i]?.success,
          evaded: saveResults[i]?.success,
          debuffed: !saveResults[i]?.success
        }))
      }
    });
  }

  /**
   * Trigger visual effects for healing spells
   */
  triggerHealingVisualEffects(spell, caster, targets, healingRolls) {
    const animationConfig = getSpellAnimationConfig(spell);

    this.dispatch({
      type: 'TRIGGER_SPELL_ANIMATION',
      payload: {
        spellName: spell.name,
        animationConfig: { ...animationConfig, effectType: 'healing' },
        caster: {
          id: caster.id,
          gridX: caster.gridX,
          gridY: caster.gridY
        },
        targets: targets.map((t, i) => ({
          id: t.id,
          gridX: t.gridX,
          gridY: t.gridY,
          hit: true,
          healed: true,
          healingAmount: healingRolls[i]
        }))
      }
    });
  }

  /**
   * Trigger visual effects for utility spells
   */
  triggerUtilityVisualEffects(spell, caster, targets) {
    const animationConfig = getSpellAnimationConfig(spell);

    this.dispatch({
      type: 'TRIGGER_SPELL_ANIMATION',
      payload: {
        spellName: spell.name,
        animationConfig: { ...animationConfig, effectType: 'utility' },
        caster: {
          id: caster.id,
          gridX: caster.gridX,
          gridY: caster.gridY
        },
        targets: targets.map(t => ({
          id: t.id,
          gridX: t.gridX,
          gridY: t.gridY,
          hit: true
        }))
      }
    });
  }

  /**
   * Execute full spell casting
   * @param {Object} spell - Spell object
   * @param {Object} caster - Caster entity
   * @param {Array} targets - Target entities
   * @param {number} spellLevel - Level to cast at
   * @param {number} currentRound - Current combat round (optional)
   * @returns {Object} Complete spell execution results
   */
  executeSpell(spell, caster, targets, spellLevel, currentRound = 1) {
    // Consume spell slot if it's a leveled spell (not a cantrip)
    const scriptoriumSpell = spell.spell || spell;
    const isScriptoriumCast = scriptoriumSpell._castFromScriptorium === true &&
      (scriptoriumSpell._scriptoriumUsesRemaining || 0) > 0;
    if (isScriptoriumCast) {
      this.dispatch({
        type: 'CONSUME_SCRIPTORIUM_CAST',
        payload: {
          characterId: caster.id,
          spellId: scriptoriumSpell._scriptoriumSpellId || scriptoriumSpell.id
        }
      });
    } else if (spellLevel > 0 && caster.isPlayer && spell._castFromScroll !== true) {
      this.dispatch({
        type: 'USE_SPELL_SLOT',
        payload: {
          characterId: caster.id,
          slotLevel: spellLevel
        }
      });

      // Mark action as used (casting a spell uses your action)
      this.dispatch({ type: 'USE_ACTION' });
    }

    // Route by effect type for non-damage spells
    const effectType = getSpellEffectType(spell);

    // If the spell is a buff, debuff, healing, or utility - use the new routing
    if ([EFFECT_TYPES.BUFF, EFFECT_TYPES.DEBUFF, EFFECT_TYPES.HEALING, EFFECT_TYPES.UTILITY, EFFECT_TYPES.MOVEMENT, EFFECT_TYPES.SUMMONING].includes(effectType)) {
      return this.executeSpellByEffectType(spell, caster, targets, spellLevel, currentRound);
    }

    // For damage spells, use the existing logic (with minor refactoring)
    console.log(`[SpellCastingSystem] Executing ${spell.name} at level ${spellLevel}`);

    const casterStats = this.extractCasterStats(caster);
    const results = {
      spell,
      caster,
      targets: [],
      spellLevel
    };

    // Handle spell attack spells
    if (spell.attackRoll || spell.spellAttack) {
      targets.forEach(target => {
        const attackRoll = this.rollSpellAttack(caster, spell, casterStats);
        const hit = attackRoll.total >= getEffectiveArmorClass(target, this.gameState);

        let damage = null;
        if (hit || attackRoll.crit) {
          damage = this.rollSpellDamage(spell, spellLevel, attackRoll.crit);
        }

        results.targets.push({
          target,
          attackRoll,
          hit,
          damage
        });
      });
    }
    // Handle saving throw spells
    else if (spell.savingThrow) {
      const saveResults = this.rollSavingThrows(targets, spell, casterStats);

      saveResults.forEach(saveResult => {
        let damage = null;
        if (spell.damage || (spell.damageInflict && spell.damageInflict.length > 0)) {
          const fullDamage = this.rollSpellDamage(spell, spellLevel);
          if (fullDamage) {
            // Half damage on successful save (if applicable)
            const halfOnSave = spell.halfDamageOnSave !== false; // default true if damage spell
            damage = {
              ...fullDamage,
              total: halfOnSave && saveResult.success
                ? Math.floor(fullDamage.total / 2)
                : fullDamage.total
            };
          }
        }

        results.targets.push({
          target: saveResult.target,
          saveResult,
          damage
        });
      });
    }
    // Automatic effect spells (no attack or save)
    else {
      targets.forEach(target => {
        let damage = null;
        if (spell.damage || (spell.damageInflict && spell.damageInflict.length > 0)) {
          damage = this.rollSpellDamage(spell, spellLevel);
        }

        results.targets.push({
          target,
          damage,
          autoHit: true
        });
      });
    }

    // Apply effects
    this.applySpellEffects(results);

    // Trigger visual effects
    this.triggerVisualEffects(results);

    return results;
  }

  /**
   * Trigger visual effects for the spell
   * @param {Object} results - Spell execution results
   */
  triggerVisualEffects(results) {
    const { spell, caster, targets } = results;

    const animationConfig = getSpellAnimationConfig(spell);

    // Prepare target data (position, hit status)
    const targetData = targets.map(t => ({
      id: t.target.id,
      gridX: t.target.gridX,
      gridY: t.target.gridY,
      hit: t.hit || t.autoHit || (t.saveResult && !t.saveResult.success),
      evaded: t.saveResult && t.saveResult.success && spell.save && !spell.damage, // E.g. fully evaded
      missed: t.hit === false
    }));

    this.dispatch({
      type: 'TRIGGER_SPELL_ANIMATION',
      payload: {
        spellName: spell.name,
        animationConfig,
        caster: {
          id: caster.id,
          gridX: caster.gridX,
          gridY: caster.gridY
        },
        targets: targetData
      }
    });
  }

  /**
   * Apply spell effects to targets
   * @param {Object} results - Spell execution results
   */
  applySpellEffects(results) {
    const damagedTargets = results.targets.filter(result => result.damage?.total > 0);
    const hitAllyAndEnemy = damagedTargets.some(result => result.target.isPlayer) &&
      damagedTargets.some(result => !result.target.isPlayer);

    if (results.caster.isPlayer) {
      this.dispatch({
        type: 'PROCESS_PERSONAL_MISSION_EVENT',
        payload: { characterId: results.caster.id, event: { type: 'SPELL_CAST', spellName: results.spell.name } }
      });
      if (hitAllyAndEnemy) {
        this.dispatch({
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: { characterId: results.caster.id, event: { type: 'FRIENDLY_FIRE', spellName: results.spell.name } }
        });
      }
    }

    results.targets.forEach(targetResult => {
      const target = targetResult.target;

      // Apply damage - handle both hp and hitPoints.current formats
      if (targetResult.damage && targetResult.damage.total > 0) {
        const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
        const totalDamage = targetResult.damage.total;
        const newHp = Math.max(0, currentHp - totalDamage);

        this.dispatch({
          type: 'UPDATE_HP',
          payload: {
            entityId: target.id,
            newHp,
            isPlayer: target.isPlayer
          }
        });

        // Record combat stats for victory screen
        const currentRound = this.gameState?.rightPanel?.round || 1;
        this.dispatch({
          type: 'RECORD_COMBAT_DAMAGE',
          payload: {
            attackerId: results.caster.id,
            targetId: target.id,
            damage: totalDamage,
            damageType: targetResult.damage.damageType || 'force',
            weapon: results.spell.name,
            isSpell: true,
            isCritical: targetResult.attackRoll?.crit || false,
            isRanged: true,
            isFriendlyFire: results.caster.isPlayer && target.isPlayer,
            round: currentRound,
            attackerName: results.caster.name,
            targetName: target.name
          }
        });

        // Track personal missions
        if (results.caster.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: results.caster.id,
              event: {
                type: 'DAMAGE_DEALT',
                amount: totalDamage,
                targetId: target.id,
                targetIsHighestCR: !target.isPlayer && (target.cr || 0) >= Math.max(...(this.gameState?.enemies || []).map(enemy => enemy.cr || 0), 0),
                targetIsElite: !target.isPlayer && (target.isElite || target.type === 'elite' || target.type === 'boss' || (target.cr || 0) >= 5),
                whileUnderCondition: (results.caster.statusEffects || []).some(effect => effect?.isDebuff || effect?.type === 'condition')
              }
            }
          });
        }

        if (target.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: target.id,
              event: { type: 'DAMAGE_TAKEN', amount: totalDamage, currentHp: newHp, maxHp: target.hitPoints?.max ?? target.maxHp }
            }
          });
          if (targetResult.attackRoll?.crit) {
            this.dispatch({
              type: 'BROADCAST_PERSONAL_MISSION_EVENT',
              payload: { excludeCharacterId: target.id, event: { type: 'ALLY_CRITICAL_HIT', allyId: target.id } }
            });
          }
          if (targetResult.saveResult && !targetResult.saveResult.success) {
            this.dispatch({
              type: 'BROADCAST_PERSONAL_MISSION_EVENT',
              payload: { excludeCharacterId: target.id, event: { type: 'ALLY_FAILED_SAVE', allyId: target.id } }
            });
          }
        }

        const helpingCharacterId = this.gameState?.helpAdvantage?.[results.caster.id]?.helperId;
        if (results.caster.isPlayer && helpingCharacterId) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: helpingCharacterId,
              event: { type: 'ALLY_HIT_WITH_ADVANTAGE', advantageFromCharacter: helpingCharacterId, targetId: target.id }
            }
          });
        }

        if (results.caster.isPlayer && target.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: results.caster.id,
              event: { type: 'ALLY_DAMAGE_DEALT', amount: totalDamage, targetId: target.id }
            }
          });
        }

        // Check for kill
        if (newHp <= 0) {
          this.dispatch({
            type: 'RECORD_COMBAT_KILL',
            payload: {
              killerId: results.caster.id,
              enemyId: target.id,
              round: currentRound,
              weapon: results.spell.name,
              killerName: results.caster.name
            }
          });

          if (results.caster.isPlayer) {
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: {
                characterId: results.caster.id,
                event: {
                  type: 'KILL',
                  targetId: target.id,
                  isKillingBlow: true,
                  targetPreviousHp: currentHp,
                  targetMaxHp: target.hitPoints?.max || target.maxHp || currentHp
                }
              }
            });
          }

          if (target.isPlayer) {
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: {
                characterId: target.id,
                event: { type: 'DROPPED_TO_ZERO' }
              }
            });
          }
        }

        // Combat log
        this.dispatch({
          type: 'COMBAT_LOG',
          payload: {
            entity: target.name || target.role,
            action: 'spell_damage',
            spell: results.spell.name,
            damage: totalDamage,
            damageType: targetResult.damage.damageType
          }
        });
      }

      // Apply healing (if spell heals)
      if (results.spell.healing) {
        const healRoll = rollDice(results.spell.healing);
        const healAmount = healRoll.total;
        const maxHp = target.maxHp || target.hp || 100;
        const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
        const newHp = Math.min(maxHp, currentHp + healAmount);

        this.dispatch({
          type: 'UPDATE_HP',
          payload: {
            entityId: target.id,
            newHp,
            isPlayer: target.isPlayer
          }
        });

        this.dispatch({
          type: 'RECORD_COMBAT_HEALING',
          payload: {
            healerId: results.caster.id,
            targetId: target.id,
            amount: healAmount,
            spell: results.spell.name
          }
        });

        if (target.isPlayer && currentHp <= 0 && newHp > 0) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: target.id,
              event: { type: 'REVIVED' }
            }
          });

          if (results.caster.isPlayer && results.caster.id !== target.id) {
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: {
                characterId: results.caster.id,
                event: { type: 'REVIVE_ALLY' }
              }
            });
          }
        }

        if (results.caster.isPlayer && target.isPlayer && results.caster.id !== target.id) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: { characterId: results.caster.id, event: { type: 'HEAL_ALLY', targetId: target.id, amount: healAmount } }
          });
        }

        this.dispatch({
          type: 'COMBAT_LOG',
          payload: {
            entity: target.name || target.role,
            action: 'spell_healing',
            spell: results.spell.name,
            healing: healAmount
          }
        });
      }

      // Apply status effects (if spell has conditions)
      if (results.spell.conditions && results.spell.conditions.length > 0) {
        results.spell.conditions.forEach(condition => {
          this.dispatch({
            type: 'ADD_STATUS_EFFECT',
            payload: {
              entityId: target.id,
              effect: {
                type: condition,
                duration: results.spell.duration || 1,
                source: results.spell.name
              },
              isPlayer: target.isPlayer
            }
          });
          if (results.caster.isPlayer) {
            const lostActionConditions = ['stunned', 'paralyzed', 'incapacitated', 'unconscious', 'petrified'];
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: {
                characterId: results.caster.id,
                event: {
                  type: 'CONDITION_APPLIED',
                  targetId: target.id,
                  targetIsAlly: Boolean(target.isPlayer),
                  causesLostAction: lostActionConditions.includes(String(condition).toLowerCase()),
                  dealtDamageThisTurn: Boolean(targetResult.damage?.total > 0)
                }
              }
            });
          }
        });
      }
    });
  }
}

export default SpellCastingSystem;
