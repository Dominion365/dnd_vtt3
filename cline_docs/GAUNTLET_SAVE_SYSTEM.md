# Gauntlet Save/Load System Documentation

## Overview

The Gauntlet Save/Load system provides complete persistence for Gauntlet mode game sessions, including character data, progression, combat state, and lifetime statistics.

## Features

- **10 Manual Save Slots** - Player-controlled save locations
- **2 Alternating Autosaves** - Automatic backup that alternates between slots A and B
- **Compression** - Save data is compressed to reduce storage space
- **Thumbnail Screenshots** - Visual preview captured at save time
- **Cloud Sync Ready** - UUIDs and device info for future cloud sync support
- **File System Support** - Saves to game folder when running in Electron

## File Structure

```
src/
├── systems/
│   └── GauntletSaveManager.js     # Core save/load logic
├── context/
│   └── GauntletContext.jsx        # Save/load actions integrated
└── components/
    └── Gauntlet/
        └── SaveLoad/
            ├── index.js           # Module exports
            ├── SaveLoadMenu.jsx   # Main save/load UI modal
            ├── SaveLoadMenu.css   # Modal styles
            ├── SaveSlotCard.jsx   # Individual slot display
            └── SaveSlotCard.css   # Slot card styles
```

## Save Data Structure

```javascript
{
  // Meta Info (cloud-sync friendly)
  id: "uuid-v4",                    // Unique save identifier
  version: "1.0.0",                 // Save system version
  formatVersion: 1,                 // Data format version
  timestamp: 1703000000000,         // Unix timestamp
  saveName: "Wave 3 - Thorin & Elara",
  playTime: 3600,                   // Seconds played
  thumbnail: "data:image/jpeg;base64,...",
  
  // Device info for cloud sync conflict resolution
  deviceInfo: {
    platform: "Win32",
    userAgent: "...",
    savedAt: "2024-12-20T15:00:00.000Z"
  },
  
  // Gauntlet Progression
  gauntlet: {
    phase: "hub",                   // Current game phase
    wave: 3,                        // Current wave number
    maxWave: 10,                    // Victory condition
    partyGold: 150,                 // Shared gold
    sponsorTokens: 2,
    crowdFavor: 65,
    factionStandings: {...},        // Per-faction reputation
    playerMissions: {...},          // Per-player mission state
    merchantInventories: {...},     // Shop inventories
    playerStorage: {...},           // Per-player storage slots
    completedEncounters: [...],     // Encounter history
    // ... more gauntlet state
  },
  
  // Party Characters (full character data)
  characters: [
    {
      id: "char-uuid",
      name: "Thorin",
      class: "Fighter",
      level: 5,
      experiencePoints: 6500,
      abilityScores: {...},
      hitPoints: { max: 52, current: 45, temp: 0 },
      equipment: {...},
      inventory: {...},
      spellcasting: {...},
      features: [...],
      lifetimeStats: {...},         // Bragging rights stats
      gauntletData: {
        selectedFaction: "iron_syndicate",
        selectedMission: "kill_5_enemies",
        missionStatus: "pending",
        completedMissions: [...],
        storage: [...],
        secretGoal: {...},
        eventHistory: [...]
      },
      images: {...}
    }
  ],
  
  // Combat State (if in combat)
  combatState: {
    characterPositions: {...},
    enemies: [...],
    turnOrder: [...],
    currentTurnIndex: 2,
    round: 3,
    combatStats: {...},
    selectedMap: "arena_1.webp"
  }
}
```

## Lifetime Stats (Bragging Rights)

Each character tracks persistent statistics:

```javascript
{
  // Damage
  totalDamageDealt: 0,
  biggestSingleHit: 0,
  biggestHitMonsterName: null,
  totalDamageTaken: 0,
  
  // Kills
  totalKills: 0,
  highestCRMonsterKilled: 0,
  highestCRMonsterName: null,
  
  // Combat
  criticalHits: 0,
  criticalMisses: 0,
  totalAttacks: 0,
  attacksHit: 0,
  
  // Healing
  totalHealingDone: 0,
  totalHealingReceived: 0,
  alliesRevived: 0,
  
  // Magic
  spellsCast: 0,
  totalSpellDamage: 0,
  
  // Style Points
  showboatAttempts: 0,
  showboatSuccesses: 0,
  totalCrowdFavorEarned: 0,
  
  // Progression
  wavesCompleted: 0,
  perfectWaves: 0,
  totalGoldEarned: 0,
  missionsCompleted: 0
}
```

## Usage

### Opening Save/Load Menu

```jsx
import { SaveLoadMenu } from '../SaveLoad';

// In component
const [showSaveMenu, setShowSaveMenu] = useState(false);

<SaveLoadMenu
  isOpen={showSaveMenu}
  onClose={() => setShowSaveMenu(false)}
  mode="save"  // or "load"
  localGauntletState={{ wave, currentEncounter, selectedModifiers }}
  combatStats={combatStatsTracker.getStats()}
  onLoadComplete={(saveData) => handleLoadComplete(saveData)}
/>
```

### Triggering Autosave

```jsx
import { useGauntlet } from '../context/GauntletContext';

const { triggerAutoSave, state: gauntletState } = useGauntlet();

// Auto-save after combat ends
useEffect(() => {
  if (combatEnded) {
    triggerAutoSave(gameState, localGauntletState, combatStats);
  }
}, [combatEnded]);
```

### Manual Save

```jsx
const { saveGameToSlot, SAVE_SLOTS } = useGauntlet();

await saveGameToSlot(
  SAVE_SLOTS.SLOT_1,
  gameState,
  localGauntletState,
  combatStats,
  "My Custom Save Name"
);
```

### Loading a Save

```jsx
const { loadGameFromSlot, restoreFromSave, SAVE_SLOTS } = useGauntlet();

const saveData = await loadGameFromSlot(SAVE_SLOTS.SLOT_1);
if (saveData) {
  restoreFromSave(saveData);
  // Handle additional restoration (characters, combat state, etc.)
}
```

## Save Slots

| Slot ID | Name | Description |
|---------|------|-------------|
| `save_1` - `save_10` | Slot 1-10 | Manual save slots |
| `autosave_a` | Auto-Save A | Alternating autosave |
| `autosave_b` | Auto-Save B | Alternating autosave |

Autosaves alternate between A and B to provide redundancy.

## Storage Locations

### Web Browser
- **localStorage** - Primary storage
- Key format: `gauntlet_save_{slot}`
- Metadata key: `gauntlet_saves_metadata`

### Electron App
- **File System** - `{game_folder}/saves/gauntlet/`
- Files: `{slot}.json`, `metadata.json`
- Falls back to localStorage if file access fails

## Future Cloud Sync

The save format includes cloud-sync-friendly features:

1. **UUID per save** - Unique identifier for conflict detection
2. **Device info** - Platform and timestamp for conflict resolution
3. **Format version** - For data migration across versions
4. **Compressed data** - Smaller transfer sizes

## Autosave Triggers

Recommended autosave points:
- After completing a wave/encounter
- When entering rest phase
- Before starting a new combat
- Periodically during rest phase (every 5 minutes)

## Data Migration

The system includes version migration support:

```javascript
function migrateSaveData(saveData) {
  if (!saveData.version) {
    saveData = migratePreV1(saveData);
  }
  // Future migrations:
  // if (compareVersions(saveData.version, '1.1.0') < 0) {
  //   saveData = migrateV1ToV1_1(saveData);
  // }
  return saveData;
}
```

## Error Handling

- Save operations return `boolean` success status
- Load operations return `null` on failure
- Errors are logged to console and stored in `saveState.saveError` / `saveState.loadError`
- Corrupted saves won't crash - fallback to empty state

## Integration Checklist

To fully integrate the save system:

1. ✅ GauntletSaveManager.js - Core logic
2. ✅ GauntletContext.jsx - Actions & state
3. ✅ SaveLoadMenu.jsx - UI component
4. ⬜ Add save/load buttons to GauntletManager
5. ⬜ Add autosave triggers at key points
6. ⬜ Add play time tracking (start/stop timer)
7. ⬜ Integrate thumbnail capture with canvas
8. ⬜ Add character restoration to GameContext
9. ⬜ Test full save/load cycle
