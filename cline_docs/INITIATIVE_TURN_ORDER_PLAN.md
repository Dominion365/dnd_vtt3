# Initiative and Turn Order System Plan

## Overview
This document outlines the comprehensive plan for implementing an enhanced initiative and turn order system for the D&D VTT, specifically designed for the Gauntlet mode's tabletop play style with multiple players viewing from different corners.

---

## 1. Initiative Display System

### 1.1 On-Screen Initiative Tracker (Existing Enhancement)
**File:** `src/components/Initiative/InitiativeTracker.jsx`

The existing `InitiativeTracker` component already provides basic functionality. We need to enhance it with:

#### Current Features (Already Implemented):
- Portrait-based turn order display
- Click-to-highlight entity on map
- Position configuration (right-center, etc.)
- Rotation based on settings

#### Enhancements Needed:
- **Token Glow Animation**: When clicking a participant in the init list, their token should glow/pulse for ~1.5 seconds (already partially implemented with `highlightEntity`)
- **Visual Polish**: Add better visual indicators for current turn

### 1.2 Initiative Tab in HUD (Existing Enhancement)
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx`

The `InitiativeTab` component already exists with basic functionality.

#### Current Features:
- Shows initiative order
- Displays HP for players
- Shows descriptive health status for enemies ("Uninjured", "Barely Injured", etc.)
- Basic current turn highlighting

#### Enhancements Needed:
```jsx
// New InitiativeTab features to add:
- Click-to-highlight token functionality (matching InitiativeTracker behavior)
- Initiative score display
- Better visual differentiation between players/monsters
- Smooth animations for turn transitions
```

**Implementation:**
```jsx
const InitiativeTab = ({ state, currentCharacter, onHighlightEntity }) => {
  const turnOrder = state.turnOrder || [];
  
  const handleEntityClick = (entity) => {
    // Dispatch highlight action to make token glow
    onHighlightEntity(entity.id);
  };
  
  return (
    <div className="initiative-tab-content">
      {turnOrder.map((entity, idx) => {
        const isCurrent = idx === state.currentTurnIndex;
        const isPlayer = entity.isPlayer || state.playerCharacters?.has(entity.id);
        
        return (
          <div 
            key={entity.id}
            className={`initiative-row ${isCurrent ? 'current' : ''}`}
            onClick={() => handleEntityClick(entity)}
            style={{ cursor: 'pointer' }}
          >
            <div className="initiative-score">{entity.initiative || '-'}</div>
            <div className="initiative-portrait">
              <img src={entity.portraitPath || entity.tokenPath} alt={entity.name} />
            </div>
            <div className="initiative-name">{entity.name}</div>
            <div className="initiative-health">
              {isPlayer ? (
                <HealthBar current={entity.hp} max={entity.maxHp} />
              ) : (
                <span className="health-status">{getHealthStatus(entity.hp, entity.maxHp)}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
```

---

## 2. Turn Notification Popup System

### 2.1 TurnNotificationPanel Component (New)
**New File:** `src/components/TurnNotification/TurnNotificationPanel.jsx`

This is a new component that reuses the visual style of `BattleIntroOverlay` but in a smaller format, positioned at the top and bottom of the screen.

#### Design Specifications:
- **Size**: Much smaller than BattleIntroOverlay (~200-300px width)
- **Position**: Top and bottom center of screen (mirrored for tabletop viewing)
- **Rotation**: Top panel rotated 180° for opposite-side players
- **Auto-dismiss**: 3-5 seconds or tap to dismiss
- **Content Types**:
  - Player turn announcement
  - Monster turn announcement + action description

#### Component Structure:
```jsx
// src/components/TurnNotification/TurnNotificationPanel.jsx

import React, { useEffect, useState, useRef } from 'react';
import './TurnNotificationPanel.css';

const TurnNotificationPanel = ({
  entity,           // Current turn entity
  actionText,       // Monster action description (null for players)
  isPlayerTurn,     // Boolean
  duration = 4000,
  onComplete
}) => {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);
  
  // Auto-dismiss after duration
  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => {
        setVisible(false);
        onComplete?.();
      }, 500);
    }, duration);
    
    return () => clearTimeout(timer);
  }, [duration, onComplete]);
  
  if (!visible) return null;
  
  return (
    <div className={`turn-notification-overlay ${fadeOut ? 'fade-out' : 'fade-in'}`}>
      {/* Top panel (rotated for players at top) */}
      <TurnNotificationContent 
        entity={entity}
        actionText={actionText}
        isPlayerTurn={isPlayerTurn}
        rotated={true}
        position="top"
      />
      
      {/* Bottom panel (normal orientation) */}
      <TurnNotificationContent 
        entity={entity}
        actionText={actionText}
        isPlayerTurn={isPlayerTurn}
        rotated={false}
        position="bottom"
      />
    </div>
  );
};

const TurnNotificationContent = ({ entity, actionText, isPlayerTurn, rotated, position }) => (
  <div className={`turn-notification-panel ${position} ${rotated ? 'rotated' : ''}`}>
    <div className="turn-notification-token">
      <img src={entity.portraitPath || entity.tokenPath} alt={entity.name} />
    </div>
    <div className="turn-notification-info">
      <div className="turn-notification-name">{entity.name}</div>
      <div className="turn-notification-status">
        {isPlayerTurn ? (
          <span className="your-turn">YOUR TURN</span>
        ) : (
          <span className="monster-turn">{actionText || 'Taking action...'}</span>
        )}
      </div>
    </div>
  </div>
);

export default TurnNotificationPanel;
```

### 2.2 Monster Action Text Generator
**New File:** `src/utils/monsterActionTextGenerator.js`

This utility generates flavorful action descriptions for monster turns.

```javascript
// Template-based action text generation

const ACTION_TEMPLATES = {
  move_toward: [
    "{monster} moves toward {target}",
    "{monster} advances on {target}",
    "{monster} stalks toward {target}",
    "{monster} closes in on {target}"
  ],
  attack: [
    "{monster} uses {attack} on {target}",
    "{monster} strikes at {target} with {attack}",
    "{monster} attacks {target} with {attack}",
    "{monster}'s {attack} targets {target}"
  ],
  move_and_attack: [
    "{monster} moves toward {target} to attack",
    "{monster} charges at {target}",
    "{monster} rushes {target}"
  ],
  dash: [
    "{monster} dashes",
    "{monster} sprints across the battlefield",
    "{monster} makes a rapid movement"
  ],
  retreat: [
    "{monster} retreats",
    "{monster} falls back",
    "{monster} repositions defensively"
  ],
  healing: [
    "{monster} uses {item} on {target}",
    "{monster} applies {item} to {target}"
  ],
  special: [
    "{monster} attempts to grapple {target}",
    "{monster} tries to shove {target}",
    "{monster} positions for advantage"
  ]
};

export const generateMonsterActionText = (monster, action, target, attackName) => {
  const templates = ACTION_TEMPLATES[action.action] || ACTION_TEMPLATES.attack;
  const template = templates[Math.floor(Math.random() * templates.length)];
  
  return template
    .replace('{monster}', monster.name)
    .replace('{target}', target?.name || 'an enemy')
    .replace('{attack}', attackName || 'an attack')
    .replace('{item}', action.item?.name || 'an item');
};

// Common attack names for bestiary creatures
export const getMonsterAttackName = (monster) => {
  // Check monster's actions for attack names
  if (monster.actions && monster.actions.length > 0) {
    // Find a melee or ranged attack
    const attacks = monster.actions.filter(a => 
      a.name && (a.name.includes('Attack') || a.name.includes('Bite') || 
                 a.name.includes('Claw') || a.name.includes('Slam'))
    );
    if (attacks.length > 0) {
      return attacks[0].name;
    }
  }
  
  // Default attack names by creature type
  const defaultAttacks = {
    beast: 'Bite',
    humanoid: 'Weapon Attack',
    undead: 'Claw',
    dragon: 'Bite',
    construct: 'Slam',
    default: 'Attack'
  };
  
  return defaultAttacks[monster.type?.toLowerCase()] || defaultAttacks.default;
};
```

---

## 3. Player Turn HUD Glow Effect

### 3.1 HUD Glow Animation
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.css`

Add a glow animation to the player's HUD when their turn begins.

```css
/* Add to GauntletPlayerHUD.css */

@keyframes hudTurnGlow {
  0% {
    box-shadow: 0 0 10px rgba(var(--hud-glow-color), 0.3),
                0 0 20px rgba(var(--hud-glow-color), 0.2);
  }
  50% {
    box-shadow: 0 0 25px rgba(var(--hud-glow-color), 0.6),
                0 0 50px rgba(var(--hud-glow-color), 0.4),
                0 0 75px rgba(var(--hud-glow-color), 0.2);
  }
  100% {
    box-shadow: 0 0 10px rgba(var(--hud-glow-color), 0.3),
                0 0 20px rgba(var(--hud-glow-color), 0.2);
  }
}

.gauntlet-player-hud.turn-glow {
  animation: hudTurnGlow 1.5s ease-in-out 2; /* 2 pulses */
}

.gauntlet-player-hud.active-turn {
  border-color: rgba(var(--hud-glow-color), 0.8);
}
```

### 3.2 HUD Turn Glow Logic
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx`

Add state and effect to trigger glow animation on turn start.

```jsx
// Add to GauntletPlayerHUD component
const [showTurnGlow, setShowTurnGlow] = useState(false);
const prevTurnRef = useRef(false);

// Detect turn change and trigger glow
useEffect(() => {
  const wasMyTurn = prevTurnRef.current;
  prevTurnRef.current = isCurrentTurn;
  
  if (!wasMyTurn && isCurrentTurn) {
    // Just became my turn - trigger glow
    setShowTurnGlow(true);
    
    // Remove glow class after animation completes
    const timer = setTimeout(() => {
      setShowTurnGlow(false);
    }, 3000); // 1.5s * 2 pulses
    
    return () => clearTimeout(timer);
  }
}, [isCurrentTurn]);

// Add to hudClasses
const hudClasses = [
  'gauntlet-player-hud',
  corner,
  isRotated ? 'rotated' : '',
  isMinimized ? 'minimized' : '',
  isCurrentTurn ? 'active-turn' : '',
  showTurnGlow ? 'turn-glow' : '',  // NEW
  `font-${hudSettings.fontSize}`,
  `tint-${hudSettings.colorTint}`
].filter(Boolean).join(' ');
```

---

## 4. Chat Tab Integration

### 4.1 Combat Action Logging
**File:** `src/context/GameContext/reducers/uiReducer.js` (or dedicated chatReducer)

Monster actions, rolls, and combat events should be logged to the chat.

```javascript
// Action type for combat messages
case 'ADD_COMBAT_MESSAGE':
  return {
    ...state,
    rightPanel: {
      ...state.rightPanel,
      chatLogs: [
        ...state.rightPanel.chatLogs,
        {
          id: Date.now(),
          type: 'combat',
          sender: action.payload.sender,
          content: action.payload.content,
          rollData: action.payload.rollData, // Optional: { dice, rolls, total, modifier }
          timestamp: Date.now()
        }
      ]
    }
  };
```

### 4.2 Chat Tab Combat Sub-Tab Enhancement
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx` - ChatTab component

Enhance the combat sub-tab to show detailed roll information.

```jsx
const CombatMessage = ({ message }) => {
  const { sender, content, rollData } = message;
  
  return (
    <div className="combat-message">
      <span className="combat-sender">{sender}:</span>
      <span className="combat-action">{content}</span>
      {rollData && (
        <div className="combat-roll">
          <span className="roll-dice">{rollData.dice}</span>
          <span className="roll-result">
            [{rollData.rolls.join(', ')}]
            {rollData.modifier !== 0 && (
              <span className="roll-modifier">
                {rollData.modifier > 0 ? ` + ${rollData.modifier}` : ` - ${Math.abs(rollData.modifier)}`}
              </span>
            )}
            = <strong>{rollData.total}</strong>
          </span>
        </div>
      )}
    </div>
  );
};
```

---

## 5. 3D Dice Roll Display

### 5.1 Dice Roll Integration
The existing `DiceBox.jsx` and `DiceRollPopup.jsx` components already support 3D dice rolling with:
- Corner positioning for player HUDs
- Custom colors per player
- Result display with breakdown

### 5.2 Monster Dice Rolls
For monster turns, dice rolls should:
1. Display in center of screen (visible to all players)
2. Show in the `DiceRollPopup` with monster's token and name
3. Log results to chat

```jsx
// Dispatch action for monster roll
dispatch({
  type: 'SHOW_3D_DICE',
  payload: {
    notation: '1d20',
    autoRoll: true,
    position: 'center', // Center for monster rolls
    rollerId: monster.id,
    rollerName: monster.name,
    rollerToken: monster.portraitPath || monster.tokenPath,
    rollType: 'attack',
    rollLabel: `${attackName} Attack`,
    modifier: attackBonus,
    showPopup: true,
    popupDuration: 3000,
    onComplete: (result) => {
      // Log to chat
      dispatch({
        type: 'ADD_COMBAT_MESSAGE',
        payload: {
          sender: monster.name,
          content: `attacks ${target.name} with ${attackName}`,
          rollData: {
            dice: '1d20',
            rolls: result.rolls,
            modifier: attackBonus,
            total: result.total + attackBonus
          }
        }
      });
    }
  }
});
```

---

## 6. Crowd Favor Relocation

### 6.1 Remove from Main HUD Display
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx`

Remove the Crowd Favor widget from the main content area (currently in the Gauntlet Widgets section).

```jsx
// REMOVE this section from the content area:
{state.gauntletModeActive && (
  <div className="gauntlet-widgets">
    <div className="crowd-favor-widget">...</div>  // REMOVE
    {secretGoal && (...)}
  </div>
)}
```

### 6.2 Add to Equipment Tab
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx` - EquipmentTab

Add Crowd Favor display at the top of the Equipment tab.

```jsx
const EquipmentTab = ({ character, onOpenManagement, crowdFavor, gauntletMode }) => {
  return (
    <div className="equipment-tab-content">
      {/* Crowd Favor - Only in Gauntlet Mode */}
      {gauntletMode && (
        <div className="crowd-favor-compact">
          <span className="crowd-favor-label">🏟️ Crowd Favor:</span>
          <div className="crowd-favor-mini-bar">
            <div 
              className="crowd-favor-mini-fill"
              style={{ width: `${Math.min(100, crowdFavor)}%` }}
            />
          </div>
          <span className="crowd-favor-value">{crowdFavor}/100</span>
        </div>
      )}
      
      {/* Existing equipment content... */}
    </div>
  );
};
```

---

## 7. Ability Scores in Skills Tab

### 7.1 Ability Scores Display
**File:** `src/components/GauntletHUD/GauntletPlayerHUD.jsx` - SkillsTab

Add ability scores display at the top of the Skills tab with the ability to make checks/saves.

```jsx
const ABILITY_SCORES = [
  { key: 'strength', abbrev: 'STR', label: 'Strength' },
  { key: 'dexterity', abbrev: 'DEX', label: 'Dexterity' },
  { key: 'constitution', abbrev: 'CON', label: 'Constitution' },
  { key: 'intelligence', abbrev: 'INT', label: 'Intelligence' },
  { key: 'wisdom', abbrev: 'WIS', label: 'Wisdom' },
  { key: 'charisma', abbrev: 'CHA', label: 'Charisma' }
];

const SkillsTab = ({ character, onRoll }) => {
  const getAbilityModifier = (abilityKey) => {
    const score = character?.abilityScores?.[abilityKey]?.base || 10;
    return Math.floor((score - 10) / 2);
  };
  
  const getSaveModifier = (abilityKey) => {
    const baseMod = getAbilityModifier(abilityKey);
    const isProficient = character?.savingThrows?.[abilityKey]?.proficient;
    const profBonus = character?.proficiencyBonus || 2;
    return isProficient ? baseMod + profBonus : baseMod;
  };
  
  const handleAbilityCheck = (ability) => {
    const modifier = getAbilityModifier(ability.key);
    onRoll(`${ability.abbrev} Check`, modifier, 'ability');
  };
  
  const handleSavingThrow = (ability) => {
    const modifier = getSaveModifier(ability.key);
    onRoll(`${ability.abbrev} Save`, modifier, 'save');
  };
  
  return (
    <div className="skills-tab-content">
      {/* Ability Scores Section */}
      <div className="ability-scores-section">
        <div className="ability-scores-grid">
          {ABILITY_SCORES.map(ability => {
            const score = character?.abilityScores?.[ability.key]?.base || 10;
            const modifier = getAbilityModifier(ability.key);
            const saveModifier = getSaveModifier(ability.key);
            const hasSaveProf = character?.savingThrows?.[ability.key]?.proficient;
            
            return (
              <div key={ability.key} className="ability-score-box">
                <div className="ability-abbrev">{ability.abbrev}</div>
                <div className="ability-value">{score}</div>
                <div className="ability-modifier">
                  {modifier >= 0 ? `+${modifier}` : modifier}
                </div>
                <div className="ability-actions">
                  <button 
                    className="ability-btn check"
                    onClick={() => handleAbilityCheck(ability)}
                    title={`${ability.label} Check`}
                  >
                    🎲
                  </button>
                  <button 
                    className={`ability-btn save ${hasSaveProf ? 'proficient' : ''}`}
                    onClick={() => handleSavingThrow(ability)}
                    title={`${ability.label} Save (${saveModifier >= 0 ? '+' : ''}${saveModifier})`}
                  >
                    🛡️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Divider */}
      <div className="skills-divider">
        <span>Skills</span>
      </div>
      
      {/* Existing skills list... */}
      <div className="skills-list">
        {SKILLS_CONFIG.map(({ key, label, ability }) => (...))}
      </div>
    </div>
  );
};
```

### 7.2 Ability Scores CSS
```css
/* Add to GauntletPlayerHUD.css */

.ability-scores-section {
  padding: 8px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  margin-bottom: 8px;
}

.ability-scores-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.ability-score-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.ability-abbrev {
  font-size: 10px;
  font-weight: bold;
  color: var(--hud-text-secondary);
  letter-spacing: 1px;
}

.ability-value {
  font-size: 18px;
  font-weight: bold;
  color: var(--hud-text-primary);
}

.ability-modifier {
  font-size: 12px;
  color: var(--hud-accent-color);
}

.ability-actions {
  display: flex;
  gap: 4px;
  margin-top: 4px;
}

.ability-btn {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.ability-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

.ability-btn.proficient {
  background: rgba(var(--hud-accent-color-rgb), 0.3);
  border: 1px solid var(--hud-accent-color);
}

.skills-divider {
  display: flex;
  align-items: center;
  margin: 8px 0;
  color: var(--hud-text-secondary);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.skills-divider::before,
.skills-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.2);
  margin: 0 8px;
}
```

---

## 8. Implementation Phases

### Phase 1: Core Turn Notification System
1. Create `TurnNotificationPanel` component
2. Create `monsterActionTextGenerator` utility
3. Integrate with turn advancement in `combatReducer`
4. Add HUD glow effect on player's turn

### Phase 2: Enhanced Initiative Tab ✅ COMPLETED
1. ✅ Add click-to-highlight functionality
2. ✅ Improve visual styling
3. ✅ Add initiative score display
4. ✅ Add portrait images for entities

### Phase 3: Chat Integration
1. Add combat message action type
2. Create `CombatMessage` component
3. Integrate monster actions with chat log

### Phase 4: Dice Roll Integration ✅ COMPLETED
1. ✅ Configure monster rolls to show in center
2. ✅ Add roll logging to chat
3. ✅ Support 3D dice for all roll types
4. ✅ Created diceRollIntegration.js utility for unified dice rolling
5. ✅ Updated WeaponSystem.js with 3D dice integration
6. ✅ Enhanced LogsPanel with combat roll data display
7. ✅ Fixed DiceRollPopup prop name mismatch (hudColor)
8. ✅ Verified App.jsx dice rendering integration
9. ✅ Verified uiReducer SHOW_3D_DICE handling
10. ✅ Verified gameState diceState initialization

### Phase 5: UI Cleanup ✅ COMPLETED
1. ✅ Move Crowd Favor to Equipment tab (compact widget)
2. ✅ Add Ability Scores to Skills tab with Check/Save buttons
3. ✅ CSS styling for new components

---

## 9. State Changes Required

### 9.1 New State Fields
```javascript
// Add to gameState.js initialState
turnNotification: {
  visible: false,
  entity: null,
  actionText: null,
  isPlayerTurn: false
}
```

### 9.2 New Action Types
```javascript
// Combat reducer actions
'SHOW_TURN_NOTIFICATION'
'HIDE_TURN_NOTIFICATION'
'ADD_COMBAT_MESSAGE'

// UI reducer actions  
'TRIGGER_HUD_GLOW'
```

---

## 10. File Summary

### New Files:
- `src/components/TurnNotification/TurnNotificationPanel.jsx`
- `src/components/TurnNotification/TurnNotificationPanel.css`
- `src/utils/monsterActionTextGenerator.js`

### Modified Files:
- `src/components/GauntletHUD/GauntletPlayerHUD.jsx` (SkillsTab, EquipmentTab, InitiativeTab, ChatTab)
- `src/components/GauntletHUD/GauntletPlayerHUD.css`
- `src/components/Initiative/InitiativeTracker.jsx` (minor enhancements)
- `src/context/GameContext/reducers/combatReducer.js`
- `src/context/GameContext/reducers/uiReducer.js`
- `src/context/GameContext/gameState.js`
- `src/systems/EnemyAI.js` (add action text generation)

---

## 11. Testing Checklist

- [ ] Turn notification appears at top AND bottom of screen
- [ ] Top notification is rotated 180° for opposite-side players
- [ ] Monster action text is descriptive and varies
- [ ] Player HUD glows when their turn starts
- [ ] Clicking entity in initiative list highlights their token
- [ ] Combat messages appear in chat
- [ ] Dice rolls display correctly for both players and monsters
- [ ] Crowd Favor only appears in Equipment tab
- [ ] Ability scores appear in Skills tab
- [ ] Ability checks and saves can be rolled from Skills tab
