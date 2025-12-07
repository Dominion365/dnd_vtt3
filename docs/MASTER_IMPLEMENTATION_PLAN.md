# Master Implementation Plan
**D&D 5e VTT Character Management System**

**Version:** 1.0  
**Date:** 2025-11-09  
**Status:** Ready for Implementation  

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Integration Overview](#system-integration-overview)
3. [Implementation Strategy](#implementation-strategy)
4. [Master Timeline](#master-timeline)
5. [Dependency Analysis](#dependency-analysis)
6. [Data Import Strategy](#data-import-strategy)
7. [Testing Strategy](#testing-strategy)
8. [Risk Assessment & Mitigation](#risk-assessment--mitigation)
9. [Success Criteria](#success-criteria)
10. [Phased Rollout Plan](#phased-rollout-plan)
11. [Developer Handoff](#developer-handoff)
12. [Future Enhancements](#future-enhancements)

---

## Executive Summary

### Project Vision

Transform the D&D 5e VTT from a basic combat-focused application into a comprehensive character management platform that rivals professional VTT solutions. This project integrates three major systems to create a seamless character creation, management, and gameplay experience.

### High-Level Feature Overview

**Three Integrated Systems:**

1. **Compendium System** - Comprehensive D&D 5e content library
   - 12 content categories (items, spells, classes, races, etc.)
   - Virtual-scrolled browsing with advanced filtering
   - Drag-and-drop integration
   - 5etools data import pipeline

2. **Charactermancer** - Story-driven character creation wizard
   - 8-step guided creation process
   - Multiple ability score generation methods
   - Rich visual design with compendium integration
   - Template system for quick creation

3. **PC Sheet System Updates** - Interactive character sheets
   - Equipment slot system with auto-calculation
   - Drag-and-drop item/spell/feature acceptance
   - Status effect tracking
   - Real-time stat recalculation

### Expected User Experience Improvements

**Before:**
- Manual character creation via text entry
- Static character sheets (display only)
- No item or spell library
- Manual AC/stat calculations

**After:**
- Guided character creation with beautiful UI
- Interactive character sheets (drag-and-drop, auto-calculations)
- Searchable compendium of all D&D 5e content
- Automated spell casting with targeting
- Equipment management with visual slots
- Status effect tracking with durations

### Technical Scope

- **Lines of Code (estimated):** ~15,000-20,000 new/modified
- **New Components:** ~50 React components
- **Data Files:** ~200MB of D&D 5e data (JSON)
- **Development Time:** 12-16 weeks (single developer) or 8-10 weeks (team of 2-3)
- **Testing Time:** 2-3 weeks
- **Total Project Duration:** 14-19 weeks

---

## System Integration Overview

### How the Three Systems Work Together

```
┌─────────────────────────────────────────────────────────────┐
│                    User Flow Diagram                        │
└─────────────────────────────────────────────────────────────┘

    [User Opens App]
           │
           ├─→ [Create Character] → CHARACTERMANCER
           │         │                      │
           │         ├─→ Select Species ────┼─→ COMPENDIUM (races)
           │         ├─→ Select Class ──────┼─→ COMPENDIUM (classes)
           │         ├─→ Select Spells ─────┼─→ COMPENDIUM (spells)
           │         ├─→ Select Equipment ──┼─→ COMPENDIUM (items)
           │         │
           │         └─→ [Finalize Character]
           │                   │
           │                   └─→ PC_SHEET_SYSTEM
           │                             │
           ├─→ [Open Character Sheet] ───┘
           │         │
           │         ├─→ Drag Item ←──────────┤
           │         ├─→ Drag Spell ←─────────┤─→ COMPENDIUM
           │         ├─→ Drag Feat ←──────────┤
           │         │
           │         └─→ [Use Item/Cast Spell]
           │                   │
           └─→ [Browse Compendium] ──→ COMPENDIUM
                     │
                     └─→ Drag to Sheet ──→ PC_SHEET_SYSTEM
```

### Data Flow Between Systems

```
┌──────────────────────────────────────────────────────────────┐
│                   Data Flow Architecture                     │
└──────────────────────────────────────────────────────────────┘

5etools Data Source (D:/Coding/5etools/data/)
       │
       │ Import Scripts
       ↓
public/assets/compendium/data/
       │
       │ compendiumDataLoader.js
       ↓
┌──────────────────┐
│  COMPENDIUM      │←──────────────────┐
│   SYSTEM         │                   │
└──────────────────┘                   │
       │                               │
       │ Browse/Search                 │ Drag Payload
       │                               │
       ↓                               │
┌──────────────────┐            ┌─────┴──────────┐
│ CHARACTERMANCER  │            │  PC SHEET      │
│                  │  Character │   SYSTEM       │
│  Step 3: Species │───Data────→│                │
│  Step 4: BG      │  Output    │  - DropZones   │
│  Step 5: Class   │            │  - Equipment   │
│  Step 6: Equip   │            │  - Spells      │
└──────────────────┘            │  - Features    │
                                └────────────────┘
                                        │
                                        │ State Updates
                                        ↓
                                ┌───────────────┐
                                │  GameContext  │
                                │               │
                                │  playerChars  │
                                └───────────────┘
                                        │
                                        │ Persist
                                        ↓
                                  localStorage
```

### Shared Dependencies

**All Three Systems Depend On:**

| Dependency | Location | Purpose |
|------------|----------|---------|
| [`PlayerCharacter.js`](src/models/PlayerCharacter.js:1) | Core data model | Character structure |
| [`GameContext.jsx`](src/context/GameContext.jsx:1) | State management | Global state & actions |
| `compendiumDataLoader.js` | Data loading | Fetch compendium data |
| [`useDice.js`](src/hooks/useDice.js:1) | Dice rolling | Ability scores, damage |
| [`5etoolsRenderer.jsx`](src/utils/5etoolsRenderer.jsx:1) | Content rendering | Formatted descriptions |

### Integration Points Diagram

```
┌────────────────────────────────────────────────────────────┐
│              Integration Points Matrix                     │
└────────────────────────────────────────────────────────────┘

COMPENDIUM ←→ CHARACTERMANCER
  • Species data → Step 3
  • Background data → Step 4
  • Class data → Step 5
  • Spell data → Step 5 (spellcasters)
  • Equipment data → Step 6

COMPENDIUM ←→ PC_SHEET
  • Drag items → InventoryTab
  • Drag spells → SpellsTab
  • Drag features → FeaturesTab
  • Item data for equipment slots

CHARACTERMANCER ←→ PC_SHEET
  • Character output → Import action
  • Populate all fields
  • Calculate derived stats
  • Set initial inventory/spells

ALL → PLAYERCHARACTER.JS
  • Shared data structure
  • Calculation functions
  • Validation logic

ALL → GAMECONTEXT
  • Dispatch actions
  • Subscribe to state
  • Persist to localStorage
```

---

## Implementation Strategy

### Recommended Implementation Order

**Strategy:** **Bottom-Up Foundation First**

Build the foundation (data model, compendium data) before the UI-heavy systems.

**Rationale:**
1. **Data Model** must be stable before UI depends on it
2. **Compendium Data** needed by both Charactermancer and PC Sheet
3. **PC Sheet Updates** required before Charactermancer can output to them
4. **Charactermancer** is the final integration point

### Implementation Sequence

```
Phase 1: Foundation & Data Model
  ├─→ PlayerCharacter.js enhancements
  ├─→ Migration system
  └─→ Calculation functions

Phase 2: Compendium Data Import
  ├─→ Import scripts
  ├─→ Data structure
  └─→ Data loader utility

Phase 3: Compendium UI (Core)
  ├─→ Basic panel
  ├─→ Category views
  └─→ Search & filters

Phase 4: PC Sheet Updates (Foundation)
  ├─→ Equipment slots
  ├─→ Drop zones
  └─→ Status effects

Phase 5: Compendium ↔ PC Sheet Integration
  ├─→ Drag sources
  ├─→ Drop handlers
  └─→ Stat recalculation

Phase 6: Charactermancer (Core)
  ├─→ Steps 1-5
  ├─→ Validation
  └─→ Calculations

Phase 7: Charactermancer (Complete)
  ├─→ Steps 6-8
  ├─→ Character output
  └─→ PC Sheet integration

Phase 8: Advanced Features
  ├─→ Spell automation
  ├─→ Status effects
  └─→ Polish & UX
```

### Parallel vs. Sequential Tasks

**Can Be Done in Parallel:**
- Compendium UI (Phase 3) + PC Sheet Updates (Phase 4) ← Different developers
- Import scripts + Component scaffolding
- CSS/Styling + Business logic

**Must Be Sequential:**
- Phase 1 → Phase 2 → Everything else (foundation dependency)
- Phase 2 → Phase 3 (data before UI)
- Phase 4 → Phase 5 (drop zones before drag sources)
- Phases 3-5 → Phase 6 (Charactermancer needs both systems)

### Team Structure Recommendations

**Single Developer:**
- Follow sequential phases 1-8
- Estimated: 12-16 weeks

**Team of 2:**
- Developer A: Phases 1, 2, 3, 6, 7
- Developer B: Phases 1, 4, 5, 8
- Estimated: 8-10 weeks

**Team of 3:**
- Developer A (Backend): Phases 1, 2 (data model, import)
- Developer B (Compendium): Phases 3, 5 (compendium UI, drag-drop)
- Developer C (Character): Phases 4, 6, 7 (PC sheet, charactermancer)
- All: Phase 8 (advanced features, polish)
- Estimated: 8-10 weeks

---

## Master Timeline

### Overall Project Duration

**Single Developer:** 14-19 weeks (12-16 dev + 2-3 testing)  
**Team (2-3 developers):** 10-13 weeks (8-10 dev + 2-3 testing)

### Phase Breakdown

| Phase | Duration | Systems Involved | Deliverables |
|-------|----------|------------------|--------------|
| **Phase 1: Foundation** | 1-2 weeks | All | Enhanced data model, migrations |
| **Phase 2: Data Import** | 1-2 weeks | Compendium | Imported 5etools data |
| **Phase 3: Compendium Core** | 2-3 weeks | Compendium | Browsable compendium |
| **Phase 4: PC Sheet Foundation** | 2-3 weeks | PC Sheet | Equipment slots, drop zones |
| **Phase 5: Integration Layer** | 2-3 weeks | Compendium + PC Sheet | Drag-and-drop working |
| **Phase 6: Charactermancer Core** | 3-4 weeks | Charactermancer | Steps 1-5 complete |
| **Phase 7: Charactermancer Complete** | 2-3 weeks | Charactermancer + PC Sheet | Full character creation |
| **Phase 8: Advanced Features** | 3-4 weeks | All | Spell automation, polish |
| **Testing & QA** | 2-3 weeks | All | Production-ready |

### Gantt-Style Timeline (16-week estimate, single developer)

```
Week:  1   2   3   4   5   6   7   8   9  10  11  12  13  14  15  16
       │   │   │   │   │   │   │   │   │   │   │   │   │   │   │   │
P1     ████                                                            Foundation
P2         ████                                                        Data Import
P3             ████████                                                Compendium Core
P4                     ████████                                        PC Sheet Foundation
P5                             ████████                                Integration
P6                                     ████████████                    Charactermancer Core
P7                                                 ████████            Charactermancer Complete
P8                                                         ████████    Advanced Features
Test                                                               ████ Testing & QA
```

### Critical Milestones

| Milestone | Week | Description | Exit Criteria |
|-----------|------|-------------|---------------|
| **M1: Foundation Complete** | 2 | Data model stable | All calculations tested, migrations work |
| **M2: Data Imported** | 4 | 5etools data in VTT | All categories imported, validated |
| **M3: Compendium Browsable** | 7 | UI functional | Can browse/search all categories |
| **M4: Drag-Drop Working** | 10 | Integration layer | Can drag items to sheet, AC updates |
| **M5: Character Creation Works** | 14 | Charactermancer done | Can create character, opens in sheet |
| **M6: MVP Complete** | 16 | Core features done | All basic features working |
| **M7: Production Ready** | 19 | Full system | All features, tested, polished |

---

## Dependency Analysis

### What Must Be Built First?

**Critical Path (Blocking Dependencies):**

```
1. PlayerCharacter.js enhancements
   └─→ Equipment slots, status effects, enhanced items
        │
        ├─→ 2a. Calculation functions
        │    └─→ AC, weapon attacks, encumbrance
        │
        └─→ 2b. Migration utility
             └─→ Backward compatibility

3. 5etools Data Import
   └─→ Scripts to import JSON data
        │
        └─→ 4. Compendium Data Structure
             └─→ Index, categories, items
                  │
                  ├─→ 5a. compendiumDataLoader.js
                  │    └─→ Load/cache data
                  │
                  └─→ 5b. Compendium UI Components
                       └─→ Browse, search, display
                            │
                            ├─→ 6a. PC Sheet Drop Zones
                            │    └─→ Accept dragged items
                            │
                            ├─→ 6b. Compendium Drag Sources
                            │    └─→ Make items draggable
                            │
                            └─→ 7. Charactermancer
                                 └─→ Uses compendium data
                                      │
                                      └─→ 8. Character Output
                                           └─→ Creates PC
```

### What Can Be Built in Parallel?

**Parallel Work Streams:**

| Stream A | Stream B | Stream C |
|----------|----------|----------|
| **Data & Backend** | **Compendium UI** | **PC Sheet UI** |
| PlayerCharacter.js | CompendiumPanel | DropZone component |
| Calculation functions | Category views | EquipmentSlot |
| Migration system | Search & filters | StatusEffectsDisplay |
| Data import scripts | Virtual scrolling | Enhanced tabs |
| compendiumDataLoader | Item popups | Spell casting UI |

**After Foundation (Week 4+):**
- Compendium UI (Stream B) can proceed independently
- PC Sheet UI (Stream C) can proceed independently
- Integration (drag-drop) requires both B and C

### Critical Path Identification

**Critical Path** (longest dependency chain):

```
Foundation (2w) → Data Import (2w) → Compendium UI (3w) → 
  Drag-Drop (3w) → Charactermancer Core (4w) → 
  Charactermancer Complete (3w) → Testing (2w)

Total: 19 weeks (on critical path)
```

**Non-Critical Paths** (can slip without affecting timeline):

- Advanced spell automation (Phase 8)
- Visual polish (Phase 8)
- Template system (Phase 7, optional)
- Status effect automation (Phase 8)

### Blocking Dependencies Table

| Task | Blocks | Reason |
|------|--------|--------|
| **PlayerCharacter.js updates** | Everything | Core data structure |
| **Migration system** | PC Sheet changes | Must not break existing characters |
| **Data import scripts** | Compendium UI | Need data to display |
| **compendiumDataLoader** | Compendium UI, Charactermancer | Data access layer |
| **DropZone component** | Drag-drop integration | Receiving end |
| **Compendium drag sources** | Drag-drop integration | Sending end |
| **PC Sheet drop zones** | Charactermancer integration | Where to send character data |
| **Calculation engine** | Charactermancer | Preview stats |

---

## Data Import Strategy

### Importing from D:\Coding\5etools

**Source Data Location:**
```
D:/Coding/5etools/data/
├── items.json              # All items
├── magicvariants.json      # Magic item variations
├── spells/                 # Spell data by source
├── classes.json            # Player classes
├── races.json              # Player species
├── backgrounds.json        # Character backgrounds
├── feats.json              # Feats
├── actions.json            # Standard actions
├── abilities.json          # Creature abilities
└── optionalfeatures.json   # Class features
```

### Which Data Files Are Needed for Each System

| System | Required Files | Priority |
|--------|----------------|----------|
| **Compendium** | All files | High |
| **Charactermancer** | races.json, classes.json, backgrounds.json, spells/, items.json | Critical |
| **PC Sheet** | items.json, spells/, feats.json, actions.json | High |

### Import Order and Prioritization

**Phase 1 (MVP - Week 2):**
1. `races.json` → Species data
2. `classes.json` → Class data
3. `backgrounds.json` → Background data
4. `spells/spells-phb.json` → Core spells
5. `items.json` → Core items (weapons, armor, gear)

**Phase 2 (Expanded Content - Week 3):**
6. All `spells/spells-*.json` → All spell sources
7. `magicvariants.json` → Magic item variations
8. `feats.json` → Feats
9. `optionalfeatures.json` → Class features

**Phase 3 (Complete - Week 4):**
10. `actions.json` → Standard actions
11. `abilities.json` → Creature abilities
12. `items-base.json` → Base items for variants

### Data Validation and Testing

**Validation Checks:**
1. **Schema Validation**: Ensure all required fields present
2. **Cross-Reference Validation**: Verify referenced data exists
3. **Data Integrity**: Check for duplicates, missing IDs
4. **Format Validation**: Ensure correct data types

---

## Testing Strategy

### Unit Testing Requirements

**Test Coverage Targets:**
- **Calculation Functions:** 100% coverage (critical)
- **Data Model:** 95% coverage
- **UI Components:** 80% coverage
- **Utilities:** 90% coverage

### Integration Testing Between Systems

**Critical Integration Tests:**

| Test Scenario | Systems | Success Criteria |
|---------------|---------|------------------|
| **Drag Item to Inventory** | Compendium + PC Sheet | Item appears in inventory |
| **Equip Armor** | Compendium + PC Sheet | AC recalculates correctly |
| **Drag Spell to Spellbook** | Compendium + PC Sheet | Spell added, slots correct |
| **Character Creation → Sheet** | Charactermancer + PC Sheet | All fields populated |

### Performance Testing

**Performance Benchmarks:**

| Scenario | Target | Measurement |
|----------|--------|-------------|
| **Compendium Load** | < 1s | Time to display items |
| **Virtual Scroll (1000 items)** | 60 FPS | Scroll smoothness |
| **Character Sheet Open** | < 500ms | Time to render |
| **AC Recalculation** | < 50ms | After equipment change |

---

## Risk Assessment & Mitigation

### Technical Risks

| Risk | Probability | Impact | Mitigation Strategy |
|------|-------------|--------|---------------------|
| **Performance degradation with large datasets** | High | High | Virtual scrolling, lazy loading, caching |
| **5etools data structure changes** | Medium | High | Version lock data source, validation layer |
| **Calculation errors** | Medium | Critical | Comprehensive unit tests, peer review |

### Integration Risks

| Risk | Probability | Impact | Mitigation Strategy |
|------|-------------|--------|---------------------|
| **Compendium ↔ PC Sheet mismatch** | Medium | High | Shared schema definitions, integration tests |
| **Charactermancer output incompatible** | Medium | Critical | Match PlayerCharacter.js exactly, tests |
| **State sync issues** | Medium | High | Single source of truth (GameContext) |

### Timeline Risks

| Risk | Probability | Impact | Mitigation Strategy |
|------|-------------|--------|---------------------|
| **Scope creep** | High | High | Strict MVP definition, phase gates |
| **Underestimation of complexity** | High | Medium | 20% buffer built into estimates |
| **Dependency delays** | Medium | High | Parallel work streams, clear contracts |

---

## Success Criteria

### Feature Completeness Checklist

**MVP (Minimum Viable Product) - Must Have:**

- [ ] **Compendium System**
  - [ ] Browse all 12 categories
  - [ ] Search by name
  - [ ] Filter by source book
  - [ ] View item details
  - [ ] Drag items to character sheet

- [ ] **Charactermancer**
  - [ ] Complete 8-step creation flow
  - [ ] Ability score generation (all methods)
  - [ ] Species selection with bonuses
  - [ ] Class selection with features
  - [ ] Equipment selection
  - [ ] Character outputs to sheet

- [ ] **PC Sheet System**
  - [ ] Equipment slots with visual display
  - [ ] Drag-drop acceptance
  - [ ] AC auto-calculation
  - [ ] Spell slot tracking
  - [ ] Status effect display

### Performance Benchmarks

**Must Meet:**
- Compendium load: < 2s
- Character sheet render: < 1s
- Drag-drop response: < 200ms
- 60 FPS scrolling with 1000+ items

### User Experience Goals

**Quantitative Metrics:**
- Character creation completion rate: > 90%
- Average time to create character: < 15 minutes
- Compendium search success: > 95%

---

## Phased Rollout Plan

### Phase 1: Foundation (2 weeks)

**Goals:** Stable data model, backward compatibility ensured

**Deliverables:**
1. Enhanced [`PlayerCharacter.js`](src/models/PlayerCharacter.js:1)
2. Migration utility
3. Enhanced calculation functions
4. Unit tests for all calculations

**Exit Criteria:**
- All tests passing
- Migration script verified
- Documentation updated

---

### Phase 2: Compendium Data Import (2 weeks)

**Goals:** All 5etools data imported and validated

**Deliverables:**
1. Import scripts
2. Data structure in `/public/assets/compendium/data/`
3. `compendiumDataLoader.js` utility
4. Data validation scripts

**Exit Criteria:**
- All categories imported
- Validation passing

---

### Phase 3: Compendium UI Core (3 weeks)

**Goals:** Browsable compendium with search and filters

**Deliverables:**
1. CompendiumPanel component
2. Virtual scrolling implementation
3. Search and filter logic
4. Item detail popups

**Exit Criteria:**
- All categories browsable
- Performance benchmarks met

---

### Phase 4: PC Sheet Foundation (3 weeks)

**Goals:** Equipment slots, drop zones, status effects

**Deliverables:**
1. DropZone, EquipmentSlot, StatusEffectsDisplay components
2. Updated inventory/spells tabs
3. GameContext actions

**Exit Criteria:**
- Equipment slots functional
- Drop zones working

---

### Phase 5: Integration Layer (3 weeks)

**Goals:** Drag from compendium, drop on sheet, stats update

**Deliverables:**
1. Drag sources in CompendiumPanel
2. Drop handlers in PC Sheet
3. Validation matrix
4. Stat recalculation triggers

**Exit Criteria:**
- Drag-drop working for all categories
- AC recalculates on armor equip

---

### Phase 6: Charactermancer Core (4 weeks)

**Goals:** Character creation through class selection

**Deliverables:**
1. CharactermancerModal
2. Steps 1-5 components
3. Validation system
4. Calculation engine

**Exit Criteria:**
- Steps 1-5 complete
- Stats calculate correctly

---

### Phase 7: Charactermancer Complete (3 weeks)

**Goals:** Full character creation flow

**Deliverables:**
1. Steps 6-8 components
2. Character output system
3. PC Sheet integration
4. Template system

**Exit Criteria:**
- Complete 8-step flow works
- Character imports correctly

---

### Phase 8: Advanced Features & Polish (4 weeks)

**Goals:** Spell automation, status effects, UX polish

**Deliverables:**
1. SpellCastingSystem
2. Spell targeting UI
3. Status effect automation
4. Visual polish
5. Documentation

**Exit Criteria:**
- All advanced features working
- Documentation complete

---

## Developer Handoff

### Where to Start

**Day 1 Checklist:**
1. Read this MASTER_IMPLEMENTATION_PLAN.md
2. Read architecture documents in order:
   - [`COMPENDIUM_SYSTEM_ARCHITECTURE.md`](docs/COMPENDIUM_SYSTEM_ARCHITECTURE.md:1)
   - [`PC_SHEET_SYSTEM_UPDATES.md`](docs/PC_SHEET_SYSTEM_UPDATES.md:1)
   - [`CHARACTERMANCER_ARCHITECTURE.md`](docs/CHARACTERMANCER_ARCHITECTURE.md:1)
3. Review existing codebase
4. Set up development environment
5. Create feature branch

### First Tasks to Tackle

**Week 1 (Phase 1 Start):**

1. Add equipment slots to [`PlayerCharacter.js`](src/models/PlayerCharacter.js:442)
2. Enhance `createInventoryItem()`
3. Add `statusEffects` array
4. Update `createDefaultSpellcasting()`
5. Create `characterMigration.js` utility

**Week 2 (Phase 1 Finish):**

6. Implement enhanced `calculateAC()`
7. Implement `calculateWeaponAttackBonus()`
8. Write unit tests
9. Test migration
10. Code review and merge

---

## Future Enhancements

### Features Not in Scope (V2.0+)

1. **Multiclassing Support**
2. **Leveling Up System**
3. **Custom Content Creation**
4. **Cloud Sync**
5. **Advanced Spell Automation**
6. **Party Management**
7. **Character Progression Tracking**

---

## Summary

This master implementation plan provides a comprehensive roadmap for implementing three integrated systems: Compendium, Charactermancer, and PC Sheet Updates. The plan follows a bottom-up approach, building the foundation first before constructing the UI-heavy systems.

**Key Takeaways:**
- **14-19 weeks** total timeline (single developer)
- **8 phases** with clear deliverables
- **Foundation first** approach minimizes rework
- **Integration testing** throughout
- **MVP focused** with clear success criteria

**Critical Success Factors:**
1. Stable data model (Phase 1)
2. Quality data import (Phase 2)
3. Solid integration layer (Phase 5)
4. Comprehensive testing
5. Scope discipline

**Next Action:** Begin Phase 1 - Foundation development.

---

**Document Control:**
- **Version:** 1.0
- **Author:** Roo (Architect Mode)
- **Last Updated:** 2025-11-09
- **Status:** Ready for Implementation
