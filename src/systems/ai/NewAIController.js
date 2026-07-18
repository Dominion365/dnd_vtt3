
import {
  Selector, Sequence, Action, Condition, NodeStatus,
  Inverter, Succeeder
} from './BehaviorTree';
import { getAIProfile, getAIProfileAsync, loadAIProfileForMonster } from '../../models/AIProfile';
import { UtilityScorer } from './UtilityScorer';
import { findPath, wallBlocksMovement } from '../../utils/pathfinding';
import { rollDice, getSkillDiceNotation } from '../../utils/dice';
import SpellCastingSystem from '../SpellCastingSystem';
import WeaponSystem from '../WeaponSystem';
import { getSneakAttackDice, checkSneakAttackEligibility } from '../../utils/rogueUtils';
import { ActionParser } from '../../utils/ActionParser';
import { generateMonsterActionText, generateSpellNarration } from '../../utils/monsterActionTextGenerator';
import { canCreaturePassThrough } from '../../utils/largeCreatureMovement';
import { getEffectiveArmorClass } from '../../utils/combatStats';
import monsterManualPlaybooks from '../../data/monster_playbooks/mm_playbooks.json';

/**
 * NewAIController
 *
 * The main driver for the new AI system.
 * Uses Behavior Trees and Utility Scoring to make decisions.
 */
// Cache behavior trees outside the class to persist across turns
const behaviorTreeCache = {};
const monsterManualPlaybookIndex = monsterManualPlaybooks?.playbooks || {};

export class NewAIController {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
    this.utilityScorer = new UtilityScorer();
    this.spellSystem = new SpellCastingSystem(gameState, dispatch);
    this.weaponSystem = new WeaponSystem(gameState, dispatch);
  }

  /**
   * Check if a creature is dominated/charmed and under player control
   * @param {Object} enemy - The enemy entity
   * @returns {Object|null} - Domination info or null if not dominated
   */
  isDominated(enemy) {
    const dominatedCreatures = this.gameState.dominatedCreatures || {};
    return dominatedCreatures[enemy.id] || null;
  }

  /**
   * Check if a target is hidden and cannot be directly targeted
   * @param {Object} target - The target entity
   * @returns {boolean}
   */
  isHidden(target) {
    const conditions = target.conditions || [];
    const hidden = conditions.includes('hidden') || conditions.includes('hiding');
    if (hidden) {
      // console.log(`[NewAIController] Target ${target.name} is HIDDEN/HIDING`); 
    }
    return hidden;
  }

  /**
   * Check if a creature has a condition that affects combat
   * @param {Object} entity - The entity to check
   * @param {string} condition - The condition to check for
   * @returns {boolean}
   */
  hasCondition(entity, condition) {
    const conditions = entity.conditions || [];
    return conditions.includes(condition);
  }

  /**
   * Get attack roll modifiers based on conditions (Rogue Cunning Strike effects)
   * Also checks creature TRAITS like Pack Tactics, Sunlight Sensitivity
   * @param {Object} attacker - The attacker entity
   * @param {Object} target - The target entity
   * @param {string} attackType - 'melee' or 'ranged'
   * @returns {Object} { advantage: boolean, disadvantage: boolean, autoCrit: boolean }
   */
  getConditionAttackModifiers(attacker, target, attackType = 'melee') {
    let advantage = false;
    let disadvantage = false;
    let autoCrit = false;

    // === CREATURE TRAIT CHECKS ===

    // Pack Tactics: Advantage on attack if ally is adjacent to target
    if (this.hasTrait(attacker, 'pack tactics')) {
      const hasAllyNearTarget = this.hasAllyAdjacentToTarget(attacker, target);
      if (hasAllyNearTarget) {
        advantage = true;
        console.log(`[AI] ${attacker.name} has Pack Tactics - ally adjacent to ${target.name}, granting advantage`);
      }
    }

    // Sunlight Sensitivity: Disadvantage in direct sunlight
    if (this.hasTrait(attacker, 'sunlight sensitivity')) {
      // For now, assume sunlight if outdoors - could be enhanced with lighting system
      const isInSunlight = this.gameState.environment?.lighting === 'daylight' ||
        this.gameState.environment?.outdoors === true ||
        this.gameState.mapData?.isOutdoors === true;
      if (isInSunlight) {
        disadvantage = true;
        console.log(`[AI] ${attacker.name} has Sunlight Sensitivity - disadvantage on attack`);
      }
    }

    // Attacker conditions
    const attackerConditions = attacker.conditions || [];

    // Poisoned attacker has disadvantage on attacks
    if (attackerConditions.includes('poisoned')) {
      disadvantage = true;
    }

    // Blinded attacker has disadvantage on attacks
    if (attackerConditions.includes('blinded')) {
      disadvantage = true;
    }

    // Target conditions
    const targetConditions = target.conditions || [];

    // Attacks against blinded target have advantage
    if (targetConditions.includes('blinded')) {
      advantage = true;
    }

    // Attacks against prone target
    if (targetConditions.includes('prone')) {
      if (attackType === 'melee') {
        advantage = true; // Melee advantage vs prone
      } else {
        disadvantage = true; // Ranged disadvantage vs prone
      }
    }

    // Attacks against unconscious target
    if (targetConditions.includes('unconscious')) {
      advantage = true;
      // Melee attacks within 5ft are automatic crits
      if (attackType === 'melee') {
        autoCrit = true;
      }
    }

    // Paralyzed target - same as unconscious for attack purposes
    if (targetConditions.includes('paralyzed')) {
      advantage = true;
      if (attackType === 'melee') {
        autoCrit = true;
      }
    }

    // Restrained target - attacks have advantage
    if (targetConditions.includes('restrained')) {
      advantage = true;
    }

    // Stunned target - attacks have advantage
    if (targetConditions.includes('stunned')) {
      advantage = true;
    }

    return { advantage, disadvantage, autoCrit };
  }

  /**
   * Check if an ally (same faction as attacker) is adjacent to the target
   * Used for Pack Tactics
   * @param {Object} attacker - The attacking entity
   * @param {Object} target - The target entity
   * @returns {boolean} True if any ally is adjacent to target
   */
  hasAllyAdjacentToTarget(attacker, target) {
    if (target.gridX === undefined || target.gridY === undefined) {
      return false;
    }

    // Find all allies (same faction as attacker, excluding self)
    let allies = [];

    if (attacker.isPlayer) {
      // Player attacking - allies are other players
      if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
        allies = this.gameState.characters.filter(c =>
          c.isPlayer &&
          c.id !== attacker.id &&
          c.gridX !== undefined &&
          c.gridY !== undefined
        );
      }
    } else {
      // Enemy attacking - allies are other enemies
      if (this.gameState.enemies && Array.isArray(this.gameState.enemies)) {
        allies = this.gameState.enemies.filter(e =>
          e.id !== attacker.id &&
          e.gridX !== undefined &&
          e.gridY !== undefined
        );
      }
    }

    // Check if any ally is adjacent (within 1.5 squares) to target
    for (const ally of allies) {
      const hp = ally.hp ?? ally.hitPoints?.current ?? 0;
      if (hp <= 0) continue; // Dead allies don't count

      const dist = this.calculateDistance(ally, target);
      if (dist <= 1.5) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if AI creature's turn is limited by Dazed condition (Cunning Strike)
   * @param {Object} creature - The creature entity
   * @returns {Object} { isLimited: boolean, actionLimit: number }
   */
  checkDazedLimit(creature) {
    if (this.hasCondition(creature, 'dazed')) {
      // Dazed: Can only take 1 action OR 1 move OR 1 bonus action
      return { isLimited: true, actionLimit: 1 };
    }
    return { isLimited: false, actionLimit: Infinity };
  }

  /**
   * Check if a creature has the charmed condition
   * @param {Object} enemy - The enemy entity
   * @returns {boolean}
   */
  isCharmed(enemy) {
    const conditions = enemy.conditions || [];
    const activeEffects = this.gameState.activeEffects?.[enemy.id] || [];

    // Check direct conditions
    if (conditions.includes('charmed') || conditions.includes('dominated')) {
      return true;
    }

    // Check active effects for charm-type conditions
    const charmEffects = activeEffects.filter(effect =>
      effect.conditions?.includes('charmed') ||
      effect.conditions?.includes('dominated') ||
      effect.spellName?.toLowerCase().includes('charm') ||
      effect.spellName?.toLowerCase().includes('dominate')
    );

    return charmEffects.length > 0;
  }

  /**
   * Execute the AI turn for a specific enemy.
   * @param {Object} enemy - The enemy entity
   */
  async executeAITurn(enemy) {
    // FIRST: Verify the enemy still exists in the game state (may have been deleted)
    const enemyStillExists = this.gameState.enemies?.some(e => e.id === enemy.id) ||
      this.gameState.turnOrder?.some(e => e.id === enemy.id);

    if (!enemyStillExists) {
      console.log(`[AI] Skipping turn for ${enemy.name} - token has been removed from the map`);
      // Just end the turn immediately without doing anything
      this.dispatch({ type: 'END_AI_TURN', payload: { enemyId: enemy.id } });
      return;
    }

    // 0. Check if creature is dominated/charmed - hand control to player
    const dominationInfo = this.isDominated(enemy);
    const isCharmed = this.isCharmed(enemy);

    if (dominationInfo || isCharmed) {
      // Get the controller information
      const controllerId = dominationInfo?.controllerId || null;
      const controllerName = dominationInfo?.controllerName || 'Player';

      // Show the dominated creature popup for player control
      this.dispatch({
        type: 'SHOW_DOMINATED_CREATURE_POPUP',
        payload: {
          creatureId: enemy.id,
          controllerId,
          controllerName
        }
      });

      // Show notification about dominated creature's turn
      this.dispatch({
        type: 'SHOW_ACTION_RESULT_POPUP',
        payload: {
          actorName: enemy.name,
          actorToken: enemy.portraitPath,
          actionName: 'Dominated Turn',
          actionIcon: '💜',
          result: `${enemy.name} awaits your commands!`,
          effectDescription: `Controlled by ${controllerName}`,
          isAIAction: true,
          isDominatedTurn: true,
          requireConfirmation: false,
          timestamp: Date.now()
        }
      });

      // Don't execute normal AI - return and let player control
      // The turn will be ended when the player uses END_DOMINATED_CREATURE_TURN
      return;
    }

    // 1. Get AI Profile (async loading - only loads if not cached)
    // enemy.aiProfile might be an object (from factory) or a string ID (from legacy)
    let profile;
    if (typeof enemy.aiProfile === 'object') {
      profile = enemy.aiProfile;
    } else if (enemy.aiProfile) {
      // Use async loading for profile ID
      profile = await getAIProfileAsync(enemy.aiProfile);
    } else {
      // Try to find best profile for this monster by name/type
      profile = await loadAIProfileForMonster(enemy);
    }

    // 2. Enhance enemy object with profile data for this turn
    const enemyWithProfile = { ...enemy, aiProfile: profile };

    // 2.5 Process Recharge Rolls (if any abilities are on cooldown)
    const enemyActions = this.getRawActions(enemyWithProfile);
    if (enemyWithProfile.cooldowns && enemyActions.length > 0) {
      let cooldownsChanged = false;
      const newCooldowns = { ...enemyWithProfile.cooldowns };
      const { ActionParser } = await import('../../utils/ActionParser');
      const { rollDice } = await import('../../utils/dice');

      for (const [actionName, state] of Object.entries(newCooldowns)) {
        // If state is explicitly FALSE, it means it's waiting for recharge
        // (Daily uses are numbers, we don't recharge them typically unless Long Rest)
        if (state === false) {
          const actionDef = enemyActions.find(a => a.name === actionName);
          if (actionDef) {
            const parsed = ActionParser.parseAction(actionDef, enemyWithProfile);
            if (parsed.limit && parsed.limit.type === 'recharge') {
              const roll = rollDice('1d6');
              const min = parsed.limit.min || 6;

              console.log(`[AI] Recharge check for ${actionName}: Rolled ${roll.total} (Needs ${min}+)`);

              if (roll.total >= min) {
                // Recharged!
                // We can delete the key or set to true. 
                delete newCooldowns[actionName];
                cooldownsChanged = true;

                this.dispatch({
                  type: 'ADD_CHAT_MESSAGE',
                  payload: {
                    sender: 'System',
                    content: `**${enemyWithProfile.name}** recharges **${actionName}**!`,
                    type: 'system',
                    timestamp: Date.now()
                  }
                });
              }
            }
          }
        }
      }

      if (cooldownsChanged) {
        enemyWithProfile.cooldowns = newCooldowns;
        this.dispatch({
          type: 'UPDATE_ENTITY_COOLDOWNS',
          payload: {
            id: enemyWithProfile.id,
            cooldowns: newCooldowns
          }
        });
      }
    }

    // 3. Update Memory/Perception (simplified for now)
    const perceptionContext = this.updatePerception(enemyWithProfile);

    // 3.5 Check Triggers
    if (profile.triggers && Array.isArray(profile.triggers)) {
      this.evaluateTriggers(profile.triggers, enemyWithProfile, perceptionContext);
    }

    // 3.6 Show turn announcement popup BEFORE any actions
    await this.showTurnAnnouncement(enemyWithProfile, perceptionContext);

    // 3.7 Fire passive start-of-turn trait abilities (Stench, Gaze, Regeneration, etc.)
    await this.executeStartOfTurnAbilities(enemyWithProfile, perceptionContext);

    // 4. Create Context
    const context = {
      actor: enemyWithProfile,
      gameState: this.gameState,
      dispatch: this.dispatch,
      perception: perceptionContext,
      utilityScorer: this.utilityScorer,
      controller: this, // Allow nodes to call back into controller methods
      memory: enemy.memory || {} // Persist memory
    };

    // 5. Execute Behavior Tree (main action)
    const tree = this.getBehaviorTree(profile.behavior_tree);
    try {
      await tree.execute(context);
    } catch (error) {
      console.error(`[AI] Error executing behavior tree for ${enemy.name}:`, error);
    }

    // 5a. Special action: Engulf (oozes/gelatinous cube)
    if (this.hasTrait(enemyWithProfile, 'amorphous') || (enemyWithProfile.name || '').toLowerCase().includes('pudding') ||
        (enemyWithProfile.name || '').toLowerCase().includes('jelly') || (enemyWithProfile.name || '').toLowerCase().includes('cube')) {
      const actions = this.getRawActions(enemyWithProfile);
      if (actions.some(a => (a.name || '').toLowerCase().includes('engulf'))) {
        await this.tryEngulf(enemyWithProfile, context.perception.closestTarget);
      }
    }

    // 5b. Bonus Action Pass
    // After the main action, check if the monster has bonus actions available and use the best one.
    await this.executeBonusActionIfAvailable(enemyWithProfile, context);

    // 6. End Turn
    this.dispatch({ type: 'END_AI_TURN', payload: { enemyId: enemy.id } });
  }

  /**
   * Fire passive start-of-turn trait abilities (Stench, Gaze, Regeneration).
   * Called at the start of every AI turn before the behavior tree runs.
   */
  async executeStartOfTurnAbilities(actor, perception) {
    const targets = perception.targetableTargets || [];
    const traits = actor.template?.trait || actor.traits || [];
    const traitNames = traits.map(t => (t.name || '').toLowerCase());

    // --- Regeneration (Troll, etc.) ---
    if (traitNames.some(n => n.includes('regeneration'))) {
      await this.tryRegeneration(actor, traits);
    }

    if (targets.length === 0) return;

    // --- Stench (Ghast, Troglodyte) ---
    if (traitNames.some(n => n.includes('stench'))) {
      await this.tryStenchAura(actor, targets, traits);
    }

    // --- Confusing Gaze (Umber Hulk) ---
    if (traitNames.some(n => n.includes('confusing gaze') || n.includes('confusion gaze'))) {
      await this.tryConfusionGaze(actor, targets, traits);
    }

    // --- Petrifying Gaze (Medusa, Basilisk) ---
    if (traitNames.some(n => n.includes('petrifying gaze') || n.includes('stone gaze') || n.includes('petrification'))) {
      await this.tryPetrifyingGaze(actor, targets, traits);
    }
  }

  /** Troll Regeneration — regain HP at start of turn unless took fire or acid damage */
  async tryRegeneration(actor, traits) {
    const regenTrait = traits.find(t => (t.name || '').toLowerCase().includes('regeneration'));
    if (!regenTrait) return;

    // Skip if took fire or acid damage since last turn (tracked via flag)
    if (actor.tookFireOrAcidDamage) return;

    const traitText = (regenTrait.entries || []).join(' ');
    const regenMatch = traitText.match(/regains?\s+(\d+)/i);
    const regenAmount = regenMatch ? parseInt(regenMatch[1]) : 10;

    const currentHp = actor.hp ?? actor.hitPoints?.current ?? 0;
    const maxHp = actor.maxHp ?? actor.hitPoints?.max ?? currentHp;
    if (currentHp <= 0 || currentHp >= maxHp) return;

    const newHp = Math.min(maxHp, currentHp + regenAmount);
    this.dispatch({ type: 'UPDATE_HP', payload: { entityId: actor.id, newHp, isPlayer: false, isHeal: true } });

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `💚 **${actor.name}** regenerates **${regenAmount} HP**! (${newHp}/${maxHp})`,
        type: 'combat', timestamp: Date.now()
      }
    });
  }

  /** Ghast/Troglodyte Stench — nearby creatures make CON save or become poisoned */
  async tryStenchAura(actor, targets, traits) {
    const stenchTrait = traits.find(t => (t.name || '').toLowerCase().includes('stench'));
    if (!stenchTrait) return;

    const traitText = (stenchTrait.entries || []).join(' ');
    const dcMatch = traitText.match(/dc\s*(\d+)/i);
    const dc = dcMatch ? parseInt(dcMatch[1]) : 13;

    const STENCH_RANGE = 2; // 10ft
    const nearbyTargets = targets.filter(t => this.calculateDistance(actor, t) <= STENCH_RANGE);
    if (nearbyTargets.length === 0) return;

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `🤢 The stench of **${actor.name}** overwhelms the area! (CON DC ${dc})`,
        type: 'combat', timestamp: Date.now()
      }
    });

    for (const target of nearbyTargets) {
      if (target.conditions?.includes('poisoned')) continue;
      const saveBonus = this.getTargetSaveBonus(target, 'con');
      const roll = rollDice('1d20');
      const total = roll.total + saveBonus;

      if (total < dc) {
        if (!this.isConditionImmune(target, 'poisoned')) {
          this.dispatch({ type: 'ADD_CONDITION', payload: { entityId: target.id, condition: 'poisoned' } });
        } else {
          console.log(`[AI] ${target.name} is immune to poisoned, skipping condition`);
        }
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `🤢 **${target.name}** is **poisoned** by the stench! (CON save: ${total} vs DC ${dc})`,
            type: 'combat', timestamp: Date.now()
          }
        });
      }
    }
    await this.delay(600);
  }

  /** Umber Hulk Confusing Gaze — creatures that see it make WIS save or are confused */
  async tryConfusionGaze(actor, targets, traits) {
    const gazeTrait = traits.find(t => {
      const n = (t.name || '').toLowerCase();
      return n.includes('confusing gaze') || n.includes('confusion gaze');
    });
    if (!gazeTrait) return;

    const traitText = (gazeTrait.entries || []).join(' ');
    const dcMatch = traitText.match(/dc\s*(\d+)/i);
    const dc = dcMatch ? parseInt(dcMatch[1]) : 15;
    const GAZE_RANGE = 6; // 30ft

    const gazeTargets = targets.filter(t => this.calculateDistance(actor, t) <= GAZE_RANGE);
    if (gazeTargets.length === 0) return;

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `👁️ **${actor.name}**'s multifaceted eyes disorient those who meet its gaze! (WIS DC ${dc})`,
        type: 'combat', timestamp: Date.now()
      }
    });
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: actor.name,
        actorToken: actor.portraitPath,
        actionName: 'Confusing Gaze',
        actionIcon: '👁️',
        result: `${actor.name}'s gaze disorients its foes!`,
        effectDescription: `WIS DC ${dc} or confused`,
        isAIAction: true, requireConfirmation: false, timestamp: Date.now()
      }
    });
    await this.delay(1000);

    for (const target of gazeTargets) {
      if (target.conditions?.includes('confused')) continue;
      const saveBonus = this.getTargetSaveBonus(target, 'wis');
      const roll = rollDice('1d20');
      const total = roll.total + saveBonus;

      if (total < dc) {
        if (!this.isConditionImmune(target, 'confused')) {
          this.dispatch({ type: 'ADD_CONDITION', payload: { entityId: target.id, condition: 'confused' } });
        } else {
          console.log(`[AI] ${target.name} is immune to confused, skipping condition`);
        }
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `👁️ **${target.name}** is **confused** by ${actor.name}'s gaze! (WIS save: ${total} vs DC ${dc})`,
            type: 'combat', timestamp: Date.now()
          }
        });
      } else {
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `**${target.name}** averts their eyes from ${actor.name}'s gaze. (WIS save: ${total} vs DC ${dc})`,
            type: 'combat', timestamp: Date.now()
          }
        });
      }
    }
    await this.delay(600);
  }

  /** Medusa/Basilisk Petrifying Gaze — CON save each turn or restrained → then petrified */
  async tryPetrifyingGaze(actor, targets, traits) {
    const gazeTrait = traits.find(t => {
      const n = (t.name || '').toLowerCase();
      return n.includes('petrif') || n.includes('stone gaze');
    });
    if (!gazeTrait) return;

    const traitText = (gazeTrait.entries || []).join(' ');
    const dcMatch = traitText.match(/dc\s*(\d+)/i);
    const dc = dcMatch ? parseInt(dcMatch[1]) : 14;
    const GAZE_RANGE = 6; // 30ft

    const gazeTargets = targets.filter(t => this.calculateDistance(actor, t) <= GAZE_RANGE);
    if (gazeTargets.length === 0) return;

    for (const target of gazeTargets) {
      if (target.conditions?.includes('petrified')) continue;
      const saveBonus = this.getTargetSaveBonus(target, 'con');
      const roll = rollDice('1d20');
      const total = roll.total + saveBonus;

      if (total < dc) {
        const alreadyRestrained = target.conditions?.includes('restrained');
        const newCondition = alreadyRestrained ? 'petrified' : 'restrained';
        if (!this.isConditionImmune(target, newCondition)) {
          this.dispatch({ type: 'ADD_CONDITION', payload: { entityId: target.id, condition: newCondition } });
        } else {
          console.log(`[AI] ${target.name} is immune to ${newCondition}, skipping condition`);
        }

        const msg = alreadyRestrained
          ? `🗿 **${target.name}** is fully **petrified** by ${actor.name}'s gaze! (CON save: ${total} vs DC ${dc})`
          : `🗿 **${target.name}** begins to turn to stone! **Restrained** by ${actor.name}'s gaze. (CON save: ${total} vs DC ${dc})`;

        this.dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { sender: 'System', content: msg, type: 'combat', timestamp: Date.now() } });
      } else {
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `**${target.name}** resists ${actor.name}'s petrifying gaze. (CON save: ${total} vs DC ${dc})`,
            type: 'combat', timestamp: Date.now()
          }
        });
      }
    }
    await this.delay(600);
  }

  evaluateTriggers(triggers, actor, perception) {
    // Simple trigger evaluation
    // Supported triggers: 'low_hp', 'ally_death_nearby'
    triggers.forEach(trigger => {
      if (trigger.condition === 'low_hp') {
        const hpPct = (actor.hp / actor.maxHp);
        if (hpPct < 0.3) {
          // Apply response - e.g. switch mode in memory
          // This is a placeholder for future state changes
          console.log(`[AI] Trigger ${trigger.condition} activated for ${actor.name}`);
        }
      }
    });
  }

  getBehaviorTree(treeId) {
    if (!behaviorTreeCache[treeId]) {
      behaviorTreeCache[treeId] = this.buildTree(treeId);
    }
    return behaviorTreeCache[treeId];
  }

  // Factory method to build specific trees
  buildTree(treeId) {
    // TODO: In a real system, these might be loaded from JSON
    // For now, we construct them programmatically based on ID

    if (treeId === 'zombie_attack_bt') {
      return new Selector('ZombieRoot', [
        new Sequence('AttackSequence', [
          new Condition('CanAttack', (ctx) => this.canAttackTarget(ctx)),
          new Action('Attack', (ctx) => this.performAttack(ctx))
        ]),
        new Sequence('ChaseSequence', [
          new Condition('HasTarget', (ctx) => this.hasTarget(ctx)),
          new Action('MoveToTarget', (ctx) => this.moveToTarget(ctx))
        ]),
        new Action('Idle', (ctx) => this.performIdle(ctx))
      ]);
    }

    // Generic melee-focused behavior tree used by most monsters
    // Reads profile settings: preferred_distance, target_priorities, retreat_threshold
    if (treeId === 'goblin_br_follow_attack_bt' || treeId === 'melee_skirmisher_bt') {
      return new Selector('MeleeSkirmisherRoot', [
        // Priority 1: Retreat if low HP and profile allows
        new Sequence('RetreatIfWounded', [
          new Condition('ShouldRetreat', (ctx) => this.shouldRetreatBasedOnProfile(ctx)),
          new Action('Retreat', (ctx) => this.performRetreat(ctx))
        ]),
        // Priority 2: Attack if in range (using profile's preferred_distance)
        new Sequence('AttackSequence', [
          new Condition('CanAttack', (ctx) => this.canAttackTargetWithProfile(ctx)),
          new Action('Attack', (ctx) => this.performAttackWithProfile(ctx))
        ]),
        // Priority 3: Move toward target (respecting profile's preferred_distance)
        new Sequence('ApproachSequence', [
          new Condition('HasTarget', (ctx) => this.hasTargetWithProfile(ctx)),
          new Action('MoveToTarget', (ctx) => this.moveToTargetWithProfile(ctx))
        ]),
        new Action('Idle', (ctx) => this.performIdle(ctx))
      ]);
    }

    // Goblin hit-and-run behavior tree - attack then disengage
    if (treeId === 'goblin_hit_and_run') {
      return new Selector('GoblinHitAndRunRoot', [
        // Priority 1: Retreat if low HP
        new Sequence('RetreatIfWounded', [
          new Condition('ShouldRetreat', (ctx) => this.shouldRetreatBasedOnProfile(ctx)),
          new Action('Retreat', (ctx) => this.performRetreat(ctx))
        ]),
        // Priority 2: If already attacked, disengage (Nimble Escape)
        new Sequence('DisengageAfterAttack', [
          new Condition('HasAttacked', (ctx) => ctx.hasAttackedThisTurn === true),
          new Action('NimbleEscape', (ctx) => this.performNimbleEscape(ctx))
        ]),
        // Priority 3: Attack if in range
        new Sequence('AttackSequence', [
          new Condition('CanAttack', (ctx) => this.canAttackTargetWithProfile(ctx)),
          new Action('Attack', (ctx) => this.performAttackWithProfile(ctx))
        ]),
        // Priority 4: Move toward target
        new Sequence('ApproachSequence', [
          new Condition('HasTarget', (ctx) => this.hasTargetWithProfile(ctx)),
          new Action('MoveToTarget', (ctx) => this.moveToTargetWithProfile(ctx))
        ]),
        new Action('Idle', (ctx) => this.performIdle(ctx))
      ]);
    }

    if (treeId === 'caster_root_bt') {
      return new Selector('CasterRoot', [
        // 1. Cast Spell if possible
        new Sequence('CastSpellSequence', [
          new Condition('HasTarget', (ctx) => this.hasTarget(ctx)),
          // TODO: Add check for available spell slots/cooldowns
          // For now, we assume if it has a spell action, it can try
          new Action('CastSpell', (ctx) => this.performCasterLogic(ctx))
        ]),
        // 2. Fallback to standard combat if no spells or invalid
        new Sequence('StandardCombat', [
          new Condition('CanAttack', (ctx) => this.canAttackTarget(ctx)),
          new Action('Attack', (ctx) => this.performAttack(ctx))
        ]),
        // 3. Reposition
        new Sequence('Reposition', [
          new Condition('HasTarget', (ctx) => this.hasTarget(ctx)),
          new Action('TacticalMove', (ctx) => this.performTacticalMove(ctx))
        ]),
        new Action('Idle', (ctx) => this.performIdle(ctx))
      ]);
    }

    // Default/Goblin Tree
    return new Selector('StandardRoot', [
      new Sequence('CombatSequence', [
        new Condition('IsInCombat', (ctx) => true), // Simplified
        new Selector('CombatTactics', [
          // Try to attack if in range
          new Sequence('AttackIfInRange', [
            new Condition('CanAttack', (ctx) => this.canAttackTarget(ctx)),
            new Action('Attack', (ctx) => this.performAttack(ctx))
          ]),
          // Approach if not in range
          new Sequence('Approach', [
            new Condition('HasVisibleTarget', (ctx) => this.hasTarget(ctx)),
            new Action('TacticalMove', (ctx) => this.performTacticalMove(ctx))
          ])
        ])
      ]),
      new Action('Idle', (ctx) => this.performIdle(ctx))
    ]);
  }

  updatePerception(enemy) {
    // Find visible targets using Line of Sight
    // Check if we have valid position for the enemy
    if (enemy.gridX === undefined || enemy.gridY === undefined) {
      return { visibleTargets: [], closestTarget: null };
    }

    // Get all player characters - prioritize characters array (tokens with grid positions)
    // over playerCharacters Map (base character data without positions)
    let allTargets = [];

    // Build a set of enemy IDs for quick lookup
    const enemyIds = new Set();
    if (this.gameState.enemies && Array.isArray(this.gameState.enemies)) {
      this.gameState.enemies.forEach(e => enemyIds.add(e.id));
    }

    // PRIORITY 1: Check characters array for player tokens (isPlayer: true)
    // This is where TutorialFight and Gauntlet mode spawn player characters WITH grid positions
    if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
      const characterTargets = this.gameState.characters.filter(c => {
        // Method 1: Explicit isPlayer/type flags
        const hasPlayerFlag = c.isPlayer === true || c.type === 'player' || c.type === 'PC';

        // Method 2: If token is in characters array but NOT in enemies array, treat as player target
        // This handles cases where player tokens don't have explicit isPlayer flags
        const isNotEnemy = !enemyIds.has(c.id);

        // Must be either explicitly marked as player OR not be an enemy
        if (!hasPlayerFlag && !isNotEnemy) {
          return false;
        }

        // Extract HP - handle various formats: number, object with current, object with hp property
        let hp = 0;
        if (typeof c.hp === 'number' && !isNaN(c.hp)) {
          hp = c.hp;
        } else if (typeof c.hp === 'object' && c.hp !== null) {
          hp = c.hp.current ?? c.hp.value ?? c.hp.average ?? 0;
        } else if (c.hitPoints?.current !== undefined) {
          hp = c.hitPoints.current;
        } else if (c.currentHP !== undefined) {
          hp = c.currentHP;
        } else if (c.maxHp !== undefined) {
          // If no current HP found but maxHp exists, assume full HP
          hp = c.maxHp;
        } else if (c.maxHP !== undefined) {
          hp = c.maxHP;
        }

        // Ensure hp is a valid number - default to assuming alive if we can't determine
        if (isNaN(hp) || hp === undefined || hp === null) {
          // Check for any HP-related property
          hp = c.hitPoints?.max ?? c.maxHp ?? c.maxHP ?? c.health ?? 1;
          if (isNaN(hp)) hp = 1; // Assume alive if no HP data found
        }

        return hp > 0;
      });
      allTargets.push(...characterTargets);
    }

    // PRIORITY 1.5: Check enemies array for potential "Player" targets (e.g. in test scenarios or factions)
    if (this.gameState.enemies && Array.isArray(this.gameState.enemies)) {
      const enemyTargets = this.gameState.enemies.filter(c => {
        // Skip self
        if (c.id === enemy.id) return false;

        // Check if it's a player definition inside the enemies array
        // OR if it's an enemy of a different faction (future proofing)
        // For now, look for isPlayer/type flags
        const isPlayer = c.isPlayer === true || c.type === 'player' || c.type === 'PC';
        if (!isPlayer) return false;

        const hp = c.hp || c.hitPoints?.current || 0;
        return hp > 0;
      });
      allTargets.push(...enemyTargets);
    }

    // PRIORITY 2: If no tokens found, fallback to playerCharacters Map
    if (allTargets.length === 0 && this.gameState.playerCharacters instanceof Map && this.gameState.playerCharacters.size > 0) {
      const mapTargets = Array.from(this.gameState.playerCharacters.values()).filter(c => {
        const hp = c.hp || c.hitPoints?.current || 0;
        return hp > 0;
      });

      // Try to find matching token in characters array to get grid position
      mapTargets.forEach(target => {
        const matchingToken = this.gameState.characters?.find(c => c.id === target.id);
        if (matchingToken && matchingToken.gridX !== undefined) {
          // Merge grid position from token
          allTargets.push({ ...target, gridX: matchingToken.gridX, gridY: matchingToken.gridY });
        } else {
          allTargets.push(target);
        }
      });
    }

    const visibleTargets = [];

    // Determine vision range from monster's senses
    // Priority: darkvision > blindsight > tremorsense > default 60ft
    const senses = enemy.senses || {};
    let visionRange = 12; // Default 60ft = 12 squares (5ft per square)

    if (senses.darkvision) {
      visionRange = Math.floor(senses.darkvision / 5); // Convert feet to squares
    } else if (senses.blindsight) {
      visionRange = Math.floor(senses.blindsight / 5);
    } else if (senses.tremorsense) {
      visionRange = Math.floor(senses.tremorsense / 5);
    } else if (senses.truesight) {
      visionRange = Math.floor(senses.truesight / 5);
    }

    // Check if we have valid position for the enemy
    if (enemy.gridX === undefined || enemy.gridY === undefined) {
      return { visibleTargets: [], closestTarget: null };
    }

    // Simple LOS check: center-to-center raycast against walls
    // We use the wallBlocksMovement check as a proxy for sight if wall.sight is not available
    // Or better, iterate walls and check intersection
    // Reusing wallBlocksMovement logic which checks walls for collision

    for (const target of allTargets) {
      // Validate target has grid position
      if (target.gridX === undefined || target.gridY === undefined) {
        continue;
      }

      // Check distance against monster's actual vision range
      const dist = this.calculateDistance(enemy, target);
      if (dist > visionRange) {
        // console.log(`[Perception] ${enemy.name} -> ${target.name}: Out of range (${dist} > ${visionRange})`);
        continue;
      }

      // Check LOS
      // Let's check if ANY wall blocks sight
      let isVisible = true;
      let blockingWallId = null;

      if (this.gameState.mapWalls) {
        for (const wall of this.gameState.mapWalls) {
          // Check if wall blocks sight (sight === 20 or closed door)
          const blocksSight = (wall.sight === 20) || ((wall.door === 1 || wall.door === 2) && (wall.ds === 0 || wall.ds === 2));

          if (blocksSight) {
            if (wallBlocksMovement(
              wall,
              enemy.gridX, enemy.gridY,
              target.gridX, target.gridY,
              this.gameState.gridSize,
              this.gameState.gridOffsetX,
              this.gameState.gridOffsetY,
              this.gameState.mapDataDimensions,
              false, null, this.gameState.gridConfiguration
            )) {
              isVisible = false;
              blockingWallId = wall._id;
              break;
            }
          }
        }
      }

      if (isVisible) {
        visibleTargets.push(target);
      }
    }

    // Filter out hidden targets (Rogue Hide action) and downed targets (0 HP)
    const targetableTargets = visibleTargets.filter(t => {
      // Skip hidden targets
      if (this.isHidden(t)) return false;

      // Skip downed targets (at 0 HP or unconscious/dying)
      const hp = t.hp ?? t.hitPoints?.current ?? 0;
      if (hp <= 0) {
        console.log(`[AI Perception] ${t.name} is downed (0 HP), skipping as target`);
        return false;
      }

      // Skip targets with incapacitating conditions (unconscious, dead, dying)
      const conditions = t.conditions || [];
      if (conditions.includes('unconscious') || conditions.includes('dead') || conditions.includes('dying')) {
        console.log(`[AI Perception] ${t.name} has incapacitating condition, skipping as target`);
        return false;
      }

      // Also check deathSaves state - if making death saves, character is downed
      if (t.deathSaves && (t.deathSaves.failures > 0 || t.deathSaves.successes > 0)) {
        console.log(`[AI Perception] ${t.name} is making death saves, skipping as target`);
        return false;
      }

      return true;
    });

    // Sort targetable targets by resistance — deprioritize immune/resistant targets
    const targetScores = new Map();
    targetableTargets.sort((a, b) => {
      const scoreA = this.scoreTargetForMonster(enemy, a);
      const scoreB = this.scoreTargetForMonster(enemy, b);
      targetScores.set(a.id, scoreA);
      targetScores.set(b.id, scoreB);
      return scoreB - scoreA;
    });

    // Find closest among targetable
    const selectedTarget = targetableTargets[0] || null;
    let nearestTarget = null;
    let minDist = Infinity;

    targetableTargets.forEach(t => {
      const dist = this.calculateDistance(enemy, t);
      if (dist < minDist) {
        minDist = dist;
        nearestTarget = t;
      }
    });

    return {
      visibleTargets: visibleTargets,
      targetableTargets: targetableTargets,
      closestTarget: selectedTarget,
      nearestTarget,
      targetScores,
      hasHiddenTargets: visibleTargets.length > targetableTargets.length,
      hasDownedTargets: visibleTargets.some(t => (t.hp ?? t.hitPoints?.current ?? 0) <= 0)
    };
  }

  getRawActions(actor, options = {}) {
    const { includeBonus = false, includeReactions = false } = options;
    const lists = [
      actor.template?.actions,
      actor.template?.action,
      actor.actions,
      actor.action
    ];

    if (includeBonus) {
      lists.push(actor.template?.bonusActions, actor.template?.bonus, actor.bonusActions, actor.bonus);
    }

    if (includeReactions) {
      lists.push(actor.template?.reactions, actor.template?.reaction, actor.reactions, actor.reaction);
    }

    const seen = new Set();
    const actions = [];

    for (const list of lists) {
      if (!Array.isArray(list)) continue;
      for (const action of list) {
        if (!action || typeof action !== 'object') continue;
        const key = `${action.name || 'unnamed'}::${JSON.stringify(action.entries || action.description || '')}`;
        if (seen.has(key)) continue;
        seen.add(key);
        actions.push(action);
      }
    }

    return actions;
  }

  normalizePlaybookKey(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/\{@[^}]+}/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  getMonsterSource(actor) {
    return actor.template?.source || actor.source || actor.aiProfile?.source || actor.originalSource || actor.compendiumSource || null;
  }

  getMonsterPlaybook(actor) {
    const nameKey = this.normalizePlaybookKey(actor.template?.name || actor.name);
    if (!nameKey) return null;

    const source = this.getMonsterSource(actor);
    const playbook = monsterManualPlaybookIndex[nameKey];
    if (!playbook) return null;

    // Exact Monster Manual playbooks are only authoritative for MM monsters.
    // If source is missing, allow the match because many spawned tokens only
    // keep the monster name/template and lose the source field.
    if (source && String(source).toUpperCase() !== 'MM') return null;

    return playbook;
  }

  getActionPlaybookRule(actor, action) {
    const playbook = this.getMonsterPlaybook(actor);
    if (!playbook?.actionRules?.length) return null;

    const actionName = this.normalizePlaybookKey(action.name);
    return playbook.actionRules.find(rule => this.normalizePlaybookKey(rule.action) === actionName) || null;
  }

  getMonsterType(actor) {
    const rawType = actor.aiProfile?.type || actor.template?.type || actor.type || actor.monsterType;
    if (!rawType) return 'unknown';

    if (typeof rawType === 'string') return rawType.toLowerCase();
    if (Array.isArray(rawType)) return String(rawType[0] || 'unknown').toLowerCase();
    if (typeof rawType === 'object') {
      return String(rawType.type || rawType.name || rawType.value || 'unknown').toLowerCase();
    }

    return String(rawType).toLowerCase();
  }

  getActorTextBundle(actor) {
    const parts = [actor.name, this.getMonsterType(actor), actor.aiProfile?.role];

    const traits = actor.template?.trait || actor.traits || [];
    for (const trait of traits) {
      parts.push(trait.name);
      if (Array.isArray(trait.entries)) parts.push(...trait.entries);
    }

    for (const action of this.getRawActions(actor, { includeBonus: true, includeReactions: true })) {
      parts.push(action.name);
      if (Array.isArray(action.entries)) parts.push(...action.entries);
    }

    const spellcasting = actor.template?.spellcasting || actor.spellcasting || [];
    for (const entry of spellcasting) {
      parts.push(entry.name, entry.headerEntries);
      if (entry.spells) parts.push(Object.keys(entry.spells).join(' '));
      if (entry.will) parts.push(entry.will.join(' '));
      if (entry.daily) parts.push(JSON.stringify(entry.daily));
    }

    return parts
      .flat()
      .filter(Boolean)
      .map(part => typeof part === 'string' ? part : JSON.stringify(part))
      .join(' ')
      .toLowerCase();
  }

  getMonsterCombatProfile(actor) {
    const type = this.getMonsterType(actor);
    const role = actor.aiProfile?.role || actor.role || 'skirmisher';
    const tactics = actor.aiProfile?.tactics || {};
    const playbook = this.getMonsterPlaybook(actor);
    const text = this.getActorTextBundle(actor);
    const actions = this.getRawActions(actor, { includeBonus: true });
    const actionNames = actions.map(action => (action.name || '').toLowerCase());

    const has = (...needles) => needles.some(needle => text.includes(needle));
    const hasAction = (...needles) => actionNames.some(name => needles.some(needle => name.includes(needle)));

    const profile = {
      type,
      role,
      playbook,
      tactics,
      priorities: [...(playbook?.targetPriorities || []), ...(tactics.target_priorities || [])],
      preferredDistance: playbook?.preferredDistance || tactics.preferred_distance,
      meleeBias: 1,
      rangedBias: 1,
      saveBias: 1,
      controlBias: 1,
      aoeBias: 1,
      resourceBias: 1,
      targetLowHp: 1,
      targetCasters: 1,
      targetHealers: 1,
      targetClosest: 1,
      targetIsolated: 1,
      targetClustered: 1,
      avoidMelee: playbook?.avoidMelee === true || tactics.avoid_melee === true,
      hitAndRun: tactics.hit_and_run === true,
      relentless: playbook?.personality?.includes('regenerating_brute') || tactics.relentless === true,
      packHunter: tactics.pack_tactics === true || tactics.seek_flanking === true || has('pack tactics'),
      useAoE: tactics.aoe_focus === true || tactics.use_breath_weapon_optimally === true,
      controller: role === 'controller',
      caster: role === 'caster' || has('spellcasting', 'innate spellcasting') || hasAction('spell')
    };

    if (profile.caster) {
      profile.priorities.push('spellcaster', 'healer');
      profile.rangedBias += 0.25;
      profile.saveBias += 0.2;
      profile.controlBias += 0.25;
      profile.targetCasters += 0.35;
      profile.targetHealers += 0.25;
    }

    switch (type) {
      case 'beast':
        profile.priorities.push('isolated', 'low_hp', 'closest');
        profile.meleeBias += 0.2;
        profile.targetIsolated += 0.6;
        profile.targetLowHp += 0.35;
        profile.packHunter = profile.packHunter || has('pack tactics');
        break;
      case 'dragon':
        profile.priorities.push('clustered', 'spellcaster', 'low_hp');
        profile.aoeBias += 0.7;
        profile.rangedBias += 0.2;
        profile.targetClustered += 0.6;
        profile.targetCasters += 0.4;
        profile.useAoE = true;
        break;
      case 'fiend':
        profile.priorities.push('low_hp', 'spellcaster', 'isolated');
        profile.targetLowHp += 0.45;
        profile.targetCasters += 0.3;
        profile.hitAndRun = profile.hitAndRun || has('invisible', 'teleport', 'flyby');
        break;
      case 'undead':
        profile.priorities.push(profile.relentless ? 'closest' : 'low_hp', 'closest');
        profile.meleeBias += 0.15;
        profile.targetClosest += profile.relentless ? 0.8 : 0.25;
        profile.targetLowHp += has('life drain', 'energy drain') ? 0.55 : 0.2;
        profile.relentless = profile.relentless || has('undead fortitude');
        break;
      case 'construct':
        profile.priorities.push('closest', 'high_threat');
        profile.targetClosest += 0.55;
        profile.resourceBias -= 0.2;
        break;
      case 'ooze':
        profile.priorities.push('closest', 'clustered');
        profile.meleeBias += 0.35;
        profile.aoeBias += hasAction('engulf') ? 0.5 : 0.15;
        profile.targetClosest += 0.6;
        profile.targetClustered += 0.4;
        break;
      case 'humanoid':
        profile.priorities.push('spellcaster', 'healer', 'low_hp');
        profile.targetCasters += 0.35;
        profile.targetHealers += 0.35;
        break;
      case 'giant':
        profile.priorities.push('closest', 'low_hp');
        profile.meleeBias += 0.35;
        profile.targetClosest += 0.45;
        break;
      case 'aberration':
        profile.priorities.push('spellcaster', 'isolated');
        profile.controlBias += 0.35;
        profile.targetCasters += 0.25;
        break;
      default:
        break;
    }

    if (profile.packHunter) {
      profile.priorities.push('isolated', 'flanked');
      profile.targetIsolated += 0.45;
      profile.meleeBias += 0.15;
    }

    if (hasAction('breath', 'cone', 'blast', 'burst', 'engulf') || has('recharge')) {
      profile.useAoE = true;
      profile.aoeBias += 0.35;
    }

    if (hasAction('web', 'gaze', 'charm', 'fear', 'paralyzing', 'poison', 'grapple')) {
      profile.controlBias += 0.35;
      profile.controller = true;
    }

    return profile;
  }

  scoreTargetForMonster(actor, target) {
    const combatProfile = this.getMonsterCombatProfile(actor);
    const dist = this.calculateDistance(actor, target);
    const hp = target.hp ?? target.hitPoints?.current ?? 0;
    const maxHp = target.maxHp ?? target.hitPoints?.max ?? Math.max(hp, 1);
    const hpPct = maxHp > 0 ? hp / maxHp : 1;
    const vulnerabilityScore = this.getTargetVulnerabilityScore(actor, target);

    let score = 10 * vulnerabilityScore;
    score += Math.max(0, 14 - dist) * 0.55 * combatProfile.targetClosest;

    const prioritySet = new Set(combatProfile.priorities);
    if (prioritySet.has('closest')) score += Math.max(0, 16 - dist) * 0.45 * combatProfile.targetClosest;
    if (prioritySet.has('low_hp')) score += (1 - hpPct) * 12 * combatProfile.targetLowHp;
    if (prioritySet.has('spellcaster') && this.isLikelySpellcaster(target)) score += 8 * combatProfile.targetCasters;
    if (prioritySet.has('healer') && this.isLikelyHealer(target)) score += 7 * combatProfile.targetHealers;
    if (prioritySet.has('isolated') && this.isTargetIsolated(target, actor)) score += 6 * combatProfile.targetIsolated;
    if (prioritySet.has('clustered')) score += this.countTargetsNear(target, 2, actor) * 4 * combatProfile.targetClustered;
    if (prioritySet.has('flanked') && this.hasAllyAdjacentToTarget(actor, target)) score += 5;
    if (prioritySet.has('recent_attacker')) {
      const recentAttackerId = actor.memory?.lastAttackerId || actor.lastAttackerId || actor.recentAttackerId;
      if (recentAttackerId && target.id === recentAttackerId) score += 9;
    }

    for (const priority of prioritySet) {
      score += this.scorePlaybookTargetPriority(priority, actor, target, dist, hpPct);
    }

    if (combatProfile.relentless) {
      score += Math.max(0, 10 - dist) * 0.8;
      score -= (1 - hpPct) * 3;
    }

    if (combatProfile.packHunter && this.hasAllyAdjacentToTarget(actor, target)) {
      score += 6;
    }

    if (combatProfile.useAoE) {
      score += this.countTargetsNear(target, 2, actor) * 2.5;
    }

    if (target.conditions?.includes('restrained') || target.conditions?.includes('prone') || target.conditions?.includes('paralyzed')) {
      score += combatProfile.meleeBias > combatProfile.rangedBias ? 5 : 2;
    }

    return Number.isFinite(score) ? score : 0;
  }

  scorePlaybookTargetPriority(priority, actor, target, dist, hpPct) {
    const conditions = target.conditions || [];
    const typeText = `${target.type || target.creatureType || target.template?.type || ''}`.toLowerCase();
    const classText = `${target.class || target.className || target.characterClass || ''}`.toLowerCase();

    switch (priority) {
      case 'high_value':
      case 'high_threat':
        return (this.isLikelySpellcaster(target) ? 5 : 0) + (this.isLikelyHealer(target) ? 4 : 0) + Math.max(0, 1 - hpPct) * 2;
      case 'low_save':
        return Math.max(0, 3 - Math.min(
          this.getTargetSaveBonus(target, 'str'),
          this.getTargetSaveBonus(target, 'dex'),
          this.getTargetSaveBonus(target, 'con'),
          this.getTargetSaveBonus(target, 'int'),
          this.getTargetSaveBonus(target, 'wis'),
          this.getTargetSaveBonus(target, 'cha')
        ));
      case 'low_str_save':
        return Math.max(0, 4 - this.getTargetSaveBonus(target, 'str'));
      case 'low_dex_save':
        return Math.max(0, 4 - this.getTargetSaveBonus(target, 'dex'));
      case 'low_con_save':
        return Math.max(0, 4 - this.getTargetSaveBonus(target, 'con'));
      case 'low_int_save':
        return Math.max(0, 5 - this.getTargetSaveBonus(target, 'int'));
      case 'low_wis_save':
        return Math.max(0, 4 - this.getTargetSaveBonus(target, 'wis'));
      case 'low_cha_save':
        return Math.max(0, 4 - this.getTargetSaveBonus(target, 'cha'));
      case 'not_frightened':
        return conditions.includes('frightened') || this.isConditionImmune(target, 'frightened') ? -8 : 3;
      case 'not_restrained':
        return conditions.includes('restrained') || this.isConditionImmune(target, 'restrained') ? -8 : 3;
      case 'not_grappled':
        return conditions.includes('grappled') ? -6 : 2;
      case 'not_paralyzed':
        return conditions.includes('paralyzed') || this.isConditionImmune(target, 'paralyzed') ? -10 : 4;
      case 'not_petrified':
        return conditions.includes('petrified') || this.isConditionImmune(target, 'petrified') ? -12 : 4;
      case 'not_poisoned':
        return conditions.includes('poisoned') || this.isConditionImmune(target, 'poisoned') ? -6 : 2;
      case 'not_charmed':
        return conditions.includes('charmed') || this.isConditionImmune(target, 'charmed') ? -8 : 3;
      case 'not_stunned':
        return conditions.includes('stunned') || this.isConditionImmune(target, 'stunned') ? -10 : 4;
      case 'not_controlled':
        return ['charmed', 'frightened', 'paralyzed', 'restrained', 'stunned'].some(c => conditions.includes(c)) ? -5 : 2;
      case 'paralyzed':
        return conditions.includes('paralyzed') ? 8 : 0;
      case 'restrained':
        return conditions.includes('restrained') ? 6 : 0;
      case 'grappled':
        return conditions.includes('grappled') ? 6 : 0;
      case 'grappled_or_restrained':
        return conditions.includes('grappled') || conditions.includes('restrained') ? 8 : 0;
      case 'incapacitated':
        return conditions.includes('incapacitated') || conditions.includes('unconscious') || conditions.includes('stunned') ? 12 : -4;
      case 'charmed':
        return conditions.includes('charmed') ? 7 : 0;
      case 'adjacent':
        return dist <= 1.5 ? 7 : -4;
      case 'distant':
        return dist >= 4 ? 4 : -2;
      case 'living':
        return typeText.includes('undead') || typeText.includes('construct') ? -5 : 3;
      case 'humanoid':
        return typeText.includes('humanoid') || classText.length > 0 || target.isPlayer ? 4 : -2;
      case 'outnumbered':
        return (this.gameState.characters?.length || 0) > (this.gameState.enemies?.length || 0) ? 5 : 0;
      case 'early_fight':
        return (this.gameState.rightPanel?.round || 1) <= 2 ? 5 : -3;
      case 'recent_fire_or_acid_attacker': {
        const recentAttackerId = actor.memory?.lastFireOrAcidAttackerId || actor.lastFireOrAcidAttackerId;
        return recentAttackerId && target.id === recentAttackerId ? 10 : 0;
      }
      default:
        return 0;
    }
  }

  isLikelySpellcaster(target) {
    const className = String(target.class || target.className || target.characterClass || '').toLowerCase();
    const casterClasses = ['wizard', 'sorcerer', 'warlock', 'cleric', 'druid', 'bard', 'paladin', 'ranger'];
    if (casterClasses.some(cls => className.includes(cls))) return true;
    if (Array.isArray(target.spellcasting) && target.spellcasting.length > 0) return true;
    if (Array.isArray(target.spells) && target.spells.length > 0) return true;
    if (target.spells && typeof target.spells === 'object' && Object.keys(target.spells).length > 0) return true;
    if (target.spellSlots || target.pactSlots) return true;
    const actions = this.getRawActions(target);
    return actions.some(action => `${action.name || ''} ${(action.entries || []).join(' ')}`.toLowerCase().includes('spell'));
  }

  isLikelyHealer(target) {
    const targetSpells = Array.isArray(target.spells)
      ? target.spells
      : (target.spells && typeof target.spells === 'object' ? Object.keys(target.spells) : [target.spells].filter(Boolean));
    const text = [
      target.class,
      target.className,
      target.characterClass,
      target.name,
      ...targetSpells,
      ...this.getRawActions(target).map(action => `${action.name || ''} ${(action.entries || []).join(' ')}`)
    ].filter(Boolean).join(' ').toLowerCase();

    return /cleric|druid|paladin|bard|healer|healing|cure wounds|healing word|lay on hands|restoration/.test(text);
  }

  isTargetIsolated(target, actor) {
    const allies = this.gameState.characters || [];
    const nearbyAllies = allies.filter(ally => {
      if (ally.id === target.id) return false;
      const hp = ally.hp ?? ally.hitPoints?.current ?? 0;
      if (hp <= 0 || ally.gridX === undefined || ally.gridY === undefined) return false;
      return this.calculateDistance(target, ally) <= 2;
    });

    const nearbyEnemies = (this.gameState.enemies || []).filter(enemy => {
      if (enemy.id === actor.id) return false;
      const hp = enemy.hp ?? enemy.hitPoints?.current ?? 0;
      if (hp <= 0 || enemy.gridX === undefined || enemy.gridY === undefined) return false;
      return this.calculateDistance(target, enemy) <= 2;
    });

    return nearbyAllies.length === 0 || nearbyEnemies.length > nearbyAllies.length;
  }

  countTargetsNear(centerTarget, radius = 2, actor = null) {
    const targets = (this.gameState.characters || []).filter(target => {
      const hp = target.hp ?? target.hitPoints?.current ?? 0;
      if (hp <= 0 || target.gridX === undefined || target.gridY === undefined) return false;
      if (actor && target.id === actor.id) return false;
      return this.calculateDistance(centerTarget, target) <= radius;
    });

    return targets.length;
  }

  /**
   * Get the list of condition immunities for an actor (from 5e-tools conditionImmune field)
   */
  getConditionImmunities(actor) {
    const raw = actor.template?.conditionImmune || actor.conditionImmune || [];
    // 5e-tools format: array of strings or objects { conditionImmune: [...] }
    const flat = [];
    for (const entry of raw) {
      if (typeof entry === 'string') flat.push(entry.toLowerCase());
      else if (typeof entry === 'object' && entry.conditionImmune) {
        for (const c of entry.conditionImmune) flat.push(c.toLowerCase());
      }
    }
    return flat;
  }

  /**
   * Check if an actor is immune to a given condition
   */
  isConditionImmune(actor, condition) {
    const immunities = this.getConditionImmunities(actor);
    const cond = condition.toLowerCase();
    return immunities.includes(cond);
  }

  /**
   * Score how vulnerable a target is to this monster's primary damage type.
   * Higher = better target. Used to deprioritize immune/resistant targets.
   */
  getTargetVulnerabilityScore(monster, target) {
    const actions = this.getRawActions(monster);
    // Find primary damage type from best action
    let primaryDamageType = null;
    for (const action of actions) {
      const text = (action.entries || []).join(' ').toLowerCase();
      const typeMatch = text.match(/\b(fire|cold|lightning|thunder|acid|poison|necrotic|radiant|force|psychic|slashing|piercing|bludgeoning)\b/);
      if (typeMatch) { primaryDamageType = typeMatch[1]; break; }
    }
    if (!primaryDamageType) return 1;

    const immunities = target.template?.immune || target.damageImmunities || [];
    const resistances = target.template?.resist || target.damageResistances || [];
    const vulnerabilities = target.template?.vulnerable || target.damageVulnerabilities || [];

    const immStr = immunities.join(' ').toLowerCase();
    const resStr = resistances.join(' ').toLowerCase();
    const vulnStr = vulnerabilities.join(' ').toLowerCase();

    if (immStr.includes(primaryDamageType)) return 0;    // immune — avoid
    if (resStr.includes(primaryDamageType)) return 0.5;  // resistant — deprioritize
    if (vulnStr.includes(primaryDamageType)) return 2.0; // vulnerable — prefer
    return 1.0;
  }

  // --- Primitives used by Leaf Nodes ---

  hasTarget(context) {
    return !!context.perception.closestTarget;
  }

  /**
   * Check if monster should retreat based on its AI profile's retreat_threshold
   */
  shouldRetreatBasedOnProfile(context) {
    const profile = context.actor.aiProfile;
    const playbook = this.getMonsterPlaybook(context.actor);
    const retreatThreshold = playbook?.retreatThreshold ?? profile?.tactics?.retreat_threshold ?? 0.3;

    const currentHp = context.actor.hp ?? context.actor.hitPoints?.current ?? 0;
    const maxHp = context.actor.maxHp ?? context.actor.hitPoints?.max ?? 1;
    const hpPercent = currentHp / maxHp;

    return hpPercent < retreatThreshold;
  }

  /**
   * Check if monster has a valid target, using profile's target_priorities
   */
  hasTargetWithProfile(context) {
    // For now, use closest target - future enhancement: use target_priorities
    return !!context.perception.closestTarget;
  }

  /**
   * Check if monster can attack target, considering profile's preferred_distance
   */
  canAttackTargetWithProfile(context) {
    const target = context.perception.closestTarget;
    if (!target) return false;

    const dist = this.calculateDistance(context.actor, target);
    const profile = context.actor.aiProfile;

    // Get preferred distance from profile (1 = melee, higher = ranged preference)
    const preferredDistance = profile?.tactics?.preferred_distance ?? 1;

    // Get the best attack range for this actor
    const attackRange = this.getBestAttackRange(context.actor);

    // Can attack if within attack range
    return dist <= attackRange.range;
  }

  /**
   * Perform attack using the monster's actual actions and profile settings
   */
  async performAttackWithProfile(context) {
    // This delegates to performAttack which already uses the actor's actions
    return this.performAttack(context);
  }

  /**
   * Move toward target respecting profile's preferred_distance
   */
  async moveToTargetWithProfile(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.FAILURE;

    const profile = context.actor.aiProfile;
    const preferredDistance = profile?.tactics?.preferred_distance ?? 1;

    // Check if avoid_oas is set in profile
    const avoidOAs = profile?.tactics?.avoid_oas ?? false;

    // For now, use the existing moveToTarget which respects preferred_distance
    return this.moveToTarget(context);
  }

  /**
   * Perform Nimble Escape (Goblin's bonus action disengage/hide)
   */
  async performNimbleEscape(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.SUCCESS;

    const profile = context.actor.aiProfile;
    const useNimbleEscape = profile?.tactics?.use_nimble_escape ?? false;

    if (!useNimbleEscape) {
      return NodeStatus.SUCCESS; // Skip if not configured
    }

    console.log(`[AI] ${context.actor.name} uses Nimble Escape to disengage!`);

    // Show notification
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: context.actor.name,
        actorToken: context.actor.portraitPath,
        actionName: 'Nimble Escape',
        actionIcon: '💨',
        result: `${context.actor.name} disengages and slips away!`,
        effectDescription: 'Bonus Action: Disengage',
        isAIAction: true,
        requireConfirmation: false
      }
    });

    await this.delay(1000);

    // Move away from target (half speed since it's bonus action)
    const moveSpeed = Math.floor((context.actor.speed?.walk || 30) / 5 / 2);

    // Find a position further from target
    const dx = context.actor.gridX - target.gridX;
    const dy = context.actor.gridY - target.gridY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0) {
      // Normalize direction away from target
      const normX = dx / dist;
      const normY = dy / dist;

      // Try to move in that direction
      const newX = Math.round(context.actor.gridX + normX * moveSpeed);
      const newY = Math.round(context.actor.gridY + normY * moveSpeed);

      // Validate and move
      if (this.isValidMove(newX, newY, context.actor)) {
        this.dispatch({
          type: 'MOVE_CHARACTER',
          payload: {
            characterId: context.actor.id,
            gridX: newX,
            gridY: newY
          }
        });
        await this.delay(500);
      }
    }

    return NodeStatus.SUCCESS;
  }

  /**
   * Perform Idle (No target found or no valid action)
   */
  async performIdle(context) {
    const actionText = generateMonsterActionText(context.actor, { name: 'idle' }, null);

    // Show notification
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: context.actor.name,
        actorToken: context.actor.portraitPath,
        actionName: 'Idle',
        actionIcon: '👀',
        result: `${context.actor.name} watches and waits...`,
        effectDescription: 'No valid targets or actions',
        isAIAction: true,
        requireConfirmation: false
      }
    });

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: actionText,
        type: 'system',
        timestamp: Date.now()
      }
    });

    await this.delay(1000);
    return NodeStatus.SUCCESS;
  }

  canAttackTarget(context) {
    const target = context.perception.closestTarget;
    if (!target) return false;
    const dist = this.calculateDistance(context.actor, target);

    // Get the best attack action and its range
    const attackRange = this.getBestAttackRange(context.actor);

    return dist <= attackRange.range;
  }

  /**
   * Parse action entries to determine weapon range
   * Also considers Multiattack's shortest component range for optimal positioning
   * @param {Object} actor - The actor entity
   * @returns {Object} { range: number (in grid squares), type: 'melee'|'ranged', multiattackRange: number|null }
   */
  getBestAttackRange(actor) {
    const actions = this.getRawActions(actor);

    let bestMeleeRange = 1.5; // Default 5ft reach = 1 square + adjacency
    let bestRangedRange = 0;
    let hasMeleeAttack = false;
    let hasRangedAttack = false;
    let multiattackShortestRange = null;

    // First, check if there's a Multiattack and find its shortest component range
    const multiattackAction = actions.find(a => a.name === 'Multiattack' || a.name?.toLowerCase().includes('multiattack'));
    if (multiattackAction) {
      const description = (multiattackAction.entries || []).join(' ').toLowerCase();
      let shortestComponentRange = Infinity;

      for (const action of actions) {
        if (action.name === 'Multiattack' || action.name?.toLowerCase().includes('multiattack')) continue;

        const actionNameLower = action.name?.toLowerCase() || '';
        if (description.includes(actionNameLower)) {
          // This action is part of multiattack - find its range
          const entries = action.entries || [];
          let actionRange = 1.5; // Default melee

          for (const entry of entries) {
            if (typeof entry !== 'string') continue;

            const reachMatch = entry.match(/reach\s+(\d+)\s*ft/i);
            if (reachMatch) {
              actionRange = Math.floor(parseInt(reachMatch[1]) / 5) + 0.5;
            }
            const rangeMatch = entry.match(/range\s+(\d+)(?:\/\d+)?\s*ft/i);
            if (rangeMatch) {
              actionRange = Math.floor(parseInt(rangeMatch[1]) / 5);
            }
          }

          shortestComponentRange = Math.min(shortestComponentRange, actionRange);
        }
      }

      if (shortestComponentRange !== Infinity) {
        multiattackShortestRange = shortestComponentRange;
      }
    }

    for (const action of actions) {
      if (action.name === 'Multiattack' || action.name?.toLowerCase().includes('multiattack')) continue;

      // Check entries for range info
      const entries = action.entries || [];
      for (const entry of entries) {
        if (typeof entry !== 'string') continue;

        // First, determine attack TYPE by looking for 5etools attack tags
        // {@atk mw} = melee weapon, {@atk rw} = ranged weapon
        // {@atk ms} = melee spell, {@atk rs} = ranged spell
        // XMM 2024 uses: {@atkr m} = melee, {@atkr r} = ranged
        const isMeleeAttack = entry.includes('{@atk mw}') || entry.includes('{@atk ms}') ||
          entry.includes('{@atk m}') || entry.includes('{@atkr m}') || entry.includes('{@atkr mw}') ||
          entry.toLowerCase().includes('melee weapon attack') ||
          entry.toLowerCase().includes('melee spell attack');
        const isRangedAttack = entry.includes('{@atk rw}') || entry.includes('{@atk rs}') ||
          entry.includes('{@atk r}') || entry.includes('{@atkr r}') || entry.includes('{@atkr rw}') ||
          entry.toLowerCase().includes('ranged weapon attack') ||
          entry.toLowerCase().includes('ranged spell attack');

        // Parse melee weapon attack with reach
        // Example: "{@atk mw} {@hit 4} to hit, reach 5 ft., one target."
        if (isMeleeAttack) {
          hasMeleeAttack = true;
          const meleeMatch = entry.match(/reach\s+(\d+)\s*ft/i);
          if (meleeMatch) {
            const reachFt = parseInt(meleeMatch[1]);
            const reachSquares = Math.floor(reachFt / 5) + 0.5; // Add 0.5 for adjacency tolerance
            bestMeleeRange = Math.max(bestMeleeRange, reachSquares);
          }
        }

        // Parse ranged weapon attack - ONLY if it's actually a ranged attack type
        // Example: "{@atk rw} {@hit 4} to hit, range 80/320 ft., one target."
        if (isRangedAttack) {
          hasRangedAttack = true;
          // Check for range X/Y ft notation (normal/long range)
          const rangedMatch = entry.match(/range\s+(\d+)\/(\d+)\s*ft/i);
          if (rangedMatch) {
            const normalRange = parseInt(rangedMatch[1]);
            const normalSquares = Math.floor(normalRange / 5);
            bestRangedRange = Math.max(bestRangedRange, normalSquares);
          } else {
            // Also check for simple range notation for ranged attacks
            // Example: "range 30 ft."
            const simpleRangeMatch = entry.match(/range\s+(\d+)\s*ft/i);
            if (simpleRangeMatch) {
              const rangeFt = parseInt(simpleRangeMatch[1]);
              const rangeSquares = Math.floor(rangeFt / 5);
              bestRangedRange = Math.max(bestRangedRange, rangeSquares);
            }
          }
        }
      }

      // Also check legacy action format
      if (action.type === 'melee') {
        hasMeleeAttack = true;
        if (action.reach) {
          const reachSquares = Math.floor(action.reach / 5) + 0.5;
          bestMeleeRange = Math.max(bestMeleeRange, reachSquares);
        }
      }
      if (action.type === 'ranged') {
        hasRangedAttack = true;
        if (action.range) {
          const rangeSquares = Math.floor(action.range / 5);
          bestRangedRange = Math.max(bestRangedRange, rangeSquares);
        }
      }

      const parsedAction = ActionParser.parseAction(action, actor);
      if (parsedAction.save || this.isAreaAction(parsedAction)) {
        const effectiveRange = this.getActionRangeSquares(parsedAction);
        if (effectiveRange > 1.5) {
          hasRangedAttack = true;
          bestRangedRange = Math.max(bestRangedRange, effectiveRange);
        }
      }
    }

    // Determine preferred attack type based on creature capabilities and current situation
    let result;
    if (hasMeleeAttack && !hasRangedAttack) {
      // Pure melee creature - use melee range
      result = { range: bestMeleeRange, type: 'melee' };
    } else if (hasRangedAttack && !hasMeleeAttack) {
      // Pure ranged creature - use ranged
      result = { range: bestRangedRange, type: 'ranged' };
    } else if (hasMeleeAttack && hasRangedAttack) {
      // Mixed creature - prefer ranged unless engaged in melee
      // Check if any player is adjacent (within melee range)
      const isEngagedInMelee = this.isEngagedInMelee(actor);

      if (isEngagedInMelee) {
        // Already in melee - use melee attacks (switching to ranged provokes opportunity attacks)
        result = { range: bestMeleeRange, type: 'melee', engagedInMelee: true };
      } else {
        // Not in melee - prefer ranged attacks, stay at distance
        result = { range: bestRangedRange, type: 'ranged' };
      }
    } else {
      // No attacks found - default to melee
      result = { range: bestMeleeRange, type: 'melee' };
    }

    return result;
  }

  /**
   * Check if the actor is currently engaged in melee with any player
   * (adjacent to a player character)
   * @param {Object} actor - The actor entity
   * @returns {boolean} True if adjacent to a player
   */
  isEngagedInMelee(actor) {
    if (actor.gridX === undefined || actor.gridY === undefined) {
      return false;
    }

    // Get all player characters
    let allPlayers = [];
    if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
      allPlayers = this.gameState.characters.filter(c => {
        if (!c.isPlayer) return false;
        const hp = c.hp || c.hitPoints?.current || 0;
        return hp > 0 && c.gridX !== undefined && c.gridY !== undefined;
      });
    }

    // Check if any player is adjacent (within 1.5 squares - accounts for diagonal adjacency)
    for (const player of allPlayers) {
      const dist = this.calculateDistance(actor, player);
      if (dist <= 1.5) {
        return true;
      }
    }

    return false;
  }


  async performAttack(context) {
    // Check if Dazed - limited actions
    const dazedCheck = this.checkDazedLimit(context.actor);
    if (dazedCheck.isLimited && context.actionsThisTurn >= dazedCheck.actionLimit) {
      return NodeStatus.FAILURE;
    }

    // Prevent multiple attacks per turn
    if (context.hasAttackedThisTurn) {
      return NodeStatus.SUCCESS;
    }

    // Get target from perception, but validate it's still alive with fresh game state data
    let target = context.perception.closestTarget;
    if (!target) {
      return NodeStatus.FAILURE;
    }

    // CRITICAL: Check fresh target HP from game state (cached target may have stale HP)
    const freshTarget = this.gameState.characters?.find(c => c.id === target.id) ||
      this.gameState.enemies?.find(e => e.id === target.id) ||
      target;
    const freshTargetHp = freshTarget.hp ?? freshTarget.hitPoints?.current ?? 0;

    // Also check for death saves
    const isTargetDying = freshTarget.deathSaves &&
      (freshTarget.deathSaves.failures > 0 || freshTarget.deathSaves.successes > 0);
    const targetConditions = freshTarget.conditions || [];
    const hasIncapacitatingCondition = targetConditions.includes('unconscious') ||
      targetConditions.includes('dead') ||
      targetConditions.includes('dying');

    if (freshTargetHp <= 0 || isTargetDying || hasIncapacitatingCondition) {
      console.log(`[AI] Target ${target.name} is downed/dying (HP: ${freshTargetHp}), finding new target`);

      // Find a new living target from fresh game state
      let newTarget = null;
      if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
        newTarget = this.gameState.characters.find(c => {
          if (!c.isPlayer) return false;
          if (c.id === target.id) return false;
          const hp = c.hp ?? c.hitPoints?.current ?? 0;
          if (hp <= 0) return false;
          const conds = c.conditions || [];
          if (conds.includes('unconscious') || conds.includes('dead') || conds.includes('dying')) return false;
          if (c.deathSaves && (c.deathSaves.failures > 0 || c.deathSaves.successes > 0)) return false;
          return true;
        });
      }

      if (newTarget) {
        console.log(`[AI] Switching target to ${newTarget.name} (HP: ${newTarget.hp ?? newTarget.hitPoints?.current})`);
        target = newTarget;
        context.perception.closestTarget = newTarget; // Update context for consistency
      } else {
        console.log(`[AI] No valid targets remaining`);
        return NodeStatus.FAILURE;
      }
    }

    const actions = this.gatherAvailableActions(context.actor);
    const scoredActions = [];
    const candidateTargets = this.getActionCandidateTargets(context, target);
    const initialDistToTarget = this.calculateDistance(context.actor, target);

    console.log(`[AI DEBUG] ${context.actor.name} gathering actions. Raw count: ${actions.length}`);
    console.log(`[AI DEBUG] Actions:`, actions.map(a => ({ name: a.name, isRanged: a.isRanged, range: a.range, reach: a.reach })));

    // Score each action against each good target. This lets unique monster
    // skills choose the right victim/cluster instead of inheriting one target.
    for (const action of actions) {
      if (!this.canUseAction(action, context.actor)) continue;

      for (const candidateTarget of candidateTargets) {
        const distToCandidate = this.calculateDistance(context.actor, candidateTarget);
        const score = this.calculateActionScore(action, candidateTarget, context);
        console.log(`[AI DEBUG] Action "${action.name}" vs ${candidateTarget.name}: score=${score}, isRanged=${action.isRanged}, range=${action.range}ft, reach=${action.reach}ft, distToTarget=${distToCandidate}`);
        scoredActions.push({ action, target: candidateTarget, score });
      }
    }

    // Sort by score (descending)
    scoredActions.sort((a, b) => b.score - a.score);
    const bestOption = scoredActions[0];

    // CHECK: Would moving closer enable a much better Multiattack?
    // If Multiattack scored 0 (out of range) but would deal significantly more damage,
    // prefer to move closer rather than use a weaker ranged attack
    const multiattackEntry = scoredActions.find(a =>
      a.action.name === 'Multiattack' || a.action.name?.toLowerCase().includes('multiattack')
    );

    console.log(`[AI DEBUG] Checking Multiattack preference: multiattackEntry=${multiattackEntry ? 'found' : 'not found'}, bestOption=${bestOption?.action?.name}, bestScore=${bestOption?.score}`);

    if (multiattackEntry && multiattackEntry.score === 0 && bestOption && bestOption.score > 0) {
      // Calculate what Multiattack would score if we were in range
      const potentialScore = this.calculatePotentialMultiattackScore(
        multiattackEntry.action, target, context
      );

      console.log(`[AI DEBUG] Potential Multiattack score: ${potentialScore}, threshold: ${bestOption.score * 1.5}`);

      // If potential Multiattack damage is significantly higher than best current option,
      // skip the current attack and move closer instead
      if (potentialScore > bestOption.score * 1.5) {
        console.log(`[AI] ${context.actor.name}: Multiattack (${potentialScore.toFixed(1)}) would be much better than ${bestOption.action.name} (${bestOption.score.toFixed(1)}). Moving closer instead.`);
        return NodeStatus.FAILURE; // This will trigger movement
      }
    }

    // If no valid option (score <= 0), we can't do anything EFFECTIVE
    if (!bestOption || bestOption.score <= 0) {
      // Check if we are close enough for a desperation melee swing
      if (initialDistToTarget <= 1.5) {
        console.log(`[AI] No good actions, but close enough for fallback melee.`);
        const genericAction = this.synthesizeAttackAction(context.actor);
        const result = await this.weaponSystem.executeAttack(context.actor, genericAction, target);
        context.hasAttackedThisTurn = true;
        return NodeStatus.SUCCESS;
      }

      console.log(`[AI] No valid attacks in range. Aborting attack to allow movement.`);
      return NodeStatus.FAILURE;
    }

    const attackAction = bestOption.action;
    target = bestOption.target || target;
    context.perception.closestTarget = target;
    const distToTarget = this.calculateDistance(context.actor, target);
    const attackType = distToTarget <= 1.5 ? 'melee' : 'ranged';
    const conditionMods = this.getConditionAttackModifiers(context.actor, target, attackType);
    context.attackModifiers = conditionMods;

    // SPECIAL: Handle Multiattack by executing all component attacks
    if (attackAction.name === 'Multiattack' || attackAction.name?.toLowerCase().includes('multiattack')) {
      console.log(`[AI] ${context.actor.name} uses Multiattack!`);
      await this.executeMultiattack(context.actor, attackAction, target, context);
      context.hasAttackedThisTurn = true;
      await this.delay(1500);
      return NodeStatus.SUCCESS;
    }

    // IMPORTANT: Verify the selected action is actually in range
    // This prevents melee attacks (like scimitars) from being used at range
    // NOTE: ActionParser stores range in FEET, convert to squares
    const actionRange = this.getActionRangeSquares(attackAction);

    // If selected action is out of range, abort attack (let movement happen instead)
    if (distToTarget > actionRange) {
      console.log(`[AI] Best action ${attackAction.name} is out of range (dist: ${distToTarget}sq, range: ${actionRange}sq). Moving instead.`);
      return NodeStatus.FAILURE;
    }
    // Execute the action (Attack or Save)
    if (attackAction.save) {
      // It's a save-based action (Breath weapon, etc.)
      // Currently WeaponSystem is mostly for attacks, but we can use it or extend it
      // For now, assume it's an attack roll OR handle save logic here/in WeaponSystem
      // If WeaponSystem doesn't handle saves well, we might need a dedicated handler.
      // But existing performAttack used specific logic. Let's try WeaponSystem for now or specialized call.

      // Temporary: If it's a pure save (no attack roll), we might need a different flow.
      // But many monsters have specific "Actions".
      await this.executeMonsterAction(context.actor, attackAction, target);
    } else {
      // It's an attack roll
      await this.weaponSystem.executeAttack(context.actor, attackAction, target, {
        attackModifiers: context.attackModifiers
      });
    }

    context.hasAttackedThisTurn = true;

    // Handle "Move After Attack" (e.g., Flyby)
    if (this.hasTrait(context.actor, 'flyby') || this.hasTrait(context.actor, 'hit_and_run')) {
      await this.performRetreat(context);
    }

    await this.delay(1500);
    return NodeStatus.SUCCESS;
  }

  /**
   * Execute a Multiattack by performing all component attacks
   * @param {Object} actor - The attacker
   * @param {Object} multiattackAction - The Multiattack action
   * @param {Object} target - The target
   * @param {Object} context - AI context
   */
  async executeMultiattack(actor, multiattackAction, target, context) {
    const allActions = this.getRawActions(actor);
    const description = multiattackAction.rawEntries?.join(' ') || multiattackAction.description || '';
    const descLower = description.toLowerCase();

    console.log(`[AI] Executing Multiattack for ${actor.name}: "${description.substring(0, 100)}..."`);

    // Handle "or" clauses - pick the first option (usually the attack option)
    // e.g., "The dragon makes one Bite attack and two Claw attacks, or it uses Frightful Presence"
    let workingDesc = descLower;
    const orIndex = workingDesc.indexOf(' or ');
    if (orIndex > 0) {
      // Check if there's an "and" before the "or" - if so, use first clause
      const beforeOr = workingDesc.substring(0, orIndex);
      if (beforeOr.includes(' and ')) {
        workingDesc = beforeOr;
        console.log(`[AI] Multiattack: Using first option before 'or': "${workingDesc.substring(0, 80)}..."`);
      }
    }

    // Find and execute each component attack
    const attacksToExecute = [];
    const processedActions = new Set(); // Track which actions we've added

    for (const otherAction of allActions) {
      if (otherAction.name === 'Multiattack' || otherAction.name?.toLowerCase().includes('multiattack')) continue;

      const actionNameLower = otherAction.name?.toLowerCase() || '';

      // Skip if action name is empty
      if (!actionNameLower) continue;

      // Check if this action is mentioned in the multiattack description
      if (workingDesc.includes(actionNameLower)) {
        // Determine count using multiple pattern formats
        const countPatterns = [
          // "two Claw attacks" or "2 Claw attacks"
          { pattern: new RegExp(`(one|1)\\s+${this.escapeRegex(actionNameLower)}`, 'i'), count: 1 },
          { pattern: new RegExp(`(two|2)\\s+${this.escapeRegex(actionNameLower)}`, 'i'), count: 2 },
          { pattern: new RegExp(`(three|3)\\s+${this.escapeRegex(actionNameLower)}`, 'i'), count: 3 },
          { pattern: new RegExp(`(four|4)\\s+${this.escapeRegex(actionNameLower)}`, 'i'), count: 4 },
          // "one with its Bite" patterns
          { pattern: new RegExp(`one\\s+(?:with\\s+(?:its|the)\\s+)?${this.escapeRegex(actionNameLower)}`, 'i'), count: 1 },
          { pattern: new RegExp(`two\\s+(?:with\\s+(?:its|the)\\s+)?${this.escapeRegex(actionNameLower)}`, 'i'), count: 2 },
          { pattern: new RegExp(`three\\s+(?:with\\s+(?:its|the)\\s+)?${this.escapeRegex(actionNameLower)}`, 'i'), count: 3 },
          // "makes three attacks: one Bite and two Claws"
          { pattern: new RegExp(`${this.escapeRegex(actionNameLower)}\\s+attack`, 'i'), count: 1 }
        ];

        let count = 1;
        for (const { pattern, count: c } of countPatterns) {
          if (workingDesc.match(pattern)) {
            count = c;
            break;
          }
        }

        // Avoid duplicates if action already processed
        const actionKey = `${actionNameLower}-${count}`;
        if (!processedActions.has(actionKey)) {
          processedActions.add(actionKey);
          for (let i = 0; i < count; i++) {
            attacksToExecute.push(otherAction);
          }
        }
      }
    }

    // If no attacks found from parsing, try a simpler approach
    if (attacksToExecute.length === 0) {
      console.log(`[AI] Multiattack: No component attacks found, using heuristic`);
      // Look for common attack action names
      const commonAttacks = ['bite', 'claw', 'tail', 'slam', 'strike', 'sword', 'weapon'];
      for (const otherAction of allActions) {
        if (otherAction.name === 'Multiattack') continue;
        const actionNameLower = otherAction.name?.toLowerCase() || '';
        if (commonAttacks.some(ca => actionNameLower.includes(ca))) {
          attacksToExecute.push(otherAction);
          // Default to 2 attacks for simple multiattack
          if (attacksToExecute.length >= 2) break;
        }
      }
    }

    console.log(`[AI] Multiattack will execute ${attacksToExecute.length} attacks: ${attacksToExecute.map(a => a.name).join(', ')}`);

    // Show multiattack announcement popup
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: actor.name,
        actorToken: actor.portraitPath,
        actionName: 'Multiattack',
        actionIcon: '⚔️⚔️',
        targetName: target.name,
        targetToken: target.portraitPath,
        result: `${actor.name} makes ${attacksToExecute.length} attacks!`,
        effectDescription: attacksToExecute.map(a => a.name).join(', '),
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    await this.delay(1500);

    // Execute each attack
    for (let i = 0; i < attacksToExecute.length; i++) {
      const attackAction = attacksToExecute[i];
      const parsed = ActionParser.parseAction(attackAction, actor);

      console.log(`[AI] Multiattack ${i + 1}/${attacksToExecute.length}: ${parsed.name}`);

      // Check if target is still alive - MUST get fresh data from game state
      // The target object may have stale HP after previous attacks
      const freshTarget = this.gameState.characters?.find(c => c.id === target.id) ||
        this.gameState.enemies?.find(e => e.id === target.id) ||
        target;
      const currentTargetHp = freshTarget.hp ?? freshTarget.hitPoints?.current ?? 0;

      if (currentTargetHp <= 0) {
        console.log(`[AI] Multiattack: Target ${target.name} is downed (${currentTargetHp} HP), finding new target`);

        // Find a new LIVING target from fresh game state
        let newTarget = null;

        // Check characters array for living players
        if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
          newTarget = this.gameState.characters.find(c => {
            if (!c.isPlayer) return false;
            if (c.id === target.id) return false;
            const hp = c.hp ?? c.hitPoints?.current ?? 0;
            return hp > 0;
          });
        }

        if (newTarget) {
          console.log(`[AI] Multiattack: Switching to ${newTarget.name} (${newTarget.hp ?? newTarget.hitPoints?.current} HP)`);
          target = newTarget;
        } else {
          console.log(`[AI] Multiattack: No more valid targets, ending multiattack early`);
          break;
        }
      }

      if (parsed.save && !parsed.attackBonus) {
        await this.executeMonsterAction(actor, parsed, target);
      } else {
        await this.weaponSystem.executeAttack(actor, parsed, target, {
          attackModifiers: context?.attackModifiers
        });
      }

      // Check if target died and has a Death Burst trait
      await this.checkDeathBurst(target, actor);

      // Small delay between attacks
      if (i < attacksToExecute.length - 1) {
        await this.delay(800);
      }
    }
  }

  /**
   * Escape special regex characters in a string
   */
  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Execute a generic monster action (Attack or Save)
   */
  async executeMonsterAction(actor, action, target) {
    // Check if this is a save-based action (no attack roll, just saving throw)
    if (action.save && !action.attackBonus) {
      // Pure save action (Fire Breath, Chilling Gaze, Cold Breath, etc.)
      console.log(`[AI] Executing Save Action: ${action.name} (DC ${action.save.dc} ${action.save.ability}) against ${target.name}`);

      // For AoE conditions (Frightful Presence, Fear Aura, etc.) hit ALL nearby targets
      if (action.conditions?.length > 0 && !action.damage?.length) {
        const perception = this.updatePerception(actor);
        const maxRange = this.getActionRangeSquares(action);
        const aoeTargets = (perception.targetableTargets || []).filter(t =>
          this.calculateDistance(actor, t) <= maxRange
        );
        if (aoeTargets.length > 1) {
          await this.weaponSystem.executeSaveAction(actor, action, aoeTargets);
          if (action.limit?.type === 'recharge') {
            const newCooldowns = { ...(actor.cooldowns || {}), [action.name]: false };
            this.dispatch({ type: 'UPDATE_ENTITY_COOLDOWNS', payload: { id: actor.id, cooldowns: newCooldowns } });
          }
          return;
        }
      }

      // Use the new executeSaveAction method in WeaponSystem
      await this.weaponSystem.executeSaveAction(actor, action, [target]);

      // Mark the ability as used if it has a recharge
      if (action.limit && action.limit.type === 'recharge') {
        const newCooldowns = { ...(actor.cooldowns || {}) };
        newCooldowns[action.name] = false; // Mark as used, needs recharge

        this.dispatch({
          type: 'UPDATE_ENTITY_COOLDOWNS',
          payload: {
            id: actor.id,
            cooldowns: newCooldowns
          }
        });

        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `**${actor.name}**'s **${action.name}** is now recharging.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
      }
    } else if (action.type === 'spell_attack' || action.attackBonus !== undefined) {
      // Attack roll action (melee, ranged, spell attack)
      await this.weaponSystem.executeAttack(actor, action, target);
      // Life Drain: heal the attacker for half the damage dealt
      if ((action.name || '').toLowerCase().includes('life drain')) {
        await this.applyLifeDrainHealing(actor, action, target);
      }
    } else {
      await this.weaponSystem.executeAttack(actor, action, target);
      if ((action.name || '').toLowerCase().includes('life drain')) {
        await this.applyLifeDrainHealing(actor, action, target);
      }
    }
  }

  /** Life Drain healing — attacker regains HP equal to half the damage dealt */
  async applyLifeDrainHealing(actor, action, target) {
    // Estimate expected damage from the action's damage formula
    const formula = (action.damage || [])[0]?.formula || '3d6';
    const roll = rollDice(formula);
    const healAmount = Math.floor(roll.total / 2);

    const currentHp = actor.hp ?? actor.hitPoints?.current ?? 0;
    const maxHp = actor.maxHp ?? actor.hitPoints?.max ?? currentHp;
    if (currentHp >= maxHp) return;

    const newHp = Math.min(maxHp, currentHp + healAmount);
    this.dispatch({ type: 'UPDATE_HP', payload: { entityId: actor.id, newHp, isPlayer: false, isHeal: true } });
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `🩸 **${actor.name}** drains life from **${target.name}**, regaining **${healAmount} HP**!`,
        type: 'combat', timestamp: Date.now()
      }
    });
  }

  /**
   * Ooze/Gelatinous Cube Engulf — grapple + automatic acid damage each turn.
   * Called if the monster has an Engulf action and a target is adjacent.
   */
  async tryEngulf(actor, target) {
    if (!target) return;
    const dist = this.calculateDistance(actor, target);
    if (dist > 1) return;

    const actions = this.getRawActions(actor);
    const engulfAction = actions.find(a => (a.name || '').toLowerCase().includes('engulf'));
    if (!engulfAction) return;

    const entryText = (engulfAction.entries || []).join(' ');
    const dcMatch = entryText.match(/dc\s*(\d+)/i);
    const dc = dcMatch ? parseInt(dcMatch[1]) : 13;

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `🫧 **${actor.name}** attempts to engulf **${target.name}**! (DEX DC ${dc} to avoid)`,
        type: 'combat', timestamp: Date.now()
      }
    });
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: actor.name, actorToken: actor.portraitPath,
        actionName: 'Engulf', actionIcon: '🫧',
        targetName: target.name, targetToken: target.portraitPath,
        result: `${actor.name} tries to engulf ${target.name}!`,
        effectDescription: `DEX DC ${dc} or restrained + ongoing acid`,
        isAIAction: true, requireConfirmation: false, timestamp: Date.now()
      }
    });

    const saveBonus = this.getTargetSaveBonus(target, 'dex');
    const roll = rollDice('1d20');
    const total = roll.total + saveBonus;

    if (total < dc) {
      if (!this.isConditionImmune(target, 'restrained')) {
        this.dispatch({ type: 'ADD_CONDITION', payload: { entityId: target.id, condition: 'restrained' } });
      } else {
        console.log(`[AI] ${target.name} is immune to restrained, skipping condition`);
      }
      const acidRoll = rollDice('3d6');
      const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
      this.dispatch({
        type: 'UPDATE_HP',
        payload: { entityId: target.id, newHp: Math.max(0, currentHp - acidRoll.total), damage: acidRoll.total, isPlayer: target.isPlayer || false, attackerId: actor.id, damageType: 'acid' }
      });
      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `🫧 **${target.name}** is **engulfed** by ${actor.name}! Takes **${acidRoll.total} acid** damage and is **restrained**! (DEX save: ${total} vs DC ${dc})`,
          type: 'combat', timestamp: Date.now()
        }
      });
    } else {
      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `**${target.name}** dodges ${actor.name}'s engulf attempt! (DEX save: ${total} vs DC ${dc})`,
          type: 'combat', timestamp: Date.now()
        }
      });
    }
    await this.delay(800);
  }

  /**
   * Check if a dying target has a Death Burst trait and trigger it.
   * Called after each attack in case the attack was lethal.
   */
  async checkDeathBurst(target, attacker) {
    // Refresh target HP from game state
    const fresh = this.gameState.characters?.find(c => c.id === target.id) ||
      this.gameState.enemies?.find(e => e.id === target.id) || target;
    const currentHp = fresh.hp ?? fresh.hitPoints?.current ?? 0;
    if (currentHp > 0) return; // Not dead

    const traits = fresh.template?.trait || fresh.traits || [];
    const deathBurstTrait = traits.find(t => (t.name || '').toLowerCase().includes('death burst'));
    if (!deathBurstTrait) return;

    // Parse DC from trait text
    const traitText = (deathBurstTrait.entries || []).join(' ');
    const dcMatch = traitText.match(/dc\s*(\d+)/i);
    const dc = dcMatch ? parseInt(dcMatch[1]) : 10;

    // Parse damage from trait text (e.g. "2d6 fire damage")
    const dmgMatch = traitText.match(/(\d+d\d+(?:\+\d+)?)\s+(\w+)\s+damage/i);
    const damageFormula = dmgMatch ? dmgMatch[1] : '2d6';
    const damageType = dmgMatch ? dmgMatch[2].toLowerCase() : 'poison';

    // Parse save ability
    const saveMatch = traitText.match(/(strength|dexterity|constitution|intelligence|wisdom|charisma)\s+saving\s+throw/i);
    const saveAbility = saveMatch ? saveMatch[1].substring(0, 3).toLowerCase() : 'con';

    const BURST_RANGE = 1; // 5ft = adjacent

    // Get nearby entities
    const perception = this.updatePerception(attacker);
    const allNearby = [
      ...(perception.visibleTargets || []),
      ...(perception.alliedMonsters || [])
    ].filter(e => e.id !== fresh.id && this.calculateDistance(fresh, e) <= BURST_RANGE);

    if (allNearby.length === 0) return;

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `💥 **${fresh.name}** erupts in a **Death Burst**! (${saveAbility.toUpperCase()} DC ${dc}) Nearby creatures: ${allNearby.map(e => e.name).join(', ')}`,
        type: 'combat', timestamp: Date.now()
      }
    });
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        text: `${fresh.name} explodes in a Death Burst!`,
        position: fresh.position,
        type: 'special'
      }
    });

    for (const nearby of allNearby) {
      const saveBonus = this.getTargetSaveBonus(nearby, saveAbility);
      const roll = rollDice('1d20');
      const total = roll.total + saveBonus;
      const dmgRoll = rollDice(damageFormula);

      if (total < dc) {
        const currentHpNearby = nearby.hp ?? nearby.hitPoints?.current ?? 0;
        this.dispatch({
          type: 'UPDATE_HP',
          payload: {
            entityId: nearby.id,
            newHp: Math.max(0, currentHpNearby - dmgRoll.total),
            damage: dmgRoll.total,
            isPlayer: nearby.isPlayer || false,
            attackerId: fresh.id,
            damageType
          }
        });
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `💥 **${nearby.name}** fails the save and takes **${dmgRoll.total} ${damageType}** damage! (${saveAbility.toUpperCase()} save: ${total} vs DC ${dc})`,
            type: 'combat', timestamp: Date.now()
          }
        });
      } else {
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `**${nearby.name}** resists the Death Burst. (${saveAbility.toUpperCase()} save: ${total} vs DC ${dc})`,
            type: 'combat', timestamp: Date.now()
          }
        });
      }
    }
    await this.delay(800);
  }

  /**
   * After the main action resolves, attempt to use a bonus action if the monster has one.
   * Sources checked (in priority order):
   *   1. actor.bonusActions / actor.template.bonusActions  (5etools `bonus` array)
   *   2. Regular actions flagged as bonus actions via isBonus
   */
  async executeBonusActionIfAvailable(actor, context) {
    // Gather bonus actions from the dedicated bonusActions array
    const rawBonus = this.getRawActions(actor, { includeBonus: true }).filter(a => {
      const inBonusArray = (actor.template?.bonusActions || actor.template?.bonus || actor.bonusActions || actor.bonus || []).includes(a);
      const nameHas = /bonus action/i.test(a.name || '');
      const textHas = (a.entries || []).join(' ').toLowerCase().includes('bonus action');
      return inBonusArray || nameHas || textHas;
    });

    // Also check regular actions that are flagged as bonus actions
    const rawRegular = this.getRawActions(actor);
    const bonusFromRegular = rawRegular.filter(a => {
      const nameHas = /bonus action/i.test(a.name || '');
      const textHas = (a.entries || []).join(' ').toLowerCase().includes('bonus action');
      return nameHas || textHas;
    });

    const allRawBonus = [...rawBonus, ...bonusFromRegular];
    if (allRawBonus.length === 0) return;

    // Parse and score
    const target = context.perception.closestTarget;
    if (!target) return;

    let bestAction = null;
    let bestScore = 0;

    for (const raw of allRawBonus) {
      // Tag it so ActionParser knows it's a bonus action
      const tagged = { ...raw, _isBonus: true };
      const parsed = ActionParser.parseAction(tagged, actor);

      if (!this.canUseAction(parsed, actor)) continue;

      // Skip pure utility (no attack bonus, no damage, no save) — nothing to do
      if (!parsed.attackBonus && (!parsed.damage || parsed.damage.length === 0) && !parsed.save) continue;

      const score = this.calculateActionScore(parsed, target, context);
      if (score > bestScore) {
        bestScore = score;
        bestAction = parsed;
      }
    }

    if (!bestAction || bestScore <= 0) return;

    console.log(`[AI Bonus] ${actor.name} uses bonus action: ${bestAction.name} (score: ${bestScore.toFixed(1)})`);

    const bonusActionText = generateMonsterActionText(actor, { name: 'bonus_action' }, target, bestAction.name);

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `⚡ ${bonusActionText}`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: actor.name,
        actorToken: actor.portraitPath,
        actionName: bestAction.name,
        actionIcon: '⚡',
        targetName: target.name,
        targetToken: target.portraitPath,
        result: bonusActionText,
        effectDescription: 'Bonus Action',
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    await this.delay(500);

    if (bestAction.save && !bestAction.attackBonus) {
      await this.executeMonsterAction(actor, bestAction, target);
    } else {
      await this.weaponSystem.executeAttack(actor, bestAction, target, { attackModifiers: {} });
    }
  }

  gatherAvailableActions(actor) {
    const rawActions = this.getRawActions(actor);
    const parsedActions = rawActions.map(a => ActionParser.parseAction(a, actor));

    // Add synthesized "Attack" if nothing else
    if (parsedActions.length === 0) {
      parsedActions.push(this.synthesizeAttackAction(actor));
    }
    return parsedActions;
  }

  canUseAction(action, actor) {
    // Check recharge/daily limits
    if (action.limit) {
      if (action.limit.type === 'recharge') {
        // Check cooldowns map
        if (actor.cooldowns?.[action.name] === false) return false;
      }
      if (action.limit.type === 'daily') {
        // Check daily uses
        // Not implemented fully yet, assume available
      }
    }
    return true;
  }

  getActionCandidateTargets(context, primaryTarget) {
    const seen = new Set();
    const candidates = [];
    const addTarget = (target) => {
      if (!target || seen.has(target.id)) return;
      const hp = target.hp ?? target.hitPoints?.current ?? 0;
      if (hp <= 0) return;
      seen.add(target.id);
      candidates.push(target);
    };

    addTarget(primaryTarget);

    const sortedTargets = [...(context.perception.targetableTargets || [])]
      .sort((a, b) => this.scoreTargetForMonster(context.actor, b) - this.scoreTargetForMonster(context.actor, a));

    for (const target of sortedTargets) {
      addTarget(target);
      if (candidates.length >= 5) break;
    }

    return candidates;
  }

  calculateActionScore(action, target, context) {
    let score = 0;
    const dist = this.calculateDistance(context.actor, target);
    const hasDamage = Array.isArray(action.damage) ? action.damage.length > 0 : !!action.damage;
    const hasExecutableEffect = action.attackBonus || action.save || hasDamage || action.conditions?.length > 0;

    // SPECIAL HANDLING: Multiattack
    // Multiattack should score highly when in range of ALL component attacks
    if (action.name === 'Multiattack' || action.name?.toLowerCase().includes('multiattack')) {
      return this.scoreMultiattack(action, target, context, dist);
    }

    if (!hasExecutableEffect) {
      return 0;
    }

    // 0. RANGE CHECK (Critical)
    // If action is out of range, it's useless (score 0)
    // NOTE: ActionParser stores range in FEET, we need to convert to squares
    let maxRange = this.getActionRangeSquares(action); // Default melee reach plus MM area phrasing
    let isRangedAction = action.isRanged === true; // ActionParser sets this!

    if (dist > maxRange) {
      // Out of range - score 0
      return 0;
    }

    // Base score for valid in-range attack
    score = 5;

    // Bonus for using appropriate weapon at appropriate range
    // Ranged weapons get penalty when in melee, melee weapons get bonus when adjacent
    if (isRangedAction && dist <= 1.5) {
      // Ranged attack in melee - disadvantage, reduce score
      score -= 5;
    } else if (!isRangedAction && dist <= 1.5) {
      // Melee attack when adjacent - bonus
      score += 3;
    }

    // 1. Damage Potential (Average)
    if (action.damage) {
      let avgDmg = 0;

      // Handle damage in various formats:
      // - Array from ActionParser: [{formula: "1d6", type: "slashing"}, ...]
      // - String from synthesizeAttackAction: "1d6+3"
      // - Object with formula property: {formula: "1d6+3", type: "slashing"}

      if (Array.isArray(action.damage)) {
        // Array format from ActionParser
        for (const part of action.damage) {
          if (!part || !part.formula) continue; // Skip if no formula
          // Parse "1d6" -> 3.5
          const diceMatch = part.formula.match(/(\d+)d(\d+)/);
          let partAvg = 0;
          if (diceMatch) {
            partAvg = parseInt(diceMatch[1]) * (parseInt(diceMatch[2]) + 1) / 2;
          }
          // Add flat bonus
          const flatMatch = part.formula.match(/[+]\s*(\d+)/);
          if (flatMatch) partAvg += parseInt(flatMatch[1]);

          avgDmg += partAvg;
        }
      } else if (typeof action.damage === 'string') {
        // String format like "1d6+3" from synthesizeAttackAction
        const diceMatch = action.damage.match(/(\d+)d(\d+)/);
        if (diceMatch) {
          avgDmg = parseInt(diceMatch[1]) * (parseInt(diceMatch[2]) + 1) / 2;
        }
        // Add flat bonus
        const flatMatch = action.damage.match(/[+]\s*(\d+)/);
        if (flatMatch) avgDmg += parseInt(flatMatch[1]);
      } else if (typeof action.damage === 'object' && action.damage !== null) {
        // Object format with formula property
        const formula = action.damage.formula || action.damage.dice || '';
        if (typeof formula === 'string') {
          const diceMatch = formula.match(/(\d+)d(\d+)/);
          if (diceMatch) {
            avgDmg = parseInt(diceMatch[1]) * (parseInt(diceMatch[2]) + 1) / 2;
          }
          // Add flat bonus
          const flatMatch = formula.match(/[+]\s*(\d+)/);
          if (flatMatch) avgDmg += parseInt(flatMatch[1]);
        }
      }

      score += avgDmg;
    }

    // 2. Accuracy / Save DC Reliability
    const attackBonus = action.attackBonus || 0;
    const targetAC = getEffectiveArmorClass(target, this.gameState);
    if (attackBonus > 0) {
      const hitChance = Math.min(0.95, Math.max(0.05, (21 + attackBonus - targetAC) / 20));
      if (!isNaN(hitChance)) {
        score *= hitChance; // Expected damage
      }
    } else if (action.save && typeof action.save.dc === 'number') {
      // Approximate save chance
      const saveMod = 0; // Simplified
      const saveChance = Math.min(0.95, Math.max(0.05, (action.save.dc - 10 - saveMod) / 20)); // Chance target FAILS
      if (!isNaN(saveChance)) {
        score *= saveChance;
      }
    }
    // If no attack bonus or save, keep base score (don't multiply)

    // Final NaN guard - return base score if something went wrong
    if (isNaN(score)) {
      console.warn(`[AI] Score calculation resulted in NaN for ${action.name}, returning base score`);
      return 5;
    }

    // 3. Multi-target / AoE potential (Boost score if it hits multiple)
    // NOTE: Multiattack is now handled by scoreMultiattack() above

    // 4. Conditions (Stun/Paralyze is huge)
    if (action.conditions) {
      if (action.conditions.includes('stunned') || action.conditions.includes('paralyzed')) score += 20;
      if (action.conditions.includes('restrained') || action.conditions.includes('blinded')) score += 10;
      if (action.conditions.includes('prone') || action.conditions.includes('weakened')) score += 5;
    }

    // 5. Traits Synergy
    if (this.hasTrait(context.actor, 'pack tactics') && this.isEngagedInMelee(target)) {
      score *= 1.2; // Bonus for flanking capability
    }

    score = this.applyMonsterActionBias(action, target, context, score);

    return Number.isFinite(score) ? score : 0;
  }

  applyMonsterActionBias(action, target, context, baseScore) {
    const actor = context.actor;
    const combatProfile = this.getMonsterCombatProfile(actor);
    const dist = this.calculateDistance(actor, target);
    const actionName = (action.name || '').toLowerCase();
    const description = (action.description || action.rawEntries?.join(' ') || '').toLowerCase();
    const actionText = `${actionName} ${description}`;
    const conditions = action.conditions || [];
    const damageTypes = this.getActionDamageTypes(action);
    const hasControlCondition = conditions.some(condition =>
      ['blinded', 'charmed', 'frightened', 'grappled', 'incapacitated', 'paralyzed', 'poisoned', 'prone', 'restrained', 'stunned'].includes(condition)
    );
    const isAoE = this.isAreaAction(action);
    const skillIntent = this.classifyMonsterSkillIntent(action);
    const nearbyTargets = this.countTargetsNear(target, isAoE ? 3 : 2, actor);

    let score = baseScore;

    if (action.isRanged && dist > 1.5) {
      score *= combatProfile.rangedBias;
    }

    if (!action.isRanged && dist <= 1.5) {
      score *= combatProfile.meleeBias;
    }

    if (combatProfile.avoidMelee && dist <= 1.5 && action.isRanged) {
      score *= 0.65;
    }

    if (combatProfile.controller && (action.save || hasControlCondition)) {
      score *= combatProfile.controlBias;
      score += conditions.length * 2;
    }

    if (action.save) {
      score *= combatProfile.saveBias;
      const saveBonus = this.getTargetSaveBonus(target, action.save.ability);
      const dc = action.save.dc || 13;
      score += Math.max(-2, Math.min(6, (dc - 10 - saveBonus) * 0.8));
    }

    if (isAoE) {
      const extraTargets = Math.max(0, nearbyTargets - 1);
      score *= 1 + Math.min(1.0, extraTargets * 0.25 * combatProfile.aoeBias);

      if (combatProfile.useAoE && extraTargets > 0) {
        score += extraTargets * 5;
      }

      if (action.limit?.type === 'recharge' && extraTargets === 0 && !actionName.includes('breath')) {
        score *= 0.85;
      }
    }

    score = this.applyMonsterManualSkillIntent(skillIntent, action, target, context, score, nearbyTargets);

    if (combatProfile.packHunter) {
      if (this.hasAllyAdjacentToTarget(actor, target)) score += 4;
      if (conditions.includes('prone') || conditions.includes('restrained') || conditions.includes('grappled')) score += 5;
      if (actionName.includes('bite') || actionName.includes('claw')) score *= 1.1;
    }

    switch (combatProfile.type) {
      case 'dragon':
        if (actionName.includes('breath') || description.includes('cone') || description.includes('line')) score *= 1.35;
        if (actionName.includes('frightful') || conditions.includes('frightened')) score += nearbyTargets > 1 ? 8 : 3;
        break;
      case 'undead':
        if (actionText.includes('life drain') || actionText.includes('energy drain') || damageTypes.includes('necrotic')) score *= 1.2;
        if (combatProfile.relentless && action.isRanged) score *= 0.85;
        break;
      case 'ooze':
        if (actionName.includes('engulf')) score *= nearbyTargets > 1 ? 1.45 : 1.25;
        if (damageTypes.includes('acid')) score *= 1.15;
        break;
      case 'fiend':
        if (damageTypes.includes('poison') || damageTypes.includes('fire') || damageTypes.includes('necrotic')) score *= 1.15;
        if (combatProfile.hitAndRun && dist <= 1.5) score += 2;
        break;
      case 'construct':
        if (!action.save && !hasControlCondition) score *= 1.1;
        break;
      case 'beast':
        if (actionName.includes('bite') || actionName.includes('claw') || conditions.includes('prone')) score *= 1.15;
        break;
      case 'aberration':
        if (damageTypes.includes('psychic') || hasControlCondition) score *= 1.2;
        break;
      default:
        break;
    }

    if (combatProfile.caster && (action.isSpell || action.type === 'spell_attack' || actionText.includes('spell'))) {
      score *= 1.2;
    }

    score = this.applyMonsterPlaybookActionRule(action, target, context, score);

    return score;
  }

  applyMonsterPlaybookActionRule(action, target, context, baseScore) {
    const rule = this.getActionPlaybookRule(context.actor, action);
    const playbook = this.getMonsterPlaybook(context.actor);
    if (!rule && !playbook) return baseScore;

    let score = baseScore;
    const dist = this.calculateDistance(context.actor, target);
    const conditions = target.conditions || [];

    if (rule) {
      score *= rule.scoreMultiplier ?? 1;
      score += rule.scoreBonus ?? 0;

      for (const priority of rule.targetPriorities || []) {
        const hp = target.hp ?? target.hitPoints?.current ?? 0;
        const maxHp = target.maxHp ?? target.hitPoints?.max ?? Math.max(hp, 1);
        score += this.scorePlaybookTargetPriority(priority, context.actor, target, dist, maxHp > 0 ? hp / maxHp : 1);
      }

      for (const useWhen of rule.useWhen || []) {
        if (!this.playbookUseWhenMatches(useWhen, context.actor, action, target)) {
          score *= 0.45;
        }
      }

      if (rule.spend === 'recharge_when_worthwhile' && action.limit?.type === 'recharge') {
        const clusteredTargets = this.countTargetsNear(target, 3, context.actor);
        const hp = target.hp ?? target.hitPoints?.current ?? 0;
        const maxHp = target.maxHp ?? target.hitPoints?.max ?? Math.max(hp, 1);
        if (clusteredTargets <= 1 && hp / maxHp > 0.65) score *= 0.8;
      }

      if (rule.intent === 'defensive_escape') {
        const actorHp = context.actor.hp ?? context.actor.hitPoints?.current ?? 0;
        const actorMaxHp = context.actor.maxHp ?? context.actor.hitPoints?.max ?? Math.max(actorHp, 1);
        score += actorHp / actorMaxHp < 0.45 ? 16 : -6;
      }

      if (rule.intent === 'summon_allies') {
        const round = context.gameState.rightPanel?.round || 1;
        score += round <= 2 ? 12 : -8;
      }
    }

    if (playbook?.openingActions?.some(name => this.normalizePlaybookKey(name) === this.normalizePlaybookKey(action.name))) {
      const round = context.gameState.rightPanel?.round || 1;
      if (round <= 2) score += 8;
    }

    // Do not waste condition actions into targets already under the exact effect.
    if (rule?.targetPriorities?.includes('not_restrained') && conditions.includes('restrained')) score *= 0.35;
    if (rule?.targetPriorities?.includes('not_grappled') && conditions.includes('grappled')) score *= 0.45;
    if (rule?.targetPriorities?.includes('not_paralyzed') && conditions.includes('paralyzed')) score *= 0.3;
    if (rule?.targetPriorities?.includes('not_charmed') && conditions.includes('charmed')) score *= 0.35;

    return Number.isFinite(score) ? score : baseScore;
  }

  playbookUseWhenMatches(useWhen, actor, action, target) {
    const dist = this.calculateDistance(actor, target);
    const conditions = target.conditions || [];

    switch (useWhen) {
      case 'adjacent':
        return dist <= 1.5;
      case 'cannot_reach_melee':
        return dist > 1.5;
      case 'grappled':
        return conditions.includes('grappled');
      case 'incapacitated':
        return conditions.includes('incapacitated') || conditions.includes('unconscious') || conditions.includes('stunned') || conditions.includes('paralyzed');
      default:
        return true;
    }
  }

  getActionDamageTypes(action) {
    if (!action.damage) return [];
    const damageParts = Array.isArray(action.damage) ? action.damage : [action.damage];
    return damageParts
      .map(part => {
        if (typeof part === 'string') return null;
        return part?.type ? String(part.type).toLowerCase() : null;
      })
      .filter(Boolean);
  }

  getActionRangeSquares(action) {
    const description = `${action.description || ''} ${(action.rawEntries || []).join(' ')}`.toLowerCase();
    let maxRange = 1.5;

    if (action.isRanged && action.range) {
      maxRange = Math.max(maxRange, Math.floor(action.range / 5));
    } else if (action.reach) {
      maxRange = Math.max(maxRange, Math.floor(action.reach / 5) + 0.5);
    } else if (action.range && action.range > 5) {
      maxRange = Math.max(maxRange, Math.floor(action.range / 5));
    }

    const areaPatterns = [
      /(\d+)[-\s]?foot\s+(?:cone|line|radius|sphere|cube|emanation|aura)/i,
      /(?:cone|line|radius|sphere|cube|emanation|aura).*?(\d+)\s*ft/i,
      /within\s+(\d+)\s+feet/i,
      /within\s+(\d+)\s*ft/i
    ];

    for (const pattern of areaPatterns) {
      const match = description.match(pattern);
      if (match) {
        maxRange = Math.max(maxRange, Math.floor(parseInt(match[1], 10) / 5));
      }
    }

    return Math.max(1.5, maxRange);
  }

  classifyMonsterSkillIntent(action) {
    const text = `${action.name || ''} ${action.description || ''} ${(action.rawEntries || []).join(' ')}`.toLowerCase();
    const name = (action.name || '').toLowerCase();
    const conditions = action.conditions || [];

    if (/eye rays?|eye ray/.test(name)) return 'eye_rays';
    if (/mind blast/.test(name)) return 'mind_blast';
    if (/engulf/.test(name)) return 'engulf';
    if (/swallow/.test(name)) return 'swallow';
    if (/petrifying gaze/.test(name)) return 'petrifying_gaze';
    if (/frightful presence|fear aura/.test(name)) return 'fear_opener';
    if (/breath/.test(name)) return 'breath_weapon';
    if (/breath|cone|line/.test(text) && (action.save || text.includes('recharge'))) return 'breath_weapon';
    if (/frightful presence|fear aura|frighten/.test(text) || conditions.includes('frightened')) return 'fear_opener';
    if (/web|restraining|ensnaring/.test(text) || conditions.includes('restrained')) return 'restrain_control';
    if (/petrifying gaze|petrification|turns? to stone/.test(text)) return 'petrifying_gaze';
    if (/mind blast|psychic (?:blast|wave)/.test(text)) return 'mind_blast';
    if (/stunned/.test(text) || conditions.includes('stunned')) return 'stun_control';
    if (/life drain|energy drain|necrotic/.test(text)) return 'life_drain';
    if (/paralyz/.test(text) || conditions.includes('paralyzed')) return 'paralysis';
    if (/poison|venom/.test(text) || conditions.includes('poisoned')) return 'poison';
    if (/grappl|tentacle|constrict/.test(text) || conditions.includes('grappled')) return 'grapple';
    if (/recharge/.test(text) && action.damage?.length) return 'recharge_damage';

    return 'standard';
  }

  applyMonsterManualSkillIntent(intent, action, target, context, baseScore, nearbyTargets = 1) {
    if (intent === 'standard') return baseScore;

    const targetConditions = target.conditions || [];
    const saveAbility = action.save?.ability;
    const saveBonus = saveAbility ? this.getTargetSaveBonus(target, saveAbility) : 0;
    const dc = action.save?.dc || 13;
    const likelyFailBonus = Math.max(-3, Math.min(8, (dc - 10 - saveBonus) * 0.9));
    const hp = target.hp ?? target.hitPoints?.current ?? 0;
    const maxHp = target.maxHp ?? target.hitPoints?.max ?? Math.max(hp, 1);
    const hpPct = maxHp > 0 ? hp / maxHp : 1;
    const dist = this.calculateDistance(context.actor, target);
    let score = baseScore;

    switch (intent) {
      case 'breath_weapon': {
        const extraTargets = Math.max(0, nearbyTargets - 1);
        score *= 1.2 + Math.min(1.0, extraTargets * 0.35);
        score += extraTargets * 8;
        if (action.limit?.type === 'recharge' && extraTargets === 0 && hpPct > 0.35) score *= 0.75;
        break;
      }
      case 'fear_opener': {
        const frightenedNearby = this.countTargetsWithConditionNear(target, 'frightened', 3);
        const validTargets = Math.max(0, nearbyTargets - frightenedNearby);
        score += validTargets * 5;
        if (targetConditions.includes('frightened') || this.isConditionImmune(target, 'frightened')) score *= 0.45;
        break;
      }
      case 'restrain_control': {
        if (targetConditions.includes('restrained') || this.isConditionImmune(target, 'restrained')) score *= 0.35;
        score += likelyFailBonus;
        if (this.isLikelySpellcaster(target) || this.isTargetIsolated(target, context.actor)) score += 6;
        if (this.hasAllyAdjacentToTarget(context.actor, target)) score += 4;
        break;
      }
      case 'petrifying_gaze': {
        if (targetConditions.includes('petrified') || this.isConditionImmune(target, 'petrified')) score *= 0.25;
        score += likelyFailBonus + 8;
        if (this.isLikelySpellcaster(target)) score += 4;
        break;
      }
      case 'mind_blast': {
        score += Math.max(0, nearbyTargets - 1) * 7;
        score += likelyFailBonus + 5;
        if (this.isLikelySpellcaster(target)) score += 5;
        if (targetConditions.includes('stunned') || this.isConditionImmune(target, 'stunned')) score *= 0.4;
        break;
      }
      case 'stun_control': {
        if (targetConditions.includes('stunned') || this.isConditionImmune(target, 'stunned')) score *= 0.35;
        score += likelyFailBonus + 8;
        if (this.isLikelySpellcaster(target)) score += 4;
        break;
      }
      case 'eye_rays': {
        score += likelyFailBonus + 4;
        if (targetConditions.includes('paralyzed') || targetConditions.includes('restrained') || targetConditions.includes('frightened')) score *= 0.8;
        if (this.isLikelySpellcaster(target) || hpPct < 0.4) score += 4;
        break;
      }
      case 'engulf':
      case 'swallow': {
        if (dist > 1.5) score *= 0.5;
        if (targetConditions.includes('grappled') || targetConditions.includes('restrained')) score += 8;
        if (hpPct < 0.5) score += 4;
        break;
      }
      case 'life_drain': {
        score += (1 - hpPct) * 8;
        if (this.isLikelySpellcaster(target)) score += 3;
        break;
      }
      case 'paralysis': {
        if (targetConditions.includes('paralyzed') || this.isConditionImmune(target, 'paralyzed')) score *= 0.3;
        score += likelyFailBonus + 9;
        break;
      }
      case 'poison': {
        if (targetConditions.includes('poisoned') || this.isConditionImmune(target, 'poisoned')) score *= 0.6;
        score += likelyFailBonus + 2;
        break;
      }
      case 'grapple': {
        if (targetConditions.includes('grappled')) score *= 0.55;
        if (this.isLikelySpellcaster(target) || this.isTargetIsolated(target, context.actor)) score += 5;
        break;
      }
      case 'recharge_damage': {
        if (action.limit?.type === 'recharge' && hpPct > 0.75 && nearbyTargets <= 1) score *= 0.85;
        if (hpPct < 0.45 || nearbyTargets > 1) score += 5;
        break;
      }
      default:
        break;
    }

    return Number.isFinite(score) ? score : baseScore;
  }

  countTargetsWithConditionNear(centerTarget, condition, radius = 3) {
    return (this.gameState.characters || []).filter(target => {
      const hp = target.hp ?? target.hitPoints?.current ?? 0;
      if (hp <= 0 || target.gridX === undefined || target.gridY === undefined) return false;
      if (!target.conditions?.includes(condition)) return false;
      return this.calculateDistance(centerTarget, target) <= radius;
    }).length;
  }

  isAreaAction(action) {
    const text = `${action.name || ''} ${action.description || ''} ${(action.rawEntries || []).join(' ')}`.toLowerCase();
    return action.isAoE === true ||
      /\b(cone|line|sphere|radius|burst|blast|cloud|aura|each creature|all creatures|area)\b/.test(text) ||
      /breath|engulf|explosion|fireball|lightning bolt/.test(text);
  }

  hasTrait(actor, traitName) {
    const traits = actor.template?.trait || actor.traits || [];
    return traits.some(t => t.name.toLowerCase().includes(traitName.toLowerCase()));
  }

  /**
   * Calculate potential Multiattack score (what it would be IF in range)
   * Used to decide if moving closer is worthwhile
   */
  calculatePotentialMultiattackScore(action, target, context) {
    // Just call scoreMultiattack with dist=0 to get the "in range" score
    return this.scoreMultiattack(action, target, context, 0);
  }

  /**
   * Score a Multiattack action by analyzing its component attacks
   * Multiattack should be preferred when the creature is close enough to use ALL attacks
   * @param {Object} action - The Multiattack action
   * @param {Object} target - Target entity
   * @param {Object} context - AI context
   * @param {number} dist - Distance to target in squares
   * @returns {number} Score for this action
   */
  scoreMultiattack(action, target, context, dist) {
    // Get all available actions for this actor
    const allActions = this.getRawActions(context.actor);

    // Parse the Multiattack description to find referenced attacks
    // Common formats:
    // "The balor makes two longsword attacks and one whip attack"
    // "The dragon makes three attacks: one with its bite and two with its claws"
    const description = action.rawEntries?.join(' ') || action.description || '';
    const descLower = description.toLowerCase();

    // Find all other actions that might be part of the multiattack
    let componentActions = [];
    let shortestRange = Infinity;
    let totalDamage = 0;
    let attackCount = 0;

    for (const otherAction of allActions) {
      if (otherAction.name === 'Multiattack' || otherAction.name?.toLowerCase().includes('multiattack')) {
        continue; // Skip multiattack itself
      }

      const actionNameLower = otherAction.name?.toLowerCase() || '';

      // Check if this action is mentioned in the multiattack description
      if (descLower.includes(actionNameLower)) {
        // Parse this action to get its range and damage
        const parsed = ActionParser.parseAction(otherAction, context.actor);

        // Determine how many times this attack is used
        // Look for patterns like "two longsword attacks", "three claw attacks"
        const countPatterns = [
          new RegExp(`(one|1)\\s+${actionNameLower}`, 'i'),
          new RegExp(`(two|2)\\s+${actionNameLower}`, 'i'),
          new RegExp(`(three|3)\\s+${actionNameLower}`, 'i'),
          new RegExp(`(four|4)\\s+${actionNameLower}`, 'i'),
          new RegExp(`${actionNameLower}\\s+attacks?\\s*[x×]?\\s*(one|two|three|four|1|2|3|4)?`, 'i')
        ];

        let count = 1;
        for (const pattern of countPatterns) {
          const match = descLower.match(pattern);
          if (match) {
            const numStr = match[1]?.toLowerCase();
            if (numStr === 'one' || numStr === '1') count = 1;
            else if (numStr === 'two' || numStr === '2') count = 2;
            else if (numStr === 'three' || numStr === '3') count = 3;
            else if (numStr === 'four' || numStr === '4') count = 4;
            break;
          }
        }

        // Calculate range for this attack (in squares)
        let actionRange = 1.5; // Default melee
        if (parsed.isRanged && parsed.range) {
          actionRange = Math.floor(parsed.range / 5);
        } else if (parsed.reach) {
          actionRange = Math.floor(parsed.reach / 5) + 0.5;
        }

        // Track the shortest range (all attacks must be usable)
        shortestRange = Math.min(shortestRange, actionRange);

        // Calculate average damage for this attack
        let avgDmg = 0;
        if (Array.isArray(parsed.damage)) {
          for (const part of parsed.damage) {
            if (!part || !part.formula) continue;
            const diceMatch = part.formula.match(/(\d+)d(\d+)/);
            if (diceMatch) {
              avgDmg += parseInt(diceMatch[1]) * (parseInt(diceMatch[2]) + 1) / 2;
            }
            const flatMatch = part.formula.match(/[+]\s*(\d+)/);
            if (flatMatch) avgDmg += parseInt(flatMatch[1]);
          }
        }

        // Multiply by attack count
        totalDamage += avgDmg * count;
        attackCount += count;

        componentActions.push({
          name: parsed.name,
          range: actionRange,
          damage: avgDmg,
          count: count
        });
      }
    }

    console.log(`[AI DEBUG] Multiattack analysis: ${attackCount} attacks, totalDmg=${totalDamage.toFixed(1)}, shortestRange=${shortestRange}sq, dist=${dist}sq`);
    console.log(`[AI DEBUG] Component attacks:`, componentActions);

    // If we didn't find any component attacks, can't use multiattack effectively
    if (componentActions.length === 0 || attackCount === 0) {
      console.log(`[AI DEBUG] Multiattack: No component attacks found, score=0`);
      return 0;
    }

    // CRITICAL: If target is NOT within range of the shortest-range attack,
    // Multiattack should score 0 (creature should move closer first)
    if (dist > shortestRange) {
      console.log(`[AI DEBUG] Multiattack: Out of range (dist ${dist} > ${shortestRange}), score=0 - should move closer`);
      return 0;
    }

    // Calculate score based on combined damage potential
    // Multiattack is highly valuable when in range - add bonus
    let score = 10 + totalDamage;

    // Bonus for multiple attacks (action economy)
    score += attackCount * 3;

    // Apply hit chance modifier using target AC
    const targetAC = getEffectiveArmorClass(target, this.gameState);
    // Use average attack bonus from component actions
    const avgAttackBonus = 8; // Rough estimate for CR 15+ monsters
    const hitChance = Math.min(0.95, Math.max(0.05, (21 + avgAttackBonus - targetAC) / 20));
    score *= hitChance;

    console.log(`[AI DEBUG] Multiattack: In range! score=${score.toFixed(1)} (${attackCount} attacks, ~${totalDamage.toFixed(1)} avg dmg)`);

    return score;
  }

  /**
   * Synthesize an attack action from the enemy's stats when no action data is available
   * This ensures proper dice rolls even for enemies without full 5e-tools action data
   * @param {Object} actor - The enemy entity
   * @returns {Object|null} - A synthesized attack action or null
   */
  synthesizeAttackAction(actor) {
    // Try to determine attack bonus from ability scores or CR
    let attackBonus = 3; // Default for weak creatures
    let damageFormula = '1d6+1'; // Default damage
    let damageType = 'bludgeoning';
    let attackName = 'Attack';

    // Calculate attack bonus from STR or DEX (whichever is higher)
    const abilities = actor.abilities || actor.abilityScores || {};
    let str = abilities.str ?? abilities.strength?.score ?? 10;
    let dex = abilities.dex ?? abilities.dexterity?.score ?? 10;

    // Handle object format for abilities
    if (typeof str === 'object') str = str.score ?? str.value ?? 10;
    if (typeof dex === 'object') dex = dex.score ?? dex.value ?? 10;

    const strMod = Math.floor((str - 10) / 2);
    const dexMod = Math.floor((dex - 10) / 2);
    const bestMod = Math.max(strMod, dexMod);

    // Proficiency bonus based on CR
    let cr = actor.cr ?? actor.challengeRating ?? 0;
    if (typeof cr === 'object') cr = cr.cr ?? cr.value ?? 0;
    if (typeof cr === 'string') {
      if (cr.includes('/')) {
        // Handle fractional CR like "1/4"
        const [num, denom] = cr.split('/').map(Number);
        cr = num / denom;
      } else {
        cr = parseFloat(cr) || 0;
      }
    }

    // Proficiency bonus: +2 at CR 0-4, +3 at CR 5-8, etc.
    const profBonus = Math.max(2, Math.floor((cr + 3) / 4) + 2);
    attackBonus = bestMod + profBonus;

    // Damage scaling based on CR
    if (cr <= 0.25) {
      damageFormula = `1d4+${bestMod}`;
    } else if (cr <= 0.5) {
      damageFormula = `1d6+${bestMod}`;
    } else if (cr <= 1) {
      damageFormula = `1d8+${bestMod}`;
    } else if (cr <= 2) {
      damageFormula = `1d10+${bestMod}`;
    } else if (cr <= 4) {
      damageFormula = `2d6+${bestMod}`;
    } else if (cr <= 8) {
      damageFormula = `2d8+${bestMod}`;
    } else if (cr <= 11) {
      damageFormula = `2d10+${bestMod}`;
    } else {
      damageFormula = `3d8+${bestMod}`;
    }

    // Try to get attack name from monster type or name
    const monsterName = (actor.name || '').toLowerCase();
    const monsterType = (actor.type || '').toLowerCase();

    // Determine attack name and damage type based on creature type
    if (monsterType.includes('beast') || monsterName.includes('wolf') || monsterName.includes('lion') ||
      monsterName.includes('bear') || monsterName.includes('tiger') || monsterName.includes('rat')) {
      attackName = 'Bite';
      damageType = 'piercing';
    } else if (monsterType.includes('undead') || monsterName.includes('zombie') || monsterName.includes('skeleton')) {
      attackName = 'Slam';
      damageType = 'bludgeoning';
    } else if (monsterType.includes('dragon') || monsterType.includes('drake')) {
      attackName = 'Bite';
      damageType = 'piercing';
    } else if (monsterName.includes('goblin') || monsterName.includes('orc') || monsterName.includes('hobgoblin')) {
      attackName = 'Scimitar';
      damageType = 'slashing';
    } else if (monsterName.includes('spider') || monsterName.includes('scorpion')) {
      attackName = 'Bite';
      damageType = 'piercing';
    } else if (monsterType.includes('elemental')) {
      attackName = 'Slam';
      damageType = 'bludgeoning';
    } else if (monsterType.includes('fiend') || monsterType.includes('demon') || monsterType.includes('devil')) {
      attackName = 'Claw';
      damageType = 'slashing';
    } else if (monsterType.includes('giant')) {
      attackName = 'Greatclub';
      damageType = 'bludgeoning';
    } else {
      // Default melee attack
      attackName = 'Strike';
      damageType = 'bludgeoning';
    }

    // Create the synthesized action in 5e-tools format
    return {
      name: attackName,
      type: 'melee',
      toHit: attackBonus,
      attackBonus: attackBonus,
      damage: damageFormula,
      damageType: damageType,
      reach: 5,
      range: 5, // Melee range in feet
      isRanged: false, // Synthesized attacks are always melee
      entries: [
        `{@atk mw} {@hit ${attackBonus}} to hit, reach 5 ft., one target. {@h}${damageFormula} ${damageType} damage.`
      ]
    };
  }

  /**
   * New method to perform a spell cast using the SpellCastingSystem
   */
  async performCasterLogic(context) {
    // Find valid targets - use all visible targets for AoE consideration
    const targets = context.perception.targetableTargets || [];
    const closestTarget = context.perception.closestTarget;
    if (!closestTarget) return NodeStatus.FAILURE;

    // Gather available spells from multiple formats
    let availableSpells = [];

    // Check simple spells array
    if (context.actor.spells && context.actor.spells.length > 0) {
      availableSpells = [...context.actor.spells];
    }

    // Check 5etools spellcasting format
    const spellcasting = context.actor.template?.spellcasting || context.actor.spellcasting;
    if (spellcasting && Array.isArray(spellcasting)) {
      for (const entry of spellcasting) {
        if (entry.spells) {
          for (const [level, data] of Object.entries(entry.spells)) {
            if (data.spells && Array.isArray(data.spells)) {
              for (const spellName of data.spells) {
                availableSpells.push({
                  name: typeof spellName === 'string' ? spellName : spellName.name,
                  level: parseInt(level),
                  isSpell: true
                });
              }
            }
          }
        }
        if (entry.daily) {
          for (const [uses, spellList] of Object.entries(entry.daily)) {
            if (Array.isArray(spellList)) {
              for (const spellName of spellList) {
                availableSpells.push({
                  name: typeof spellName === 'string' ? spellName : spellName.name,
                  level: 1,
                  isSpell: true,
                  dailyUses: parseInt(uses)
                });
              }
            }
          }
        }
        // Parse at-will spells (always available, no resource cost)
        if (entry.will) {
          for (const spellEntry of entry.will) {
            availableSpells.push({
              name: typeof spellEntry === 'string' ? spellEntry : spellEntry.name,
              level: 0, // treat as cantrip (always available)
              isSpell: true,
              atWill: true
            });
          }
        }
      }
    }

    if (availableSpells.length === 0) {
      console.log(`[AI Caster] ${context.actor.name}: No spells available`);
      return NodeStatus.FAILURE;
    }

    console.log(`[AI Caster] ${context.actor.name}: Found ${availableSpells.length} spells, ${targets.length} visible targets`);

    // TACTICAL SPELL SELECTION
    // Score each spell based on: damage, target count (AoE), control effects, current situation
    // Also check spell slot availability
    const scoredSpells = [];
    const actorPos = { gridX: context.actor.gridX, gridY: context.actor.gridY };

    for (const spell of availableSpells) {
      const spellName = (spell.name || '').toLowerCase();
      const spellLevel = spell.level || 0;

      // Check if we have a spell slot available for this spell
      if (!this.hasAvailableSpellSlot(context.actor, spellLevel)) {
        console.log(`[AI Caster] ${context.actor.name}: No slot available for level ${spellLevel} spell ${spellName}`);
        continue; // Skip this spell - no slots available
      }

      let score = 0;
      let bestTargetCount = 1;
      let spellRange = 12; // Default 60ft
      let isAoE = false;
      let aoeRadius = 0;

      // Identify spell characteristics by name patterns
      // AoE damage spells
      if (spellName.includes('fireball') || spellName.includes('lightning bolt') ||
        spellName.includes('cone of cold') || spellName.includes('chain lightning') ||
        spellName.includes('thunderwave') || spellName.includes('shatter') ||
        spellName.includes('ice storm') || spellName.includes('circle of death') ||
        spellName.includes('cloudkill') || spellName.includes('wall of fire') ||
        spellName.includes('sunburst') || spellName.includes('meteor swarm') ||
        spellName.includes('prismatic spray') || spellName.includes('fear') ||
        spellName.includes('insect plague') || spellName.includes('blade barrier') ||
        spellName.includes('fire storm') || spellName.includes('flaming sphere') ||
        spellName.includes('stinking cloud') || spellName.includes('sleet storm') ||
        spellName.includes('hunger of hadar')) {
        isAoE = true;
        // Use radius from spell data where available, else default
        aoeRadius = spellName.includes('fireball') || spellName.includes('circle of death') ? 4 :
                    spellName.includes('meteor swarm') || spellName.includes('sunburst') ? 8 : 3;
        score += 15; // Base score for AoE damage
      }
      // Control spells (high value — disable enemies)
      else if (spellName.includes('hold') || spellName.includes('dominate') ||
        spellName.includes('banishment') || spellName.includes('polymorph') ||
        spellName.includes('hypnotic') || spellName.includes('slow') ||
        spellName.includes('confusion') || spellName.includes('web') ||
        spellName.includes('power word stun') || spellName.includes('flesh to stone') ||
        spellName.includes('blindness') || spellName.includes('bestow curse') ||
        spellName.includes('feeblemind') || spellName.includes('silence') ||
        spellName.includes('levitate') || spellName.includes('fog cloud')) {
        score += 20; // Control is very valuable
        spellRange = 12; // 60ft default
      }
      // Buff spells (self or ally)
      else if (spellName.includes('greater invisibility')) {
        score += 12;
        spellRange = 1; // Touch
      }
      else if (spellName.includes('haste')) {
        score += 12;
        spellRange = 6;
      }
      else if (spellName.includes('bless')) {
        score += 10;
        spellRange = 6;
      }
      // Single-target damage spells
      else if (spellName.includes('disintegrate') || spellName.includes('finger of death') ||
        spellName.includes('power word kill') || spellName.includes('blight') ||
        spellName.includes('inflict wounds') || spellName.includes('scorching ray') ||
        spellName.includes('vampiric touch') || spellName.includes('ray') ||
        spellName.includes('bolt') || spellName.includes('toll the dead') ||
        spellName.includes('guiding bolt') || spellName.includes('chill touch')) {
        score += 10 + (spell.level || 1) * 3; // Higher level = more damage
      }
      // Cantrips
      else if ((spell.level || 0) === 0) {
        score += 5; // Cantrips are always available
      }
      // Default scoring based on level
      else {
        score += 5 + (spell.level || 1) * 2;
      }

      // Calculate targets hit by AoE
      if (isAoE && targets.length > 1) {
        // Find the best position to center AoE to hit most targets
        let maxTargetsHit = 0;
        for (const potentialCenter of targets) {
          let targetsInRadius = 0;
          for (const t of targets) {
            const distToCenter = this.calculateDistance(potentialCenter, t);
            if (distToCenter <= aoeRadius) {
              targetsInRadius++;
            }
          }
          maxTargetsHit = Math.max(maxTargetsHit, targetsInRadius);
        }
        bestTargetCount = maxTargetsHit;
        score *= bestTargetCount; // Multiply score by targets hit
        console.log(`[AI Caster] ${spellName}: AoE could hit ${bestTargetCount} targets`);
      }

      // Check if we can cast from current position
      const distToClosest = this.calculateDistance(context.actor, closestTarget);
      if (distToClosest > spellRange) {
        score *= 0.5; // Reduce score if we need to move
      }

      // Bonus for finishing off low HP targets with appropriate spells
      const targetHpPercent = (closestTarget.hp || 0) / (closestTarget.maxHp || 1);
      if (targetHpPercent < 0.3 && !isAoE) {
        score += 10; // Prioritize finishing blow
      }

      scoredSpells.push({
        spell,
        score,
        targetCount: bestTargetCount,
        range: spellRange,
        isAoE,
        aoeRadius
      });
    }

    // Sort by score
    scoredSpells.sort((a, b) => b.score - a.score);
    const bestSpell = scoredSpells[0];

    if (!bestSpell || bestSpell.score <= 0) {
      console.log(`[AI Caster] ${context.actor.name}: No good spell options`);
      return NodeStatus.FAILURE;
    }

    // Clean up spell name - strip 5etools tags like {@spell lightning bolt}
    let spellName = bestSpell.spell.name || '';
    const spellTagMatch = spellName.match(/\{@spell\s+([^}]+)\}/i);
    if (spellTagMatch) {
      spellName = spellTagMatch[1];
    }

    console.log(`[AI Caster] ${context.actor.name}: Best spell = ${spellName} (score: ${bestSpell.score.toFixed(1)}, targets: ${bestSpell.targetCount})`);

    // Check if we need to move to get in range
    const distToTarget = this.calculateDistance(context.actor, closestTarget);
    if (distToTarget > bestSpell.range) {
      console.log(`[AI Caster] ${context.actor.name}: Need to move closer for ${spellName} (dist: ${distToTarget}, range: ${bestSpell.range})`);
      // Move toward target first, then cast
      await this.moveToTarget(context);
      // Re-check distance after move
      const newDist = this.calculateDistance(context.actor, closestTarget);
      if (newDist > bestSpell.range) {
        console.log(`[AI Caster] ${context.actor.name}: Still out of range after moving`);
        return NodeStatus.SUCCESS; // Turn used for movement
      }
    }

    // Execute the spell with actual effects
    console.log(`[AI Caster] ${context.actor.name}: Casting ${spellName} on ${closestTarget.name}`);

    // Get spell data for execution
    const spellData = this.getSpellData(spellName, context.actor);

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: context.actor.name,
        actorToken: context.actor.portraitPath,
        actionName: spellName,
        actionIcon: '✨',
        targetName: closestTarget.name,
        targetToken: closestTarget.portraitPath,
        result: `${context.actor.name} casts ${spellName}!`,
        effectDescription: spellData.description || `Level ${bestSpell.spell.level || 0} spell`,
        isAIAction: true,
        requireConfirmation: false
      }
    });

    await this.delay(1500);

    // Execute the actual spell effect
    await this.executeSpellEffect(context.actor, spellData, bestSpell.isAoE ? targets : [closestTarget], context);

    await this.delay(1000);
    return NodeStatus.SUCCESS;
  }

  async performCast(context, spellId) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.FAILURE;

    // Find the spell in the actor's list
    const spell = context.actor.spells?.find(s => s.id === spellId || s.name === spellId);
    if (!spell) {
      return NodeStatus.FAILURE;
    }

    // Use SpellCastingSystem to execute
    const result = this.spellSystem.executeSpell(spell, context.actor, [target], spell.level || 1);

    // Log result
    this.dispatch({
      type: 'ADD_MESSAGE',
      payload: `${context.actor.name} casts ${spell.name} on ${target.name}`
    });

    await this.delay(1000);
    return NodeStatus.SUCCESS;
  }

  async moveToTarget(context) {
    const target = context.perception.closestTarget;
    if (!target) {
      console.log(`[AI Move] ${context.actor.name}: No target found`);
      return NodeStatus.FAILURE;
    }

    // Get the attack range for this actor to know when to stop
    const attackRange = this.getBestAttackRange(context.actor);

    // IMPORTANT: For creatures with Multiattack, we want to get close enough
    // to use ALL attacks in the Multiattack, not just the longest-range one
    // Check if there's a Multiattack and what range is needed for it
    const actions = this.getRawActions(context.actor);
    const multiattackAction = actions.find(a => a.name === 'Multiattack' || a.name?.toLowerCase().includes('multiattack'));

    let desiredDistance = attackRange.range;

    if (multiattackAction) {
      // Find the shortest range needed for any component of Multiattack
      const description = (multiattackAction.entries || []).join(' ').toLowerCase();
      let shortestComponentRange = Infinity;

      for (const action of actions) {
        if (action.name === 'Multiattack' || action.name?.toLowerCase().includes('multiattack')) continue;

        const actionNameLower = action.name?.toLowerCase() || '';
        if (description.includes(actionNameLower)) {
          const entries = action.entries || [];
          let actionRange = 1.5; // Default melee

          for (const entry of entries) {
            if (typeof entry !== 'string') continue;

            const reachMatch = entry.match(/reach\s+(\d+)\s*ft/i);
            if (reachMatch) {
              actionRange = Math.floor(parseInt(reachMatch[1]) / 5) + 0.5;
            }
          }

          shortestComponentRange = Math.min(shortestComponentRange, actionRange);
        }
      }

      if (shortestComponentRange !== Infinity) {
        // Use the shortest component range so we can use full Multiattack
        desiredDistance = shortestComponentRange;
        console.log(`[AI Move] ${context.actor.name}: Has Multiattack, adjusting desired distance to ${desiredDistance} (shortest component range)`);
      }
    }

    // Check preferred distance for ranged/caster monsters so they do not
    // path all the way into melee just because they can see a target.
    const combatProfile = this.getMonsterCombatProfile(context.actor);
    const preferredDistance = combatProfile.preferredDistance || desiredDistance;
    if (attackRange.type === 'ranged' || combatProfile.caster || combatProfile.avoidMelee) {
      desiredDistance = Math.max(1.5, Math.min(attackRange.range, preferredDistance));
    }
    const currentDist = this.calculateDistance(context.actor, target);

    console.log(`[AI Move] ${context.actor.name}: currentDist=${currentDist}, desiredDistance=${desiredDistance}`);

    // If we're already in attack range, don't move
    if (currentDist <= desiredDistance) {
      console.log(`[AI Move] ${context.actor.name}: Already in range, not moving`);
      return NodeStatus.SUCCESS;
    }

    const path = this.calculatePath(context.actor, target);

    if (!path || path.length < 2) {
      console.log(`[AI Move] ${context.actor.name}: No valid path found`);
      return NodeStatus.FAILURE;
    }

    console.log(`[AI Move] ${context.actor.name}: Path found with ${path.length} steps`);

    // Determine movement speed (default 30ft = 6 squares, simplified)
    // Handle speed as object {walk, fly, swim, climb} or number
    const rawSpeed = context.actor.speed;
    const speedValue = typeof rawSpeed === 'object' ? (rawSpeed?.walk || 30) : (rawSpeed || 30);
    const speed = Math.floor(speedValue / 5);
    const maxSteps = Math.min(path.length - 1, speed);

    // Select the enemy first to ensure MOVE_CHARACTER works
    this.dispatch({ type: 'SELECT_CHARACTER', payload: context.actor });

    // Get all occupied cells (by living creatures) to avoid ending on them
    // Exclude self from occupied cells check
    const occupiedCells = this.getOccupiedCells(context.actor.id);

    // Get the actor's size for large token collision checking
    const actorSize = context.actor.sizeOccupation || this.getSizeSpaceOccupation(context.actor.size);
    const actorWidth = actorSize?.width || 1;
    const actorHeight = actorSize?.height || 1;

    // Show movement notification with flavor text
    const movementFlavors = [
      'advances toward',
      'moves closer to',
      'stalks toward',
      'approaches',
      'closes in on',
      'rushes toward',
      'charges toward',
      'creeps toward'
    ];
    const flavorText = movementFlavors[Math.floor(Math.random() * movementFlavors.length)];

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: context.actor.name,
        actorToken: context.actor.portraitPath,
        actionName: 'Move',
        actionIcon: '🏃',
        targetName: target.name,
        targetToken: target.portraitPath,
        result: `${context.actor.name} ${flavorText} ${target.name}`,
        effectDescription: `Moving ${Math.min(maxSteps, path.length - 1) * 5}ft`,
        isAIAction: true,
        requireConfirmation: false
      }
    });

    const actionText = generateMonsterActionText(context.actor, { name: 'move_toward' }, target);
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: actionText,
        type: 'system',
        timestamp: Date.now()
      }
    });

    // Move step by step up to speed
    let lastValidStep = null;
    for (let i = 1; i <= maxSteps; i++) {
      const nextStep = path[i];

      // IMPORTANT: Re-fetch occupied cells and check 5e pass-through rules
      // Allies can pass through each other, hostiles can pass through if 2+ sizes apart
      // But NOBODY can END on another creature's space
      const freshOccupiedCells = this.getOccupiedCells(context.actor.id);

      // Check if this cell (and all cells for large tokens) would be occupied
      let isOccupied = false;
      for (let dx = 0; dx < actorWidth && !isOccupied; dx++) {
        for (let dy = 0; dy < actorHeight && !isOccupied; dy++) {
          const cellKey = `${nextStep.gridX + dx},${nextStep.gridY + dy}`;
          if (freshOccupiedCells.has(cellKey)) {
            // Find which entity occupies this cell
            const blockingEntity = this.findEntityAtCell(nextStep.gridX + dx, nextStep.gridY + dy, context.actor.id);
            if (blockingEntity) {
              // Use D&D 5e pass-through rules
              if (!canCreaturePassThrough(context.actor, blockingEntity)) {
                isOccupied = true; // Can't pass through this hostile creature
              }
              // If we CAN pass through, check if this is the LAST step (can't end on them)
              else if (i === maxSteps) {
                isOccupied = true; // Can't end movement on any creature's space
              }
            } else {
              isOccupied = true; // Unknown blocker, treat as occupied
            }
          }
        }
      }

      // Also check: if this is the last step we'll take, verify the final position is clear of ALL tokens
      // (even allies - you can't end on their space per 5e rules)
      if (!isOccupied && i === maxSteps) {
        for (let dx = 0; dx < actorWidth && !isOccupied; dx++) {
          for (let dy = 0; dy < actorHeight && !isOccupied; dy++) {
            const cellKey = `${nextStep.gridX + dx},${nextStep.gridY + dy}`;
            if (freshOccupiedCells.has(cellKey)) {
              isOccupied = true;
            }
          }
        }
      }

      // If occupied, we can't continue along this path - use last valid position
      if (isOccupied) {
        console.log(`[AI Move] ${context.actor.name}: Step ${i} at (${nextStep.gridX},${nextStep.gridY}) is occupied, stopping here`);
        // Check if we stopped adjacent to target (the occupied cell IS the target)
        // In this case, we should attack from our current position
        if (lastValidStep) {
          // Update actor position to last valid step
          context.actor.gridX = lastValidStep.gridX;
          context.actor.gridY = lastValidStep.gridY;

          const distFromLastStep = this.calculateDistance(lastValidStep, target);
          if (distFromLastStep <= attackRange.range) {
            console.log(`[AI Move] ${context.actor.name}: Stopped in attack range, will attack`);
            await this.delay(1500);
            return this.performAttack(context);
          }
        }
        break; // Stop and use lastValidStep
      }

      // Check distance to target from this step
      const distFromStep = this.calculateDistance(nextStep, target);

      // If we're within the monster's desired fighting distance, stop here.
      if (distFromStep <= desiredDistance) {
        // Move to this position BEFORE breaking

        this.dispatch({
          type: 'MOVE_CHARACTER',
          payload: {
            characterId: context.actor.id,
            gridX: nextStep.gridX,
            gridY: nextStep.gridY
          }
        });
        await this.delay(400);

        lastValidStep = nextStep;
        break;
      }

      // Check if next step is a closed door
      const prevStep = path[i - 1];
      const isDoor = this.isClosedDoor(prevStep.gridX, prevStep.gridY, nextStep.gridX, nextStep.gridY);

      if (isDoor) {
        this.dispatch({ type: 'TOGGLE_DOOR', payload: isDoor });
        await this.delay(500);
        return NodeStatus.SUCCESS;
      }

      lastValidStep = nextStep;

      this.dispatch({
        type: 'MOVE_CHARACTER',
        payload: {
          characterId: context.actor.id,
          gridX: nextStep.gridX,
          gridY: nextStep.gridY
        }
      });

      // Notify what monster is doing (only once, not per step)

      await this.delay(400);
    }

    await this.delay(1500); // Give player time to see move result

    // After moving, check if we're now in attack range and attack if so
    if (lastValidStep) {
      // Update actor position for the attack check
      // IMPORTANT: We must update the context actor so performAttack calculates the correct distance
      context.actor.gridX = lastValidStep.gridX;
      context.actor.gridY = lastValidStep.gridY;

      const newDist = this.calculateDistance(context.actor, target);
      const attackRange = this.getBestAttackRange(context.actor);

      if (newDist <= attackRange.range) {
        return this.performAttack(context);
      }
    }

    return NodeStatus.SUCCESS;
  }

  /**
   * Get a Set of all cells occupied by living creatures
   * Accounts for token sizes (Large = 2x2, Huge = 3x3, etc.)
   */
  getOccupiedCells(excludeActorId = null) {
    const occupied = new Set();
    const processedIds = new Set(); // Track processed entity IDs to avoid duplicates

    // Helper to add all cells for a token based on its size
    const addTokenCells = (entity) => {
      if (entity.gridX === undefined || entity.gridY === undefined) return;

      // Skip excluded actor (the one that's moving)
      if (excludeActorId && entity.id === excludeActorId) return;

      // Skip already processed entities (avoid duplicates from multiple sources)
      if (processedIds.has(entity.id)) return;
      processedIds.add(entity.id);

      // Check HP
      let hp = 0;
      if (typeof entity.hp === 'number' && !isNaN(entity.hp)) {
        hp = entity.hp;
      } else if (typeof entity.hp === 'object' && entity.hp !== null) {
        hp = entity.hp.current ?? entity.hp.value ?? 0;
      } else if (entity.hitPoints?.current !== undefined) {
        hp = entity.hitPoints.current;
      } else if (entity.currentHP !== undefined) {
        hp = entity.currentHP;
      } else {
        hp = entity.maxHp ?? entity.maxHP ?? 1; // Assume alive if no HP data
      }

      if (hp <= 0) return; // Dead creatures don't block

      // Get size occupation
      const sizeOccupation = entity.sizeOccupation || this.getSizeSpaceOccupation(entity.size);
      const width = sizeOccupation?.width || 1;
      const height = sizeOccupation?.height || 1;

      // Add all cells the token occupies
      for (let dx = 0; dx < width; dx++) {
        for (let dy = 0; dy < height; dy++) {
          occupied.add(`${entity.gridX + dx},${entity.gridY + dy}`);
        }
      }
    };

    // Add all player positions from characters array
    if (this.gameState.characters) {
      this.gameState.characters.forEach(c => addTokenCells(c));
    }

    // Add all enemy positions
    if (this.gameState.enemies) {
      this.gameState.enemies.forEach(e => addTokenCells(e));
    }

    // IMPORTANT: Also check turnOrder for occupied cells
    // In normal VTT mode, combatants (especially players) may have updated grid positions
    // in turnOrder that aren't reflected in the characters/enemies arrays
    if (this.gameState.turnOrder && Array.isArray(this.gameState.turnOrder)) {
      this.gameState.turnOrder.forEach(combatant => addTokenCells(combatant));
    }

    return occupied;
  }

  /**
   * Find the entity that occupies a specific grid cell
   * @param {number} cellX - Grid X position to check
   * @param {number} cellY - Grid Y position to check
   * @param {string} excludeId - ID of entity to exclude from search
   * @returns {Object|null} The entity at that cell, or null
   */
  findEntityAtCell(cellX, cellY, excludeId = null) {
    const allEntities = [
      ...(this.gameState.characters || []),
      ...(this.gameState.enemies || [])
    ];

    for (const entity of allEntities) {
      if (entity.id === excludeId) continue;
      if (entity.gridX === undefined || entity.gridY === undefined) continue;

      const sizeOccupation = entity.sizeOccupation || this.getSizeSpaceOccupation(entity.size);
      const width = sizeOccupation?.width || 1;
      const height = sizeOccupation?.height || 1;

      for (let dx = 0; dx < width; dx++) {
        for (let dy = 0; dy < height; dy++) {
          if (entity.gridX + dx === cellX && entity.gridY + dy === cellY) {
            return entity;
          }
        }
      }
    }

    return null;
  }

  async performTacticalMove(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.FAILURE;

    const candidates = [];

    // Option 1: Approach
    candidates.push({
      type: 'move',
      target: target,
      strategy: 'approach',
      destinationIsDangerous: false // Simplified
    });

    // Option 2: Retreat (only if low HP)
    const actorCurrentHp = context.actor.hp ?? context.actor.hitPoints?.current ?? 0;
    const actorMaxHp = context.actor.maxHp ?? context.actor.hitPoints?.max ?? 1;
    if (actorCurrentHp / actorMaxHp < 0.3) {
      candidates.push({
        type: 'retreat',
        target: target,
        strategy: 'retreat',
        destinationIsDangerous: false
      });
    }

    // Score candidates
    let bestAction = null;
    let bestScore = -Infinity;

    for (const action of candidates) {
      const score = context.utilityScorer.scoreAction(action, context.actor, context);
      if (score > bestScore) {
        bestScore = score;
        bestAction = action;
      }
    }

    if (bestAction && bestAction.strategy === 'retreat') {
      return this.performRetreat(context);
    } else {
      return this.moveToTarget(context);
    }
  }

  async performRetreat(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.FAILURE;

    // Simple retreat: Move to a neighbor further from target (8-directional including diagonals)
    const actor = context.actor;
    const neighbors = [
      { x: actor.gridX + 1, y: actor.gridY },     // East
      { x: actor.gridX - 1, y: actor.gridY },     // West
      { x: actor.gridX, y: actor.gridY + 1 },     // South
      { x: actor.gridX, y: actor.gridY - 1 },     // North
      { x: actor.gridX + 1, y: actor.gridY + 1 }, // Southeast
      { x: actor.gridX - 1, y: actor.gridY + 1 }, // Southwest
      { x: actor.gridX + 1, y: actor.gridY - 1 }, // Northeast
      { x: actor.gridX - 1, y: actor.gridY - 1 }  // Northwest
    ];

    const currentDist = this.calculateDistance(actor, target);
    let bestSpot = null;
    let maxDist = currentDist;

    // Get occupied cells for collision checking
    const occupiedCells = this.getOccupiedCells(actor.id);
    const actorSize = actor.sizeOccupation || this.getSizeSpaceOccupation(actor.size);
    const actorWidth = actorSize?.width || 1;
    const actorHeight = actorSize?.height || 1;

    for (const n of neighbors) {
      // Check boundaries roughly
      if (n.x < 0 || n.y < 0 || n.x >= this.gameState.gridConfiguration.gridColumns || n.y >= this.gameState.gridConfiguration.gridRows) {
        continue;
      }

      // Check if the retreat position would overlap with occupied cells
      let isOccupied = false;
      for (let dx = 0; dx < actorWidth && !isOccupied; dx++) {
        for (let dy = 0; dy < actorHeight && !isOccupied; dy++) {
          const cellKey = `${n.x + dx},${n.y + dy}`;
          if (occupiedCells.has(cellKey)) {
            isOccupied = true;
          }
        }
      }
      if (isOccupied) continue;

      const dist = this.calculateDistance({ gridX: n.x, gridY: n.y }, target);
      if (dist > maxDist) {
        // Try pathing to verify valid move (checks walls)
        const path = this.calculatePath(actor, { gridX: n.x, gridY: n.y });
        if (path && path.length >= 2) {
          maxDist = dist;
          bestSpot = n;
        }
      }
    }

    if (bestSpot) {
      // Show retreat notification with flavor text
      const retreatFlavors = [
        'falls back from',
        'retreats from',
        'backs away from',
        'flees from',
        'withdraws from',
        'scrambles away from'
      ];
      const flavorText = retreatFlavors[Math.floor(Math.random() * retreatFlavors.length)];

      this.dispatch({
        type: 'SHOW_ACTION_RESULT_POPUP',
        payload: {
          actorName: context.actor.name,
          actorToken: context.actor.portraitPath,
          actionName: 'Retreat',
          actionIcon: '🏃‍♂️',
          targetName: target.name,
          targetToken: target.portraitPath,
          result: `${context.actor.name} ${flavorText} ${target.name}!`,
          effectDescription: 'Low HP - seeking safety',
          isAIAction: true,
          requireConfirmation: false
        }
      });

      this.dispatch({ type: 'SELECT_CHARACTER', payload: context.actor });
      this.dispatch({
        type: 'MOVE_CHARACTER',
        payload: {
          characterId: context.actor.id,
          gridX: bestSpot.x,
          gridY: bestSpot.y
        }
      });
      await this.delay(2000); // Give player time to see retreat
      return NodeStatus.SUCCESS;
    }

    return NodeStatus.FAILURE;
  }

  calculateDistance(entity1, entity2) {
    // Get sizes (default to 1x1 if not specified)
    const size1 = entity1.sizeOccupation || (entity1.size ? this.getSizeSpaceOccupation(entity1.size) : { width: 1, height: 1 });
    const size2 = entity2.sizeOccupation || (entity2.size ? this.getSizeSpaceOccupation(entity2.size) : { width: 1, height: 1 });

    // Parse coordinates as integers
    const x1 = parseInt(entity1.gridX, 10) || 0;
    const y1 = parseInt(entity1.gridY, 10) || 0;
    const x2 = parseInt(entity2.gridX, 10) || 0;
    const y2 = parseInt(entity2.gridY, 10) || 0;

    // Entity 1 range
    const minX1 = x1;
    const maxX1 = x1 + (size1.width || 1) - 1;
    const minY1 = y1;
    const maxY1 = y1 + (size1.height || 1) - 1;

    // Entity 2 range
    const minX2 = x2;
    const maxX2 = x2 + (size2.width || 1) - 1;
    const minY2 = y2;
    const maxY2 = y2 + (size2.height || 1) - 1;

    // Calculate unsigned distance on each axis
    // If overlapping on axis, distance is 0
    let distX = 0;
    if (maxX1 < minX2) distX = minX2 - maxX1;
    else if (maxX2 < minX1) distX = minX1 - maxX2;

    let distY = 0;
    if (maxY1 < minY2) distY = minY2 - maxY1;
    else if (maxY2 < minY1) distY = minY1 - maxY2;

    // Chebyshev distance (max of dx, dy)
    const dist = Math.max(distX, distY);
    // console.log(`[CalcDist] ${entity1.name} -> ${entity2.name} = ${dist} (x:${x1}/${maxX1}->${x2}/${maxX2}, y:${y1}/${maxY1}->${y2}/${maxY2})`);
    return dist;

    // Helper to get size occupation if not present on entity
  }

  // Helper to get size occupation if not present on entity
  getSizeSpaceOccupation(size) {
    if (!size) return { width: 1, height: 1 };

    // Handle various size formats from 5e-tools data
    let sizeStr = size;

    // If size is an array (5e-tools format like ["S"] or ["M"]), get the first element
    if (Array.isArray(size)) {
      sizeStr = size[0] || 'M';
    }

    // If size is an object with a size property
    if (typeof size === 'object' && size !== null && !Array.isArray(size)) {
      sizeStr = size.size || size.value || 'M';
      // Handle nested array in object
      if (Array.isArray(sizeStr)) {
        sizeStr = sizeStr[0] || 'M';
      }
    }

    // Now ensure sizeStr is a string before calling toLowerCase
    if (typeof sizeStr !== 'string') {
      console.warn(`[AI] getSizeSpaceOccupation received non-string size:`, size, `- defaulting to Medium`);
      return { width: 1, height: 1 };
    }

    const s = sizeStr.toLowerCase();

    // Handle both full names and abbreviations
    if (s === 'medium' || s === 'm' || s === 'small' || s === 's' || s === 'tiny' || s === 't') {
      return { width: 1, height: 1 };
    }
    if (s === 'large' || s === 'l') return { width: 2, height: 2 };
    if (s === 'huge' || s === 'h') return { width: 3, height: 3 };
    if (s === 'gargantuan' || s === 'g') return { width: 4, height: 4 };

    return { width: 1, height: 1 };
  }

  async performRetreat(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.SUCCESS;

    console.log(`[AI] ${context.actor.name} performs Hit & Run retreat from ${target.name}.`);

    const actionText = generateMonsterActionText(context.actor, { name: 'retreat' }, target);
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: actionText,
        type: 'system',
        timestamp: Date.now()
      }
    });

    const moveSpeed = Math.floor((context.actor.speed?.walk || 30) / 5);

    // Simple retreat: Move directly away from target
    const dx = context.actor.gridX - target.gridX;
    const dy = context.actor.gridY - target.gridY;

    // Check 8 directions, prioritize those that maintain or increase distance
    const candidates = [];
    const currentDist = Math.sqrt(dx * dx + dy * dy);

    const directions = [
      { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
      { x: 1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: -1, y: -1 }
    ];

    // Attempt to move up to speed
    let bestX = context.actor.gridX;
    let bestY = context.actor.gridY;
    let maxDist = currentDist;

    // Simulate simplified movement (1 step at a time)
    // Real pathfinding would be better but this is sufficient for "Flee"
    let currX = context.actor.gridX;
    let currY = context.actor.gridY;

    for (let step = 0; step < moveSpeed; step++) {
      let stepBest = null;
      let stepBestDist = -1;

      for (const dir of directions) {
        const nextX = currX + dir.x;
        const nextY = currY + dir.y;

        if (!this.isValidMove(nextX, nextY, context.actor)) continue;

        const dist = Math.sqrt(Math.pow(nextX - target.gridX, 2) + Math.pow(nextY - target.gridY, 2));
        if (dist > maxDist && dist > stepBestDist) {
          stepBestDist = dist;
          stepBest = { x: nextX, y: nextY };
        }
      }

      if (stepBest) {
        currX = stepBest.x;
        currY = stepBest.y;
        maxDist = stepBestDist;
      } else {
        break; // Blocked
      }
    }

    if (currX !== context.actor.gridX || currY !== context.actor.gridY) {
      await this.moveToken(context.actor, currX, currY);
      return NodeStatus.SUCCESS;
    }

    return NodeStatus.FAILURE;
  }

  /**
   * Check if a position is valid for an actor to move to
   * Checks boundaries AND occupied cells (other living creatures)
   * @param {number} x - Grid X position
   * @param {number} y - Grid Y position  
   * @param {Object} actor - The actor trying to move
   * @returns {boolean} True if the position is valid
   */
  isValidMove(x, y, actor) {
    // Check map boundaries
    const mapWidth = this.gameState.mapDataDimensions?.width || this.gameState.gridConfiguration?.gridColumns || 50;
    const mapHeight = this.gameState.mapDataDimensions?.height || this.gameState.gridConfiguration?.gridRows || 50;

    if (x < 0 || y < 0 || x >= mapWidth || y >= mapHeight) return false;

    // Get actor's size for multi-cell collision checking
    const actorSize = actor?.sizeOccupation || this.getSizeSpaceOccupation(actor?.size);
    const actorWidth = actorSize?.width || 1;
    const actorHeight = actorSize?.height || 1;

    // Check if destination (accounting for actor size) would be out of bounds
    if (x + actorWidth > mapWidth || y + actorHeight > mapHeight) return false;

    // Get all occupied cells (excluding the moving actor)
    const occupiedCells = this.getOccupiedCells(actor?.id);

    // Check if any cell the actor would occupy is already occupied
    for (let dx = 0; dx < actorWidth; dx++) {
      for (let dy = 0; dy < actorHeight; dy++) {
        const cellKey = `${x + dx},${y + dy}`;
        if (occupiedCells.has(cellKey)) {
          return false; // Position is blocked by another creature
        }
      }
    }

    return true;
  }

  async moveToken(actor, x, y) {
    this.dispatch({
      type: 'UPDATE_ENTITY_POSITION',
      payload: { id: actor.id, x, y }
    });
    await this.delay(300);
  }

  calculatePath(start, end) {
    try {
      // Filter out closed but unlocked doors so pathfinder treats them as passable
      const walls = this.gameState.mapWalls || this.gameState.walls || [];
      const passableWalls = walls.filter(wall => {
        const isDoor = wall.door === 1 || wall.door === 2;
        // If it's a closed door, we treat it as passable for pathfinding
        // (unless it's locked, which we assume is not the case for now)
        if (isDoor && (wall.ds === 0 || wall.ds === undefined)) {
          return false; // Remove from walls list
        }
        return true; // Keep regular walls
      });

      // Get grid dimensions from various possible sources
      const gridConfig = this.gameState.gridConfiguration || {};
      const mapWidth = this.gameState.mapDimensions?.width || gridConfig.gridColumns || 50;
      const mapHeight = this.gameState.mapDimensions?.height || gridConfig.gridRows || 50;
      const gridSize = this.gameState.gridSize || gridConfig.gridCellSize || 60;
      const gridOffsetX = this.gameState.gridOffsetX || gridConfig.gridOffsetX || 0;
      const gridOffsetY = this.gameState.gridOffsetY || gridConfig.gridOffsetY || 0;

      return findPath(
        start.gridX, start.gridY,
        end.gridX, end.gridY,
        passableWalls,
        null,
        mapWidth,
        mapHeight,
        gridSize,
        gridOffsetX,
        gridOffsetY,
        this.gameState.mapDataDimensions,
        false,
        null,
        this.gameState.gridConfiguration
      );
    } catch (e) {
      console.warn('Pathfinding failed', e);
      return null;
    }
  }

  isClosedDoor(fromX, fromY, toX, toY) {
    const walls = this.gameState.mapWalls || [];

    for (const wall of walls) {
      // Check if it is a closed door
      const isDoor = wall.door === 1 || wall.door === 2;
      if (isDoor && (wall.ds === 0 || wall.ds === undefined)) {
        // Check if this specific door blocks the movement
        if (wallBlocksMovement(
          wall,
          fromX, fromY, toX, toY,
          this.gameState.gridSize,
          this.gameState.gridOffsetX,
          this.gameState.gridOffsetY,
          this.gameState.mapDataDimensions,
          false, // isFreeGrid (assuming false for now)
          null,  // canvas (not needed unless isFreeGrid)
          this.gameState.gridConfiguration
        )) {
          return wall._id; // Return the door ID
        }
      }
    }
    return null;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Show a turn announcement popup at the start of an enemy's turn
   * Summarizes what the enemy is planning to do
   */
  async showTurnAnnouncement(enemy, perception) {
    const target = perception.closestTarget;

    // Determine what action the enemy will likely take
    let actionSummary = '';
    let actionIcon = '⚔️';
    let flavorText = '';

    // Get attack range to determine if enemy will attack or move
    const attackRange = this.getBestAttackRange(enemy);

    // Determine if goblin will use ranged based on CURRENT distance
    // If adjacent, melee is preferred even if creature has ranged
    const dist = target ? this.calculateDistance(enemy, target) : Infinity;
    const isAdjacent = dist <= 1.5;
    const isRanged = attackRange.type === 'ranged' && !isAdjacent;

    if (target) {
      const canAttack = dist <= attackRange.range;

      // Check enemy HP for retreat behavior
      const enemyHp = enemy.hp ?? enemy.currentHP ?? 0;
      const enemyMaxHp = enemy.maxHp ?? enemy.maxHP ?? 1;
      const hpPercent = enemyHp / enemyMaxHp;

      if (hpPercent < 0.3) {
        // Low HP - might retreat
        actionSummary = `${enemy.name} is wounded and looking for an escape!`;
        actionIcon = '💔';
        flavorText = 'Low HP - May attempt to retreat';
      } else if (canAttack) {
        // In attack range
        if (isRanged) {
          actionSummary = `${enemy.name} takes aim at ${target.name}!`;
          actionIcon = '🏹';
          flavorText = `Ranged attack (${attackRange.range * 5}ft range)`;
        } else {
          // Melee attack
          const attackFlavors = [
            `${enemy.name} lunges at ${target.name}!`,
            `${enemy.name} strikes at ${target.name}!`,
            `${enemy.name} attacks ${target.name}!`,
            `${enemy.name} slashes at ${target.name}!`,
            `${enemy.name} bites at ${target.name}!`
          ];
          actionSummary = attackFlavors[Math.floor(Math.random() * attackFlavors.length)];
          actionIcon = '⚔️';
          flavorText = 'Melee attack';
        }
      } else {
        // Need to move closer
        const moveFlavors = [
          `${enemy.name} advances toward ${target.name}!`,
          `${enemy.name} closes in on ${target.name}!`,
          `${enemy.name} moves to engage ${target.name}!`,
          `${enemy.name} stalks toward ${target.name}!`,
          `${enemy.name} charges toward ${target.name}!`
        ];
        actionSummary = moveFlavors[Math.floor(Math.random() * moveFlavors.length)];
        actionIcon = '🏃';
        flavorText = `Moving closer (${Math.round(dist * 5)}ft away)`;
      }
    } else {
      // No target visible
      actionSummary = `${enemy.name} searches for a target...`;
      actionIcon = '👁️';
      flavorText = 'No targets in sight';
    }

    // Dispatch the turn announcement popup
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: enemy.name,
        actorToken: enemy.portraitPath,
        actionName: `${enemy.name}'s Turn`,
        actionIcon: actionIcon,
        targetName: target?.name || null,
        targetToken: target?.portraitPath || null,
        result: actionSummary,
        effectDescription: flavorText,
        isAIAction: true,
        isTurnAnnouncement: true, // Flag for styling - uses 3 second timer
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    // Wait for the turn announcement popup timer (3 seconds)
    await this.delay(3000);
  }

  /**
   * Get spell data for common offensive spells
   * Returns damage, save info, and description
   */
  getSpellData(spellName, actor) {
    const nameLower = spellName.toLowerCase();

    // Parse save DC and attack bonus from monster's spellcasting block if available
    let spellSaveDC = 17;
    let spellAttackBonus = 9;
    const spellcasting = actor?.template?.spellcasting || actor?.spellcasting;
    if (Array.isArray(spellcasting) && spellcasting[0]) {
      const headers = spellcasting[0].headerEntries || [];
      const headerText = headers.join(' ');
      const dcMatch = headerText.match(/spell save DC\s+(\d+)/i);
      if (dcMatch) spellSaveDC = parseInt(dcMatch[1]);
      const bonusMatch = headerText.match(/[+](\d+)\s+to hit/i);
      if (bonusMatch) spellAttackBonus = parseInt(bonusMatch[1]);
    }

    // Spell database — keyed by lowercase name fragment
    // Each entry: { damage?, type?, attackRoll?, autoHit?, save?, condition?,
    //               isAoE?, aoeRadius?, range?, concentration?, special?, description }
    const spellDatabase = {
      // ── Cantrips ──────────────────────────────────────────────────
      'fire bolt':        { damage: '2d10', type: 'fire',      attackRoll: true, range: 24, description: 'Ranged spell attack' },
      'shocking grasp':   { damage: '2d8',  type: 'lightning', attackRoll: true, range: 1,  description: 'Melee spell attack, advantage vs metal armor' },
      'chill touch':      { damage: '2d8',  type: 'necrotic',  attackRoll: true, range: 12, description: 'Ranged spell attack; target cannot regain HP' },
      'toll the dead':    { damage: '1d12', type: 'necrotic',  save: { ability: 'wis', dc: spellSaveDC }, range: 12, description: '1d12 necrotic (1d8 if target is at full HP), WIS save' },
      'ray of frost':     { damage: '2d8',  type: 'cold',      attackRoll: true, range: 12, description: 'Ranged spell attack; speed reduced by 10ft' },
      'sacred flame':     { damage: '2d8',  type: 'radiant',   save: { ability: 'dex', dc: spellSaveDC }, range: 12, description: 'DEX save or take radiant damage; no cover bonus' },
      // ── 1st Level ─────────────────────────────────────────────────
      'magic missile':    { damage: '3d4+3', type: 'force', autoHit: true, range: 24, description: '3 darts (1d4+1 each), always hits' },
      'inflict wounds':   { damage: '3d10', type: 'necrotic', attackRoll: true, range: 1, description: 'Melee spell attack' },
      'guiding bolt':     { damage: '4d6',  type: 'radiant',  attackRoll: true, range: 24, description: 'Ranged spell attack; next attack vs target has advantage' },
      'thunderwave':      { damage: '2d8',  type: 'thunder',  save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 3, range: 3,  description: '15ft cube, CON save or pushed 10ft' },
      // ── 2nd Level ─────────────────────────────────────────────────
      'shatter':          { damage: '3d8',  type: 'thunder', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 2, range: 12, description: '10ft radius sphere, CON save for half' },
      'scorching ray':    { damage: '6d6',  type: 'fire',    attackRoll: true, range: 24, description: '3 rays (2d6 each), separate ranged spell attacks' },
      'ray of enfeeblement': { save: { ability: 'con', dc: spellSaveDC }, condition: 'weakened', range: 12, concentration: true, description: 'CON save or disadvantage on STR attacks/checks' },
      'blindness/deafness': { save: { ability: 'con', dc: spellSaveDC }, condition: 'blinded', range: 12, description: 'CON save or blinded/deafened (no concentration)' },
      'hold person':      { save: { ability: 'wis', dc: spellSaveDC }, condition: 'paralyzed', range: 12, concentration: true, description: 'WIS save or paralyzed' },
      // ── 3rd Level ─────────────────────────────────────────────────
      'lightning bolt':   { damage: '8d6',  type: 'lightning', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 20, description: '100ft line, DEX save for half' },
      'fireball':         { damage: '8d6',  type: 'fire',      save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 30, description: '20ft radius, DEX save for half' },
      'fear':             { save: { ability: 'wis', dc: spellSaveDC }, condition: 'frightened', isAoE: true, aoeRadius: 6, range: 6, concentration: true, description: '30ft cone, WIS save or frightened' },
      'slow':             { save: { ability: 'wis', dc: spellSaveDC }, condition: 'slowed', isAoE: true, aoeRadius: 4, range: 24, concentration: true, description: 'Up to 6 creatures, WIS save or slowed' },
      'bestow curse':     { save: { ability: 'wis', dc: spellSaveDC }, condition: 'cursed', range: 1, concentration: true, description: 'Melee spell, WIS save or cursed (various effects)' },
      'animate dead':     { special: 'utility', description: 'Animate up to 3 corpses as undead servants' },
      'vampiric touch':   { damage: '3d6',  type: 'necrotic', attackRoll: true, range: 1, concentration: true, description: 'Melee spell attack; regain HP equal to half damage dealt' },
      // ── 4th Level ─────────────────────────────────────────────────
      'blight':           { damage: '8d8',  type: 'necrotic', save: { ability: 'con', dc: spellSaveDC }, range: 9, description: 'CON save for half; plants auto-fail' },
      'ice storm':        { damage: '4d6+2d8', type: 'cold',  save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 24, description: '20ft radius, DEX save for half (cold+bludgeoning)' },
      'banishment':       { save: { ability: 'cha', dc: spellSaveDC }, condition: 'banished', range: 12, concentration: true, description: 'CHA save or banished' },
      'polymorph':        { save: { ability: 'wis', dc: spellSaveDC }, condition: 'polymorphed', range: 12, concentration: true, description: 'WIS save or transformed into beast' },
      'confusion':        { save: { ability: 'wis', dc: spellSaveDC }, condition: 'confused', isAoE: true, aoeRadius: 2, range: 18, concentration: true, description: '10ft radius, WIS save or confused (random action each turn)' },
      'web':              { save: { ability: 'dex', dc: spellSaveDC }, condition: 'restrained', isAoE: true, aoeRadius: 4, range: 12, concentration: true, description: '20ft cube, DEX save or restrained' },
      // ── 5th Level ─────────────────────────────────────────────────
      'cone of cold':     { damage: '8d8',  type: 'cold',   save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 6, range: 12, description: '60ft cone, CON save for half' },
      'hold monster':     { save: { ability: 'wis', dc: spellSaveDC }, condition: 'paralyzed', range: 12, concentration: true, description: 'WIS save or paralyzed (any creature)' },
      'cloudkill':        { damage: '5d8',  type: 'poison', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 24, concentration: true, description: '20ft radius sphere, CON save or 5d8 poison' },
      'dominate person':  { save: { ability: 'wis', dc: spellSaveDC }, condition: 'dominated', range: 12, concentration: true, description: 'WIS save or charmed and controlled' },
      // ── 6th Level ─────────────────────────────────────────────────
      'circle of death':  { damage: '8d6',  type: 'necrotic', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 12, range: 24, description: '60ft radius sphere, CON save for half' },
      'chain lightning':  { damage: '10d8', type: 'lightning', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 6, range: 30, description: 'Up to 4 targets, DEX save for half' },
      'flesh to stone':   { save: { ability: 'con', dc: spellSaveDC }, condition: 'restrained', range: 12, concentration: true, description: 'CON save or restrained; 3 consecutive fails = petrified' },
      'create undead':    { special: 'utility', description: 'Create powerful undead (ghoul, shadow, wight, or wraith)' },
      // ── 7th Level ─────────────────────────────────────────────────
      'finger of death':  { damage: '7d8+30', type: 'necrotic', save: { ability: 'con', dc: spellSaveDC }, range: 12, description: 'CON save for half; if killed, rises as zombie' },
      'dominate monster': { save: { ability: 'wis', dc: spellSaveDC }, condition: 'dominated', range: 12, concentration: true, description: 'WIS save or charmed and controlled (any creature)' },
      'prismatic spray':  { damage: '10d6', type: 'fire',    save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 6, range: 12, description: 'Random effect cone, DEX save' },
      // ── 8th Level ─────────────────────────────────────────────────
      'power word stun':  { save: { ability: 'con', dc: spellSaveDC }, condition: 'stunned', range: 12, description: 'No save initially if target ≤150 HP; CON save each turn to end' },
      'sunburst':         { damage: '12d6', type: 'radiant', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 12, range: 30, description: '60ft radius, CON save or blinded' },
      // ── 9th Level ─────────────────────────────────────────────────
      'power word kill':  { damage: '999',  type: 'necrotic', range: 12, autoHit: true, description: 'Instantly kills target with ≤100 HP (no save)' },
      'meteor swarm':     { damage: '20d6+20d6', type: 'fire', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 8, range: 200, description: '40ft radius spheres, DEX save for half (fire+bludgeoning)' },
      'wish':             { special: 'utility', description: 'Alter reality — can duplicate any spell 8th level or lower' },
      // ── Buff / Utility / Reaction ──────────────────────────────────
      'globe of invulnerability': { special: 'buff', description: 'Immune to spells 5th level or lower' },
      'wall of force':    { special: 'wall', description: 'Create invisible impenetrable wall' },
      'wall of fire':     { damage: '5d8', type: 'fire', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 24, concentration: true, description: '60ft wall, DEX save or 5d8 fire damage' },
      'hypnotic pattern': { save: { ability: 'wis', dc: spellSaveDC }, condition: 'incapacitated', isAoE: true, aoeRadius: 6, range: 24, concentration: true, description: '30ft cube, WIS save or incapacitated' },
      'hypnotic':         { save: { ability: 'wis', dc: spellSaveDC }, condition: 'incapacitated', isAoE: true, aoeRadius: 6, range: 24, concentration: true, description: '30ft cube, WIS save or incapacitated' },
      'counterspell':     { special: 'reaction', description: 'Counter a spell being cast' },
      'misty step':       { special: 'teleport', range: 6,  description: 'Bonus action teleport 30ft' },
      'teleport':         { special: 'teleport',             description: 'Teleport to known location' },
      'time stop':        { special: 'time_stop',            description: 'Take 1d4+1 extra turns' },
      'mirror image':     { special: 'buff',                 description: '3 illusory duplicates (disadvantage to attackers)' },
      'fly':              { special: 'buff',                 description: 'Gain flying speed 60ft' },
      'mage armor':       { special: 'buff',                 description: 'AC becomes 13 + DEX modifier' },
      'shield':           { special: 'reaction',             description: '+5 AC until start of next turn (reaction)' },
      'detect magic':     { special: 'utility',              description: 'Sense magic within 30ft' },
      'identify':         { special: 'utility',              description: 'Learn properties of magic item' },
      'detect thoughts':  { special: 'utility',              description: 'Read surface thoughts of nearby creatures' },
      'scrying':          { special: 'utility',              description: 'Spy on a creature through a magic sensor' },
      'symbol':           { special: 'utility',              description: 'Inscribe harmful rune that triggers on a condition' },
      'disintegrate':     { damage: '10d6+40', type: 'force', attackRoll: true, range: 12, description: 'Ranged spell attack; target disintegrates at 0 HP' },
      // ── Cantrips (additional) ────────────────────────────────
      'eldritch blast':   { damage: '2d10', type: 'force',    attackRoll: true, range: 24, description: 'Ranged spell attack — force beam' },
      'acid splash':      { damage: '1d6',  type: 'acid',     save: { ability: 'dex', dc: spellSaveDC }, range: 12, description: 'DEX save or acid damage (hits two adjacent creatures)' },
      'poison spray':     { damage: '1d12', type: 'poison',   save: { ability: 'con', dc: spellSaveDC }, range: 2,  description: 'CON save or poison damage' },
      'vicious mockery':  { damage: '1d4',  type: 'psychic',  save: { ability: 'wis', dc: spellSaveDC }, range: 12, description: 'WIS save or psychic damage + disadvantage on next attack' },
      'thunderclap':      { damage: '1d6',  type: 'thunder',  save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 1, range: 1, description: '5ft radius CON save or thunder damage' },
      // ── 1st Level (additional) ────────────────────────────────
      'sleep':            { save: null, condition: 'unconscious', isAoE: true, aoeRadius: 4, range: 18, autoHit: true, special: 'sleep', description: 'Incapacitates lowest-HP creatures up to 5d8 total HP' },
      'charm person':     { save: { ability: 'wis', dc: spellSaveDC }, condition: 'charmed', range: 12, description: 'WIS save or charmed (advantage on CHA checks against target)' },
      'entangle':         { save: { ability: 'str', dc: spellSaveDC }, condition: 'restrained', isAoE: true, aoeRadius: 4, range: 18, concentration: true, description: '20ft square, STR save or restrained; difficult terrain' },
      'hex':              { damage: '1d6', type: 'necrotic', attackRoll: false, autoHit: true, range: 18, concentration: true, special: 'buff', description: 'Bonus action: curse target, add 1d6 necrotic per hit + disadvantage on one ability' },
      'arms of hadar':    { damage: '2d6', type: 'necrotic', save: { ability: 'str', dc: spellSaveDC }, isAoE: true, aoeRadius: 2, range: 2, description: '10ft radius STR save or necrotic damage + cannot take reactions' },
      'faerie fire':      { save: { ability: 'dex', dc: spellSaveDC }, condition: 'visible', isAoE: true, aoeRadius: 4, range: 12, concentration: true, description: '20ft cube DEX save or outlined in light (attacks have advantage)' },
      // ── 2nd Level (additional) ────────────────────────────────
      'darkness':         { special: 'buff', range: 12, concentration: true, description: '15ft radius magical darkness — blocks vision' },
      'crown of madness': { save: { ability: 'wis', dc: spellSaveDC }, condition: 'maddened', range: 24, concentration: true, description: 'WIS save or controlled — must attack nearest creature' },
      'suggestion':       { save: { ability: 'wis', dc: spellSaveDC }, condition: 'charmed', range: 9, concentration: true, description: 'WIS save or follows reasonable suggestion (1 creature)' },
      'acid arrow':       { damage: '4d4', type: 'acid', attackRoll: true, range: 18, description: 'Ranged spell attack; additional 2d4 acid at end of next turn on hit' },
      'spiritual weapon': { damage: '1d8', type: 'force', attackRoll: true, range: 12, special: 'bonus_summon', description: 'Bonus action: floating weapon makes melee spell attack, lasts 1 min' },
      'moonbeam':         { damage: '2d10', type: 'radiant', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 1, range: 24, concentration: true, description: '5ft cylinder, CON save or radiant; shapechangers have disadvantage' },
      // ── 3rd Level (additional) ────────────────────────────────
      'call lightning':   { damage: '3d10', type: 'lightning', save: { ability: 'dex', dc: spellSaveDC }, range: 18, concentration: true, description: 'Storm cloud — call bolt (3d10 lightning, DEX save) as action each turn' },
      'spirit guardians': { damage: '3d8', type: 'radiant', save: { ability: 'wis', dc: spellSaveDC }, isAoE: true, aoeRadius: 3, range: 3, concentration: true, description: '15ft radius aura, WIS save for half; difficult terrain for enemies' },
      'dispel magic':     { special: 'utility', range: 18, description: 'End one magical effect (automatic for spells 3rd level or lower)' },
      'thunder step':     { damage: '3d10', type: 'thunder', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 1, range: 18, description: 'Teleport up to 90ft, CON save or thunder damage at origin' },
      'hunger of hadar':  { damage: '2d6', type: 'cold', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 24, concentration: true, description: '20ft radius darkness void — cold damage, DEX save or acid at turn end' },
      // ── 4th Level (additional) ────────────────────────────────
      'dimension door':   { special: 'teleport', range: 100, description: 'Teleport up to 500ft to known location (can bring one willing creature)' },
      'charm monster':    { save: { ability: 'wis', dc: spellSaveDC }, condition: 'charmed', range: 9, concentration: true, description: 'WIS save or charmed (any creature)' },
      // ── 5th Level (additional) ────────────────────────────────
      'mass suggestion':  { save: { ability: 'wis', dc: spellSaveDC }, condition: 'charmed', isAoE: true, aoeRadius: 12, range: 18, description: 'Up to 12 creatures, WIS save or follows suggestion for 24h' },
      // ── 6th Level (additional) ────────────────────────────────
      'eyebite':          { save: { ability: 'wis', dc: spellSaveDC }, condition: 'frightened', range: 6, concentration: true, description: 'One creature per turn: WIS save or asleep/frightened/nauseated' },
      // ── 7th Level (additional) ────────────────────────────────
      'plane shift':      { special: 'utility', range: 1, description: 'Transport up to 8 creatures to another plane (melee spell attack)' },
      // ── Cantrips (additional 2) ───────────────────────────────
      'produce flame':    { damage: '1d8',  type: 'fire',      attackRoll: true, range: 6, description: 'Ranged spell attack or melee touch — fire damage' },
      // ── 1st Level (additional 2) ──────────────────────────────
      'witch bolt':       { damage: '1d12', type: 'lightning', attackRoll: true, range: 6, concentration: true, description: 'Ranged spell attack; on hit, deal 1d12 lightning each turn as action (concentration)' },
      // ── 2nd Level (additional 2) ──────────────────────────────
      'flaming sphere':   { damage: '2d6',  type: 'fire',      save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 1, range: 12, concentration: true, description: '5ft sphere — DEX save or 2d6 fire; can be rammed as bonus action' },
      'levitate':         { save: { ability: 'con', dc: spellSaveDC }, condition: 'levitated', range: 12, concentration: true, description: 'CON save or rise 20ft and be unable to move horizontally (removes from melee)' },
      'silence':          { special: 'zone', isAoE: true, aoeRadius: 4, range: 24, concentration: true, description: '20ft radius sphere — no sound, spells with verbal components cannot be cast' },
      // ── 3rd Level (additional 2) ──────────────────────────────
      'stinking cloud':   { save: { ability: 'con', dc: spellSaveDC }, condition: 'poisoned', isAoE: true, aoeRadius: 4, range: 18, concentration: true, description: '20ft radius cloud — CON save or poisoned (loses action)' },
      'sleet storm':      { save: { ability: 'dex', dc: spellSaveDC }, condition: 'prone', isAoE: true, aoeRadius: 4, range: 30, concentration: true, description: '40ft cylinder — difficult terrain, DEX save or prone; CON save to concentrate' },
      // ── 4th Level (additional 2) ──────────────────────────────
      'flame strike':     { damage: '4d6+4d6', type: 'fire', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 1, range: 12, description: '10ft radius pillar — DEX save for half (fire + radiant)' },
      'bless':            { special: 'buff', range: 6, concentration: true, description: 'Up to 3 allies add 1d4 to attack rolls and saving throws (concentration)' },
      'haste':            { special: 'buff', range: 6, concentration: true, description: 'One creature doubles speed, gains +2 AC, advantage on DEX saves, and one extra action (concentration)' },
      'stoneskin':        { special: 'buff', range: 1, concentration: true, description: 'Target gains resistance to nonmagical bludgeoning, piercing, slashing damage (concentration)' },
      'greater invisibility': { special: 'buff', range: 1, concentration: true, description: 'Target turns invisible; attacks against them have disadvantage, their attacks have advantage (concentration)' },
      'fire shield':      { special: 'buff', range: 0, description: 'Warm/chill aura — melee attackers take 2d8 fire or cold damage; resistance to the opposite type' },
      // ── 5th Level (additional 2) ──────────────────────────────
      'insect plague':    { damage: '4d10', type: 'piercing', save: { ability: 'con', dc: spellSaveDC }, isAoE: true, aoeRadius: 4, range: 18, concentration: true, description: '20ft radius sphere of biting locusts — CON save for half; difficult terrain' },
      // ── 6th Level (additional 2) ──────────────────────────────
      'blade barrier':    { damage: '6d10', type: 'slashing', save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 6, range: 18, concentration: true, description: '100ft wall of whirling blades — DEX save or 6d10 slashing' },
      // ── 7th Level (additional 2) ──────────────────────────────
      'fire storm':       { damage: '7d10', type: 'fire',     save: { ability: 'dex', dc: spellSaveDC }, isAoE: true, aoeRadius: 8, range: 30, description: 'Ten 10ft cubes of fire — DEX save for half; plants auto-fail' },
      // ── 8th Level (additional) ────────────────────────────────
      'feeblemind':       { save: { ability: 'int', dc: spellSaveDC }, condition: 'feebleminded', range: 30, description: 'INT save or INT+CHA become 1; cannot cast spells or communicate coherently' },
      // ── 1st Level (visibility/zone) ───────────────────────────
      'fog cloud':        { special: 'zone', isAoE: true, aoeRadius: 4, range: 24, concentration: true, description: '20ft radius sphere of fog — heavily obscured, attacks have disadvantage' },
    };

    // Find matching spell (partial name match)
    for (const [key, data] of Object.entries(spellDatabase)) {
      if (nameLower.includes(key)) {
        return { name: spellName, ...data, attackBonus: spellAttackBonus };
      }
    }

    // Default for unknown spells: treat as a moderate save-based damage spell
    return {
      name: spellName,
      damage: '4d6',
      type: 'force',
      save: { ability: 'dex', dc: spellSaveDC },
      description: 'Magical effect',
      attackBonus: spellAttackBonus
    };
  }

  /**
   * Get available spell slots for a monster caster
   * @param {Object} actor - The monster entity
   * @returns {Object} Map of spell level -> available slots
   */
  getAvailableSpellSlots(actor) {
    // Check if monster has current slots tracked
    if (actor.currentSpellSlots) {
      return { ...actor.currentSpellSlots };
    }

    // Parse from spellcasting property if not tracked yet
    const spellSlots = {};
    const spellcasting = actor.template?.spellcasting || actor.spellcasting;
    if (spellcasting && Array.isArray(spellcasting)) {
      for (const entry of spellcasting) {
        if (entry.spells) {
          for (const [lvl, data] of Object.entries(entry.spells)) {
            const slotLevel = parseInt(lvl);
            if (slotLevel > 0 && data.slots) {
              spellSlots[slotLevel] = data.slots;
            }
          }
        }
      }
    }

    return spellSlots;
  }

  /**
   * Check if a monster has available spell slots for a given spell level
   * @param {Object} actor - The monster entity
   * @param {number} level - The spell level
   * @returns {boolean} True if a slot is available
   */
  hasAvailableSpellSlot(actor, level) {
    if (level === 0) return true; // Cantrips are always available

    const slots = this.getAvailableSpellSlots(actor);
    return (slots[level] || 0) > 0;
  }

  /**
   * Use a spell slot for a monster
   * @param {Object} actor - The monster entity
   * @param {number} level - The spell level
   */
  useSpellSlot(actor, level) {
    if (level === 0) return; // Cantrips don't use slots

    this.dispatch({
      type: 'USE_MONSTER_SPELL_SLOT',
      payload: {
        monsterId: actor.id,
        level: level
      }
    });

    console.log(`[AI Spell] ${actor.name} uses a level ${level} spell slot`);
  }

  /**
   * Execute a spell's actual effects (damage, conditions, etc.)
   */
  async executeSpellEffect(actor, spellData, targets, context) {
    console.log(`[AI Spell] Executing ${spellData.name} against ${targets.length} target(s)`);

    // Use a spell slot if this isn't a cantrip
    const spellLevel = spellData.level || 0;
    if (spellLevel > 0) {
      this.useSpellSlot(actor, spellLevel);
    }

    // Handle special spells (buffs, utility, etc.)
    if (spellData.special) {
      switch (spellData.special) {
        case 'time_stop':
          // Time Stop: Show dramatic effect
          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `**${actor.name}** stops time! They take additional actions while others are frozen.`,
              type: 'combat',
              timestamp: Date.now()
            }
          });
          // In a real implementation, this would grant extra turns
          return;
        case 'zone':
          // Zone control spells (Fog Cloud, Silence) — announce and apply to all targets in range
          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `**${actor.name}** casts **${spellData.name}**! ${spellData.description}`,
              type: 'combat',
              timestamp: Date.now()
            }
          });
          this.dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              text: `${actor.name} conjures ${spellData.name}!`,
              position: actor.position,
              type: 'spell'
            }
          });
          // Apply condition to all targets in the zone (e.g. silenced, blinded)
          if (spellData.condition) {
            for (const target of targets) {
              if (!this.isConditionImmune(target, spellData.condition)) {
                this.dispatch({ type: 'ADD_CONDITION', payload: { entityId: target.id, condition: spellData.condition } });
              } else {
                console.log(`[AI] ${target.name} is immune to ${spellData.condition}, skipping condition`);
              }
            }
          }
          return;
        case 'buff':
        case 'utility':
        case 'reaction':
          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `**${actor.name}** uses **${spellData.name}**: ${spellData.description}`,
              type: 'combat',
              timestamp: Date.now()
            }
          });
          this.dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              text: `${actor.name} casts ${spellData.name}!`,
              position: actor.position,
              type: 'buff'
            }
          });
          return;
        default:
          break;
      }
    }

    // Handle damage spells
    if (spellData.damage) {
      for (const target of targets) {
        let damage = 0;
        let damageRoll = null;

        // Roll attack or process save
        if (spellData.attackRoll) {
          // Spell attack roll
          const attackRoll = rollDice('1d20');
          const totalAttack = attackRoll.total + (spellData.attackBonus || 0);
          const targetAC = getEffectiveArmorClass(target, this.gameState);

          if (totalAttack >= targetAC || attackRoll.total === 20) {
            // Hit!
            damageRoll = rollDice(spellData.damage);
            damage = damageRoll.total;

            // Crit on nat 20
            if (attackRoll.total === 20) {
              const critDamage = rollDice(spellData.damage);
              damage += critDamage.total;
            }

            console.log(`[AI Spell] Attack roll ${totalAttack} vs AC ${targetAC}: HIT for ${damage} ${spellData.type} damage`);
          } else {
            console.log(`[AI Spell] Attack roll ${totalAttack} vs AC ${targetAC}: MISS`);
            continue;
          }
        } else if (spellData.autoHit) {
          // Auto-hit (Magic Missile)
          damageRoll = rollDice(spellData.damage);
          damage = damageRoll.total;
          console.log(`[AI Spell] Auto-hit for ${damage} ${spellData.type} damage`);
        } else if (spellData.save) {
          // Saving throw
          damageRoll = rollDice(spellData.damage);
          const fullDamage = damageRoll.total;

          // Roll save for target
          const saveBonus = this.getTargetSaveBonus(target, spellData.save.ability);
          const saveRoll = rollDice('1d20');
          const totalSave = saveRoll.total + saveBonus;

          if (totalSave >= spellData.save.dc) {
            // Saved - half damage for most spells
            damage = Math.floor(fullDamage / 2);
            console.log(`[AI Spell] ${target.name} saves (${totalSave} vs DC ${spellData.save.dc}): ${damage} ${spellData.type} damage (half)`);
          } else {
            // Failed save - full damage
            damage = fullDamage;
            console.log(`[AI Spell] ${target.name} fails save (${totalSave} vs DC ${spellData.save.dc}): ${damage} ${spellData.type} damage`);

            // Apply condition if any
            if (spellData.condition && !this.isConditionImmune(target, spellData.condition)) {
              this.dispatch({
                type: 'ADD_CONDITION',
                payload: { entityId: target.id, condition: spellData.condition }
              });
            } else if (spellData.condition) {
              console.log(`[AI] ${target.name} is immune to ${spellData.condition}, skipping condition`);
            }
          }
        }

        // Apply damage using UPDATE_HP (same pattern as WeaponSystem)
        if (damage > 0) {
          const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
          const newHp = Math.max(0, currentHp - damage);

          this.dispatch({
            type: 'UPDATE_HP',
            payload: {
              entityId: target.id,
              newHp: newHp,
              damage: damage,
              isPlayer: target.isPlayer || false,
              attackerId: actor.id,
              damageType: spellData.type || 'force',
              isSpellAttack: true,
              spellName: spellData.name
            }
          });

          // Determine result type for narration
          const isSaveSpell = !!spellData.save && !spellData.attackRoll;
          const savedHalf = isSaveSpell && damage < rollDice(spellData.damage).total;
          const resultType = spellData.attackRoll ? 'hit' : (savedHalf ? 'save_pass' : 'save_fail');
          const narration = generateSpellNarration(actor, target, spellData.name, damage, resultType);

          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `${narration} *(${spellData.type} — ${spellData.save ? `DC ${spellData.save.dc}` : `+${spellData.attackBonus || 0} to hit`})*`,
              type: 'combat',
              timestamp: Date.now()
            }
          });

          this.dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              actorName: actor.name,
              actorToken: actor.portraitPath,
              actionName: spellData.name,
              actionIcon: '✨',
              targetName: target.name,
              targetToken: target.portraitPath,
              result: narration,
              damage: damage,
              damageType: spellData.type || 'force',
              isAIAction: true,
              requireConfirmation: false,
              timestamp: Date.now()
            }
          });
        }
      }
    }

    // Handle condition-only spells (Hold Person, Banishment, Web, etc.)
    if (spellData.condition && !spellData.damage) {
      for (const target of targets) {
        const saveBonus = this.getTargetSaveBonus(target, spellData.save.ability);
        const saveRoll = rollDice('1d20');
        const totalSave = saveRoll.total + saveBonus;

        if (totalSave < spellData.save.dc) {
          if (!this.isConditionImmune(target, spellData.condition)) {
            this.dispatch({
              type: 'ADD_CONDITION',
              payload: { entityId: target.id, condition: spellData.condition }
            });
          } else {
            console.log(`[AI] ${target.name} is immune to ${spellData.condition}, skipping condition`);
          }

          const failText = generateSpellNarration(actor, target, spellData.name, 0, 'condition_fail');
          const content = `${failText} ${target.name} is **${spellData.condition}**! (Save: ${totalSave} vs DC ${spellData.save.dc})`;

          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: { sender: 'System', content, type: 'combat', timestamp: Date.now() }
          });

          this.dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              actorName: actor.name,
              actorToken: actor.portraitPath,
              actionName: spellData.name,
              actionIcon: '✨',
              targetName: target.name,
              targetToken: target.portraitPath,
              result: failText,
              effectDescription: `${target.name} is ${spellData.condition}`,
              isAIAction: true,
              requireConfirmation: false,
              timestamp: Date.now()
            }
          });
        } else {
          const resistText = generateSpellNarration(actor, target, spellData.name, 0, 'condition_pass');
          const content = `${resistText} (Save: ${totalSave} vs DC ${spellData.save.dc})`;

          this.dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: { sender: 'System', content, type: 'combat', timestamp: Date.now() }
          });
        }
      }
    }

    // Track concentration spells — if the caster loses concentration (takes damage),
    // the concentration check is triggered by the UPDATE_HP handler in combatCoreReducer.
    if (spellData.concentration) {
      this.dispatch({
        type: 'START_CONCENTRATION',
        payload: {
          characterId: actor.id,   // reducer keys by characterId regardless of player/monster
          spellName: spellData.name,
          spellId: spellData.name.toLowerCase().replace(/\s+/g, '_'),
          duration: 'concentration'
        }
      });
      console.log(`[AI Spell] ${actor.name} is now concentrating on ${spellData.name}`);
    }
  }

  // NOTE: This method should be called from the game state reducer (combatCoreReducer)
  // whenever UPDATE_HP is dispatched for a monster that is concentrating on a spell.
  // The reducer can detect concentration via actor.concentration?.spellName.
  /**
   * Check if a concentrating monster loses concentration after taking damage.
   * DC = max(10, Math.floor(damage / 2)). CON save or concentration ends.
   */
  checkConcentrationOnDamage(actor, damage) {
    const concentratingOn = actor.concentratingOn || actor.concentration?.spellName;
    if (!concentratingOn) return; // Not concentrating

    const dc = Math.max(10, Math.floor(damage / 2));
    const conSaveBonus = this.getTargetSaveBonus(actor, 'con');
    const roll = rollDice('1d20');
    const total = roll.total + conSaveBonus;

    if (total < dc) {
      // Concentration broken
      this.dispatch({
        type: 'END_CONCENTRATION',
        payload: { characterId: actor.id }
      });
      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `**${actor.name}** loses concentration on **${concentratingOn}**! (CON save: ${total} vs DC ${dc})`,
          type: 'combat',
          timestamp: Date.now()
        }
      });
      console.log(`[AI] ${actor.name} loses concentration on ${concentratingOn} (save ${total} vs DC ${dc})`);
    } else {
      console.log(`[AI] ${actor.name} maintains concentration on ${concentratingOn} (save ${total} vs DC ${dc})`);
    }
  }

  /**
   * Get a target's saving throw bonus for a given ability
   */
  getTargetSaveBonus(target, ability) {
    const abilityMap = {
      'str': 'strength', 'dex': 'dexterity', 'con': 'constitution',
      'int': 'intelligence', 'wis': 'wisdom', 'cha': 'charisma'
    };

    const fullAbility = abilityMap[ability] || ability;

    // Check for save proficiency
    const saves = target.savingThrows || target.saves || {};
    if (saves[ability] !== undefined) return saves[ability];
    if (saves[fullAbility] !== undefined) return saves[fullAbility];

    // Calculate from ability score
    const abilities = target.abilities || target.abilityScores || {};
    let score = abilities[ability] || abilities[fullAbility] || 10;
    if (typeof score === 'object') score = score.score || score.value || 10;

    return Math.floor((score - 10) / 2);
  }

  // ─── LEGENDARY ACTIONS ────────────────────────────────────────────────────

  /**
   * Parse the legendary action point cost from an action's entry text.
   * "(Costs 2 Actions)" → 2.  Default is 1.
   */
  parseLegendaryActionCost(action) {
    const text = (action.entries || action.entry || []).join(' ');
    const match = text.match(/\(costs?\s+(\d+)\s+actions?\)/i);
    return match ? parseInt(match[1]) : 1;
  }

  /**
   * Choose the best legendary action for a monster to use after another creature's turn.
   * Returns { action, pointCost } or null if nothing suitable / not enough points.
   */
  chooseBestLegendaryAction(monster, gameState) {
    const legendaryActions = monster.legendaryActions || monster.template?.legendaryActions || [];
    if (legendaryActions.length === 0) return null;

    const pointsAvailable = monster.legendaryActionPointsRemaining ?? 0;
    if (pointsAvailable <= 0) return null;

    // Find visible targets (reuse updatePerception logic)
    const enemies = monster.isPlayer
      ? (gameState.enemies || [])
      : (gameState.characters || []);
    const liveTargets = enemies.filter(e => (e.hp ?? e.hitPoints?.current ?? 0) > 0);
    if (liveTargets.length === 0) return null;

    const closestTarget = liveTargets.reduce((best, e) => {
      const d = Math.max(Math.abs(e.gridX - monster.gridX), Math.abs(e.gridY - monster.gridY));
      const bd = Math.max(Math.abs(best.gridX - monster.gridX), Math.abs(best.gridY - monster.gridY));
      return d < bd ? e : best;
    });

    let bestOption = null;
    let bestScore = -1;

    for (const la of legendaryActions) {
      const cost = this.parseLegendaryActionCost(la);
      if (cost > pointsAvailable) continue;

      const name = (la.name || '').toLowerCase();
      let score = 1;

      // Prefer damage-dealing actions and cantrips over passive ones
      if (name.includes('attack') || name.includes('strike') || name.includes('bite') ||
          name.includes('claw') || name.includes('tail') || name.includes('slash')) {
        score = 10;
      } else if (name.includes('cantrip') || name.includes('bolt') || name.includes('ray') ||
                 name.includes('blast')) {
        score = 8;
      } else if (name.includes('detect') || name.includes('cast')) {
        score = 5;
      }

      // Lower cost is better when scores are equal (save points)
      score -= cost * 0.5;

      if (score > bestScore) {
        bestScore = score;
        bestOption = { action: la, pointCost: cost, target: closestTarget };
      }
    }

    return bestOption;
  }

  /**
   * Execute a single legendary action for a monster.
   * Dispatches point spend, shows popup, then resolves the action effect.
   */
  async executeLegendaryAction(monster, gameState) {
    const choice = this.chooseBestLegendaryAction(monster, gameState);
    if (!choice) return;

    const { action, pointCost, target } = choice;
    console.log(`[AI Legendary] ${monster.name} uses legendary action: ${action.name} (costs ${pointCost})`);

    // Spend the points immediately
    this.dispatch({
      type: 'USE_LEGENDARY_ACTION_POINTS',
      payload: { monsterId: monster.id, pointsSpent: pointCost }
    });

    // Announce the legendary action
    const legendaryText = generateMonsterActionText(monster, { name: 'legendary_action' }, target, action.name);

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `⚡ ${legendaryText} — **${action.name}**!`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: monster.name,
        actorToken: monster.portraitPath,
        actionName: action.name,
        actionIcon: '⚡',
        targetName: target?.name || 'enemy',
        targetToken: target?.portraitPath,
        result: legendaryText,
        effectDescription: `Legendary Action (${pointCost} point${pointCost > 1 ? 's' : ''})`,
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    await this.delay(1500);

    // Try to parse and execute the action as a standard attack/spell
    if (target) {
      const parsedAction = ActionParser.parseAction(action, monster);
      if (parsedAction.save && !parsedAction.attackBonus) {
        await this.executeMonsterAction(monster, parsedAction, target);
      } else if (parsedAction.attackBonus || parsedAction.damage) {
        await this.weaponSystem.executeAttack(monster, parsedAction, target, { attackModifiers: {} });
      } else {
        // Fallback: show description text
        const entryText = (action.entries || []).join(' ');
        this.dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: monster.name,
            content: entryText || action.name,
            type: 'combat',
            timestamp: Date.now()
          }
        });
      }
    }

    await this.delay(800);
  }

  // ─── REACTIONS ────────────────────────────────────────────────────────────

  /**
   * Check all monsters for a valid reaction to the given attack/damage event.
   * Called by useAIOrchestrator whenever pendingReactionCheck is set.
   * event = { attackerId, targetId, damageDealt, damageType, isSpellAttack, spellName }
   */
  async checkAndExecuteMonsterReactions(event, gameState) {
    const { attackerId, targetId, damageDealt, isSpellAttack, spellName } = event;
    const enemies = gameState.enemies || [];
    const usedReactions = gameState.usedReactionsThisRound || {};

    for (const monster of enemies) {
      // Skip if already used reaction this round
      if (usedReactions[monster.id]) continue;
      // Skip dead monsters
      if ((monster.hp ?? monster.hitPoints?.current ?? 0) <= 0) continue;
      // Monsters only react to being the one attacked, or to seeing a spell cast
      const isTarget = monster.id === targetId;
      const reactions = monster.reactions || monster.template?.reactions || [];
      if (reactions.length === 0) continue;

      for (const reaction of reactions) {
        const rName = (reaction.name || '').toLowerCase();
        const rText = (reaction.entries || reaction.entry || []).join(' ').toLowerCase();

        // Parry: monster is the target of a melee attack
        if ((rName.includes('parry') || rText.includes('parry')) && isTarget) {
          await this.executeReactionParry(monster, reaction, event, gameState);
          break;
        }

        // Hellish Rebuke / damage response: monster is the target and took damage
        if ((rName.includes('hellish rebuke') || rText.includes('rebuke') ||
             rName.includes('retribution') || rText.includes('in response to being damaged')) &&
            isTarget && damageDealt > 0) {
          await this.executeReactionHellishRebuke(monster, reaction, event, gameState);
          break;
        }

        // Counterspell: monster sees a spell being cast nearby (within 18 squares / 90ft)
        if ((rName.includes('counterspell') || rText.includes('counter') ||
             rName.includes('spell absorption')) && isSpellAttack) {
          const attacker = gameState.characters?.find(c => c.id === attackerId) ||
                           gameState.enemies?.find(e => e.id === attackerId);
          if (attacker) {
            const dist = Math.max(
              Math.abs(attacker.gridX - monster.gridX),
              Math.abs(attacker.gridY - monster.gridY)
            );
            if (dist <= 18) {
              await this.executeReactionCounterspell(monster, reaction, event, gameState);
              break;
            }
          }
        }

        // Shield: monster is the target of an attack (generic defensive reaction)
        if ((rName.includes('shield') || rText.includes('+5 to ac') || rText.includes('shield')) && isTarget) {
          await this.executeReactionShield(monster, reaction, event, gameState);
          break;
        }
      }
    }
  }

  /** Reaction: Parry — monster adds its proficiency bonus to its AC against one hit */
  async executeReactionParry(monster, reaction, event, gameState) {
    this.dispatch({
      type: 'USE_MONSTER_REACTION',
      payload: { entityId: monster.id }
    });

    const profBonus = monster.proficiencyBonus ?? monster.template?.proficiencyBonus ?? 2;
    console.log(`[AI Reaction] ${monster.name} uses Parry (+${profBonus} AC vs this attack)`);

    const parryText = generateMonsterActionText(monster, { name: 'reaction_parry' }, null);

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `🛡️ ${parryText} (+${profBonus} AC against this attack)`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: monster.name,
        actorToken: monster.portraitPath,
        actionName: 'Parry',
        actionIcon: '🛡️',
        result: parryText,
        effectDescription: `+${profBonus} AC against this attack`,
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    // Apply a temporary AC bonus as an active effect (lasts until start of monster's next turn)
    this.dispatch({
      type: 'ADD_ACTIVE_EFFECT',
      payload: {
        entityId: monster.id,
        effect: {
          id: `parry_${monster.id}_${Date.now()}`,
          name: 'Parry',
          acBonus: profBonus,
          duration: 1,
          expiresOnTurnStart: monster.id
        }
      }
    });

    await this.delay(800);
  }

  /** Reaction: Hellish Rebuke — monster deals fire damage back to attacker */
  async executeReactionHellishRebuke(monster, reaction, event, gameState) {
    this.dispatch({
      type: 'USE_MONSTER_REACTION',
      payload: { entityId: monster.id }
    });

    const attacker = gameState.characters?.find(c => c.id === event.attackerId) ||
                     gameState.enemies?.find(e => e.id === event.attackerId);
    if (!attacker) return;

    console.log(`[AI Reaction] ${monster.name} uses Hellish Rebuke against ${attacker.name}`);

    const saveBonus = this.getTargetSaveBonus(attacker, 'dex');
    const saveRoll = rollDice('1d20');
    const totalSave = saveRoll.total + saveBonus;
    const saveDC = 13; // Typical for innate abilities

    const damageRoll = rollDice('2d10');
    const damage = totalSave >= saveDC ? Math.floor(damageRoll.total / 2) : damageRoll.total;

    const rebukeText = generateMonsterActionText(monster, { name: 'reaction_hellish_rebuke' }, attacker);
    const damageDesc = generateSpellNarration(monster, attacker, 'Hellish Rebuke', damage, totalSave >= saveDC ? 'save_pass' : 'save_fail');

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `🔥 ${rebukeText} ${damageDesc} (DEX save ${totalSave} vs DC ${saveDC})`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: monster.name,
        actorToken: monster.portraitPath,
        actionName: 'Hellish Rebuke',
        actionIcon: '🔥',
        targetName: attacker.name,
        targetToken: attacker.portraitPath,
        result: rebukeText,
        damage: damage,
        damageType: 'fire',
        effectDescription: `${damage} fire damage`,
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    const currentHp = attacker.hp ?? attacker.hitPoints?.current ?? 0;
    this.dispatch({
      type: 'UPDATE_HP',
      payload: {
        entityId: attacker.id,
        newHp: Math.max(0, currentHp - damage),
        damage: damage,
        damageType: 'fire',
        isPlayer: attacker.isPlayer || false
      }
    });

    await this.delay(800);
  }

  /** Reaction: Counterspell — monster attempts to negate a spell being cast */
  async executeReactionCounterspell(monster, reaction, event, gameState) {
    this.dispatch({
      type: 'USE_MONSTER_REACTION',
      payload: { entityId: monster.id }
    });

    // Simplified: automatic success for spells of level 3 or lower; contested roll above that
    const spellLevel = event.spellLevel || 3;
    let countered = spellLevel <= 3;

    if (!countered) {
      // Ability check: DC = 10 + spell level
      const checkRoll = rollDice('1d20');
      const intMod = Math.floor(((monster.abilities?.int || monster.abilityScores?.int?.score || 10) - 10) / 2);
      countered = (checkRoll.total + intMod) >= (10 + spellLevel);
    }

    console.log(`[AI Reaction] ${monster.name} Counterspell: ${countered ? 'SUCCESS' : 'FAIL'}`);

    const counterspellText = generateMonsterActionText(monster, { name: 'reaction_counterspell' }, null);
    const counterspellResult = countered
      ? `${counterspellText} The magic fizzles.`
      : `${counterspellText.replace('interrupts', 'tries to interrupt').replace('counters', 'tries to counter')} The spell goes through!`;

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `✨ ${counterspellResult}`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: monster.name,
        actorToken: monster.portraitPath,
        actionName: 'Counterspell',
        actionIcon: '✨',
        result: counterspellResult,
        effectDescription: countered ? 'Spell negated!' : 'Spell goes through',
        success: countered,
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    if (countered) {
      // Signal to cancel pending damage for this spell attack
      this.dispatch({
        type: 'COUNTERSPELL_SUCCESS',
        payload: { spellName: event.spellName, casterId: event.attackerId, timestamp: Date.now() }
      });
    }

    await this.delay(800);
  }

  /** Reaction: Shield — monster gains +5 AC until start of its next turn */
  async executeReactionShield(monster, reaction, event, gameState) {
    this.dispatch({
      type: 'USE_MONSTER_REACTION',
      payload: { entityId: monster.id }
    });

    console.log(`[AI Reaction] ${monster.name} uses Shield reaction (+5 AC)`);

    const shieldText = generateMonsterActionText(monster, { name: 'reaction_shield' }, null);

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `🛡️ ${shieldText} (+5 AC until start of its next turn)`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: monster.name,
        actorToken: monster.portraitPath,
        actionName: 'Shield',
        actionIcon: '🛡️',
        result: shieldText,
        effectDescription: '+5 AC until next turn',
        isAIAction: true,
        requireConfirmation: false,
        timestamp: Date.now()
      }
    });

    this.dispatch({
      type: 'ADD_ACTIVE_EFFECT',
      payload: {
        entityId: monster.id,
        effect: {
          id: `shield_${monster.id}_${Date.now()}`,
          name: 'Shield',
          acBonus: 5,
          duration: 1,
          expiresOnTurnStart: monster.id
        }
      }
    });

    await this.delay(800);
  }

  checkForOpportunityAttacks(actor, path) {
    if (!path || path.length < 2) return [];

    const hostiles = actor.isPlayer ? this.gameState.enemies : this.gameState.characters;
    const activeHostiles = hostiles?.filter(h => (h.hp ?? h.hitPoints?.current ?? 0) > 0 && !h.conditions?.includes('unconscious') && !h.conditions?.includes('incapacitated')) || [];

    const provokesFrom = new Set();

    for (const hostile of activeHostiles) {
      if (hostile.gridX === undefined) continue;

      const reach = hostile.reach ? (hostile.reach / 5) + 0.5 : 1.5;
      let wasInReach = false;

      for (let i = 0; i < path.length; i++) {
        const step = path[i];
        const dx = step.x - hostile.gridX;
        const dy = step.y - hostile.gridY;
        const dist = Math.max(Math.abs(dx), Math.abs(dy)); // Chebychev distance

        const inReach = dist <= reach;

        if (wasInReach && !inReach) {
          // Left reach!
          provokesFrom.add(hostile.name);
          break;
        }
        wasInReach = inReach;
      }
    }

    return Array.from(provokesFrom);
  }

  async generateActionSuggestions(actor, stateOverride) {
    if (stateOverride) this.gameState = stateOverride;

    let profile = actor.aiProfile;
    if (typeof profile !== 'object') {
      profile = await loadAIProfileForMonster(actor);
    }
    const actorWithProfile = { ...actor, aiProfile: profile };
    const perception = this.updatePerception(actorWithProfile);

    const context = {
      actor: actorWithProfile,
      gameState: this.gameState,
      dispatch: this.dispatch,
      perception: perception,
      utilityScorer: this.utilityScorer,
      controller: this,
      memory: actor.memory || {}
    };

    if (!perception.closestTarget) return [];

    const actions = this.gatherAvailableActions(actorWithProfile);
    const targets = perception.targetableTargets.slice(0, 3);
    const suggestions = [];

    for (const action of actions) {
      if (!this.canUseAction(action, actorWithProfile)) continue;

      for (const target of targets) {
        let score = this.calculatePotentialMultiattackScore(action, target, context);
        if (score === 0) {
          score = 5;
          if (action.damage) {
            let avgDmg = 0;
            if (Array.isArray(action.damage)) {
              for (const part of action.damage) {
                const match = part.formula?.match(/(\d+)d(\d+)/);
                if (match) avgDmg += parseInt(match[1]) * (parseInt(match[2]) + 1) / 2;
                const flat = part.formula?.match(/[+]\s*(\d+)/);
                if (flat) avgDmg += parseInt(flat[1]);
              }
            } else if (typeof action.damage === 'string') {
              const match = action.damage.match(/(\d+)d(\d+)/);
              if (match) avgDmg += parseInt(match[1]) * (parseInt(match[2]) + 1) / 2;
              const flat = action.damage.match(/[+]\s*(\d+)/);
              if (flat) avgDmg += parseInt(flat[1]);
            }
            score += avgDmg;
          }
          const attackBonus = action.attackBonus || 0;
          const targetAC = getEffectiveArmorClass(target, this.gameState);
          if (attackBonus > 0) {
            const hitChance = Math.min(0.95, Math.max(0.05, (21 + attackBonus - targetAC) / 20));
            score *= hitChance;
          } else if (action.save && typeof action.save.dc === 'number') {
            score *= 0.5;
          }
        }

        let destination = null;
        let provokesOAs = [];

        const dist = this.calculateDistance(actorWithProfile, target);
        let maxRange = 1.5;
        if (action.range) maxRange = Math.max(1.5, Math.floor(action.range / 5));
        if (action.reach) maxRange = Math.max(maxRange, Math.floor(action.reach / 5) + 0.5);

        if (dist > maxRange) {
          const gridConfig = this.gameState.gridConfiguration || { gridColumns: 50, gridRows: 50 };
          const dimensions = { width: gridConfig.gridColumns, height: gridConfig.gridRows };
          const path = findPath(
            { x: actor.gridX, y: actor.gridY },
            { x: target.gridX, y: target.gridY },
            dimensions,
            this.gameState.mapWalls,
            this.gameState.characters,
            this.gameState.enemies,
            this.gameState
          );

          if (path && path.length > maxRange) {
            let stopIndex = 0;
            for (let i = path.length - 1; i >= 0; i--) {
              const step = path[i];
              const d = Math.max(Math.abs(step.x - target.gridX), Math.abs(step.y - target.gridY));
              if (d <= maxRange) {
                stopIndex = i;
                break;
              }
            }
            if (stopIndex > 0) {
              const moveDist = stopIndex;
              const speedSquares = Math.floor((actor.speed || 30) / 5);
              if (moveDist > speedSquares) continue;

              const actualPath = path.slice(0, stopIndex + 1);
              destination = actualPath[actualPath.length - 1];
              provokesOAs = this.checkForOpportunityAttacks(actorWithProfile, actualPath);

              if (provokesOAs.length > 0) score *= 0.7;
            } else {
              continue;
            }
          } else {
            continue;
          }
        }

        if (score > 0) {
          suggestions.push({
            actionDef: action,
            target: { id: target.id, name: target.name, gridX: target.gridX, gridY: target.gridY },
            destination: destination,
            provokesOAs: provokesOAs,
            score: score,
            description: `${action.name} against ${target.name}`
          });
        }
      }
    }

    suggestions.sort((a, b) => b.score - a.score);
    const uniqueSuggestions = [];
    const seenNames = new Set();

    for (const sug of suggestions) {
      if (!seenNames.has(sug.actionDef.name)) {
        uniqueSuggestions.push(sug);
        seenNames.add(sug.actionDef.name);
      }
      if (uniqueSuggestions.length >= 3) break;
    }
    return uniqueSuggestions;
  }

  async executeSuggestedAction(enemy, suggestion) {
    console.log(`[AI] Gamemaster executed suggested action: ${suggestion.actionDef.name}`);

    // Move if necessary
    if (suggestion.destination) {
      this.dispatch({
        type: 'MOVE_ENTITY_IMMEDIATE',
        payload: {
          id: enemy.id,
          x: suggestion.destination.x,
          y: suggestion.destination.y,
          isPlayer: false
        }
      });
      // Small wait for visual
      await new Promise(r => setTimeout(r, 600));

      // Update local enemy variable so range checks pass
      enemy = { ...enemy, gridX: suggestion.destination.x, gridY: suggestion.destination.y };
    }

    // Attempt attack
    const freshTarget = this.gameState.characters?.find(c => c.id === suggestion.target.id) ||
      this.gameState.enemies?.find(e => e.id === suggestion.target.id) ||
      suggestion.target;

    // Create subset of context for the attack modifiers
    const perception = this.updatePerception(enemy);
    const context = {
      actor: enemy,
      gameState: this.gameState,
      dispatch: this.dispatch,
      perception: perception,
      controller: this
    };

    if (suggestion.actionDef.name === 'Multiattack' || suggestion.actionDef.name?.toLowerCase().includes('multiattack')) {
      // Mock the action for multiattack
      const attacksToExecute = [];
      const allActions = this.getRawActions(enemy);
      const description = suggestion.actionDef.rawEntries?.join(' ') || suggestion.actionDef.description || '';
      const descLower = description.toLowerCase();

      for (const otherAction of allActions) {
        if (otherAction.name === 'Multiattack' || otherAction.name?.toLowerCase().includes('multiattack')) continue;
        const actionNameLower = otherAction.name?.toLowerCase() || '';
        if (descLower.includes(actionNameLower)) {
          const countPatterns = [
            new RegExp(`(one|1)\\s+${actionNameLower}`, 'i'),
            new RegExp(`(two|2)\\s+${actionNameLower}`, 'i'),
            new RegExp(`(three|3)\\s+${actionNameLower}`, 'i'),
            new RegExp(`${actionNameLower}\\s+attacks?\\s*[x×]?\\s*(1|2|3)?`, 'i')
          ];
          let count = 1;
          for (const pattern of countPatterns) {
            const match = descLower.match(pattern);
            if (match) {
              const numStr = match[1]?.toLowerCase();
              if (numStr === 'two' || numStr === '2') count = 2;
              else if (numStr === 'three' || numStr === '3') count = 3;
              break;
            }
          }
          for (let c = 0; c < count; c++) attacksToExecute.push(otherAction);
        }
      }

      if (attacksToExecute.length > 0) {
        this.dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: enemy.name,
            actorToken: enemy.portraitPath,
            actionName: 'Multiattack',
            actionIcon: '⚔️',
            targetName: freshTarget.name,
            targetToken: freshTarget.portraitPath,
            result: `${enemy.name} makes ${attacksToExecute.length} attacks!`,
            effectDescription: attacksToExecute.map(a => a.name).join(', '),
            isAIAction: true,
            requireConfirmation: false,
            timestamp: Date.now()
          }
        });

        await new Promise(r => setTimeout(r, 1500));

        for (const attackAction of attacksToExecute) {
          const parsed = ActionParser.parseAction(attackAction, enemy);
          if (parsed.save && !parsed.attackBonus) {
            await this.executeMonsterAction(enemy, parsed, freshTarget);
          } else {
            await this.weaponSystem.executeAttack(enemy, parsed, freshTarget, { attackModifiers: {} });
          }
          await new Promise(r => setTimeout(r, 800));
        }
      }
    } else {
      const parsed = ActionParser.parseAction(suggestion.actionDef, enemy);
      if (parsed.save && !parsed.attackBonus) {
        await this.executeMonsterAction(enemy, parsed, freshTarget);
      } else {
        await this.weaponSystem.executeAttack(enemy, parsed, freshTarget, { attackModifiers: {} });
      }
    }

    // End Turn
    this.dispatch({ type: 'END_AI_TURN', payload: { enemyId: enemy.id } });
  }
}

export async function executeNewAITurn(enemy, gameState, dispatch, suggestedAction = null) {
  const controller = new NewAIController(gameState, dispatch);

  if (suggestedAction) {
    await controller.executeSuggestedAction(enemy, suggestedAction);
  } else {
    await controller.executeAITurn(enemy);
  }
}
