
/**
 * WeaponSystem.js
 *
 * Handles physical combat actions: parsing weapon attacks, rolling dice, and applying damage.
 * Mirrors SpellCastingSystem for weapon attacks.
 * 
 * Now supports 3D dice integration and chat logging via diceRollIntegration utility.
 */

import { rollDice } from '../utils/dice';
import { calculateAbilityModifier } from '../models/PlayerCharacter';
import {
  rollDiceWithIntegration,
  rollMonsterAttack,
  rollMonsterDamage,
  performAttackSequence,
  getPlayerDicePosition,
  getPlayerHudColor
} from '../utils/diceRollIntegration';
import { normalizeDamageType, getWeaponDamageType } from '../utils/damageTypeUtils';
import { calculateAbilityModifier as calcAbilityMod } from '../models/PlayerCharacter';
import { generateCombatNarration } from '../utils/monsterActionTextGenerator';
import { getEffectiveArmorClass } from '../utils/combatStats';

/**
 * Apply damage resistance/immunity to incoming damage
 * @param {Object} target - The entity receiving damage
 * @param {number} damage - Raw damage amount
 * @param {string} damageType - Type of damage (fire, cold, slashing, etc.)
 * @returns {Object} { finalDamage: number, isResisted: boolean, isImmune: boolean, isVulnerable: boolean }
 */
export function applyDamageModifiers(target, damage, damageType) {
  if (!damageType || damage <= 0) {
    return { finalDamage: damage, isResisted: false, isImmune: false, isVulnerable: false };
  }

  const damageTypeLower = damageType.toLowerCase();

  // Get resistances, immunities, and vulnerabilities from various formats
  const resistances = parseResistances(target.template?.resist || target.resist || []);
  const immunities = parseResistances(target.template?.immune || target.immune || []);
  const vulnerabilities = parseResistances(target.template?.vulnerable || target.vulnerable || []);

  // Check immunity first (takes priority)
  if (immunities.includes(damageTypeLower)) {
    console.log(`[Damage] ${target.name} is IMMUNE to ${damageType} damage - 0 damage dealt`);
    return { finalDamage: 0, isResisted: false, isImmune: true, isVulnerable: false };
  }

  // Check vulnerability (double damage)
  if (vulnerabilities.includes(damageTypeLower)) {
    const finalDamage = damage * 2;
    console.log(`[Damage] ${target.name} is VULNERABLE to ${damageType} damage - ${damage} -> ${finalDamage}`);
    return { finalDamage, isResisted: false, isImmune: false, isVulnerable: true };
  }

  // Check resistance (half damage)
  if (resistances.includes(damageTypeLower)) {
    const finalDamage = Math.floor(damage / 2);
    console.log(`[Damage] ${target.name} RESISTS ${damageType} damage - ${damage} -> ${finalDamage}`);
    return { finalDamage, isResisted: true, isImmune: false, isVulnerable: false };
  }

  return { finalDamage: damage, isResisted: false, isImmune: false, isVulnerable: false };
}

/**
 * Parse resistance/immunity arrays from 5etools format
 * Handles various formats: string[], object[], nested objects
 * @param {Array|Object} data - Resistance data
 * @returns {string[]} Array of damage type strings
 */
function parseResistances(data) {
  if (!data) return [];

  // If it's already an array of strings
  if (Array.isArray(data)) {
    const result = [];
    for (const item of data) {
      if (typeof item === 'string') {
        result.push(item.toLowerCase());
      } else if (typeof item === 'object' && item !== null) {
        // Handle 5etools conditional resistance format: { resist: ["fire"], note: "from magic weapons" }
        if (item.resist && Array.isArray(item.resist)) {
          for (const r of item.resist) {
            if (typeof r === 'string') result.push(r.toLowerCase());
          }
        }
        // Handle { immune: ["cold"] } format
        if (item.immune && Array.isArray(item.immune)) {
          for (const r of item.immune) {
            if (typeof r === 'string') result.push(r.toLowerCase());
          }
        }
        // Handle { vulnerable: ["fire"] } format
        if (item.vulnerable && Array.isArray(item.vulnerable)) {
          for (const r of item.vulnerable) {
            if (typeof r === 'string') result.push(r.toLowerCase());
          }
        }
      }
    }
    return result;
  }

  // If it's an object (single resistance entry)
  if (typeof data === 'object' && data !== null) {
    if (data.resist && Array.isArray(data.resist)) {
      return data.resist.map(r => r.toLowerCase());
    }
  }

  return [];
}

/**
 * Check if an entity has Magic Resistance trait
 * Grants advantage on saving throws against spells and magical effects
 * @param {Object} entity - The entity to check
 * @returns {boolean} True if entity has Magic Resistance
 */
export function hasMagicResistance(entity) {
  const traits = entity.template?.trait || entity.traits || entity.trait || [];

  if (Array.isArray(traits)) {
    for (const trait of traits) {
      const name = (trait.name || trait).toString().toLowerCase();
      if (name.includes('magic resistance')) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Check if an entity has Legendary Resistance and uses remaining
 * @param {Object} entity - The entity to check
 * @returns {Object} { hasLegendaryResistance: boolean, usesRemaining: number }
 */
export function getLegendaryResistance(entity) {
  const traits = entity.template?.trait || entity.traits || entity.trait || [];

  if (Array.isArray(traits)) {
    for (const trait of traits) {
      const name = (trait.name || trait).toString().toLowerCase();
      if (name.includes('legendary resistance')) {
        // Parse uses from name like "Legendary Resistance (3/Day)"
        const usesMatch = name.match(/\((\d+)\/day\)/i);
        const maxUses = usesMatch ? parseInt(usesMatch[1]) : 3;

        // Check current uses remaining (tracked on entity)
        const usesRemaining = entity.legendaryResistanceUses ?? maxUses;

        return { hasLegendaryResistance: true, usesRemaining, maxUses };
      }
    }
  }

  return { hasLegendaryResistance: false, usesRemaining: 0, maxUses: 0 };
}

/**
 * Check if target is immune to a condition
 * @param {Object} target - The entity to check
 * @param {string} condition - The condition name
 * @returns {boolean} True if immune
 */
export function isConditionImmune(target, condition) {
  const conditionLower = condition.toLowerCase();

  // Get condition immunities from various formats
  const immunities = target.template?.conditionImmune || target.conditionImmune || [];

  if (Array.isArray(immunities)) {
    for (const item of immunities) {
      if (typeof item === 'string' && item.toLowerCase() === conditionLower) {
        return true;
      }
      if (typeof item === 'object' && item !== null && item.conditionImmune) {
        if (Array.isArray(item.conditionImmune) && item.conditionImmune.some(c => c.toLowerCase() === conditionLower)) {
          return true;
        }
      }
    }
  }

  return false;
}

export class WeaponSystem {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
  }

  /**
   * Update game state reference (needed for 3D dice integration)
   */
  updateGameState(gameState) {
    this.gameState = gameState;
  }

  /**
   * Get the HUD corner assigned to a character
   * @param {string} characterId - The character's ID
   * @returns {string|null} - 'topLeft', 'topRight', 'bottomLeft', 'bottomRight', or null if not assigned
   */
  getCharacterHudCorner(characterId) {
    if (!characterId) return null;

    const hudSettings = this.gameState.gauntletHudSettings || {};

    // Check each corner for the character assignment
    for (const [corner, settings] of Object.entries(hudSettings)) {
      if (settings?.assignedCharacterId === characterId) {
        return corner;
      }
    }

    return null; // Character not assigned to any HUD
  }

  /**
   * Parse an action string into a structured attack object.
   * Supports both plain text and 5etools markup formats:
   * - Plain: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) piercing damage."
   * - 5etools: "{@atk mw} {@hit 4} to hit, reach 5 ft., one target. {@h}1d6+2 slashing damage."
   * 
   * @param {string} actionName - Name of the action
   * @param {Array} actionEntries - Array of action entry strings
   * @param {Object} weaponData - Optional weapon data with dmgType property
   */
  parseAction(actionName, actionEntries, weaponData = null) {
    const text = actionEntries.join(' ');

    // Get damage type from weapon data if available, otherwise default to slashing
    const defaultDamageType = weaponData ? getWeaponDamageType(weaponData, 'slashing') : 'slashing';

    const attack = {
      name: actionName,
      type: 'weapon',
      toHit: 0,
      reach: 5,
      targetCount: 1,
      damage: '1d4',
      damageType: defaultDamageType,
      isMultiattack: actionName.toLowerCase().includes('multiattack')
    };

    // Parse To Hit - support both formats
    // 5etools format: {@hit 4}
    const hit5etoolsMatch = text.match(/\{@hit\s+(\d+)\}/i);
    if (hit5etoolsMatch) {
      attack.toHit = parseInt(hit5etoolsMatch[1], 10);
    } else {
      // Plain text format: +4 to hit
      const toHitMatch = text.match(/([+-]?\d+)\s+to hit/);
      if (toHitMatch) {
        attack.toHit = parseInt(toHitMatch[1], 10);
      }
    }

    // Parse Reach/Range
    const reachMatch = text.match(/reach\s+(\d+)\s+ft/);
    if (reachMatch) {
      attack.reach = parseInt(reachMatch[1], 10);
    } else {
      const rangeMatch = text.match(/range\s+(\d+)\/(\d+)\s+ft/);
      if (rangeMatch) {
        attack.range = parseInt(rangeMatch[1], 10);
        attack.longRange = parseInt(rangeMatch[2], 10);
      }
    }

    // Parse Damage - support both formats
    // 5etools format: {@h}1d6+2 or {@damage 1d6+2}
    const damage5etoolsMatch = text.match(/\{@h\}(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
    if (damage5etoolsMatch) {
      attack.damage = damage5etoolsMatch[1].replace(/\s/g, '');
      // Try to find damage type after the damage dice
      const typeMatch = text.match(/\{@h\}\d+d\d+(?:\s*[+-]\s*\d+)?\s+(\w+)\s+damage/i);
      if (typeMatch) {
        attack.damageType = typeMatch[1];
      }
    } else {
      // 5etools {@damage} format
      const damageTagMatch = text.match(/\{@damage\s+([^}]+)\}/i);
      if (damageTagMatch) {
        attack.damage = damageTagMatch[1].replace(/\s/g, '');
        const typeMatch = text.match(/\{@damage\s+[^}]+\}\s+(\w+)\s+damage/i);
        if (typeMatch) {
          attack.damageType = normalizeDamageType(typeMatch[1], defaultDamageType);
        }
      } else {
        // Plain text format: "Hit: 5 (1d6 + 2) piercing damage"
        const damageMatch = text.match(/Hit:.*?\((\d+d\d+\s*[+-]?\s*\d*)\)\s+(\w+)\s+damage/);
        if (damageMatch) {
          attack.damage = damageMatch[1].replace(/\s/g, '');
          attack.damageType = normalizeDamageType(damageMatch[2], defaultDamageType);
        } else {
          // Fallback for fixed damage "Hit: 5 piercing damage"
          const fixedDamageMatch = text.match(/Hit:\s+(\d+)\s+(\w+)\s+damage/);
          if (fixedDamageMatch) {
            attack.damage = fixedDamageMatch[1];
            attack.damageType = normalizeDamageType(fixedDamageMatch[2], defaultDamageType);
          }
        }
      }
    }

    // Ensure damage type is normalized (handles abbreviations like P, S, B)
    attack.damageType = normalizeDamageType(attack.damageType, defaultDamageType);

    return attack;
  }

  /**
   * Check if weapon requires ammunition and if attacker has it
   * @param {Object} attacker - Entity performing the attack
   * @param {Object} weapon - Weapon being used
   * @returns {Object} { hasAmmo: boolean, ammoItem: Object|null, ammoType: string|null }
   */
  checkAmmunition(attacker, weapon) {
    // Check if weapon has ammunition property
    const hasAmmunitionProperty = weapon.properties?.includes('ammunition');
    const ammunitionType = weapon.ammunitionType;

    if (!hasAmmunitionProperty && !ammunitionType) {
      return { hasAmmo: true, ammoItem: null, ammoType: null }; // Doesn't need ammo
    }

    const ammoType = ammunitionType || 'arrow'; // Default to arrow if not specified

    // Check attacker's inventory for matching ammunition
    let inventory = null;

    // Get inventory from player character
    if (this.gameState.playerCharacters?.has(attacker.id)) {
      const pc = this.gameState.playerCharacters.get(attacker.id);
      inventory = pc.inventory?.items || [];
    } else if (attacker.inventory?.items) {
      inventory = attacker.inventory.items;
    }

    if (!inventory || inventory.length === 0) {
      return { hasAmmo: false, ammoItem: null, ammoType: ammoType };
    }

    // Find ammunition item in inventory
    const ammoItem = inventory.find(item =>
      item.type === 'ammunition' &&
      item.ammunitionType === ammoType &&
      (item.quantity > 0 || item.quantity === undefined)
    );

    if (ammoItem) {
      return { hasAmmo: true, ammoItem: ammoItem, ammoType: ammoType };
    }

    return { hasAmmo: false, ammoItem: null, ammoType: ammoType };
  }

  /**
   * Consume one unit of ammunition from attacker's inventory
   * @param {Object} attacker - Entity using the ammunition
   * @param {Object} ammoItem - The ammunition item to consume
   */
  consumeAmmunition(attacker, ammoItem) {
    if (!ammoItem) return;

    const newQuantity = (ammoItem.quantity || 1) - 1;

    // Dispatch inventory update
    if (newQuantity <= 0) {
      // Remove item entirely if depleted
      this.dispatch({
        type: 'REMOVE_INVENTORY_ITEM',
        payload: {
          characterId: attacker.id,
          itemId: ammoItem.id
        }
      });

      // Add chat message about running out
      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          text: `${attacker.name} has used their last ${ammoItem.ammunitionType || 'arrow'}!`,
          type: 'system',
          timestamp: Date.now()
        }
      });
    } else {
      // Update quantity
      this.dispatch({
        type: 'UPDATE_INVENTORY_ITEM',
        payload: {
          characterId: attacker.id,
          itemId: ammoItem.id,
          updates: { quantity: newQuantity }
        }
      });
    }
  }

  /**
   * Get attack modifiers based on target's conditions
   * Applies D&D 5e condition rules for advantage, disadvantage, and auto-crit
   * @param {Object} attacker - The attacking entity
   * @param {Object} target - The target entity
   * @param {string} attackType - 'melee' or 'ranged'
   * @returns {Object} { hasAdvantage: boolean, hasDisadvantage: boolean, autoCrit: boolean }
   */
  getConditionAttackModifiers(attacker, target, attackType = 'melee') {
    let hasAdvantage = false;
    let hasDisadvantage = false;
    let autoCrit = false;

    const attackerConditions = attacker.conditions || [];
    const targetConditions = target.conditions || [];

    // === ATTACKER CONDITIONS ===

    // Poisoned: disadvantage on attack rolls
    if (attackerConditions.includes('poisoned')) {
      hasDisadvantage = true;
    }

    // Blinded: disadvantage on attack rolls
    if (attackerConditions.includes('blinded')) {
      hasDisadvantage = true;
    }

    // Frightened: disadvantage on attack rolls (if source visible)
    // Note: Simplified - assumes source is visible
    if (attackerConditions.includes('frightened')) {
      hasDisadvantage = true;
    }

    // Restrained: disadvantage on attack rolls
    if (attackerConditions.includes('restrained')) {
      hasDisadvantage = true;
    }

    // Invisible: advantage on attack rolls
    if (attackerConditions.includes('invisible')) {
      hasAdvantage = true;
    }

    // === TARGET CONDITIONS ===

    // Blinded: attacks against have advantage
    if (targetConditions.includes('blinded')) {
      hasAdvantage = true;
    }

    // Paralyzed: advantage + auto-crit if melee
    if (targetConditions.includes('paralyzed')) {
      hasAdvantage = true;
      if (attackType === 'melee') {
        autoCrit = true;
      }
    }

    // Stunned: advantage on attacks
    if (targetConditions.includes('stunned')) {
      hasAdvantage = true;
    }

    // Restrained: attacks against have advantage
    if (targetConditions.includes('restrained')) {
      hasAdvantage = true;
    }

    // Unconscious: advantage + auto-crit if melee
    if (targetConditions.includes('unconscious')) {
      hasAdvantage = true;
      if (attackType === 'melee') {
        autoCrit = true;
      }
    }

    // Petrified: advantage on attacks
    if (targetConditions.includes('petrified')) {
      hasAdvantage = true;
    }

    // Prone: melee advantage, ranged disadvantage
    if (targetConditions.includes('prone')) {
      if (attackType === 'melee') {
        hasAdvantage = true;
      } else {
        hasDisadvantage = true;
      }
    }

    // Invisible target: disadvantage on attacks
    if (targetConditions.includes('invisible')) {
      hasDisadvantage = true;
    }

    return { hasAdvantage, hasDisadvantage, autoCrit };
  }

  /**
   * Check if a target has incapacitating conditions that negate disadvantage for ranged attacks in melee
   * Conditions: dying, unconscious, stunned, blinded, paralyzed, incapacitated, petrified
   * Prone also negates disadvantage if attacker is within 5ft
   */
  isTargetIncapacitated(target, isWithin5ft = true) {
    const conditions = target.conditions || [];
    const incapacitatingConditions = [
      'dying', 'unconscious', 'stunned', 'blinded', 'paralyzed',
      'incapacitated', 'petrified'
    ];

    // Check for incapacitating conditions
    for (const condition of incapacitatingConditions) {
      if (conditions.includes(condition)) {
        return true;
      }
    }

    // Prone negates disadvantage if within 5ft
    if (isWithin5ft && conditions.includes('prone')) {
      return true;
    }

    // Check HP - if at 0 HP, creature is incapacitated
    const hp = target.hp ?? target.hitPoints?.current ?? 0;
    if (hp <= 0) {
      return true;
    }

    return false;
  }

  /**
   * Check if attacker is adjacent (within 5ft/1.5 squares) to any hostile creature
   * Used to determine ranged attack disadvantage
   */
  isInMeleeWithHostile(attacker) {
    if (attacker.gridX === undefined || attacker.gridY === undefined) {
      return { inMelee: false, hostileTarget: null };
    }

    // Get potential hostiles - if attacker is player, check enemies; if enemy, check players
    const isPlayer = attacker.isPlayer || this.gameState.playerCharacters?.has(attacker.id);
    let hostiles = [];

    if (isPlayer) {
      // Player attacking - check if any enemy is adjacent
      hostiles = this.gameState.enemies || [];
    } else {
      // Enemy attacking - check if any player is adjacent
      if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
        hostiles = this.gameState.characters.filter(c => c.isPlayer);
      }
    }

    // Check distance to each hostile
    for (const hostile of hostiles) {
      if (hostile.gridX === undefined || hostile.gridY === undefined) continue;

      const hp = hostile.hp ?? hostile.hitPoints?.current ?? 0;
      if (hp <= 0) continue; // Dead creatures don't threaten

      // Calculate Chebyshev distance (D&D 5e grid distance)
      const dx = Math.abs(attacker.gridX - hostile.gridX);
      const dy = Math.abs(attacker.gridY - hostile.gridY);
      const dist = Math.max(dx, dy);

      // Adjacent = within 1.5 squares (accounts for diagonal)
      if (dist <= 1.5) {
        // Check if this hostile is incapacitated
        if (!this.isTargetIncapacitated(hostile, true)) {
          return { inMelee: true, hostileTarget: hostile };
        }
      }
    }

    return { inMelee: false, hostileTarget: null };
  }

  /**
   * Determine if attack is a ranged attack
   */
  isRangedAttack(attack, weaponAction) {
    // Check attack type explicitly
    if (attack.type === 'ranged') return true;
    if (attack.range && attack.range > 5) return true;
    if (attack.longRange) return true;

    // Check entries for ranged attack indicators
    const entries = weaponAction?.entries || [];
    for (const entry of entries) {
      if (typeof entry === 'string') {
        if (entry.includes('{@atk rw}') || entry.includes('{@atk rs}')) return true;
        if (entry.toLowerCase().includes('ranged weapon attack')) return true;
        if (entry.toLowerCase().includes('ranged spell attack')) return true;
      }
    }

    // Check weapon properties
    if (attack.properties?.includes('ammunition')) return true;
    if (attack.properties?.includes('thrown')) {
      // Thrown weapons count as ranged if used at range
      // For now, assume thrown = ranged for disadvantage purposes
      return true;
    }

    return false;
  }

  /**
   * Execute a physical attack.
   * @param {Object} attacker - Entity performing the attack
   * @param {Object} weaponAction - Parsed weapon action object (or raw action entry)
   * @param {Object} target - Target entity
   * @param {Object} options - Additional options { use3DDice: boolean, weapon: Object, hasAdvantage: boolean, hasDisadvantage: boolean }
   * @returns {Promise<Object>} Attack result
   */
  async executeAttack(attacker, weaponAction, target, options = {}) {
    // If raw action passed, parse it
    let attack = weaponAction;
    if (!attack.toHit && attack.entries) {
      attack = this.parseAction(attack.name, attack.entries, options.weapon || weaponAction);
    }

    // Handle ActionParser format: attackBonus -> toHit, damage[] -> damage string
    if (attack.attackBonus !== undefined && attack.toHit === undefined) {
      attack.toHit = attack.attackBonus;
    }

    // Convert ActionParser damage array to damage string
    if (Array.isArray(attack.damage) && attack.damage.length > 0) {
      const firstDamage = attack.damage[0];
      if (firstDamage && firstDamage.formula) {
        // Remove spaces from formula (parser expects "1d6+2" not "1d6 + 2")
        attack.damage = firstDamage.formula.replace(/\s+/g, '');
        attack.damageType = firstDamage.type || 'slashing';
      }
    }

    // Also clean up damage formula if it's a string with spaces
    if (typeof attack.damage === 'string') {
      attack.damage = attack.damage.replace(/\s+/g, '');
    }

    // If weapon has dmgType property and attack doesn't have a proper damage type, use weapon's
    const weapon = options.weapon || weaponAction;
    if (weapon && (weapon.dmgType || weapon.damageType)) {
      attack.damageType = getWeaponDamageType(weapon, attack.damageType || 'slashing');
    }

    // Determine attack type for condition modifiers
    const attackType = this.isRangedAttack(attack, weaponAction) ? 'ranged' : 'melee';

    // Apply condition-based attack modifiers (paralyzed targets give advantage, etc.)
    const conditionMods = this.getConditionAttackModifiers(attacker, target, attackType);
    const strongholdAttackAdvantage = Boolean(attacker?.strongholdCombat?.nextAttackAdvantage);
    const strongholdDefenseDisadvantage = Boolean(target?.strongholdCombat?.nextIncomingDisadvantage);
    let hasAdvantage = options.hasAdvantage || conditionMods.hasAdvantage || strongholdAttackAdvantage;
    let hasDisadvantage = options.hasDisadvantage || conditionMods.hasDisadvantage || strongholdDefenseDisadvantage;
    const attackerSheet = this.gameState.playerCharacters?.get?.(attacker.id) || attacker;
    const strongholdBonusDie = attackerSheet?.strongholdCombat?.nextAttackBonusDie || null;
    const statusAttackBonusDie = (attackerSheet?.statusEffects || [])
      .map(effect => effect?.modifiers?.attackRollBonus)
      .find(Boolean) || null;
    const strongholdDamageReroll = Boolean(attacker?.strongholdCombat?.rerollLowDamageDie);
    if (strongholdAttackAdvantage) this.dispatch({
      type: 'CLEAR_STRONGHOLD_COMBAT_FLAG',
      payload: { characterId: attacker.id, flag: 'nextAttackAdvantage' }
    });
    if (strongholdDefenseDisadvantage) this.dispatch({
      type: 'CLEAR_STRONGHOLD_COMBAT_FLAG',
      payload: { characterId: target.id, flag: 'nextIncomingDisadvantage' }
    });
    if (strongholdBonusDie) this.dispatch({
      type: 'CLEAR_STRONGHOLD_COMBAT_FLAG',
      payload: { characterId: attacker.id, flag: 'nextAttackBonusDie' }
    });
    if (strongholdDamageReroll) this.dispatch({
      type: 'CLEAR_STRONGHOLD_COMBAT_FLAG',
      payload: { characterId: attacker.id, flag: 'rerollLowDamageDie' }
    });
    const autoCrit = conditionMods.autoCrit;
    let disadvantageReason = null;

    // Store condition modifiers for later use
    options.hasAdvantage = hasAdvantage;
    options.hasDisadvantage = hasDisadvantage;
    options.autoCrit = autoCrit;
    options.strongholdBonusDie = strongholdBonusDie;
    options.statusAttackBonusDie = statusAttackBonusDie;
    options.strongholdDamageReroll = strongholdDamageReroll;

    // Check for ranged attack disadvantage in melee
    if (attackType === 'ranged') {
      const meleeCheck = this.isInMeleeWithHostile(attacker);
      if (meleeCheck.inMelee) {
        // Check if target is incapacitated (which would negate disadvantage)
        if (!this.isTargetIncapacitated(target, true)) {
          hasDisadvantage = true;
          disadvantageReason = `Ranged attack while ${meleeCheck.hostileTarget?.name || 'enemy'} is within 5ft`;
        }
      }
    }

    // Store disadvantage info for attack execution
    options.hasDisadvantage = hasDisadvantage;
    options.disadvantageReason = disadvantageReason;

    // Check for ammunition requirements
    const weaponForAmmo = options.weapon || attack;
    const ammoCheck = this.checkAmmunition(attacker, weaponForAmmo);

    if (!ammoCheck.hasAmmo) {
      // No ammunition available - attack fails
      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: attacker.name,
          text: `cannot attack - no ${ammoCheck.ammoType || 'ammunition'} available!`,
          type: 'action',
          timestamp: Date.now()
        }
      });

      return {
        hit: false,
        crit: false,
        damage: 0,
        noAmmunition: true,
        ammunitionType: ammoCheck.ammoType
      };
    }

    // Consume ammunition if required (before the attack roll)
    if (ammoCheck.ammoItem) {
      this.consumeAmmunition(attacker, ammoCheck.ammoItem);
    }

    // Check if this is a player or monster attack
    const isPlayerAttack = attacker.isPlayer || this.gameState.playerCharacters?.has(attacker.id);

    // Use 3D dice integration if enabled for ALL attacks (players and monsters)
    const use3DDice = this.gameState.settings?.use3DDice;

    if (use3DDice) {
      // Use the integrated dice system with 3D display and chat logging
      return this.executeAttackWith3DDice(attacker, attack, target, isPlayerAttack, options);
    } else {
      // Use the legacy synchronous dice system (reliable for AI/monster attacks)
      return this.executeAttackLegacy(attacker, attack, target, options);
    }
  }

  /**
   * Execute attack with 3D dice integration
   */
  async executeAttackWith3DDice(attacker, attack, target, isPlayerAttack, options = {}) {
    // Determine dice position and color
    let position = 'center';
    let diceColor = '#dc3545'; // Red for monsters
    let hudColor = null;

    if (isPlayerAttack) {
      position = getPlayerDicePosition(attacker.id, this.gameState);
      hudColor = getPlayerHudColor(attacker.id, this.gameState);
      diceColor = hudColor;
    }

    // Get target AC
    const targetAC = getEffectiveArmorClass(target, this.gameState);

    // Use performAttackSequence for monsters (handles full attack + damage)
    if (!isPlayerAttack) {
      // Show pre-attack announcement popup BEFORE dice are rolled
      await this.showAttackAnnouncementPopup(attacker, attack, target);

      const result = await performAttackSequence(this.dispatch, this.gameState, {
        attacker: attacker,
        target: target,
        attackName: attack.name,
        toHitBonus: attack.toHit || 0,
        damageFormula: attack.damage || '1d4',
        damageType: attack.damageType || 'slashing',
        skipAnimation: true // Don't let performAttackSequence trigger animation
      });

      // Trigger attack animation AFTER the dice roll completes
      this.triggerAttackAnimation(attacker, target, attack, options.weaponAction);

      // If hit, also trigger hit animation on target
      if (result.hit) {
        this.dispatch({
          type: 'PLAY_HIT_ANIMATION',
          payload: {
            targetId: target.id,
            targetPosition: { gridX: target.gridX, gridY: target.gridY },
            hitType: result.crit ? 'crit' : 'damage',
            damage: result.damage || 0,
            damageType: attack.damageType || 'slashing'
          }
        });
      }

      return {
        hit: result.hit,
        crit: result.crit,
        damage: result.damage || 0
      };
    }

    // For players, trigger animation at the start
    this.triggerAttackAnimation(attacker, target, attack, options.weaponAction);

    // For players, use individual rolls for more control
    const rollBonusDie = notation => {
      const match = notation?.match?.(/1d(\d+)/i);
      return match ? Math.floor(Math.random() * Number(match[1])) + 1 : 0;
    };
    const strongholdBonus = rollBonusDie(options.strongholdBonusDie) + rollBonusDie(options.statusAttackBonusDie);
    const selectionMode = options.hasAdvantage && !options.hasDisadvantage
      ? 'highest'
      : options.hasDisadvantage && !options.hasAdvantage
        ? 'lowest'
        : null;
    const attackModifier = (attack.toHit || 0) + strongholdBonus;
    const attackResult = await rollDiceWithIntegration(this.dispatch, this.gameState, {
      notation: `${selectionMode ? 2 : 1}d20+${attackModifier}`,
      rollType: 'attack',
      rollLabel: `${attack.name} Attack`,
      rollerName: attacker.name,
      rollerId: attacker.id,
      rollerToken: attacker.portraitPath || attacker.tokenPath,
      position: position,
      diceColor: diceColor,
      modifier: attackModifier,
      selectionMode,
      targetName: target.name,
      showPopup: true,
      popupDuration: 3000
    });

    // Determine hit/miss
    const isHit = !attackResult.isFumble && (attackResult.isCrit || attackResult.finalTotal >= targetAC);

    if (isHit) {
      // Wait a bit before rolling damage
      await this.delay(500);

      // Calculate damage formula (double dice on crit)
      let damageFormula = attack.damage || '1d4';
      if (attackResult.isCrit) {
        const diceMatch = damageFormula.match(/(\d+)d(\d+)/);
        if (diceMatch) {
          const doubledDice = parseInt(diceMatch[1]) * 2;
          damageFormula = damageFormula.replace(/(\d+)d(\d+)/, `${doubledDice}d${diceMatch[2]}`);
        }
      }

      const damageResult = await rollDiceWithIntegration(this.dispatch, this.gameState, {
        notation: damageFormula,
        rollType: 'damage',
        rollLabel: `${attack.name} Damage`,
        rollerName: attacker.name,
        rollerId: attacker.id,
        rollerToken: attacker.portraitPath || attacker.tokenPath,
        position: position,
        diceColor: diceColor,
        targetName: target.name,
        showPopup: true,
        popupDuration: 3000,
        additionalChatData: {
          content: attackResult.isCrit
            ? `deals CRITICAL ${attack.damageType || 'damage'} to ${target.name}!`
            : `deals ${attack.damageType || 'damage'} to ${target.name}`
        }
      });

      let strongholdRerollBonus = 0;
      if (options.strongholdDamageReroll && damageResult.rolls?.includes(1)) {
        const dieSize = Number(damageFormula.match(/d(\d+)/i)?.[1] || 0);
        if (dieSize > 0) {
          strongholdRerollBonus = damageResult.rolls.reduce(
            (bonus, roll) => bonus + (roll === 1 ? Math.floor(Math.random() * dieSize) : 0),
            0
          );
        }
      }
      const totalDamage = Math.max(1, damageResult.finalTotal + strongholdRerollBonus);

      // Apply damage - handle both hp and hitPoints.current formats
      const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
      const newHp = Math.max(0, currentHp - totalDamage);
      this.dispatch({
        type: 'UPDATE_HP',
        payload: {
          entityId: target.id,
          newHp: newHp,
          damage: totalDamage,
          isPlayer: target.isPlayer || false,
          attackerId: attacker.id,
          damageType: attack.damageType || 'slashing',
          isSpellAttack: attack.type === 'spell_attack'
        }
      });

      // Record combat stats for victory screen
      const currentRound = this.gameState.rightPanel?.round || 1;
      this.dispatch({
        type: 'RECORD_COMBAT_DAMAGE',
        payload: {
          attackerId: attacker.id,
          targetId: target.id,
          damage: totalDamage,
          damageType: attack.damageType || 'slashing',
          weapon: attack.name,
          isSpell: false,
          isCritical: attackResult.isCrit,
          isRanged: this.isRangedAttack(attack, {}),
          isFriendlyFire: attacker.isPlayer && target.isPlayer,
          round: currentRound,
          attackerName: attacker.name,
          targetName: target.name
        }
      });

      if (attacker.isPlayer) {
        this.dispatch({
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: {
            characterId: attacker.id,
            event: {
              type: 'DAMAGE_DEALT',
              amount: totalDamage,
              targetId: target.id,
              targetIsHighestCR: !target.isPlayer && (target.cr || 0) >= Math.max(...(this.gameState.enemies || []).map(enemy => enemy.cr || 0), 0),
              targetIsElite: !target.isPlayer && (target.isElite || target.type === 'elite' || target.type === 'boss' || (target.cr || 0) >= 5),
              whileUnderCondition: (attacker.statusEffects || []).some(effect => effect?.isDebuff || effect?.type === 'condition')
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
        if (attackResult.isCrit) {
          this.dispatch({
            type: 'BROADCAST_PERSONAL_MISSION_EVENT',
            payload: { excludeCharacterId: target.id, event: { type: 'ALLY_CRITICAL_HIT', allyId: target.id } }
          });
        }
      }

      const helpingCharacterId = this.gameState.helpAdvantage?.[attacker.id]?.helperId;
      if (attacker.isPlayer && helpingCharacterId) {
        this.dispatch({
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: {
            characterId: helpingCharacterId,
            event: { type: 'ALLY_HIT_WITH_ADVANTAGE', advantageFromCharacter: helpingCharacterId, targetId: target.id }
          }
        });
      }

      if (attacker.isPlayer && target.isPlayer) {
        this.dispatch({
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: {
            characterId: attacker.id,
            event: { type: 'ALLY_DAMAGE_DEALT', amount: totalDamage, targetId: target.id }
          }
        });
      }

      this.dispatch({
        type: 'RECORD_COMBAT_ATTACK',
        payload: {
          attackerId: attacker.id,
          hit: true,
          isCritical: attackResult.isCrit,
          isFumble: false,
          isSpell: false
        }
      });

      // Check if target was killed
      if (newHp <= 0) {
        this.dispatch({
          type: 'RECORD_COMBAT_KILL',
          payload: {
            killerId: attacker.id,
            enemyId: target.id,
            round: currentRound,
            weapon: attack.name,
            killerName: attacker.name
          }
        });

        if (attacker.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: attacker.id,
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

      // Trigger hit animation on the target
      this.dispatch({
        type: 'PLAY_HIT_ANIMATION',
        payload: {
          targetId: target.id,
          targetPosition: { gridX: target.gridX, gridY: target.gridY },
          hitType: attackResult.isCrit ? 'crit' : 'damage',
          damage: totalDamage,
          damageType: attack.damageType || 'slashing'
        }
      });

      return {
        hit: true,
        crit: attackResult.isCrit,
        damage: totalDamage
      };
    } else {
      // Record miss in combat stats
      this.dispatch({
        type: 'RECORD_COMBAT_ATTACK',
        payload: {
          attackerId: attacker.id,
          hit: false,
          isCritical: false,
          isFumble: attackResult.isFumble,
          isSpell: false
        }
      });

      return {
        hit: false,
        crit: false,
        fumble: attackResult.isFumble,
        damage: 0
      };
    }
  }

  /**
   * Determine the animation type based on attack name and type
   */
  getAttackAnimationType(attack, weaponAction) {
    const attackName = (attack.name || '').toLowerCase();
    const entries = weaponAction?.entries || [];
    const entryText = entries.join(' ').toLowerCase();
    const combinedText = `${attackName} ${entryText}`;

    // Check for bite attacks
    if (attackName.includes('bite') || entryText.includes('bite')) {
      return 'bite';
    }

    // Check for claw/talon attacks
    if (attackName.includes('claw') || attackName.includes('talon') ||
      entryText.includes('claw') || entryText.includes('talon')) {
      return 'claw';
    }

    // Check for tail attacks (monsters)
    if (attackName.includes('tail') || entryText.includes('tail')) {
      return 'tail';
    }

    // Check for tentacle attacks (aberrations)
    if (attackName.includes('tentacle') || attackName.includes('tendril') ||
      entryText.includes('tentacle') || entryText.includes('tendril')) {
      return 'tentacle';
    }

    // Check for slam/heavy attacks (monsters, hammers, mauls)
    if (attackName.includes('slam') || attackName.includes('maul') ||
      attackName.includes('hammer') || attackName.includes('club') ||
      attackName.includes('greatclub') || attackName.includes('mace') ||
      attackName.includes('flail') || attackName.includes('morningstar') ||
      entryText.includes('bludgeoning')) {
      return 'slam';
    }

    // Check for thrust/piercing weapons (spears, pikes, lances)
    if (attackName.includes('spear') || attackName.includes('pike') ||
      attackName.includes('lance') || attackName.includes('javelin') ||
      attackName.includes('trident') || attackName.includes('halberd') ||
      attackName.includes('glaive') || attackName.includes('rapier') ||
      attackName.includes('thrust') || attackName.includes('stab')) {
      return 'thrust';
    }

    // Check for axe attacks
    if (attackName.includes('axe') || attackName.includes('hatchet') ||
      entryText.includes('axe')) {
      return 'axe';
    }

    // Check for dagger/knife attacks
    if (attackName.includes('dagger') || attackName.includes('knife') ||
      attackName.includes('shiv') || attackName.includes('stiletto')) {
      return 'dagger';
    }

    // Check for unarmed/punch attacks
    if (attackName.includes('unarmed') || attackName.includes('punch') ||
      attackName.includes('fist') || attackName.includes('kick') ||
      attackName.includes('slam') || attackName.includes('gore') ||
      attackName.includes('headbutt') || attackName.includes('stomp')) {
      return 'punch';
    }

    // Check for ranged attacks
    if (this.isRangedAttack(attack, weaponAction)) {
      // Check for crossbow/bolt
      if (attackName.includes('crossbow') || attackName.includes('bolt') ||
        entryText.includes('crossbow')) {
        return 'bolt';
      }
      // Default ranged = arrow
      return 'arrow';
    }

    // Default melee = slash (swords, etc.)
    return 'melee';
  }

  /**
   * Trigger the appropriate attack animation
   */
  triggerAttackAnimation(attacker, target, attack, weaponAction) {
    const animationType = this.getAttackAnimationType(attack, weaponAction);

    // Dispatch animation event for the GameBoard to handle
    this.dispatch({
      type: 'PLAY_ATTACK_ANIMATION',
      payload: {
        attackType: animationType,
        attacker: {
          id: attacker.id,
          gridX: attacker.gridX,
          gridY: attacker.gridY
        },
        target: {
          id: target.id,
          gridX: target.gridX,
          gridY: target.gridY
        },
        attackName: attack.name
      }
    });
  }

  /**
   * Show a pre-attack announcement popup before dice are rolled
   * @param {Object} attacker - The attacking entity
   * @param {Object} attack - The attack action being used
   * @param {Object} target - The target entity
   * @returns {Promise<void>}
   */
  async showAttackAnnouncementPopup(attacker, attack, target) {
    // Get attack description for flavor text
    const attackName = attack.name || 'Attack';
    const isRanged = this.isRangedAttack(attack, {});
    const attackIcon = isRanged ? '🏹' : '⚔️';

    // Build attack flavor text
    let flavorText = '';
    if (attack.reach) {
      flavorText = `Reach ${attack.reach}ft`;
    } else if (attack.range) {
      flavorText = `Range ${attack.range}ft`;
    }
    if (attack.damageType) {
      flavorText += flavorText ? ` • ${attack.damageType}` : attack.damageType;
    }

    // Dispatch the pre-attack announcement
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: attacker.name,
        actorToken: attacker.portraitPath || attacker.tokenPath,
        actionName: attackName,
        actionIcon: attackIcon,
        targetName: target.name,
        targetToken: target.portraitPath || target.tokenPath,
        effectDescription: flavorText || `${attackName} attack`,
        isAIAction: true,
        isPreAttackAnnouncement: true, // Flag for shorter timer
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    // Wait for the announcement to be seen
    await this.delay(1500);
  }

  /**
   * Legacy synchronous attack execution (when 3D dice is disabled)
   * @param {Object} options - Attack options including hasDisadvantage, hasAdvantage
   */
  executeAttackLegacy(attacker, attack, target, options = {}) {
    // Trigger attack animation at the start
    this.triggerAttackAnimation(attacker, target, attack, options.weaponAction);

    const hasAdvantage = options.hasAdvantage || false;
    const hasDisadvantage = options.hasDisadvantage || false;

    try {
      // 1. Roll To Hit - handle advantage/disadvantage
      let hitRoll;
      let rollType = 'normal';
      let roll1, roll2;

      if (hasAdvantage && !hasDisadvantage) {
        // Advantage: roll 2d20, take highest
        roll1 = rollDice('1d20');
        roll2 = rollDice('1d20');
        const raw1 = roll1.rolls?.[0] ?? roll1.total;
        const raw2 = roll2.rolls?.[0] ?? roll2.total;
        hitRoll = raw1 >= raw2 ? roll1 : roll2;
        rollType = 'advantage';
      } else if (hasDisadvantage && !hasAdvantage) {
        // Disadvantage: roll 2d20, take lowest
        roll1 = rollDice('1d20');
        roll2 = rollDice('1d20');
        const raw1 = roll1.rolls?.[0] ?? roll1.total;
        const raw2 = roll2.rolls?.[0] ?? roll2.total;
        hitRoll = raw1 <= raw2 ? roll1 : roll2;
        rollType = 'disadvantage';
      } else {
        // Normal roll (or advantage and disadvantage cancel out)
        hitRoll = rollDice('1d20');
        if (hasAdvantage && hasDisadvantage) {
          rollType = 'cancelled';
        }
      }

      const rollBonusDie = notation => {
        const match = notation?.match?.(/1d(\d+)/i);
        return match ? Math.floor(Math.random() * Number(match[1])) + 1 : 0;
      };
      const totalHit = hitRoll.total + (attack.toHit || 0) +
        rollBonusDie(options.strongholdBonusDie) + rollBonusDie(options.statusAttackBonusDie);

      const targetAC = getEffectiveArmorClass(target, this.gameState);

      // Determine Hit/Miss/Crit
      const rawRoll = hitRoll.rolls?.[0] ?? hitRoll.total;

      // Auto-crit if target is paralyzed/unconscious and this is a melee attack
      const autoCrit = options.autoCrit || false;
      const isCrit = rawRoll === 20 || autoCrit;
      const isCritFail = rawRoll === 1;
      const isHit = !isCritFail && (isCrit || totalHit >= targetAC);

      // We will generate the final resultMessage using generator
      let resultMessage = '';

      if (isHit) {
        // 2. Roll Damage
        let damageFormula = attack.damage || '1d4';

        // Double dice for crit
        if (isCrit) {
          const diceMatch = damageFormula.match(/(\d+)d(\d+)/);
          if (diceMatch) {
            const diceCount = parseInt(diceMatch[1]) * 2;
            damageFormula = damageFormula.replace(/(\d+)d(\d+)/, `${diceCount}d${diceMatch[2]}`);
          }
        }

        const damageRoll = rollDice(damageFormula);
        let rolledDamage = damageRoll.total;
        if (options.strongholdDamageReroll && damageRoll.rolls?.includes(1)) {
          const dieSize = Number(damageFormula.match(/d(\d+)/i)?.[1] || 0);
          if (dieSize > 0) {
            rolledDamage += damageRoll.rolls.reduce(
              (bonus, roll) => bonus + (roll === 1 ? Math.floor(Math.random() * dieSize) : 0),
              0
            );
          }
        }
        const totalDamage = Math.max(1, rolledDamage); // Min 1 damage on hit

        // 3. Apply Damage - handle both hp and hitPoints.current formats
        const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
        const newHp = Math.max(0, currentHp - totalDamage);

        this.dispatch({
          type: 'UPDATE_HP',
          payload: {
            entityId: target.id,
            newHp: newHp,
            damage: totalDamage,
            isPlayer: target.isPlayer || false,
            attackerId: attacker.id,
            damageType: attack.damageType || 'slashing',
            isSpellAttack: attack.type === 'spell_attack'
          }
        });

        // Record combat stats for victory screen (legacy path)
        const currentRound = this.gameState.rightPanel?.round || 1;
        this.dispatch({
          type: 'RECORD_COMBAT_DAMAGE',
          payload: {
            attackerId: attacker.id,
            targetId: target.id,
            damage: totalDamage,
            damageType: attack.damageType || 'slashing',
            weapon: attack.name,
            isSpell: false,
            isCritical: isCrit,
            isRanged: this.isRangedAttack(attack, {}),
            isFriendlyFire: attacker.isPlayer && target.isPlayer,
            round: currentRound,
            attackerName: attacker.name,
            targetName: target.name
          }
        });

        if (attacker.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: attacker.id,
              event: {
                type: 'DAMAGE_DEALT',
                amount: totalDamage,
                targetId: target.id,
                targetIsHighestCR: !target.isPlayer && (target.cr || 0) >= Math.max(...(this.gameState.enemies || []).map(enemy => enemy.cr || 0), 0),
                targetIsElite: !target.isPlayer && (target.isElite || target.type === 'elite' || target.type === 'boss' || (target.cr || 0) >= 5),
                whileUnderCondition: (attacker.statusEffects || []).some(effect => effect?.isDebuff || effect?.type === 'condition')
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
          if (isCrit) {
            this.dispatch({
              type: 'BROADCAST_PERSONAL_MISSION_EVENT',
              payload: { excludeCharacterId: target.id, event: { type: 'ALLY_CRITICAL_HIT', allyId: target.id } }
            });
          }
        }

        const helpingCharacterId = this.gameState.helpAdvantage?.[attacker.id]?.helperId;
        if (attacker.isPlayer && helpingCharacterId) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: helpingCharacterId,
              event: { type: 'ALLY_HIT_WITH_ADVANTAGE', advantageFromCharacter: helpingCharacterId, targetId: target.id }
            }
          });
        }

        if (attacker.isPlayer && target.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: attacker.id,
              event: { type: 'ALLY_DAMAGE_DEALT', amount: totalDamage, targetId: target.id }
            }
          });
        }

        this.dispatch({
          type: 'RECORD_COMBAT_ATTACK',
          payload: {
            attackerId: attacker.id,
            hit: true,
            isCritical: isCrit,
            isFumble: false,
            isSpell: false
          }
        });

        // Check if target was killed
        if (newHp <= 0) {
          this.dispatch({
            type: 'RECORD_COMBAT_KILL',
            payload: {
              killerId: attacker.id,
              enemyId: target.id,
              round: currentRound,
              weapon: attack.name,
              killerName: attacker.name
            }
          });

          if (attacker.isPlayer) {
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: {
                characterId: attacker.id,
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

        // Trigger hit animation on the target
        this.dispatch({
          type: 'PLAY_HIT_ANIMATION',
          payload: {
            targetId: target.id,
            targetPosition: { gridX: target.gridX, gridY: target.gridY },
            hitType: isCrit ? 'crit' : 'damage',
            damage: totalDamage,
            damageType: attack.damageType || 'slashing'
          }
        });

        resultMessage = generateCombatNarration({
          monster: attacker,
          action: { name: 'attack' },
          target: target,
          attackName: attack.name,
          roll: totalHit,
          damage: totalDamage,
          isCrit: isCrit,
          isHit: true
        });
        resultMessage += ` [Attack: ${totalHit} vs AC ${targetAC}]`;

        // Log to combat chat
        this.dispatch({
          type: 'ADD_COMBAT_MESSAGE',
          payload: {
            sender: attacker.name,
            content: resultMessage,
            rollData: {
              dice: '1d20',
              rolls: hitRoll.rolls,
              modifier: attack.toHit || 0,
              total: totalHit
            }
          }
        });

        // Show hit popup for visual feedback
        this.dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: attacker.name,
            actorToken: attacker.portraitPath || attacker.tokenPath,
            actionName: attack.name,
            actionIcon: '⚔️',
            targetName: target.name,
            targetToken: target.portraitPath || target.tokenPath,
            roll: rawRoll,
            modifier: attack.toHit || 0,
            total: totalHit,
            damage: totalDamage,
            damageType: attack.damageType || 'slashing',
            success: true,
            isCrit: isCrit,
            isFumble: false,
            // Advantage/Disadvantage display
            hasAdvantage: hasAdvantage && !hasDisadvantage,
            hasDisadvantage: hasDisadvantage && !hasAdvantage,
            advantageCancelled: hasAdvantage && hasDisadvantage,
            roll1: roll1 ? (roll1.rolls?.[0] ?? roll1.total) : null,
            roll2: roll2 ? (roll2.rolls?.[0] ?? roll2.total) : null,
            effectDescription: isCrit
              ? `CRITICAL HIT! ${totalDamage} ${attack.damageType || 'damage'}!`
              : `Attack: ${totalHit} vs AC ${targetAC} - HIT! ${totalDamage} damage`,
            actorHudCorner: this.getCharacterHudCorner(attacker.id),
            isAIAction: true,
            requireConfirmation: false,
            timestamp: Date.now()
          }
        });

        return {
          hit: true,
          crit: isCrit,
          damage: totalDamage
        };

      } else {
        resultMessage = generateCombatNarration({
          monster: attacker,
          action: { name: 'attack' },
          target: target,
          attackName: attack.name,
          roll: totalHit,
          damage: 0,
          isCrit: false,
          isHit: false
        });
        resultMessage += ` [Attack: ${totalHit} vs AC ${targetAC}]`;

        // Record miss in combat stats (legacy path)
        this.dispatch({
          type: 'RECORD_COMBAT_ATTACK',
          payload: {
            attackerId: attacker.id,
            hit: false,
            isCritical: false,
            isFumble: isCritFail,
            isSpell: false
          }
        });

        // Log to combat chat
        this.dispatch({
          type: 'ADD_COMBAT_MESSAGE',
          payload: {
            sender: attacker.name,
            content: resultMessage,
            rollData: {
              dice: '1d20',
              rolls: hitRoll.rolls,
              modifier: attack.toHit || 0,
              total: totalHit
            }
          }
        });

        // Show miss popup for visual feedback
        this.dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: attacker.name,
            actorToken: attacker.portraitPath || attacker.tokenPath,
            actionName: attack.name,
            actionIcon: '⚔️',
            targetName: target.name,
            targetToken: target.portraitPath || target.tokenPath,
            roll: rawRoll,
            modifier: attack.toHit || 0,
            total: totalHit,
            success: false,
            isCrit: false,
            isFumble: isCritFail,
            // Advantage/Disadvantage display
            hasAdvantage: hasAdvantage && !hasDisadvantage,
            hasDisadvantage: hasDisadvantage && !hasAdvantage,
            advantageCancelled: hasAdvantage && hasDisadvantage,
            roll1: roll1 ? (roll1.rolls?.[0] ?? roll1.total) : null,
            roll2: roll2 ? (roll2.rolls?.[0] ?? roll2.total) : null,
            effectDescription: `Attack: ${totalHit} vs AC ${targetAC} - MISS!`,
            actorHudCorner: this.getCharacterHudCorner(attacker.id),
            isAIAction: true,
            requireConfirmation: false,
            timestamp: Date.now()
          }
        });

        return {
          hit: false,
          crit: false,
          fumble: isCritFail,
          damage: 0
        };
      }
    } catch (error) {
      // Return a miss result on error
      return {
        hit: false,
        crit: false,
        damage: 0,
        error: error.message
      };
    }
  }

  /**
   * Simple delay utility
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get saving throw modifier for an entity
   * @param {Object} entity - Target entity
   * @param {string} saveType - Save type ('dex', 'con', 'wis', etc. OR 'dexterity', 'constitution', etc.)
   * @returns {number} Save modifier
   */
  getSaveModifier(entity, saveType) {
    // Normalize save type - handle both abbreviated and full names
    const saveTypeLower = saveType.toLowerCase();

    // Map abbreviations to full names AND full names to abbreviations
    const abbrToFull = {
      'str': 'strength',
      'dex': 'dexterity',
      'con': 'constitution',
      'int': 'intelligence',
      'wis': 'wisdom',
      'cha': 'charisma'
    };
    const fullToAbbr = {
      'strength': 'str',
      'dexterity': 'dex',
      'constitution': 'con',
      'intelligence': 'int',
      'wisdom': 'wis',
      'charisma': 'cha'
    };

    // Get both forms of the ability name
    const saveAbbr = fullToAbbr[saveTypeLower] || saveTypeLower.substring(0, 3);
    const saveFull = abbrToFull[saveAbbr] || saveTypeLower;

    console.log(`[getSaveModifier] Entity: ${entity.name}, saveType: ${saveType}, saveFull: ${saveFull}, saveAbbr: ${saveAbbr}`);

    // For player characters on the game board, look up full PC data from playerCharacters Map
    // The entity on the board might be a simplified copy without full abilityScores/savingThrows
    let fullEntityData = entity;
    if (entity.isPlayer && entity.id && this.gameState?.playerCharacters?.has(entity.id)) {
      fullEntityData = this.gameState.playerCharacters.get(entity.id);
      console.log(`[getSaveModifier] Found full PC data in playerCharacters Map for ${entity.name}`);
    }

    // Check pre-calculated saves first (for PCs with calculatedStats)
    // BUT only use it if the value is non-zero - 0 usually means it wasn't calculated properly
    if (fullEntityData.calculatedStats?.saves) {
      const calcSave = fullEntityData.calculatedStats.saves[saveFull] ?? fullEntityData.calculatedStats.saves[saveAbbr];
      if (calcSave !== undefined && calcSave !== 0) {
        console.log(`[getSaveModifier] Found in calculatedStats.saves: ${calcSave}`);
        return calcSave;
      } else if (calcSave === 0) {
        console.log(`[getSaveModifier] calculatedStats.saves returned 0 - will calculate manually`);
      }
    }

    // For PCs - check savingThrows object (uses full names like 'strength', 'dexterity')
    if (fullEntityData.savingThrows) {
      // Try full name first (PC format)
      let saveData = fullEntityData.savingThrows[saveFull];
      if (!saveData) {
        // Try abbreviated name (some formats)
        saveData = fullEntityData.savingThrows[saveAbbr];
      }

      if (saveData) {
        // If there's a calculated modifier, use it
        if (saveData.modifier !== undefined) {
          console.log(`[getSaveModifier] Found in savingThrows.modifier: ${saveData.modifier}`);
          return saveData.modifier;
        }
        // Otherwise calculate: ability mod + proficiency bonus if proficient
        const abilityMod = this.getAbilityModifier(fullEntityData, saveFull);
        const profBonus = saveData.proficient ? this.getProficiencyBonus(fullEntityData) : 0;
        const miscBonus = saveData.bonus || 0;
        const total = abilityMod + profBonus + miscBonus;
        console.log(`[getSaveModifier] Calculated from savingThrows: abilityMod=${abilityMod}, profBonus=${profBonus}, miscBonus=${miscBonus}, total=${total}`);
        return total;
      }
    }

    // For monsters - check saves object (from 5etools data, uses abbreviated format like 'str', 'dex')
    if (entity.template?.save) {
      const save = entity.template.save[saveAbbr];
      if (save !== undefined) {
        // 5etools format stores the full modifier as a string like "+5"
        console.log(`[getSaveModifier] Found in template.save: ${save}`);
        return parseInt(save) || 0;
      }
    }
    if (entity.save) {
      const save = entity.save[saveAbbr];
      if (save !== undefined) {
        console.log(`[getSaveModifier] Found in save: ${save}`);
        return parseInt(save) || 0;
      }
    }

    // Fallback to ability modifier calculation (no proficiency)
    const fallbackMod = this.getAbilityModifier(fullEntityData, saveAbbr);
    console.log(`[getSaveModifier] Fallback to ability modifier: ${fallbackMod}`);
    return fallbackMod;
  }

  /**
   * Get ability modifier for an entity
   * @param {Object} entity - Target entity
   * @param {string} ability - Ability name ('str', 'dex', etc. OR 'strength', 'dexterity', etc.)
   * @returns {number} Ability modifier
   */
  getAbilityModifier(entity, ability) {
    const abilityLower = ability.toLowerCase();

    // Map abbreviations to full names AND full names to abbreviations
    const abbrToFull = {
      'str': 'strength',
      'dex': 'dexterity',
      'con': 'constitution',
      'int': 'intelligence',
      'wis': 'wisdom',
      'cha': 'charisma'
    };
    const fullToAbbr = {
      'strength': 'str',
      'dexterity': 'dex',
      'constitution': 'con',
      'intelligence': 'int',
      'wisdom': 'wis',
      'charisma': 'cha'
    };

    // Get both forms of the ability name
    const abbr = fullToAbbr[abilityLower] || abilityLower.substring(0, 3);
    const full = abbrToFull[abbr] || abilityLower;

    let abilityScore = 10;

    // Check various ability score formats
    if (entity.abilityScores) {
      // Try full name first (PC format: abilityScores.strength)
      let score = entity.abilityScores[full];
      if (score === undefined) {
        // Try abbreviated name (some monster formats: abilityScores.str)
        score = entity.abilityScores[abbr];
      }

      if (score !== undefined) {
        if (typeof score === 'number') {
          abilityScore = score;
        } else if (score?.base !== undefined) {
          // PC format: { base: 16, bonus: 0 }
          abilityScore = (score.base || 10) + (score.bonus || 0);
        } else if (score?.score !== undefined) {
          abilityScore = score.score;
        }
      }
    }

    // Check monster template ability scores
    if (abilityScore === 10 && entity.template?.abilityScores) {
      const score = entity.template.abilityScores[full] || entity.template.abilityScores[abbr];
      if (typeof score === 'number') {
        abilityScore = score;
      } else if (score?.base !== undefined) {
        abilityScore = (score.base || 10) + (score.bonus || 0);
      }
    }

    // Check monster 5etools format (entity.str, entity.dex, etc.)
    if (abilityScore === 10 && entity[abbr] !== undefined) {
      abilityScore = entity[abbr];
    }

    // Check template 5etools format (template.str, template.dex, etc.)
    if (abilityScore === 10 && entity.template?.[abbr] !== undefined) {
      abilityScore = entity.template[abbr];
    }

    // Check abilities object
    if (abilityScore === 10 && entity.abilities) {
      const score = entity.abilities[full] || entity.abilities[abbr];
      if (typeof score === 'number') {
        abilityScore = score;
      } else if (score?.score !== undefined) {
        abilityScore = score.score;
      }
    }

    return Math.floor((abilityScore - 10) / 2);
  }

  /**
   * Get proficiency bonus for an entity
   * @param {Object} entity - Target entity
   * @returns {number} Proficiency bonus
   */
  getProficiencyBonus(entity) {
    // Direct proficiency bonus property
    if (entity.proficiencyBonus !== undefined) {
      return entity.proficiencyBonus;
    }

    // Calculate from level (PCs)
    if (entity.level !== undefined) {
      return Math.floor((entity.level - 1) / 4) + 2;
    }

    // Calculate from CR (monsters)
    if (entity.cr !== undefined || entity.template?.cr !== undefined) {
      const cr = entity.cr ?? entity.template?.cr;
      // Handle CR as object or number
      let crValue = typeof cr === 'object' ? (cr.cr || 0) : cr;
      // Handle fractional CRs
      if (typeof crValue === 'string') {
        if (crValue.includes('/')) {
          const [num, denom] = crValue.split('/').map(Number);
          crValue = num / denom;
        } else {
          crValue = parseFloat(crValue);
        }
      }
      // PB = floor(CR/4) + 2, minimum 2
      return Math.max(2, Math.floor(crValue / 4) + 2);
    }

    // Default to +2
    return 2;
  }

  /**
   * Find the optimal direction for a cone or line AoE to hit the most targets
   * @param {Object} attacker - Entity performing the action
   * @param {Array} potentialTargets - Array of potential target entities
   * @param {string} aoeType - 'cone' or 'line'
   * @param {number} aoeSize - Size of the AoE in grid squares
   * @returns {Object} { direction: {x, y}, targetsHit: number, affectedTargets: Array }
   */
  findOptimalAoEDirection(attacker, potentialTargets, aoeType, aoeSize) {
    if (!potentialTargets || potentialTargets.length === 0) {
      return { direction: { x: 1, y: 0 }, targetsHit: 0, affectedTargets: [] };
    }

    let bestDirection = { x: 1, y: 0 };
    let maxTargetsHit = 0;
    let bestAffectedTargets = [];

    // For each potential target, calculate the direction and see how many others are also hit
    for (const primaryTarget of potentialTargets) {
      const dx = primaryTarget.gridX - attacker.gridX;
      const dy = primaryTarget.gridY - attacker.gridY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist === 0) continue;

      const dirX = dx / dist;
      const dirY = dy / dist;

      let targetsHit = 0;
      const affectedTargets = [];

      for (const target of potentialTargets) {
        const targetDx = target.gridX - attacker.gridX;
        const targetDy = target.gridY - attacker.gridY;
        const targetDist = Math.sqrt(targetDx * targetDx + targetDy * targetDy);

        if (targetDist === 0 || targetDist > aoeSize) continue;

        let inArea = false;

        if (aoeType === 'cone') {
          // Cone: within range and within ~60 degree arc
          const dotProduct = (targetDx * dirX + targetDy * dirY) / targetDist;
          if (dotProduct >= 0.45) { // ~60 degree cone total
            inArea = true;
          }
        } else if (aoeType === 'line') {
          // Line: within range and close to the line direction
          const perpDist = Math.abs(targetDx * dirY - targetDy * dirX);
          if (perpDist <= 1.5) { // Within 1.5 squares of the line (5ft wide)
            // Must be in front of attacker
            const dotProduct = targetDx * dirX + targetDy * dirY;
            if (dotProduct > 0) {
              inArea = true;
            }
          }
        }

        if (inArea) {
          targetsHit++;
          affectedTargets.push(target);
        }
      }

      if (targetsHit > maxTargetsHit) {
        maxTargetsHit = targetsHit;
        bestDirection = { x: dirX, y: dirY };
        bestAffectedTargets = affectedTargets;
      }
    }

    console.log(`[WeaponSystem] Optimal AoE direction found: ${aoeType} hitting ${maxTargetsHit} targets`);
    return { direction: bestDirection, targetsHit: maxTargetsHit, affectedTargets: bestAffectedTargets };
  }

  /**
   * Get all targets in an AoE area (cone, line, sphere)
   * @param {Object} attacker - Entity performing the action
   * @param {Object} action - Action with AoE properties
   * @param {Object} primaryTarget - The primary target (used for direction)
   * @returns {Array} Array of target entities in the area
   */
  getAoETargets(attacker, action, primaryTarget) {
    const allTargets = [];

    // Get all potential targets (players for monster attacks, enemies for player attacks)
    const isMonster = !attacker.isPlayer && !this.gameState.playerCharacters?.has(attacker.id);
    let potentialTargets = [];

    if (isMonster) {
      // Monster attacking - target players
      if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
        potentialTargets = this.gameState.characters.filter(c => {
          if (!c.isPlayer) return false;
          const hp = c.hp ?? c.hitPoints?.current ?? 0;
          return hp > 0 && c.gridX !== undefined && c.gridY !== undefined;
        });
      }
    } else {
      // Player attacking - target enemies
      potentialTargets = (this.gameState.enemies || []).filter(e => {
        const hp = e.hp ?? e.hitPoints?.current ?? 0;
        return hp > 0 && e.gridX !== undefined && e.gridY !== undefined;
      });
    }

    // Parse AoE type from action description
    const description = (action.description || action.rawEntries?.join(' ') || '').toLowerCase();
    let aoeType = 'single';
    let aoeSize = 0;

    // Check for cone (e.g., "30-foot cone", "60 foot cone")
    const coneMatch = description.match(/(\d+)[- ]?(?:foot|ft\.?)\s*cone/i);
    if (coneMatch) {
      aoeType = 'cone';
      aoeSize = parseInt(coneMatch[1]) / 5; // Convert feet to squares
    }

    // Check for line (e.g., "60-foot line", "100 foot line")
    const lineMatch = description.match(/(\d+)[- ]?(?:foot|ft\.?)\s*line/i);
    if (lineMatch) {
      aoeType = 'line';
      aoeSize = parseInt(lineMatch[1]) / 5;
    }

    // Check for sphere/radius (e.g., "20-foot radius", "15 foot sphere")
    const sphereMatch = description.match(/(\d+)[- ]?(?:foot|ft\.?)\s*(?:radius|sphere)/i);
    if (sphereMatch) {
      aoeType = 'sphere';
      aoeSize = parseInt(sphereMatch[1]) / 5;
    }

    if (aoeType === 'single' || !primaryTarget) {
      // Single target or no primary target
      return primaryTarget ? [primaryTarget] : [];
    }

    // INTELLIGENT TARGETING: For cones and lines, find the optimal direction to hit most targets
    if ((aoeType === 'cone' || aoeType === 'line') && potentialTargets.length > 1) {
      const optimal = this.findOptimalAoEDirection(attacker, potentialTargets, aoeType, aoeSize);
      if (optimal.targetsHit > 0) {
        console.log(`[WeaponSystem] Using optimal ${aoeType} direction to hit ${optimal.targetsHit} targets`);
        return optimal.affectedTargets;
      }
    }

    // Calculate direction from attacker to primary target
    const dx = primaryTarget.gridX - attacker.gridX;
    const dy = primaryTarget.gridY - attacker.gridY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const dirX = dist > 0 ? dx / dist : 1;
    const dirY = dist > 0 ? dy / dist : 0;

    for (const target of potentialTargets) {
      const targetDx = target.gridX - attacker.gridX;
      const targetDy = target.gridY - attacker.gridY;
      const targetDist = Math.sqrt(targetDx * targetDx + targetDy * targetDy);

      if (targetDist === 0) continue; // Skip self

      let inArea = false;

      if (aoeType === 'cone') {
        // Cone: within range and within ~60 degree arc
        if (targetDist <= aoeSize) {
          const dotProduct = (targetDx * dirX + targetDy * dirY) / targetDist;
          if (dotProduct >= 0.45) { // ~60 degree cone total
            inArea = true;
          }
        }
      } else if (aoeType === 'line') {
        // Line: within range and close to the line direction
        if (targetDist <= aoeSize) {
          // Calculate perpendicular distance to line
          const perpDist = Math.abs(targetDx * dirY - targetDy * dirX);
          if (perpDist <= 1.5) { // Within 1.5 squares of the line (5ft wide)
            // Must be in front of attacker
            const dotProduct = targetDx * dirX + targetDy * dirY;
            if (dotProduct > 0) {
              inArea = true;
            }
          }
        }
      } else if (aoeType === 'sphere') {
        // Sphere centered on primary target
        const distToCenter = Math.sqrt(
          Math.pow(target.gridX - primaryTarget.gridX, 2) +
          Math.pow(target.gridY - primaryTarget.gridY, 2)
        );
        if (distToCenter <= aoeSize) {
          inArea = true;
        }
      }

      if (inArea) {
        allTargets.push(target);
      }
    }

    // Ensure primary target is included if not already
    if (primaryTarget && !allTargets.find(t => t.id === primaryTarget.id)) {
      allTargets.push(primaryTarget);
    }

    console.log(`[WeaponSystem] AoE ${aoeType} (${aoeSize * 5}ft): Found ${allTargets.length} targets`);
    return allTargets;
  }

  /**
   * Execute a save-based action (Fire Breath, Chilling Gaze, etc.)
   * @param {Object} attacker - Entity performing the action
   * @param {Object} action - Parsed action object with save property
   * @param {Array} targets - Array of target entities (or single target to expand via AoE)
   * @param {Object} options - Additional options { useAoE: boolean }
   * @returns {Promise<Object>} Save action result
   */
  async executeSaveAction(attacker, action, targets, options = {}) {
    // Check if this is an AoE action and expand targets if needed
    const primaryTarget = Array.isArray(targets) ? targets[0] : targets;
    let allTargets = Array.isArray(targets) ? targets : [targets];

    // Check if action description mentions AoE (cone, line, sphere)
    const description = (action.description || action.rawEntries?.join(' ') || '').toLowerCase();
    const isAoE = description.includes('cone') || description.includes('line') ||
      description.includes('radius') || description.includes('sphere');

    if (isAoE && primaryTarget) {
      allTargets = this.getAoETargets(attacker, action, primaryTarget);
    }

    console.log(`[WeaponSystem] Executing save action: ${action.name} against ${allTargets.length} target(s)${isAoE ? ' (AoE)' : ''}`);

    // Extract save information from the action
    const saveDC = action.save?.dc || 13;
    const saveAbility = action.save?.ability || 'dex';
    const halfOnSave = action.save?.onSave === 'half' || action.save?.half || false;

    // Build full ability name for display
    const saveAbilityFull = {
      'str': 'Strength', 'dex': 'Dexterity', 'con': 'Constitution',
      'int': 'Intelligence', 'wis': 'Wisdom', 'cha': 'Charisma'
    }[saveAbility.toLowerCase().substring(0, 3)] || saveAbility;

    // Get damage information
    let damageFormula = '1d6';
    let damageType = 'fire';

    if (Array.isArray(action.damage) && action.damage.length > 0) {
      damageFormula = action.damage[0].formula || '1d6';
      damageType = action.damage[0].type || 'fire';
    } else if (typeof action.damage === 'string') {
      damageFormula = action.damage;
      damageType = action.damageType || 'fire';
    }

    // Get conditions from action
    const conditionsToApply = action.conditions || [];

    const results = [];
    const currentRound = this.gameState.rightPanel?.round || 1;

    // Process each target
    for (const target of allTargets) {
      // Get target's save modifier
      const saveMod = this.getSaveModifier(target, saveAbility);

      // Check for Magic Resistance - grants advantage on saves vs spells/magical effects
      const hasMagicResist = hasMagicResistance(target);

      // Roll saving throw (with advantage if Magic Resistance)
      let saveRoll, rawRoll;
      if (hasMagicResist) {
        // Roll with advantage
        const roll1 = rollDice('1d20');
        const roll2 = rollDice('1d20');
        const raw1 = roll1.rolls?.[0] ?? roll1.total;
        const raw2 = roll2.rolls?.[0] ?? roll2.total;
        rawRoll = Math.max(raw1, raw2);
        saveRoll = raw1 >= raw2 ? roll1 : roll2;
        console.log(`[Magic Resistance] ${target.name} has Magic Resistance - rolling with advantage: ${raw1}, ${raw2} -> ${rawRoll}`);
      } else {
        saveRoll = rollDice('1d20');
        rawRoll = saveRoll.rolls?.[0] ?? saveRoll.total;
      }

      const saveTotal = rawRoll + saveMod;
      let saved = saveTotal >= saveDC;

      // Check for Legendary Resistance - can choose to succeed on failed save
      if (!saved) {
        const legendaryRes = getLegendaryResistance(target);
        if (legendaryRes.hasLegendaryResistance && legendaryRes.usesRemaining > 0) {
          // Use Legendary Resistance to auto-succeed
          saved = true;
          console.log(`[Legendary Resistance] ${target.name} uses Legendary Resistance (${legendaryRes.usesRemaining - 1}/${legendaryRes.maxUses} remaining)`);

          // Dispatch to decrement uses
          this.dispatch({
            type: 'USE_LEGENDARY_RESISTANCE',
            payload: { entityId: target.id }
          });

          // Add chat message
          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `**${target.name}** uses Legendary Resistance to succeed on the save! (${legendaryRes.usesRemaining - 1}/${legendaryRes.maxUses} remaining)`,
              type: 'combat',
              timestamp: Date.now()
            }
          });
        }
      }

      // Calculate damage
      const damageRoll = rollDice(damageFormula);
      let totalDamage = damageRoll.total;

      // Apply half damage on save if applicable
      if (saved && halfOnSave) {
        totalDamage = Math.floor(totalDamage / 2);
      } else if (saved && !halfOnSave) {
        totalDamage = 0;
      }

      // Apply damage
      const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
      const newHp = Math.max(0, currentHp - totalDamage);

      if (totalDamage > 0) {
        this.dispatch({
          type: 'UPDATE_HP',
          payload: {
            entityId: target.id,
            newHp: newHp,
            damage: totalDamage,
            isPlayer: target.isPlayer || false
          }
        });

        // Record combat damage
        this.dispatch({
          type: 'RECORD_COMBAT_DAMAGE',
          payload: {
            attackerId: attacker.id,
            targetId: target.id,
            damage: totalDamage,
            damageType: damageType,
            weapon: action.name,
            isSpell: false,
            isCritical: false,
            isRanged: false,
            isFriendlyFire: attacker.isPlayer && target.isPlayer,
            round: currentRound,
            attackerName: attacker.name,
            targetName: target.name
          }
        });

        if (attacker.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: {
              characterId: attacker.id,
              event: {
                type: 'DAMAGE_DEALT',
                amount: totalDamage,
                targetId: target.id,
                targetIsHighestCR: !target.isPlayer && (target.cr || 0) >= Math.max(...(this.gameState.enemies || []).map(enemy => enemy.cr || 0), 0),
                targetIsElite: !target.isPlayer && (target.isElite || target.type === 'elite' || target.type === 'boss' || (target.cr || 0) >= 5),
                whileUnderCondition: (attacker.statusEffects || []).some(effect => effect?.isDebuff || effect?.type === 'condition')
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
          if (!saved) {
            this.dispatch({
              type: 'BROADCAST_PERSONAL_MISSION_EVENT',
              payload: { excludeCharacterId: target.id, event: { type: 'ALLY_FAILED_SAVE', allyId: target.id } }
            });
          }
        }

        if (attacker.isPlayer && target.isPlayer) {
          this.dispatch({
            type: 'PROCESS_PERSONAL_MISSION_EVENT',
            payload: { characterId: attacker.id, event: { type: 'ALLY_DAMAGE_DEALT', amount: totalDamage, targetId: target.id } }
          });
        }

        // Check if target was killed
        if (newHp <= 0) {
          this.dispatch({
            type: 'RECORD_COMBAT_KILL',
            payload: {
              killerId: attacker.id,
              enemyId: target.id,
              round: currentRound,
              weapon: action.name,
              killerName: attacker.name
            }
          });
          if (attacker.isPlayer && !target.isPlayer) {
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: { characterId: attacker.id, event: { type: 'KILL', targetId: target.id, previousHp: currentHp, maxHp: target.hitPoints?.max ?? target.maxHp } }
            });
          }
          if (target.isPlayer) {
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: { characterId: target.id, event: { type: 'DROPPED_TO_ZERO' } }
            });
          }
        }

        // Trigger hit animation
        this.dispatch({
          type: 'PLAY_HIT_ANIMATION',
          payload: {
            targetId: target.id,
            targetPosition: { gridX: target.gridX, gridY: target.gridY },
            hitType: 'damage',
            damage: totalDamage,
            damageType: damageType
          }
        });
      }

      // Apply conditions on failed save
      if (!saved && conditionsToApply.length > 0) {
        for (const condition of conditionsToApply) {
          this.dispatch({
            type: 'ADD_CONDITION',
            payload: {
              entityId: target.id,
              condition: condition,
              source: action.name,
              duration: action.conditionDuration || -1, // -1 = until saved, otherwise rounds
              saveDC: saveDC, // Pass save DC for end-of-turn saves
              saveAbility: saveAbility // Pass save ability for end-of-turn saves
            }
          });
          if (attacker.isPlayer) {
            const lostActionConditions = ['stunned', 'paralyzed', 'incapacitated', 'unconscious', 'petrified'];
            this.dispatch({
              type: 'PROCESS_PERSONAL_MISSION_EVENT',
              payload: {
                characterId: attacker.id,
                event: {
                  type: 'CONDITION_APPLIED',
                  targetId: target.id,
                  targetIsAlly: Boolean(target.isPlayer),
                  causesLostAction: lostActionConditions.includes(String(condition).toLowerCase()),
                  dealtDamageThisTurn: totalDamage > 0
                }
              }
            });
          }
        }
      }

      results.push({
        target,
        saveRoll: rawRoll,
        saveModifier: saveMod,
        saveTotal,
        saveDC,
        saved,
        damage: totalDamage,
        damageType,
        conditionsApplied: !saved ? conditionsToApply : []
      });

      // Log the saving throw to the dice roll log
      this.dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          id: `save-${Date.now()}-${target.id}`,
          user: target.name,
          purpose: `${saveAbilityFull} Save vs ${action.name}`,
          rollType: 'save',
          notation: '1d20',
          dieType: 'd20',
          result: {
            rolls: [rawRoll],
            modifier: saveMod,
            total: saveTotal
          },
          modifier: saveMod,
          total: saveTotal,
          // Save-specific data
          saveDC: saveDC,
          savePassed: saved,
          saveAbility: saveAbility,
          timestamp: Date.now()
        }
      });
    }

    // Log to chat (not combat message - that would create a duplicate dice roll card)
    const targetNames = targets.map(t => t.name).join(', ');

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: attacker.name,
        content: `uses ${action.name}! DC ${saveDC} ${saveAbilityFull} save vs ${targetNames}`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    // Show result popup for each target
    for (const result of results) {
      const saveResultText = result.saved
        ? (halfOnSave ? `SAVED (half damage)` : `SAVED (no damage)`)
        : `FAILED`;

      const conditionText = result.conditionsApplied.length > 0
        ? ` - ${result.conditionsApplied.join(', ')}!`
        : '';

      this.dispatch({
        type: 'SHOW_ACTION_RESULT_POPUP',
        payload: {
          actorName: attacker.name,
          actorToken: attacker.portraitPath || attacker.tokenPath,
          actionName: action.name,
          actionIcon: '💥',
          targetName: result.target.name,
          targetToken: result.target.portraitPath || result.target.tokenPath,
          // Structured save data for proper display
          isSavingThrowSpell: true,
          saveType: saveAbility,
          saveRoll: result.saveRoll,
          saveMod: result.saveModifier,
          saveTotal: result.saveTotal,
          savePassed: result.saved,
          saveDC: saveDC,
          // Damage data
          damage: result.damage,
          damageType: result.damageType,
          success: !result.saved, // For monster, success = target failed save
          isCrit: false,
          isFumble: false,
          effectDescription: result.conditionsApplied.length > 0
            ? `${result.conditionsApplied.join(', ')} applied!`
            : (result.damage > 0 ? `${result.damage} ${result.damageType} damage` : null),
          actorHudCorner: this.getCharacterHudCorner(attacker.id),
          isAIAction: true,
          isSaveAction: false, // Save roll is logged separately via ADD_DICE_ROLL_LOG
          requireConfirmation: false,
          timestamp: Date.now()
        }
      });

      // Small delay between target popups for readability
      if (results.length > 1) {
        await this.delay(500);
      }
    }

    return {
      action: action.name,
      saveDC,
      saveAbility,
      results
    };
  }
}

export default WeaponSystem;
