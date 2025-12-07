# FrameQuest VTT Conversion Summary

## Overview
Neon Strikers has been successfully converted to FrameQuest, a Dungeons & Dragons 5th Edition Virtual Tabletop with Fablecraft-style glassmorphism UI.

## Changes Made

### 1. Branding Updates
**File: `index.html`**
- Updated title to "FrameQuest VTT - Dungeons & Dragons Virtual Tabletop"
- Added meta description for D&D content

**File: `package.json`**
- Update app name to "framequest-vtt" (recommended)

### 2. UI Styling System
**File: `src/index.css`**
- Added complete Fablecraft glassmorphism UI classes:
  - `.fablecraft-glass` - Standard transparent glass panels (65% opacity)
  - `.fablecraft-glass-elevated` - Enhanced glass for modals (75% opacity)
  - `.fablecraft-toolbar`, `.fablecraft-sidebar`, `.fablecraft-compact` - Layout utilities
  - `.fablecraft-button` - Styled buttons with hover effects
  - `.fablecraft-input` - Input field styling
  - `.dnd-fantasy-header` - Fantasy-styled headers
  - `.dnd-stat-block` - D&D-style stat blocks
  - `.dnd-divider` - Decorative dividers
  - Animation classes: `.fade-in`, `.slide-in-right`

### 3. Character Sheet Viewer
**Created Files:**
- `src/components/CharacterSheet/CharacterSheetViewer.jsx`
- `src/components/CharacterSheet/CharacterSheetViewer.css`

**Features:**
- Tabbed interface (Statistics, Abilities, Biography)
- Full D&D 5e stat display with ability scores
- Support for traits, actions, reactions, legendary actions
- Portrait display
- Modal overlay with glassmorphism styling
- Responsive design

**Usage:**
```jsx
import CharacterSheetViewer from './components/CharacterSheet/CharacterSheetViewer';

<CharacterSheetViewer 
  entity={characterOrMonster} 
  onClose={() => setShowSheet(false)} 
/>
```

### 4. Monster Bestiary Browser
**Created Files:**
- `src/components/Bestiary/BestiaryBrowser.jsx`
- `src/components/Bestiary/BestiaryBrowser.css`

**Features:**
- Loads monsters from `/assets/5etools-src/data/bestiary/bestiary-mm.json`
- Search functionality
- Advanced filtering (Type, Size, Challenge Rating)
- Complete monster stat blocks with 5etools data
- Monster portrait display using token images
- "Add to Map" functionality (customizable via `onSelectMonster` callback)

**Usage:**
```jsx
import BestiaryBrowser from './components/Bestiary/BestiaryBrowser';

<BestiaryBrowser 
  onSelectMonster={(monster) => addMonsterToMap(monster)}
  onClose={() => setShowBestiary(false)} 
/>
```

### 5. Monster Image Loader
**Created File:**
- `src/utils/monsterImageLoader.js`

**Functions:**
- `getMonsterImage(name)` - Get specific monster token
- `getGenericMonsterImage(type, size)` - Get generic token by type
- `getMonsterImageWithFallback(monster)` - Get with automatic fallback
- `preloadMonsterImages(monsters)` - Preload images for performance
- `getAllMonsterImages()` - Get all available tokens

**Available Tokens:**
Located in `/assets/ruleset/dnd5e/tokens/undead/`:
- Ghast, Ghost, Ghoul, Lich, Mummy, Mummy Lord
- Shadow, Skeleton, Specter, Vampire, Vampire Spawn
- Wight, Will-o'-Wisp, Wraith, Zombie
- And more specialized variants

## Integration Guide

### Step 1: Update Existing UI Components
Apply Fablecraft glass styling to existing components:

**Example - Initiative Tracker:**
```jsx
// src/components/Initiative/InitiativeTracker.jsx
<div className="initiative-tracker fablecraft-glass">
  <h3 className="dnd-fantasy-header">Initiative</h3>
  {/* existing content */}
</div>
```

**Example - HUD Container:**
```jsx
// src/components/HUD/HUDContainer.jsx
<div className="hud-wrapper fablecraft-glass-elevated">
  {/* existing content */}
</div>
```

### Step 2: Add Menu Options
Add buttons to open Bestiary and Character Sheet:

```jsx
// In Menu component or GameBoard
const [showBestiary, setShowBestiary] = useState(false);
const [showCharacterSheet, setShowCharacterSheet] = useState(false);
const [selectedEntity, setSelectedEntity] = useState(null);

// Add buttons
<button className="fablecraft-button" onClick={() => setShowBestiary(true)}>
  Monster Compendium
</button>

<button className="fablecraft-button" onClick={() => {
  setSelectedEntity(currentCharacter);
  setShowCharacterSheet(true);
}}>
  Character Sheet
</button>

// Render modals
{showBestiary && (
  <BestiaryBrowser 
    onSelectMonster={(monster) => {
      // Add monster to map logic here
      console.log('Adding monster:', monster);
      setShowBestiary(false);
    }}
    onClose={() => setShowBestiary(false)}
  />
)}

{showCharacterSheet && (
  <CharacterSheetViewer 
    entity={selectedEntity}
    onClose={() => setShowCharacterSheet(false)}
  />
)}
```

### Step 3: Add Keyboard Shortcuts
```jsx
useEffect(() => {
  const handleKeyPress = (e) => {
    if (e.key === 'b' || e.key === 'B') {
      setShowBestiary(true);
    }
    if (e.key === 'c' || e.key === 'C') {
      setShowCharacterSheet(true);
    }
  };
  
  window.addEventListener('keydown', handleKeyPress);
  return () => window.removeEventListener('keydown', handleKeyPress);
}, []);
```

### Step 4: Integrate with Existing Token System
When adding monsters from bestiary:

```jsx
const addMonsterToMap = (monster) => {
  // Convert 5etools data to your token format
  const newToken = {
    id: `monster-${Date.now()}`,
    name: monster.name,
    type: 'enemy',
    portraitPath: getMonsterImageWithFallback(monster),
    hp: monster.hp?.average || 10,
    maxHp: monster.hp?.average || 10,
    ac: Array.isArray(monster.ac) ? monster.ac[0] : monster.ac || 10,
    speed: monster.speed?.walk || 30,
    size: monster.size,
    // Add ability scores
    str: monster.str || 10,
    dex: monster.dex || 10,
    con: monster.con || 10,
    int: monster.int || 10,
    wis: monster.wis || 10,
    cha: monster.cha || 10,
    // Add additional 5etools data
    traits: monster.trait,
    actions: monster.action,
    reactions: monster.reaction,
    legendaryActions: monster.legendary,
    challengeRating: monster.cr,
    // Positioning
    x: centerOfMap.x,
    y: centerOfMap.y
  };
  
  dispatch({ type: 'ADD_ENEMY', payload: newToken });
};
```

### Step 5: Click-to-View Character Sheets
Update token click handlers:

```jsx
const handleTokenClick = (entity) => {
  if (e.shiftKey || e.ctrlKey) {
    // Show character sheet
    setSelectedEntity(entity);
    setShowCharacterSheet(true);
  } else {
    // Normal selection
    selectCharacter(entity.id);
  }
};
```

## Data Structure Notes

### Monster Data Format (5etools)
```javascript
{
  name: "Goblin",
  size: ["S"],
  type: { type: "humanoid", tags: ["goblinoid"] },
  alignment: ["N", "E"],
  ac: [15],
  hp: { average: 7, formula: "2d6" },
  speed: { walk: 30 },
  str: 8, dex: 14, con: 10, int: 10, wis: 8, cha: 8,
  cr: "1/4",
  trait: [{ name: "Trait Name", entries: ["Description"] }],
  action: [{ name: "Action Name", entries: ["Description"] }],
  // ... more properties
}
```

### Entity Data Format (Your System)
Extend your existing character/enemy format with D&D properties:
```javascript
{
  id: string,
  name: string,
  type: 'character' | 'enemy',
  portraitPath: string,
  hp: number,
  maxHp: number,
  ac: number,
  speed: number,
  str: number, dex: number, con: number,
  int: number, wis: number, cha: number,
  traits: array,
  actions: array,
  reactions: array,
  legendaryActions: array,
  // ... existing properties
}
```

## 5etools Data Location
All D&D content is in `/assets/5etools-src/data/`:
- **Monsters**: `bestiary/bestiary-*.json` (indexed in `bestiary/index.json`)
- **Spells**: `spells/spells-*.json`
- **Items**: `items.json`, `items-base.json`
- **And much more**

To load additional sources:
```javascript
// Load from index
const bestiaryIndex = await fetch('/assets/5etools-src/data/bestiary/index.json');
const sources = await bestiaryIndex.json();

// Load specific source
const xanathar = await fetch(`/assets/5etools-src/data/bestiary/${sources['XGE']}`);
const xanatharMonsters = await xanathar.json();
```

## Ruleset Character Sheet Templates
Located in `/assets/ruleset/dnd5e/templates/`:
- `actors/` - Character/NPC sheet templates
- `items/` - Item detail templates
- `journal/` - Journal page templates

These are Handlebars templates from the official D&D 5e system. You can adapt them for React if needed.

## Recommended Next Steps

1. **Update App.jsx**: Import and integrate BestiaryBrowser and CharacterSheetViewer
2. **Update Menu Component**: Add "Monster Compendium" and "Character Sheet" buttons
3. **Apply Glass Styling**: Update all existing UI components with fablecraft classes
4. **Test Monster Loading**: Verify bestiary data loads correctly
5. **Token Integration**: Connect monster selection to map token creation
6. **Additional Sources**: Add loader for other bestiary files (VGM, MTF, etc.)
7. **Spells & Items**: Create similar browsers for spells and items
8. **Icons**: Update game icons to D&D/fantasy theme

## Testing Checklist

- [ ] Bestiary browser opens and displays monsters
- [ ] Search and filters work correctly
- [ ] Monster images load with fallbacks
- [ ] Monster stat blocks display properly
- [ ] Character sheet viewer shows all tabs
- [ ] Glass styling renders correctly
- [ ] Modals close properly
- [ ] Responsive design works on different screen sizes
- [ ] Monster can be added to map from bestiary
- [ ] Character sheets open from token clicks

## Performance Considerations

- Monster images are lazy-loaded
- Use `preloadMonsterImages()` for frequently used monsters
- Consider pagination for large monster lists
- 5etools JSON files are large - consider caching strategy
- Use React.memo for list items

## Future Enhancements

1. **Spell Browser** - Similar to bestiary for spells
2. **Item Browser** - Equipment and magic items
3. **Roll Integration** - Click abilities to roll
4. **PDF Export** - Export character sheets
5. **Import/Export** - Save/load campaigns
6. **Additional Tokens** - Expand token library
7. **Map Themes** - D&D-themed map backgrounds
8. **Sound Effects** - D&D ambient sounds
9. **Dice Animation** - 3D dice using existing dice-box
10. **Fog of War Enhancement** - D&D-style reveal

## Support

For issues or questions:
- Check existing components in `/src/components/`
- Review 5etools data structure in `/assets/5etools-src/data/`
- Test with bestiary-mm.json first (Monster Manual)
- Use browser DevTools to debug component rendering

---

**FrameQuest VTT** - Bringing D&D to the digital tabletop with style!