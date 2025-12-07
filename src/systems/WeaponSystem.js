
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
   * Parse an action string into a structured attack object.
   * Example: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) piercing damage."
   */
  parseAction(actionName, actionEntries) {
    const text = actionEntries.join(' ');
    const attack = {
      name: actionName,
      type: 'weapon',
      toHit: 0,
      reach: 5,
      targetCount: 1,
      damage: '1d4',
      damageType: 'slashing',
      isMultiattack: actionName.toLowerCase().includes('multiattack')
    };

    // Parse To Hit
    const toHitMatch = text.match(/([+-]?\d+)\s+to hit/);
    if (toHitMatch) {
      attack.toHit = parseInt(toHitMatch[1], 10);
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

    // Parse Damage
    // Matches: "Hit: 5 (1d6 + 2) piercing damage"
    const damageMatch = text.match(/Hit:.*?\((\d+d\d+\s*[+-]?\s*\d*)\)\s+(\w+)\s+damage/);
    if (damageMatch) {
      attack.damage = damageMatch[1];
      attack.damageType = damageMatch[2];
    } else {
      // Fallback for fixed damage "Hit: 5 piercing damage"
      const fixedDamageMatch = text.match(/Hit:\s+(\d+)\s+(\w+)\s+damage/);
      if (fixedDamageMatch) {
        attack.damage = fixedDamageMatch[1]; // Will just be a number, rollDice handles '5' as 5
        attack.damageType = fixedDamageMatch[2];
      }
    }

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
      console.log(`[WeaponSystem] ${attacker.name} has no inventory to check for ammunition`);
      return { hasAmmo: false, ammoItem: null, ammoType: ammoType };
    }
    
    // Find ammunition item in inventory
    const ammoItem = inventory.find(item => 
      item.type === 'ammunition' && 
      item.ammunitionType === ammoType &&
      (item.quantity > 0 || item.quantity === undefined)
    );
    
    if (ammoItem) {
      console.log(`[WeaponSystem] Found ${ammoItem.quantity || 1} ${ammoType}(s) in ${attacker.name}'s inventory`);
      return { hasAmmo: true, ammoItem: ammoItem, ammoType: ammoType };
    }
    
    console.log(`[WeaponSystem] ${attacker.name} has no ${ammoType} ammunition!`);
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
    
    console.log(`[WeaponSystem] ${attacker.name} uses 1 ${ammoItem.name}. ${newQuantity} remaining.`);
    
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
   * Execute a physical attack.
   * @param {Object} attacker - Entity performing the attack
   * @param {Object} weaponAction - Parsed weapon action object (or raw action entry)
   * @param {Object} target - Target entity
   * @param {Object} options - Additional options { use3DDice: boolean, weapon: Object }
   * @returns {Promise<Object>} Attack result
   */
  async executeAttack(attacker, weaponAction, target, options = {}) {
    // If raw action passed, parse it
    let attack = weaponAction;
    if (!attack.toHit && attack.entries) {
      attack = this.parseAction(attack.name, attack.entries);
    }

    console.log(`[WeaponSystem] ${attacker.name} attacks ${target.name} with ${attack.name}`);

    // Check for ammunition requirements
    const weapon = options.weapon || attack;
    const ammoCheck = this.checkAmmunition(attacker, weapon);
    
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
    
    // Use 3D dice integration if enabled
    const use3DDice = this.gameState.settings?.use3DDice;

    if (use3DDice) {
      // Use the integrated dice system with 3D display and chat logging
      return this.executeAttackWith3DDice(attacker, attack, target, isPlayerAttack);
    } else {
      // Use the legacy synchronous dice system
      return this.executeAttackLegacy(attacker, attack, target);
    }
  }

  /**
   * Execute attack with 3D dice integration
   */
  async executeAttackWith3DDice(attacker, attack, target, isPlayerAttack) {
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
    const targetAC = typeof target.ac === 'object' 
      ? target.ac.ac || target.ac.value || 10 
      : target.ac || 10;

    // Use performAttackSequence for monsters (handles full attack + damage)
    if (!isPlayerAttack) {
      const result = await performAttackSequence(this.dispatch, this.gameState, {
        attacker: attacker,
        target: target,
        attackName: attack.name,
        toHitBonus: attack.toHit || 0,
        damageFormula: attack.damage || '1d4',
        damageType: attack.damageType || 'slashing'
      });

      return {
        hit: result.hit,
        crit: result.crit,
        damage: result.damage || 0
      };
    }

    // For players, use individual rolls for more control
    const attackResult = await rollDiceWithIntegration(this.dispatch, this.gameState, {
      notation: `1d20+${attack.toHit || 0}`,
      rollType: 'attack',
      rollLabel: `${attack.name} Attack`,
      rollerName: attacker.name,
      rollerId: attacker.id,
      rollerToken: attacker.portraitPath || attacker.tokenPath,
      position: position,
      diceColor: diceColor,
      modifier: attack.toHit || 0,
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

      const totalDamage = Math.max(1, damageResult.finalTotal);

      // Apply damage
      const newHp = Math.max(0, target.hp - totalDamage);
      this.dispatch({
        type: 'UPDATE_HP',
        payload: {
          entityId: target.id,
          newHp: newHp
        }
      });

      return {
        hit: true,
        crit: attackResult.isCrit,
        damage: totalDamage
      };
    } else {
      return {
        hit: false,
        crit: false,
        fumble: attackResult.isFumble,
        damage: 0
      };
    }
  }

  /**
   * Legacy synchronous attack execution (when 3D dice is disabled)
   */
  executeAttackLegacy(attacker, attack, target) {
    // 1. Roll To Hit
    const hitRoll = rollDice('1d20');
    const totalHit = hitRoll.total + (attack.toHit || 0);
    const targetAC = typeof target.ac === 'object' 
      ? target.ac.ac || target.ac.value || 10 
      : target.ac || 10;

    // Determine Hit/Miss/Crit
    const isCrit = hitRoll.rolls[0] === 20;
    const isCritFail = hitRoll.rolls[0] === 1;
    const isHit = !isCritFail && (isCrit || totalHit >= targetAC);

    let resultMessage = `${attacker.name} uses ${attack.name} on ${target.name}. Attack: ${totalHit} (AC ${targetAC})`;

    if (isHit) {
      // 2. Roll Damage
      let damageFormula = attack.damage || '1d4';

      // Double dice for crit
      if (isCrit) {
        resultMessage += " - CRITICAL HIT!";
        const diceMatch = damageFormula.match(/(\d+)d(\d+)/);
        if (diceMatch) {
            const diceCount = parseInt(diceMatch[1]) * 2;
            damageFormula = damageFormula.replace(/(\d+)d(\d+)/, `${diceCount}d${diceMatch[2]}`);
        }
      } else {
        resultMessage += " - Hit!";
      }

      const damageRoll = rollDice(damageFormula);
      const totalDamage = Math.max(1, damageRoll.total); // Min 1 damage on hit

      // 3. Apply Damage
      const newHp = Math.max(0, target.hp - totalDamage);

      this.dispatch({
        type: 'UPDATE_HP',
        payload: {
            entityId: target.id,
            newHp: newHp
        }
      });

      resultMessage += ` Damage: ${totalDamage} ${attack.damageType || 'damage'}`;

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

      return {
        hit: true,
        crit: isCrit,
        damage: totalDamage
      };

    } else {
      resultMessage += " - Miss.";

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

      return {
        hit: false,
        crit: false,
        fumble: isCritFail,
        damage: 0
      };
    }
  }

  /**
   * Simple delay utility
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default WeaponSystem;
