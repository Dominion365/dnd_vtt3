import { findPath } from '../utils/pathfinding';
import { gridSize } from '../config/characters';

const AI_BEHAVIORS = {
  aggressive_melee: 'aggressive_melee',
  cautious_ranged: 'cautious_ranged',
  flanker: 'flanker',
  berserker: 'berserker',
  pack_hunter: 'pack_hunter',
  defensive: 'defensive'
};

export class EnemyAI {
  constructor(enemy, allCharacters, allEnemies, mapData, gridSize = 60, gridOffsetX = 0, gridOffsetY = 0, gridConfiguration = null) {
    this.enemy = enemy;
    this.allCharacters = allCharacters;
    this.allEnemies = allEnemies;
    this.mapData = mapData;
    this.gridSize = gridSize;
    this.gridOffsetX = gridOffsetX;
    this.gridOffsetY = gridOffsetY;
    this.gridConfiguration = gridConfiguration;
    this.aiType = this.determineAIType(enemy.role);
  }

  determineAIType(role) {
    const aiMapping = {
      'Soldier': AI_BEHAVIORS.cautious_ranged,
      'Cyberdog': AI_BEHAVIORS.pack_hunter,
      'Punk': AI_BEHAVIORS.aggressive_melee
    };
    return aiMapping[role] || AI_BEHAVIORS.aggressive_melee;
  }

  calculateDistance(pos1, pos2) {
    return Math.sqrt(
      Math.pow(pos1.gridX - pos2.gridX, 2) + 
      Math.pow(pos1.gridY - pos2.gridY, 2)
    );
  }

  findNearestPlayer() {
    let nearest = null;
    let minDistance = Infinity;

    this.allCharacters.forEach(char => {
      if (char.isPlayer && char.hp > 0) {
        const distance = this.calculateDistance(this.enemy, char);
        if (distance < minDistance) {
          minDistance = distance;
          nearest = char;
        }
      }
    });

    return { target: nearest, distance: minDistance };
  }

  findAlliesNearby(radius = 3) {
    return this.allEnemies.filter(ally => {
      if (ally.id === this.enemy.id || ally.hp <= 0) return false;
      const distance = this.calculateDistance(this.enemy, ally);
      return distance <= radius;
    });
  }

  isPositionSafe(gridX, gridY) {
    const threateningPlayers = this.allCharacters.filter(char => {
      if (!char.isPlayer || char.hp <= 0) return false;
      const distance = this.calculateDistance({ gridX, gridY }, char);
      return distance <= 2;
    });
    return threateningPlayers.length === 0;
  }

  findFlankingPosition(target) {
    const potentialPositions = [];
    
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        
        const newX = target.gridX + dx;
        const newY = target.gridY + dy;
        
        const otherAlliesAttacking = this.allEnemies.filter(ally => {
          if (ally.id === this.enemy.id || ally.hp <= 0) return false;
          const distToTarget = this.calculateDistance(ally, target);
          return distToTarget <= 1.5;
        });

        if (otherAlliesAttacking.length > 0) {
          potentialPositions.push({
            gridX: newX,
            gridY: newY,
            score: otherAlliesAttacking.length
          });
        }
      }
    }

    potentialPositions.sort((a, b) => b.score - a.score);
    return potentialPositions[0] || null;
  }

  decideMoveAndAttack() {
    const { target, distance } = this.findNearestPlayer();
    
    if (!target) {
      return { action: 'idle', target: null, destination: null };
    }

    switch (this.aiType) {
      case AI_BEHAVIORS.aggressive_melee:
        return this.aggressiveMeleeBehavior(target, distance);
      
      case AI_BEHAVIORS.cautious_ranged:
        return this.cautiousRangedBehavior(target, distance);
      
      case AI_BEHAVIORS.flanker:
        return this.flankerBehavior(target, distance);
      
      case AI_BEHAVIORS.berserker:
        return this.berserkerBehavior(target, distance);
      
      case AI_BEHAVIORS.pack_hunter:
        return this.packHunterBehavior(target, distance);
      
      case AI_BEHAVIORS.defensive:
        return this.defensiveBehavior(target, distance);
      
      default:
        return this.aggressiveMeleeBehavior(target, distance);
    }
  }

  aggressiveMeleeBehavior(target, distance) {
    if (distance <= 1.5) {
      return {
        action: 'attack',
        target: target,
        destination: null
      };
    } else {
      let path;
      try {
        // Extract occupied positions from characters and enemies
        const occupiedPositions = this.allCharacters.concat(this.allEnemies).map(char => ({
          gridX: char.gridX,
          gridY: char.gridY
        }));
        
        path = findPath(
          this.enemy.gridX,
          this.enemy.gridY,
          target.gridX,
          target.gridY,
          this.mapData.walls, // walls
          null, // maxDistance - no limit for AI movement
          this.mapData.width, // gridWidth - this will be overridden by gridConfiguration if provided
          this.mapData.height, // gridHeight - this will be overridden by gridConfiguration if provided
          this.gridSize,
          this.gridOffsetX,
          this.gridOffsetY,
          this.mapData, // mapDataDimensions
          false, // isFreeGrid
          null, // canvas
          this.gridConfiguration // gridConfiguration
        );
      } catch (error) {
        console.error('Error in pathfinding for enemy AI aggressive behavior:', error);
        path = null;
      }

      if (path && path.length > 1) {
        const moveSteps = Math.min(4, path.length - 1);
        return {
          action: 'move_and_attack',
          target: target,
          destination: path[moveSteps]
        };
      }

      return {
        action: 'move',
        target: null,
        destination: path && path.length > 1 ? path[1] : null
      };
    }
  }

  cautiousRangedBehavior(target, distance) {
    const optimalRange = 3;
    const minSafeDistance = 2;

    if (distance < minSafeDistance) {
      const retreatPositions = this.findRetreatPositions(target);
      if (retreatPositions.length > 0) {
        return {
          action: 'retreat_and_shoot',
          target: target,
          destination: retreatPositions[0]
        };
      }
    }

    if (distance <= optimalRange && distance >= minSafeDistance) {
      return {
        action: 'attack',
        target: target,
        destination: null
      };
    }

    let path;
    try {
      // Extract occupied positions from characters and enemies
      const occupiedPositions = this.allCharacters.concat(this.allEnemies).map(char => ({
        gridX: char.gridX,
        gridY: char.gridY
      }));
      
      path = findPath(
        this.enemy.gridX,
        this.enemy.gridY,
        target.gridX,
        target.gridY,
        this.mapData.walls, // walls
        null, // maxDistance - no limit for AI movement
        this.mapData.width, // gridWidth - this will be overridden by gridConfiguration if provided
        this.mapData.height, // gridHeight - this will be overridden by gridConfiguration if provided
        this.gridSize,
        this.gridOffsetX,
        this.gridOffsetY,
        this.mapData, // mapDataDimensions
        false, // isFreeGrid
        null, // canvas
        this.gridConfiguration // gridConfiguration
      );
    } catch (error) {
      console.error('Error in pathfinding for enemy AI cautious behavior:', error);
      path = null;
    }

    if (path && path.length > 1) {
      const targetDistance = Math.max(1, Math.min(optimalRange, path.length - 1));
      return {
        action: 'move',
        target: null,
        destination: path[targetDistance]
      };
    }

    return { action: 'idle', target: null, destination: null };
  }

  flankerBehavior(target, distance) {
    const flankingPos = this.findFlankingPosition(target);
    
    if (flankingPos && distance > 1.5) {
      return {
        action: 'flank',
        target: target,
        destination: flankingPos
      };
    }

    if (distance <= 1.5) {
      return {
        action: 'attack',
        target: target,
        destination: null
      };
    }

    return this.aggressiveMeleeBehavior(target, distance);
  }

  berserkerBehavior(target, distance) {
    const hpPercent = this.enemy.hp / this.enemy.maxHp;

    if (hpPercent < 0.3) {
      if (distance <= 1.5) {
        return {
          action: 'berserk_attack',
          target: target,
          destination: null
        };
      }
    }

    return this.aggressiveMeleeBehavior(target, distance);
  }

  packHunterBehavior(target, distance) {
    const nearbyAllies = this.findAlliesNearby(3);
    
    if (nearbyAllies.length >= 1) {
      const alliesNearTarget = nearbyAllies.filter(ally => {
        const distToTarget = this.calculateDistance(ally, target);
        return distToTarget <= 2;
      });

      if (alliesNearTarget.length > 0 || distance <= 1.5) {
        return {
          action: 'pack_attack',
          target: target,
          destination: null
        };
      }
    }

    if (distance > 1.5 && nearbyAllies.length === 0) {
      const nearestAlly = this.findNearestAlly();
      if (nearestAlly) {
        return {
          action: 'regroup',
          target: null,
          destination: { gridX: nearestAlly.gridX, gridY: nearestAlly.gridY }
        };
      }
    }

    return this.aggressiveMeleeBehavior(target, distance);
  }

  defensiveBehavior(target, distance) {
    const hpPercent = this.enemy.hp / this.enemy.maxHp;

    if (hpPercent < 0.5) {
      const safePositions = this.findSafePositions();
      if (safePositions.length > 0) {
        return {
          action: 'retreat',
          target: null,
          destination: safePositions[0]
        };
      }
    }

    if (distance <= this.enemy.attackRange || 2) {
      return {
        action: 'attack',
        target: target,
        destination: null
      };
    }

    return { action: 'hold_position', target: null, destination: null };
  }

  findRetreatPositions(threat) {
    const positions = [];
    
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const newX = this.enemy.gridX + dx;
        const newY = this.enemy.gridY + dy;
        
        const distFromThreat = this.calculateDistance({ gridX: newX, gridY: newY }, threat);
        const distFromCurrent = this.calculateDistance({ gridX: newX, gridY: newY }, this.enemy);
        
        if (distFromThreat > this.calculateDistance(this.enemy, threat) && 
            distFromCurrent <= 2 &&
            this.isPositionSafe(newX, newY)) {
          positions.push({ gridX: newX, gridY: newY, score: distFromThreat });
        }
      }
    }

    positions.sort((a, b) => b.score - a.score);
    return positions;
  }

  findSafePositions() {
    const positions = [];
    
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const newX = this.enemy.gridX + dx;
        const newY = this.enemy.gridY + dy;
        
        if (this.isPositionSafe(newX, newY)) {
          const distFromPlayers = this.allCharacters
            .filter(c => c.isPlayer && c.hp > 0)
            .reduce((sum, c) => sum + this.calculateDistance({ gridX: newX, gridY: newY }, c), 0);
          
          positions.push({ gridX: newX, gridY: newY, score: distFromPlayers });
        }
      }
    }

    positions.sort((a, b) => b.score - a.score);
    return positions;
  }

  findNearestAlly() {
    let nearest = null;
    let minDistance = Infinity;

    this.allEnemies.forEach(ally => {
      if (ally.id === this.enemy.id || ally.hp <= 0) return;
      const distance = this.calculateDistance(this.enemy, ally);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = ally;
      }
    });

    return nearest;
  }
}

export function executeEnemyTurn(enemy, allCharacters, allEnemies, mapData, gameState = null) {
  // Extract grid configuration from gameState if available
  const gridSize = gameState?.gridSize || 60;
 const gridOffsetX = gameState?.gridOffsetX || 0;
  const gridOffsetY = gameState?.gridOffsetY || 0;
  const gridConfiguration = gameState?.gridConfiguration || null;
  
  const ai = new EnemyAI(enemy, allCharacters, allEnemies, mapData, gridSize, gridOffsetX, gridOffsetY, gridConfiguration);
  return ai.decideMoveAndAttack();
}