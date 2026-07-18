import { PERSONAL_MISSIONS } from '../src/components/Gauntlet/RestPhase/sponsors/PersonalMissionData.js';
import {
  PERSONAL_MISSION_TRIGGER_MAP,
  initializePersonalMissionProgress,
  processPersonalMissionEvent,
  evaluatePersonalMissionCompletion
} from '../src/systems/MissionProgressTracker.js';
import { missionReducer } from '../src/context/GameContext/reducers/missionReducer.js';

const characterId = 'mission-test-character';
const baseCharacter = { id: characterId, hitPoints: { current: 100, max: 100 } };

const repeat = (event, count) => Array.from({ length: count }, () => ({ ...event }));
const scenarios = {
  relentless_showman: repeat({ type: 'CROWD_PLEASE' }, 5),
  master_of_contempt: repeat(null, 3).flatMap(() => [{ type: 'CROWD_PLEASE' }, { type: 'TURN_END' }]),
  curtain_call: [{ type: 'CROWD_PLEASE' }, { type: 'KILL', targetId: 'enemy-1' }],
  executioner: [{ type: 'FIGHT_END', topDamagerOnBoss: characterId, currentHp: 50, maxHp: 100 }],
  merciful_blade: [{ type: 'FIGHT_END', wasConscious: true, currentHp: 50, maxHp: 100 }],
  arena_runner: [{ type: 'MOVEMENT', distance: 200 }],
  still_the_blade: [{ type: 'FIGHT_END', wasConscious: true, currentHp: 50, maxHp: 100 }],
  slay_two_foes: repeat({ type: 'KILL', targetId: 'enemy' }, 2),
  first_blood: [{ type: 'KILL', targetId: 'enemy-1', isFirstKill: true }],
  last_one_standing: [{ type: 'FIGHT_END', wasConscious: true, currentHp: 1, maxHp: 100 }],
  survivor: [{ type: 'FIGHT_END', wasConscious: true, currentHp: 60, maxHp: 100 }],
  treasure_hunter: repeat({ type: 'LOOT' }, 3),
  heavy_hitter: [{ type: 'DAMAGE_DEALT', amount: 60, targetId: 'enemy-1' }],
  marked_for_death: [1, 2, 3].map(index => ({ type: 'DAMAGE_DEALT', amount: 1, targetId: `elite-${index}`, targetIsElite: true })),
  tactical_genius: [{ type: 'ALLY_HIT_WITH_ADVANTAGE', advantageFromCharacter: characterId, targetId: 'enemy-1' }],
  bloodied_but_unbowed: [
    { type: 'DAMAGE_TAKEN', amount: 80, currentHp: 20, maxHp: 100 },
    { type: 'FIGHT_END', wasConscious: true, currentHp: 20, maxHp: 100 }
  ],
  duelists_oath: [
    { type: 'DAMAGE_DEALT', amount: 1, targetId: 'duelist', round: 1 },
    { type: 'DAMAGE_DEALT', amount: 1, targetId: 'duelist', round: 2 },
    { type: 'DAMAGE_DEALT', amount: 1, targetId: 'duelist', round: 3 },
    { type: 'KILL', targetId: 'duelist', round: 3 }
  ],
  close_call: [{ type: 'DROPPED_TO_ZERO' }, { type: 'REVIVED' }, { type: 'DAMAGE_DEALT', amount: 1, targetId: 'enemy-1' }],
  unchained_power: [{ type: 'DAMAGE_DEALT', amount: 25, targetId: 'enemy-1', whileUnderCondition: true }],
  stillness_of_death: [{ type: 'TURN_END' }, { type: 'KILL', targetId: 'enemy-1' }],
  betrayers_cut: [{ type: 'ALLY_DAMAGE_DEALT', amount: 5 }],
  the_long_silence: repeat({ type: 'ROUND_END', allyWasUnconsciousThisRound: true }, 2),
  poison_the_well: [
    { type: 'CONDITION_APPLIED', targetId: 'enemy-1', targetIsAlly: false, dealtDamageThisTurn: false },
    { type: 'MOVEMENT', distance: 5 }
  ],
  friendly_fire: [{ type: 'FRIENDLY_FIRE' }],
  saboteur: [{ type: 'CONDITION_APPLIED', targetId: 'ally-1', targetIsAlly: true, causesLostAction: true }],
  kill_stealer: [{ type: 'KILL', targetId: 'enemy-1', wasWeakenedByAlly: true }],
  let_them_bleed: [{ type: 'ROUND_END', allyEndedRoundAtZero: true }],
  false_hero: [{ type: 'ALLY_FAILED_SAVE', allyId: 'ally-1' }, { type: 'CROWD_PLEASE' }]
};

const failures = [];
const missionEntries = Object.entries(PERSONAL_MISSIONS);

for (const [missionId, mission] of missionEntries) {
  if (!mission.description || !mission.shortDescription || !mission.trigger || !mission.rewards || !mission.penalties) {
    failures.push(`${missionId}: incomplete mission definition`);
    continue;
  }
  if (!PERSONAL_MISSION_TRIGGER_MAP[mission.trigger.type]) {
    failures.push(`${missionId}: trigger ${mission.trigger.type} is not mapped`);
    continue;
  }
  if (!scenarios[missionId]) {
    failures.push(`${missionId}: no verification scenario`);
    continue;
  }

  let progress = initializePersonalMissionProgress(mission, characterId);
  let evaluation = { completed: false, progress };
  for (const event of scenarios[missionId]) {
    const round = event.round || 1;
    progress = processPersonalMissionEvent(
      progress,
      event,
      { rightPanel: { round }, turnOrder: [baseCharacter] },
      baseCharacter
    );
    evaluation = evaluatePersonalMissionCompletion(progress, mission);
    progress = evaluation.progress;
  }
  if (!progress.completed && !evaluation.completed) {
    failures.push(`${missionId}: valid scenario did not complete (${progress.current}/${progress.target})`);
  }
}

if (missionEntries.length !== 28) {
  failures.push(`expected 28 personal missions, found ${missionEntries.length}`);
}

const createMissionState = (mission) => ({
  crowdFavor: { [characterId]: { current: 10 } },
  playerCharacters: new Map([[characterId, { ...baseCharacter, inventory: { gold: 0, sponsorTokens: {} } }]]),
  characters: [baseCharacter],
  turnOrder: [baseCharacter],
  enemies: [],
  gauntletState: {
    factionStandings: {},
    pendingGauntletMissionRewards: [],
    missionState: {
      personalMissions: {
        [characterId]: {
          selectedMissionId: mission.id,
          missionData: mission,
          status: 'active',
          isNewPersonalMission: true,
          lockedIn: true,
          progress: initializePersonalMissionProgress(mission, characterId)
        }
      }
    }
  }
});

let rewardState = createMissionState(PERSONAL_MISSIONS.heavy_hitter);
rewardState = missionReducer(rewardState, {
  type: 'PROCESS_PERSONAL_MISSION_EVENT',
  payload: { characterId, event: { type: 'DAMAGE_DEALT', amount: 60, targetId: 'enemy-1' } }
});
const rewardedMission = rewardState.gauntletState.missionState.personalMissions[characterId];
if (rewardedMission.status !== 'completed') failures.push('completion reducer did not mark mission completed');
if ((rewardState.playerCharacters.get(characterId)?.inventory?.gold || 0) !== PERSONAL_MISSIONS.heavy_hitter.rewards.gold) {
  failures.push('completion reducer did not grant gold');
}
if ((rewardState.crowdFavor[characterId]?.current || 0) !== 10 + PERSONAL_MISSIONS.heavy_hitter.rewards.crowdFavor) {
  failures.push('completion reducer did not grant crowd favor');
}
if ((rewardState.gauntletState.pendingGauntletMissionRewards || []).length === 0) {
  failures.push('completion reducer did not queue faction standing rewards');
}

let failureState = createMissionState(PERSONAL_MISSIONS.arena_runner);
failureState = missionReducer(failureState, { type: 'RESOLVE_PERSONAL_MISSIONS_AFTER_COMBAT' });
const failedMission = failureState.gauntletState.missionState.personalMissions[characterId];
if (failedMission.status !== 'failed') failures.push('fight-end reducer did not mark unmet mission failed');
if ((failureState.crowdFavor[characterId]?.current || 0) >= 10) failures.push('failure reducer did not apply crowd favor penalty');
if ((failureState.gauntletState.pendingGauntletMissionRewards || []).length === 0) {
  failures.push('failure reducer did not queue faction standing penalty');
}

if (failures.length > 0) {
  console.error(`Personal mission verification failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

console.log(`Verified ${missionEntries.length} personal missions: definitions, triggers, completion scenarios, rewards, and failure penalties all pass.`);
