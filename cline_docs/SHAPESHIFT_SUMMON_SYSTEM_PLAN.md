# Shapeshift & Summon System Implementation Plan

## Overview

This document outlines the implementation plan for shapeshifting spell effects (Wild Shape, Polymorph) and summoning spell effects (Find Familiar, Conjure Animals, etc.) in the DND VTT.

## Completed Components

### 1. Core Systems (✅ Complete)

#### ShapeshiftManager.js (`src/systems/ShapeshiftManager.js`)
- Wild Shape CR limits by druid level
- Circle of the Moon special rules
- Polymorph and True Polymorph form filtering
- Shapeshift state creation and management
- Damage overflow handling (Wild Shape rules)
- Token size change and legal position finding
- HP, AC, and ability score calculations

#### SummonManager.js (`src/systems/SummonManager.js`)
- Comprehensive spell configurations for:
  - Find Familiar, Find Steed, Find Greater Steed
  - Conjure Animals, Conjure Woodland Beings, Conjure Minor Elementals
  - Conjure Elemental, Conjure Fey, Conjure Celestial
  - Animate Dead, Create Undead
  - Summon Beast, Summon Undead, Summon Fey (Tasha's style)
  - Spiritual Weapon
- Summon creature entity creation
- Placement validation with range and LOS
- Summon ownership and concentration tracking
- Concentration break handling (hostile summons for some spells)
- Duration and expiration tracking

### 2. UI Components (✅ Complete)

#### ShapeshiftSelectionPopup (`src/components/HUD/ShapeshiftSelectionPopup.jsx` + `.css`)
- Moveable/draggable popup
- 180° flip support for top-screen HUDs
- Filter by CR, size, movement type
- Shows HP, AC, Speed, CR comparison to original form
- Selected form preview with ability scores
- Cancel before confirmation
- Contextual info footer (Wild Shape vs Polymorph rules)

#### ActiveShapeshiftHUD (`src/components/HUD/ActiveShapeshiftHUD.jsx` + `.css`)
- Moveable/draggable panel
- Shows current form HP bar with color coding
- AC, size, speed display
- Duration remaining countdown
- Concentration indicator
- Original form info
- Revert button to return to normal form

#### SummonSelectionPopup (`src/components/HUD/SummonSelectionPopup.jsx` + `.css`)
- Step-by-step wizard (Option → Creature → Confirm)
- Progress indicator
- For Conjure spells: choose creature count option first
- Creature grid with HP, AC, CR, size, speed
- Placement hint after confirmation
- Concentration and duration display

#### SummonControlHUD (`src/components/HUD/SummonControlHUD.jsx` + `.css`)
- Collapsible panel
- Groups summons by spell
- Shows each summon's HP bar, AC, position
- Dismiss button (when spell allows)
- Concentration indicator per spell group
- Select all button for multi-summon control

## UI/HUD Design Specifications

### Flipped HUDs (for Player 2/3/4 at top of screen)
All popups support `isFlipped={true}` prop which rotates them 180° so players sitting at the top of the table can read them.

### Moveable Popups
All popups are draggable by their header. Position is stored in component state.

### Color Coding
- **Shapeshifting**: Blue accent (#4a90e2)
- **Summoning**: Purple accent (#9b59b6)
- **Concentration**: Orange (#ff8c00)
- **HP Bars**: Green (>50%) → Orange (25-50%) → Red (<25%)

## Token Rendering Changes (🔲 TODO)

### Shapeshifted Tokens
When a character is shapeshifted:
1. Token image changes to the new creature's image
2. Token size changes based on new creature size (using `sizeModifiers.js`)
3. Token moves to nearest legal space if larger
4. Ring color stays the same (player's theme color)
5. Special indicator overlay showing they're transformed

### Summoned Creature Tokens
When summons are placed:
1. Token image is the summoned creature
2. Ring color matches the summoner's theme color (shows ownership)
3. Special summoned creature indicator
4. Size matches creature size
5. Click to select, controlled by summoner on their turn

### Implementation in GameBoardRenderer.js
```javascript
// Check for shapeshift state
const shapeshiftState = state.shapeshiftStates?.[character.id];
if (shapeshiftState) {
  // Use transformed form's token and size
  tokenImage = shapeshiftState.transformedForm.token;
  tokenSize = shapeshiftState.transformedForm.sizeScale;
}

// Render summoned creatures
const summonedCreatures = state.summonedCreatures || {};
Object.values(summonedCreatures).forEach(summon => {
  // Render with summoner's ring color
  renderToken(summon, {
    ringColor: summon.controllerColor,
    isSummon: true
  });
});
```

## State Management Changes (🔲 TODO)

### gameState.js additions
```javascript
{
  // ... existing state
  
  // Shapeshift states keyed by character ID
  shapeshiftStates: {
    [characterId]: {
      characterId,
      transformType,
      originalStats,
      transformedForm,
      startTime,
      duration,
      concentration,
      casterId
    }
  },
  
  // Summoned creatures keyed by summon ID
  summonedCreatures: {
    [summonId]: {
      id,
      summonId,
      name,
      isSummon: true,
      summonerId,
      summonerName,
      controllerColor,
      spellName,
      concentration,
      gridX, gridY,
      hp, maxHp, ac,
      // ... other creature stats
    }
  }
}
```

### Reducer Actions Needed

#### combatReducer.js
```javascript
case 'APPLY_SHAPESHIFT':
  // Add character to shapeshiftStates
  // Store original stats, apply new form
  
case 'REVERT_SHAPESHIFT':
  // Remove from shapeshiftStates
  // Apply overflow damage if any
  // Restore original stats
  
case 'ADD_SUMMON':
  // Add creature to summonedCreatures
  
case 'REMOVE_SUMMON':
  // Remove from summonedCreatures
  
case 'UPDATE_SUMMON_HP':
  // Update HP for a specific summon
  
case 'MOVE_SUMMON':
  // Update position for a summon
  
case 'CONCENTRATION_BREAK':
  // Handle concentration loss
  // Revert shapeshifts or dismiss/hostile summons
```

## Relevant D&D Spells/Abilities

### Shapeshifting Spells
| Spell | Level | Duration | Concentration | Notes |
|-------|-------|----------|---------------|-------|
| Wild Shape | Class Feature | Hours | No | Beast only, CR limits by level |
| Polymorph | 4th | 1 hour | Yes | Beast only, CR ≤ target level |
| True Polymorph | 9th | 1 hour | Yes | Any creature CR ≤ level |
| Shapechange | 9th | 1 hour | Yes | Can change forms |
| Alter Self | 2nd | 1 hour | Yes | Minor changes only |

### Summoning Spells
| Spell | Level | Duration | Concentration | Count |
|-------|-------|----------|---------------|-------|
| Find Familiar | 1st | Permanent | No | 1 |
| Find Steed | 2nd | Permanent | No | 1 |
| Find Greater Steed | 4th | Permanent | No | 1 |
| Conjure Animals | 3rd | 1 hour | Yes | 1/2/4/8 |
| Conjure Woodland Beings | 4th | 1 hour | Yes | 1/2/4/8 |
| Conjure Minor Elementals | 4th | 1 hour | Yes | 1/2/4/8 |
| Conjure Elemental | 5th | 1 hour | Yes | 1 (hostile on break) |
| Conjure Fey | 6th | 1 hour | Yes | 1 (hostile on break) |
| Conjure Celestial | 7th | 1 hour | Yes | 1 |
| Animate Dead | 3rd | 24 hours | No | 1+ (scales with level) |
| Create Undead | 6th | 24 hours | No | 3+ |
| Summon Beast | 2nd | 1 hour | Yes | 1 (spirit template) |
| Spiritual Weapon | 2nd | 10 rounds | No | 1 |

## Integration Points (🔲 TODO)

### SpellCastingSystem.js
- Detect when a shapeshift/summon spell is cast
- Open appropriate selection popup
- Handle placement mode for summons
- Create shapeshift/summon state on confirmation

### ActionDefinitions.js
- Add Wild Shape as a bonus action for druids
- Add "Command Summon" action
- Add "Dismiss Summon" action
- Add "Revert Form" action

### Initiative System
- Summons don't roll initiative separately
- They act on their summoner's turn
- Add UI to select which summon to act with

### AI System (NewAIController.js)
- AI should consider attacking summons
- Hostile summons (concentration broken) become AI-controlled
- AI druids should use Wild Shape

## Testing Checklist

- [ ] Wild Shape form selection for various druid levels
- [ ] Polymorph form selection respecting target level
- [ ] Token size change when shapeshifting to larger creature
- [ ] Legal position finding when growing
- [ ] Damage overflow when Wild Shape drops to 0 HP
- [ ] Summoning placement within range
- [ ] Summoning placement respecting occupied spaces
- [ ] Summon dismissal (dismissable spells only)
- [ ] Concentration break removing summons
- [ ] Concentration break making elementals hostile
- [ ] Multiple summons from Conjure spells
- [ ] Summon HP tracking separate from summoner
- [ ] Summon ring color matching summoner
- [ ] Flipped popups for top-screen players
- [ ] Draggable popups remembering position

## Implementation Priority

1. **Phase 1** ✅ - Core Systems & UI Components
2. **Phase 2** - State Management Integration
3. **Phase 3** - Token Rendering Updates
4. **Phase 4** - SpellCasting Integration
5. **Phase 5** - Action System Integration
6. **Phase 6** - AI & Initiative Integration
7. **Phase 7** - Testing & Polish
