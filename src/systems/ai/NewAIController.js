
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

    // Get all player characters - handle both Map and array formats
    let allTargets = [];
    if (this.gameState.playerCharacters instanceof Map) {
      allTargets = Array.from(this.gameState.playerCharacters.values()).filter(c => {
        const hp = c.hp || c.hitPoints?.current || 0;
        return hp > 0;
      });
    } else if (this.gameState.characters) {
      allTargets = this.gameState.characters.filter(c => c.hp > 0);
    }
    const visibleTargets = [];

    // Simple LOS check: center-to-center raycast against walls
    // We use the wallBlocksMovement check as a proxy for sight if wall.sight is not available
    // Or better, iterate walls and check intersection
    // Reusing wallBlocksMovement logic which checks walls for collision

    for (const target of allTargets) {
        // Check distance first (e.g. visual range 60ft = 12 squares)
        const dist = this.calculateDistance(enemy, target);
        if (dist > 12) continue;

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
        }
    }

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

    // Check weapon range
    // Simplified: melee = 1.5 grid units
    return dist <= 1.5;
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

    if (attackAction) {
        this.weaponSystem.executeAttack(context.actor, attackAction, target);
    } else {
        // Fallback for legacy/simple entities
        let damage = context.actor.attackDamage || 2;
        const allies = this.gameState.enemies.filter(e => e.id !== context.actor.id && e.hp > 0);
        const hasAdjacentAlly = allies.some(ally => this.calculateDistance(ally, target) <= 1.5);
        const role = context.actor.aiProfile?.role;
        const profileId = context.actor.aiProfile?.id;

        if (hasAdjacentAlly && (role === 'skirmisher' || profileId === 'goblin_basic_v1')) {
            damage += 2;
        }

        const newHp = Math.max(0, target.hp - damage);
        this.dispatch({ type: 'UPDATE_HP', payload: { entityId: target.id, newHp: newHp } });
        this.dispatch({ type: 'ADD_MESSAGE', payload: `[AI] ${context.actor.name} attacks ${target.name} for ${damage} damage!` });
    }

    await this.delay(800); // Animation delay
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

    // Check preferred distance for casters
    const preferredDistance = context.actor.aiProfile?.tactics?.preferred_distance || 1;
    const currentDist = this.calculateDistance(context.actor, target);

    if (currentDist <= preferredDistance && context.actor.role !== 'brute') {
        console.log(`[AI] Within preferred distance (${preferredDistance}), holding position.`);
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

    // Move step by step up to speed
    for (let i = 1; i <= maxSteps; i++) {
        const nextStep = path[i];

        // Check if next step is a closed door
        // Note: We pass the previous step (or current actor pos for first step) as "from"
        const prevStep = path[i-1];
        const isDoor = this.isClosedDoor(prevStep.gridX, prevStep.gridY, nextStep.gridX, nextStep.gridY);

        if (isDoor) {
            console.log('[AI] Opening door', isDoor);
            this.dispatch({ type: 'TOGGLE_DOOR', payload: isDoor });
            await this.delay(500);
            // Stop movement after opening door (uses action)
            return NodeStatus.SUCCESS;
        }

        this.dispatch({
            type: 'MOVE_CHARACTER',
            payload: {
              gridX: nextStep.gridX,
              gridY: nextStep.gridY
            }
        });

        await this.delay(300); // Faster steps
    }

    return NodeStatus.SUCCESS;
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
    if (context.actor.hp / context.actor.maxHp < 0.3) {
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

      // Simple retreat: Move to a neighbor further from target
      const actor = context.actor;
      const neighbors = [
          { x: actor.gridX + 1, y: actor.gridY },
          { x: actor.gridX - 1, y: actor.gridY },
          { x: actor.gridX, y: actor.gridY + 1 },
          { x: actor.gridX, y: actor.gridY - 1 }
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
           this.dispatch({ type: 'SELECT_CHARACTER', payload: context.actor });
           this.dispatch({
            type: 'MOVE_CHARACTER',
            payload: {
              gridX: bestSpot.x,
              gridY: bestSpot.y
            }
           });
           await this.delay(500);
           return NodeStatus.SUCCESS;
      }

      console.log('[AI] Cannot retreat, holding position');
      return NodeStatus.FAILURE;
  }

  calculateDistance(entity1, entity2) {
    return Math.sqrt(
      Math.pow(entity1.gridX - entity2.gridX, 2) +
      Math.pow(entity1.gridY - entity2.gridY, 2)
    );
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
