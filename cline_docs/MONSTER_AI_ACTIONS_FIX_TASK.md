# Monster AI Actions Fix Task

## Problem Statement
Monsters in combat (like the Abominable Yeti) are only performing generic "Strike" attacks instead of using their actual abilities from the compendium data (Claw, Cold Breath, Multiattack, etc.). The AI is falling back to a synthesized attack action because `actor.actions` is empty.

## Root Cause Analysis

### The Data Flow Issue
1. **Monster Compendium Data** - Contains full action definitions (Claw, Cold Breath, etc.)
2. **AI Profile** (`src/data/ai_profiles/`) - Contains ONLY behavioral config (behavior tree, tactics, weights) - NO actions
3. **Enemy Entity** - Should have `actions` array populated from compendium, but it's EMPTY
4. **NewAIController.gatherAvailableActions()** - Tries `actor.template?.actions || actor.actions || []`
5. **Fallback** - If empty, calls `synthesizeAttackAction()` which creates generic "Strike"

### Code Investigation Completed
- [x] **ActionParser.js** - Already fixed to recognize XMM 2024's `{@atkr m/r}` attack tags
- [x] **NewAIController.getBestAttackRange()** - Already fixed to recognize XMM 2024 tags  
- [x] **BattleGenerator.js** - Has `actions: monster.action || monster.actions || []` but...
- [x] **useGameBoardInput.js handleDrop** - Has `actions: data.monster.actions || data.monster.action || []`
- [x] **AI Profile** - Confirmed: contains NO actions (behavioral config only) - THIS IS CORRECT
- [x] **AIProfile.js** - Confirmed: profiles are just behavior configuration

## Remaining Investigation Needed

### 1. Verify Compendium Data Has Actions
Search for the abominable yeti in `public/assets/compendium/data/bestiary/` to confirm the monster data includes action definitions.

### 2. Trace Data Flow from Battle Start
- How does BattleGenerator get monster data?
- Is `monster.action` or `monster.actions` populated when spawning?
- Is the enemy entity in state.enemies missing actions after dispatch?

### 3. Check State Reducers
- Does the ADD_ENEMY reducer preserve the `actions` array?
- Is there a normalization step that drops actions?

## Files to Check

1. `src/components/Gauntlet/BattleGenerator.js` - Monster creation
2. `src/context/GameContext/reducers/combatReducer.js` or entity reducers - Enemy state management
3. `public/assets/compendium/data/bestiary/XMM/` - Abominable Yeti compendium data
4. `src/utils/monsterDataParser.js` - How monster data is parsed
5. `src/hooks/useAIOrchestrator.js` - How AI gets enemy data

## Potential Fix Locations

### Option A: Ensure BattleGenerator properly passes actions
The BattleGenerator creates enemies from compendium data. Verify `monster.action` or `monster.actions` exists in source data.

### Option B: Fix ADD_ENEMY reducer to preserve actions  
The reducer that handles enemy addition might not be copying the `actions` array to state.

### Option C: NewAIController should fetch actions from compendium
As a fallback, the AI controller could load monster actions directly from compendium if `actor.actions` is empty.

## Implementation Plan

- [ ] Find abominable yeti in compendium data, verify it has actions
- [ ] Add console.log in BattleGenerator to debug what monster data looks like
- [ ] Check if state.enemies[].actions is populated after ADD_ENEMY
- [ ] Identify where actions get dropped in the data pipeline
- [ ] Fix the specific location where actions are lost
- [ ] Test with abominable yeti and other XMM monsters

## Related Files Modified (Previous Session)
- `src/utils/ActionParser.js` - XMM 2024 attack tag support
- `src/systems/ai/NewAIController.js` - Attack range parsing
- `src/components/GameBoard/useGameBoardInput.js` - Drag-drop monster actions

## Testing
Once fixed, test with:
1. Abominable Yeti (XMM) - Should use Claw, Cold Breath
2. Goblin (basic) - Should use Scimitar, Shortbow
3. Dragon (any) - Should use Bite, Claw, Breath Weapon
