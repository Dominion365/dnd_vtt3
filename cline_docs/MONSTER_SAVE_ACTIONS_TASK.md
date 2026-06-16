# Monster Save-Based Actions Implementation Task

## ✅ IMPLEMENTATION COMPLETE (2026-01-08)

## Problem Statement
Monster save-based abilities (like Chilling Gaze, Cold Breath, Fire Breath, etc.) and spellcasting are not executing properly. Currently, the AI selects these actions but they get routed to `WeaponSystem.executeAttack()` which expects attack rolls (toHit), not saving throw DCs.

## Current Behavior
1. **Save Actions**: Selected by AI but passed to WeaponSystem which doesn't handle saves
2. **Spellcasting**: Archmage and other caster monsters don't use their `spellcasting` property - AI only looks at `actions` array
3. **Debug Log**: `[AI] Executing Save Action: Chilling Gaze against Darius Steelheart` - but no actual save/damage occurs

## Files Involved
- `src/systems/ai/NewAIController.js` - AI decision making, calls `executeMonsterAction()`
- `src/systems/WeaponSystem.js` - Currently handles attacks, needs save action support
- `src/systems/SpellCastingSystem.js` - Handles spell casting for players
- `src/utils/ActionParser.js` - Parses 5e-tools action format into usable data

## Required Changes

### 1. WeaponSystem: Add `executeSaveAction()` method
```javascript
async executeSaveAction(attacker, action, targets, options = {}) {
  // 1. Get save DC and ability from action.save
  const saveDC = action.save?.dc || 13;
  const saveAbility = action.save?.ability || 'dex'; // dex, con, wis, etc.
  
  // 2. For each target, roll saving throw
  for (const target of targets) {
    const saveMod = this.getAbilityModifier(target, saveAbility);
    const saveRoll = rollDice('1d20');
    const saveTotal = saveRoll.total + saveMod;
    const saved = saveTotal >= saveDC;
    
    // 3. Calculate damage (half on success if applicable)
    let damage = this.calculateDamage(action.damage);
    if (saved && action.save.half) {
      damage = Math.floor(damage / 2);
    } else if (saved) {
      damage = 0;
    }
    
    // 4. Apply damage and show result
    this.applyDamage(target, damage, action.damageType);
    this.showSaveResultPopup(attacker, target, action, saveTotal, saveDC, saved, damage);
  }
}
```

### 2. ActionParser: Extract save DC properly
The ActionParser needs to extract:
- `save.dc` - The difficulty class
- `save.ability` - Which ability score (dex, con, wis, str, int, cha)
- `save.half` - Whether targets take half damage on success
- `damage` - Damage formula and type

Example 5e-tools format for Chilling Gaze:
```json
{
  "name": "Chilling Gaze",
  "entries": [
    "{@dc 18} Constitution saving throw or take {@damage 3d6} cold damage and be {@condition paralyzed} for 1 minute."
  ]
}
```

### 3. NewAIController: Route save actions properly
```javascript
async executeMonsterAction(actor, action, target) {
  if (action.save && !action.attackBonus) {
    // Pure save action (Fire Breath, Chilling Gaze, etc.)
    await this.weaponSystem.executeSaveAction(actor, action, [target]);
  } else if (action.attackBonus !== undefined) {
    // Attack roll action
    await this.weaponSystem.executeAttack(actor, action, target);
  }
}
```

### 4. AI Spellcasting Support
For monsters with `spellcasting` property:
1. Parse spell slots available
2. Evaluate spell utility (damage, control, healing)
3. Use SpellCastingSystem to cast selected spell
4. Track spell slot usage per day

## Example Monster Actions to Support

### Abominable Yeti - Chilling Gaze (Save)
- **Type**: CON save DC 18
- **Effect**: 3d6 cold damage, paralyzed on fail
- **Range**: 30 ft

### Abominable Yeti - Cold Breath (Recharge 6)
- **Type**: CON save DC 18
- **Effect**: 10d8 cold damage in 30 ft cone, half on save
- **Range**: 30 ft cone

### Archmage - Spellcasting
- **Spells**: Fire bolt, Lightning bolt, Cone of Cold, etc.
- **Slots**: Track per-day usage
- **Range**: Varies by spell

## Implementation Priority
1. **Phase 1**: Basic save action execution (single target)
2. **Phase 2**: AoE save actions (cones, spheres)
3. **Phase 3**: Condition application (paralyzed, frightened)
4. **Phase 4**: Monster spellcasting from `spellcasting` property

---

## Monster Spellcasting Implementation

### Problem
Monsters like the Archmage have a `spellcasting` property that lists their spells, but the AI only looks at the `actions` array. The Archmage's only action is "Dagger" - it never considers casting Fireball, Cone of Cold, etc.

### 5e-tools Spellcasting Format
```json
{
  "name": "Archmage",
  "spellcasting": [
    {
      "name": "Spellcasting",
      "headerEntries": [
        "The archmage is an 18th-level spellcaster. Its spellcasting ability is Intelligence (spell save DC 17, +9 to hit with spell attacks)."
      ],
      "spells": {
        "0": { "spells": ["{@spell fire bolt}", "{@spell light}", "{@spell prestidigitation}"] },
        "1": { "slots": 4, "spells": ["{@spell detect magic}", "{@spell mage armor}", "{@spell magic missile}"] },
        "2": { "slots": 3, "spells": ["{@spell mirror image}", "{@spell misty step}"] },
        "3": { "slots": 3, "spells": ["{@spell counterspell}", "{@spell fly}", "{@spell lightning bolt}"] },
        "4": { "slots": 3, "spells": ["{@spell fire shield}", "{@spell stoneskin}"] },
        "5": { "slots": 3, "spells": ["{@spell cone of cold}", "{@spell wall of force}"] },
        "6": { "slots": 1, "spells": ["{@spell globe of invulnerability}"] },
        "7": { "slots": 1, "spells": ["{@spell teleport}"] },
        "8": { "slots": 1, "spells": ["{@spell mind blank}"] },
        "9": { "slots": 1, "spells": ["{@spell time stop}"] }
      }
    }
  ]
}
```

### Required Changes for Spellcasting

#### 1. NewAIController: Add spell gathering
```javascript
gatherAvailableSpells(actor) {
  const spellcasting = actor.spellcasting?.[0];
  if (!spellcasting) return [];
  
  const spells = [];
  const spellSlots = actor.currentSpellSlots || {}; // Track used slots
  
  // Parse spellcasting header for DC and attack bonus
  const headerMatch = spellcasting.headerEntries?.[0]?.match(/DC (\d+).*\+(\d+) to hit/);
  const saveDC = headerMatch ? parseInt(headerMatch[1]) : 13;
  const spellAttack = headerMatch ? parseInt(headerMatch[2]) : 5;
  
  // Gather spells from each level
  for (const [level, data] of Object.entries(spellcasting.spells || {})) {
    const lvl = parseInt(level);
    const slotsAvailable = lvl === 0 ? Infinity : (data.slots - (spellSlots[lvl] || 0));
    
    if (slotsAvailable <= 0) continue;
    
    for (const spellRef of data.spells || []) {
      // Parse spell name from "{@spell fire bolt}" format
      const spellName = spellRef.match(/{@spell ([^}]+)}/)?.[1];
      if (!spellName) continue;
      
      spells.push({
        name: spellName,
        level: lvl,
        saveDC,
        spellAttack,
        isCantrip: lvl === 0
      });
    }
  }
  
  return spells;
}
```

#### 2. Score spells vs actions
```javascript
async performAttack(context) {
  // Gather both actions AND spells
  const actions = this.gatherAvailableActions(context.actor);
  const spells = this.gatherAvailableSpells(context.actor);
  
  // Score all options together
  const allOptions = [
    ...actions.map(a => ({ type: 'action', data: a })),
    ...spells.map(s => ({ type: 'spell', data: s }))
  ];
  
  // Score and select best
  // Spells often have higher damage potential but limited slots
}
```

#### 3. Execute spell via SpellCastingSystem
```javascript
async executeMonsterSpell(actor, spellData, target) {
  // Look up full spell data from compendium
  const fullSpell = await this.loadSpellData(spellData.name);
  
  // Use SpellCastingSystem
  await this.spellSystem.executeSpell(fullSpell, actor, [target], spellData.level);
  
  // Track slot usage
  if (!spellData.isCantrip) {
    this.dispatch({
      type: 'USE_MONSTER_SPELL_SLOT',
      payload: { 
        monsterId: actor.id, 
        level: spellData.level 
      }
    });
  }
}
```

### Spell Utility Scoring
```javascript
scoreSpell(spell, target, context) {
  let score = 0;
  
  // Base score by spell level (higher = generally better)
  score += spell.level * 5;
  
  // Damage spells vs HP remaining
  if (spell.damageType) {
    // Estimate average damage
    score += this.estimateSpellDamage(spell);
  }
  
  // Control spells (Hold Person, etc.) get bonus vs dangerous targets
  if (spell.conditions?.includes('paralyzed') || spell.conditions?.includes('stunned')) {
    const targetThreat = this.assessThreat(target);
    score += targetThreat * 10;
  }
  
  // AoE spells get bonus when multiple targets available
  if (spell.aoeType) {
    const targetsInArea = this.countTargetsInArea(context.actor, spell);
    score += targetsInArea * 5;
  }
  
  // Penalize using high-level slots on low-threat targets
  if (spell.level >= 5) {
    const targetHp = target.hp || target.hitPoints?.current || 0;
    const targetMaxHp = target.maxHp || target.hitPoints?.max || 1;
    if (targetHp / targetMaxHp < 0.3) {
      score -= 10; // Don't waste big spells on nearly dead targets
    }
  }
  
  return score;
}
```

### Monster Types with Spellcasting
- **Archmage** - Full caster (INT), wide spell selection
- **Lich** - Legendary caster, includes lair actions
- **Drow Priestess** - Divine caster (WIS), healing + damage
- **Mage** - Mid-level caster
- **Cult Fanatic** - Low-level divine caster
- **Druid** - Nature spells, wildshape
- **Beholder** - Eye rays (special spellcasting)
- **Mind Flayer** - Psionics (INT-based)

## Testing
1. Spawn Abominable Yeti, verify Chilling Gaze rolls save and applies damage
2. Spawn Archmage, verify spells are considered and cast
3. Verify recharge abilities track cooldowns correctly
4. Verify AoE abilities hit multiple targets in area
5. Verify spell slot tracking - Archmage shouldn't cast Cone of Cold twice if only 3 5th-level slots
6. Verify cantrips (Fire Bolt) are used when slots depleted

---

## Implementation Summary

### Changes Made:

#### 1. WeaponSystem.js - Added `executeSaveAction()` method
- New method that handles save-based monster abilities
- Rolls saving throws for each target using the target's ability modifier
- Calculates damage with support for half-damage on save
- Applies conditions on failed saves
- Records combat damage and kills for victory screen stats
- Shows popup with detailed save results (roll, modifier, total vs DC)
- Handles recharge ability cooldown tracking

#### 2. WeaponSystem.js - Added `getSaveModifier()` helper
- Extracts saving throw modifier from various entity formats
- Supports PC savingThrows object
- Supports monster template.save and save objects (5etools format)
- Falls back to ability modifier calculation

#### 3. NewAIController.js - Updated `executeMonsterAction()` method
- Properly routes save actions (action.save && !action.attackBonus) to `executeSaveAction()`
- Routes attack roll actions to `executeAttack()` as before
- Handles recharge ability tracking when save actions are used

### How It Works:
1. AI selects best action using `calculateActionScore()` (already considers save DCs)
2. `performAttack()` calls `executeMonsterAction()` for save-based actions
3. `executeMonsterAction()` detects save actions and routes to `executeSaveAction()`
4. `executeSaveAction()` rolls saves for each target, applies damage/conditions
5. Results are shown via popup and logged to combat chat

### Supported Features:
- ✅ Save DC from ActionParser (`{@dc 15}` format)
- ✅ Save ability from ActionParser (`{@actSave con}` format)
- ✅ Half damage on successful save
- ✅ Condition application on failed save
- ✅ Combat damage/kill tracking
- ✅ Recharge ability cooldown tracking
- ✅ Visual feedback via popups
