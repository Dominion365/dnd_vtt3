
import { executeNewAITurn } from './ai/NewAIController';

export class AIController {
  constructor(gameState, dispatch) {
    this.gameState = gameState;
    this.dispatch = dispatch;
  }

  async executeAITurn(enemy) {
    // Delegate to the new AI system
    await executeNewAITurn(enemy, this.gameState, this.dispatch);
  }

  // Helper methods are kept for compatibility if other systems call them directly,
  // though NewAIController implements its own versions.

  async performMove(enemy, destination) {
    console.log(`[AI] ${enemy.name} moves to (${destination.gridX}, ${destination.gridY})`);
    
    this.dispatch({
      type: 'MOVE_ENEMY',
      payload: {
        enemyId: enemy.id,
        gridX: destination.gridX,
        gridY: destination.gridY
      }
    });

    await this.delay(500);
  }

  async performAttack(enemy, target) {
    if (!target) return;

    console.log(`[AI] ${enemy.name} attacks ${target.role || target.name}`);
    
    this.dispatch({
      type: 'ENEMY_ATTACK',
      payload: {
        attackerId: enemy.id,
        targetId: target.id,
        damage: enemy.attackDamage
      }
    });

    await this.delay(800);
  }

  calculateDistance(entity1, entity2) {
    return Math.sqrt(
      Math.pow(entity1.gridX - entity2.gridX, 2) + 
      Math.pow(entity1.gridY - entity2.gridY, 2)
    );
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export function createAIController(gameState, dispatch) {
  return new AIController(gameState, dispatch);
}

export async function executeAllEnemyTurns(gameState, dispatch) {
  const aiController = new AIController(gameState, dispatch);
  
  const aliveEnemies = gameState.enemies.filter(enemy => enemy.hp > 0);
  
  for (const enemy of aliveEnemies) {
    await aiController.executeAITurn(enemy);
  }
  
  dispatch({ type: 'END_ENEMY_PHASE' });
}
