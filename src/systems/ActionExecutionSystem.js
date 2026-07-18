/**
 * ActionExecutionSystem.js
 * Core system for executing D&D 5e actions outside of combat
 * Handles targeting, rolls, contested checks, and effect application
 */

import { ACTION_DEFINITIONS, RESOLUTION_STEPS, getActionDefinition } from './ActionDefinitions';
import { normalizeDamageType, getWeaponDamageType } from '../utils/damageTypeUtils';
import { getEffectiveArmorClass } from '../utils/combatStats';
import {
  createSkillCheckRequest,
  createAttackRollRequest,
  createDamageRollRequest,
  createContestedCheckRequests,
  executeAutoRoll,
  dispatch3DDiceRoll,
  resolveContest,
  getEntityDiceMode,
  isDMConnected,
  DICE_MODES,
  ROLL_TYPES,
  getSkillModifier
} from '../utils/rollHelpers';

/**
 * Action execution states
 */
export const ACTION_STATES = {
  IDLE: 'idle',
  AWAITING_TARGET: 'awaiting_target',
  AWAITING_CONFIGURATION: 'awaiting_configuration',
  AWAITING_ACTOR_ROLL: 'awaiting_actor_roll',
  AWAITING_TARGET_ROLL: 'awaiting_target_roll',
  AWAITING_DM_DECISION: 'awaiting_dm_decision',
  RESOLVING: 'resolving',
  COMPLETE: 'complete',
  CANCELLED: 'cancelled'
};

/**
 * ActionExecutionSystem
 * Manages all action execution operations
 */
export class ActionExecutionSystem {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
    this.currentAction = null;
    this.actionQueue = [];
  }

  /**
   * Update game state reference
   */
  updateState(newState) {
    this.gameState = newState;
  }

  /**
   * Execute an action
   * @param {string|Object} actionIdOrDef - Action ID or definition object
   * @param {Object} actor - Character performing the action
   * @param {Object} options - Additional options (target, configuration, etc.)
   * @returns {Promise<Object>} Action result
   */
  async executeAction(actionIdOrDef, actor, options = {}) {
    const actionDef = typeof actionIdOrDef === 'string' 
      ? getActionDefinition(actionIdOrDef) 
      : actionIdOrDef;

    if (!actionDef) {
      console.error('[ActionSystem] Unknown action:', actionIdOrDef);
      return { success: false, error: 'Unknown action' };
    }

    console.log(`[ActionSystem] Executing ${actionDef.name} by ${actor?.name || 'Unknown'}`);

    // Create action context
    const actionContext = {
      action: actionDef,
      actor,
      target: options.target || null,
      configuration: options.configuration || null,
      rolls: [],
      state: ACTION_STATES.IDLE,
      startTime: Date.now()
    };

    this.currentAction = actionContext;

    try {
      // Process resolution steps
      for (const step of actionDef.resolution.steps) {
        const stepResult = await this.processStep(step, actionContext, options);
        
        if (stepResult.cancelled) {
          actionContext.state = ACTION_STATES.CANCELLED;
          return { success: false, cancelled: true };
        }

        if (stepResult.failed) {
          actionContext.state = ACTION_STATES.COMPLETE;
          return this.buildActionResult(actionContext, false);
        }
      }

      // Apply effects
      await this.applyEffects(actionContext);

      actionContext.state = ACTION_STATES.COMPLETE;
      return this.buildActionResult(actionContext, true);

    } catch (error) {
      console.error('[ActionSystem] Error executing action:', error);
      return { success: false, error: error.message };
    } finally {
      this.currentAction = null;
    }
  }

  /**
   * Process a single resolution step
   */
  async processStep(step, context, options) {
    switch (step) {
      case RESOLUTION_STEPS.IMMEDIATE:
        return { success: true };

      case RESOLUTION_STEPS.TARGET_SELECTION:
        return this.handleTargetSelection(context, options);

      case RESOLUTION_STEPS.CONFIGURATION:
        return this.handleConfiguration(context, options);

      case RESOLUTION_STEPS.SKILL_CHECK:
        return this.handleSkillCheck(context, options);

      case RESOLUTION_STEPS.CONTESTED_CHECK:
        return this.handleContestedCheck(context, options);

      case RESOLUTION_STEPS.ATTACK_ROLL:
        return this.handleAttackRoll(context, options);

      case RESOLUTION_STEPS.DAMAGE_ROLL:
        return this.handleDamageRoll(context, options);

      case RESOLUTION_STEPS.SAVING_THROW:
        return this.handleSavingThrow(context, options);

      default:
        console.warn('[ActionSystem] Unknown step:', step);
        return { success: true };
    }
  }

  /**
   * Handle target selection step
   */
  async handleTargetSelection(context, options) {
    if (options.target) {
      context.target = options.target;
      return { success: true };
    }

    // If no target provided, action should have been initiated with targeting mode
    // The target will be provided when the player selects one
    context.state = ACTION_STATES.AWAITING_TARGET;
    return { success: true, awaitingTarget: true };
  }

  /**
   * Handle configuration step (e.g., shove direction, help type)
   */
  async handleConfiguration(context, options) {
    if (options.configuration) {
      context.configuration = options.configuration;
      return { success: true };
    }

    // If action requires configuration but none provided, it should show popup
    context.state = ACTION_STATES.AWAITING_CONFIGURATION;
    return { success: true, awaitingConfiguration: true };
  }

  /**
   * Handle skill check step
   */
  async handleSkillCheck(context, options) {
    const { action, actor } = context;
    const skillCheckConfig = action.resolution.skillCheck;

    if (!skillCheckConfig) {
      return { success: true };
    }

    context.state = ACTION_STATES.AWAITING_ACTOR_ROLL;

    // Create roll request
    const rollRequest = createSkillCheckRequest(actor, skillCheckConfig.skill, {
      targetDC: skillCheckConfig.dc,
      advantage: context.hasAdvantage || options.advantage,
      disadvantage: context.hasDisadvantage || options.disadvantage
    });

    // Execute roll based on dice mode
    const diceMode = getEntityDiceMode(actor, this.gameState);
    let rollResult;

    if (diceMode === DICE_MODES.AUTO) {
      rollResult = executeAutoRoll(rollRequest);
    } else if (diceMode === DICE_MODES.DIGITAL) {
      rollResult = await dispatch3DDiceRoll(this.dispatch, rollRequest, {
        position: actor.hudCorner || 'center',
        showPopup: true,
        popupDuration: 3000
      });
    } else {
      // Manual roll - dispatch request and wait
      rollResult = await this.requestManualRoll(rollRequest, actor);
    }

    context.rolls.push({
      type: 'skill_check',
      skill: skillCheckConfig.skill,
      result: rollResult
    });

    // Check success
    const success = rollResult.success !== null 
      ? rollResult.success 
      : (rollResult.total >= skillCheckConfig.dc);

    context.skillCheckSuccess = success;
    context.skillCheckResult = rollResult;

    // Log the roll - show modifier for players, hide for monsters
    const isPlayerRoll = actor.isPlayer || actor.type === 'PC';
    const skillName = skillCheckConfig.skill.charAt(0).toUpperCase() + skillCheckConfig.skill.slice(1);
    
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: actor.name || 'Unknown',
        content: isPlayerRoll 
          ? `${skillName} check: [${rollResult.raw}] + ${rollResult.modifier} = ${rollResult.total} ${success ? '✓ SUCCESS' : '✗ FAILED'} (DC ${skillCheckConfig.dc})`
          : `${skillName} check: ${rollResult.total} ${success ? '✓ SUCCESS' : '✗ FAILED'} (DC ${skillCheckConfig.dc})`,
        type: 'roll',
        timestamp: Date.now(),
        isPlayerRoll,
        rollData: {
          dice: '1d20',
          rolls: rollResult.rolls,
          rawRoll: rollResult.raw,
          modifier: isPlayerRoll ? rollResult.modifier : null, // Hide modifier for monsters
          modifierVisible: isPlayerRoll,
          total: rollResult.total,
          isCrit: rollResult.isCrit,
          isFumble: rollResult.isFumble,
          rollType: 'skill_check',
          skillName: skillName,
          dc: skillCheckConfig.dc,
          success
        }
      }
    });

    if (!success) {
      return { success: true, failed: true, skillCheckFailed: true };
    }

    return { success: true };
  }

  /**
   * Handle contested check step
   */
  async handleContestedCheck(context, options) {
    const { action, actor, target } = context;
    const contestConfig = action.resolution.contestedCheck;

    if (!contestConfig || !target) {
      return { success: true };
    }

    context.state = ACTION_STATES.AWAITING_ACTOR_ROLL;

    // Create roll requests
    const { actorRequest, targetRequest } = createContestedCheckRequests(
      actor,
      target,
      {
        actorSkill: contestConfig.actorSkill,
        targetSkills: contestConfig.targetSkills,
        label: `${action.name} Contest`
      }
    );

    // Roll for actor
    const actorDiceMode = getEntityDiceMode(actor, this.gameState);
    let actorResult;

    if (actorDiceMode === DICE_MODES.AUTO) {
      actorResult = executeAutoRoll(actorRequest);
    } else if (actorDiceMode === DICE_MODES.DIGITAL) {
      actorResult = await dispatch3DDiceRoll(this.dispatch, actorRequest, {
        position: actor.hudCorner || 'center'
      });
    } else {
      actorResult = await this.requestManualRoll(actorRequest, actor);
    }

    context.rolls.push({
      type: 'contest_actor',
      skill: contestConfig.actorSkill,
      result: actorResult
    });

    // Log actor's contest roll - show modifier for players, hide for monsters
    const actorIsPlayer = actor.isPlayer || actor.type === 'PC';
    const actorSkillName = contestConfig.actorSkill.charAt(0).toUpperCase() + contestConfig.actorSkill.slice(1);
    
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: actor.name || 'Unknown',
        content: actorIsPlayer 
          ? `${actorSkillName} contest: [${actorResult.raw}] + ${actorResult.modifier} = ${actorResult.total}`
          : `${actorSkillName} contest: ${actorResult.total}`,
        type: 'roll',
        timestamp: Date.now(),
        isPlayerRoll: actorIsPlayer,
        rollData: {
          dice: '1d20',
          rolls: actorResult.rolls,
          rawRoll: actorResult.raw,
          modifier: actorIsPlayer ? actorResult.modifier : null,
          modifierVisible: actorIsPlayer,
          total: actorResult.total,
          isCrit: actorResult.isCrit,
          isFumble: actorResult.isFumble,
          rollType: 'contest',
          skillName: actorSkillName
        }
      }
    });

    // Brief dramatic delay before target roll
    await this.delay(800);

    // Roll for target
    context.state = ACTION_STATES.AWAITING_TARGET_ROLL;
    const targetDiceMode = getEntityDiceMode(target, this.gameState);
    const hasDM = isDMConnected(this.gameState);
    
    let targetResult;

    // If DM is connected and target is NPC, allow DM to roll or auto-succeed/fail
    if (hasDM && !target.isPlayer) {
      context.state = ACTION_STATES.AWAITING_DM_DECISION;
      // For now, auto-roll after delay - DM override would be handled by UI
      await this.delay(500);
      targetResult = executeAutoRoll(targetRequest);
    } else if (targetDiceMode === DICE_MODES.AUTO) {
      targetResult = executeAutoRoll(targetRequest);
    } else if (targetDiceMode === DICE_MODES.DIGITAL) {
      targetResult = await dispatch3DDiceRoll(this.dispatch, targetRequest, {
        position: 'center'
      });
    } else {
      targetResult = await this.requestManualRoll(targetRequest, target);
    }

    context.rolls.push({
      type: 'contest_target',
      skill: contestConfig.targetSkills[0],
      result: targetResult
    });

    // Log target's contest roll - show modifier for players, hide for monsters
    const targetIsPlayer = target.isPlayer || target.type === 'PC';
    const targetSkillName = contestConfig.targetSkills[0].charAt(0).toUpperCase() + contestConfig.targetSkills[0].slice(1);
    
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: target.name || 'Unknown',
        content: targetIsPlayer 
          ? `${targetSkillName} contest: [${targetResult.raw}] + ${targetResult.modifier} = ${targetResult.total}`
          : `${targetSkillName} contest: ${targetResult.total}`,
        type: 'roll',
        timestamp: Date.now(),
        isPlayerRoll: targetIsPlayer,
        rollData: {
          dice: '1d20',
          rolls: targetResult.rolls,
          rawRoll: targetResult.raw,
          modifier: targetIsPlayer ? targetResult.modifier : null,
          modifierVisible: targetIsPlayer,
          total: targetResult.total,
          isCrit: targetResult.isCrit,
          isFumble: targetResult.isFumble,
          rollType: 'contest',
          skillName: targetSkillName
        }
      }
    });

    // Resolve contest
    const contestResult = resolveContest(actorResult, targetResult);
    context.contestResult = contestResult;

    // Log the contest outcome
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `Contest: ${actor.name} (${actorResult.total}) vs ${target.name} (${targetResult.total}) - ${contestResult.winner === 'actor' ? actor.name : target.name} wins!`,
        type: 'combat',
        timestamp: Date.now()
      }
    });

    if (contestResult.winner !== 'actor') {
      return { success: true, failed: true, contestFailed: true };
    }

    return { success: true };
  }

  /**
   * Handle attack roll step
   */
  async handleAttackRoll(context, options) {
    const { action, actor, target } = context;
    
    if (!target) {
      return { success: true, failed: true, noTarget: true };
    }

    context.state = ACTION_STATES.AWAITING_ACTOR_ROLL;

    // Get target AC
    const targetAC = getEffectiveArmorClass(target, this.gameState);

    // Check for advantage from invisible condition
    const hasInvisible = actor.conditions?.includes('invisible');
    const hasAdvantage = hasInvisible || context.hasAdvantage || options.advantage;

    // Create attack roll request
    const weapon = options.weapon || null;
    const attackRequest = createAttackRollRequest(actor, weapon, {
      targetAC,
      advantage: hasAdvantage,
      disadvantage: context.hasDisadvantage || options.disadvantage
    });

    // Execute roll
    const diceMode = getEntityDiceMode(actor, this.gameState);
    let attackResult;

    if (diceMode === DICE_MODES.AUTO) {
      attackResult = executeAutoRoll(attackRequest);
    } else if (diceMode === DICE_MODES.DIGITAL) {
      attackResult = await dispatch3DDiceRoll(this.dispatch, attackRequest, {
        position: actor.hudCorner || 'center'
      });
    } else {
      attackResult = await this.requestManualRoll(attackRequest, actor);
    }

    context.rolls.push({
      type: 'attack',
      result: attackResult
    });

    context.attackResult = attackResult;
    context.attackHit = attackResult.success || attackResult.total >= targetAC || attackResult.isCrit;

    // Log attack - show modifier for players, hide for monsters
    const attackerIsPlayer = actor.isPlayer || actor.type === 'PC';
    
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: actor.name || 'Unknown',
        content: attackerIsPlayer
          ? `Attacks ${target.name}: [${attackResult.raw}] + ${attackResult.modifier} = ${attackResult.total} vs AC ${targetAC} - ${context.attackHit ? (attackResult.isCrit ? 'CRITICAL HIT!' : 'HIT!') : 'MISS!'}`
          : `Attacks ${target.name}: ${attackResult.total} vs AC ${targetAC} - ${context.attackHit ? (attackResult.isCrit ? 'CRITICAL HIT!' : 'HIT!') : 'MISS!'}`,
        type: 'roll',
        timestamp: Date.now(),
        isPlayerRoll: attackerIsPlayer,
        rollData: {
          dice: '1d20',
          rolls: attackResult.rolls,
          rawRoll: attackResult.raw,
          modifier: attackerIsPlayer ? attackResult.modifier : null,
          modifierVisible: attackerIsPlayer,
          total: attackResult.total,
          isCrit: attackResult.isCrit,
          isFumble: attackResult.isFumble,
          rollType: 'attack',
          targetAC,
          hit: context.attackHit
        }
      }
    });

    // If attack was from hidden, break invisibility
    if (hasInvisible) {
      this.breakInvisibility(actor, 'attack');
    }

    if (!context.attackHit && !attackResult.isCrit) {
      return { success: true, failed: true, attackMissed: true };
    }

    return { success: true };
  }

  /**
   * Handle damage roll step
   */
  async handleDamageRoll(context, options) {
    const { action, actor, target, attackResult } = context;

    if (!context.attackHit && !attackResult?.isCrit) {
      return { success: true }; // No damage if attack missed
    }

    const damageConfig = action.resolution.damageRoll;
    if (!damageConfig) {
      return { success: true };
    }

    // Get damage dice and modifier
    let damageDice = damageConfig.dice;
    let damageModifier = 0;
    let damageType = normalizeDamageType(damageConfig.damageType, 'bludgeoning');

    // Handle weapon damage
    if (damageConfig.dice === 'weapon' && options.weapon) {
      damageDice = options.weapon.dmg1 || options.weapon.damage || '1d6';
      damageType = getWeaponDamageType(options.weapon, 'slashing');
    }

    // Add ability modifier
    if (damageConfig.abilityMod) {
      const ability = damageConfig.abilityMod === 'weapon' 
        ? (options.weapon?.ability || 'strength')
        : damageConfig.abilityMod;
      
      const abilityScore = actor.abilityScores?.[ability]?.base || 10;
      damageModifier = Math.floor((abilityScore - 10) / 2);
    }

    // Create damage request
    const damageRequest = createDamageRollRequest({
      dice: damageDice,
      damageType,
      modifier: damageModifier,
      label: `${action.name} Damage`,
      rollerId: actor.id,
      rollerName: actor.name,
      isCrit: attackResult?.isCrit
    });

    // Execute roll
    const damageResult = executeAutoRoll(damageRequest);
    
    context.rolls.push({
      type: 'damage',
      result: damageResult,
      damageType
    });

    context.damageResult = damageResult;
    context.totalDamage = damageResult.total;
    context.damageType = damageType;

    // Log damage
    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: actor.name || 'Unknown',
        content: `Deals ${damageResult.total} ${damageType} damage to ${target.name}!`,
        type: 'combat',
        timestamp: Date.now(),
        rollData: {
          dice: damageRequest.notation,
          rolls: damageResult.rolls,
          modifier: damageModifier,
          total: damageResult.total,
          damage: damageResult.total,
          damageType
        }
      }
    });

    return { success: true };
  }

  /**
   * Handle saving throw step
   */
  async handleSavingThrow(context, options) {
    // Saving throws are typically handled by targets
    // This would be expanded for area effects, etc.
    return { success: true };
  }

  /**
   * Apply effects from a completed action
   */
  async applyEffects(context) {
    const { action, actor, target, skillCheckSuccess, contestResult, totalDamage, damageType } = context;
    const effects = action.effects;

    if (!effects) return;

    // Handle skill check success effects
    if (skillCheckSuccess && effects.onSuccess) {
      await this.applySuccessEffects(effects.onSuccess, context);
    }

    // Handle contest success effects
    if (contestResult?.winner === 'actor' && effects.onSuccess) {
      await this.applySuccessEffects(effects.onSuccess, context);
    }

    // Handle immediate effects (no roll needed)
    if (action.resolution.steps.includes(RESOLUTION_STEPS.IMMEDIATE)) {
      // Apply condition
      if (effects.condition) {
        this.dispatch({
          type: 'ADD_CONDITION',
          payload: {
            entityId: actor.id,
            condition: effects.condition,
            duration: effects.duration,
            source: action.name
          }
        });
      }

      // Apply movement bonus
      if (effects.movementBonus) {
        const speed = typeof actor.speed === 'object' ? (actor.speed.walk || 30) : (actor.speed || 30);
        this.dispatch({
          type: 'UPDATE_TURN_STATE',
          payload: { movementMax: speed * 2 }
        });
      }
    }

    // Apply damage
    if (totalDamage && target) {
      const currentHp = target.hp ?? target.hitPoints?.current ?? 0;
      const newHp = Math.max(0, currentHp - totalDamage);

      this.dispatch({
        type: 'UPDATE_HP',
        payload: {
          entityId: target.id,
          newHp,
          damage: totalDamage,
          isPlayer: target.isPlayer
        }
      });
    }

    // Show result popup
    if (action.ui?.showResultPopup) {
      this.showResultPopup(context);
    }
  }

  /**
   * Apply success effects
   */
  async applySuccessEffects(successEffects, context) {
    const { actor, target, action } = context;

    // Apply condition to actor
    if (successEffects.condition) {
      this.dispatch({
        type: 'ADD_CONDITION',
        payload: {
          entityId: actor.id,
          condition: successEffects.condition,
          duration: successEffects.duration,
          source: action.name,
          stealthResult: context.skillCheckResult?.total // For hide action
        }
      });
    }

    // Apply condition to target
    if (successEffects.conditionOnTarget && target) {
      this.dispatch({
        type: 'ADD_CONDITION',
        payload: {
          entityId: target.id,
          condition: successEffects.conditionOnTarget,
          duration: successEffects.duration,
          source: action.name
        }
      });
    }

    // Apply condition to actor (e.g., grappling)
    if (successEffects.conditionOnActor) {
      this.dispatch({
        type: 'ADD_CONDITION',
        payload: {
          entityId: actor.id,
          condition: successEffects.conditionOnActor,
          duration: successEffects.duration,
          source: action.name,
          targetId: target?.id // Link to grappled target
        }
      });
    }

    // Handle forced movement
    if (successEffects.forcedMovement && target) {
      // Calculate push direction
      const dx = target.gridX - actor.gridX;
      const dy = target.gridY - actor.gridY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const pushDistance = Math.floor(successEffects.forcedMovement / 5); // Convert feet to squares

      if (dist > 0) {
        const newX = target.gridX + Math.round((dx / dist) * pushDistance);
        const newY = target.gridY + Math.round((dy / dist) * pushDistance);

        this.dispatch({
          type: 'MOVE_ENTITY',
          payload: {
            entityId: target.id,
            gridX: newX,
            gridY: newY,
            isPlayer: target.isPlayer
          }
        });
      }
    }
  }

  /**
   * Break invisibility condition
   */
  breakInvisibility(actor, reason) {
    this.dispatch({
      type: 'REMOVE_CONDITION',
      payload: {
        entityId: actor.id,
        condition: 'invisible'
      }
    });

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        content: `${actor.name}'s invisibility ends (${reason})`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  }

  /**
   * Show action result popup
   */
  showResultPopup(context) {
    const { action, actor, target, rolls, skillCheckSuccess, contestResult, attackResult, totalDamage } = context;

    console.log('[ActionSystem] showResultPopup called for action:', action.name, 'actor:', actor?.name);

    let outcome = 'neutral';
    let resultText = action.name;

    // Determine outcome
    if (action.resolution.steps.includes(RESOLUTION_STEPS.SKILL_CHECK)) {
      outcome = skillCheckSuccess ? 'success' : 'failure';
      resultText = skillCheckSuccess ? 'Success!' : 'Failed!';
    } else if (action.resolution.steps.includes(RESOLUTION_STEPS.CONTESTED_CHECK)) {
      outcome = contestResult?.winner === 'actor' ? 'success' : 'failure';
      resultText = contestResult?.winner === 'actor' ? `${action.name} succeeded!` : `${action.name} failed!`;
    } else if (action.resolution.steps.includes(RESOLUTION_STEPS.ATTACK_ROLL)) {
      if (attackResult?.isCrit) {
        outcome = 'critical';
        resultText = 'Critical Hit!';
      } else if (context.attackHit) {
        outcome = 'success';
        resultText = `Hit for ${totalDamage} damage!`;
      } else {
        outcome = 'failure';
        resultText = 'Miss!';
      }
    } else {
      outcome = 'success';
      resultText = `${action.name}!`;
    }

    console.log('[ActionSystem] Dispatching SHOW_ACTION_RESULT_POPUP with:', {
      actorName: actor?.name,
      actionName: action.name,
      outcome,
      resultText
    });

    // Dispatch popup - format matches GauntletHUD ActionResultPopup expectations
    this.dispatch({
      type: 'SHOW_ACTION_RESULT_POPUP',
      payload: {
        actorName: actor?.name,
        actorToken: actor?.images?.token || actor?.tokenPath || actor?.portraitPath,
        targetName: target?.name,
        targetToken: target?.images?.token || target?.tokenPath || target?.portraitPath,
        actionName: action.name,
        actionIcon: action.icon || '⚔️',
        // Success boolean for styling (matches spell popup format)
        success: outcome === 'success' || outcome === 'critical',
        isCrit: outcome === 'critical',
        isFumble: false,
        // Effect description for non-attack actions
        effectDescription: resultText,
        // Roll data if available
        roll: rolls.length > 0 ? rolls[0]?.result?.raw : undefined,
        modifier: rolls.length > 0 ? rolls[0]?.result?.modifier : undefined,
        total: rolls.length > 0 ? rolls[0]?.result?.total : undefined,
        damage: totalDamage,
        damageType: context.damageType
      }
    });
  }

  /**
   * Build final action result object
   */
  buildActionResult(context, success) {
    return {
      success,
      action: context.action.name,
      actor: context.actor?.name,
      target: context.target?.name,
      rolls: context.rolls,
      skillCheckSuccess: context.skillCheckSuccess,
      contestResult: context.contestResult,
      attackHit: context.attackHit,
      damage: context.totalDamage,
      damageType: context.damageType,
      duration: Date.now() - context.startTime
    };
  }

  /**
   * Request a manual roll from player
   */
  async requestManualRoll(request, entity) {
    return new Promise((resolve) => {
      this.dispatch({
        type: 'REQUEST_MANUAL_ROLL',
        payload: {
          request,
          entityId: entity.id,
          onComplete: (value, mode) => {
            const modifier = request.modifier || 0;
            const total = mode === 'manual-total' ? value : value + modifier;
            
            resolve({
              total,
              rolls: [value],
              modifier,
              raw: value,
              isCrit: value === 20,
              isFumble: value === 1,
              mode,
              success: request.targetDC ? total >= request.targetDC : null,
              rollType: request.rollType,
              label: request.label
            });
          }
        }
      });
    });
  }

  /**
   * Check if hidden character is detected
   * Called when character moves into line of sight of enemies
   */
  async checkHiddenDetection(character, enemies) {
    const invisibleCondition = character.conditions?.find(c => 
      c === 'invisible' || c.type === 'invisible'
    );

    if (!invisibleCondition) return [];

    const stealthResult = typeof invisibleCondition === 'object' 
      ? invisibleCondition.stealthResult 
      : null;

    const detectedBy = [];

    for (const enemy of enemies) {
      // Auto perception check for each enemy
      const perceptionMod = getSkillModifier(enemy, 'perception');
      const perceptionRoll = Math.floor(Math.random() * 20) + 1;
      const perceptionTotal = perceptionRoll + perceptionMod;

      // Compare to stealth result
      const stealthDC = stealthResult || 15;
      
      if (perceptionTotal >= stealthDC) {
        detectedBy.push({
          enemy,
          perceptionTotal,
          stealthDC
        });
      }
    }

    if (detectedBy.length > 0) {
      // Character is detected - break invisibility
      this.breakInvisibility(character, 'detected');

      // Log detection
      const detecterNames = detectedBy.map(d => d.enemy.name).join(', ');
      this.dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `${character.name} was spotted by ${detecterNames}!`,
          type: 'system',
          timestamp: Date.now()
        }
      });
    }

    return detectedBy;
  }

  /**
   * Set up a readied action
   */
  setReadyAction(character, readiedAction, trigger) {
    this.dispatch({
      type: 'SET_READY_ACTION',
      payload: {
        characterId: character.id,
        readiedAction,
        trigger,
        setAt: Date.now()
      }
    });

    this.dispatch({
      type: 'ADD_CONDITION',
      payload: {
        entityId: character.id,
        condition: 'readied',
        duration: 1,
        source: 'Ready Action'
      }
    });

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `readies ${readiedAction.name}! (Trigger: ${trigger.label})`,
        type: 'combat',
        timestamp: Date.now()
      }
    });
  }

  /**
   * Trigger a readied action
   */
  async triggerReadyAction(character) {
    const readyState = this.gameState.readiedActions?.[character.id];
    
    if (!readyState) {
      return { success: false, error: 'No readied action' };
    }

    // Execute the readied action
    const result = await this.executeAction(
      readyState.readiedAction,
      character,
      { fromReady: true }
    );

    // Clear the ready state
    this.dispatch({
      type: 'CLEAR_READY_ACTION',
      payload: { characterId: character.id }
    });

    this.dispatch({
      type: 'REMOVE_CONDITION',
      payload: {
        entityId: character.id,
        condition: 'readied'
      }
    });

    return result;
  }

  /**
   * Cancel a readied action
   */
  cancelReadyAction(character) {
    this.dispatch({
      type: 'CLEAR_READY_ACTION',
      payload: { characterId: character.id }
    });

    this.dispatch({
      type: 'REMOVE_CONDITION',
      payload: {
        entityId: character.id,
        condition: 'readied'
      }
    });

    this.dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: 'cancels their readied action',
        type: 'system',
        timestamp: Date.now()
      }
    });
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default ActionExecutionSystem;
