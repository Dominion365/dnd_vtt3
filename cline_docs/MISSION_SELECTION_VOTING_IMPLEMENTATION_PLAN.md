# Mission Selection & Group Voting System Implementation Plan

## Overview

This document outlines the implementation plan for the mission selection UI (during rest phase) and the group mission voting system. This builds upon the existing mission display in the Inventory tab.

---

## Current State (Already Implemented)

### Files Created:
- `src/components/Gauntlet/RestPhase/sponsors/MissionData.js` - Mission definitions
- `src/components/GauntletHUD/tabs/InventoryTab.jsx` - Mission display in HUD
- `src/components/GauntletHUD/styles/tabs/inventory.css` - Mission display styles
- `cline_docs/GAUNTLET_SPONSOR_MISSION_SYSTEM.md` - Full system design document

### What Works:
- Missions display in Inventory tab (if selected)
- Cancel confirmation with combat penalty warning
- Long-press detail popup
- Crowd favor compact display

### What's Missing:
1. State management (reducer actions)
2. Personal mission selection UI
3. Group mission voting system
4. Progress tracking during combat

---

## Phase 1: State Management

### 1.1 Add Mission State to `gameState.js`

```javascript
// Add to initial gauntletState
gauntletState: {
  // ... existing state
  missionState: {
    // Personal missions per character
    personalMissions: {
      // [characterId]: {
      //   selectedMissionId: 'slay_three',
      //   factionId: 'obsidian_choir',
      //   status: 'active', // 'active', 'completed', 'failed', 'cancelled'
      //   progress: {
      //     current: 0,
      //     target: 3
      //   },
      //   lockedIn: false // Becomes true when combat starts
      // }
    },
    
    // Group mission (shared by party)
    groupMission: null,
    // {
    //   selectedMissionId: 'total_annihilation',
    //   factionId: 'emberbrand_legion',
    //   status: 'active',
    //   progress: { currentRound: 0, targetRound: 8 },
    //   lockedIn: false
    // }
    
    // Pending vote for group mission
    pendingGroupVote: null
    // {
    //   missionId: 'endurance_match',
    //   factionId: 'stone_covenant',
    //   proposerId: 'char_1',
    //   proposerName: 'Thorin',
    //   votes: { char_1: 'yes', char_2: 'yes', char_3: null, char_4: 'no' },
    //   timestamp: Date.now(),
    //   expiresAt: Date.now() + 60000 // 1 minute timeout
    // }
  }
}
```

### 1.2 Create `missionReducer.js`

**Location:** `src/context/GameContext/reducers/missionReducer.js`

```javascript
// Actions to implement:
export const missionReducer = (state, action) => {
  switch (action.type) {
    case 'SELECT_PERSONAL_MISSION':
      // Set a character's personal mission
      // payload: { characterId, missionId, factionId }
      
    case 'CANCEL_PERSONAL_MISSION':
      // Cancel a mission (with or without penalty)
      // payload: { characterId, missionId, applyPenalty, penalties }
      
    case 'UPDATE_MISSION_PROGRESS':
      // Update progress on a mission trigger
      // payload: { characterId, triggerType, value }
      
    case 'COMPLETE_MISSION':
      // Mark mission complete and apply rewards
      // payload: { characterId, missionId, rewards }
      
    case 'FAIL_MISSION':
      // Mark mission failed and apply penalties
      // payload: { characterId, missionId, penalties }
      
    case 'LOCK_MISSIONS_FOR_COMBAT':
      // Lock all missions when combat starts
      // payload: {}
      
    case 'UNLOCK_MISSIONS_AFTER_COMBAT':
      // Unlock missions after combat ends (evaluate completion)
      // payload: {}
      
    case 'PROPOSE_GROUP_MISSION':
      // Start a vote for group mission
      // payload: { proposerId, proposerName, missionId, factionId }
      
    case 'VOTE_GROUP_MISSION':
      // Cast a vote on pending group mission
      // payload: { characterId, vote: 'yes'|'no' }
      
    case 'FINALIZE_GROUP_MISSION_VOTE':
      // Tally votes and set or reject group mission
      // payload: {}
      
    case 'CANCEL_GROUP_MISSION_VOTE':
      // Cancel pending vote (timeout or proposer cancel)
      // payload: {}
      
    case 'UPDATE_GROUP_MISSION_PROGRESS':
      // Update group mission progress
      // payload: { triggerType, value }
      
    default:
      return state;
  }
};
```

### 1.3 Integrate Reducer

**File:** `src/context/GameContext/GameProvider.jsx`

- Import missionReducer
- Add to combined reducer
- Ensure gauntletState.missionState is initialized

---

## Phase 2: Personal Mission Selection UI

### 2.1 Create `MissionSelectionPanel.jsx`

**Location:** `src/components/Gauntlet/RestPhase/sponsors/MissionSelectionPanel.jsx`

#### Component Structure:
```jsx
// Props
const MissionSelectionPanel = ({ 
  character,         // Current character
  currentMission,    // Currently selected mission (if any)
  factionStandings,  // Character's standings with factions
  inCombat,          // If true, disable selection
  onSelectMission,   // (missionId, factionId) => void
  onClose            // Close panel
}) => { ... }
```

#### UI Layout:
```
┌─────────────────────────────────────────┐
│ 🎯 Select Personal Mission        [✕]   │
├─────────────────────────────────────────┤
│ Current: [Mission Name] or "None"       │
├─────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐ │
│ │ Filter: [All▼] [Easy▼] [Medium▼]    │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─ KILL MISSIONS ────────────────────┐  │
│ │ 💀 Slay Three Foes        ⭐ [+]   │  │
│ │ ⚰️ The Executioner       ⭐⭐ [+]  │  │
│ │ 🩸 First Blood           ⭐ [+]    │  │
│ └───────────────────────────────────┘   │
│                                         │
│ ┌─ DAMAGE MISSIONS ──────────────────┐  │
│ │ 💥 Heavy Hitter          ⭐ [+]    │  │
│ │ 💢 Devastating Force    ⭐⭐ [+]   │  │
│ └───────────────────────────────────┘   │
│                                         │
│ ... more categories ...                 │
└─────────────────────────────────────────┘
```

#### Mission Row Component:
```jsx
const MissionRow = ({ mission, isSelected, isLocked, onSelect }) => (
  <div className={`mission-row ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''}`}>
    <span className="mission-icon">{mission.icon}</span>
    <div className="mission-info">
      <div className="mission-name">{mission.name}</div>
      <div className="mission-desc">{mission.shortDescription}</div>
    </div>
    <span className="mission-difficulty" style={{ color: getDifficultyColor(mission.difficulty) }}>
      {getDifficultyLabel(mission.difficulty)}
    </span>
    <div className="mission-rewards">
      <span>🏟️+{mission.rewards?.crowdFavor || 0}</span>
      <span>💰+{mission.rewards?.gold || 0}</span>
    </div>
    {!isLocked && (
      <button className="mission-select-btn" onClick={() => onSelect(mission)}>
        {isSelected ? '✓' : '+'}
      </button>
    )}
  </div>
);
```

### 2.2 Create `MissionSelectionPanel.css`

**Location:** `src/components/Gauntlet/RestPhase/sponsors/MissionSelectionPanel.css`

Key styles:
- Category headers with collapsible sections
- Mission rows with hover/selection states
- Difficulty color coding
- Locked state for unavailable missions

### 2.3 Integrate into Rest Phase

**Modify:** `src/components/Gauntlet/RestPhase/RestActivitiesPanel.jsx`

Add a "Missions" button that opens the MissionSelectionPanel:

```jsx
// In rest activities list
<div className="rest-activity" onClick={() => setShowMissionPanel(true)}>
  <span className="activity-icon">🎯</span>
  <span className="activity-name">Select Mission</span>
  <span className="activity-status">
    {currentMission ? currentMission.name : 'None'}
  </span>
</div>
```

---

## Phase 3: Group Mission Voting System

### 3.1 Create `GroupMissionVotePopup.jsx`

**Location:** `src/components/GauntletHUD/components/GroupMissionVotePopup.jsx`

#### For Vote Proposer (showing vote status):
```
┌─────────────────────────────────────────┐
│ 👥 Group Mission Proposed               │
├─────────────────────────────────────────┤
│ ⚔️ Total Annihilation                   │
│ "Defeat all enemies before round 8"     │
│                                         │
│ ┌─ Votes ──────────────────────────────┐│
│ │ Thorin (you) ✓ Yes                   ││
│ │ Elara        ✓ Yes                   ││
│ │ Grimshaw     ⏳ Waiting...           ││
│ │ Zara         ✗ No                    ││
│ └──────────────────────────────────────┘│
│                                         │
│ Time remaining: 0:45                    │
│                                         │
│ [Cancel Proposal]                       │
└─────────────────────────────────────────┘
```

#### For Vote Receiver:
```
┌─────────────────────────────────────────┐
│ 👥 Group Mission Vote                   │
├─────────────────────────────────────────┤
│ Thorin proposes:                        │
│                                         │
│ ⚔️ Total Annihilation                   │
│ "Defeat all enemies before round 8"     │
│                                         │
│ Rewards: 🏟️+8 All, 💰+100 Party        │
│ Penalties: 🏟️-5 All, 📉-5 Standing     │
│                                         │
│ Time remaining: 0:45                    │
│                                         │
│     [✓ Accept]    [✗ Decline]           │
└─────────────────────────────────────────┘
```

### 3.2 Component Logic

```jsx
const GroupMissionVotePopup = ({
  voteData,           // pendingGroupVote from state
  currentCharacterId, // Which player this is
  characterName,
  onVote,             // (vote: 'yes'|'no') => void
  onCancel,           // Cancel proposal (only for proposer)
  corner,
  isRotated
}) => {
  const isProposer = voteData.proposerId === currentCharacterId;
  const hasVoted = voteData.votes[currentCharacterId] != null;
  const timeRemaining = calculateTimeRemaining(voteData.expiresAt);
  
  // Tally votes
  const votes = Object.values(voteData.votes);
  const yesCount = votes.filter(v => v === 'yes').length;
  const noCount = votes.filter(v => v === 'no').length;
  const pendingCount = votes.filter(v => v === null).length;
  
  // Auto-close on timeout
  useEffect(() => {
    if (timeRemaining <= 0) {
      // Vote expires - notify system
    }
  }, [timeRemaining]);
  
  // ...render based on isProposer
};
```

### 3.3 Voting Rules

1. **Proposal**: Any player can propose a group mission during rest phase
2. **Voting Period**: 60 seconds to vote (configurable)
3. **Passing**: Requires majority (>50%) yes votes
4. **Ties**: Tie = rejection (no mission)
5. **Abstain**: Not voting counts as abstain (ignored in tally)
6. **Timeout**: If time expires with pending votes, tally current votes
7. **Change Vote**: Players can change vote before time expires
8. **Cancel**: Proposer can cancel the vote

### 3.4 Integration Points

**Show popup when vote is pending:**
```jsx
// In GauntletPlayerHUD.jsx
{pendingGroupVote && !inCombat && (
  <GroupMissionVotePopup
    voteData={pendingGroupVote}
    currentCharacterId={character.id}
    onVote={(vote) => dispatch({ type: 'VOTE_GROUP_MISSION', payload: { characterId: character.id, vote } })}
    onCancel={() => dispatch({ type: 'CANCEL_GROUP_MISSION_VOTE' })}
  />
)}
```

---

## Phase 4: Progress Tracking Integration

### 4.1 Combat Event Hooks

Create a utility to track mission progress during combat:

**Location:** `src/utils/missionProgressTracker.js`

```javascript
/**
 * Check if a combat event should update mission progress
 */
export const processCombatEvent = (event, missionState, dispatch) => {
  const { type, characterId, data } = event;
  
  // Check personal mission for this character
  const personalMission = missionState.personalMissions[characterId];
  if (personalMission && personalMission.status === 'active') {
    const trigger = getMissionById(personalMission.selectedMissionId)?.trigger;
    
    if (shouldUpdateProgress(trigger, type, data)) {
      dispatch({
        type: 'UPDATE_MISSION_PROGRESS',
        payload: {
          characterId,
          triggerType: trigger.type,
          value: calculateProgressValue(trigger, type, data)
        }
      });
    }
  }
  
  // Check group mission
  if (missionState.groupMission && missionState.groupMission.status === 'active') {
    const groupTrigger = getMissionById(missionState.groupMission.selectedMissionId)?.trigger;
    
    if (shouldUpdateGroupProgress(groupTrigger, type, data)) {
      dispatch({
        type: 'UPDATE_GROUP_MISSION_PROGRESS',
        payload: {
          triggerType: groupTrigger.type,
          value: calculateGroupProgressValue(groupTrigger, type, data)
        }
      });
    }
  }
};

/**
 * Event types to mission triggers mapping
 */
const EVENT_TO_TRIGGER = {
  'ENEMY_KILLED': ['kill_count', 'first_kill', 'spell_kills', 'hidden_kill'],
  'DAMAGE_DEALT': ['damage_dealt', 'single_attack_damage'],
  'DAMAGE_TAKEN': ['no_damage_taken'],
  'CRITICAL_HIT': ['critical_hits', 'no_misses'],
  'ATTACK_MISSED': ['no_misses'],
  'SPELL_CAST': ['spells_cast'],
  'CONDITION_APPLIED': ['conditions_applied'],
  'ALLY_HEALED': ['healing_dealt'],
  'SHOWBOAT_SUCCESS': ['showboat_success'],
  'HIDE_ACTION': ['times_hidden'],
  'ITEM_LOOTED': ['items_looted'],
  'ROUND_END': ['all_enemies_dead_by_round', 'survive_rounds', 'win_by_round'],
  'COMBAT_END': ['conscious_at_end', 'no_ally_downed', 'no_party_downed', 'hp_percentage_end'],
};
```

### 4.2 Hook into Combat Events

**Modify:** `src/context/GameContext/reducers/combat/combatCoreReducer.js`

Add mission progress tracking to relevant action handlers:

```javascript
case 'APPLY_DAMAGE':
  // ... existing damage logic
  
  // Track mission progress
  processCombatEvent({
    type: 'DAMAGE_DEALT',
    characterId: action.payload.attackerId,
    data: { damage: action.payload.damage }
  }, state.gauntletState?.missionState, dispatch);
  
  return newState;

case 'KILL_ENEMY':
  // ... existing kill logic
  
  processCombatEvent({
    type: 'ENEMY_KILLED',
    characterId: action.payload.killerId,
    data: { enemyId: action.payload.targetId }
  }, state.gauntletState?.missionState, dispatch);
  
  return newState;
```

---

## Phase 5: Combat End Evaluation

### 5.1 Evaluate Missions on Combat End

When combat ends, evaluate all active missions:

```javascript
// In combat end handler
case 'END_COMBAT':
  const combatResult = action.payload.victory ? 'victory' : 'defeat';
  
  // Evaluate all personal missions
  Object.entries(state.gauntletState.missionState.personalMissions).forEach(([charId, missionData]) => {
    if (missionData.status === 'active') {
      const mission = getMissionById(missionData.selectedMissionId);
      const isComplete = evaluateMissionCompletion(mission, missionData.progress, combatResult);
      
      if (isComplete) {
        dispatch({ type: 'COMPLETE_MISSION', payload: { characterId: charId, missionId: mission.id, rewards: mission.rewards } });
      } else {
        dispatch({ type: 'FAIL_MISSION', payload: { characterId: charId, missionId: mission.id, penalties: mission.penalties } });
      }
    }
  });
  
  // Evaluate group mission
  if (state.gauntletState.missionState.groupMission?.status === 'active') {
    const groupMission = getMissionById(state.gauntletState.missionState.groupMission.selectedMissionId);
    const isComplete = evaluateGroupMissionCompletion(groupMission, state.gauntletState.missionState.groupMission.progress, combatResult);
    
    if (isComplete) {
      dispatch({ type: 'COMPLETE_GROUP_MISSION', payload: { rewards: groupMission.rewards } });
    } else {
      dispatch({ type: 'FAIL_GROUP_MISSION', payload: { penalties: groupMission.penalties } });
    }
  }
  
  // Unlock missions for next selection
  dispatch({ type: 'UNLOCK_MISSIONS_AFTER_COMBAT' });
  
  return newState;
```

---

## File Summary

### New Files to Create:
| File | Purpose |
|------|---------|
| `src/context/GameContext/reducers/missionReducer.js` | Mission state management |
| `src/components/Gauntlet/RestPhase/sponsors/MissionSelectionPanel.jsx` | Personal mission selection UI |
| `src/components/Gauntlet/RestPhase/sponsors/MissionSelectionPanel.css` | Selection panel styles |
| `src/components/GauntletHUD/components/GroupMissionVotePopup.jsx` | Group voting popup |
| `src/components/GauntletHUD/components/GroupMissionVotePopup.css` | Voting popup styles |
| `src/utils/missionProgressTracker.js` | Progress tracking utility |

### Files to Modify:
| File | Changes |
|------|---------|
| `src/context/GameContext/gameState.js` | Add missionState to gauntletState |
| `src/context/GameContext/GameProvider.jsx` | Integrate missionReducer |
| `src/components/Gauntlet/RestPhase/RestActivitiesPanel.jsx` | Add mission selection button |
| `src/components/GauntletHUD/GauntletPlayerHUD.jsx` | Add GroupMissionVotePopup |
| `src/context/GameContext/reducers/combat/combatCoreReducer.js` | Add progress tracking hooks |

---

## Implementation Order

1. **State Management** (1-2 hours)
   - Add state to gameState.js
   - Create missionReducer.js
   - Integrate in GameProvider

2. **Personal Mission Selection** (2-3 hours)
   - Create MissionSelectionPanel
   - Add to RestActivitiesPanel
   - Test selection flow

3. **Group Voting System** (2-3 hours)
   - Create GroupMissionVotePopup
   - Implement voting logic
   - Add timeout handling

4. **Progress Tracking** (2-3 hours)
   - Create missionProgressTracker
   - Hook into combat events
   - Test progress updates

5. **Combat End Evaluation** (1-2 hours)
   - Add completion evaluation
   - Apply rewards/penalties
   - Reset for next combat

**Total Estimated Time: 8-13 hours**
