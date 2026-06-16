# Personal Mission System Implementation

## Overview

The Personal Mission System provides players with randomized combat objectives during the Gauntlet rest phase. After each fight, players receive a pool of 8 random missions to choose from.

## Status: ✅ IMPLEMENTATION COMPLETE

## Files Created

1. `src/components/Gauntlet/RestPhase/sponsors/PersonalMissionData.js` - 25 missions with all rewards and triggers
2. `src/components/Gauntlet/RestPhase/sponsors/PersonalMissionGenerator.js` - Diverse pool generation (2 easy, 3 medium, 2 hard, 1 random + optional dirty)
3. `src/components/Gauntlet/RestPhase/sponsors/PersonalMissionSelectionPanel.jsx` - Mission selection UI with 8-card grid
4. `src/components/Gauntlet/RestPhase/sponsors/PersonalMissionSelectionPanel.css` - Selection panel styles
5. `src/components/GauntletHUD/components/PersonalMissionProgressPopup.jsx` - In-combat progress popup
6. `src/components/GauntletHUD/components/PersonalMissionProgressPopup.css` - Progress popup styles

## Files Modified

1. `src/context/GameContext/reducers/missionReducer.js` - 6 new action types for personal missions
2. `src/components/Gauntlet/RestPhase/RestActivitiesPanel.jsx` - Split missions into Personal/Group categories
3. `src/components/Gauntlet/RestPhase/RestActivitiesPanel.css` - Modal overlay styles
4. `src/systems/MissionProgressTracker.js` - 25+ trigger evaluators for mission completion
5. `src/components/GauntletHUD/GauntletPlayerHUD.jsx` - Mission badge widget with progress bar
6. `src/components/GauntletHUD/styles/widgets.css` - Personal mission widget styles

## Mission Categories (25 Total)

### Easy Missions (1d4 tokens) - 5 missions
- Slay Two Foes, First Blood, Last One Standing, Survivor, Treasure Hunter

### Medium Missions (1d6 tokens) - 7 missions  
- Heavy Hitter, Marked for Death, Tactical Genius, Bloodied but Unbowed
- Relentless Showman, Curtain Call, Merciful Blade

### Hard Missions (1d8 tokens) - 5 missions
- Executioner, Arena Runner, Duelist's Oath, Close Call, Unchained Power
- Stillness of Death, Master of Contempt

### Dirty Missions (secret) - 8 missions
- Betrayer's Cut, The Long Silence, Poison the Well, Friendly Fire
- Saboteur, Kill Stealer, Let Them Bleed, False Hero

## Token Colors (Faction Types)

- 🔴 Red: Violence, endurance, dominance (Emberbrand Legion, Veins of Stone)
- 🔵 Blue: Control, restraint, arcane foresight (Crystal Court, Consortium)
- 🟢 Green: Social play, performance, manipulation (House Xil'raen, House Zauvirr)

## Faction Standing Rules

- Each mission grants +2 or +3 standing with one primary faction
- Some missions grant +1 standing with a secondary faction
- No mission grants standing to more than two factions
- Standing bonuses are intentionally small but cumulative
- Cancelling/failing mission: Small negative hit to faction standing and crowd favor

## Mission Flow

1. **After each fight**: Pool of 8 random missions generated
2. **Rest Phase**: Player opens Personal Missions activity 
3. **Selection**: Tap card to expand, tap again to confirm
4. **Combat**: Mission widget shows progress in HUD
5. **Completion**: Rewards auto-granted at fight end
6. **Cancel**: Can cancel before combat from menu or HUD (with penalty)

## Combat Event Integration

The MissionProgressTracker.js now includes evaluators for all trigger types:
- kill_count, damage_dealt, crowd_please, movement
- first_blood, survive, hp_percent, loot_count
- damage_elites, tactical_assist, bloodied_survivor
- duelist, close_call, unchained, stillness_then_kill
- Dirty: ally_damage, long_silence, poison_the_well, friendly_fire, etc.

## Architecture

```
PersonalMissionData.js
  ├── PERSONAL_MISSIONS array (25 missions)
  ├── getPersonalMissionById()
  ├── getMissionsByDifficulty()
  └── checkMissionCompletion()

PersonalMissionGenerator.js
  ├── generateDiversePool() → 8 missions
  ├── Faction diversity enforcement
  └── Optional dirty mission inclusion

MissionProgressTracker.js
  ├── PersonalMissionEvaluators object (25+ evaluators)
  ├── initializePersonalMissionProgress()
  ├── processPersonalMissionEvent()
  ├── evaluatePersonalMissionCompletion()
  └── getPersonalMissionProgressSummary()
```
