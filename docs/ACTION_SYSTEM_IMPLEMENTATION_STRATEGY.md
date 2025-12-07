# Action System Implementation Strategy
*Comprehensive Integration Plan for Combat and Out-of-Combat HUD Actions*

## Executive Summary

This document outlines the implementation strategy for integrating the designed combat and out-of-combat action systems into the existing Neon Strikers codebase. The approach uses feature flags to enable simultaneous development while maintaining backward compatibility and minimizing disruption to existing functionality.

## Current Architecture Analysis

### Existing Components
- **[`CharacterHUD.jsx`](src/components/HUD/CharacterHUD.jsx)**: 502 lines, contains basic action buttons (lines 205-260), expandable skills/equipment panels
- **[`CombatActionMenu.jsx`](src/components/Combat/CombatActionMenu.jsx)**: 106 lines, standalone combat menu with proper action integration
- **[`GameContext.jsx`](src/context/GameContext.jsx)**: 450 lines, comprehensive state management with combat state tracking
- **[`CombatSystem.js`](src/systems/CombatSystem.js)**: Defines COMBAT_ACTIONS constants and action logic
- **[`useDice.js`](src/hooks/useDice.js)**: 97 lines, handles skill checks and dice rolling integration

### Key Integration Points
1. **Panel System**: Existing slide-out mechanism for skills/equipment panels
2. **Combat State**: `combatState: 'inactive'|'active'` in GameContext
3. **Turn Management**: `currentTurnIndex` and `actionsTakenThisTurn` tracking
4. **Role Capabilities**: `canMelee`, `canInteract` properties on characters
5. **Theme Colors**: Character-specific theme colors for UI consistency

## Implementation Architecture

### 1. Feature Flag System

```javascript
// GameContext additions
settings: {
  // ... existing settings
  enableNewActionPanels: false,     // Feature flag for new system
  showLegacyButtons: true,          // Backward compatibility
  debugActionPanels: false         // Development debugging
}
```

**Integration Strategy:**
- Default to legacy system (`enableNewActionPanels: false`)
- Allow runtime toggle via settings menu
- Gradual rollout capability for testing

### 2. Component Architecture

```
src/components/Actions/
├── ActionPanelBase.jsx           // Shared panel logic and styling
├── CombatActionPanel.jsx         // Combat-specific actions
├── OutOfCombatActionPanel.jsx    // Exploration/social actions
├── ActionButton.jsx              // Reusable action button component
├── ContextualActions.jsx         // Dynamic environmental actions
├── SkillCheckInterface.jsx       // Enhanced skill rolling UI
├── DialogueSystem.jsx            // Multi-player dialogue interface
├── EnvironmentalEvents.jsx       // Global notifications
└── ActionPanels.css             // Comprehensive styling
```

### 3. State Management Extensions

#### GameContext Additions
```javascript
// Combat action panel state
combatActionPanelOpen: boolean
selectedCombatAction: string | null
availableCombatActions: string[]
combatActionTargetMode: string | null

// Out-of-combat action panel state  
outOfCombatActionPanelOpen: boolean
selectedOutOfCombatAction: string | null
nearbyInteractableObjects: InteractableObject[]
contextualActions: string[]

// Social interaction state
globalDialogueActive: boolean
currentDialogueSpeaker: string | null
dialogueOptions: DialogueOption[]

// Environmental interaction state
environmentalEvents: EnvironmentalEvent[]
individualDiscoveries: Map<string, Discovery[]>
proximityDetectionEnabled: boolean
```

#### New Action Types
```javascript
// Combat actions (extend existing COMBAT_ACTIONS)
COMBAT_ACTIONS = {
  MOVE: 'move',
  STRIKE: 'strike', 
  SHOOT: 'shoot',
  THROW_GRENADE: 'throw_grenade',
  RELOAD: 'reload',
  REST: 'rest',
  INTERACT: 'interact'
}

// Out-of-combat actions
OUT_OF_COMBAT_ACTIONS = {
  MOVE: 'move',
  SEARCH: 'search',
  EXAMINE: 'examine', 
  USE_SKILL: 'use_skill',
  INVENTORY: 'inventory',
  STEALTH: 'stealth',
  SOCIAL: 'social',
  // Contextual actions
  HACK_TERMINAL: 'hack_terminal',
  FORCE_DOOR: 'force_door',
  TALK_TO_NPC: 'talk_to_npc',
  SEARCH_CONTAINER: 'search_container'
}
```

## Development Phases

### Phase 1: Foundation & Feature Flags (2-3 days)

#### 1.1 Feature Flag Infrastructure
```javascript
// GameContext.jsx updates
const defaultState = {
  // ... existing state
  settings: {
    // ... existing settings  
    enableNewActionPanels: false,
    showLegacyButtons: true,
    debugActionPanels: process.env.NODE_ENV === 'development'
  }
}
```

#### 1.2 Base Action Panel Component
```jsx
// ActionPanelBase.jsx
const ActionPanelBase = ({ 
  character, 
  corner, 
  isOpen, 
  onToggle, 
  children, 
  panelType = 'action' 
}) => {
  // Shared panel logic
  // Animation handling
  // Theme color management
  // Position calculation based on corner
}
```

#### 1.3 Integration Hook in CharacterHUD
```jsx
// CharacterHUD.jsx modifications
const CharacterHUD = ({ character, corner }) => {
  const { state } = useGame();
  const showNewPanels = state.settings.enableNewActionPanels;
  const showLegacy = state.settings.showLegacyButtons;

  return (
    <div className="character-hud">
      {/* Existing HUD content */}
      
      {/* Legacy action buttons - conditional */}
      {showLegacy && isCurrentTurn && (
        <div className="hud-actions legacy">
          {/* Existing action buttons */}
        </div>
      )}

      {/* New action panel system - conditional */}
      {showNewPanels && (
        <ActionPanelContainer 
          character={character} 
          corner={corner} 
        />
      )}
    </div>
  );
};
```

### Phase 2: Combat Action Panel (3-4 days)

#### 2.1 Combat Action Panel Component
```jsx
// CombatActionPanel.jsx
const CombatActionPanel = ({ character, corner, isCurrentTurn }) => {
  const { state, dispatch } = useGame();
  const actions = getAvailableCombatActions(character, state);
  const layout = getRoleSpecificLayout(character.role);

  return (
    <ActionPanelBase 
      character={character}
      corner={corner}
      isOpen={isCurrentTurn}
      panelType="combat"
    >
      <div className="combat-action-grid">
        {layout.map(row => (
          <div key={row.type} className="action-row">
            {row.actions.map(actionType => (
              <ActionButton
                key={actionType}
                action={actionType}
                character={character}
                available={actions.includes(actionType)}
                onClick={() => handleCombatAction(actionType)}
              />
            ))}
          </div>
        ))}
      </div>
      
      <ActionCounter 
        current={2 - state.actionsTakenThisTurn}
        max={2}
      />
      
      <EndTurnButton onEndTurn={handleEndTurn} />
    </ActionPanelBase>
  );
};
```

#### 2.2 Role-Specific Layout Logic
```javascript
// utils/actionLayouts.js
const getRoleSpecificLayout = (role) => {
  const layouts = {
    Gunner: [
      { type: 'primary', actions: ['MOVE', 'SHOOT'] },
      { type: 'secondary', actions: ['RELOAD', 'REST'] },
      { type: 'equipment', actions: ['THROW_GRENADE', null] }
    ],
    Enforcer: [
      { type: 'primary', actions: ['MOVE', 'SHOOT'] },
      { type: 'secondary', actions: ['STRIKE', 'RELOAD'] },
      { type: 'equipment', actions: ['THROW_GRENADE', 'REST'] }
    ],
    Brute: [
      { type: 'primary', actions: ['MOVE', 'STRIKE'] },
      { type: 'secondary', actions: ['SHOOT', 'RELOAD'] },
      { type: 'equipment', actions: ['THROW_GRENADE', 'REST'] }
    ],
    Medic: [
      { type: 'primary', actions: ['MOVE', 'SHOOT'] },
      { type: 'secondary', actions: ['RELOAD', 'REST'] },
      { type: 'specialist', actions: ['THROW_GRENADE', 'INTERACT'] }
    ]
  };
  return layouts[role] || layouts.Gunner;
};
```

#### 2.3 Combat System Integration
```javascript
// CombatActionPanel.jsx
const handleCombatAction = async (actionType) => {
  if (state.actionsTakenThisTurn >= 2) return;
  
  // Use existing CombatSystem logic
  const combatSystem = new CombatSystem(state, dispatch);
  
  try {
    switch (actionType) {
      case COMBAT_ACTIONS.MOVE:
        // Trigger movement mode
        dispatch({ type: 'SET_MOVEMENT_MODE', payload: true });
        break;
        
      case COMBAT_ACTIONS.SHOOT:
        // Trigger targeting mode
        dispatch({ type: 'SET_TARGETING_MODE', payload: 'ranged' });
        break;
        
      case COMBAT_ACTIONS.STRIKE:
        // Trigger melee targeting
        dispatch({ type: 'SET_TARGETING_MODE', payload: 'melee' });
        break;
        
      case COMBAT_ACTIONS.REST:
        // Execute rest action with dice roll
        const result = await combatSystem.rest(character);
        showDiceResult(result);
        incrementActions();
        break;
        
      // ... other actions
    }
  } catch (error) {
    console.error('Combat action failed:', error);
  }
};
```

### Phase 3: Out-of-Combat Action Panel (4-5 days)

#### 3.1 Out-of-Combat Panel Component
```jsx
// OutOfCombatActionPanel.jsx
const OutOfCombatActionPanel = ({ character, corner }) => {
  const { state } = useGame();
  const [nearbyObjects, setNearbyObjects] = useState([]);
  const isOutOfCombat = state.combatState !== 'active';

  useEffect(() => {
    if (isOutOfCombat && state.proximityDetectionEnabled) {
      const objects = detectNearbyObjects(character, state);
      setNearbyObjects(objects);
    }
  }, [character.gridX, character.gridY, isOutOfCombat]);

  const contextualActions = getContextualActions(character, nearbyObjects);
  const coreActions = getCoreOutOfCombatActions(character);

  return (
    <ActionPanelBase
      character={character}
      corner={corner}
      isOpen={isOutOfCombat}
      panelType="exploration"
    >
      <div className="out-of-combat-action-grid">
        <div className="core-actions">
          {coreActions.map(action => (
            <ActionButton
              key={action}
              action={action}
              character={character}
              available={true}
              onClick={() => handleOutOfCombatAction(action)}
            />
          ))}
        </div>
        
        {contextualActions.length > 0 && (
          <div className="contextual-actions">
            <h5>Nearby</h5>
            {contextualActions.map(action => (
              <ActionButton
                key={action}
                action={action}
                character={character}
                available={true}
                contextual={true}
                onClick={() => handleContextualAction(action)}
              />
            ))}
          </div>
        )}
      </div>
      
      <StatusDisplay status="Exploring" />
    </ActionPanelBase>
  );
};
```

#### 3.2 Proximity Detection System
```javascript
// utils/proximityDetection.js
export const detectNearbyObjects = (character, gameState) => {
  const range = 2; // Grid squares
  const objects = [];
  
  // Check doors
  gameState.doors?.forEach(door => {
    const distance = calculateGridDistance(character, door);
    if (distance <= range) {
      objects.push({
        type: 'door',
        id: door._id,
        locked: door.ds === 2,
        electronic: door.door === 1, // Electronic doors
        distance,
        gridX: door.c[0],
        gridY: door.c[1]
      });
    }
  });
  
  // Check interactive elements from map data
  // ... additional object detection
  
  return objects;
};

export const getContextualActions = (character, nearbyObjects) => {
  const actions = [];
  
  nearbyObjects.forEach(obj => {
    switch (obj.type) {
      case 'door':
        if (obj.locked && character.role === 'Brute') {
          actions.push('FORCE_DOOR');
        }
        if (obj.electronic && character.canInteract) {
          actions.push('HACK_DOOR');
        }
        if (!obj.locked) {
          actions.push('OPEN_DOOR');
        }
        break;
        
      case 'terminal':
        if (character.canInteract) {
          actions.push('HACK_TERMINAL');
        }
        actions.push('EXAMINE_TERMINAL');
        break;
        
      // ... additional object types
    }
  });
  
  return [...new Set(actions)]; // Remove duplicates
};
```

### Phase 4: Social & Dialogue System (3-4 days)

#### 4.1 Multi-Player Dialogue Interface
```jsx
// DialogueSystem.jsx
const DialogueSystem = ({ activeDialogue, allCharacters }) => {
  const { state, dispatch } = useGame();
  
  if (!state.globalDialogueActive) return null;

  return (
    <div className="dialogue-overlay">
      {allCharacters.map(character => (
        <DialoguePanel
          key={character.id}
          character={character}
          corner={character.hudCorner}
          isActiveSpeaker={state.currentDialogueSpeaker === character.id}
          dialogue={activeDialogue}
        />
      ))}
    </div>
  );
};

const DialoguePanel = ({ character, corner, isActiveSpeaker, dialogue }) => {
  const availableOptions = getDialogueOptions(character, dialogue);
  
  return (
    <div className={`dialogue-panel ${corner} ${isActiveSpeaker ? 'active-speaker' : ''}`}>
      <div className="dialogue-header">
        <h4>{dialogue.npcName}</h4>
        <div className="speaker-status">
          {isActiveSpeaker ? `${character.role} speaking` : 'Listening'}
        </div>
      </div>
      
      <div className="dialogue-text">
        {dialogue.currentText}
      </div>
      
      {isActiveSpeaker && (
        <div className="dialogue-options">
          {availableOptions.map(option => (
            <button
              key={option.id}
              className="dialogue-option"
              onClick={() => handleDialogueChoice(option)}
            >
              {option.text}
              {option.skillCheck && (
                <span className="skill-requirement">
                  ({option.skillCheck.skill} {option.skillCheck.difficulty}+)
                </span>
              )}
            </button>
          ))}
          
          <button
            className="dialogue-option pass-turn"
            onClick={() => passSpeakingTurn()}
          >
            Let someone else speak
          </button>
        </div>
      )}
    </div>
  );
};
```

#### 4.2 Social Action Integration
```javascript
// socialActions.js
export const initiateSocialInteraction = (initiatingCharacter, targetNpc, allCharacters) => {
  return {
    type: 'START_DIALOGUE',
    payload: {
      globalDialogueActive: true,
      currentDialogueSpeaker: initiatingCharacter.id,
      activeDialogue: {
        npcId: targetNpc.id,
        npcName: targetNpc.name,
        currentText: targetNpc.initialDialogue,
        conversationState: 'greeting'
      },
      participatingCharacters: allCharacters.map(c => c.id)
    }
  };
};

export const getDialogueOptions = (character, dialogue) => {
  const baseOptions = dialogue.options || [];
  const roleSpecificOptions = [];
  
  // Add role-specific dialogue options
  switch (character.role) {
    case 'Enforcer':
      roleSpecificOptions.push({
        id: 'intimidate',
        text: 'Show authority and demand compliance',
        skillCheck: { skill: 'social', difficulty: 8 },
        roleSpecific: true
      });
      break;
      
    case 'Medic':
      roleSpecificOptions.push({
        id: 'medical_assistance',
        text: 'Offer medical help',
        skillCheck: { skill: 'tech', difficulty: 6 },
        roleSpecific: true
      });
      break;
      
    // ... other roles
  }
  
  return [...baseOptions, ...roleSpecificOptions];
};
```

### Phase 5: Integration & Polish (2-3 days)

#### 5.1 CSS Styling & Animations
```css
/* ActionPanels.css */

/* Base panel styling */
.action-panel-base {
  position: absolute;
  width: 200px;
  height: 100%;
  background: rgba(0, 0, 0, 0.9);
  border: 2px solid var(--theme-color);
  border-radius: 8px;
  transform: translateX(-100%);
  transition: transform 0.4s ease-out;
  z-index: 10;
}

.action-panel-base.open {
  transform: translateX(0);
}

.action-panel-base.exploration {
  width: 220px; /* Wider for more actions */
}

/* Combat action grid */
.combat-action-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
}

.action-row {
  display: flex;
  gap: 6px;
}

/* Action buttons */
.action-button {
  background: rgba(var(--theme-color-rgb), 0.1);
  border: 2px solid var(--theme-color);
  border-radius: 6px;
  color: var(--theme-color);
  padding: 8px 12px;
  font-size: 12px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 0 5px rgba(var(--theme-color-rgb), 0.3);
}

.action-button:hover {
  background: rgba(var(--theme-color-rgb), 0.3);
  box-shadow: 0 0 15px var(--theme-color);
  transform: translateY(-2px);
}

.action-button.disabled {
  opacity: 0.3;
  border-color: #666;
  color: #666;
  cursor: not-allowed;
  box-shadow: none;
}

.action-button.contextual {
  background: linear-gradient(135deg,
    rgba(var(--theme-color-rgb), 0.2),
    rgba(255, 255, 255, 0.1)
  );
  animation: contextualGlow 2s ease-in-out infinite;
}

@keyframes contextualGlow {
  0%, 100% { box-shadow: 0 0 10px rgba(var(--theme-color-rgb), 0.6); }
  50% { box-shadow: 0 0 20px var(--theme-color); }
}

/* Dialogue system */
.dialogue-panel {
  position: fixed;
  width: 300px;
  height: 200px;
  background: rgba(0, 0, 0, 0.95);
  border: 3px solid #fff;
  border-radius: 12px;
  padding: 16px;
  z-index: 100;
  box-shadow: 0 0 30px rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(10px);
}

.dialogue-panel.top-left {
  top: 20px;
  left: 20px;
}

.dialogue-panel.top-right {
  top: 20px;
  right: 20px;
}

.dialogue-panel.bottom-left {
  bottom: 20px;
  left: 20px;
}

.dialogue-panel.bottom-right {
  bottom: 20px;
  right: 20px;
}

/* Responsive positioning for panels */
.action-panel-base.top-left,
.action-panel-base.bottom-left {
  left: 260px; /* After HUD width */
}

.action-panel-base.top-right,
.action-panel-base.bottom-right {
  right: 260px;
  transform: translateX(100%);
}

.action-panel-base.top-right.open,
.action-panel-base.bottom-right.open {
  transform: translateX(0);
}
```

#### 5.2 Settings Integration
```jsx
// Menu.jsx additions
const ActionPanelSettings = () => {
  const { state, updateSettings } = useGame();
  
  return (
    <div className="settings-section">
      <h3>Action Panel System</h3>
      
      <label>
        <input
          type="checkbox"
          checked={state.settings.enableNewActionPanels}
          onChange={(e) => updateSettings({ 
            enableNewActionPanels: e.target.checked 
          })}
        />
        Enable New Action Panels
      </label>
      
      <label>
        <input
          type="checkbox"
          checked={state.settings.showLegacyButtons}
          onChange={(e) => updateSettings({ 
            showLegacyButtons: e.target.checked 
          })}
        />
        Show Legacy Action Buttons
      </label>
      
      <label>
        <input
          type="checkbox"
          checked={state.settings.proximityDetectionEnabled}
          onChange={(e) => updateSettings({ 
            proximityDetectionEnabled: e.target.checked 
          })}
        />
        Enable Environmental Interactions
      </label>
    </div>
  );
};
```

## Risk Mitigation Strategies

### 1. Backward Compatibility
- **Default State**: New system disabled by default
- **Legacy Preservation**: Keep existing action buttons functional
- **Gradual Migration**: Allow users to test new system alongside old
- **Fallback Mechanism**: Automatic fallback to legacy on errors

### 2. Performance Considerations
- **Proximity Detection**: Throttled to run max once per second
- **Component Mounting**: Lazy loading of action panels
- **Event Listeners**: Proper cleanup in useEffect hooks
- **State Updates**: Batched updates for contextual actions

### 3. Testing Strategy
- **Unit Tests**: Individual action button components
- **Integration Tests**: Panel visibility and state management
- **User Testing**: Feature flag allows selective rollout
- **Regression Testing**: Verify existing combat system still works

### 4. Development Dependencies
- **No Breaking Changes**: Existing CharacterHUD.jsx functionality preserved
- **Additive Changes**: New components don't modify existing files
- **State Management**: Extensions to GameContext are additive
- **CSS Isolation**: New styles won't conflict with existing

## Implementation Timeline

### Week 1: Foundation
- Days 1-2: Feature flag system and base components
- Days 3-4: Combat action panel core functionality
- Day 5: Integration testing and refinement

### Week 2: Enhancement
- Days 1-2: Out-of-combat action panel
- Days 3-4: Proximity detection and contextual actions
- Day 5: CSS styling and animations

### Week 3: Social Systems
- Days 1-2: Dialogue system foundation
- Days 3-4: Multi-player interface and social actions
- Day 5: Integration testing and polish

### Week 4: Polish & Deploy
- Days 1-2: Settings integration and user controls
- Days 3-4: Performance optimization and edge cases
- Day 5: Documentation and rollout preparation

## Success Metrics

### Functional Requirements
- [ ] Combat actions work identically to current CombatActionMenu
- [ ] Out-of-combat actions integrate with existing skill system
- [ ] Environmental interactions respond to character proximity
- [ ] Social system displays to all players simultaneously
- [ ] Feature flags allow seamless toggling between systems

### Performance Requirements
- [ ] No performance degradation with new system enabled
- [ ] Proximity detection runs efficiently without lag
- [ ] Panel animations are smooth at 60fps
- [ ] Memory usage remains within acceptable bounds

### User Experience Requirements
- [ ] Intuitive role-specific action layouts
- [ ] Clear visual feedback for available/disabled actions
- [ ] Responsive design works at all HUD scales
- [ ] Contextual actions appear and disappear smoothly

## Conclusion

This implementation strategy provides a comprehensive roadmap for integrating the designed combat and out-of-combat action systems while maintaining full backward compatibility. The feature flag approach allows for safe development, testing, and gradual rollout without disrupting existing functionality.

The phased approach ensures that each component is properly tested and integrated before moving to the next, while the modular architecture allows for future enhancements and maintenance. The risk mitigation strategies address the key concerns of performance, compatibility, and user experience.

By following this strategy, the development team can deliver a rich, role-aware action system that enhances the multiplayer tabletop experience while preserving the reliability and functionality of the existing codebase.