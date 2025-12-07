# Enhanced Player Character Sheet - Phase 5: Interactive Features

**Document Version:** 1.0  
**Author:** Roo (AI Architecture Consultant)  
**Date:** 2025-11-14  
**Phase:** 5 - Interactive Features

---

## Executive Summary

Phase 5 transforms the Enhanced Player Character Sheet from a beautiful, automated interface into a **highly interactive tool** that streamlines gameplay. Building on the solid foundation of Phases 1-4 (Edit Mode, Calculations, Bonus Tracking, Styling), this phase adds four critical interactive features:

1. **Quick Action Bar** - Extend existing [`FavoritesBar`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1) with keyboard hotkey support
2. **Keyboard Shortcuts** - Modifier-based shortcuts (Ctrl/Cmd + key) for common actions
3. **Click-to-Roll Mechanics** - Make all stats with modifiers clickable for instant dice rolls
4. **Expandable Sections** - Collapsible feature/trait sections with per-character state persistence

**Key Design Decisions:**
- Leverage existing FavoritesBar instead of creating new Quick Action Bar
- Use modifier-based shortcuts (Ctrl/Cmd+key) to avoid browser conflicts
- Respect user's dice preference (3D physics or instant chat rolls) from [`GameContext.settings`](src/context/GameContext.jsx:180)
- Store expansion states in character data for per-character persistence

---

## Architecture Overview

### System Diagram

```mermaid
graph TB
    PCSheet[PCSheet Window] --> Header[PCSheetHeader]
    PCSheet --> Sidebar[PCSheetSidebar]
    PCSheet --> Tabs[PCSheetTabs]
    
    Sidebar --> FavBar[FavoritesBar Enhanced]
    FavBar --> Hotkeys[Hotkey Bindings]
    
    Header --> KbdShortcuts[Keyboard Shortcuts Handler]
    
    Tabs --> DetailsTab[DetailsTab]
    Tabs --> FeaturesTab[FeaturesTab]
    Tabs --> SpellsTab[SpellsTab]
    
    DetailsTab --> ClickableStats[Clickable Stats]
    FeaturesTab --> Expandable[Expandable Sections]
    
    ClickableStats --> DiceRoller[Dice Roller]
    DiceRoller --> DiceBox[3D DiceBox]
    DiceRoller --> ChatLog[Chat Log]
    
    KbdShortcuts --> GlobalListener[Global Keyboard Listener]
    
    style FavBar fill:#4ade80
    style KbdShortcuts fill:#60a5fa
    style ClickableStats fill:#f472b6
    style Expandable fill:#facc15
```

---

## Feature 1: Quick Action Bar Enhancement

### Current State Analysis

The existing [`FavoritesBar`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1) already provides:
- ✅ Add/remove favorites (up to 8 slots)
- ✅ Click to execute actions
- ✅ Reordering (move up/down)
- ✅ Type-specific icons and styling
- ✅ Integration with combat/spell/feature systems

**Gap:** No keyboard hotkey support.

### Enhancement Strategy

**Extend** [`FavoritesBar.jsx`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1) with:
1. Hotkey bindings (1-8 for slots)
2. Visual hotkey indicators on each slot
3. Keyboard shortcut help tooltip

### Component Architecture

#### Enhanced FavoritesBar

```jsx
// File: src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx (ENHANCED)

import React, { useState, useEffect } from 'react';
import { useGame } from '../../../context/GameContext';
import FavoriteItem from '../favorites/FavoriteItem';
import AddFavoriteDialog from '../favorites/AddFavoriteDialog';
import { executeFavorite } from '../favorites/FavoriteActions';
import { useDice } from '../../../hooks/useDice';
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts';
import './FavoritesBar.css';

const FavoritesBar = ({ character }) => {
  const { dispatch } = useGame();
  const { rollDice } = useDice();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showHotkeyHelp, setShowHotkeyHelp] = useState(false);

  const favorites = character.favorites || [];
  const maxFavorites = 8;

  // Register hotkeys for favorite slots (1-8)
  useKeyboardShortcuts({
    enabled: true,
    shortcuts: favorites.map((fav, index) => ({
      key: String(index + 1),
      modifiers: [],
      action: () => handleExecuteFavorite(fav),
      description: `Execute ${fav.name}`
    }))
  });

  const handleExecuteFavorite = (favorite) => {
    executeFavorite(favorite, character, dispatch, rollDice);
  };

  // ... existing add/remove/reorder handlers ...

  return (
    <div className="favorites-bar">
      <div className="favorites-header">
        <h3>Quick Actions</h3>
        <button
          className="hotkey-help-button"
          onClick={() => setShowHotkeyHelp(!showHotkeyHelp)}
          title="Show Hotkeys"
        >
          ⌨️
        </button>
        {favorites.length < maxFavorites && (
          <button
            className="add-favorite-button"
            onClick={() => setShowAddDialog(true)}
            title="Add Favorite"
          >
            +
          </button>
        )}
      </div>

      <div className="favorites-grid">
        {favorites.length === 0 ? (
          <div className="no-favorites">
            <p>No quick actions yet!</p>
            <p className="hint">Press 1-8 to execute favorites</p>
          </div>
        ) : (
          favorites
            .sort((a, b) => a.order - b.order)
            .map((favorite, index) => (
              <FavoriteItem
                key={favorite.id}
                favorite={favorite}
                hotkeyNumber={index + 1}
                onExecute={handleExecuteFavorite}
                onRemove={handleRemoveFavorite}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                isFirst={index === 0}
                isLast={index === favorites.length - 1}
              />
            ))
        )}
      </div>

      {showHotkeyHelp && (
        <div className="hotkey-help-tooltip">
          <h4>Quick Action Hotkeys</h4>
          <ul>
            {favorites.map((fav, idx) => (
              <li key={fav.id}>
                <kbd>{idx + 1}</kbd> - {fav.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {showAddDialog && (
        <AddFavoriteDialog
          character={character}
          onAdd={handleAddFavorite}
          onClose={() => setShowAddDialog(false)}
        />
      )}
    </div>
  );
};

export default FavoritesBar;
```

#### Enhanced FavoriteItem

```jsx
// File: src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx (ENHANCED)

import React from 'react';
import './FavoriteItem.css';

const FavoriteItem = ({
  favorite,
  hotkeyNumber, // NEW
  onExecute,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast
}) => {
  // ... existing implementation ...

  return (
    <div className="favorite-item" onClick={() => onExecute(favorite)}>
      <div className="favorite-hotkey-badge">{hotkeyNumber}</div>
      <div className="favorite-icon">{/* type-specific icon */}</div>
      <div className="favorite-name">{favorite.name}</div>
      {/* ... existing context menu ... */}
    </div>
  );
};
```

### Styling Enhancements

```css
/* File: src/components/PlayerCharacterSheet/sidebar/FavoritesBar.css (ADDITIONS) */

.hotkey-help-button {
  background: rgba(96, 165, 250, 0.2);
  border: 1px solid rgba(96, 165, 250, 0.3);
  border-radius: 4px;
  padding: 4px 8px;
  color: #60a5fa;
  cursor: pointer;
  transition: all 0.2s ease;
}

.hotkey-help-button:hover {
  background: rgba(96, 165, 250, 0.3);
  transform: scale(1.05);
}

.hotkey-help-tooltip {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  background: rgba(17, 24, 39, 0.95);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(75, 85, 99, 0.3);
  border-radius: 8px;
  padding: 12px;
  min-width: 200px;
  z-index: 1000;
}

.hotkey-help-tooltip h4 {
  margin: 0 0 8px 0;
  color: #f9fafb;
  font-size: 0.875rem;
}

.hotkey-help-tooltip kbd {
  background: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.4);
  border-radius: 4px;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 0.875rem;
  color: #60a5fa;
}
```

---

## Feature 2: Keyboard Shortcuts System

### Global Keyboard Listener

Create a centralized keyboard shortcut handler that listens for modifier-based shortcuts across the entire PC Sheet window.

### Custom Hook: `useKeyboardShortcuts`

```javascript
// File: src/hooks/useKeyboardShortcuts.js (NEW)

import { useEffect } from 'react';

/**
 * Custom hook for registering keyboard shortcuts
 * 
 * @param {Object} options
 * @param {boolean} options.enabled - Whether shortcuts are active
 * @param {Array} options.shortcuts - Array of shortcut definitions
 * 
 * Example shortcut definition:
 * {
 *   key: 'e',
 *   modifiers: ['ctrl'], // 'ctrl', 'shift', 'alt', 'meta'
 *   action: () => toggleEditMode(),
 *   description: 'Toggle Edit Mode',
 *   preventDefault: true
 * }
 */
export const useKeyboardShortcuts = ({ enabled = true, shortcuts = [] }) => {
  useEffect(() => {
    if (!enabled || shortcuts.length === 0) return;

    const handleKeyDown = (event) => {
      // Check each registered shortcut
      for (const shortcut of shortcuts) {
        const { key, modifiers = [], action, preventDefault = true } = shortcut;

        // Match key
        const keyMatches = event.key.toLowerCase() === key.toLowerCase();
        if (!keyMatches) continue;

        // Match modifiers
        const ctrlMatch = modifiers.includes('ctrl') ? event.ctrlKey : !event.ctrlKey;
        const shiftMatch = modifiers.includes('shift') ? event.shiftKey : !event.shiftKey;
        const altMatch = modifiers.includes('alt') ? event.altKey : !event.altKey;
        const metaMatch = modifiers.includes('meta') ? event.metaKey : !event.metaKey;

        const modifiersMatch = ctrlMatch && shiftMatch && altMatch && metaMatch;

        if (modifiersMatch) {
          if (preventDefault) {
            event.preventDefault();
            event.stopPropagation();
          }
          action(event);
          break; // Execute only the first matching shortcut
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, shortcuts]);
};
```

### PC Sheet Global Shortcuts

```jsx
// File: src/components/PlayerCharacterSheet/PCSheetWindow.jsx (ENHANCED)

import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import PCSheetHeader from './PCSheetHeader';
import PCSheetSidebar from './PCSheetSidebar';
import PCSheetTabs from './PCSheetTabs';
import './PCSheet.css';

const PCSheetWindow = ({ characterId }) => {
  const { state, dispatch } = useGame();
  const character = state.playerCharacters.get(characterId);
  const [activeTab, setActiveTab] = useState('details');

  // Global PC Sheet shortcuts
  useKeyboardShortcuts({
    enabled: true,
    shortcuts: [
      {
        key: 'e',
        modifiers: ['ctrl'],
        action: () => dispatch({ type: 'TOGGLE_EDIT_MODE' }),
        description: 'Toggle Edit Mode'
      },
      {
        key: 'r',
        modifiers: ['ctrl'],
        action: () => rollInitiative(character),
        description: 'Roll Initiative'
      },
      {
        key: '1',
        modifiers: ['ctrl'],
        action: () => setActiveTab('details'),
        description: 'Switch to Details Tab'
      },
      {
        key: '2',
        modifiers: ['ctrl'],
        action: () => setActiveTab('spells'),
        description: 'Switch to Spells Tab'
      },
      {
        key: '3',
        modifiers: ['ctrl'],
        action: () => setActiveTab('inventory'),
        description: 'Switch to Inventory Tab'
      },
      {
        key: '4',
        modifiers: ['ctrl'],
        action: () => setActiveTab('features'),
        description: 'Switch to Features Tab'
      },
      {
        key: '5',
        modifiers: ['ctrl'],
        action: () => setActiveTab('biography'),
        description: 'Switch to Biography Tab'
      },
      {
        key: '?',
        modifiers: ['shift'],
        action: () => setShowShortcutHelp(true),
        description: 'Show Keyboard Shortcuts'
      }
    ]
  });

  // ... rest of component ...
};
```

### Keyboard Shortcut Help Dialog

```jsx
// File: src/components/PlayerCharacterSheet/KeyboardShortcutHelp.jsx (NEW)

import React from 'react';
import './KeyboardShortcutHelp.css';

const KeyboardShortcutHelp = ({ onClose }) => {
  const shortcuts = [
    { category: 'Navigation', items: [
      { keys: ['Ctrl', 'E'], description: 'Toggle Edit Mode' },
      { keys: ['Ctrl', '1-5'], description: 'Switch Tabs' },
      { keys: ['1-8'], description: 'Execute Quick Action' }
    ]},
    { category: 'Actions', items: [
      { keys: ['Ctrl', 'R'], description: 'Roll Initiative' },
      { keys: ['Ctrl', 'D'], description: 'Roll Selected Stat' },
      { keys: ['Space'], description: 'Quick Roll Menu' }
    ]},
    { category: 'Help', items: [
      { keys: ['Shift', '?'], description: 'Show This Help' }
    ]}
  ];

  return (
    <div className="keyboard-shortcut-help-overlay" onClick={onClose}>
      <div className="keyboard-shortcut-help-dialog" onClick={e => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>Keyboard Shortcuts</h2>
          <button onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">
          {shortcuts.map(({ category, items }) => (
            <div key={category} className="shortcut-category">
              <h3>{category}</h3>
              <ul>
                {items.map(({ keys, description }, idx) => (
                  <li key={idx}>
                    <div className="shortcut-keys">
                      {keys.map((key, i) => (
                        <React.Fragment key={i}>
                          <kbd>{key}</kbd>
                          {i < keys.length - 1 && <span className="plus">+</span>}
                        </React.Fragment>
                      ))}
                    </div>
                    <span className="shortcut-description">{description}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutHelp;
```

---

## Feature 3: Click-to-Roll Mechanics

### Design Principles

1. **Visual Indicators** - Clickable stats show cursor change and subtle highlight on hover
2. **User Preference Respect** - Use [`state.settings.use3DDice`](src/context/GameContext.jsx:191) to determine roll method
3. **Context-Aware Rolls** - Different stat types roll different dice (ability check vs. skill check vs. attack roll)

### Clickable Stat Wrapper Component

```jsx
// File: src/components/PlayerCharacterSheet/ClickableRoll.jsx (NEW)

import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { useDice } from '../../hooks/useDice';
import './ClickableRoll.css';

/**
 * ClickableRoll - Wraps any stat display to make it clickable for dice rolls
 * 
 * @param {string} rollType - 'ability', 'skill', 'save', 'attack', 'damage', 'initiative'
 * @param {string} notation - Dice notation (e.g., '1d20+5')
 * @param {string} label - Display label for roll (e.g., 'Strength Check')
 * @param {Object} character - Character object
 * @param {ReactNode} children - The stat display to wrap
 */
const ClickableRoll = ({ rollType, notation, label, character, children }) => {
  const { state, dispatch } = useGame();
  const { rollDice } = useDice();
  const [isHovering, setIsHovering] = useState(false);

  const handleClick = (e) => {
    e.stopPropagation();

    const rollData = {
      notation,
      label,
      characterName: character.name,
      characterId: character.id,
      rollType,
      timestamp: Date.now()
    };

    // Respect user's dice preference
    if (state.settings.use3DDice) {
      // Use 3D physics dice
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation,
          autoRoll: true,
          onComplete: (result) => {
            // Log to dice panel
            dispatch({
              type: 'ADD_DICE_ROLL_LOG',
              payload: {
                ...rollData,
                result: result.total,
                rolls: result.rolls
              }
            });
            
            // Hide dice after 2 seconds
            setTimeout(() => {
              dispatch({ type: 'HIDE_3D_DICE' });
            }, 2000);
          }
        }
      });
    } else {
      // Fast roll to chat log
      const result = rollDice(notation);
      dispatch({
        type: 'ADD_DICE_ROLL_LOG',
        payload: {
          ...rollData,
          result: result.total,
          rolls: result.rolls
        }
      });
    }
  };

  return (
    <span
      className={`clickable-roll ${isHovering ? 'hover' : ''}`}
      onClick={handleClick}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      title={`Click to roll ${label}`}
      style={{ cursor: 'pointer' }}
    >
      {children}
    </span>
  );
};

export default ClickableRoll;
```

### Integration Examples

#### Clickable Ability Score

```jsx
// File: src/components/PlayerCharacterSheet/AbilityScore.jsx (ENHANCED)

import React from 'react';
import { useGame } from '../../context/GameContext';
import EditableValue from './EditableValue';
import BonusBadge from './BonusBadge';
import ClickableRoll from './ClickableRoll';
import { calculateAbilityModifier, getTotalAbilityScore } from '../../models/PlayerCharacter';

const AbilityScore = ({ character, ability, label }) => {
  const { state } = useGame();
  const editMode = state.editMode;

  const abilityData = character.abilityScores[ability];
  const totalScore = getTotalAbilityScore(abilityData);
  const modifier = calculateAbilityModifier(totalScore);
  const bonuses = abilityData.bonuses || [];

  const modifierDisplay = modifier >= 0 ? `+${modifier}` : `${modifier}`;
  const rollNotation = `1d20${modifierDisplay}`;

  return (
    <div className="ability-score-container">
      <div className="ability-label">{label}</div>
      
      {/* Clickable modifier */}
      <ClickableRoll
        rollType="ability"
        notation={rollNotation}
        label={`${label} Check`}
        character={character}
      >
        <div className="ability-modifier">
          {modifierDisplay}
        </div>
      </ClickableRoll>

      {/* Score display */}
      <EditableValue
        value={abilityData.base}
        onChange={(newVal) => updateAbilityScore(character.id, ability, newVal)}
        editMode={editMode}
        min={1}
        max={30}
        className="ability-score-value"
      />

      {/* Bonus indicator */}
      {bonuses.length > 0 && (
        <BonusBadge bonuses={bonuses} statName={label} />
      )}
    </div>
  );
};

export default AbilityScore;
```

#### Clickable Skill Check

```jsx
// File: src/components/PlayerCharacterSheet/tabs/details/SkillsList.jsx (ENHANCED)

import React from 'react';
import { useGame } from '../../../../context/GameContext';
import ClickableRoll from '../../ClickableRoll';
import { calculateSkillModifier } from '../../../../models/PlayerCharacter';

const SkillsList = ({ character }) => {
  const { dispatch } = useGame();

  const skills = [
    { key: 'acrobatics', label: 'Acrobatics', ability: 'dexterity' },
    { key: 'animalHandling', label: 'Animal Handling', ability: 'wisdom' },
    // ... rest of skills ...
  ];

  return (
    <div className="skills-list">
      {skills.map(({ key, label, ability }) => {
        const skill = character.skills[key];
        const modifier = calculateSkillModifier(character, key);
        const modifierDisplay = modifier >= 0 ? `+${modifier}` : `${modifier}`;
        const rollNotation = `1d20${modifierDisplay}`;

        return (
          <div key={key} className="skill-row">
            <div className="skill-proficiency">
              {skill.proficient && <span className="prof-indicator">●</span>}
              {skill.expertise && <span className="expertise-indicator">●●</span>}
            </div>
            
            <div className="skill-name">{label}</div>

            {/* Clickable modifier */}
            <ClickableRoll
              rollType="skill"
              notation={rollNotation}
              label={`${label} Check`}
              character={character}
            >
              <div className="skill-modifier">
                {modifierDisplay}
              </div>
            </ClickableRoll>
          </div>
        );
      })}
    </div>
  );
};

export default SkillsList;
```

### Styling for Clickable Stats

```css
/* File: src/components/PlayerCharacterSheet/ClickableRoll.css (NEW) */

.clickable-roll {
  position: relative;
  display: inline-block;
  transition: all 0.2s ease;
  border-radius: 4px;
  padding: 2px 4px;
}

.clickable-roll:hover {
  background: rgba(59, 130, 246, 0.1);
  transform: scale(1.05);
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.3);
}

.clickable-roll:active {
  transform: scale(0.95);
}

/* Dice icon indicator on hover */
.clickable-roll.hover::after {
  content: '🎲';
  position: absolute;
  top: -16px;
  right: -16px;
  font-size: 12px;
  opacity: 0.7;
  animation: dice-pulse 0.5s ease-in-out infinite;
}

@keyframes dice-pulse {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.1); }
}
```

---

## Feature 4: Expandable Sections

### Accordion Component

```jsx
// File: src/components/PlayerCharacterSheet/ExpandableSection.jsx (NEW)

import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import './ExpandableSection.css';

/**
 * ExpandableSection - Collapsible section with persistent state
 * 
 * @param {string} sectionId - Unique ID for this section
 * @param {string} title - Section header text
 * @param {ReactNode} children - Content to show when expanded
 * @param {string} characterId - Character ID for state persistence
 * @param {boolean} defaultExpanded - Default expansion state
 * @param {number} itemCount - Number of items (shown in collapsed state)
 */
const ExpandableSection = ({
  sectionId,
  title,
  children,
  characterId,
  defaultExpanded = false,
  itemCount = 0
}) => {
  const { state, dispatch } = useGame();
  const character = state.playerCharacters.get(characterId);

  // Get expansion state from character data
  const expansionStates = character.settings?.expandedSections || {};
  const [isExpanded, setIsExpanded] = useState(
    expansionStates[sectionId] ?? defaultExpanded
  );

  const toggleExpanded = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);

    // Persist to character settings
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId,
        path: `settings.expandedSections.${sectionId}`,
        value: newState
      }
    });
  };

  return (
    <div className={`expandable-section ${isExpanded ? 'expanded' : 'collapsed'}`}>
      <div className="section-header" onClick={toggleExpanded}>
        <span className="expand-icon">{isExpanded ? '▼' : '▶'}</span>
        <h3 className="section-title">{title}</h3>
        {!isExpanded && itemCount > 0 && (
          <span className="item-count">({itemCount})</span>
        )}
      </div>

      {isExpanded && (
        <div className="section-content">
          {children}
        </div>
      )}
    </div>
  );
};

export default ExpandableSection;
```

### Usage Example: Features Tab

```jsx
// File: src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx (ENHANCED)

import React from 'react';
import ExpandableSection from '../ExpandableSection';
import ClassFeaturesList from './features/ClassFeaturesList';
import RacialTraitsList from './features/RacialTraitsList';
import FeatsList from './features/FeatsList';

const FeaturesTab = ({ character }) => {
  const classFeatures = character.classFeatures || [];
  const racialTraits = character.racialTraits || [];
  const feats = character.feats || [];

  return (
    <div className="features-tab">
      <ExpandableSection
        sectionId="classFeatures"
        title="Class Features"
        characterId={character.id}
        defaultExpanded={true}
        itemCount={classFeatures.length}
      >
        <ClassFeaturesList features={classFeatures} />
      </ExpandableSection>

      <ExpandableSection
        sectionId="racialTraits"
        title="Racial Traits"
        characterId={character.id}
        defaultExpanded={true}
        itemCount={racialTraits.length}
      >
        <RacialTraitsList traits={racialTraits} />
      </ExpandableSection>

      <ExpandableSection
        sectionId="feats"
        title="Feats"
        characterId={character.id}
        defaultExpanded={false}
        itemCount={feats.length}
      >
        <FeatsList feats={feats} />
      </ExpandableSection>
    </div>
  );
};

export default FeaturesTab;
```

### Styling

```css
/* File: src/components/PlayerCharacterSheet/ExpandableSection.css (NEW) */

.expandable-section {
  background: rgba(31, 41, 55, 0.5);
  border: 1px solid rgba(75, 85, 99, 0.2);
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.expandable-section:hover {
  border-color: rgba(75, 85, 99, 0.4);
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  cursor: pointer;
  user-select: none;
  transition: background 0.2s ease;
}

.section-header:hover {
  background: rgba(31, 41, 55, 0.7);
}

.expand-icon {
  color: #d4af37;
  font-size: 12px;
  transition: transform 0.2s ease;
}

.expandable-section.expanded .expand-icon {
  transform: rotate(0deg);
}

.expandable-section.collapsed .expand-icon {
  transform: rotate(-90deg);
}

.section-title {
  margin: 0;
  flex: 1;
  font-size: 1rem;
  font-weight: 600;
  color: #f9fafb;
}

.item-count {
  font-size: 0.875rem;
  color: #9ca3af;
  font-weight: normal;
}

.section-content {
  padding: 0 16px 16px 16px;
  animation: expand-content 0.3s ease;
}

@keyframes expand-content {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

---

## State Management Strategy

### Character Data Structure Extensions

```javascript
// File: src/models/PlayerCharacter.js (ADDITIONS)

export const createPlayerCharacter = () => ({
  // ... existing fields ...

  // Phase 5: Settings for interactive features
  settings: {
    // Expandable section states (per-character)
    expandedSections: {
      classFeatures: true,
      racialTraits: true,
      feats: false,
      spells: true,
      inventory: false
    },

    // Display preferences
    display: {
      showHotkeyIndicators: true,
      showClickableIndicators: true
    }
  }
});
```

### GameContext Integration

```javascript
// File: src/context/GameContext.jsx (ADDITIONS)

const defaultState = {
  // ... existing state ...

  // Phase 5: Interactive features state
  keyboardShortcutsEnabled: true,
  showShortcutHelp: false
};

// New action types
case 'TOGGLE_KEYBOARD_SHORTCUTS':
  return {
    ...state,
    keyboardShortcutsEnabled: !state.keyboardShortcutsEnabled
  };

case 'SHOW_SHORTCUT_HELP':
  return {
    ...state,
    showShortcutHelp: action.payload
  };
```

---

## Integration Points

### 1. Dice Roller Integration

**Existing System:** [`DiceBox.jsx`](src/components/Dice/DiceBox.jsx:1), [`useDice.js`](src/hooks/useDice.js:1)

**Integration Strategy:**
- Check [`state.settings.use3DDice`](src/context/GameContext.jsx:191) to determine roll method
- Use [`SHOW_3D_DICE`](src/context/GameContext.jsx:3280) action for 3D rolls
- Use [`useDice`](src/hooks/useDice.js:1) hook for instant rolls
- Log all rolls to [`rightPanel.diceRolls`](src/context/GameContext.jsx:146) via [`ADD_DICE_ROLL_LOG`](src/context/GameContext.jsx:1277)

**File References:**
- [`DiceBox.jsx`](src/components/Dice/DiceBox.jsx:1) - 3D physics dice component
- [`useDice.js`](src/hooks/useDice.js:1) - Custom dice rolling hook
- [`GameContext.jsx`](src/context/GameContext.jsx:171) - Dice state management

### 2. FavoritesBar Extension

**Existing System:** [`FavoritesBar.jsx`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1)

**Integration Strategy:**
- Add hotkey registration via new `useKeyboardShortcuts` hook
- Add hotkey display badges to [`FavoriteItem.jsx`](src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx:1)
- Add keyboard shortcut help tooltip

**File References:**
- [`FavoritesBar.jsx`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1) - Existing favorites system
- [`FavoriteItem.jsx`](src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx:1) - Individual favorite display
- [`FavoriteActions.jsx`](src/components/PlayerCharacterSheet/favorites/FavoriteActions.jsx:1) - Favorite execution logic

### 3. Stat Components Wrapper

**Affected Components:**
- [`AbilityScore.jsx`](src/components/PlayerCharacterSheet/AbilityScore.jsx:1) - Ability score displays
- [`SkillsList.jsx`](src/components/PlayerCharacterSheet/tabs/details/SkillsList.jsx:1) - Skill checks
- [`SavingThrows.jsx`](src/components/PlayerCharacterSheet/tabs/details/SavingThrows.jsx:1) - Saving throws
- [`ACBadge.jsx`](src/components/PlayerCharacterSheet/sidebar/ACBadge.jsx:1) - Armor class
- [`WeaponsList.jsx`](src/components/PlayerCharacterSheet/tabs/inventory/WeaponsList.jsx:1) - Attack rolls

**Integration Strategy:**
- Wrap modifier displays with [`ClickableRoll`](src/components/PlayerCharacterSheet/ClickableRoll.jsx:1) component
- Maintain existing styling and layout
- Add hover indicators

### 4. Tab Components Enhancement

**Affected Components:**
- [`FeaturesTab.jsx`](src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx:1) - Class features, racial traits, feats
- [`SpellsTab.jsx`](src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx:1) - Spell lists by level
- [`InventoryTab.jsx`](src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx:1) - Equipment categories

**Integration Strategy:**
- Wrap feature lists with [`ExpandableSection`](src/components/PlayerCharacterSheet/ExpandableSection.jsx:1)
- Store expansion states in [`character.settings.expandedSections`](src/models/PlayerCharacter.js:1)
- Persist via [`UPDATE_PC_FIELD`](src/context/GameContext.jsx:1624) action

---

## Implementation Phases

### Phase 5.1: Quick Action Bar Enhancement (Week 1)

**Files to Modify:**
- [`src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1)
- [`src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx`](src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx:1)
- [`src/components/PlayerCharacterSheet/sidebar/FavoritesBar.css`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.css:1)
- [`src/components/PlayerCharacterSheet/favorites/FavoriteItem.css`](src/components/PlayerCharacterSheet/favorites/FavoriteItem.css:1)

**Files to Create:**
- `src/hooks/useKeyboardShortcuts.js` (NEW)

**Tasks:**
1. Create `useKeyboardShortcuts` custom hook
2. Add hotkey registration to FavoritesBar (1-8 for slots)
3. Add hotkey badges to FavoriteItem components
4. Add keyboard shortcut help tooltip
5. Style enhancements for hotkey indicators

**Success Criteria:**
- ✅ Pressing 1-8 executes corresponding favorite
- ✅ Hotkey numbers visible on each favorite slot
- ✅ Help tooltip shows all active hotkeys
- ✅ No interference with browser shortcuts

---

### Phase 5.2: Keyboard Shortcuts System (Week 2)

**Files to Modify:**
- [`src/components/PlayerCharacterSheet/PCSheetWindow.jsx`](src/components/PlayerCharacterSheet/PCSheetWindow.jsx:1)
- [`src/context/GameContext.jsx`](src/context/GameContext.jsx:1)

**Files to Create:**
- `src/components/PlayerCharacterSheet/KeyboardShortcutHelp.jsx` (NEW)
- `src/components/PlayerCharacterSheet/KeyboardShortcutHelp.css` (NEW)

**Tasks:**
1. Add global keyboard shortcuts to PCSheetWindow:
   - Ctrl+E - Toggle Edit Mode
   - Ctrl+R - Roll Initiative
   - Ctrl+1-5 - Switch Tabs
   - Shift+? - Show Keyboard Help
2. Create KeyboardShortcutHelp dialog component
3. Add keyboard shortcuts state to GameContext
4. Test modifier combinations (Ctrl, Shift, Alt, Meta)

**Success Criteria:**
- ✅ All global shortcuts work correctly
- ✅ Shortcuts don't interfere with browser defaults
- ✅ Help dialog accessible via Shift+?
- ✅ Shortcuts respect platform (Ctrl on Windows, Cmd on Mac)

---

### Phase 5.3: Click-to-Roll Mechanics (Week 3)

**Files to Modify:**
- [`src/components/PlayerCharacterSheet/AbilityScore.jsx`](src/components/PlayerCharacterSheet/AbilityScore.jsx:1)
- [`src/components/PlayerCharacterSheet/tabs/details/SkillsList.jsx`](src/components/PlayerCharacterSheet/tabs/details/SkillsList.jsx:1)
- [`src/components/PlayerCharacterSheet/tabs/details/SavingThrows.jsx`](src/components/PlayerCharacterSheet/tabs/details/SavingThrows.jsx:1)
- [`src/components/PlayerCharacterSheet/sidebar/ACBadge.jsx`](src/components/PlayerCharacterSheet/sidebar/ACBadge.jsx:1)
- [`src/components/PlayerCharacterSheet/tabs/inventory/WeaponsList.jsx`](src/components/PlayerCharacterSheet/tabs/inventory/WeaponsList.jsx:1)

**Files to Create:**
- `src/components/PlayerCharacterSheet/ClickableRoll.jsx` (NEW)
- `src/components/PlayerCharacterSheet/ClickableRoll.css` (NEW)

**Tasks:**
1. Create ClickableRoll wrapper component
2. Wrap ability score modifiers
3. Wrap skill check modifiers
4. Wrap saving throw modifiers
5. Wrap attack roll buttons
6. Add hover indicators and cursor styles
7. Integrate with dice system (respect use3DDice setting)
8. Log rolls to dice panel

**Success Criteria:**
- ✅ Clicking any modifier rolls appropriate dice
- ✅ Hover shows dice icon indicator
- ✅ Respects user's dice preference (3D vs instant)
- ✅ All rolls logged to dice panel with character name
- ✅ No performance impact on sheet rendering

---

### Phase 5.4: Expandable Sections (Week 4)

**Files to Modify:**
- [`src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx`](src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx:1)
- [`src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx`](src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx:1)
- [`src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx`](src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx:1)
- [`src/models/PlayerCharacter.js`](src/models/PlayerCharacter.js:1)
- [`src/context/GameContext.jsx`](src/context/GameContext.jsx:1)

**Files to Create:**
- `src/components/PlayerCharacterSheet/ExpandableSection.jsx` (NEW)
- `src/components/PlayerCharacterSheet/ExpandableSection.css` (NEW)

**Tasks:**
1. Create ExpandableSection component
2. Add expandedSections to character settings structure
3. Wrap class features list in expandable section
4. Wrap racial traits list in expandable section
5. Wrap feats list in expandable section
6. Wrap spell level sections in expandable sections
7. Wrap inventory categories in expandable sections
8. Add smooth expand/collapse animations
9. Persist expansion states to character data

**Success Criteria:**
- ✅ All feature/trait sections collapsible
- ✅ Expansion state persists per-character
- ✅ Smooth animations on expand/collapse
- ✅ Item count shown in collapsed state
- ✅ Default states configurable per section

---

## Accessibility Considerations

### Keyboard Navigation

**Requirements:**
- All clickable stats must be keyboard accessible (Tab to focus, Enter to roll)
- Keyboard shortcuts must not break screen reader functionality
- Focus indicators visible for all interactive elements

**Implementation:**
```jsx
<div
  className="clickable-roll"
  onClick={handleClick}
  onKeyPress={(e) => e.key === 'Enter' && handleClick(e)}
  tabIndex={0}
  role="button"
  aria-label={`Roll ${label}`}
>
  {children}
</div>
```

### ARIA Labels

**Requirements:**
- All interactive elements need descriptive ARIA labels
- Expandable sections need aria-expanded state
- Keyboard shortcut help needs proper heading structure

**Example:**
```jsx
<div
  className="expandable-section"
  aria-expanded={isExpanded}
  aria-controls={`section-content-${sectionId}`}
>
  <button
    className="section-header"
    onClick={toggleExpanded}
    aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${title}`}
  >
    {/* ... */}
  </button>
  <div id={`section-content-${sectionId}`}>
    {children}
  </div>
</div>
```

### Screen Reader Support

**Announcements:**
- Roll results should be announced to screen readers
- Expansion state changes should be announced
- Keyboard shortcuts should be discoverable

---

## Performance Considerations

### Event Listener Optimization

**Problem:** Global keyboard listeners on every component can cause performance issues.

**Solution:** Use a single global listener in PCSheetWindow, register/unregister shortcuts dynamically.

```javascript
// Centralized listener in PCSheetWindow
const [registeredShortcuts, setRegisteredShortcuts] = useState([]);

// Hook allows components to register shortcuts
export const useKeyboardShortcuts = ({ shortcuts }) => {
  const { registerShortcuts } = useContext(ShortcutContext);
  
  useEffect(() => {
    registerShortcuts(shortcuts);
    return () => unregisterShortcuts(shortcuts);
  }, [shortcuts]);
};
```

### Click Handler Optimization

**Problem:** Adding click handlers to every stat could slow down rendering.

**Solution:** Use event delegation on parent containers where possible.

```jsx
// Instead of handlers on each skill:
<div className="skills-list" onClick={handleSkillClick}>
  {skills.map(skill => (
    <div data-skill={skill.key} data-notation={skill.notation}>
      {/* ... */}
    </div>
  ))}
</div>
```

### Animation Performance

**Requirements:**
- Use CSS transforms for animations (GPU-accelerated)
- Avoid layout thrashing with will-change hints
- Limit animation duration to 300ms max

```css
.section-content {
  will-change: transform, opacity;
  transition: transform 0.3s ease, opacity 0.3s ease;
}
```

---

## Testing Strategy

### Unit Tests

**Hook Testing:**
```javascript
// test: src/hooks/useKeyboardShortcuts.test.js
describe('useKeyboardShortcuts', () => {
  it('should trigger action on correct key combination', () => {
    const mockAction = jest.fn();
    renderHook(() => useKeyboardShortcuts({
      shortcuts: [{ key: 'e', modifiers: ['ctrl'], action: mockAction }]
    }));

    fireEvent.keyDown(window, { key: 'e', ctrlKey: true });
    expect(mockAction).toHaveBeenCalled();
  });

  it('should not trigger on wrong modifiers', () => {
    const mockAction = jest.fn();
    renderHook(() => useKeyboardShortcuts({
      shortcuts: [{ key: 'e', modifiers: ['ctrl'], action: mockAction }]
    }));

    fireEvent.keyDown(window, { key: 'e', shiftKey: true });
    expect(mockAction).not.toHaveBeenCalled();
  });
});
```

**Component Testing:**
```javascript
// test: src/components/PlayerCharacterSheet/ClickableRoll.test.js
describe('ClickableRoll', () => {
  it('should show hover indicator on mouse enter', () => {
    const { container } = render(
      <ClickableRoll rollType="ability" notation="1d20+3" label="Strength">
        <div>+3</div>
      </ClickableRoll>
    );

    const element = container.querySelector('.clickable-roll');
    fireEvent.mouseEnter(element);
    expect(element.classList.contains('hover')).toBe(true);
  });

  it('should dispatch dice roll on click', () => {
    const mockDispatch = jest.fn();
    // ... test implementation
  });
});
```

### Integration Tests

**Keyboard Shortcut Flow:**
1. Open PC Sheet
2. Press Ctrl+E
3. Verify Edit Mode toggles
4. Press Ctrl+1
5. Verify Details tab activates
6. Press 1 (with favorite configured)
7. Verify favorite executes

**Click-to-Roll Flow:**
1. Open PC Sheet
2. Navigate to Details tab
3. Click Strength modifier
4. Verify dice roll (3D or instant based on settings)
5. Verify roll logged to dice panel
6. Verify roll shows character name and stat

### Manual Testing Checklist

- [ ] All keyboard shortcuts work on Windows (Ctrl)
- [ ] All keyboard shortcuts work on Mac (Cmd)
- [ ] Shortcuts don't interfere with browser (Ctrl+T, Ctrl+W, etc.)
- [ ] Click-to-roll works for all stat types
- [ ] Dice preference setting respected
- [ ] Expandable sections persist per-character
- [ ] Hotkey indicators visible on favorites
- [ ] Keyboard help accessible via Shift+?
- [ ] Tab navigation works for all interactive elements
- [ ] Screen reader announces roll results

---

## Migration Guide

### Updating Existing Characters

Existing character data needs to be migrated to include the new settings structure.

```javascript
// File: src/utils/characterMigration.js (ADDITIONS)

export const migrateToPhase5 = (character) => {
  // Add settings structure if missing
  if (!character.settings) {
    character.settings = {
      expandedSections: {
        classFeatures: true,
        racialTraits: true,
        feats: false,
        spells: true,
        inventory: false
      },
      display: {
        showHotkeyIndicators: true,
        showClickableIndicators: true
      }
    };
  }

  return character;
};

// Auto-migrate on load
export const loadCharacter = (characterData) => {
  let migrated = characterData;

  // Apply migrations in sequence
  if (!migrated.version || migrated.version < 5) {
    migrated = migrateToPhase5(migrated);
    migrated.version = 5;
  }

  return migrated;
};
```

---

## Future Enhancements (Phase 6+)

### Advanced Features

**Custom Hotkey Bindings:**
- Allow users to customize keyboard shortcuts
- Visual keyboard layout for binding configuration
- Export/import hotkey profiles

**Quick Roll Menu (Spacebar):**
- Press Space to open radial menu of common rolls
- Mouse-free roll selection
- Configurable menu items

**Macro System:**
- Record sequences of actions as macros
- Bind macros to hotkeys or favorites
- Share macros with other players

**Roll Templates:**
- Pre-configured roll templates (advantage, disadvantage, critical)
- Custom roll modifiers (bless, bane, guidance)
- Situational bonus toggles

---

## File Summary

### New Files to Create

| File Path | Purpose | Lines Est. |
|-----------|---------|------------|
| `src/hooks/useKeyboardShortcuts.js` | Custom hook for keyboard shortcuts | 80 |
| `src/components/PlayerCharacterSheet/KeyboardShortcutHelp.jsx` | Help dialog component | 120 |
| `src/components/PlayerCharacterSheet/KeyboardShortcutHelp.css` | Help dialog styling | 100 |
| `src/components/PlayerCharacterSheet/ClickableRoll.jsx` | Clickable stat wrapper | 100 |
| `src/components/PlayerCharacterSheet/ClickableRoll.css` | Clickable stat styling | 60 |
| `src/components/PlayerCharacterSheet/ExpandableSection.jsx` | Accordion component | 90 |
| `src/components/PlayerCharacterSheet/ExpandableSection.css` | Accordion styling | 80 |
| `src/utils/characterMigration.js` | Character data migration | 50 |

### Files to Modify

| File Path | Changes Required | Complexity |
|-----------|------------------|------------|
| [`src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.jsx:1) | Add hotkey registration, help tooltip | Medium |
| [`src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx`](src/components/PlayerCharacterSheet/favorites/FavoriteItem.jsx:1) | Add hotkey badge display | Low |
| [`src/components/PlayerCharacterSheet/sidebar/FavoritesBar.css`](src/components/PlayerCharacterSheet/sidebar/FavoritesBar.css:1) | Hotkey indicator styling | Low |
| [`src/components/PlayerCharacterSheet/PCSheetWindow.jsx`](src/components/PlayerCharacterSheet/PCSheetWindow.jsx:1) | Global keyboard shortcuts | Medium |
| [`src/components/PlayerCharacterSheet/AbilityScore.jsx`](src/components/PlayerCharacterSheet/AbilityScore.jsx:1) | Wrap modifier in ClickableRoll | Low |
| [`src/components/PlayerCharacterSheet/tabs/details/SkillsList.jsx`](src/components/PlayerCharacterSheet/tabs/details/SkillsList.jsx:1) | Wrap modifiers in ClickableRoll | Low |
| [`src/components/PlayerCharacterSheet/tabs/details/SavingThrows.jsx`](src/components/PlayerCharacterSheet/tabs/details/SavingThrows.jsx:1) | Wrap modifiers in ClickableRoll | Low |
| [`src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx`](src/components/PlayerCharacterSheet/tabs/FeaturesTab.jsx:1) | Wrap lists in ExpandableSection | Low |
| [`src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx`](src/components/PlayerCharacterSheet/tabs/SpellsTab.jsx:1) | Wrap spell levels in ExpandableSection | Low |
| [`src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx`](src/components/PlayerCharacterSheet/tabs/InventoryTab.jsx:1) | Wrap categories in ExpandableSection | Low |
| [`src/models/PlayerCharacter.js`](src/models/PlayerCharacter.js:1) | Add settings structure | Low |
| [`src/context/GameContext.jsx`](src/context/GameContext.jsx:1) | Add keyboard shortcuts state | Low |

---

## Success Criteria

**Phase 5 is complete when:**

1. ✅ **Quick Action Bar Enhanced**
   - Favorites 1-8 executable via number keys
   - Hotkey indicators visible on each favorite
   - Keyboard help tooltip accessible

2. ✅ **Keyboard Shortcuts Functional**
   - Ctrl+E toggles Edit Mode
   - Ctrl+R rolls initiative
   - Ctrl+1-5 switch tabs
   - Shift+? opens help dialog
   - No interference with browser shortcuts

3. ✅ **Click-to-Roll Active**
   - Ability modifiers clickable
   - Skill checks clickable
   - Saving throws clickable
   - Attack rolls clickable
   - Respects user's dice preference (3D vs instant)
   - All rolls logged to dice panel

4. ✅ **Expandable Sections Working**
   - Class features collapsible
   - Racial traits collapsible
   - Feats collapsible
   - Spell levels collapsible
   - Inventory categories collapsible
   - Expansion state persists per-character
   - Smooth animations on expand/collapse

5. ✅ **Accessibility Compliance**
   - All interactive elements keyboard navigable
   - ARIA labels on all buttons/controls
   - Screen reader announces roll results
   - Focus indicators visible

6. ✅ **Performance Maintained**
   - No lag when rendering large character sheets
   - Keyboard listeners don't impact responsiveness
   - Animations run at 60fps

---

## Conclusion

Phase 5 transforms the Enhanced Player Character Sheet into a **highly interactive, keyboard-friendly tool** that respects player workflow preferences. By extending the existing FavoritesBar with hotkeys, adding modifier-based keyboard shortcuts, making stats clickable for instant rolls, and collapsing clutter with expandable sections, we create a sheet that feels responsive and alive.

**Key Architectural Decisions:**
- **Extend, Don't Replace**: Leverage existing FavoritesBar instead of creating redundant systems
- **User Preference First**: Respect dice system choice (3D vs instant) from global settings
- **Per-Character Persistence**: Store expansion states in character data for personalized layouts
- **Accessibility Built-In**: ARIA labels, keyboard navigation, and screen reader support from day one

**Next Steps:**
1. Review this architecture document with the team
2. Approve component designs and file structure
3. Switch to Code mode for Phase 5.1 implementation
4. Iterate through Phases 5.1 → 5.2 → 5.3 → 5.4
5. Conduct user acceptance testing with playtesters
6. Plan Phase 6 enhancements based on feedback

**This architecture is ready for Code mode implementation.**

---

*Document Version: 1.0*  
*Last Updated: 2025-11-14*  
*Author: Roo (AI Architecture Consultant)*