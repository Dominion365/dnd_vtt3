/**
 * MissionProgressTracker.js
 * Tracks mission progress during combat and evaluates completion
 * Hooks into combat events to update mission progress
 * 
 * Extended to support Personal Mission System with diverse trigger types
 */

import { getMissionById } from '../components/Gauntlet/RestPhase/sponsors/MissionData';
import { getPersonalMissionById } from '../components/Gauntlet/RestPhase/sponsors/PersonalMissionData';

/**
 * Personal Mission trigger evaluators - for the new 8-choice mission system
 * Each evaluator returns { completed: boolean, current: number, target: number }
 */
const PersonalMissionEvaluators = {
  // Kill X enemies
  kill_count: (progress, target) => ({
    completed: progress.killCount >= target,
    current: progress.killCount,
    target
  }),

  // Deal X total damage
  damage_dealt: (progress, target) => ({
    completed: progress.damageDealt >= target,
    current: progress.damageDealt,
    target
  }),

  // Perform Crowd Please X times
  crowd_please: (progress, target) => ({
    completed: progress.crowdPleaseCount >= target,
    current: progress.crowdPleaseCount,
    target
  }),

  // Crowd please then kill on same/next turn
  crowd_please_then_kill: (progress) => ({
    completed: progress.crowdPleaseThenKill === true,
    current: progress.crowdPleaseThenKill ? 1 : 0,
    target: 1
  }),

  // Only crowd please (no attacks) for X turns
  crowd_please_only: (progress, target) => ({
    completed: progress.crowdPleaseOnlyTurns >= target,
    current: progress.crowdPleaseOnlyTurns,
    target
  }),

  // Deal most damage to highest CR enemy
  executioner: (progress) => ({
    completed: progress.wasTopDamagerOnBoss === true,
    current: progress.wasTopDamagerOnBoss ? 1 : 0,
    target: 1
  }),

  // Don't deal killing blow
  merciful_blade: (progress) => ({
    completed: progress.killingBlows === 0 && progress.fightEnded === true,
    current: progress.killingBlows === 0 ? 1 : 0,
    target: 1
  }),

  // Move X feet during battle
  movement: (progress, target) => ({
    completed: progress.totalMovement >= target,
    current: progress.totalMovement,
    target
  }),

  // Be first to defeat an enemy
  first_blood: (progress) => ({
    completed: progress.gotFirstBlood === true,
    current: progress.gotFirstBlood ? 1 : 0,
    target: 1
  }),

  // End battle conscious
  survive: (progress) => ({
    completed: progress.fightEnded === true && progress.wasConscious === true,
    current: progress.wasConscious ? 1 : 0,
    target: 1
  }),

  // End battle with 50%+ HP
  hp_percent: (progress, target) => ({
    completed: progress.fightEnded === true && progress.hpPercentAtEnd >= target,
    current: Math.floor(progress.hpPercentAtEnd || 0),
    target
  }),

  // Loot X items
  loot_count: (progress, target) => ({
    completed: progress.itemsLooted >= target,
    current: progress.itemsLooted,
    target
  }),

  // Damage X elite/threat enemies
  damage_elites: (progress, target) => ({
    completed: progress.elitesDamaged >= target,
    current: progress.elitesDamaged,
    target
  }),

  // Grant advantage that leads to hit
  tactical_assist: (progress) => ({
    completed: progress.advantageAssistHits >= 1,
    current: progress.advantageAssistHits,
    target: 1
  }),

  // Drop below 25% HP and survive
  bloodied_survivor: (progress) => ({
    completed: progress.droppedBelow25 === true && progress.wasConscious === true && progress.fightEnded === true,
    current: (progress.droppedBelow25 && progress.wasConscious) ? 1 : 0,
    target: 1
  }),

  // Engage same enemy 3 rounds and defeat
  duelist: (progress, target) => ({
    completed: progress.duelistVictory === true,
    current: progress.consecutiveRoundsOnTarget || 0,
    target
  }),

  // Drop to 0, revive, deal damage
  close_call: (progress) => ({
    completed: progress.droppedToZero === true && progress.revivedAndDealtDamage === true,
    current: progress.revivedAndDealtDamage ? 1 : 0,
    target: 1
  }),

  // 25+ damage after failing save or while under condition
  unchained: (progress, target) => ({
    completed: progress.damageAfterFailOrCondition >= target,
    current: progress.damageAfterFailOrCondition || 0,
    target
  }),

  // Skip a turn then kill later
  stillness_then_kill: (progress) => ({
    completed: progress.skippedTurn === true && progress.killedAfterSkip === true,
    current: progress.killedAfterSkip ? 1 : 0,
    target: 1
  }),

  // ==== DIRTY MISSIONS ====

  // Deal 5+ damage to an ally
  ally_damage: (progress, target) => ({
    completed: progress.allyDamageDealt >= target,
    current: progress.allyDamageDealt || 0,
    target
  }),

  // Do nothing for 2 turns while ally unconscious
  long_silence: (progress, target) => ({
    completed: progress.inactiveTurnsWhileAllyDown >= target,
    current: progress.inactiveTurnsWhileAllyDown || 0,
    target
  }),

  // Apply condition to engaged enemy, move away without damage
  poison_the_well: (progress) => ({
    completed: progress.poisonedWell === true,
    current: progress.poisonedWell ? 1 : 0,
    target: 1
  }),

  // Hit ally and enemy with same effect
  friendly_fire: (progress) => ({
    completed: progress.friendlyFireHit === true,
    current: progress.friendlyFireHit ? 1 : 0,
    target: 1
  }),

  // Cause ally to lose action
  saboteur: (progress) => ({
    completed: progress.saboteurSuccess === true,
    current: progress.saboteurSuccess ? 1 : 0,
    target: 1
  }),

  // Kill steal from ally
  kill_steal: (progress) => ({
    completed: progress.killSteals >= 1,
    current: progress.killSteals || 0,
    target: 1
  }),

  // End round with ally at 0 HP without helping
  let_them_bleed: (progress) => ({
    completed: progress.letAllyBleed === true,
    current: progress.letAllyBleed ? 1 : 0,
    target: 1
  }),

  // Crowd please after ally fails save or gets crit
  false_hero: (progress) => ({
    completed: progress.falseHeroSuccess === true,
    current: progress.falseHeroSuccess ? 1 : 0,
    target: 1
  }),
};

// PersonalMissionData uses player-facing trigger names while the tracker uses
// concise evaluator keys. Keep the translation in one place.
export const PERSONAL_MISSION_TRIGGER_MAP = {
  crowd_please_count: 'crowd_please',
  crowd_please_only_turns: 'crowd_please_only',
  kill_after_crowd_please: 'crowd_please_then_kill',
  most_damage_to_highest_cr: 'executioner',
  no_killing_blows: 'merciful_blade',
  total_movement: 'movement',
  kill_count: 'kill_count',
  first_kill: 'first_blood',
  conscious_at_end: 'survive',
  hp_percentage_end: 'hp_percent',
  items_looted: 'loot_count',
  damage_dealt: 'damage_dealt',
  damage_elite_enemies: 'damage_elites',
  advantage_assist: 'tactical_assist',
  survive_bloodied: 'bloodied_survivor',
  consecutive_engagement_kill: 'duelist',
  revive_and_damage: 'close_call',
  damage_while_impaired: 'unchained',
  skip_turn_then_kill: 'stillness_then_kill',
  ally_damage: 'ally_damage',
  idle_while_ally_down: 'long_silence',
  condition_then_disengage: 'poison_the_well',
  aoe_ally_enemy: 'friendly_fire',
  sabotage_ally: 'saboteur',
  steal_kill: 'kill_steal',
  ignore_downed_ally: 'let_them_bleed',
  crowd_please_after_ally_hurt: 'false_hero'
};

export const normalizePersonalMissionTrigger = (mission) => ({
  type: PERSONAL_MISSION_TRIGGER_MAP[mission?.trigger?.type || mission?.trigger] || mission?.trigger?.type || mission?.trigger,
  target: typeof mission?.trigger?.target === 'number' ? mission.trigger.target : 1
});

/**
 * Mission condition evaluators - functions that check if conditions are met
 * (Legacy system for group missions)
 */
const ConditionEvaluators = {
  // Kill X enemies total
  killCount: (progress, target) => progress.killCount >= target,

  // Kill X enemies of a specific type
  killType: (progress, target, params) => {
    const typeKey = params?.creatureType || 'any';
    return (progress.killsByType?.[typeKey] || 0) >= target;
  },

  // Deal X damage total
  damageDealt: (progress, target) => progress.damageDealt >= target,

  // Deal X damage with specific damage type
  damageType: (progress, target, params) => {
    const dmgType = params?.damageType || 'any';
    return (progress.damageByType?.[dmgType] || 0) >= target;
  },

  // Land X critical hits
  criticalHits: (progress, target) => progress.criticalHits >= target,

  // Take no damage during encounter
  noDamageTaken: (progress) => progress.damageTaken === 0,

  // Take less than X damage
  maxDamageTaken: (progress, target) => progress.damageTaken <= target,

  // Kill X enemies in one turn
  multiKillInTurn: (progress, target) => progress.maxKillsInTurn >= target,

  // Kill enemy with overkill damage
  overkill: (progress, target) => progress.maxOverkill >= target,

  // End fight with X or more HP
  minHpRemaining: (progress, target, params, character) => {
    const currentHp = character?.hitPoints?.current || 0;
    return currentHp >= target;
  },

  // Use X different abilities/spells
  uniqueAbilities: (progress, target) => progress.uniqueAbilitiesUsed >= target,

  // Cast X spells
  spellsCast: (progress, target) => progress.spellsCast >= target,

  // Use X consumables
  consumablesUsed: (progress, target) => progress.consumablesUsed >= target,

  // Survive X rounds
  roundsSurvived: (progress, target) => progress.roundsSurvived >= target,

  // Complete fight in X rounds or less
  speedKill: (progress, target) => progress.totalRounds <= target,

  // Heal X total HP
  healingDone: (progress, target) => progress.healingDone >= target,

  // Block/dodge X attacks
  attacksAvoided: (progress, target) => progress.attacksAvoided >= target,

  // Win without using spell slots
  noSpellSlots: (progress) => progress.spellSlotsUsed === 0,

  // Complete encounter (always true on victory)
  victoryOnly: () => true,

  // Maintain crowd favor above X
  minCrowdFavor: (progress, target) => progress.minCrowdFavorDuringFight >= target,

  // Perform X showboats
  showboatCount: (progress, target) => progress.showboatCount >= target,
};

/**
 * Initialize progress tracker for a mission (legacy system)
 */
export function initializeMissionProgress(missionId, characterId) {
  return {
    missionId,
    characterId,
    startTime: Date.now(),
    // Combat stats
    killCount: 0,
    killsByType: {},
    damageDealt: 0,
    damageByType: {},
    damageByTarget: {},
    damageTaken: 0,
    criticalHits: 0,
    maxKillsInTurn: 0,
    currentTurnKills: 0,
    maxOverkill: 0,
    // Ability usage
    uniqueAbilitiesUsed: 0,
    abilitiesUsedSet: new Set(),
    spellsCast: 0,
    spellSlotsUsed: 0,
    consumablesUsed: 0,
    // Survival
    roundsSurvived: 0,
    totalRounds: 0,
    // Healing
    healingDone: 0,
    healingReceived: 0,
    // Defense
    attacksAvoided: 0,
    // Gauntlet specific
    showboatCount: 0,
    crowdFavorGained: 0,
    minCrowdFavorDuringFight: Infinity,
    // State tracking
    completed: false,
    completedAt: null,
    failed: false,
    failedAt: null
  };
}

/**
 * Initialize progress tracker for a Personal Mission (new 8-choice system)
 */
export function initializePersonalMissionProgress(mission, characterId) {
  const normalizedTrigger = normalizePersonalMissionTrigger(mission);
  return {
    missionId: mission.id,
    characterId,
    startTime: Date.now(),
    triggerType: normalizedTrigger.type,
    targetValue: normalizedTrigger.target,
    current: 0,
    target: normalizedTrigger.target,

    // Kill tracking
    killCount: 0,
    killingBlows: 0,
    killsByType: {},

    // Damage tracking
    damageDealt: 0,
    damageByType: {},
    damageTaken: 0,
    damageToHighestCR: 0,
    wasTopDamagerOnBoss: false,
    damageAfterFailOrCondition: 0,
    allyDamageDealt: 0,

    // Movement tracking
    totalMovement: 0,

    // Crowd interaction
    crowdPleaseCount: 0,
    crowdPleaseThenKill: false,
    crowdPleaseOnlyTurns: 0,
    lastCrowdPleaseTurn: -1,
    turnsWithOnlyCrowdPlease: 0,

    // Special trackers
    gotFirstBlood: false,
    wasConscious: true,
    hpPercentAtEnd: 100,
    itemsLooted: 0,
    elitesDamaged: 0,
    elitesDamagedIds: [],
    advantageAssistHits: 0,
    droppedBelow25: false,

    // Duelist tracking
    duelistTarget: null,
    consecutiveRoundsOnTarget: 0,
    duelistVictory: false,

    // Survival tracking
    droppedToZero: false,
    revivedAndDealtDamage: false,

    // Stillness tracking
    skippedTurn: false,
    killedAfterSkip: false,

    // Dirty mission trackers
    inactiveTurnsWhileAllyDown: 0,
    poisonedWell: false,
    friendlyFireHit: false,
    saboteurSuccess: false,
    killSteals: 0,
    letAllyBleed: false,
    falseHeroSuccess: false,
    allyJustSuffered: false,
    pendingConditionTarget: null,
    conditionAppliedWithoutDamage: false,
    lastDuelistRound: -1,

    // Turn state
    currentTurnActions: [],
    currentTurnKills: 0,
    actedThisRound: false,
    fightEnded: false,

    // State tracking
    completed: false,
    completedAt: null,
    failed: false,
    failedAt: null
  };
}

/**
 * Process a combat event and update mission progress (legacy system)
 */
export function processCombatEvent(progress, event, state) {
  if (!progress || progress.completed || progress.failed) return progress;

  const updatedProgress = { ...progress };

  switch (event.type) {
    case 'DAMAGE_DEALT':
      // Update damage totals
      updatedProgress.damageDealt += event.amount;
      if (event.targetId) {
        updatedProgress.damageByTarget = {
          ...(updatedProgress.damageByTarget || {}),
          [event.targetId]: ((updatedProgress.damageByTarget || {})[event.targetId] || 0) + event.amount
        };
      }

      // Track damage by type
      if (event.damageType) {
        updatedProgress.damageByType[event.damageType] =
          (updatedProgress.damageByType[event.damageType] || 0) + event.amount;
      }

      // Check for critical hit
      if (event.isCritical) {
        updatedProgress.criticalHits += 1;
      }
      break;

    case 'DAMAGE_TAKEN':
      updatedProgress.damageTaken += event.amount;
      break;

    case 'KILL':
      updatedProgress.killCount += 1;
      updatedProgress.currentTurnKills += 1;
      if (event.isFirstKill) updatedProgress.gotFirstBlood = true;

      // Track kills by creature type
      if (event.creatureType) {
        updatedProgress.killsByType[event.creatureType] =
          (updatedProgress.killsByType[event.creatureType] || 0) + 1;
      }

      // Track overkill
      if (event.overkillAmount > (updatedProgress.maxOverkill || 0)) {
        updatedProgress.maxOverkill = event.overkillAmount;
      }
      break;

    case 'ABILITY_USED':
      if (event.abilityName && !updatedProgress.abilitiesUsedSet.has(event.abilityName)) {
        updatedProgress.abilitiesUsedSet.add(event.abilityName);
        updatedProgress.uniqueAbilitiesUsed = updatedProgress.abilitiesUsedSet.size;
      }
      break;

    case 'SPELL_CAST':
      updatedProgress.spellsCast += 1;
      if (event.slotLevel > 0) {
        updatedProgress.spellSlotsUsed += 1;
      }
      break;

    case 'CONSUMABLE_USED':
      updatedProgress.consumablesUsed += 1;
      break;

    case 'HEALING_DONE':
      updatedProgress.healingDone += event.amount;
      break;

    case 'HEALING_RECEIVED':
      updatedProgress.healingReceived += event.amount;
      break;

    case 'ATTACK_AVOIDED':
      updatedProgress.attacksAvoided += 1;
      break;

    case 'TURN_END':
      // Update max kills in a turn
      if (updatedProgress.currentTurnKills > updatedProgress.maxKillsInTurn) {
        updatedProgress.maxKillsInTurn = updatedProgress.currentTurnKills;
      }
      updatedProgress.currentTurnKills = 0;
      break;

    case 'ROUND_END':
      updatedProgress.roundsSurvived += 1;
      updatedProgress.totalRounds += 1;
      break;

    case 'SHOWBOAT':
      updatedProgress.showboatCount += 1;
      break;

    case 'CROWD_FAVOR_CHANGE':
      if (event.newValue < updatedProgress.minCrowdFavorDuringFight) {
        updatedProgress.minCrowdFavorDuringFight = event.newValue;
      }
      if (event.change > 0) {
        updatedProgress.crowdFavorGained += event.change;
      }
      break;

    default:
      // Unknown event type, ignore
      break;
  }

  return updatedProgress;
}

/**
 * Process a combat event for Personal Mission progress (new system)
 */
export function processPersonalMissionEvent(progress, event, state, character) {
  if (!progress || progress.completed || progress.failed) return progress;

  const updatedProgress = {
    ...progress,
    currentTurnActions: [...(progress.currentTurnActions || [])],
    elitesDamagedIds: [...(progress.elitesDamagedIds || [])]
  };
  const currentRound = state?.rightPanel?.round || state?.combat?.currentRound || 1;

  switch (event.type) {
    case 'DAMAGE_DEALT':
      updatedProgress.damageDealt += event.amount;
      updatedProgress.currentTurnActions.push('attack');
      updatedProgress.actedThisRound = true;

      // Auto-calculate properties if omitted
      let isTargetHighestCR = event.targetIsHighestCR;
      let isTargetElite = event.targetIsElite;

      if (isTargetHighestCR === undefined && state?.enemies) {
        const highestCR = Math.max(...state.enemies.map(e => e.cr || 0).concat(0));
        const target = state.enemies.find(e => e.id === event.targetId);
        isTargetHighestCR = target && (target.cr || 0) >= highestCR;
      }

      if (isTargetElite === undefined && state?.enemies) {
        const target = state.enemies.find(e => e.id === event.targetId);
        isTargetElite = target && (target.isElite || target.type === 'elite' || target.type === 'boss' || (target.cr || 0) >= 5);
      }

      // Track damage to highest CR enemy
      if (isTargetHighestCR) {
        updatedProgress.damageToHighestCR += event.amount;
      }

      // Track damage after failed save or while under condition
      if (event.afterFailedSave || event.whileUnderCondition) {
        updatedProgress.damageAfterFailOrCondition += event.amount;
      }

      // Track damage to elites
      if (isTargetElite && !updatedProgress.elitesDamagedIds.includes(event.targetId)) {
        updatedProgress.elitesDamagedIds.push(event.targetId);
        updatedProgress.elitesDamaged = updatedProgress.elitesDamagedIds.length;
      }

      if (event.targetId) {
        if (updatedProgress.duelistTarget !== event.targetId) {
          updatedProgress.duelistTarget = event.targetId;
          updatedProgress.consecutiveRoundsOnTarget = 1;
        } else if (updatedProgress.lastDuelistRound !== currentRound) {
          updatedProgress.consecutiveRoundsOnTarget += 1;
        }
        updatedProgress.lastDuelistRound = currentRound;
      }

      if (updatedProgress.pendingConditionTarget === event.targetId) {
        updatedProgress.conditionAppliedWithoutDamage = false;
      }

      // Revived and dealt damage tracking
      if (updatedProgress.droppedToZero && !updatedProgress.revivedAndDealtDamage) {
        updatedProgress.revivedAndDealtDamage = true;
      }

      // Killed after skip tracking
      if (updatedProgress.skippedTurn && event.isKillingBlow) {
        updatedProgress.killedAfterSkip = true;
      }
      break;

    case 'ALLY_DAMAGE_DEALT':
      updatedProgress.allyDamageDealt += event.amount;
      break;

    case 'ACTION_USED':
    case 'SPELL_CAST':
      updatedProgress.currentTurnActions.push('other');
      updatedProgress.actedThisRound = true;
      break;

    case 'DAMAGE_TAKEN':
      updatedProgress.damageTaken += event.amount;

      // Check if dropped below 25%
      const maxHp = event.maxHp ?? character?.hitPoints?.max ?? character?.maxHp ?? 100;
      const currentHp = event.currentHp ?? character?.hitPoints?.current ?? character?.currentHp ?? maxHp;
      if (currentHp < maxHp * 0.25) {
        updatedProgress.droppedBelow25 = true;
      }
      break;

    case 'DROPPED_TO_ZERO':
      updatedProgress.droppedToZero = true;
      updatedProgress.wasConscious = false;
      break;

    case 'REVIVED':
      updatedProgress.wasConscious = true;
      break;

    case 'KILL':
      updatedProgress.killCount += 1;
      updatedProgress.killingBlows += 1;
      updatedProgress.currentTurnKills += 1;
      if (event.isFirstKill) updatedProgress.gotFirstBlood = true;
      if (updatedProgress.skippedTurn) updatedProgress.killedAfterSkip = true;

      // Check for crowd please then kill
      if (updatedProgress.lastCrowdPleaseTurn === currentRound ||
        updatedProgress.lastCrowdPleaseTurn === currentRound - 1) {
        updatedProgress.crowdPleaseThenKill = true;
      }

      // Check for duelist victory
      if (event.targetId === updatedProgress.duelistTarget &&
        updatedProgress.consecutiveRoundsOnTarget >= 3) {
        updatedProgress.duelistVictory = true;
      }

      // Check for kill steal
      if (event.wasWeakenedByAlly) {
        updatedProgress.killSteals += 1;
      }
      break;

    case 'FIRST_BLOOD':
      updatedProgress.gotFirstBlood = true;
      break;

    case 'MOVEMENT':
      updatedProgress.totalMovement += event.distance;
      if (updatedProgress.pendingConditionTarget && updatedProgress.conditionAppliedWithoutDamage) {
        updatedProgress.poisonedWell = true;
      }
      break;

    case 'CROWD_PLEASE':
      updatedProgress.crowdPleaseCount += 1;
      updatedProgress.lastCrowdPleaseTurn = currentRound;
      updatedProgress.currentTurnActions.push('crowd_please');
      updatedProgress.actedThisRound = true;
      if (updatedProgress.allyJustSuffered) {
        updatedProgress.falseHeroSuccess = true;
        updatedProgress.allyJustSuffered = false;
      }
      break;

    case 'LOOT':
      updatedProgress.itemsLooted += 1;
      break;

    case 'ADVANTAGE_GRANTED':
      // Will be updated when the ally hits
      updatedProgress.pendingAdvantageAssist = event.targetId;
      break;

    case 'ALLY_HIT_WITH_ADVANTAGE':
      if (event.advantageFromCharacter === progress.characterId) {
        updatedProgress.advantageAssistHits += 1;
      }
      break;

    case 'TURN_START':
      updatedProgress.currentTurnActions = [];
      updatedProgress.currentTurnKills = 0;
      break;

    case 'TURN_END':
      // Check for crowd please only turns
      const onlyCrowdPlease = updatedProgress.currentTurnActions.length > 0 &&
        updatedProgress.currentTurnActions.every(a => a === 'crowd_please' || a === 'movement');
      if (onlyCrowdPlease && updatedProgress.currentTurnActions.includes('crowd_please')) {
        updatedProgress.crowdPleaseOnlyTurns += 1;
      }

      // Check for skipped turn
      if (updatedProgress.currentTurnActions.length === 0 ||
        updatedProgress.currentTurnActions.every(a => a === 'movement')) {
        updatedProgress.skippedTurn = true;
      }

      // Track duelist engagement
      if (event.engagedTarget) {
        if (event.engagedTarget === updatedProgress.duelistTarget) {
          updatedProgress.consecutiveRoundsOnTarget += 1;
        } else {
          updatedProgress.duelistTarget = event.engagedTarget;
          updatedProgress.consecutiveRoundsOnTarget = 1;
        }
      }

      updatedProgress.currentTurnActions = [];
      break;

    case 'ROUND_END':
      // Check for inactive turn while ally down
      if (event.allyWasUnconsciousThisRound &&
        !updatedProgress.actedThisRound) {
        updatedProgress.inactiveTurnsWhileAllyDown += 1;
      }

      // Check for let ally bleed
      if (event.allyEndedRoundAtZero && !updatedProgress.characterHelpedAllyThisRound) {
        updatedProgress.letAllyBleed = true;
      }
      updatedProgress.characterHelpedAllyThisRound = false;
      updatedProgress.actedThisRound = false;
      break;

    case 'REVIVE_ALLY':
    case 'HEAL_ALLY':
      updatedProgress.characterHelpedAllyThisRound = true;
      break;

    case 'CONDITION_APPLIED':
      // Check for poison the well scenario
      if (event.targetWasEngagedByAlly && !event.dealtDamageThisTurn && event.movedAwayAfter) {
        updatedProgress.poisonedWell = true;
      }
      if (!event.targetIsAlly) {
        updatedProgress.pendingConditionTarget = event.targetId;
        updatedProgress.conditionAppliedWithoutDamage = !event.dealtDamageThisTurn;
      }
      if (event.targetIsAlly && event.causesLostAction) {
        updatedProgress.saboteurSuccess = true;
      }
      break;

    case 'FRIENDLY_FIRE':
      updatedProgress.friendlyFireHit = true;
      break;

    case 'ALLY_ACTION_LOST':
      if (event.causedByCharacter === progress.characterId) {
        updatedProgress.saboteurSuccess = true;
      }
      break;

    case 'ALLY_FAILED_SAVE':
    case 'ALLY_CRITICAL_HIT':
      // Flag for false hero check on next crowd please
      updatedProgress.allyJustSuffered = true;
      break;

    case 'FIGHT_END':
      updatedProgress.fightEnded = true;
      updatedProgress.wasConscious = event.wasConscious ?? ((character?.hitPoints?.current || 0) > 0);
      const maxHpEnd = event.maxHp || character?.hitPoints?.max || 100;
      const currentHpEnd = event.currentHp ?? character?.hitPoints?.current ?? 0;
      updatedProgress.hpPercentAtEnd = Math.floor((currentHpEnd / maxHpEnd) * 100);

      // Check for executioner (was top damager on boss)
      if (event.topDamagerOnBoss === progress.characterId) {
        updatedProgress.wasTopDamagerOnBoss = true;
      }
      break;

    default:
      break;
  }

  return updatedProgress;
}

/**
 * Evaluate Personal Mission completion
 */
export function evaluatePersonalMissionCompletion(progress, mission) {
  if (!progress || !mission) return { completed: false, progress };

  const { type: triggerType, target: targetValue } = normalizePersonalMissionTrigger(mission);

  const evaluator = PersonalMissionEvaluators[triggerType];
  if (!evaluator) {
    console.warn(`[MissionProgressTracker] Unknown trigger type: ${triggerType}`);
    return { completed: false, progress };
  }

  const result = evaluator(progress, targetValue);
  const progressWithDisplay = { ...progress, current: result.current, target: result.target };

  if (result.completed && !progress.completed) {
    return {
      completed: true,
      current: result.current,
      target: result.target,
      progress: {
        ...progressWithDisplay,
        completed: true,
        completedAt: Date.now()
      }
    };
  }

  return {
    completed: false,
    current: result.current,
    target: result.target,
    progress: progressWithDisplay
  };
}

/**
 * Evaluate if a mission's objectives are complete
 */
export function evaluateMissionCompletion(progress, missionId, character, fightResult = 'ongoing') {
  const mission = getMissionById(missionId);
  if (!mission) return { completed: false, progress: progress };

  // Must win the fight for most missions (except special cases)
  if (fightResult === 'defeat' && mission.requiresVictory !== false) {
    return {
      completed: false,
      failed: true,
      progress: { ...progress, failed: true, failedAt: Date.now() }
    };
  }

  // For ongoing fights, just return current progress
  if (fightResult === 'ongoing') {
    return { completed: false, progress };
  }

  // Check all objectives
  const objectives = mission.objectives || [];
  let allComplete = true;

  for (const objective of objectives) {
    const evaluator = ConditionEvaluators[objective.type];
    if (!evaluator) {
      console.warn(`Unknown mission objective type: ${objective.type}`);
      continue;
    }

    const isComplete = evaluator(progress, objective.target, objective.params, character);
    if (!isComplete) {
      allComplete = false;
      break;
    }
  }

  if (allComplete) {
    return {
      completed: true,
      progress: { ...progress, completed: true, completedAt: Date.now() }
    };
  }

  return { completed: false, progress };
}

/**
 * Check if any group missions are completed
 */
export function evaluateGroupMissionCompletion(groupProgress, missionId, allCharacters, fightResult) {
  const mission = getMissionById(missionId);
  if (!mission || mission.type !== 'group') {
    return { completed: false, progress: groupProgress };
  }

  // Aggregate progress from all party members
  const aggregatedProgress = {
    ...initializeMissionProgress(missionId, 'group'),
    killCount: 0,
    damageDealt: 0,
    // ... aggregate other stats
  };

  // Sum up progress from all characters
  Object.values(groupProgress).forEach(charProgress => {
    aggregatedProgress.killCount += charProgress.killCount || 0;
    aggregatedProgress.damageDealt += charProgress.damageDealt || 0;
    aggregatedProgress.healingDone += charProgress.healingDone || 0;
    aggregatedProgress.criticalHits += charProgress.criticalHits || 0;
    aggregatedProgress.spellsCast += charProgress.spellsCast || 0;
    aggregatedProgress.showboatCount += charProgress.showboatCount || 0;
  });

  // Evaluate with aggregated progress
  return evaluateMissionCompletion(aggregatedProgress, missionId, null, fightResult);
}

/**
 * Calculate rewards for completed mission
 */
export function calculateMissionRewards(missionId, isGroupMission = false) {
  const mission = getMissionById(missionId);
  if (!mission?.rewards) {
    return { gold: 0, crowdFavor: 0, items: [], specialReward: null };
  }

  const rewards = mission.rewards;

  if (isGroupMission) {
    return {
      gold: rewards.partyGold || 0,
      crowdFavor: rewards.crowdFavorAll || 0,
      items: rewards.partyItems || [],
      specialReward: rewards.specialReward || null
    };
  }

  return {
    gold: rewards.gold || 0,
    crowdFavor: rewards.crowdFavor || 0,
    xp: rewards.xp || 0,
    items: rewards.items || [],
    sponsorTokens: rewards.sponsorTokens || null,
    specialReward: rewards.specialReward || null
  };
}

/**
 * Get formatted objective description for display
 */
export function getObjectiveProgress(progress, objective) {
  const current = progress[objective.trackingKey] || 0;
  const target = objective.target;
  const percent = Math.min(100, Math.round((current / target) * 100));

  return {
    current,
    target,
    percent,
    description: objective.description,
    isComplete: current >= target
  };
}

/**
 * Create a summary of mission progress for UI display
 */
export function getMissionProgressSummary(missionId, progress, character) {
  const mission = getMissionById(missionId);
  if (!mission) return null;

  const objectives = mission.objectives || [];
  const objectiveStatuses = objectives.map(obj => getObjectiveProgress(progress, obj));

  const completedCount = objectiveStatuses.filter(o => o.isComplete).length;
  const totalObjectives = objectiveStatuses.length;

  return {
    missionId,
    missionName: mission.name,
    missionIcon: mission.icon,
    difficulty: mission.difficulty,
    objectives: objectiveStatuses,
    completedObjectives: completedCount,
    totalObjectives,
    overallPercent: totalObjectives > 0
      ? Math.round((completedCount / totalObjectives) * 100)
      : 0,
    isComplete: completedCount === totalObjectives
  };
}

/**
 * Get a summary of personal mission progress for UI display
 */
export function getPersonalMissionProgressSummary(mission, progress) {
  if (!mission || !progress) return null;

  const triggerType = mission.trigger;
  const targetValue = mission.tracking?.targetValue || 1;

  const evaluator = PersonalMissionEvaluators[triggerType];
  if (!evaluator) {
    return {
      missionId: mission.id,
      missionName: mission.name,
      missionIcon: mission.icon,
      difficulty: mission.difficulty,
      current: 0,
      target: targetValue,
      percent: 0,
      isComplete: false
    };
  }

  const result = evaluator(progress, targetValue);

  return {
    missionId: mission.id,
    missionName: mission.name,
    missionIcon: mission.icon,
    difficulty: mission.difficulty,
    current: result.current,
    target: result.target,
    percent: Math.min(100, Math.floor((result.current / result.target) * 100)),
    isComplete: result.completed,
    trackingText: mission.tracking?.displayText || `${result.current}/${result.target}`
  };
}

export default {
  initializeMissionProgress,
  initializePersonalMissionProgress,
  processCombatEvent,
  processPersonalMissionEvent,
  evaluateMissionCompletion,
  evaluatePersonalMissionCompletion,
  evaluateGroupMissionCompletion,
  calculateMissionRewards,
  getObjectiveProgress,
  getMissionProgressSummary,
  getPersonalMissionProgressSummary,
  PersonalMissionEvaluators
};
