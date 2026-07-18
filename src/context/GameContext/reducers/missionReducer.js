/**
 * Mission Reducer - Handles all mission-related state changes
 * 
 * Actions handled:
 * - SELECT_PERSONAL_MISSION: Set a character's personal mission
 * - CANCEL_PERSONAL_MISSION: Cancel a mission (with or without penalty)
 * - UPDATE_MISSION_PROGRESS: Update progress on a mission trigger
 * - COMPLETE_MISSION: Mark mission complete and apply rewards
 * - FAIL_MISSION: Mark mission failed and apply penalties
 * - LOCK_MISSIONS_FOR_COMBAT: Lock all missions when combat starts
 * - UNLOCK_MISSIONS_AFTER_COMBAT: Unlock missions after combat ends
 * - PROPOSE_GROUP_MISSION: Start a vote for group mission
 * - VOTE_GROUP_MISSION: Cast a vote on pending group mission
 * - FINALIZE_GROUP_MISSION_VOTE: Tally votes and set or reject group mission
 * - CANCEL_GROUP_MISSION_VOTE: Cancel pending vote
 * - UPDATE_GROUP_MISSION_PROGRESS: Update group mission progress
 * - RESET_COMBAT_TRACKING: Reset combat tracking for new combat
 * - TRACK_COMBAT_EVENT: Track a combat event for mission progress
 * 
 * NEW Personal Mission Pool Actions:
 * - GENERATE_PERSONAL_MISSION_POOL: Generate 8 random missions for a player
 * - SELECT_FROM_PERSONAL_MISSION_POOL: Select one mission from the pool
 * - CLEAR_PERSONAL_MISSION_POOL: Clear unselected missions
 * - UPDATE_PERSONAL_MISSION_TRACKING: Update mission-specific tracking data
 * - COMPLETE_PERSONAL_MISSION_WITH_REWARDS: Complete mission and apply full rewards including tokens
 */

import { getMissionById, isMissionComplete } from '../../../components/Gauntlet/RestPhase/sponsors/MissionData';
import {
  getPersonalMissionById,
  isPersonalMissionComplete,
  rollTokenReward
} from '../../../components/Gauntlet/RestPhase/sponsors/PersonalMissionData';
import {
  generateDiversePool
} from '../../../components/Gauntlet/RestPhase/sponsors/PersonalMissionGenerator';
import {
  initializePersonalMissionProgress,
  processPersonalMissionEvent,
  evaluatePersonalMissionCompletion
} from '../../../systems/MissionProgressTracker';

/**
 * Initialize mission progress based on mission trigger type
 */
const initializeMissionProgress = (mission) => {
  if (!mission?.trigger) return { current: 0, target: 0, completed: false };

  const { type, target } = mission.trigger;

  // Boolean triggers
  if (typeof target === 'boolean') {
    return { current: 0, target: target, completed: false };
  }

  // Numeric triggers
  return { current: 0, target: target, completed: false };
};

/**
 * Get default combat tracking state
 */
const getDefaultCombatTracking = () => ({
  killsByCharacter: {},
  damageByCharacter: {},
  damageTakenByCharacter: {},
  criticalHitsByCharacter: {},
  missedAttacksByCharacter: {},
  spellsCastByCharacter: {},
  spellKillsByCharacter: {},
  healingByCharacter: {},
  conditionsAppliedByCharacter: {},
  showboatSuccessByCharacter: {},
  timesHiddenByCharacter: {},
  hiddenKillsByCharacter: {},
  itemsLootedByCharacter: {},
  firstKillerId: null,
  partyKills: 0,
  roundNumber: 1,
  anyAllyDowned: false,
  leveledSpellsCast: 0
});

const getMissionCharacter = (state, characterId) =>
  state.playerCharacters?.get?.(characterId) ||
  state.characters?.find?.(character => character.id === characterId) ||
  state.turnOrder?.find?.(character => character.id === characterId) ||
  null;

const updateMissionCharacterRewards = (state, characterId, gold = 0, tokenReward = null) => {
  if (!state.playerCharacters?.get?.(characterId)) return state.playerCharacters;
  const characters = new Map(state.playerCharacters);
  const character = characters.get(characterId);
  const inventory = { ...(character.inventory || {}) };
  const currentGold = Number(inventory.gold ?? inventory.gp ?? character.gold ?? 0);
  inventory.gold = currentGold + gold;

  if (tokenReward) {
    const currentTokens = inventory.sponsorTokens || character.sponsorTokens || {};
    inventory.sponsorTokens = {
      red: Number(currentTokens.red) || 0,
      blue: Number(currentTokens.blue) || 0,
      green: Number(currentTokens.green) || 0,
      [tokenReward.color]: (Number(currentTokens[tokenReward.color]) || 0) + tokenReward.amount
    };
  }

  characters.set(characterId, { ...character, inventory });
  return characters;
};

export const missionReducer = (state, action) => {
  switch (action.type) {
    // ========================================
    // PERSONAL MISSION ACTIONS
    // ========================================

    case 'SELECT_PERSONAL_MISSION': {
      const { characterId, missionId, factionId } = action.payload;
      const mission = getMissionById(missionId);

      if (!mission) {
        console.warn(`[MissionReducer] Mission not found: ${missionId}`);
        return state;
      }

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                selectedMissionId: missionId,
                factionId: factionId || null,
                status: 'active',
                progress: initializeMissionProgress(mission),
                lockedIn: false,
                selectedAt: Date.now()
              }
            }
          }
        }
      };
    }

    case 'CANCEL_PERSONAL_MISSION': {
      const { characterId, applyPenalty = false } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = { ...currentMissionState.personalMissions } || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData) {
        return state;
      }

      // If applying penalty, we'll need to update crowd favor
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (applyPenalty && missionData.lockedIn) {
        const mission = getMissionById(missionData.selectedMissionId);
        if (mission?.penalties) {
          // Apply crowd favor penalty
          if (mission.penalties.crowdFavor && newCrowdFavor[characterId]) {
            newCrowdFavor[characterId] = {
              ...newCrowdFavor[characterId],
              current: Math.max(0, (newCrowdFavor[characterId].current || 0) + mission.penalties.crowdFavor)
            };
          }

          // Apply faction standing penalty
          if (mission.penalties.factionStanding && missionData.factionId) {
            const currentStanding = newFactionStandings[missionData.factionId] || 0;
            newFactionStandings[missionData.factionId] = Math.max(0, currentStanding + mission.penalties.factionStanding);
          }
        }
      }

      // Remove the mission
      delete currentPersonalMissions[characterId];

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            personalMissions: currentPersonalMissions
          }
        }
      };
    }

    case 'UPDATE_MISSION_PROGRESS': {
      const { characterId, triggerType, value = 1 } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData || missionData.status !== 'active') {
        return state;
      }

      const mission = getMissionById(missionData.selectedMissionId);
      if (!mission || mission.trigger?.type !== triggerType) {
        return state;
      }

      const newProgress = {
        ...missionData.progress,
        current: (missionData.progress.current || 0) + value
      };

      // Check if mission is now complete
      if (isMissionComplete(mission, newProgress)) {
        newProgress.completed = true;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                progress: newProgress
              }
            }
          }
        }
      };
    }

    case 'COMPLETE_MISSION': {
      const { characterId, missionId } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData || missionData.selectedMissionId !== missionId) {
        return state;
      }

      const mission = getMissionById(missionId);

      // Apply rewards
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (mission?.rewards) {
        // Apply crowd favor reward
        if (mission.rewards.crowdFavor && newCrowdFavor[characterId]) {
          newCrowdFavor[characterId] = {
            ...newCrowdFavor[characterId],
            current: (newCrowdFavor[characterId].current || 0) + mission.rewards.crowdFavor
          };
        }

        // Apply faction standing reward
        if (mission.rewards.factionStanding && missionData.factionId) {
          const currentStanding = newFactionStandings[missionData.factionId] || 0;
          newFactionStandings[missionData.factionId] = Math.min(100, currentStanding + mission.rewards.factionStanding);
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                status: 'completed',
                completedAt: Date.now()
              }
            }
          }
        }
      };
    }

    case 'FAIL_MISSION': {
      const { characterId, missionId } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData || missionData.selectedMissionId !== missionId) {
        return state;
      }

      const mission = getMissionById(missionId);

      // Apply penalties
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (mission?.penalties) {
        // Apply crowd favor penalty
        if (mission.penalties.crowdFavor && newCrowdFavor[characterId]) {
          newCrowdFavor[characterId] = {
            ...newCrowdFavor[characterId],
            current: Math.max(0, (newCrowdFavor[characterId].current || 0) + mission.penalties.crowdFavor)
          };
        }

        // Apply faction standing penalty
        if (mission.penalties.factionStanding && missionData.factionId) {
          const currentStanding = newFactionStandings[missionData.factionId] || 0;
          newFactionStandings[missionData.factionId] = Math.max(0, currentStanding + mission.penalties.factionStanding);
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                status: 'failed',
                failedAt: Date.now()
              }
            }
          }
        }
      };
    }

    // ========================================
    // MISSION LOCKING (COMBAT START/END)
    // ========================================

    case 'LOCK_MISSIONS_FOR_COMBAT': {
      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};

      // Lock all active personal missions
      const lockedPersonalMissions = {};
      Object.entries(currentPersonalMissions).forEach(([charId, missionData]) => {
        if (missionData.status === 'active') {
          lockedPersonalMissions[charId] = {
            ...missionData,
            lockedIn: true
          };
        } else {
          lockedPersonalMissions[charId] = missionData;
        }
      });

      // Lock group mission if active
      let lockedGroupMission = currentMissionState.groupMission;
      if (lockedGroupMission?.status === 'active') {
        lockedGroupMission = {
          ...lockedGroupMission,
          lockedIn: true
        };
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: lockedPersonalMissions,
            groupMission: lockedGroupMission,
            combatTracking: getDefaultCombatTracking(),
            personalDamageContributions: {},
            highestCRDamageByCharacter: {}
          }
        }
      };
    }

    case 'UNLOCK_MISSIONS_AFTER_COMBAT': {
      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};

      // Clear completed/failed missions, unlock remaining
      const clearedPersonalMissions = {};
      Object.entries(currentPersonalMissions).forEach(([charId, missionData]) => {
        if (missionData.status === 'completed' || missionData.status === 'failed') {
          // Remove completed/failed missions
          return;
        }
        clearedPersonalMissions[charId] = {
          ...missionData,
          lockedIn: false
        };
      });

      // Clear group mission if completed/failed
      let clearedGroupMission = currentMissionState.groupMission;
      if (clearedGroupMission?.status === 'completed' || clearedGroupMission?.status === 'failed') {
        clearedGroupMission = null;
      } else if (clearedGroupMission) {
        clearedGroupMission = {
          ...clearedGroupMission,
          lockedIn: false
        };
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: clearedPersonalMissions,
            groupMission: clearedGroupMission
          }
        }
      };
    }

    // ========================================
    // GROUP MISSION VOTING
    // ========================================

    case 'PROPOSE_GROUP_MISSION': {
      const { proposerId, proposerName, missionId, factionId, playerIds } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};

      // Can't propose if there's already a pending vote or active group mission
      if (currentMissionState.pendingGroupVote || currentMissionState.groupMission?.status === 'active') {
        console.warn('[MissionReducer] Cannot propose group mission: vote pending or mission active');
        return state;
      }

      // Initialize votes - proposer automatically votes yes
      const votes = {};
      (playerIds || []).forEach(id => {
        votes[id] = id === proposerId ? 'yes' : null;
      });

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            pendingGroupVote: {
              missionId,
              factionId: factionId || null,
              proposerId,
              proposerName,
              votes,
              timestamp: Date.now(),
              expiresAt: Date.now() + 60000 // 1 minute timeout
            }
          }
        }
      };
    }

    case 'VOTE_GROUP_MISSION': {
      const { characterId, vote } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const pendingVote = currentMissionState.pendingGroupVote;

      if (!pendingVote) {
        return state;
      }

      // Check if vote has expired
      if (Date.now() > pendingVote.expiresAt) {
        console.warn('[MissionReducer] Vote has expired');
        return state;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            pendingGroupVote: {
              ...pendingVote,
              votes: {
                ...pendingVote.votes,
                [characterId]: vote // 'yes' or 'no'
              }
            }
          }
        }
      };
    }

    case 'FINALIZE_GROUP_MISSION_VOTE': {
      const currentMissionState = state.gauntletState?.missionState || {};
      const pendingVote = currentMissionState.pendingGroupVote;

      if (!pendingVote) {
        return state;
      }

      // Tally votes
      const votes = Object.values(pendingVote.votes);
      const yesVotes = votes.filter(v => v === 'yes').length;
      const noVotes = votes.filter(v => v === 'no').length;
      const totalCastVotes = yesVotes + noVotes;

      // Majority required (>50% of cast votes)
      const passed = totalCastVotes > 0 && yesVotes > totalCastVotes / 2;

      if (passed) {
        const mission = getMissionById(pendingVote.missionId);

        return {
          ...state,
          gauntletState: {
            ...state.gauntletState,
            missionState: {
              ...currentMissionState,
              pendingGroupVote: null,
              groupMission: {
                selectedMissionId: pendingVote.missionId,
                factionId: pendingVote.factionId,
                status: 'active',
                progress: initializeMissionProgress(mission),
                lockedIn: false,
                selectedAt: Date.now()
              }
            }
          }
        };
      } else {
        // Vote failed - clear pending vote
        return {
          ...state,
          gauntletState: {
            ...state.gauntletState,
            missionState: {
              ...currentMissionState,
              pendingGroupVote: null
            }
          }
        };
      }
    }

    case 'CANCEL_GROUP_MISSION_VOTE': {
      const currentMissionState = state.gauntletState?.missionState || {};

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            pendingGroupVote: null
          }
        }
      };
    }

    case 'CANCEL_GROUP_MISSION': {
      const { applyPenalty = false } = action.payload || {};

      const currentMissionState = state.gauntletState?.missionState || {};
      const groupMission = currentMissionState.groupMission;

      if (!groupMission) {
        return state;
      }

      // Apply penalties to all characters if needed
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (applyPenalty && groupMission.lockedIn) {
        const mission = getMissionById(groupMission.selectedMissionId);
        if (mission?.penalties?.crowdFavorAll) {
          // Apply to all characters
          Object.keys(newCrowdFavor).forEach(charId => {
            newCrowdFavor[charId] = {
              ...newCrowdFavor[charId],
              current: Math.max(0, (newCrowdFavor[charId].current || 0) + mission.penalties.crowdFavorAll)
            };
          });
        }

        if (mission?.penalties?.factionStandingAll && groupMission.factionId) {
          const currentStanding = newFactionStandings[groupMission.factionId] || 0;
          newFactionStandings[groupMission.factionId] = Math.max(0, currentStanding + mission.penalties.factionStandingAll);
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            groupMission: null
          }
        }
      };
    }

    case 'UPDATE_GROUP_MISSION_PROGRESS': {
      const { triggerType, value = 1 } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const groupMission = currentMissionState.groupMission;

      if (!groupMission || groupMission.status !== 'active') {
        return state;
      }

      const mission = getMissionById(groupMission.selectedMissionId);
      if (!mission || mission.trigger?.type !== triggerType) {
        return state;
      }

      const newProgress = {
        ...groupMission.progress,
        current: (groupMission.progress.current || 0) + value
      };

      // Check if mission is now complete
      if (isMissionComplete(mission, newProgress)) {
        newProgress.completed = true;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            groupMission: {
              ...groupMission,
              progress: newProgress
            }
          }
        }
      };
    }

    case 'COMPLETE_GROUP_MISSION': {
      const currentMissionState = state.gauntletState?.missionState || {};
      const groupMission = currentMissionState.groupMission;

      if (!groupMission) {
        return state;
      }

      const mission = getMissionById(groupMission.selectedMissionId);

      // Apply rewards to all characters
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (mission?.rewards) {
        // Apply crowd favor reward to all
        if (mission.rewards.crowdFavorAll) {
          Object.keys(newCrowdFavor).forEach(charId => {
            newCrowdFavor[charId] = {
              ...newCrowdFavor[charId],
              current: (newCrowdFavor[charId].current || 0) + mission.rewards.crowdFavorAll
            };
          });
        }

        // Apply faction standing reward
        if (mission.rewards.factionStandingAll && groupMission.factionId) {
          const currentStanding = newFactionStandings[groupMission.factionId] || 0;
          newFactionStandings[groupMission.factionId] = Math.min(100, currentStanding + mission.rewards.factionStandingAll);
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            groupMission: {
              ...groupMission,
              status: 'completed',
              completedAt: Date.now()
            }
          }
        }
      };
    }

    case 'FAIL_GROUP_MISSION': {
      const currentMissionState = state.gauntletState?.missionState || {};
      const groupMission = currentMissionState.groupMission;

      if (!groupMission) {
        return state;
      }

      const mission = getMissionById(groupMission.selectedMissionId);

      // Apply penalties to all characters
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (mission?.penalties) {
        // Apply crowd favor penalty to all
        if (mission.penalties.crowdFavorAll) {
          Object.keys(newCrowdFavor).forEach(charId => {
            newCrowdFavor[charId] = {
              ...newCrowdFavor[charId],
              current: Math.max(0, (newCrowdFavor[charId].current || 0) + mission.penalties.crowdFavorAll)
            };
          });
        }

        // Apply faction standing penalty
        if (mission.penalties.factionStandingAll && groupMission.factionId) {
          const currentStanding = newFactionStandings[groupMission.factionId] || 0;
          newFactionStandings[groupMission.factionId] = Math.max(0, currentStanding + mission.penalties.factionStandingAll);
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            groupMission: {
              ...groupMission,
              status: 'failed',
              failedAt: Date.now()
            }
          }
        }
      };
    }

    // ========================================
    // COMBAT TRACKING
    // ========================================

    case 'RESET_COMBAT_TRACKING': {
      const currentMissionState = state.gauntletState?.missionState || {};

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            combatTracking: getDefaultCombatTracking()
          }
        }
      };
    }

    // ========================================
    // PERSONAL MISSION POOL ACTIONS (NEW)
    // ========================================

    case 'GENERATE_PERSONAL_MISSION_POOL': {
      const { characterId, options = {} } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentMissionPools = currentMissionState.personalMissionPools || {};

      // Generate a diverse pool of 8 missions
      const missionPool = generateDiversePool(options);

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissionPools: {
              ...currentMissionPools,
              [characterId]: {
                availableMissions: missionPool,
                generatedAt: Date.now(),
                selectedMissionId: null
              }
            }
          }
        }
      };
    }

    case 'SELECT_FROM_PERSONAL_MISSION_POOL': {
      const { characterId, missionId } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentMissionPools = currentMissionState.personalMissionPools || {};
      const currentPool = currentMissionPools[characterId];

      if (!currentPool) {
        console.warn(`[MissionReducer] No mission pool found for character: ${characterId}`);
        return state;
      }

      // Find the mission in the pool
      const selectedMission = currentPool.availableMissions.find(m => m.id === missionId);
      if (!selectedMission) {
        console.warn(`[MissionReducer] Mission ${missionId} not found in pool`);
        return state;
      }

      // Initialize progress tracking for the new mission
      const progress = initializePersonalMissionProgress(selectedMission, characterId);
      const currentPersonalMissions = currentMissionState.personalMissions || {};

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                selectedMissionId: missionId,
                missionData: selectedMission,
                factionId: selectedMission.rewards?.factionStanding?.primary?.faction || null,
                status: 'active',
                progress: progress,
                lockedIn: false,
                selectedAt: Date.now(),
                isNewPersonalMission: true // Flag to distinguish from old mission system
              }
            },
            personalMissionPools: {
              ...currentMissionPools,
              [characterId]: {
                ...currentPool,
                selectedMissionId: missionId
              }
            }
          }
        }
      };
    }

    case 'CLEAR_PERSONAL_MISSION_POOL': {
      const { characterId } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentMissionPools = { ...currentMissionState.personalMissionPools } || {};

      // Remove the pool for this character
      delete currentMissionPools[characterId];

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissionPools: currentMissionPools
          }
        }
      };
    }

    case 'UPDATE_PERSONAL_MISSION_TRACKING': {
      const { characterId, trackingKey, value, operation = 'set' } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData || missionData.status !== 'active' || !missionData.isNewPersonalMission) {
        return state;
      }

      const currentTracking = missionData.progress?.tracking || {};
      let newValue;

      switch (operation) {
        case 'increment':
          newValue = (currentTracking[trackingKey] || 0) + (value || 1);
          break;
        case 'set':
          newValue = value;
          break;
        case 'toggle':
          newValue = !currentTracking[trackingKey];
          break;
        default:
          newValue = value;
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                progress: {
                  ...missionData.progress,
                  tracking: {
                    ...currentTracking,
                    [trackingKey]: newValue
                  }
                }
              }
            }
          }
        }
      };
    }

    case 'PROCESS_PERSONAL_MISSION_EVENT': {
      const { characterId, event: incomingEvent, state: gameState, character } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData || missionData.status !== 'active' || !missionData.isNewPersonalMission) {
        return state;
      }

      let event = incomingEvent;
      let stateForEvent = state;
      if (incomingEvent.type === 'KILL') {
        const tracking = currentMissionState.combatTracking || getDefaultCombatTracking();
        const isFirstKill = !tracking.firstKillerId;
        const targetContributions = currentMissionState.personalDamageContributions?.[incomingEvent.targetId] || {};
        const wasWeakenedByAlly = Object.entries(targetContributions).some(([otherId, damage]) =>
          otherId !== characterId && damage > 0
        );
        event = { ...incomingEvent, isFirstKill, wasWeakenedByAlly };
        if (isFirstKill) {
          stateForEvent = {
            ...state,
            gauntletState: {
              ...state.gauntletState,
              missionState: {
                ...currentMissionState,
                combatTracking: { ...tracking, firstKillerId: characterId }
              }
            }
          };
        }
      }

      // Process event through standard tracker
      const updatedProgress = processPersonalMissionEvent(
        missionData.progress,
        event,
        gameState || stateForEvent,
        character || getMissionCharacter(stateForEvent, characterId)
      );

      // Evaluate if this completed the mission
      const missionDef = missionData.missionData || getPersonalMissionById(missionData.selectedMissionId);
      const evaluation = evaluatePersonalMissionCompletion(updatedProgress, missionDef);

      // Generate updated state
      const newState = {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                progress: evaluation.progress
              }
            }
          }
        }
      };

      // If completed immediately trigger rewards
      if (evaluation.completed && !missionData.progress.completed) {
        return missionReducer(newState, {
          type: 'COMPLETE_PERSONAL_MISSION_WITH_REWARDS',
          payload: { characterId, missionId: missionData.selectedMissionId }
        });
      }

      return newState;
    }

    case 'BROADCAST_PERSONAL_MISSION_EVENT': {
      const { event, excludeCharacterId = null } = action.payload || {};
      const missions = state.gauntletState?.missionState?.personalMissions || {};
      return Object.entries(missions).reduce((nextState, [characterId, missionData]) => {
        if (characterId === excludeCharacterId || missionData.status !== 'active') return nextState;
        return missionReducer(nextState, {
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: { characterId, event, state }
        });
      }, state);
    }

    case 'RECORD_PERSONAL_MISSION_DAMAGE': {
      const { attackerId, targetId, damage = 0, targetIsHighestCR = false } = action.payload || {};
      if (!attackerId || !targetId || damage <= 0) return state;
      const currentMissionState = state.gauntletState?.missionState || {};
      const contributions = currentMissionState.personalDamageContributions || {};
      const targetContributions = contributions[targetId] || {};
      const highestCRDamage = currentMissionState.highestCRDamageByCharacter || {};
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            personalDamageContributions: {
              ...contributions,
              [targetId]: {
                ...targetContributions,
                [attackerId]: (targetContributions[attackerId] || 0) + damage
              }
            },
            highestCRDamageByCharacter: targetIsHighestCR
              ? { ...highestCRDamage, [attackerId]: (highestCRDamage[attackerId] || 0) + damage }
              : highestCRDamage
          }
        }
      };
    }

    case 'RESOLVE_PERSONAL_MISSIONS_AFTER_COMBAT': {
      const missions = state.gauntletState?.missionState?.personalMissions || {};
      const activeEntries = Object.entries(missions).filter(([, missionData]) => missionData.status === 'active');
      const damageByCharacter = state.gauntletState?.missionState?.highestCRDamageByCharacter || {};
      const highestBossDamage = Math.max(0, ...Object.values(damageByCharacter));
      const uniqueTopDamagers = Object.entries(damageByCharacter).filter(([, damage]) => damage === highestBossDamage && damage > 0);
      const topDamagerId = uniqueTopDamagers.length === 1 ? uniqueTopDamagers[0][0] : null;

      return activeEntries.reduce((nextState, [characterId]) => {
        const character = getMissionCharacter(state, characterId);
        const afterFightEvent = missionReducer(nextState, {
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: {
            characterId,
            state,
            character,
            event: {
              type: 'FIGHT_END',
              topDamagerOnBoss: topDamagerId,
              currentHp: character?.hitPoints?.current ?? character?.currentHp ?? 0,
              maxHp: character?.hitPoints?.max ?? character?.maxHp ?? 1,
              wasConscious: (character?.hitPoints?.current ?? character?.currentHp ?? 0) > 0
            }
          }
        });
        const resolvedMission = afterFightEvent.gauntletState?.missionState?.personalMissions?.[characterId];
        if (resolvedMission?.status === 'completed') return afterFightEvent;
        return missionReducer(afterFightEvent, {
          type: 'FAIL_PERSONAL_MISSION',
          payload: { characterId, reason: 'Objective not completed before the fight ended' }
        });
      }, state);
    }

    case 'COMPLETE_PERSONAL_MISSION_WITH_REWARDS': {
      const { characterId, missionId } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData || missionData.selectedMissionId !== missionId) {
        return state;
      }

      // Get the mission from stored data or by ID
      const mission = missionData.missionData || getPersonalMissionById(missionId);
      if (!mission) {
        console.warn(`[MissionReducer] Mission not found: ${missionId}`);
        return state;
      }

      // Apply rewards
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };
      let goldReward = 0;
      let tokenReward = null;
      const pendingGauntletRewards = [...(state.gauntletState?.pendingGauntletMissionRewards || [])];

      const rewards = mission.rewards;

      if (rewards) {
        // Apply crowd favor reward
        if (rewards.crowdFavor && newCrowdFavor[characterId]) {
          newCrowdFavor[characterId] = {
            ...newCrowdFavor[characterId],
            current: (newCrowdFavor[characterId].current || 0) + rewards.crowdFavor
          };
        }

        // Apply gold reward
        if (rewards.gold) {
          goldReward = rewards.gold;
        }

        // Apply faction standing rewards
        if (rewards.factionStanding) {
          // Primary faction
          if (rewards.factionStanding.primary) {
            const { faction, amount } = rewards.factionStanding.primary;
            const currentStanding = newFactionStandings[faction] || 0;
            newFactionStandings[faction] = Math.min(100, currentStanding + amount);
            pendingGauntletRewards.push({ id: `${characterId}-${missionId}-primary`, characterId, factionId: faction, amount });
          }
          // Secondary faction
          if (rewards.factionStanding.secondary) {
            const { faction, amount } = rewards.factionStanding.secondary;
            const currentStanding = newFactionStandings[faction] || 0;
            newFactionStandings[faction] = Math.min(100, currentStanding + amount);
            pendingGauntletRewards.push({ id: `${characterId}-${missionId}-secondary`, characterId, factionId: faction, amount });
          }
        }

        // Roll and apply token rewards
        if (rewards.tokens) {
          const tokenCount = rollTokenReward(rewards.tokens.die);
          const tokenColor = rewards.tokens.color;
          tokenReward = { amount: tokenCount, color: tokenColor };

          // Store the rolled amount for display
          console.log(`[MissionReducer] Awarded ${tokenCount} ${tokenColor} tokens to ${characterId}`);
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        playerCharacters: updateMissionCharacterRewards(state, characterId, goldReward, tokenReward),
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          pendingGauntletMissionRewards: pendingGauntletRewards,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                status: 'completed',
                completedAt: Date.now(),
                rewardSummary: { gold: goldReward, tokens: tokenReward, crowdFavor: rewards?.crowdFavor || 0 }
              }
            }
          }
        }
      };
    }

    case 'FAIL_PERSONAL_MISSION': {
      const { characterId, reason = 'Mission failed' } = action.payload;
      const currentMissionState = state.gauntletState?.missionState || {};
      const missions = currentMissionState.personalMissions || {};
      const missionData = missions[characterId];
      if (!missionData || missionData.status !== 'active') return state;
      const mission = missionData.missionData || getPersonalMissionById(missionData.selectedMissionId);
      const penalty = mission?.penalties || {};
      const crowdFavor = { ...state.crowdFavor };
      if (penalty.crowdFavor) {
        const current = crowdFavor[characterId] || { current: 0 };
        crowdFavor[characterId] = { ...current, current: Math.max(0, (current.current || 0) + penalty.crowdFavor) };
      }
      const pending = [...(state.gauntletState?.pendingGauntletMissionRewards || [])];
      if (penalty.factionStanding?.faction && penalty.factionStanding.amount) {
        pending.push({
          id: `${characterId}-${missionData.selectedMissionId}-failure`,
          characterId,
          factionId: penalty.factionStanding.faction,
          amount: penalty.factionStanding.amount
        });
      }
      return {
        ...state,
        crowdFavor,
        gauntletState: {
          ...state.gauntletState,
          pendingGauntletMissionRewards: pending,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...missions,
              [characterId]: { ...missionData, status: 'failed', failedAt: Date.now(), failureReason: reason }
            }
          }
        }
      };
    }

    case 'MARK_GAUNTLET_MISSION_REWARDS_APPLIED': {
      const appliedIds = new Set(action.payload?.ids || []);
      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          pendingGauntletMissionRewards: (state.gauntletState?.pendingGauntletMissionRewards || []).filter(reward => !appliedIds.has(reward.id))
        }
      };
    }

    case 'CANCEL_PERSONAL_MISSION_DURING_COMBAT': {
      // Canceling during combat means no rewards but mission is void
      // The player was "bound" to the mission by entering combat
      const { characterId } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentPersonalMissions = currentMissionState.personalMissions || {};
      const missionData = currentPersonalMissions[characterId];

      if (!missionData) {
        return state;
      }

      // Apply penalty since they are bound to mission during combat
      const mission = missionData.missionData || getPersonalMissionById(missionData.selectedMissionId);
      let newCrowdFavor = { ...state.crowdFavor };
      let newFactionStandings = { ...state.gauntletState?.factionStandings };

      if (mission?.penalties) {
        // Apply crowd favor penalty
        if (mission.penalties.crowdFavor && newCrowdFavor[characterId]) {
          newCrowdFavor[characterId] = {
            ...newCrowdFavor[characterId],
            current: Math.max(0, (newCrowdFavor[characterId].current || 0) + mission.penalties.crowdFavor)
          };
        }

        // Apply faction standing penalty
        if (mission.penalties.factionStanding) {
          const { faction, amount } = mission.penalties.factionStanding;
          if (faction) {
            const currentStanding = newFactionStandings[faction] || 0;
            newFactionStandings[faction] = Math.max(0, currentStanding + amount);
          }
        }
      }

      return {
        ...state,
        crowdFavor: newCrowdFavor,
        gauntletState: {
          ...state.gauntletState,
          factionStandings: newFactionStandings,
          missionState: {
            ...currentMissionState,
            personalMissions: {
              ...currentPersonalMissions,
              [characterId]: {
                ...missionData,
                status: 'cancelled',
                cancelledAt: Date.now()
              }
            }
          }
        }
      };
    }

    case 'TRACK_COMBAT_EVENT': {
      const { eventType, characterId, value = 1, data = {} } = action.payload;

      const currentMissionState = state.gauntletState?.missionState || {};
      const currentTracking = currentMissionState.combatTracking || getDefaultCombatTracking();

      let newTracking = { ...currentTracking };

      switch (eventType) {
        case 'kill':
          newTracking.killsByCharacter = {
            ...newTracking.killsByCharacter,
            [characterId]: (newTracking.killsByCharacter[characterId] || 0) + value
          };
          newTracking.partyKills = (newTracking.partyKills || 0) + value;
          // Track first kill
          if (!newTracking.firstKillerId) {
            newTracking.firstKillerId = characterId;
          }
          break;

        case 'damage':
          newTracking.damageByCharacter = {
            ...newTracking.damageByCharacter,
            [characterId]: (newTracking.damageByCharacter[characterId] || 0) + value
          };
          break;

        case 'damage_taken':
          newTracking.damageTakenByCharacter = {
            ...newTracking.damageTakenByCharacter,
            [characterId]: (newTracking.damageTakenByCharacter[characterId] || 0) + value
          };
          break;

        case 'critical_hit':
          newTracking.criticalHitsByCharacter = {
            ...newTracking.criticalHitsByCharacter,
            [characterId]: (newTracking.criticalHitsByCharacter[characterId] || 0) + value
          };
          break;

        case 'missed_attack':
          newTracking.missedAttacksByCharacter = {
            ...newTracking.missedAttacksByCharacter,
            [characterId]: (newTracking.missedAttacksByCharacter[characterId] || 0) + value
          };
          break;

        case 'spell_cast':
          newTracking.spellsCastByCharacter = {
            ...newTracking.spellsCastByCharacter,
            [characterId]: (newTracking.spellsCastByCharacter[characterId] || 0) + value
          };
          if (data.isLeveled) {
            newTracking.leveledSpellsCast = (newTracking.leveledSpellsCast || 0) + value;
          }
          break;

        case 'spell_kill':
          newTracking.spellKillsByCharacter = {
            ...newTracking.spellKillsByCharacter,
            [characterId]: (newTracking.spellKillsByCharacter[characterId] || 0) + value
          };
          break;

        case 'healing':
          newTracking.healingByCharacter = {
            ...newTracking.healingByCharacter,
            [characterId]: (newTracking.healingByCharacter[characterId] || 0) + value
          };
          break;

        case 'condition_applied':
          newTracking.conditionsAppliedByCharacter = {
            ...newTracking.conditionsAppliedByCharacter,
            [characterId]: (newTracking.conditionsAppliedByCharacter[characterId] || 0) + value
          };
          break;

        case 'showboat_success':
          newTracking.showboatSuccessByCharacter = {
            ...newTracking.showboatSuccessByCharacter,
            [characterId]: (newTracking.showboatSuccessByCharacter[characterId] || 0) + value
          };
          break;

        case 'hidden':
          newTracking.timesHiddenByCharacter = {
            ...newTracking.timesHiddenByCharacter,
            [characterId]: (newTracking.timesHiddenByCharacter[characterId] || 0) + value
          };
          break;

        case 'hidden_kill':
          newTracking.hiddenKillsByCharacter = {
            ...newTracking.hiddenKillsByCharacter,
            [characterId]: (newTracking.hiddenKillsByCharacter[characterId] || 0) + value
          };
          break;

        case 'item_looted':
          newTracking.itemsLootedByCharacter = {
            ...newTracking.itemsLootedByCharacter,
            [characterId]: (newTracking.itemsLootedByCharacter[characterId] || 0) + value
          };
          break;

        case 'ally_downed':
          newTracking.anyAllyDowned = true;
          break;

        case 'round_end':
          newTracking.roundNumber = (newTracking.roundNumber || 1) + 1;
          break;

        default:
          console.warn(`[MissionReducer] Unknown combat event type: ${eventType}`);
      }

      return {
        ...state,
        gauntletState: {
          ...state.gauntletState,
          missionState: {
            ...currentMissionState,
            combatTracking: newTracking
          }
        }
      };
    }

    default:
      return null; // Return null to indicate action wasn't handled
  }
};

export default missionReducer;
