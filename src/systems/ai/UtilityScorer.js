
/**
 * Utility Scorer
 *
 * Evaluates possible actions and assigns a score based on weighted heuristics.
 */

export class UtilityScorer {
  constructor() {
    this.scorers = {
      damage: this.scoreDamagePotential,
      survivability: this.scoreSurvivability,
      tactical: this.scoreTacticalValue,
      risk: this.scoreRisk,
      resource: this.scoreResourceCost,
      positioning: this.scorePositioning,
      cohesion: this.scoreCohesion,
      crowding: this.scoreCrowding
    };
  }

  /**
   * Score an action based on the actor's profile and context.
   * @param {Object} action - The candidate action (e.g., { type: 'attack', target: ... })
   * @param {Object} actor - The entity performing the action
   * @param {Object} context - Game state context (gameState, mapData, etc.)
   * @returns {number} The total utility score
   */
  scoreAction(action, actor, context) {
    const profile = actor.aiProfile || {};
    const weights = profile.weights || {
      damage: 1.0,
      survivability: 1.0,
      tactical: 1.0,
      risk: 1.0,
      resource: 1.0,
      positioning: 1.0,
      cohesion: 1.0,
      crowding: 1.0
    };

    let score = 0;

    // Add scores (Damage, Survivability, Tactical, Positioning)
    score += (this.scorers.damage(action, actor, context) * (weights.damage || 1.0));
    score += (this.scorers.survivability(action, actor, context) * (weights.survivability || 1.0));
    score += (this.scorers.tactical(action, actor, context) * (weights.tactical || 1.0));
    score += (this.scorers.positioning(action, actor, context) * (weights.positioning || 1.0));
    score += (this.scorers.cohesion(action, actor, context) * (weights.cohesion || 1.0));

    // Subtract scores (Risk, Resource Cost, Crowding)
    score -= (this.scorers.risk(action, actor, context) * (weights.risk || 1.0));
    score -= (this.scorers.resource(action, actor, context) * (weights.resource || 1.0));
    score -= (this.scorers.crowding(action, actor, context) * (weights.crowding || 1.0));

    // Apply Role Bias
    if (profile.role && action.roleTag === profile.role) {
      score *= 1.2; // 20% bonus for role-aligned actions
    }

    return score;
  }

  scoreDamagePotential(action, actor, context) {
    if (action.type !== 'attack' && action.type !== 'cast') return 0;

    // Simplified expected damage calculation
    const expectedDamage = action.estimatedDamage || 0;
    const hitChance = action.hitChance || 0.65; // Default assumption

    return expectedDamage * hitChance;
  }

  scoreSurvivability(action, actor, context) {
    let score = 0;

    if (action.type === 'heal') {
      const actorHp = actor.hp ?? actor.hitPoints?.current ?? 0;
      const actorMaxHp = actor.maxHp ?? actor.hitPoints?.max ?? 1;
      const hpDeficit = actorMaxHp - actorHp;
      const healAmount = Math.min(action.amount || 0, hpDeficit);
      score += healAmount * 1.5; // Healing is valuable
    }

    if (action.type === 'move' || action.type === 'retreat') {
      // If low HP, moving away is good
      const currentHp = actor.hp ?? actor.hitPoints?.current ?? 0;
      const maxHp = actor.maxHp ?? actor.hitPoints?.max ?? 1;
      if (currentHp / maxHp < 0.3) {
        // Check if destination is safer (simplified)
        score += 10;
      }
    }

    return score;
  }

  scoreTacticalValue(action, actor, context) {
    let score = 0;

    if (action.target && action.target.isPlayer) {
      // Prioritize low HP targets
      const targetHp = action.target.hp ?? action.target.hitPoints?.current ?? 0;
      const targetMaxHp = action.target.maxHp ?? action.target.hitPoints?.max ?? 1;
      if (targetHp / targetMaxHp < 0.25) {
        score += 5;
      }
      // Prioritize healers (simplified check)
      if (action.target.class === 'Cleric' || action.target.class === 'Druid') {
        score += 3;
      }
    }

    return score;
  }

  scoreRisk(action, actor, context) {
    let risk = 0;

    // Risk of opportunity attacks (simplified)
    if (action.provokesOpportunityAttack) {
      risk += 5;
    }

    // Risk of moving into danger
    if (action.type === 'move' && action.destinationIsDangerous) {
      risk += 8;
    }

    return risk;
  }

  scoreResourceCost(action, actor, context) {
    // Spells cost slots, special abilities have uses
    if (action.cost) {
      // Higher cost = higher penalty, scaled by resource frugality
      return action.cost * 5;
    }
    return 0;
  }

  // --- NEW SCORING METHODS ---

  scorePositioning(action, actor, context) {
    // Evaluate flanking, cover, and high ground
    let score = 0;
    if (action.type === 'move' && action.destination) {
      // High ground bonus (check grid Z or terrain type if available)
      // For now, placeholder for high ground logic
      if (action.destination.terrain === 'high_ground') {
        score += 3;
      }

      // Cover bonus (if ending turn in cover)
      if (action.destination.hasCover) {
        score += 4;
      }

      // Flanking bonus (if adjacent to enemy and ally)
      // This requires complex state analysis, simplified here
      if (action.destination.isFlankingPosition) {
        score += 5;
      }
    }
    return score;
  }

  scoreCohesion(action, actor, context) {
    // Evaluate staying near allies (for pack tactics or protection)
    // or spreading out (if facing AoE)
    let score = 0;
    const profile = actor.aiProfile || {};

    if (action.type === 'move' && action.destination) {
      if (profile.tactics?.swarm_allies || profile.tactics?.pack_tactics) {
        // Reward being near allies
        if (action.destination.adjacentAllies > 0) {
          score += 2 * action.destination.adjacentAllies;
        }
      }
    }
    return score;
  }

  scoreCrowding(action, actor, context) {
    // Penalize moving into clumps (fear of Fireball)
    let score = 0;
    if (action.type === 'move' && action.destination) {
      if (action.destination.adjacentAllies > 2) {
        score += 5; // Penalty for clustering too much
      }
    }
    return score;
  }
}
