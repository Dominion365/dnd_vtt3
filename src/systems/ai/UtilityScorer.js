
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
      resource: this.scoreResourceCost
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
      resource: 1.0
    };

    let score = 0;

    // Add scores (Damage, Survivability, Tactical)
    score += (this.scorers.damage(action, actor, context) * (weights.damage || 1.0));
    score += (this.scorers.survivability(action, actor, context) * (weights.survivability || 1.0));
    score += (this.scorers.tactical(action, actor, context) * (weights.tactical || 1.0));

    // Subtract scores (Risk, Resource Cost)
    score -= (this.scorers.risk(action, actor, context) * (weights.risk || 1.0));
    score -= (this.scorers.resource(action, actor, context) * (weights.resource || 1.0));

    // Apply Role Bias
    if (profile.role && action.roleTag === profile.role) {
      score *= 1.2; // 20% bonus for role-aligned actions
    }

    return score;
  }

  scoreDamagePotential(action, actor, context) {
    if (action.type !== 'attack' && action.type !== 'cast') return 0;

    // Simplified expected damage calculation
    // In a real implementation, this would consider hit chance, avg damage, etc.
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
}
