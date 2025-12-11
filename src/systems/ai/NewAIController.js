
import {
  Selector, Sequence, Action, Condition, NodeStatus,
  Inverter, Succeeder
} from './BehaviorTree';
import { getAIProfile } from '../../models/AIProfile';
import { UtilityScorer } from './UtilityScorer';
import { findPath, wallBlocksMovement } from '../../utils/pathfinding';
import { rollDice, getSkillDiceNotation } from '../../utils/dice';
import SpellCastingSystem from '../SpellCastingSystem';
import WeaponSystem from '../WeaponSystem';

/**
 * NewAIController
 *
 * The main driver for the new AI system.
 * Uses Behavior Trees and Utility Scoring to make decisions.
 */
// Cache behavior trees outside the class to persist across turns
const behaviorTreeCache = {};

export class NewAIController {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
    this.utilityScorer = new UtilityScorer();
    this.spellSystem = new SpellCastingSystem(gameState, dispatch);
    this.weaponSystem = new WeaponSystem(gameState, dispatch);
  }

  /**
   * Execute the AI turn for a specific enemy.
   * @param {Object} enemy - The enemy entity
   */
  async executeAITurn(enemy) {
    console.log(`[AI] Starting turn for ${enemy.name} (${enemy.id})`);

    // 1. Get AI Profile
    // enemy.aiProfile might be an object (from factory) or a string ID (from legacy)
    let profile;
    if (typeof enemy.aiProfile === 'object') {
        profile = enemy.aiProfile;
    } else {
        const profileId = enemy.aiProfile || 'goblin_basic_v1';
        profile = getAIProfile(profileId);
    }

    // 2. Enhance enemy object with profile data for this turn
    const enemyWithProfile = { ...enemy, aiProfile: profile };

    // 3. Update Memory/Perception (simplified for now)
    const perceptionContext = this.updatePerception(enemyWithProfile);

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

    // 5. Execute Behavior Tree
    const tree = this.getBehaviorTree(profile.behavior_tree);
    try {
      const result = await tree.execute(context);
      console.log(`[AI] Tree execution result: ${result}`);
    } catch (error) {
      console.error('[AI] Error executing behavior tree:', error);
    }

    // 6. End Turn
    this.dispatch({ type: 'END_AI_TURN', payload: { enemyId: enemy.id } });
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
        new Action('Idle', () => NodeStatus.SUCCESS)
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
            new Action('Idle', () => NodeStatus.SUCCESS)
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
      new Action('Idle', () => NodeStatus.SUCCESS)
    ]);
  }

  updatePerception(enemy) {
    // Find visible targets using Line of Sight
    // Check if gameState exposes visibleCells or we can compute LOS
    // For now, we iterate all characters and check simple distance + wall obstruction

    // Get all player characters - prioritize characters array (tokens with grid positions)
    // over playerCharacters Map (base character data without positions)
    let allTargets = [];
    
    // PRIORITY 1: Check characters array for player tokens (isPlayer: true)
    // This is where TutorialFight and Gauntlet mode spawn player characters WITH grid positions
    if (this.gameState.characters && Array.isArray(this.gameState.characters)) {
      const characterTargets = this.gameState.characters.filter(c => {
        if (!c.isPlayer) return false; // Only player characters are valid targets
        const hp = c.hp || c.hitPoints?.current || 0;
        return hp > 0;
      });
      allTargets.push(...characterTargets);
    }
    
    // PRIORITY 2: If no tokens found, fallback to playerCharacters Map
    // But try to merge grid positions from characters array if available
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
    
    console.log(`[AI] Found ${allTargets.length} potential targets for ${enemy.name}`);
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
    
    console.log(`[AI] ${enemy.name} vision range: ${visionRange} squares (${visionRange * 5}ft)`);
    console.log(`[AI] ${enemy.name} position: (${enemy.gridX}, ${enemy.gridY})`);
    
    // Check if we have valid position for the enemy
    if (enemy.gridX === undefined || enemy.gridY === undefined) {
      console.warn(`[AI] ${enemy.name} has no valid grid position!`);
      return { visibleTargets: [], closestTarget: null };
    }
    
    // Check if we have any walls to do LOS against
    const hasWalls = this.gameState.mapWalls && this.gameState.mapWalls.length > 0;
    console.log(`[AI] Map has ${hasWalls ? this.gameState.mapWalls.length : 0} walls for LOS check`);

    // Simple LOS check: center-to-center raycast against walls
    // We use the wallBlocksMovement check as a proxy for sight if wall.sight is not available
    // Or better, iterate walls and check intersection
    // Reusing wallBlocksMovement logic which checks walls for collision

    for (const target of allTargets) {
        // Validate target has grid position
        if (target.gridX === undefined || target.gridY === undefined) {
          console.log(`[AI] Skipping target ${target.name} - no grid position`);
          continue;
        }
        
        // Check distance against monster's actual vision range
        const dist = this.calculateDistance(enemy, target);
        console.log(`[AI] Distance to ${target.name} at (${target.gridX}, ${target.gridY}): ${dist.toFixed(1)} squares`);
        if (dist > visionRange) {
          console.log(`[AI] Target ${target.name} too far (${dist.toFixed(1)} > ${visionRange})`);
          continue;
        }

        // Check LOS
        // We use wallBlocksMovement which detects if a wall blocks the line segment
        // This is a "good enough" approximation for LOS in this context
        // Ideally we would use wallBlocksSight but we need coordinate transforms.
        // wallBlocksMovement handles transformations.
        // We iterate all walls below to check this properly.

        // Let's check if ANY wall blocks sight
        let isVisible = true;
        if (this.gameState.mapWalls) {
            for (const wall of this.gameState.mapWalls) {
                // Check if wall blocks sight (sight === 20 or closed door)
                // 0 = transparent, 20 = blocks sight
                const blocksSight = (wall.sight === 20) || ( (wall.door === 1 || wall.door === 2) && (wall.ds === 0 || wall.ds === 2) );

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
                         break;
                     }
                }
            }
        }

        if (isVisible) {
            visibleTargets.push(target);
            console.log(`[AI] Target ${target.name} at (${target.gridX}, ${target.gridY}) is VISIBLE`);
        } else {
            console.log(`[AI] Target ${target.name} at (${target.gridX}, ${target.gridY}) blocked by wall`);
        }
    }

    console.log(`[AI] ${enemy.name} has ${visibleTargets.length} visible targets after LOS check`);

    // Find closest among visible
    let closest = null;
    let minDist = Infinity;

    visibleTargets.forEach(t => {
      const dist = this.calculateDistance(enemy, t);
      if (dist < minDist) {
        minDist = dist;
        closest = t;
      }
    });

    console.log(`[AI] ${enemy.name} closest target: ${closest ? closest.name : 'NONE'}`);
    
    return {
      visibleTargets: visibleTargets,
      closestTarget: closest
    };
  }

  // --- Primitives used by Leaf Nodes ---

  hasTarget(context) {
    return !!context.perception.closestTarget;
  }

  canAttackTarget(context) {
    const target = context.perception.closestTarget;
    if (!target) return false;
    const dist = this.calculateDistance(context.actor, target);

    // Get the best attack action and its range
    const attackRange = this.getBestAttackRange(context.actor);
    
    console.log(`[AI] ${context.actor.name} checking attack range: ${attackRange.range} squares (${attackRange.type}), distance to target: ${dist.toFixed(1)}`);
    
    return dist <= attackRange.range;
  }

  /**
   * Parse action entries to determine weapon range
   * @param {Object} actor - The actor entity
   * @returns {Object} { range: number (in grid squares), type: 'melee'|'ranged' }
   */
  getBestAttackRange(actor) {
    const actions = actor.template?.actions || actor.actions || [];
    
    let bestMeleeRange = 1.5; // Default 5ft reach = 1 square + adjacency
    let bestRangedRange = 0;
    
    for (const action of actions) {
      if (action.name === 'Multiattack') continue;
      
      // Check entries for range info
      const entries = action.entries || [];
      for (const entry of entries) {
        if (typeof entry !== 'string') continue;
        
        // Parse melee weapon attack with reach
        // Example: "{@atk mw} {@hit 4} to hit, reach 5 ft., one target."
        const meleeMatch = entry.match(/reach\s+(\d+)\s*ft/i);
        if (meleeMatch) {
          const reachFt = parseInt(meleeMatch[1]);
          const reachSquares = Math.floor(reachFt / 5) + 0.5; // Add 0.5 for adjacency tolerance
          bestMeleeRange = Math.max(bestMeleeRange, reachSquares);
        }
        
        // Parse ranged weapon attack
        // Example: "{@atk rw} {@hit 4} to hit, range 80/320 ft., one target."
        const rangedMatch = entry.match(/range\s+(\d+)\/(\d+)\s*ft/i);
        if (rangedMatch) {
          const normalRange = parseInt(rangedMatch[1]);
          const normalSquares = Math.floor(normalRange / 5);
          bestRangedRange = Math.max(bestRangedRange, normalSquares);
        }
        
        // Also check for simple range notation
        // Example: "range 30 ft."
        const simpleRangeMatch = entry.match(/range\s+(\d+)\s*ft/i);
        if (simpleRangeMatch && !rangedMatch) {
          const rangeFt = parseInt(simpleRangeMatch[1]);
          const rangeSquares = Math.floor(rangeFt / 5);
          bestRangedRange = Math.max(bestRangedRange, rangeSquares);
        }
      }
      
      // Also check legacy action format
      if (action.type === 'melee' && action.reach) {
        const reachSquares = Math.floor(action.reach / 5) + 0.5;
        bestMeleeRange = Math.max(bestMeleeRange, reachSquares);
      }
      if (action.type === 'ranged' && action.range) {
        const rangeSquares = Math.floor(action.range / 5);
        bestRangedRange = Math.max(bestRangedRange, rangeSquares);
      }
    }
    
    // Return the best available range (prefer ranged if available)
    if (bestRangedRange > 0) {
      return { range: bestRangedRange, type: 'ranged' };
    }
    return { range: bestMeleeRange, type: 'melee' };
  }

  async performAttack(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.FAILURE;

    console.log(`[AI] Attacking ${target.name}`);

    // Find an action to use (prefer Multiattack if available, otherwise first melee weapon)
    const actions = context.actor.template?.actions || []; // Use template actions if available

    // Fallback to legacy actions array if template not present
    const actionList = actions.length > 0 ? actions : (context.actor.actions || []);

    // Find a melee weapon action
    const attackAction = actionList.find(a =>
        a.name !== 'Multiattack' &&
        (a.type === 'melee' || a.name.toLowerCase().includes('melee') || a.entries?.some(e => e.includes('Melee Weapon Attack')))
    ) || actionList[0];
    
    // Get target AC for display
    const targetAC = target.ac || target.armorClass || 10;
    
    // Get attack bonus from action
    let attackBonus = 0;
    if (attackAction?.entries) {
      for (const entry of attackAction.entries) {
        if (typeof entry === 'string') {
          const hitMatch = entry.match(/\{@hit\s+(\d+)\}/i);
          if (hitMatch) {
            attackBonus = parseInt(hitMatch[1]);
            break;
          }
        }
      }
    }
    if (!attackBonus && attackAction?.toHit) {
      attackBonus = attackAction.toHit;
    }
    
    // Get damage info for display
    let damageInfo = 'damage';
    if (attackAction?.entries) {
      for (const entry of attackAction.entries) {
        if (typeof entry === 'string') {
          const damageMatch = entry.match(/\{@damage\s+([^}]+)\}/i);
          if (damageMatch) {
            damageInfo = damageMatch[1];
            break;
          }
        }
      }
    }
    if (attackAction?.damage) {
      damageInfo = attackAction.damage;
    }
    
    // Show detailed AI action notification
    this.dispatch({
        type: 'SHOW_ACTION_RESULT_POPUP',
        payload: {
          actorName: context.actor.name,
          actorToken: context.actor.portraitPath,
          actionName: attackAction?.name || 'Attack',
          actionIcon: '⚔️',
          targetName: target.name,
          targetToken: target.portraitPath,
          modifier: attackBonus,
          effectDescription: `Target AC: ${targetAC} | Attack: +${attackBonus} | Damage: ${damageInfo}`,
          isAIAction: true,
          requireConfirmation: false // AI actions auto-dismiss
        }
    });

    if (attackAction) {
        this.weaponSystem.executeAttack(context.actor, attackAction, target);
    } else {
        // Fallback for legacy/simple entities
        let damage = context.actor.attackDamage || 2;
        const allies = this.gameState.enemies.filter(e => {
          const eHp = e.hp ?? e.hitPoints?.current ?? 0;
          return e.id !== context.actor.id && eHp > 0;
        });
        const hasAdjacentAlly = allies.some(ally => this.calculateDistance(ally, target) <= 1.5);
        const role = context.actor.aiProfile?.role;
        const profileId = context.actor.aiProfile?.id;

        if (hasAdjacentAlly && (role === 'skirmisher' || profileId === 'goblin_basic_v1')) {
            damage += 2;
        }

        const targetCurrentHp = target.hp ?? target.hitPoints?.current ?? 0;
        const newHp = Math.max(0, targetCurrentHp - damage);
        this.dispatch({ type: 'UPDATE_HP', payload: { entityId: target.id, newHp: newHp } });
        this.dispatch({ type: 'ADD_MESSAGE', payload: `[AI] ${context.actor.name} attacks ${target.name} for ${damage} damage!` });
    }

    await this.delay(2500); // Animation delay - give player time to read popup
    return NodeStatus.SUCCESS;
  }

  /**
   * New method to perform a spell cast using the SpellCastingSystem
   */
  async performCasterLogic(context) {
      // Find a valid spell to cast
      const target = context.perception.closestTarget;
      if (!target) return NodeStatus.FAILURE;

      const spells = context.actor.spells || [];
      if (spells.length === 0) return NodeStatus.FAILURE;

      // Simple selection: pick highest level available spell that has range
      // (In a real system, Utility Scoring would pick the best spell)
      const spell = spells[0]; // Placeholder logic

      if (!spell) return NodeStatus.FAILURE;

      // Check range
      const dist = this.calculateDistance(context.actor, target);
      // TODO: Check spell range against dist

      return this.performCast(context, spell.name || spell.id);
  }

  async performCast(context, spellId) {
      const target = context.perception.closestTarget;
      if (!target) return NodeStatus.FAILURE;

      // Find the spell in the actor's list
      const spell = context.actor.spells?.find(s => s.id === spellId || s.name === spellId);
      if (!spell) {
          console.warn(`[AI] Spell ${spellId} not found for ${context.actor.name}`);
          return NodeStatus.FAILURE;
      }

      // Use SpellCastingSystem to execute
      const result = this.spellSystem.executeSpell(spell, context.actor, [target], spell.level || 1);

      // Log result
      this.dispatch({
        type: 'ADD_MESSAGE',
        payload: `[AI] ${context.actor.name} casts ${spell.name} on ${target.name}`
      });

      await this.delay(1000);
      return NodeStatus.SUCCESS;
  }

  async moveToTarget(context) {
    const target = context.perception.closestTarget;
    if (!target) return NodeStatus.FAILURE;

    console.log(`[AI] Moving towards ${target.name}`);

    // Get the attack range for this actor to know when to stop
    const attackRange = this.getBestAttackRange(context.actor);
    const desiredDistance = attackRange.range; // Stop at attack range
    
    // Check preferred distance for casters (they want to stay at range)
    const preferredDistance = context.actor.aiProfile?.tactics?.preferred_distance || desiredDistance;
    const currentDist = this.calculateDistance(context.actor, target);

    // If we're already in attack range, don't move
    if (currentDist <= desiredDistance) {
        console.log(`[AI] Already within attack range (${desiredDistance}), not moving.`);
        return NodeStatus.SUCCESS;
    }

    const path = this.calculatePath(context.actor, target);

    if (!path || path.length < 2) {
        console.log('[AI] No path to target');
        return NodeStatus.FAILURE;
    }

    // Determine movement speed (default 30ft = 6 squares, simplified)
    // Handle speed as object {walk, fly, swim, climb} or number
    const rawSpeed = context.actor.speed;
    const speedValue = typeof rawSpeed === 'object' ? (rawSpeed?.walk || 30) : (rawSpeed || 30);
    const speed = Math.floor(speedValue / 5);
    const maxSteps = Math.min(path.length - 1, speed);

    // Select the enemy first to ensure MOVE_CHARACTER works
    this.dispatch({ type: 'SELECT_CHARACTER', payload: context.actor });
    
    // Get all occupied cells (by living creatures) to avoid ending on them
    const occupiedCells = this.getOccupiedCells();
    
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

    // Move step by step up to speed
    let lastValidStep = null;
    for (let i = 1; i <= maxSteps; i++) {
        const nextStep = path[i];
        
        // Check if this cell is occupied by a living creature
        const cellKey = `${nextStep.gridX},${nextStep.gridY}`;
        const isOccupied = occupiedCells.has(cellKey);
        
        // Check distance to target from this step
        const distFromStep = this.calculateDistance(nextStep, target);
        
        // If we're within melee range (adjacent), stop here - don't go ON the target
        if (distFromStep <= 1.5) {
            // Don't move onto or past the target for melee
            if (isOccupied) {
                console.log(`[AI] Cell (${nextStep.gridX}, ${nextStep.gridY}) is occupied, stopping at last valid position`);
                break;
            }
            // This is adjacent to target, good place to stop
            console.log(`[AI] Reached adjacent position to target at (${nextStep.gridX}, ${nextStep.gridY})`);
            lastValidStep = nextStep;
            break;
        }
        
        // Don't end turn on occupied cells
        if (isOccupied) {
            console.log(`[AI] Cell (${nextStep.gridX}, ${nextStep.gridY}) is occupied, passing through`);
            // We can pass through but not end here - continue if not last step
            if (i === maxSteps) {
                // This is our last step and it's occupied, use last valid instead
                break;
            }
            continue; // Skip this as valid ending position but path through
        }

        // Check if next step is a closed door
        const prevStep = path[i-1];
        const isDoor = this.isClosedDoor(prevStep.gridX, prevStep.gridY, nextStep.gridX, nextStep.gridY);

        if (isDoor) {
            console.log('[AI] Opening door', isDoor);
            this.dispatch({ type: 'TOGGLE_DOOR', payload: isDoor });
            await this.delay(500);
            return NodeStatus.SUCCESS;
        }

        lastValidStep = nextStep;
        
        this.dispatch({
            type: 'MOVE_CHARACTER',
            payload: {
              gridX: nextStep.gridX,
              gridY: nextStep.gridY
            }
        });
        
        // Notify what monster is doing (only once, not per step)

        await this.delay(400);
    }

    await this.delay(1500); // Give player time to see move result
    return NodeStatus.SUCCESS;
  }
  
  /**
   * Get a Set of all cells occupied by living creatures
   */
  getOccupiedCells() {
    const occupied = new Set();
    
    // Add all player positions
    if (this.gameState.characters) {
      this.gameState.characters.forEach(c => {
        if (c.gridX !== undefined && c.gridY !== undefined) {
          const hp = c.hp || c.hitPoints?.current || 0;
          if (hp > 0) { // Only living creatures block
            occupied.add(`${c.gridX},${c.gridY}`);
          }
        }
      });
    }
    
    // Add all enemy positions
    if (this.gameState.enemies) {
      this.gameState.enemies.forEach(e => {
        if (e.gridX !== undefined && e.gridY !== undefined) {
          const eHp = e.hp ?? e.hitPoints?.current ?? 0;
          if (eHp > 0) { // Only living creatures block
            occupied.add(`${e.gridX},${e.gridY}`);
          }
        }
      });
    }
    
    return occupied;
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
        console.log(`[AI] Scored ${action.type} (${action.strategy}): ${score}`);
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

      for (const n of neighbors) {
          // Check boundaries roughly
          if (n.x < 0 || n.y < 0 || n.x >= this.gameState.gridConfiguration.gridColumns || n.y >= this.gameState.gridConfiguration.gridRows) {
              continue;
          }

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
           console.log(`[AI] Retreating to (${bestSpot.x}, ${bestSpot.y})`);
           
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
              gridX: bestSpot.x,
              gridY: bestSpot.y
            }
           });
           await this.delay(2000); // Give player time to see retreat
           return NodeStatus.SUCCESS;
      }

      console.log('[AI] Cannot retreat, holding position');
      return NodeStatus.FAILURE;
  }

  calculateDistance(entity1, entity2) {
    // Use Chebyshev distance for grid-based range calculations
    // In D&D 5e, diagonal adjacent squares are still 5ft away (1 square)
    const dx = Math.abs(entity1.gridX - entity2.gridX);
    const dy = Math.abs(entity1.gridY - entity2.gridY);
    return Math.max(dx, dy);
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
}

export async function executeNewAITurn(enemy, gameState, dispatch) {
  const controller = new NewAIController(gameState, dispatch);
  await controller.executeAITurn(enemy);
}
