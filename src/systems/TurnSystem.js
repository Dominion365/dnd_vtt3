import { rollDice, getSkillDiceNotation } from '../utils/dice';

export const ACTION_TYPES = {
  MOVE: 'move',
  SHOOT: 'shoot',
  STRIKE: 'strike',
  THROW_GRENADE: 'throw_grenade',
  USE_ABILITY: 'use_ability',
  RELOAD: 'reload',
  INTERACT: 'interact',
  REST: 'rest',
  END_TURN: 'end_turn'
};

export const MAX_ACTIONS_PER_TURN = 2;
export const BASE_MOVEMENT_RANGE = 4;
export const SUCCESS_THRESHOLD = 8;

export class TurnSystem {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
    this.turnOrder = [];
    this.currentTurnIndex = 0;
    this.round = 0;
    this.combatActive = false;
  }

  startCombat() {
    console.log('[Turn] Starting combat');

    this.round = 1;
    this.combatActive = true;
    this.turnOrder = this.rollInitiative();
    this.currentTurnIndex = 0;

    this.dispatch({
      type: 'START_COMBAT',
      payload: {
        turnOrder: this.turnOrder,
        round: this.round
      }
    });

    this.startNextTurn();
  }

  rollInitiative() {
    const allCombatants = [
      ...this.gameState.characters.filter(c => c.hp > 0),
      ...this.gameState.enemies.filter(e => e.hp > 0)
    ];

    const initiativeRolls = allCombatants.map(combatant => {
      const agilityNotation = getSkillDiceNotation(combatant, 'agility');
      const roll = rollDice(agilityNotation);

      return {
        entity: combatant,
        initiative: roll.total,
        roll: roll
      };
    });

    initiativeRolls.sort((a, b) => b.initiative - a.initiative);

    console.log('[Turn] Initiative order:',
      initiativeRolls.map(r => `${r.entity.role || r.entity.name}: ${r.initiative}`).join(', ')
    );

    return initiativeRolls;
  }

  startNextTurn() {
    if (this.currentTurnIndex >= this.turnOrder.length) {
      this.endRound();
      return;
    }

    const currentTurn = this.turnOrder[this.currentTurnIndex];
    const entity = currentTurn.entity;

    this.dispatch({
      type: 'START_TURN',
      payload: {
        entityId: entity.id,
        isPlayer: entity.isPlayer,
        actionsRemaining: MAX_ACTIONS_PER_TURN,
        round: this.round
      }
    });

    console.log(`[Turn] ${entity.role || entity.name}'s turn (${MAX_ACTIONS_PER_TURN} actions)`);

    if (!entity.isPlayer) {
      const aiEnabled = this.gameState.settings?.enableEnemyAI !== false;
      if (aiEnabled) {
        setTimeout(() => this.executeAITurn(entity), 1000);
      } else {
        console.log(`[Turn] AI disabled, waiting for manual input for ${entity.name}`);
      }
    }
  }

  async executeAITurn(enemy) {
    console.log(`[Turn] Executing AI turn for ${enemy.name}`);

    this.dispatch({
      type: 'EXECUTE_AI_TURN',
      payload: {
        enemyId: enemy.id
      }
    });
  }

  canPerformAction(entity, actionType) {
    const actionsRemaining = entity.actionsRemaining || 0;

    if (actionsRemaining <= 0) {
      return {
        canPerform: false,
        reason: 'No actions remaining this turn'
      };
    }

    return { canPerform: true };
  }

  performAction(entity, actionType, data = {}) {
    const check = this.canPerformAction(entity, actionType);

    if (!check.canPerform) {
      console.warn(`[Turn] Cannot perform action: ${check.reason}`);
      return false;
    }

    this.dispatch({
      type: 'PERFORM_ACTION',
      payload: {
        entityId: entity.id,
        actionType,
        data,
        isPlayer: entity.isPlayer
      }
    });

    console.log(`[Turn] ${entity.role || entity.name} performed ${actionType}`);

    return true;
  }

  endTurnEarly(entity) {
    const actionsRemaining = entity.actionsRemaining || 0;

    if (actionsRemaining > 0) {
      const bonusGained = actionsRemaining;

      this.dispatch({
        type: 'EARLY_TURN_END_BONUS',
        payload: {
          entityId: entity.id,
          isPlayer: entity.isPlayer,
          bonusAmount: bonusGained
        }
      });

      console.log(`[Turn] ${entity.role || entity.name} ends turn early, gaining ${bonusGained} SP/HP`);
    }

    this.endTurn(entity);
  }

  endTurn(entity) {
    console.log(`[Turn] ${entity.role || entity.name} ends their turn`);

    this.dispatch({
      type: 'END_TURN',
      payload: {
        entityId: entity.id,
        isPlayer: entity.isPlayer
      }
    });

    this.currentTurnIndex++;
    this.startNextTurn();
  }

  endRound() {
    console.log(`[Turn] Round ${this.round} ended`);

    this.dispatch({
      type: 'END_ROUND',
      payload: {
        round: this.round
      }
    });

    this.round++;
    this.currentTurnIndex = 0;

    this.cleanupDefeatedEntities();

    if (this.checkCombatEnd()) {
      this.endCombat();
      return;
    }

    this.turnOrder = this.turnOrder.filter(turn => turn.entity.hp > 0);

    console.log(`[Turn] Starting round ${this.round}`);
    this.startNextTurn();
  }

  cleanupDefeatedEntities() {
    this.turnOrder = this.turnOrder.filter(turn => turn.entity.hp > 0);
  }

  checkCombatEnd() {
    const aliveEnemies = this.gameState.enemies.filter(e => e.hp > 0);
    const alivePlayers = this.gameState.characters.filter(c => c.hp > 0);

    if (aliveEnemies.length === 0) {
      console.log('[Turn] All enemies defeated - Victory!');
      return true;
    }

    if (alivePlayers.length === 0) {
      console.log('[Turn] All players defeated - Defeat!');
      return true;
    }

    return false;
  }

  endCombat() {
    console.log('[Turn] Combat ended');

    const aliveEnemies = this.gameState.enemies.filter(e => e.hp > 0);
    const victory = aliveEnemies.length === 0;

    this.dispatch({
      type: 'END_COMBAT',
      payload: {
        victory,
        round: this.round
      }
    });

    this.combatActive = false;
    this.turnOrder = [];
    this.currentTurnIndex = 0;
    this.round = 0;
  }

  getCurrentTurn() {
    if (this.currentTurnIndex >= this.turnOrder.length) {
      return null;
    }
    return this.turnOrder[this.currentTurnIndex];
  }

  getNextTurn() {
    const nextIndex = this.currentTurnIndex + 1;
    if (nextIndex >= this.turnOrder.length) {
      return this.turnOrder[0];
    }
    return this.turnOrder[nextIndex];
  }

  getTurnOrder() {
    return [...this.turnOrder];
  }

  isEntityTurn(entityId) {
    const currentTurn = this.getCurrentTurn();
    return currentTurn && currentTurn.entity.id === entityId;
  }

  getRemainingActions(entity) {
    return entity.actionsRemaining || 0;
  }

  hasActionsRemaining(entity) {
    return this.getRemainingActions(entity) > 0;
  }

  skipTurn(entity) {
    console.log(`[Turn] ${entity.role || entity.name} skips their turn`);
    this.endTurn(entity);
  }

  reorderInitiative() {
    this.turnOrder = this.rollInitiative();
    this.currentTurnIndex = 0;

    this.dispatch({
      type: 'REORDER_INITIATIVE',
      payload: {
        turnOrder: this.turnOrder
      }
    });
  }
}

export function createTurnSystem(gameState, dispatch) {
  return new TurnSystem(gameState, dispatch);
}

export function calculateExtendedMovement(agilityRoll) {
  const successes = agilityRoll.rolls.filter(roll => roll >= SUCCESS_THRESHOLD).length;
  return successes * 2;
}

export function canMoveExtended(entity) {
  return entity.sp > 0;
}