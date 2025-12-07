# Enhanced Player Character Sheet Architecture

## Executive Summary

This document outlines the architectural design for an enhanced D&D 5e Player Character Sheet that transforms the user experience through an intelligent **Edit Mode toggle system**. The design shifts the character sheet from a static form to a dynamic, context-aware interface that adapts to player needs.

**Core Innovation**: A single toggle button that switches between **Play Mode** (automated, read-only display with calculated values) and **Edit Mode** (manual override capability for direct value editing).

**Key Benefits**:
- Eliminates visual clutter by hiding edit controls until needed
- Automates complex calculations (ability scores, proficiency bonuses, spell save DCs)
- Provides transparent bonus tracking with visual indicators
- Maintains player agency for manual overrides when house rules apply
- Delivers a polished, glass-morphism aesthetic inspired by the monster sheet design

---

## Core Principles

### 1. **Smart Edit Mode**
- Default to Play Mode: clean, automated interface
- Edit Mode unlocks manual override capabilities
- Component-level awareness: each stat knows its edit state
- Persistent preferences: remember user's last mode choice

### 2. **Automated Everything**
- Zero manual math required in Play Mode
- Centralized calculation engine tracks all bonuses
- Real-time updates when base values change
- Intelligent dependency resolution (e.g., Constitution → HP → Max HP)

### 3. **Visual Clarity**
- Badge system shows bonus breakdowns (+2 DEX, +2 Prof)
- Color-coded indicators (green = bonus, red = penalty, blue = override)
- Tooltips explain calculations on hover
- Glass-morphism styling reduces visual weight

### 4. **Player Agency**
- Edit Mode allows manual value overrides
- System remembers which values are manually set
- Option to "reset to calculated" for any overridden value
- Support for house rules and homebrew mechanics

### 5. **Zero Clutter**
- Edit controls hidden by default
- Contextual UI: only show relevant elements
- Collapsible sections for advanced features
- Progressive disclosure of complexity

---

## System Architecture

### 3.1 Edit Mode System

#### Toggle Button Component
```jsx
// File: src/components/CharacterSheet/EditModeToggle.jsx
import React from 'react';
import { Edit2, Eye } from 'lucide-react';

export default function EditModeToggle({ editMode, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`edit-mode-toggle ${editMode ? 'active' : ''}`}
      title={editMode ? 'Switch to Play Mode' : 'Switch to Edit Mode'}
    >
      {editMode ? <Edit2 size={18} /> : <Eye size={18} />}
      <span>{editMode ? 'Edit Mode' : 'Play Mode'}</span>
    </button>
  );
}
```

#### State Management Pattern
```javascript
// File: src/contexts/CharacterSheetContext.jsx
const [editMode, setEditMode] = useState(false);
const [manualOverrides, setManualOverrides] = useState({});

const toggleEditMode = () => {
  setEditMode(prev => !prev);
  localStorage.setItem('pcsheet_editMode', !editMode);
};

// Track which values are manually set
const setManualValue = (field, value) => {
  setManualOverrides(prev => ({
    ...prev,
    [field]: { value, timestamp: Date.now() }
  }));
};

const clearManualValue = (field) => {
  setManualOverrides(prev => {
    const updated = { ...prev };
    delete updated[field];
    return updated;
  });
};
```

#### Component-Level Implementation
Each editable component follows this pattern:

```jsx
// Example: AbilityScoreDisplay component
function AbilityScoreDisplay({ ability, editMode, calculated, manual }) {
  const displayValue = manual ?? calculated;
  const isOverridden = manual !== null;

  return (
    <div className="ability-score-container">
      {editMode ? (
        <input
          type="number"
          value={displayValue}
          onChange={(e) => onManualSet(ability, e.target.value)}
          className={isOverridden ? 'manual-override' : ''}
        />
      ) : (
        <div className="ability-score-display">
          {displayValue}
          {isOverridden && <OverrideBadge />}
        </div>
      )}
      {calculated !== displayValue && (
        <button onClick={() => onResetToCalculated(ability)}>
          Reset to {calculated}
        </button>
      )}
    </div>
  );
}
```

---

### 3.2 Automated Calculation Engine

#### Centralized Calculator
```javascript
// File: src/utils/characterCalculations.js (ENHANCED)

export class CharacterCalculator {
  constructor(characterData) {
    this.data = characterData;
    this.bonusTracker = new BonusTracker();
  }

  // Core ability score calculation
  calculateAbilityScore(ability) {
    let base = this.data.baseAbilityScores[ability] || 10;
    
    // Track each bonus source
    this.bonusTracker.clear(ability);
    
    // Racial bonuses
    const racialBonus = this.getRacialBonus(ability);
    if (racialBonus) {
      this.bonusTracker.add(ability, 'race', racialBonus, this.data.race.name);
    }
    
    // Feat bonuses
    const featBonuses = this.getFeatBonuses(ability);
    featBonuses.forEach(({ source, value }) => {
      this.bonusTracker.add(ability, 'feat', value, source);
    });
    
    // Item bonuses (e.g., Gauntlets of Ogre Power)
    const itemBonuses = this.getItemBonuses(ability);
    itemBonuses.forEach(({ source, value }) => {
      this.bonusTracker.add(ability, 'item', value, source);
    });
    
    return this.bonusTracker.getTotal(ability);
  }

  // Proficiency bonus (level-based)
  getProficiencyBonus() {
    const level = this.getTotalLevel();
    return Math.floor((level - 1) / 4) + 2;
  }

  // Spell save DC calculation
  getSpellSaveDC(castingAbility) {
    const abilityMod = this.getAbilityModifier(castingAbility);
    const profBonus = this.getProficiencyBonus();
    
    this.bonusTracker.clear('spellSaveDC');
    this.bonusTracker.add('spellSaveDC', 'base', 8, 'Base DC');
    this.bonusTracker.add('spellSaveDC', 'ability', abilityMod, castingAbility);
    this.bonusTracker.add('spellSaveDC', 'proficiency', profBonus, 'Proficiency');
    
    return this.bonusTracker.getTotal('spellSaveDC');
  }

  // AC calculation with bonus tracking
  calculateArmorClass() {
    let baseAC = 10;
    this.bonusTracker.clear('ac');
    
    const armor = this.data.equipment.armor;
    if (armor) {
      baseAC = armor.ac;
      this.bonusTracker.add('ac', 'armor', armor.ac - 10, armor.name);
      
      // Add DEX modifier if armor allows
      if (armor.maxDexBonus === null || armor.maxDexBonus > 0) {
        const dexMod = this.getAbilityModifier('dexterity');
        const appliedDex = armor.maxDexBonus 
          ? Math.min(dexMod, armor.maxDexBonus)
          : dexMod;
        this.bonusTracker.add('ac', 'ability', appliedDex, 'Dexterity');
      }
    } else {
      // Unarmored: 10 + DEX
      const dexMod = this.getAbilityModifier('dexterity');
      this.bonusTracker.add('ac', 'ability', dexMod, 'Dexterity');
    }
    
    // Shield bonus
    const shield = this.data.equipment.shield;
    if (shield) {
      this.bonusTracker.add('ac', 'shield', shield.acBonus, shield.name);
    }
    
    return this.bonusTracker.getTotal('ac');
  }
}

// Bonus tracking system
class BonusTracker {
  constructor() {
    this.bonuses = {};
  }

  add(field, type, value, source) {
    if (!this.bonuses[field]) {
      this.bonuses[field] = [];
    }
    this.bonuses[field].push({ type, value, source });
  }

  getTotal(field) {
    if (!this.bonuses[field]) return 0;
    return this.bonuses[field].reduce((sum, bonus) => sum + bonus.value, 0);
  }

  getBonuses(field) {
    return this.bonuses[field] || [];
  }

  clear(field) {
    this.bonuses[field] = [];
  }
}
```

---

### 3.3 Visual Bonus Indicators

#### Badge System Component
```jsx
// File: src/components/CharacterSheet/BonusBadge.jsx
import React from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

export function BonusBadge({ bonuses, totalValue }) {
  const hasManualOverride = bonuses.some(b => b.type === 'manual');
  
  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <div className={`bonus-badge ${hasManualOverride ? 'manual' : ''}`}>
            {totalValue >= 0 ? '+' : ''}{totalValue}
          </div>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="bonus-tooltip">
            <div className="bonus-breakdown">
              {bonuses.map((bonus, idx) => (
                <div key={idx} className={`bonus-item bonus-${bonus.type}`}>
                  <span className="bonus-source">{bonus.source}</span>
                  <span className="bonus-value">
                    {bonus.value >= 0 ? '+' : ''}{bonus.value}
                  </span>
                </div>
              ))}
            </div>
            <Tooltip.Arrow className="bonus-tooltip-arrow" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
```

#### Color Coding System
```css
/* File: src/components/CharacterSheet/CharacterSheet.css */

/* Bonus badge colors */
.bonus-badge {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.875rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* Positive bonus (green) */
.bonus-badge:not(.manual):not(.penalty) {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

/* Penalty (red) */
.bonus-badge.penalty {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

/* Manual override (blue) */
.bonus-badge.manual {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

/* Tooltip styling */
.bonus-tooltip {
  background: rgba(17, 24, 39, 0.95);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(75, 85, 99, 0.3);
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
  z-index: 1000;
}

.bonus-breakdown {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 180px;
}

.bonus-item {
  display: flex;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 4px;
  background: rgba(31, 41, 55, 0.5);
}

.bonus-source {
  color: #d1d5db;
  font-size: 0.875rem;
}

.bonus-value {
  font-weight: 600;
  font-size: 0.875rem;
}

.bonus-item.bonus-ability .bonus-value { color: #22c55e; }
.bonus-item.bonus-proficiency .bonus-value { color: #3b82f6; }
.bonus-item.bonus-item .bonus-value { color: #a855f7; }
.bonus-item.bonus-race .bonus-value { color: #f59e0b; }
.bonus-item.bonus-feat .bonus-value { color: #14b8a6; }
```

---

### 3.4 Monster Sheet-Inspired Styling

#### Glass-Morphism Theme
```css
/* File: src/components/CharacterSheet/CharacterSheet.css */

/* Main character sheet container */
.character-sheet-enhanced {
  background: linear-gradient(135deg, 
    rgba(17, 24, 39, 0.95) 0%, 
    rgba(31, 41, 55, 0.95) 100%);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(75, 85, 99, 0.3);
  border-radius: 16px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  padding: 24px;
  color: #f9fafb;
}

/* Stat block sections */
.stat-section {
  background: rgba(31, 41, 55, 0.5);
  border: 1px solid rgba(75, 85, 99, 0.2);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  transition: all 0.2s ease;
}

.stat-section:hover {
  background: rgba(31, 41, 55, 0.7);
  border-color: rgba(75, 85, 99, 0.4);
}

/* Ability score hexagon */
.ability-score-hex {
  width: 80px;
  height: 92px;
  position: relative;
  background: linear-gradient(135deg, 
    rgba(59, 130, 246, 0.2) 0%, 
    rgba(37, 99, 235, 0.3) 100%);
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid rgba(59, 130, 246, 0.4);
  transition: all 0.3s ease;
}

.ability-score-hex:hover {
  background: linear-gradient(135deg, 
    rgba(59, 130, 246, 0.3) 0%, 
    rgba(37, 99, 235, 0.4) 100%);
  border-color: rgba(59, 130, 246, 0.6);
  transform: scale(1.05);
}

/* Edit Mode toggle */
.edit-mode-toggle {
  background: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 8px;
  padding: 8px 16px;
  color: #3b82f6;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.edit-mode-toggle:hover {
  background: rgba(59, 130, 246, 0.3);
  border-color: rgba(59, 130, 246, 0.5);
}

.edit-mode-toggle.active {
  background: rgba(34, 197, 94, 0.2);
  border-color: rgba(34, 197, 94, 0.3);
  color: #22c55e;
}
```

#### Color Palette Reference
| Color Purpose | RGB Value | Hex Code | Usage |
|---------------|-----------|----------|-------|
| Primary Background | `rgba(17, 24, 39, 0.95)` | `#111827` | Main sheet background |
| Secondary Background | `rgba(31, 41, 55, 0.7)` | `#1f2937` | Stat sections |
| Border Color | `rgba(75, 85, 99, 0.3)` | `#4b5563` | Section borders |
| Success/Bonus | `#22c55e` | Green | Positive modifiers |
| Warning/Penalty | `#ef4444` | Red | Negative modifiers |
| Info/Override | `#3b82f6` | Blue | Manual overrides |
| Accent/Proficiency | `#a855f7` | Purple | Proficiency indicators |

---

### 3.5 Interactive Features

#### Quick Action Bar
```jsx
// File: src/components/CharacterSheet/QuickActionBar.jsx
import React from 'react';
import { Sword, Shield, Zap, Heart, Dices } from 'lucide-react';

export function QuickActionBar({ character }) {
  const actions = [
    {
      icon: Sword,
      label: 'Attack',
      value: character.attackBonus,
      onClick: () => rollAttack()
    },
    {
      icon: Shield,
      label: 'AC',
      value: character.armorClass,
      tooltip: 'Armor Class'
    },
    {
      icon: Heart,
      label: 'HP',
      value: `${character.currentHP}/${character.maxHP}`,
      onClick: () => openHPManager()
    },
    {
      icon: Zap,
      label: 'Initiative',
      value: character.initiativeBonus,
      onClick: () => rollInitiative()
    }
  ];

  return (
    <div className="quick-action-bar">
      {actions.map((action, idx) => (
        <button
          key={idx}
          className="quick-action-button"
          onClick={action.onClick}
          title={action.tooltip || action.label}
        >
          <action.icon size={20} />
          <span className="action-label">{action.label}</span>
          <span className="action-value">{action.value}</span>
        </button>
      ))}
    </div>
  );
}
```

#### Contextual Tooltips
```jsx
// File: src/components/CharacterSheet/StatTooltip.jsx
import React from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

export function StatTooltip({ stat, calculation, children }) {
  return (
    <Tooltip.Provider delayDuration={300}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          {children}
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content 
            className="stat-tooltip"
            sideOffset={5}
          >
            <div className="tooltip-header">{stat.name}</div>
            <div className="tooltip-calculation">
              {calculation.formula}
            </div>
            <div className="tooltip-breakdown">
              {calculation.components.map((comp, idx) => (
                <div key={idx} className="tooltip-component">
                  <span>{comp.source}</span>
                  <span>{comp.value >= 0 ? '+' : ''}{comp.value}</span>
                </div>
              ))}
            </div>
            <Tooltip.Arrow />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
```

---

## Implementation Roadmap

### Phase 1: Edit Mode Foundation (Week 1)
**Goal**: Implement core edit mode toggle and state management

**Tasks**:
1. Create [`EditModeToggle.jsx`](src/components/CharacterSheet/EditModeToggle.jsx) component
2. Add edit mode state to [`CharacterSheetContext.jsx`](src/contexts/CharacterSheetContext.jsx)
3. Implement localStorage persistence for mode preference
4. Create manual override tracking system
5. Add visual indicators (border highlight) for Edit Mode state

**Deliverables**:
- Working toggle button with persistent state
- Context hook: `useEditMode()` available to all components
- Unit tests for state management

**Success Criteria**:
- Toggle persists across page refreshes
- Manual overrides tracked in character data structure
- Visual feedback when switching modes

---

### Phase 2: Calculation Engine (Week 2)
**Goal**: Build centralized calculation system with bonus tracking

**Tasks**:
1. Enhance [`characterCalculations.js`](src/utils/characterCalculations.js:1) with `BonusTracker` class
2. Implement ability score calculation with source tracking
3. Add proficiency bonus calculator
4. Build spell save DC and attack bonus calculators
5. Create AC calculation with armor/shield/DEX logic
6. Add initiative, skill checks, and saving throw calculators

**Deliverables**:
- `CharacterCalculator` class with full calculation suite
- `BonusTracker` that records every modifier source
- API for retrieving bonus breakdowns: `calculator.getBonuses('ac')`

**Success Criteria**:
- All calculated values match PHB rules exactly
- Bonus sources correctly identified (race, feat, item, etc.)
- Real-time recalculation when dependencies change

---

### Phase 3: Visual Bonus System (Week 3)
**Goal**: Create bonus badges and tooltips for transparency

**Tasks**:
1. Build [`BonusBadge.jsx`](src/components/CharacterSheet/BonusBadge.jsx) component with Radix Tooltip
2. Implement color-coded badge system (green/red/blue)
3. Create bonus breakdown tooltip with styled list
4. Add hover states and animations
5. Integrate badges into ability scores, skills, and saves components

**Deliverables**:
- Reusable `<BonusBadge>` component
- Tooltip showing detailed breakdown on hover
- CSS animations for smooth interactions

**Success Criteria**:
- Tooltips appear within 300ms of hover
- Bonus sources listed in logical order (base → ability → proficiency → other)
- Color coding matches design system

---

### Phase 4: Component Integration (Week 4)
**Goal**: Retrofit existing components with Edit Mode awareness

**Tasks**:
1. Update [`AbilityScores.jsx`](src/components/CharacterSheet/AbilityScores.jsx) with edit mode
2. Modify [`Skills.jsx`](src/components/CharacterSheet/Skills.jsx) for manual proficiency toggles
3. Enhance [`SavingThrows.jsx`](src/components/CharacterSheet/SavingThrows.jsx) with bonus badges
4. Add edit mode to [`HitPoints.jsx`](src/components/CharacterSheet/HitPoints.jsx) for manual max HP
5. Update [`ArmorClass.jsx`](src/components/CharacterSheet/ArmorClass.jsx) with AC breakdown

**Deliverables**:
- All major components support Edit Mode toggle
- Manual override UI for each editable field
- "Reset to calculated" buttons where applicable

**Success Criteria**:
- Seamless transition between Play Mode and Edit Mode
- No data loss when switching modes
- Clear visual indication of manually overridden values

---

### Phase 5: Styling & Polish (Week 5)
**Goal**: Apply monster sheet-inspired glass-morphism design

**Tasks**:
1. Create glass-morphism CSS theme in [`CharacterSheet.css`](src/components/CharacterSheet/CharacterSheet.css)
2. Design ability score hexagon containers
3. Add hover effects and micro-animations
4. Implement responsive layout for mobile devices
5. Add dark mode refinements
6. Create Quick Action Bar component

**Deliverables**:
- Complete visual redesign matching monster sheet aesthetic
- Responsive layout (desktop, tablet, mobile)
- Accessibility improvements (keyboard navigation, screen readers)

**Success Criteria**:
- Passes WCAG 2.1 AA contrast requirements
- 60fps animations on modern hardware
- Mobile-friendly touch targets (48x48px minimum)

---

### Phase 6: Testing & Optimization (Week 6)
**Goal**: Ensure reliability and performance

**Tasks**:
1. Write unit tests for calculation engine
2. Create integration tests for Edit Mode workflow
3. Test with various character builds (multiclass, feats, magic items)
4. Performance profiling (React DevTools Profiler)
5. Fix bugs and edge cases
6. User acceptance testing with playtesters

**Deliverables**:
- 80%+ test coverage for critical paths
- Performance benchmarks (< 16ms render time)
- Bug fix releases based on UAT feedback

**Success Criteria**:
- Zero calculation errors in test suite
- Smooth 60fps scrolling and interactions
- Positive feedback from playtester group

---

## Visual Mockups

### Play Mode (Default View)
```
┌─────────────────────────────────────────────────────────────┐
│  CHARACTER SHEET                              [👁️ Play Mode] │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  ABILITY SCORES                                        ║  │
│  ╠═══════════════════════════════════════════════════════╣  │
│  ║                                                         ║  │
│  ║   ⬡ STR      ⬡ DEX      ⬡ CON      ⬡ INT      ⬡ WIS   ║  │
│  ║    16 (+3)    14 (+2)    15 (+2)    10 (+0)    12 (+1) ║  │
│  ║              [+2]                                       ║  │
│  ║           (Dexterity)                                   ║  │
│  ║                                                         ║  │
│  ║  Hover on [+2] shows:                                  ║  │
│  ║  ┌──────────────────────┐                              ║  │
│  ║  │ Racial Bonus    +1   │                              ║  │
│  ║  │ Ability Improve +1   │                              ║  │
│  ║  └──────────────────────┘                              ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
│                                                               │
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  SKILLS                                                ║  │
│  ╠═══════════════════════════════════════════════════════╣  │
│  ║                                                         ║  │
│  ║  ✓ Acrobatics        +7  [+2 DEX] [+2 Prof] [+3 Exp]  ║  │
│  ║    Animal Handling   +1  [+1 WIS]                     ║  │
│  ║  ✓ Athletics         +5  [+3 STR] [+2 Prof]           ║  │
│  ║    Deception         +0  [+0 CHA]                     ║  │
│  ║                                                         ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
│                                                               │
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  COMBAT STATS                                          ║  │
│  ╠═══════════════════════════════════════════════════════╣  │
│  ║                                                         ║  │
│  ║  AC: 16  [10 Base] [+4 Scale Mail] [+2 Shield]        ║  │
│  ║  Initiative: +2  [+2 DEX]                             ║  │
│  ║  Speed: 30 ft                                          ║  │
│  ║                                                         ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
└─────────────────────────────────────────────────────────────┘
```

### Edit Mode (Override Enabled)
```
┌─────────────────────────────────────────────────────────────┐
│  CHARACTER SHEET                             [✏️ Edit Mode] │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  ABILITY SCORES                                        ║  │
│  ╠═══════════════════════════════════════════════════════╣  │
│  ║                                                         ║  │
│  ║   ⬡ STR          ⬡ DEX (OVERRIDE)    ⬡ CON            ║  │
│  ║    [16] (+3)     [15] (+2)           [15] (+2)        ║  │
│  ║                  ┌──────────────┐                      ║  │
│  ║                  │ Calculated: 14│                     ║  │
│  ║                  │ [Reset] button│                     ║  │
│  ║                  └──────────────┘                      ║  │
│  ║                                                         ║  │
│  ║  • Input fields become editable (blue border)          ║  │
│  ║  • Manual overrides highlighted in blue                ║  │
│  ║  • Reset button appears when value differs             ║  │
│  ║                                                         ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
│                                                               │
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  SKILLS                                                ║  │
│  ╠═══════════════════════════════════════════════════════╣  │
│  ║                                                         ║  │
│  ║  ☑ Acrobatics        +7  [Toggle Proficiency]         ║  │
│  ║  ☐ Animal Handling   +1  [Toggle Proficiency]         ║  │
│  ║  ☑ Athletics         +5  [Toggle Proficiency]         ║  │
│  ║  ☐ Deception         +0  [Toggle Proficiency]         ║  │
│  ║                                                         ║  │
│  ║  • Proficiency checkboxes become clickable             ║  │
│  ║  • Can manually adjust proficiency levels              ║  │
│  ║                                                         ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
│                                                               │
│  ╔═══════════════════════════════════════════════════════╗  │
│  ║  COMBAT STATS                                          ║  │
│  ╠═══════════════════════════════════════════════════════╣  │
│  ║                                                         ║  │
│  ║  AC: [16]  ← Editable input field                     ║  │
│  ║  Initiative: [+2]  ← Editable                         ║  │
│  ║  Speed: [30] ft  ← Editable                           ║  │
│  ║                                                         ║  │
│  ║  • All derived stats can be manually overridden        ║  │
│  ║                                                         ║  │
│  ╚═══════════════════════════════════════════════════════╝  │
└─────────────────────────────────────────────────────────────┘
```

---

## Success Criteria

1. **Edit Mode Toggle**: Users can switch between Play and Edit modes with a single click, with state persisting across sessions.

2. **Zero Math Required**: In Play Mode, all stats automatically calculate without user intervention (ability modifiers, skill bonuses, spell save DC, etc.).

3. **Bonus Transparency**: Every calculated value shows a badge with tooltip explaining the breakdown (e.g., "+5 = +3 STR + +2 Proficiency").

4. **Manual Override Support**: Users can manually set any value in Edit Mode, with clear visual indication that it's overridden.

5. **Visual Polish**: Glass-morphism design matches monster sheet aesthetic, with smooth animations and responsive layout.

6. **Performance**: Character sheet renders in < 16ms on modern hardware, maintaining 60fps during interactions.

7. **Accessibility**: WCAG 2.1 AA compliant with keyboard navigation and screen reader support.

8. **Mobile Responsive**: Touch-friendly interface with appropriately sized tap targets (48x48px minimum).

9. **Data Integrity**: No data loss when switching between modes, with proper validation and error handling.

---

## Key File References

| File | Purpose | Lines of Interest |
|------|---------|-------------------|
| [`src/components/CharacterSheet/CharacterSheet.jsx`](src/components/CharacterSheet/CharacterSheet.jsx:1) | Main character sheet container | Full component needs Edit Mode integration |
| [`src/contexts/CharacterSheetContext.jsx`](src/contexts/CharacterSheetContext.jsx:1) | Global state management | Add `editMode` and `manualOverrides` state |
| [`src/utils/characterCalculations.js`](src/utils/characterCalculations.js:1) | Calculation utilities | Enhance with `BonusTracker` class |
| [`src/components/CharacterSheet/AbilityScores.jsx`](src/components/CharacterSheet/AbilityScores.jsx:1) | Ability score display | Add edit mode support |
| [`src/components/CharacterSheet/Skills.jsx`](src/components/CharacterSheet/Skills.jsx:1) | Skill list component | Add proficiency toggles in Edit Mode |
| [`src/components/CharacterSheet/SavingThrows.jsx`](src/components/CharacterSheet/SavingThrows.jsx:1) | Saving throws section | Add bonus badges |
| [`src/components/CharacterSheet/ArmorClass.jsx`](src/components/CharacterSheet/ArmorClass.jsx:1) | AC display | Add AC breakdown tooltip |
| [`src/components/CharacterSheet/CharacterSheet.css`](src/components/CharacterSheet/CharacterSheet.css:1) | Styling | Apply glass-morphism theme |

---

## Implementation Notes

### Handling Manual Overrides

Manual overrides should be stored in the character data structure as a separate object:

```javascript
{
  characterId: "abc123",
  name: "Elara Moonwhisper",
  
  // Base values (from character creation)
  baseAbilityScores: {
    strength: 14,
    dexterity: 13,
    constitution: 15,
    intelligence: 10,
    wisdom: 12,
    charisma: 8
  },
  
  // Manual overrides (set in Edit Mode)
  manualOverrides: {
    abilityScores: {
      dexterity: {
        value: 15,
        reason: "DM ruling: Elven grace bonus",
        timestamp: 1699891200000
      }
    },
    armorClass: {
      value: 18,
      reason: "Custom magical effect",
      timestamp: 1699891200000
    }
  }
}
```

### Calculation Priority

When displaying a value, follow this priority:

1. **Manual override** (if set in Edit Mode)
2. **Calculated value** (from calculation engine)
3. **Fallback default** (if calculation fails)

```javascript
function getDisplayValue(field, character, calculator) {
  // Check for manual override first
  if (character.manualOverrides?.[field]) {
    return character.manualOverrides[field].value;
  }
  
  // Fall back to calculated value
  try {
    return calculator.calculate(field);
  } catch (error) {
    console.error(`Calculation failed for ${field}:`, error);
    return DEFAULT_VALUES[field];
  }
}
```

### Reset to Calculated

Provide users with an easy way to revert manual overrides:

```jsx
function ResetButton({ field, onReset }) {
  return (
    <button
      className="reset-button"
      onClick={() => onReset(field)}
      title="Reset to calculated value"
    >
      ↺ Reset
    </button>
  );
}
```

---

## Future Enhancements

### Phase 7+: Advanced Features

- **Conditional Bonuses**: Support for situational modifiers (e.g., "+2 to AC vs ranged attacks")
- **Custom Formulas**: Allow DMs to define custom calculation rules
- **History Tracking**: Show a timeline of manual overrides with reasons
- **Collaborative Editing**: Real-time updates when DM modifies player stats
- **Mobile App**: Native iOS/Android companion app
- **Voice Control**: "Alexa, roll initiative for Elara"
- **AI Assistant**: Natural language input ("Add a +2 bonus to my attack rolls")

---

## Conclusion

This architecture transforms the character sheet from a static form into an intelligent, responsive interface that adapts to player needs. The Edit Mode toggle provides the flexibility for manual overrides while maintaining the simplicity of automated calculations in Play Mode.

By following this implementation roadmap, the development team will create a character sheet that feels modern, intuitive, and professional—worthy of the D&D 5e experience.

**Key Takeaway**: The best character sheet is one that gets out of the way during play, but stands ready to assist when needed. This architecture achieves that balance.

---

*Document Version: 1.0*  
*Last Updated: 2025-11-14*  
*Author: Roo (AI Architecture Consultant)*