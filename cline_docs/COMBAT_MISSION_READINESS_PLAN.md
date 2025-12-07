# Combat Mission Readiness Plan

## Overview
This plan outlines the necessary changes to ensure the tutorial combat mission (and all future missions) can run completely. Based on analysis of the existing codebase.

## Current Status Summary

### ✅ What's Already Working
1. **TutorialFightManager** - Full combat setup with initiative, battle intro, victory/defeat overlays
2. **SpellCastingSystem** - Comprehensive spell casting with targeting, rolls, saves
3. **NewAIController** - Behavior tree-based AI with attack, move, spell casting
4. **GauntletPlayerHUD** - Actions tab with attacks, spells, features, standard actions
5. **VictoryDefeatOverlay** - Victory/defeat conditions already check all enemies/players incapacitated
6. **Combat Reducer** - Turn management, conditions, movement modes
7. **StatusEffectSystem** - Basic effects (stunned, bleeding, poisoned, burning, etc.)
8. **coopHeroes.js** - 11 hero templates with spells configured

### ❌ What Needs Work
1. Move confirmation setting missing from SettingsPanel
2. `END_AI_TURN` action not handled (doesn't advance turn)
3. Enemy turn triggering mechanism needs connection
4. D&D 5e conditions (sleeping, unconscious, frightened, etc.) not in StatusEffectSystem
5. Spell particle effects connection needs verification

---

## Implementation Tasks

### 1. Movement & Move Confirmation Setting
**Files to modify:**
- `src/components/GauntletHUD/panels/SettingsPanel.jsx`
- `src/context/GameContext/gameState.js`
- `src/context/GameContext/reducers/uiReducer.js`
- `src/components/GameBoard/GameBoard.jsx` (if needed)

**Changes:**
1. Add `requireMoveConfirmation: true` to default HUD settings in gameState.js
2. Add toggle in SettingsPanel.jsx for "Require Move Confirmation"
3. Ensure movement flow respects this setting

```jsx
// In SettingsPanel.jsx - Add after Token Ring Sync Toggle section
{/* Move Confirmation Toggle */}
<div style={{ marginBottom: '20px' }}>
  <div style={{ 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    padding: '10px',
    borderRadius: '8px',
    background: 'rgba(40, 40, 60, 0.3)',
    cursor: 'pointer'
  }}
    onClick={() => handleChange('requireMoveConfirmation', !localSettings.requireMoveConfirmation)}
  >
    <div>
      <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
        Require Move Confirmation
      </div>
      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
        Show confirm/cancel buttons after moving
      </div>
    </div>
    <div style={{
      width: '44px',
      height: '24px',
      borderRadius: '12px',
      background: localSettings.requireMoveConfirmation ? 'var(--accent-purple)' : 'rgba(60, 60, 80, 0.6)',
      padding: '2px',
      transition: 'background 0.2s ease'
    }}>
      <div style={{
        width: '20px',
        height: '20px',
        borderRadius: '50%',
        background: 'white',
        transform: localSettings.requireMoveConfirmation ? 'translateX(20px)' : 'translateX(0)',
        transition: 'transform 0.2s ease'
      }} />
    </div>
  </div>
</div>
```

---

### 2. Enemy AI Turn Execution & Turn Advancement
**Files to modify:**
- `src/context/GameContext/reducers/combatReducer.js`
- `src/components/Gauntlet/TutorialFight/TutorialFightManager.jsx`

**Changes:**

#### 2a. Add END_AI_TURN handler to combat reducer:
```javascript
// In combatReducer.js - Add case for END_AI_TURN
case 'END_AI_TURN':
  console.log('[Combat] Enemy turn ended:', action.payload?.enemyId);
  // Auto-advance to next turn after AI finishes
  return {
    ...state,
    // Can add any per-turn cleanup here
  };
```

#### 2b. Add effect in TutorialFightManager to trigger enemy AI turns:
```javascript
// In TutorialFightManager.jsx - Add useEffect for enemy turn handling
useEffect(() => {
  if (phase !== 'combat' || !combatStarted) return;
  
  const currentTurn = state.turnOrder?.[state.currentTurnIndex];
  if (!currentTurn) return;
  
  // Check if it's an enemy's turn (not a player)
  if (!currentTurn.isPlayer) {
    // Find the enemy in state
    const enemy = state.enemies?.find(e => e.id === currentTurn.id);
    if (enemy && enemy.hp > 0) {
      // Trigger AI turn with delay for visual feedback
      const executeAI = async () => {
        console.log('[TutorialFight] Executing AI turn for:', enemy.name);
        const { executeNewAITurn } = await import('../../../systems/ai/NewAIController');
        await executeNewAITurn(enemy, state, dispatch);
        // Advance turn after AI completes
        dispatch({ type: 'ADVANCE_TURN' });
      };
      
      const timer = setTimeout(executeAI, 1000);
      return () => clearTimeout(timer);
    } else {
      // Enemy dead or missing, skip turn
      dispatch({ type: 'ADVANCE_TURN' });
    }
  }
}, [state.currentTurnIndex, state.turnOrder, phase, combatStarted]);
```

---

### 3. Verify Character Actions & Spells Work
**Files to verify:**
- `src/utils/characterActions.js` - getCharacterActions function
- `src/systems/SpellCastingSystem.js` - executeSpell function
- `src/systems/WeaponSystem.js` - executeAttack function
- `src/utils/spellEffects.js` - particle effects

**Testing Required:**
- [ ] Verify each hero class can use their weapon attacks
- [ ] Verify cantrips work (Fire Bolt, Sacred Flame, etc.)
- [ ] Verify leveled spells with slot consumption
- [ ] Verify class features (Rage, Sneak Attack, etc.)
- [ ] Verify particle effects trigger for spells

---

### 4. D&D 5e Conditions System Enhancement
**Files to modify:**
- `src/systems/StatusEffectSystem.js`

**Changes:**
Add full D&D 5e conditions:

```javascript
// Enhanced STATUS_EFFECTS in StatusEffectSystem.js
export const STATUS_EFFECTS = {
  // Existing effects
  STUNNED: 'stunned',
  BLEEDING: 'bleeding',
  POISONED: 'poisoned',
  BURNING: 'burning',
  DEFENDED: 'defended',
  DODGING: 'dodging',
  INSPIRED: 'inspired',
  WEAKENED: 'weakened',
  ARMOR_BOOST: 'armor_boost',
  DAMAGE_BOOST: 'damage_boost',
  
  // D&D 5e Conditions
  BLINDED: 'blinded',           // Can't see, auto-fail sight checks, attacks have disadvantage, attacks against have advantage
  CHARMED: 'charmed',           // Can't attack charmer, charmer has advantage on social checks
  DEAFENED: 'deafened',         // Can't hear, auto-fail hearing checks
  FRIGHTENED: 'frightened',     // Disadvantage on ability checks/attacks while source visible, can't willingly move closer
  GRAPPLED: 'grappled',         // Speed becomes 0
  INCAPACITATED: 'incapacitated', // Can't take actions or reactions
  INVISIBLE: 'invisible',       // Heavily obscured, attacks have advantage, attacks against have disadvantage
  PARALYZED: 'paralyzed',       // Incapacitated, auto-fail STR/DEX saves, attacks have advantage, hits within 5ft are crits
  PETRIFIED: 'petrified',       // Weight x10, incapacitated, unaware, resist all damage, immune to poison/disease
  PRONE: 'prone',               // Disadvantage on attacks, attacks within 5ft have advantage, ranged attacks have disadvantage
  RESTRAINED: 'restrained',     // Speed 0, attacks have disadvantage, attacks against have advantage, disadvantage on DEX saves
  UNCONSCIOUS: 'unconscious',   // Incapacitated, can't move/speak, unaware, drop what holding, fall prone, auto-fail STR/DEX saves
  EXHAUSTION: 'exhaustion',     // 6 levels with cumulative effects
  CONCENTRATION: 'concentration', // Tracking concentration on a spell
  
  // Sleep is effectively unconscious but can be woken
  SLEEPING: 'sleeping'          // Same as unconscious but wakes on damage
};

// Add condition effects to processStartOfTurnEffects
processStartOfTurnEffects(entity) {
  if (!entity.statusEffects || entity.statusEffects.length === 0) {
    return;
  }

  entity.statusEffects.forEach(effect => {
    switch (effect.type) {
      // ... existing cases ...
      
      case STATUS_EFFECTS.POISONED:
        this.applyPoisonDamage(entity, effect);
        // Also grants disadvantage on attack rolls and ability checks
        console.log(`[Status] ${entity.role || entity.name} has disadvantage from poison`);
        break;
      
      case STATUS_EFFECTS.SLEEPING:
      case STATUS_EFFECTS.UNCONSCIOUS:
        console.log(`[Status] ${entity.role || entity.name} is unconscious/asleep - skipping turn`);
        // Entity can't act
        break;
        
      case STATUS_EFFECTS.EXHAUSTION:
        this.processExhaustionEffects(entity, effect);
        break;
    }
  });
}

// Add new method for exhaustion
processExhaustionEffects(entity, effect) {
  const level = effect.strength || 1;
  // Level 1: Disadvantage on ability checks
  // Level 2: Speed halved
  // Level 3: Disadvantage on attack rolls and saving throws
  // Level 4: HP maximum halved
  // Level 5: Speed reduced to 0
  // Level 6: Death
  console.log(`[Status] ${entity.role || entity.name} has ${level} level(s) of exhaustion`);
}
```

---

### 5. Enemy Turn Ending Confirmation
**Already Handled:**
- NewAIController.js dispatches `END_AI_TURN` at end of `executeAITurn`
- With the changes in section 2, this will properly advance to the next turn

---

### 6. Victory/Defeat Screen
**Already Implemented:**
- `VictoryDefeatOverlay.jsx` has full victory/defeat UI
- `checkAllPlayersIncapacitated` and `checkAllEnemiesDefeated` functions exist
- TutorialFightManager monitors combat state and triggers victory/defeat

**Verify these work:**
- [ ] Victory triggers when all tutorial enemies are at 0 HP
- [ ] Defeat triggers when all player characters are at 0 HP
- [ ] Gold rewards are distributed correctly
- [ ] Tutorial items are cleaned up properly

---

## Popup Positioning Requirement
**User Note:** Popups should appear next to the Gauntlet character HUD, and popups for top screen HUDs should be rotated 180 degrees.

**Already Implemented:**
- SlideOutPanel uses `getSlideDirection(corner)` to determine direction
- SpellInfoPopup and SpellCompendiumPopup have `isRotated` prop and position classes
- Both use portals to render outside HUD with proper corner positioning

---

## Implementation Order

1. **Phase 1: Settings & Configuration**
   - Add `requireMoveConfirmation` setting to SettingsPanel
   
2. **Phase 2: Enemy AI Turn Flow**
   - Add `END_AI_TURN` handler to combatReducer
   - Add enemy turn trigger effect in TutorialFightManager
   
3. **Phase 3: Conditions Enhancement**
   - Add full D&D 5e conditions to StatusEffectSystem
   
4. **Phase 4: Testing & Verification**
   - Test each hero's actions work
   - Test enemy AI takes turns and ends properly
   - Test conditions apply and affect gameplay
   - Test victory/defeat screens trigger correctly

---

## Files Modified Summary

| File | Change Type | Description |
|------|-------------|-------------|
| `src/components/GauntletHUD/panels/SettingsPanel.jsx` | Modify | Add move confirmation toggle |
| `src/context/GameContext/gameState.js` | Modify | Add default for requireMoveConfirmation |
| `src/context/GameContext/reducers/combatReducer.js` | Modify | Add END_AI_TURN handler |
| `src/components/Gauntlet/TutorialFight/TutorialFightManager.jsx` | Modify | Add enemy turn trigger effect |
| `src/systems/StatusEffectSystem.js` | Modify | Add D&D 5e conditions |

---

## Testing Checklist

### Movement
- [ ] Player can move character on their turn
- [ ] Move confirmation appears when setting enabled
- [ ] Confirm/cancel movement works correctly

### Enemy AI
- [ ] Enemies take their turn when it's their initiative
- [ ] Enemies move toward players
- [ ] Enemies attack when in range
- [ ] Enemy turn ends and advances to next combatant

### Actions & Spells
- [ ] Weapon attacks work for all classes
- [ ] Cantrips can be cast (no slot usage)
- [ ] Leveled spells consume slots correctly
- [ ] Spell targeting shows correctly
- [ ] Dice rolls appear with proper modifiers
- [ ] Particle effects play for spells

### Conditions
- [ ] Poisoned applies disadvantage
- [ ] Stunned prevents actions
- [ ] Unconscious/sleeping works correctly
- [ ] Conditions have proper durations

### Victory/Defeat
- [ ] Victory triggers when all enemies defeated
- [ ] Defeat triggers when all players incapacitated
- [ ] Rewards distributed correctly
- [ ] Overlays display properly
