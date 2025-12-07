# Monster Import Implementation Plan

## Overview

This document provides a detailed implementation plan for importing monster data from 5etools into the DND_VTT project, including system architecture, data flow, and component design.

## System Architecture

```mermaid
graph TB
    A[5etools Source Data] --> B[Import Process]
    B --> C[public/assets/monsters/]
    C --> D[data/]
    C --> E[images/]
    D --> F[Monster Data Loader]
    E --> G[Monster Image Loader]
    F --> H[Bestiary Browser]
    G --> H
    H --> I[Monster Stat Sheet]
    H --> J[Game Board]
    F --> I
    G --> I
```

## Folder Structure Design

### Target Structure
```
public/assets/monsters/
├── data/
│   ├── index.json                 # Master index of all sources
│   ├── AATM/
│   │   ├── bestiary.json         # Monster stat blocks
│   │   └── fluff.json            # Lore/descriptions
│   ├── AI/
│   │   ├── bestiary.json
│   │   └── fluff.json
│   └── [102 total sources...]
│
└── images/
    ├── AATM/
    │   ├── tokens/               # Battle map tokens (.webp)
    │   │   ├── Monster-Name.webp
    │   │   └── ...
    │   └── art/                  # Full artwork (if available)
    │       ├── Monster-Name.webp
    │       └── ...
    ├── AI/
    │   ├── tokens/
    │   └── art/
    └── [102 total sources...]
```

## Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant BB as BestiaryBrowser
    participant MDL as MonsterDataLoader
    participant MIL as MonsterImageLoader
    participant FS as FileSystem
    
    U->>BB: Open Bestiary
    BB->>MDL: loadAllMonsters
    MDL->>FS: Load index.json
    FS-->>MDL: Source list
    loop For each source
        MDL->>FS: Load bestiary.json
        MDL->>FS: Load fluff.json
        FS-->>MDL: Monster data
    end
    MDL-->>BB: Aggregated monster list
    
    U->>BB: Select monster
    BB->>MIL: getMonsterImage
    MIL->>FS: Check token path
    alt Token exists
        FS-->>MIL: Token image
    else Fallback
        MIL->>FS: Get generic type image
        FS-->>MIL: Fallback image
    end
    MIL-->>BB: Image URL
    BB->>U: Display monster details
```

## Component Architecture

### 1. Monster Data Loader

```mermaid
classDiagram
    class MonsterDataLoader {
        -cache Map
        -sourceIndex Object
        +loadAllMonsters Promise
        +loadMonstersBySource Promise
        +getMonster Promise
        +searchMonsters Array
        +filterByType Array
        +filterByCR Array
        -loadSourceData Promise
        -mergeMonsterData Array
    }
```

**Responsibilities:**
- Load and cache monster data from multiple sources
- Provide search and filter capabilities
- Merge monster data with fluff/lore
- Handle source priority (e.g., MPMM overrides MM)

**Key Functions:**
```javascript
// Load all monsters from all sources
async loadAllMonsters()

// Load monsters from specific source
async loadMonstersBySource('MM')

// Get specific monster with source priority
async getMonster('Aarakocra', ['MPMM', 'MM'])

// Search monsters by name
searchMonsters('dragon')

// Filter by type
filterByType('undead')

// Filter by CR
filterByCR('5')
```

### 2. Monster Image Loader

```mermaid
classDiagram
    class MonsterImageLoader {
        -imageCache Map
        -fallbackChain Array
        +getMonsterImage String
        +getMonsterToken String
        +getMonsterArt String
        +preloadImages Promise
        -checkImageExists Promise
        -getFallbackImage String
    }
```

**Fallback Chain:**
1. Specific token for monster in source: `/images/{SOURCE}/tokens/{Name}.webp`
2. Generic type-based token: `/images/generic/{type}.webp`
3. Default placeholder: `/images/generic/unknown.webp`

### 3. Enhanced Bestiary Browser

```mermaid
classDiagram
    class BestiaryBrowser {
        -monsters Array
        -filters Object
        -selectedSource String
        -selectedMonster Object
        +componentDidMount
        +loadMonsters
        +handleSearch
        +handleFilter
        +handleSourceChange
        +handleMonsterSelect
        +renderMonsterList
        +renderMonsterDetails
        +addToMap
    }
```

**New Features:**
- Source filter dropdown
- Multi-source loading
- Display source badges on monster cards
- Load monsters on-demand for performance
- Export monster to JSON
- Print stat block

### 4. Monster Stat Sheet Component

```mermaid
classDiagram
    class MonsterStatSheet {
        -monster Object
        -showFluff Boolean
        +renderHeader
        +renderStats
        +renderAbilityScores
        +renderTraits
        +renderActions
        +renderReactions
        +renderLegendaryActions
        +renderSpellcasting
        +renderFluff
        +handleExport
        +handlePrint
    }
```

**Features:**
- Complete stat block display
- Parse special formatting (dice rolls, conditions, etc.)
- Toggle fluff/lore display
- Export to JSON
- Print-friendly view
- Inline dice rolling

## Import Workflow

```mermaid
flowchart TD
    A[Start Import] --> B{Check Source Exists}
    B -->|No| C[Skip Source]
    B -->|Yes| D[Create Directories]
    D --> E[Copy bestiary.json]
    E --> F[Copy fluff.json if exists]
    F --> G[Copy tokens/]
    G --> H[Copy art/ if exists]
    H --> I[Update Progress Tracker]
    I --> J{More Sources?}
    J -->|Yes| B
    J -->|No| K[Update Master Index]
    K --> L[End Import]
```

## Import Script Steps

For each source (alphabetically):

1. **Verify Source Exists**
   ```bash
   Check: D:/Coding/5etools/data/bestiary/bestiary-{CODE}.json
   ```

2. **Create Target Directories**
   ```bash
   mkdir public/assets/monsters/data/{CODE}
   mkdir public/assets/monsters/images/{CODE}/tokens
   mkdir public/assets/monsters/images/{CODE}/art
   ```

3. **Copy Data Files**
   ```bash
   cp D:/Coding/5etools/data/bestiary/bestiary-{CODE}.json 
      public/assets/monsters/data/{CODE}/bestiary.json
   
   cp D:/Coding/5etools/data/bestiary/fluff-bestiary-{CODE}.json 
      public/assets/monsters/data/{CODE}/fluff.json (if exists)
   ```

4. **Copy Token Images**
   ```bash
   cp -r D:/Coding/5etools/img/bestiary/tokens/{CODE}/* 
         public/assets/monsters/images/{CODE}/tokens/
   ```

5. **Copy Artwork (if available)**
   ```bash
   cp -r D:/Coding/5etools/img/bestiary/{CODE}/* 
         public/assets/monsters/images/{CODE}/art/ (if exists)
   ```

6. **Update Progress**
   - Count monsters in bestiary.json
   - Count token images
   - Count art images
   - Update MONSTER_IMPORT_PROGRESS.md
   - Commit changes with message: "Import {CODE} monsters"

## Implementation Order

### Phase 1: Foundation
- [x] Design folder structure
- [ ] Create `public/assets/monsters/` directory structure
- [ ] Implement [`monsterDataLoader.js`](../src/utils/monsterDataLoader.js)
- [ ] Add unit tests for data loader

### Phase 2: Update Existing Components
- [ ] Update [`monsterImageLoader.js`](../src/utils/monsterImageLoader.js) for new structure
- [ ] Refactor [`BestiaryBrowser.jsx`](../src/components/Bestiary/BestiaryBrowser.jsx) for multi-source support
- [ ] Add source filter UI
- [ ] Test with existing MM data

### Phase 3: New Components
- [ ] Create [`MonsterStatSheet.jsx`](../src/components/Monster/MonsterStatSheet.jsx)
- [ ] Implement stat block rendering
- [ ] Add dice roll parsing
- [ ] Add export/print functionality

### Phase 4: Import Process
- [ ] Create import automation script
- [ ] Import sources A-F (7 sources)
- [ ] Test bestiary functionality
- [ ] Import sources G-M (33 sources)
- [ ] Import sources N-Z (62 sources)
- [ ] Final verification

### Phase 5: Testing & Documentation
- [ ] Comprehensive testing
- [ ] Performance optimization
- [ ] Update all documentation
- [ ] Create user guide

## File Updates Required

### New Files
1. [`src/utils/monsterDataLoader.js`](../src/utils/monsterDataLoader.js) - Data loading utility
2. [`src/components/Monster/MonsterStatSheet.jsx`](../src/components/Monster/MonsterStatSheet.jsx) - Stat block component
3. [`src/components/Monster/MonsterStatSheet.css`](../src/components/Monster/MonsterStatSheet.css) - Stat block styling
4. [`public/assets/monsters/data/index.json`](../public/assets/monsters/data/index.json) - Master source index

### Modified Files
1. [`src/utils/monsterImageLoader.js`](../src/utils/monsterImageLoader.js:1) - Update for new structure
2. [`src/components/Bestiary/BestiaryBrowser.jsx`](../src/components/Bestiary/BestiaryBrowser.jsx:1) - Multi-source support
3. [`src/components/Bestiary/BestiaryBrowser.css`](../src/components/Bestiary/BestiaryBrowser.css) - Enhanced styling

## Data Structure Examples

### Master Index (public/assets/monsters/data/index.json)
```json
{
  "sources": {
    "AATM": {
      "name": "Astral Adventurer's Guide to Mount Celestia",
      "file": "AATM/bestiary.json",
      "fluff": "AATM/fluff.json",
      "monsterCount": 15,
      "hasTokens": true,
      "hasArt": false
    },
    "MM": {
      "name": "Monster Manual",
      "file": "MM/bestiary.json",
      "fluff": "MM/fluff.json",
      "monsterCount": 413,
      "hasTokens": true,
      "hasArt": true
    }
  },
  "totalMonsters": 3500,
  "lastUpdated": "2025-10-31"
}
```

### Monster Data with Fluff
```json
{
  "name": "Aarakocra",
  "source": "MM",
  "stats": {
    "str": 10,
    "dex": 14,
    "con": 10,
    "int": 11,
    "wis": 12,
    "cha": 11
  },
  "cr": "1/4",
  "fluff": {
    "entries": [
      "Aarakocra range the Howling Gales, an endless storm..."
    ],
    "images": [
      {
        "type": "image",
        "href": {
          "type": "external",
          "url": "/assets/monsters/images/MM/art/Aarakocra.webp"
        }
      }
    ]
  }
}
```

## Performance Considerations

### Lazy Loading Strategy
- Load source index on app start
- Load monster data per source on-demand
- Cache loaded sources in memory
- Preload images for visible monsters only

### Optimization Techniques
1. **Pagination**: Display 20-50 monsters per page
2. **Virtualization**: Use virtual scrolling for large lists
3. **Image Loading**: Lazy load images as they enter viewport
4. **Search Indexing**: Create search index for fast filtering
5. **Worker Threads**: Use Web Workers for large data processing

## Testing Strategy

### Unit Tests
- `monsterDataLoader.js` functions
- Image path resolution
- Monster data merging
- Filter and search logic

### Integration Tests
- Loading monsters from multiple sources
- Image fallback chain
- Component rendering with real data
- Export/import functionality

### E2E Tests
- Complete user workflow
- Bestiary browsing
- Monster selection
- Adding monster to map

## Migration from Old Structure

### Current State
```
/assets/5etools-src/data/bestiary/bestiary-mm.json
```

### After Migration
```
public/assets/monsters/data/MM/bestiary.json
public/assets/monsters/images/MM/tokens/[creature].webp
```

### Update BestiaryBrowser
```javascript
// Old
const response = await fetch('/assets/5etools-src/data/bestiary/bestiary-mm.json');

// New
const monsters = await monsterDataLoader.loadMonstersBySource('MM');
// or
const monsters = await monsterDataLoader.loadAllMonsters();
```

## Success Criteria

- [ ] All 102 sources imported successfully
- [ ] All monster data accessible via data loader
- [ ] Images display correctly with fallbacks
- [ ] Bestiary browser supports multi-source filtering
- [ ] Monster stat sheets render complete information
- [ ] Performance: Load time < 2s for full bestiary
- [ ] Progress tracker maintained throughout import
- [ ] Documentation complete and accurate

## Risk Mitigation

### Potential Issues
1. **Large file sizes**: Use compression, lazy loading
2. **Missing images**: Implement robust fallback chain
3. **Data inconsistencies**: Validate on import
4. **Browser memory**: Implement pagination and cleanup
5. **Import interruption**: Alphabetical order allows easy restart

### Rollback Plan
- Keep old structure until new system verified
- Use feature flags for gradual rollout
- Maintain backup of original 5etools data

## Timeline Estimate

- **Phase 1**: 2-4 hours
- **Phase 2**: 3-5 hours  
- **Phase 3**: 4-6 hours
- **Phase 4**: 8-12 hours (can be automated)
- **Phase 5**: 2-4 hours

**Total**: 19-31 hours

## Next Steps

1. Review and approve this plan
2. Create utility functions and components
3. Test with first source (AATM)
4. Begin systematic import
5. Update progress tracker after each source
6. Final testing and documentation

---

*Last Updated: 2025-10-31*
*Status: Planning Complete - Ready for Implementation*