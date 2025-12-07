# Monster Import Architecture Plan

## Overview
This document outlines the architecture and plan for importing monster data from 5etools into the DND_VTT project. The import will be done alphabetically by source to ensure progress tracking and recoverability.

## Source Data Location
- **5etools Path**: `D:/Coding/5etools`
- **Monster Data**: `D:/Coding/5etools/data/bestiary/`
- **Monster Images**: `D:/Coding/5etools/img/bestiary/`
- **Monster Tokens**: `D:/Coding/5etools/img/bestiary/tokens/`

## Target Structure in DND_VTT

```
public/assets/monsters/
├── data/
│   ├── index.json                    # Master index mapping source codes to files
│   ├── AATM/
│   │   ├── bestiary.json            # Monster stat data
│   │   └── fluff.json               # Lore and descriptions
│   ├── AI/
│   │   ├── bestiary.json
│   │   └── fluff.json
│   └── [... other sources alphabetically]
│
└── images/
    ├── AATM/
    │   ├── tokens/                   # Battle map tokens
    │   │   └── [monster-name].webp
    │   └── art/                      # Full artwork (if available)
    │       └── [monster-name].webp
    ├── AI/
    │   ├── tokens/
    │   └── art/
    └── [... other sources alphabetically]
```

## Data Structure Analysis

### Monster Data Format (from bestiary-*.json)
```json
{
  "monster": [
    {
      "name": "Aarakocra",
      "source": "MM",
      "page": 12,
      "size": ["M"],
      "type": {
        "type": "humanoid",
        "tags": ["aarakocra"]
      },
      "alignment": ["N", "G"],
      "ac": [12],
      "hp": {
        "average": 13,
        "formula": "3d8"
      },
      "speed": {
        "walk": 20,
        "fly": 50
      },
      "str": 10,
      "dex": 14,
      "con": 10,
      "int": 11,
      "wis": 12,
      "cha": 11,
      "skill": {
        "perception": "+5"
      },
      "passive": 15,
      "languages": ["Auran", "Aarakocra"],
      "cr": "1/4",
      "trait": [...],
      "action": [...],
      "legendary": [...],  // Optional
      "reaction": [...],   // Optional
      "spellcasting": [...] // Optional
    }
  ]
}
```

## Complete Source List (Alphabetical)

Based on `D:/Coding/5etools/data/bestiary/index.json`:

1. **AATM** - Astral Adventurer's Guide to Mount Celestia
2. **AI** - Acquisitions Incorporated
3. **AitFR-DN** - Adventures in the Forgotten Realms: Dungeons
4. **AitFR-FCD** - Adventures in the Forgotten Realms: Forgotten Caverns
5. **AitFR-ISF** - Adventures in the Forgotten Realms: Into the Shadowfell
6. **AitFR-THP** - Adventures in the Forgotten Realms: The Hidden Page
7. **AWM** - Adventure with Muk
8. **BAM** - Boo's Astral Menagerie
9. **BGDIA** - Baldur's Gate: Descent into Avernus
10. **BGG** - Bigby Presents: Glory of the Giants
11. **BMT** - The Book of Many Things
12. **CM** - Candlekeep Mysteries
13. **CoA** - Chains of Asmodeus
14. **CoS** - Curse of Strahd
15. **CRCotN** - Critical Role: Call of the Netherdeep
16. **DC** - Divine Contention
17. **DIP** - Dragon of Icespire Peak
18. **DitLCoT** - Dragons in the Lost City of Torpach
19. **DMG** - Dungeon Master's Guide
20. **DoD** - Domains of Delight
21. **DoSI** - Dragons of Stormwreck Isle
22. **DSotDQ** - Dragonlance: Shadow of the Dragon Queen
23. **EGW** - Explorer's Guide to Wildemount
24. **ERLW** - Eberron: Rising from the Last War
25. **ESK** - Essentials Kit
26. **FTD** - Fizban's Treasury of Dragons
27. **GGR** - Guildmasters' Guide to Ravnica
28. **GoS** - Ghosts of Saltmarsh
29. **GotSF** - Greetings of the Starfell
30. **HAT-TG** - Honor Among Thieves: Thieves' Gallery
31. **HftT** - Hunt for the Thessalhydra
32. **HoL** - Heroes of Light
33. **HotB** - Heroes of the Battlefield
34. **HotDQ** - Hoard of the Dragon Queen
35. **IDRotF** - Icewind Dale: Rime of the Frostmaiden
36. **IMR** - Infernal Machine Rebuild
37. **JttRC** - Journeys through the Radiant Citadel
38. **KftGV** - Keys from the Golden Vault
39. **KKW** - Krynn: Kingdoms of War
40. **LLK** - Lost Laboratory of Kwalish
41. **LMoP** - Lost Mine of Phandelver
42. **LoX** - Light of Xaryxis
43. **LR** - Locathah Rising
44. **LRDT** - Lair of the Red Dragon
45. **MaBJoV** - Minsc and Boo's Journal of Villainy
46. **MCV1SC** - Monstrous Compendium Volume 1: Spelljammer Creatures
47. **MCV2DC** - Monstrous Compendium Volume 2: Dragonlance Creatures
48. **MCV3MC** - Monstrous Compendium Volume 3: Minecraft Creatures
49. **MCV4EC** - Monstrous Compendium Volume 4: Eldraine Creatures
50. **MFF** - Mordenkainen's Fiendish Folio
51. **MGELFT** - Monstrous Compendium: Elf's Fate
52. **MisMV1** - Misplaced Monsters Volume 1
53. **MM** - Monster Manual
54. **MOT** - Mythic Odysseys of Theros
55. **MPMM** - Mordenkainen Presents: Monsters of the Multiverse
56. **MPP** - Morte's Planar Parade
57. **MTF** - Mordenkainen's Tome of Foes
58. **NRH-ASS** - Neverwinter: A Shadowy Scheme
59. **NRH-AT** - Neverwinter: Adventurer's Tale
60. **NRH-AVitW** - Neverwinter: A Voice in the Wilderness
61. **NRH-AWoL** - Neverwinter: A Web of Lies
62. **NRH-CoI** - Neverwinter: Chronicles of Icewind
63. **NRH-TCMC** - Neverwinter: The Crypt of the Moon's Chalice
64. **NRH-TLT** - Neverwinter: The Lost Tomb
65. **OotA** - Out of the Abyss
66. **OoW** - The Orrery of the Wanderer
67. **PaBTSO** - Phandelver and Below: The Shattered Obelisk
68. **PHB** - Player's Handbook
69. **PotA** - Princes of the Apocalypse
70. **PSA** - Plane Shift: Amonkhet
71. **PSD** - Plane Shift: Dominaria
72. **PSI** - Plane Shift: Innistrad
73. **PSK** - Plane Shift: Kaladesh
74. **PSX** - Plane Shift: Ixalan
75. **PSZ** - Plane Shift: Zendikar
76. **QftIS** - Quests from the Infinite Staircase
77. **RMBRE** - Rick and Morty: Basic Rules Extension
78. **RoT** - The Rise of Tiamat
79. **RtG** - Return to Glory
80. **SADS** - Sapphire Anniversary Dice Set
81. **SCC** - Strixhaven: A Curriculum of Chaos
82. **SDW** - Sleeping Dragon's Wake
83. **SKT** - Storm King's Thunder
84. **SLW** - Storm Lord's Wrath
85. **TCE** - Tasha's Cauldron of Everything
86. **TDCSR** - Tal'Dorei Campaign Setting Reborn
87. **TftYP** - Tales from the Yawning Portal
88. **ToA** - Tomb of Annihilation
89. **ToFW** - Turn of Fortune's Wheel
90. **TTP** - The Tortle Package
91. **VD** - Vecna Dossier
92. **VEoR** - Vecna: Eve of Ruin
93. **VGM** - Volo's Guide to Monsters
94. **VRGR** - Van Richten's Guide to Ravenloft
95. **WBtW** - The Wild Beyond the Witchlight
96. **WDH** - Waterdeep: Dragon Heist
97. **WDMM** - Waterdeep: Dungeon of the Mad Mage
98. **WttHC** - Waterdeep: The Happy Chaos
99. **XDMG** - Experimental Dungeon Master's Guide
100. **XGE** - Xanathar's Guide to Everything
101. **XMM** - Experimental Monster Manual
102. **XPHB** - Experimental Player's Handbook

## Implementation Components

### 1. Monster Data Loader (`src/utils/monsterDataLoader.js`)
- Load monster data from multiple sources
- Merge and index monsters by name
- Support filtering by source, type, CR, etc.
- Cache loaded data for performance

### 2. Updated Monster Image Loader (`src/utils/monsterImageLoader.js`)
- Support new folder structure
- Fallback chain: specific token → type-based token → default
- Map monster names to image paths
- Support multiple sources

### 3. Enhanced Bestiary Browser (`src/components/Bestiary/BestiaryBrowser.jsx`)
- Multi-source support
- Source filter dropdown
- Load monsters on-demand or lazy load
- Display source information in monster cards

### 4. Monster Stat Sheet Component (`src/components/Monster/MonsterStatSheet.jsx`)
- Display complete monster stats
- Render traits, actions, reactions, legendary actions
- Parse and display special formatting (dice rolls, conditions, etc.)
- Export/print functionality

## Import Process per Source

For each source (alphabetically):

1. **Copy Data Files**
   ```
   Source: D:/Coding/5etools/data/bestiary/bestiary-[CODE].json
   Target: public/assets/monsters/data/[CODE]/bestiary.json
   
   Source: D:/Coding/5etools/data/bestiary/fluff-bestiary-[CODE].json
   Target: public/assets/monsters/data/[CODE]/fluff.json
   ```

2. **Copy Token Images**
   ```
   Source: D:/Coding/5etools/img/bestiary/tokens/[CODE]/*.webp
   Target: public/assets/monsters/images/[CODE]/tokens/*.webp
   ```

3. **Copy Artwork (if available)**
   ```
   Source: D:/Coding/5etools/img/bestiary/[CODE]/*.webp
   Target: public/assets/monsters/images/[CODE]/art/*.webp
   ```

4. **Update Progress Tracker**
   - Mark source as imported in MONSTER_IMPORT_PROGRESS.md
   - Record number of monsters imported
   - Note any issues or missing data

## Data Access Pattern

```javascript
// Load specific source
const monsters = await loadMonstersBySource('MM');

// Load all monsters
const allMonsters = await loadAllMonsters();

// Get monster by name with source priority
const monster = await getMonster('Aarakocra', ['MPMM', 'MM']);

// Get monster image
const imagePath = getMonsterImage('Aarakocra', 'MM');
```

## Benefits of This Structure

1. **Organized**: Clear separation by source book
2. **Scalable**: Easy to add new sources
3. **Traceable**: Know which book each monster comes from
4. **Flexible**: Can load specific sources or all at once
5. **Maintainable**: Updates to a source don't affect others
6. **Recoverable**: Alphabetical import allows easy restart if interrupted

## Next Steps

1. Create MONSTER_IMPORT_PROGRESS.md tracker
2. Implement monsterDataLoader.js utility
3. Update monsterImageLoader.js for new structure
4. Begin alphabetical import starting with AATM
5. Update BestiaryBrowser after first few imports for testing
6. Create MonsterStatSheet component
7. Continue import process through all sources