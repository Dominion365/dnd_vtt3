# Bestiary Character Sheet Redesign Specification

## Executive Summary

This document specifies the redesign of the bestiary character sheet to match the traditional D&D 5e stat block format, as exemplified by the Ancient Blue Dragon stat block. The redesign consolidates information into a single-page, vertically-scrolling layout that prioritizes readability and follows the standard Monster Manual presentation.

---

## Current State Analysis

### Existing Structure
- **Window**: [`CharacterSheetWindow.jsx`](../src/components/CharacterSheet/CharacterSheetWindow.jsx:1) - Draggable window container
- **Header**: [`SheetHeader.jsx`](../src/components/CharacterSheet/SheetHeader.jsx:1) - Portrait, name, type, CR display
- **Combat Page**: [`CombatPage.jsx`](../src/components/CharacterSheet/CombatPage.jsx:1) - Interactive HP, conditions, ability scores
- **Lore Page**: [`LorePage.jsx`](../src/components/CharacterSheet/LorePage.jsx:1) - Traits, actions, legendary actions
- **Data Parser**: [`monsterDataParser.js`](../src/utils/monsterDataParser.js:1) - 5etools format parser

### Current Tab Structure
1. **Combat Tab**: HP tracking, conditions, ability scores, skills, saves
2. **Lore Tab**: Traits, spellcasting, actions, reactions, legendary actions

---

## Design Objectives

1. **Match Traditional Format**: Replicate the classic D&D 5e stat block layout
2. **Single-Page Design**: Remove tabs in favor of vertical scrolling stat block
3. **Prioritize Information**: Place most-used stats at the top
4. **Maintain Interactivity**: Keep HP tracking, dice rolling, and condition management
5. **Preserve Fablecraft Theme**: Maintain existing visual style and animations

---

## Proposed Layout Structure

### Two-Page Design (FINAL)

**Page 1**: Complete stat block with integrated combat tracking
**Page 2**: Hero image + lore/description text

```
┌─────────────────────────────────────────────┐
│ HEADER (Fixed/Draggable)                    │
│ • Token Image (small, left)                 │
│ • Name, Type/Alignment, CR                  │
│ • Window Controls (minimize, maximize, etc) │
├─────────────────────────────────────────────┤
│ SCROLLABLE CONTENT - PAGE 1                 │
│                                             │
│ ┌─────────────────────────────────────────┐│
│ │ COMPLETE STAT BLOCK + COMBAT TRACKING  ││
│ │                                         ││
│ │ Source: [Book] p. [Page]               ││
│ │ [Size] [Type] ([Subtype]), [Alignment] ││
│ │                                         ││
│ │ ┌─────────────────────────────────────┐││
│ │ │ HORIZONTAL STATS TABLE              │││
│ │ │ AC | Init | HP  | Speed | CR       │││
│ │ │ 19 |  +3  | 481 | 40/80 | 23       │││
│ │ └─────────────────────────────────────┘││
│ │                                         ││
│ │ ┌─────────────────────────────────────┐││
│ │ │ ABILITY SCORES (2x3 Grid)           │││
│ │ │ STR    DEX    CON                   │││
│ │ │ 29(+9) 10(+0) 27(+8)               │││
│ │ │ +16    +7     +15                   │││
│ │ │                                     │││
│ │ │ INT    WIS    CHA                   │││
│ │ │ 18(+4) 17(+3) 21(+5)               │││
│ │ │ +11    +10    +12                   │││
│ │ └─────────────────────────────────────┘││
│ │                                         ││
│ │ Skills: Perception +17, Stealth +7     ││
│ │ Damage Resistances: [list]             ││
│ │ Damage Immunities: lightning           ││
│ │ Condition Immunities: [list]           ││
│ │ Senses: blindsight 60ft, darkvision 120││
│ │ Languages: Common, Draconic            ││
│ │                                         ││
│ │ ──────────────────────────────────────  ││
│ │                                         ││
│ │ TRAITS (Collapsible)                   ││
│ │ ▼ Legendary Resistance (3/Day)         ││
│ │   [Description text...]                ││
│ │                                         ││
│ │ ACTIONS (Collapsible)                  ││
│ │ ▼ Multiattack                          ││
│ │   [Description with dice rolls...]     ││
│ │ ▼ Bite                                 ││
│ │   [Attack: +16 | Damage: 2d10+9]      ││
│ │                                         ││
│ │ LEGENDARY ACTIONS (Collapsible)        ││
│ │ ▼ Can take 3 legendary actions...     ││
│ │                                         ││
│ │ REGIONAL EFFECTS (Collapsible)         ││
│ │ ▼ The region containing...            ││
│ │                                         ││
│ │ ──────────────────────────────────────  ││
│ │                                         ││
│ │ COMBAT TRACKING                        ││
│ │ ┌─────────────────────────────────────┐││
│ │ │ HP BAR (with temp HP display)       │││
│ │ │ [###########        ] 250/481       │││
│ │ │ Temp HP: +20                        │││
│ │ └─────────────────────────────────────┘││
│ │                                         ││
│ │ HP Controls: [-10][-5][-1][input]      ││
│ │             [Damage][Heal]             ││
│ │                                         ││
│ │ ┌─────────────────────────────────────┐││
│ │ │ CONDITIONS                          │││
│ │ │ [Blinded][Charmed][Frightened]...   │││
│ │ └─────────────────────────────────────┘││
│ │                                         ││
│ │ Death Saves (if HP = 0)                ││
│ │ Successes: ☐ ☐ ☐                      ││
│ │ Failures:  ☐ ☐ ☐                      ││
│ │                                         ││
│ │ Exhaustion Level: 0 [-][+]             ││
│ └─────────────────────────────────────────┘││
│                                             │
│ [Scroll indicator: More content below ↓]   │
│                                             │
│ ┌─────────────────────────────────────────┐│
│ │ PAGE 2 - LORE & DESCRIPTION            ││
│ │                                         ││
│ │ ┌─────────────────────────────────────┐││
│ │ │                                     │││
│ │ │   [HERO IMAGE - LARGE]              │││
│ │ │                                     │││
│ │ │   (Full-width portrait/art)         │││
│ │ │                                     │││
│ │ └─────────────────────────────────────┘││
│ │                                         ││
│ │ ┌─────────────────────────────────────┐││
│ │ │ CREATURE LORE & DESCRIPTION         │││
│ │ │                                     │││
│ │ │ Ancient blue dragons are among the  │││
│ │ │ most formidable creatures in the    │││
│ │ │ world. Arrogant tyrants that see    │││
│ │ │ themselves as rightful rulers...    │││
│ │ │                                     │││
│ │ │ [Fluff text from 5etools data]      │││
│ │ │                                     │││
│ │ └─────────────────────────────────────┘││
│ │                                         ││
│ └─────────────────────────────────────────┘││
└─────────────────────────────────────────────┘
```

---

## Component Hierarchy

### Primary Components

```
CharacterSheetWindow (container)
├── SheetHeader (refactored)
│   ├── TokenImage (small, 40x40px)
│   ├── TitleBlock
│   │   ├── Name
│   │   ├── SourceInfo (book + page)
│   │   └── TypeString (size/type/alignment)
│   └── WindowControls
│
└── CharacterSheetContent (single scrollable)
    ├── Page1 - Complete Stat Block + Combat
    │   ├── StatBlockSection (new component)
    │   │   ├── StatBlockHeader
    │   │   │   ├── SourceLine
    │   │   │   └── TypeLine
    │   │   ├── HorizontalStatsTable (new component)
    │   │   │   ├── ACDisplay
    │   │   │   ├── InitDisplay
    │   │   │   ├── HPDisplay
    │   │   │   ├── SpeedDisplay
    │   │   │   └── CRDisplay
    │   │   ├── AbilityScoresGrid (refactored)
    │   │   │   └── AbilityScore (with saves displayed below modifier)
    │   │   ├── InlineStatRow (reusable)
    │   │   │   ├── Skills (filtered to proficient only)
    │   │   │   ├── DamageResistances
    │   │   │   ├── DamageImmunities
    │   │   │   ├── DamageVulnerabilities
    │   │   │   ├── ConditionImmunities
    │   │   │   ├── Senses
    │   │   │   └── Languages
    │   │   ├── CollapsibleSection (Traits)
    │   │   ├── CollapsibleSection (Actions)
    │   │   ├── CollapsibleSection (Reactions)
    │   │   ├── CollapsibleSection (Bonus Actions)
    │   │   ├── CollapsibleSection (Legendary Actions)
    │   │   └── CollapsibleSection (Regional Effects)
    │   │
    │   └── CombatTrackingSection (integrated on page 1)
    │       ├── HPTracking (existing)
    │       ├── ConditionTracker (existing)
    │       ├── DeathSaves (existing)
    │       └── ExhaustionTracker (existing)
    │
    └── Page2 - Lore & Hero Image (new component)
        ├── HeroImage (full-width, large)
        └── LoreDescription (fluff text from 5etools)
```

---

## Detailed Component Specifications

### 1. SheetHeader (Refactored)

**Location**: [`src/components/CharacterSheet/SheetHeader.jsx`](../src/components/CharacterSheet/SheetHeader.jsx:1)

**Changes**:
- Display token image (40x40px) instead of portrait
- Add source book and page number below name
- Adjust type string to match stat block format

**Props**:
```javascript
{
  template: EntityTemplate,
  instance: EntityInstance,
  displayName: string,
  onClose: function,
  onMinimize: function,
  onMaximize: function,
  onPin: function,
  isMaximized: boolean,
  isPinned: boolean
}
```

**Layout**:
```
[Token] [Name              ] [─][□][📌][✕]
        [Source: MM p. 123 ]
        [Huge dragon, LE   ]
```

### 2. HorizontalStatsTable (New Component)

**File**: `src/components/CharacterSheet/HorizontalStatsTable.jsx`

**Purpose**: Display the five core stats in a horizontal table format

**Structure**:
```jsx
<div className="horizontal-stats-table">
  <div className="stat-cell">
    <div className="stat-label">Armor Class</div>
    <div className="stat-value">19 (natural armor)</div>
  </div>
  <div className="stat-cell">
    <div className="stat-label">Initiative</div>
    <div className="stat-value">+0</div>
  </div>
  <div className="stat-cell">
    <div className="stat-label">Hit Points</div>
    <div className="stat-value">481 (26d20 + 208)</div>
  </div>
  <div className="stat-cell">
    <div className="stat-label">Speed</div>
    <div className="stat-value">40 ft., fly 80 ft.</div>
  </div>
  <div className="stat-cell">
    <div className="stat-label">Challenge</div>
    <div className="stat-value">23 (50,000 XP)</div>
  </div>
</div>
```

**Data Transformations**:
- **AC**: From `template.ac.value` + `template.ac.source`
- **Initiative**: Calculate from DEX modifier: `template.abilityScores.dex.modifier`
- **HP**: From `instance.currentHP` / `instance.maxHP` + `template.hp.formula`
- **Speed**: Format from `template.speed` object (walk, fly, swim, etc.)
- **CR**: From `template.cr` with XP lookup

**Styling**:
```css
.horizontal-stats-table {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  padding: 12px;
  background: rgba(20, 20, 30, 0.6);
  border: 1px solid rgba(218, 165, 32, 0.3);
  border-radius: 8px;
  margin-bottom: 16px;
}

.stat-cell {
  text-align: center;
  border-right: 1px solid rgba(218, 165, 32, 0.2);
}

.stat-cell:last-child {
  border-right: none;
}

.stat-label {
  font-family: 'Cinzel', serif;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: rgba(218, 165, 32, 0.7);
  margin-bottom: 4px;
}

.stat-value {
  font-family: 'Crimson Text', serif;
  font-size: 16px;
  font-weight: 700;
  color: rgba(230, 230, 240, 0.95);
}
```

### 3. AbilityScoresGrid (Refactored)

**Location**: Currently in [`CombatPage.jsx`](../src/components/CharacterSheet/CombatPage.jsx:460)

**Changes**:
- Display in 2x3 grid (STR/DEX/CON top row, INT/WIS/CHA bottom row)
- Show ability score, modifier, and save bonus
- Add visual indicator for proficient saves
- Keep roll buttons for checks and saves

**New Layout**:
```
┌──────────┬──────────┬──────────┐
│   STR    │   DEX    │   CON    │
│ 29 (+9)  │ 10 (+0)  │ 27 (+8)  │
│ Save +16 │ Save +7  │ Save +15 │
│  [🎲][S] │  [🎲][S] │  [🎲][S] │
└──────────┴──────────┴──────────┘
┌──────────┬──────────┬──────────┐
│   INT    │   WIS    │   CHA    │
│ 18 (+4)  │ 17 (+3)  │ 21 (+5)  │
│ Save +11 │ Save +10 │ Save +12 │
│  [🎲][S] │  [🎲][S] │  [🎲][S] │
└──────────┴──────────┴──────────┘
```

**CSS**:
```css
.ability-scores-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 16px 0;
}

.ability-score-card {
  background: rgba(20, 20, 30, 0.6);
  border: 1px solid rgba(218, 165, 32, 0.2);
  border-radius: 6px;
  padding: 12px;
  text-align: center;
}

.ability-score-card.proficient-save {
  border-color: rgba(100, 200, 255, 0.5);
  background: rgba(100, 200, 255, 0.05);
}
```

### 4. InlineStatRow (New Component)

**File**: `src/components/CharacterSheet/InlineStatRow.jsx`

**Purpose**: Display inline stat rows matching traditional stat block format

**Usage**:
```jsx
<InlineStatRow 
  label="Saving Throws" 
  value="Dex +7, Con +15, Wis +10, Cha +12" 
/>

<InlineStatRow 
  label="Skills" 
  value="Perception +17, Stealth +7" 
/>

<InlineStatRow 
  label="Damage Immunities" 
  value="lightning" 
/>
```

**Structure**:
```jsx
<div className="inline-stat-row">
  <span className="inline-stat-label">{label}</span>
  <span className="inline-stat-value">{value}</span>
</div>
```

**Styling**:
```css
.inline-stat-row {
  display: flex;
  gap: 8px;
  padding: 6px 12px;
  font-family: 'Crimson Text', serif;
  font-size: 14px;
  line-height: 1.6;
}

.inline-stat-label {
  font-weight: 700;
  color: rgba(218, 165, 32, 0.9);
  min-width: 140px;
}

.inline-stat-label::after {
  content: ':';
}

.inline-stat-value {
  color: rgba(220, 220, 230, 0.9);
  flex: 1;
}
```

### 5. StatBlockPage (New Component)

**File**: `src/components/CharacterSheet/StatBlockPage.jsx`

**Purpose**: Main stat block content following traditional format

**Structure**:
```jsx
const StatBlockPage = ({ template, instance, instanceId }) => {
  return (
    <div className="stat-block-page">
      {/* Source and Type Header */}
      <div className="stat-block-header">
        <div className="source-line">
          Source: {template.source}{template.page && `, p. ${template.page}`}
        </div>
        <div className="type-line">
          {getSizeString()} {getTypeString()}, {getAlignmentString()}
        </div>
      </div>
      
      <div className="stat-block-divider"></div>
      
      {/* Horizontal Stats */}
      <HorizontalStatsTable template={template} instance={instance} />
      
      <div className="stat-block-divider"></div>
      
      {/* Ability Scores */}
      <AbilityScoresGrid template={template} instance={instance} instanceId={instanceId} />
      
      <div className="stat-block-divider"></div>
      
      {/* Inline Stats */}
      {renderSavingThrows()}
      {renderSkills()}
      {renderDamageResistances()}
      {renderDamageImmunities()}
      {renderDamageVulnerabilities()}
      {renderConditionImmunities()}
      {renderSenses()}
      {renderLanguages()}
      
      <div className="stat-block-divider"></div>
      
      {/* Traits */}
      <CollapsibleSection title="Traits" icon="✨" defaultOpen={true}>
        {renderEntries(template.traits)}
      </CollapsibleSection>
      
      {/* Actions */}
      <CollapsibleSection title="Actions" icon="⚔️" defaultOpen={true}>
        {renderEntries(template.actions)}
      </CollapsibleSection>
      
      {/* Reactions */}
      {template.reactions && (
        <CollapsibleSection title="Reactions" icon="🛡️" defaultOpen={false}>
          {renderEntries(template.reactions)}
        </CollapsibleSection>
      )}
      
      {/* Legendary Actions */}
      {template.legendaryActions && (
        <CollapsibleSection title="Legendary Actions" icon="👑" defaultOpen={false}>
          {renderEntries(template.legendaryActions)}
        </CollapsibleSection>
      )}
      
      {/* Regional Effects */}
      {template.legendaryGroup && (
        <CollapsibleSection title="Regional Effects" icon="🌍" defaultOpen={false}>
          {renderRegionalEffects()}
        </CollapsibleSection>
      )}
    </div>
  );
};
```

### 6. CombatTrackerPage (Refactored)

**Location**: Refactored from [`CombatPage.jsx`](../src/components/CharacterSheet/CombatPage.jsx:1)

**New Structure**:
```jsx
const CombatTrackerPage = ({ template, instance, instanceId }) => {
  return (
    <div className="combat-tracker-page">
      {/* Large Hero Image */}
      <div className="hero-image-container">
        <img src={getHeroImagePath()} alt={template.name} />
      </div>
      
      {/* HP Tracking (existing component) */}
      <HPBar instance={instance} instanceId={instanceId} />
      
      {/* Conditions (existing component) */}
      <ConditionTracker instance={instance} instanceId={instanceId} />
      
      {/* Death Saves (existing component) */}
      {instance.currentHP === 0 && (
        <DeathSaves instance={instance} instanceId={instanceId} />
      )}
      
      {/* Exhaustion (existing component) */}
      <ExhaustionTracker instance={instance} instanceId={instanceId} />
    </div>
  );
};
```

---

## Data Transformation Requirements

### 1. Initiative Calculation

**Source**: DEX modifier from `template.abilityScores.dex.modifier`

```javascript
function calculateInitiative(template) {
  return template.abilityScores.dex.modifier;
}
```

### 2. Skills Filtering

**Requirement**: Show only proficient skills (those with bonuses in `template.skills`)

```javascript
function getProficientSkills(template) {
  const proficientSkills = [];
  
  Object.entries(template.skills).forEach(([skillName, bonus]) => {
    proficientSkills.push({
      name: capitalizeSkillName(skillName),
      bonus: bonus
    });
  });
  
  return proficientSkills.sort((a, b) => a.name.localeCompare(b.name));
}

// Format: "Perception +17, Stealth +7"
function formatSkillsString(template) {
  const skills = getProficientSkills(template);
  return skills.map(s => `${s.name} ${formatModifier(s.bonus)}`).join(', ');
}
```

### 3. Saving Throws Display

**Requirement**: Show only proficient saves

```javascript
function formatSavesString(template) {
  const saves = [];
  
  Object.entries(template.saves).forEach(([ability, bonus]) => {
    saves.push(`${ability.toUpperCase()} ${formatModifier(bonus)}`);
  });
  
  return saves.join(', ');
}
```

### 4. Regional Effects Parsing

**Source**: `template.legendaryGroup` field (if present)

```javascript
function hasRegionalEffects(template) {
  return template.legendaryGroup && template.legendaryGroup.name;
}

function getRegionalEffectsDescription(template) {
  // Note: Regional effects are typically stored in a separate lookup table
  // This requires integration with the legendaryGroups data from 5etools
  // For now, display placeholder or load from external source
  return `The region containing a legendary ${template.name}'s lair is warped by its presence...`;
}
```

### 5. Image Path Resolution

**Token Image**: Small icon for header
```javascript
function getTokenImagePath(template) {
  const source = template.source.toLowerCase();
  const name = template.name.replace(/\s+/g, '');
  return `assets/monsters/images/${source}/tokens/${name}.webp`;
}
```

**Hero Image**: Large portrait for combat page
```javascript
function getHeroImagePath(template) {
  const source = template.source.toLowerCase();
  const name = template.name.replace(/\s+/g, '');
  return `assets/monsters/images/${source}/art/${name}.webp`;
}
```

---

## CSS Styling Specifications

### Color Scheme

Following existing Fablecraft theme from [`CharacterSheetWindow.css`](../src/components/CharacterSheet/CharacterSheetWindow.css:358):
- **Primary Gold**: `rgba(218, 165, 32, 0.9)` - Headers, borders, highlights
- **Dark Background**: `rgba(10, 10, 20, 0.6)` - Content background
- **Medium Background**: `rgba(20, 20, 30, 0.6)` - Stat blocks
- **Text Primary**: `rgba(220, 220, 230, 0.9)` - Main text
- **Text Secondary**: `rgba(200, 200, 220, 0.8)` - Subtitle text

### Typography

- **Headers**: `'Cinzel', serif` - Section titles, labels
- **Body**: `'Crimson Text', serif` - Descriptions, values
- **Monospace**: `'Courier New', monospace` - Dice notation, modifiers

### Key CSS Classes

```css
/* Stat Block Dividers */
.stat-block-divider {
  height: 1px;
  background: linear-gradient(
    90deg, 
    transparent, 
    rgba(218, 165, 32, 0.5), 
    transparent
  );
  margin: 12px 0;
}

/* Source/Type Header */
.stat-block-header {
  padding: 12px;
  text-align: center;
}

.source-line {
  font-family: 'Crimson Text', serif;
  font-size: 11px;
  color: rgba(200, 200, 220, 0.7);
  font-style: italic;
}

.type-line {
  font-family: 'Crimson Text', serif;
  font-size: 14px;
  color: rgba(218, 165, 32, 0.8);
  font-style: italic;
  margin-top: 4px;
}

/* Responsive Grid Breakpoints */
@media (max-width: 600px) {
  .horizontal-stats-table {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .ability-scores-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
```

---

## Edge Cases and Special Handling

### 1. Missing Data Fields

**AC Source**: Display just value if source is empty
```javascript
const acDisplay = template.ac.source 
  ? `${template.ac.value} (${template.ac.source})`
  : template.ac.value;
```

**No Legendary Actions**: Hide section entirely
```javascript
{template.legendaryActions && template.legendaryActions.length > 0 && (
  <CollapsibleSection title="Legendary Actions">
    ...
  </CollapsibleSection>
)}
```

**No Regional Effects**: Check for `legendaryGroup` presence
```javascript
{template.legendaryGroup && (
  <CollapsibleSection title="Regional Effects">
    ...
  </CollapsibleSection>
)}
```

### 2. Long Skill Lists

If more than 6 proficient skills, consider two-column layout:
```css
.skills-inline.many-skills {
  display: grid;
  grid-template-columns: 1fr 1fr;
}
```

### 3. Spellcasting

Display as a trait/action depending on format:
```javascript
{template.spellcasting && template.spellcasting.length > 0 && (
  <CollapsibleSection title="Spellcasting" icon="🔮" defaultOpen={true}>
    {renderEntries(template.spellcasting)}
  </CollapsibleSection>
)}
```

### 4. NPCs vs Monsters

**NPCs** (marked with `isNpc: true`):
- May have equipment lists
- Different language handling
- Potential class features

Conditionally show equipment section:
```javascript
{template.isNpc && template.equipment && (
  <InlineStatRow label="Equipment" value={formatEquipment(template.equipment)} />
)}
```

### 5. Fractional CR Display

Format fractions properly:
```javascript
function formatCR(cr) {
  const crNum = parseCR(cr);
  if (crNum === 0.125) return '1/8';
  if (crNum === 0.25) return '1/4';
  if (crNum === 0.5) return '1/2';
  return crNum.toString();
}
```

---

## Implementation Strategy

### Phase 1: Component Creation (2-3 hours)
1. Create `HorizontalStatsTable.jsx`
2. Create `InlineStatRow.jsx`
3. Create `StatBlockSection.jsx` (contains stat block content)
4. Refactor `LorePage.jsx` for hero image + lore display
5. Create `CombatTrackingSection.jsx` by extracting from `CombatPage.jsx`

### Phase 2: Data Layer (1-2 hours)
1. Implement fluff data loading utility
2. Add image path resolution functions
3. Create rendering functions for fluff entries
4. Add error handling for missing images/data

### Phase 3: Header Refactor (1 hour)
1. Update `SheetHeader.jsx` to show token image
2. Add source book and page display
3. Adjust styling for condensed header

### Phase 4: Layout Integration (2 hours)
1. Update `CharacterSheetWindow.jsx` to use new two-page layout
2. Remove tab navigation
3. Implement single scrollable content area with Page 1 + Page 2
4. Wire up all data transformations
5. Add scroll indicator between pages

### Phase 5: Styling & Polish (2-3 hours)
1. Apply stat block CSS styling
2. Style hero image container and lore section
3. Ensure dividers render correctly
4. Test responsive behavior
5. Add transition animations
6. Add loading states for images

### Phase 6: Testing & Edge Cases (1-2 hours)
1. Test with various monster types (legendary, spellcasters, NPCs)
2. Verify all data fields display correctly
3. Test missing/optional fields (no fluff, no images)
4. Verify dice rolling still works
5. Check image loading (token, hero, fallbacks)
6. Test with creatures that have no lore data

**Total Estimated Time**: 9-13 hours

---

## Acceptance Criteria

### Page 1 - Complete Stat Block + Combat
- [ ] Header displays token image, name, source, type, and CR
- [ ] Horizontal stats table shows AC, Init, HP, Speed, CR
- [ ] Ability scores displayed in 2x3 grid with modifiers and saves
- [ ] Only proficient skills displayed in inline format
- [ ] Damage resistances/immunities/vulnerabilities shown inline
- [ ] Condition immunities displayed inline
- [ ] Senses displayed inline (including passive Perception)
- [ ] Languages displayed inline
- [ ] Traits section is collapsible and renders 5etools entries
- [ ] Actions section is collapsible with clickable dice rolls
- [ ] Legendary actions section shown only when present
- [ ] Regional effects section shown only when present
- [ ] Combat tracking integrated at bottom of page 1
- [ ] HP bar, conditions, death saves, exhaustion all functional
- [ ] Smooth scrolling between stat block and combat tracking

### Page 2 - Lore & Hero Image
- [ ] Hero image displays full-width when available
- [ ] Hero image has proper fallback placeholder when missing
- [ ] Lore/fluff text loads from fluff.json data
- [ ] Lore content renders with proper formatting
- [ ] Subsections within lore display correctly
- [ ] Graceful handling when no lore data exists
- [ ] Image loading errors handled without breaking layout

### General Requirements
- [ ] All interactive features (HP, conditions, dice) still functional
- [ ] Layout matches traditional D&D 5e stat block format
- [ ] Single scrollable page with clear visual separation
- [ ] Responsive design works on different window sizes
- [ ] Fablecraft theme maintained throughout
- [ ] Performance acceptable with large stat blocks

---

## Future Enhancements (Post-Implementation)

1. **Lair Actions**: Add dedicated section if present in data
2. **Mythic Traits**: Support for Mythic Odysseys content
3. **Variant Rules**: Display variant stat blocks or optional features
4. **Comparison View**: Side-by-side stat comparison for multiple creatures
5. **Print Mode**: CSS media query for printer-friendly layout
6. **Export**: Export stat block as image or PDF
7. **Custom Stat Blocks**: Allow DM to create custom entries
8. **Environment Effects**: Show appropriate environmental modifiers

---

## References

- **5etools Format**: https://github.com/5etools-mirror-1/5etools-mirror-1.github.io
- **SRD 5.1**: https://dnd.wizards.com/resources/systems-reference-document
- **Monster Manual Format**: D&D 5e Monster Manual stat block layout
- **Current Implementation**: [`src/components/CharacterSheet/`](../src/components/CharacterSheet/)

---

## Approval Checklist

Before proceeding to implementation, confirm:

- [ ] Layout design approved by stakeholders
- [ ] Component hierarchy is clear and logical
- [ ] Data transformation requirements are feasible
- [ ] Styling maintains Fablecraft theme consistency
- [ ] Edge cases are adequately addressed
- [ ] Implementation timeline is acceptable
- [ ] Acceptance criteria are comprehensive

---

**Document Version**: 1.0  
**Last Updated**: 2025-11-01  
**Author**: Roo (Architect Mode)  
**Status**: Ready for Review