# Action System Implementation Plan

## User Requirements Summary
1. **Targeting actions**: Show confirmation after choosing targets
2. **Confirmation timer**: 5 seconds for all action confirmations
3. **Dice system**: Player choice in HUD settings, 3D dice standard. Results show as popup on both top AND bottom of screen (like Fight! popup), top rotated 180°
4. **Friendly fire**: Warning with special reticle, but allowed
5. **Implementation order**: Sequential by phase

## Phase 1: Core Infrastructure ✅ COMPLETE
- [x] Add `pendingAction` state to game state (`gameState.js`)
- [x] Add `actionResultPopup` state to game state
- [x] Create `ActionConfirmationPopup` component (5-second timer, friendly fire warning)
- [x] Create `ActionResultPopup` component (dual-screen, rotated for top)
- [x] Add action state reducers (`SET_PENDING_ACTION`, `CONFIRM_PENDING_ACTION`, `CANCEL_PENDING_ACTION`, `SHOW_ACTION_RESULT_POPUP`, `HIDE_ACTION_RESULT_POPUP`)
- [x] 5-second timeout system built into ActionConfirmationPopup

## Phase 2: Targeting System ✅ COMPLETE
- [x] Enhance `targetingMode` state with full action data
- [x] Add visual highlighting for valid targets
- [x] Add friendly-fire warning reticle
- [x] Handle target click in useGameBoardInput.js
- [x] Show range indicators on map

## Phase 3: Attack Actions ✅ COMPLETE
- [x] Wire up WEAPON_ATTACK
- [x] Wire up UNARMED_STRIKE
- [x] Integrate with dice system (Math.random for now, 3D dice integration possible)
- [x] Show attack result popup (dual-screen ActionResultPopup)

## Phase 4: Spell Actions ✅ COMPLETE
- [x] Wire up CAST_SPELL and CAST_CANTRIP (START_SPELL_TARGETING reducer in combatReducer.js)
- [x] Spell slot selection (already exists in SpellInfoPopup)
- [x] AoE template rendering (drawSpellTemplate in GameBoardRenderer.js - circle, cone, line, cube)
- [x] Concentration tracking (START_CONCENTRATION, END_CONCENTRATION, CHECK_CONCENTRATION, RESOLVE_CONCENTRATION_CHECK reducers)

## Phase 5: Standard Actions ✅ COMPLETE
- [x] DASH (doubles movement max, uses action)
- [x] DODGE (adds 'dodging' condition, attacks have disadvantage)
- [x] DISENGAGE (adds 'disengaged' condition, no opportunity attacks)
- [x] HELP (targeting mode to select ally/enemy: grants advantage OR stabilizes dying ally with DC 10 Medicine check)
- [x] HIDE (triggers Stealth check, adds 'hidden' condition with stealth result)
- [x] READY (adds 'readied' condition, stores action via SET_READY_ACTION)
- [x] USE_OBJECT (sets interaction mode for object/item interaction)

## Phase 6: Contest Actions ✅ COMPLETE
- [x] GRAPPLE - Wired through targeting → confirmation → RESOLVE_CONTEST → attemptGrapple()
- [x] SHOVE - Wired through targeting → confirmation → RESOLVE_CONTEST → attemptShove()

### Implementation Notes (Phase 6)
- **GauntletPlayerHUD.jsx**: GRAPPLE and SHOVE actions set targeting mode with full actionType, actionData, actionName, and actionIcon
- **useGameBoardInput.js**: Enhanced targeting path handles grapple/shove via SET_PENDING_ACTION
- **App.jsx**: onConfirm handler checks for GRAPPLE/SHOVE types and dispatches RESOLVE_CONTEST
- **combatReducer.js**: RESOLVE_CONTEST calls ContestSystem functions (attemptGrapple, attemptShove) and applies conditions

## Phase 7: Class Features ✅ COMPLETE
- [x] Dynamic feature wiring
  - [x] Enhanced `getFeatureAction()` in characterActions.js with comprehensive feature configuration
  - [x] Added effectType detection (self_buff, toggle, heal_self, utility, targeted_buff, targeted_debuff, aoe_damage)
  - [x] Added effectConfig extraction from feature data (conditions, healing dice, duration, etc.)
- [x] Resource tracking
  - [x] Added `USE_CHARACTER_FEATURE` reducer in combatReducer.js
  - [x] Handles feature use decrementing
  - [x] Applies conditions for toggle/self_buff effects
  - [x] Handles healing for heal_self effects
  - [x] Shows action result popup for all feature activations
  - [x] Updates turn state (action/bonus action/reaction used)
  - [x] Logs feature use to combat log
- [x] Updated GauntletPlayerHUD to pass full feature data including effectType, effectConfig, actionType, and icon

### Implementation Notes (Phase 7)
- **characterActions.js**: `getFeatureAction()` now analyzes feature entries to detect effect types and build configuration
- **combatReducer.js**: `USE_CHARACTER_FEATURE` handles different effect types with appropriate state changes
- **GauntletPlayerHUD.jsx**: USE_FEATURE case passes complete featureData object to reducer

---

## Design Decisions

### Confirmation Flow for Targeting Actions
1. Player presses action button (e.g., "Attack with Longsword")
2. Targeting mode activates, valid targets highlighted
3. Player clicks target
4. Confirmation popup appears: "Attack [Target] with [Weapon]?"
5. 5-second timer counts down
6. Confirm → Execute action, show result popup
7. Cancel/Timeout → Cancel action, return to action selection

### Result Popup Design
- Appears on BOTH top and bottom of screen simultaneously
- Top popup rotated 180° for opposite player viewing
- Shows: Actor name, Action name, Roll result, Damage/Effect
- Auto-dismisses after 3 seconds

### Friendly Fire Handling
- When hovering over ally during targeting, show warning reticle (yellow/orange)
- Confirmation popup explicitly states "WARNING: This will hit an ally!"
- Action still allowed if player confirms
