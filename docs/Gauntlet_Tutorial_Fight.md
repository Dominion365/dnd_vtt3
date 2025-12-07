# Gauntlet Tutorial Fight - Implementation Design

## Overview

The Tutorial Fight is an introductory combat encounter that occurs after the Story Intro but before the Hub screen. It teaches new players the game mechanics while experienced players can skip it.

## Game Flow

```
intro → selection → story_intro → tutorial_fight → hub → wave 1
                                        ↓
                              [Skip Tutorial] → hub (with 30 GP)
```

## Tutorial Map

- **Map File**: `Fighting_Arena_Night-UHD_gridless.webm`
- **Location**: `/public/assets/maps/`
- **Grid**: Uses freegrid mode with dynamic sizing

## Player & Enemy Placement

### Player Spawn (Center, Clustered)
Players spawn close together in the center arena area:
```
Grid Center Area (assuming ~20x20 playable):
  - Player 1: (9, 10)
  - Player 2: (10, 9)
  - Player 3: (10, 11)
  - Player 4: (11, 10)
```

### Enemy Spawn (Randomized in Middle)
4-6 weak enemies spawn in random positions within center 6x6 area but not overlapping players:
- **Enemy Types**: Goblin, Kobold, or "Arena Slave" (commoner stats)
- **CR Range**: 1/8 to 1/4
- **Spawn Zone**: 4-tile radius from center, avoiding player positions

## Item Scatter System

### Scattered Items (Tutorial Only)
Items spawn on ground tiles with glow effect. These items are ONLY available during tutorial:

| Item | Count | Grid Position | Notes |
|------|-------|---------------|-------|
| Club | 1 | Random NE quadrant | Simple melee |
| Dagger | 2 | Random positions | Finesse option |
| Handaxe | 1 | Random NW quadrant | Throwing option |
| Spear | 1 | Random SE quadrant | Reach weapon |
| Shield | 1 | Near center | Defensive option |
| Potion of Healing | 2 | Opposite corners | Recovery |
| Torch | 1 | Center | Improvised/light |

### Pickup Mechanics
- Walking onto item tile presents "Pick Up" prompt
- Items have glowing indicator (golden pulse)
- Multiple items on same tile shown as stack
- Items NOT kept after tutorial (only for practice)

## Tutorial Phases

### Phase 1: Introduction (Pre-Combat)
**Duration**: Automated, ~10 seconds
**Overlay**: Dark cinematic overlay with text

```
"The gates open. The crowd's roar fills the arena.
You are weaponless, but not helpless.
Survive the culling."
```

### Phase 2: HUD Tutorial (Interactive Steps)
**Interactive Overlays** that highlight HUD elements one by one:

1. **Step 1 - Portrait**: 
   - Highlight: Character token/portrait
   - Text: "This is your character. Your health is shown here."
   - Continue: Tap portrait or "Next" button

2. **Step 2 - Action Tabs**:
   - Highlight: Tab bar
   - Text: "Use these tabs to access Skills, Spells, and Actions."
   - Continue: Tap any tab or "Next"

3. **Step 3 - Movement**:
   - Highlight: Game board
   - Text: "Tap a tile to move your character. Pick up weapons from the ground!"
   - Continue: Move character or "Next"

4. **Step 4 - Combat**:
   - Highlight: Actions tab
   - Text: "Select an enemy, then choose Attack from the Actions tab."
   - Continue: After first attack or "Next"

### Phase 3: Combat
- Initiative rolled normally
- Enemies use simple aggressive AI (move toward nearest player, attack)
- Tutorial tips appear contextually:
  - First damage taken: "Use potions from Inventory to heal!"
  - First kill: "The crowd cheers! Keep fighting!"
  - Low HP: "Your health is low! Be careful or use a potion!"

### Phase 4: Victory/Skip

**On Victory**:
- Announcer: "You survived the culling!"
- Items picked up during tutorial are removed (not kept)
- Players receive 50 GP each (bonus for completing)
- Transition to Hub

**On Skip**:
- Players receive 30 GP each
- No items (never spawned anyway)
- Direct transition to Hub

## Skip Tutorial Button

**Position**: Top-right corner of screen
**Visual**: Semi-transparent button with "Skip Tutorial ▶▶"
**Behavior**: 
- Confirmation dialog: "Skip tutorial? You'll receive 30 GP to buy starting equipment."
- On confirm: Clear enemies, give 30 GP, transition to Hub

## Fog of War: Gauntlet Arena Mode

### New Visibility Mode
For Gauntlet mode, the arena uses a special fog system:
- **In Vision**: Full brightness (100%)
- **Out of Vision (Arena)**: Dimmed visibility (40% darkness overlay)
- **Hidden Enemies**: Still hidden until in vision range
- **Ground Items**: Always visible (dimmed when out of vision)

### Implementation
```javascript
// GauntletContext addition
gauntletFogMode: 'arena', // 'standard' | 'arena'
arenaDimOpacity: 0.4, // 40% darkness for out-of-vision areas
```

## Component Structure

```
src/components/Gauntlet/
├── TutorialFight/
│   ├── TutorialFightManager.jsx    # Main orchestrator
│   ├── TutorialOverlay.jsx         # Tutorial step overlays
│   ├── GroundItemToken.jsx         # Pickup-able items on ground
│   ├── TutorialEncounterData.js    # Enemy & item spawn data
│   └── TutorialFight.css           # Styles
```

## Data Structures

### Tutorial Encounter Config
```javascript
export const TUTORIAL_ENCOUNTER = {
  name: "The Culling",
  map: "Fighting_Arena_Night-UHD_gridless.webm",
  mapPath: "/assets/maps/Fighting_Arena_Night-UHD_gridless.webm",
  isVideo: true,
  gridSize: 60,
  
  playerSpawns: [
    { corner: 'topLeft', x: 9, y: 10 },
    { corner: 'topRight', x: 10, y: 9 },
    { corner: 'bottomLeft', x: 10, y: 11 },
    { corner: 'bottomRight', x: 11, y: 10 }
  ],
  
  enemies: {
    pool: ['Goblin', 'Kobold'],
    count: { min: 4, max: 6 },
    spawnZone: { centerX: 10, centerY: 10, radius: 5 }
  },
  
  items: [
    { id: 'club', name: 'Club', icon: '🪵', type: 'weapon' },
    { id: 'dagger-1', name: 'Dagger', icon: '🗡️', type: 'weapon' },
    { id: 'dagger-2', name: 'Dagger', icon: '🗡️', type: 'weapon' },
    { id: 'handaxe', name: 'Handaxe', icon: '🪓', type: 'weapon' },
    { id: 'spear', name: 'Spear', icon: '🔱', type: 'weapon' },
    { id: 'shield', name: 'Shield', icon: '🛡️', type: 'armor' },
    { id: 'potion-1', name: 'Potion of Healing', icon: '🧪', type: 'consumable' },
    { id: 'potion-2', name: 'Potion of Healing', icon: '🧪', type: 'consumable' },
    { id: 'torch', name: 'Torch', icon: '🔥', type: 'gear' }
  ],
  
  rewards: {
    complete: 50, // GP for completing tutorial
    skip: 30      // GP for skipping
  }
};
```

### Tutorial Steps
```javascript
export const TUTORIAL_STEPS = [
  {
    id: 'intro',
    type: 'cinematic',
    text: 'The gates open. The crowd roars.\nYou are weaponless, but not helpless.\nSurvive the culling.',
    duration: 5000
  },
  {
    id: 'portrait',
    type: 'highlight',
    target: '.hud-character-token',
    text: 'This is your character. Your health is shown below.',
    requireAction: 'click-or-next'
  },
  {
    id: 'tabs',
    type: 'highlight', 
    target: '.hud-tab-bar',
    text: 'Use these tabs to access your Skills, Inventory, and Actions.',
    requireAction: 'click-or-next'
  },
  {
    id: 'movement',
    type: 'highlight',
    target: '.game-board',
    text: 'Tap a tile to move. Collect the glowing items from the arena floor!',
    requireAction: 'move-or-next'
  },
  {
    id: 'combat',
    type: 'highlight',
    target: '.hud-tab-btn[data-tab="actions"]',
    text: 'Select an enemy, then use Attack from the Actions tab.',
    requireAction: 'attack-or-next'
  }
];
```

## Enemy Configuration

### Tutorial Enemies (Easy but Challenging)
```javascript
// Use existing monster data but with tutorial modifications
const TUTORIAL_ENEMY_OVERRIDES = {
  hp: 0.75,        // 75% of normal HP
  damage: 0.5,     // 50% of normal damage
  ac: -2           // -2 AC from normal
};
```

This makes enemies beatable but still require some tactical thinking.

## Integration Points

1. **GauntletManager.jsx**: Add `tutorial_fight` step between `story_intro` and `hub`
2. **GauntletContext.jsx**: Add tutorial state tracking
3. **FogOfWarManager.js**: Add arena visibility mode
4. **GameBoardRenderer.js**: Render ground item tokens
