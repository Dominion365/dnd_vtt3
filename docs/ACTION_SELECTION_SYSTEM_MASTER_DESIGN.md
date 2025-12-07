# Neon Strikers Action Selection System - Master Design Document

*Comprehensive Reference for Implementing Advanced Character HUD Action Mechanics*

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Architecture Overview](#system-architecture-overview)
3. [User Experience Flow](#user-experience-flow)
4. [Technical Specifications](#technical-specifications)
5. [Implementation Roadmap](#implementation-roadmap)
6. [Integration Points](#integration-points)
7. [Visual Design Standards](#visual-design-standards)
8. [Component Architecture](#component-architecture)
9. [State Management](#state-management)
10. [Feature Implementation Phases](#feature-implementation-phases)
11. [Cross-References](#cross-references)

---

## Executive Summary

### Vision Statement

The Neon Strikers Action Selection System represents a comprehensive transformation of character interaction mechanics, evolving from basic HUD action buttons to a sophisticated, role-aware interface that seamlessly integrates combat and out-of-combat capabilities. This system provides players with contextual, intuitive action selection that enhances the tactical depth and narrative richness of the multiplayer tabletop experience.

### Key Innovations

1. **Contextual Action Panels**: Dynamic interfaces that expand within each character's HUD corner during their active turn (combat) or when out-of-combat exploration is active
2. **Role-Specific Layouts**: Customized button arrangements and action availability based on character roles (Gunner, Enforcer, Brute, Medic)
3. **Environmental Interaction System**: Proximity-based detection of interactive objects with contextual action suggestions
4. **Multi-Player Social Interface**: Shared dialogue and environmental event displays across all four HUD corners
5. **Seamless State Transitions**: Smooth transitions between combat and exploration modes with appropriate action availability

### Business Value

- **Enhanced Player Engagement**: Rich interaction possibilities increase immersion and tactical decision-making
- **Role Differentiation**: Clear mechanical differences between character roles improve replay value
- **Narrative Integration**: Social and environmental systems support deeper storytelling
- **Accessibility**: Intuitive visual design makes complex mechanics approachable for new players
- **Scalability**: Modular architecture supports future content and feature expansion

### Scope of Transformation

The system replaces and extends:
- **Current**: Basic HUD action buttons with limited functionality
- **Current**: Standalone [`CombatActionMenu.jsx`](src/components/Combat/CombatActionMenu.jsx) component
- **Future**: Comprehensive action selection integrated directly into character HUDs
- **Future**: Rich out-of-combat interaction capabilities
- **Future**: Multi-player social and environmental engagement systems

---

## System Architecture Overview

### High-Level Architecture

```mermaid
graph TB
    subgraph "Game State Management"
        GC[GameContext.jsx]
        TS[TurnSystem.js]
        CS[CombatSystem.js]
    end
    
    subgraph "Character HUD System"
        HUD[CharacterHUD.jsx]
        APC[ActionPanelContainer.jsx]
    end
    
    subgraph "Action Panel Components"
        CAP[CombatActionPanel.jsx]
        OCAP[OutOfCombatActionPanel.jsx]
        AB[ActionButton.jsx]
    end
    
    subgraph "Supporting Systems"
        DH[useDice.js Hook]
        PD[ProximityDetection.js]
        DS[DialogueSystem.jsx]
        EE[EnvironmentalEvents.jsx]
    end
    
    GC --> HUD
    TS --> APC
    CS --> CAP
    HUD --> APC
    APC --> CAP
    APC --> OCAP
    CAP --> AB
    OCAP --> AB
    PD --> OCAP
    DH --> CAP
    DH --> OCAP
    DS --> HUD
    EE --> HUD
```

### State Flow Architecture

```mermaid
stateDiagram-v2
    [*] --> OutOfCombat
    OutOfCombat --> CombatInitiative: Enemy Detected
    CombatInitiative --> CombatActive: Initiative Rolled
    CombatActive --> PlayerTurn: Turn Order
    PlayerTurn --> ActionSelection: Panel Expands
    ActionSelection --> ActionExecution: Action Selected
    ActionExecution --> ActionSelection: Action Complete
    ActionSelection --> TurnEnd: End Turn / No Actions
    TurnEnd --> NextPlayerTurn: Advance Turn
    NextPlayerTurn --> PlayerTurn: Next Player
    PlayerTurn --> CombatEnd: All Enemies Defeated
    CombatEnd --> OutOfCombat: Combat Resolved
    
    OutOfCombat --> SocialInteraction: NPC Encountered
    SocialInteraction --> OutOfCombat: Dialogue Complete
    
    OutOfCombat --> EnvironmentalEvent: Event Triggered
    EnvironmentalEvent --> OutOfCombat: Event Resolved
```

### Component Hierarchy

```
HUDContainer.jsx
└── CharacterHUD.jsx (×4, one per corner)
    ├── [Existing HUD Elements]
    ├── ActionPanelContainer.jsx
    │   ├── CombatActionPanel.jsx (when combatState === 'active')
    │   └── OutOfCombatActionPanel.jsx (when combatState !== 'active')
    │       ├── CoreActionsGrid.jsx
    │       ├── ContextualActions.jsx
    │       └── SkillCheckInterface.jsx
    ├── DialogueSystem.jsx (when globalDialogueActive)
    └── EnvironmentalEvents.jsx (for notifications)
```

---

## User Experience Flow

### Combat Action Flow

```mermaid
sequenceDiagram
    participant P as Player
    participant HUD as Character HUD
    participant CAP as Combat Action Panel
    participant CS as Combat System
    participant D as Dice System
    
    Note over P,D: Player's Turn Begins
    HUD->>CAP: Auto-expand panel
    CAP->>CAP: Show role-specific actions
    CAP->>CAP: Highlight available actions
    
    P->>CAP: Click action button
    CAP->>CAP: Enter "selected" state
    
    alt Requires Target
        CAP->>HUD: Show targeting cursor
        P->>HUD: Select target
        HUD->>CS: Validate target
        CS->>CAP: Confirm/reject target
    end
    
    CAP->>CS: Execute action
    CS->>D: Roll dice if needed
    D->>CS: Return results
    CS->>HUD: Show results
    CS->>CAP: Update action counter
    
    alt Actions Remaining
        CAP->>CAP: Return to action selection
    else No Actions
        CAP->>CAP: Show "End Turn" only
    end
    
    P->>CAP: End turn (optional)
    CAP->>HUD: Collapse panel
    HUD->>HUD: Advance to next player
```

### Out-of-Combat Interaction Flow

```mermaid
sequenceDiagram
    participant P as Player
    participant HUD as Character HUD
    participant OCAP as Out-of-Combat Panel
    participant PD as Proximity Detection
    participant SS as Skill System
    
    Note over P,SS: Exploration Mode Active
    HUD->>OCAP: Show exploration panel
    OCAP->>OCAP: Display core actions
    
    P->>HUD: Move character
    PD->>PD: Check nearby objects
    PD->>OCAP: Update contextual actions
    OCAP->>OCAP: Highlight new interactions
    
    P->>OCAP: Select contextual action
    OCAP->>SS: Determine skill requirement
    SS->>OCAP: Show skill check interface
    
    P->>SS: Confirm skill check
    SS->>SS: Roll dice
    SS->>OCAP: Return results
    OCAP->>HUD: Show outcome
    
    alt Success
        OCAP->>HUD: Execute interaction
        HUD->>HUD: Update game state
    else Failure
        OCAP->>HUD: Show failure message
    end
```

### Social Interaction Flow

```mermaid
sequenceDiagram
    participant P1 as Player 1
    participant P2 as Player 2  
    participant P3 as Player 3
    participant P4 as Player 4
    participant DS as Dialogue System
    participant NPC as NPC System
    
    P1->>DS: Initiate conversation
    DS->>DS: Set P1 as active speaker
    
    DS->>P1: Show dialogue options
    DS->>P2: Show "listening" interface
    DS->>P3: Show "listening" interface  
    DS->>P4: Show "listening" interface
    
    P1->>DS: Select dialogue option
    DS->>NPC: Process choice
    NPC->>DS: Return response
    
    DS->>P1: Show NPC response
    DS->>P2: Show NPC response
    DS->>P3: Show NPC response
    DS->>P4: Show NPC response
    
    alt Continue Conversation
        DS->>P1: Show new options
    else Pass Speaking Turn
        P1->>DS: "Let someone else speak"
        DS->>DS: Set P2 as active speaker
        DS->>P2: Show dialogue options
    end
```

---

## Technical Specifications

### Core Action Types

#### Combat Actions
Based on [`CombatSystem.js`](src/systems/CombatSystem.js) constants:

```javascript
COMBAT_ACTIONS = {
  MOVE: 'move',              // Universal - up to 4 squares
  SHOOT: 'shoot',            // Universal - ranged attack
  STRIKE: 'strike',          // Role-dependent - melee attack
  THROW_GRENADE: 'throw_grenade', // Equipment-dependent - explosive
  RELOAD: 'reload',          // Weapon-dependent - ammunition
  REST: 'rest',              // Universal - recover SP/HP
  INTERACT: 'interact'       // Role-dependent - use objects/heal
}
```

#### Out-of-Combat Actions
Extended action set for exploration and social interaction:

```javascript
OUT_OF_COMBAT_ACTIONS = {
  // Core exploration
  MOVE: 'move',              // Free movement without restrictions
  SEARCH: 'search',          // Perception checks for hidden items
  EXAMINE: 'examine',        // Detailed object inspection
  USE_SKILL: 'use_skill',    // Manual skill check initiation
  INVENTORY: 'inventory',    // Enhanced equipment management
  STEALTH: 'stealth',        // Stealth movement attempts
  
  // Environmental interactions (contextual)
  HACK_TERMINAL: 'hack_terminal',     // Tech skill sequences
  FORCE_DOOR: 'force_door',           // Physical barrier removal
  TALK_TO_NPC: 'talk_to_npc',         // Social interaction initiation
  SEARCH_CONTAINER: 'search_container', // Container investigation
  BYPASS_SECURITY: 'bypass_security',  // Tech/stealth combinations
  REPAIR_OBJECT: 'repair_object',      // Technical maintenance
  
  // Social actions
  NEGOTIATE: 'negotiate',             // Persuasion-based interactions
  INTIMIDATE: 'intimidate',           // Enforcer specialty
  MEDICAL_ASSISTANCE: 'medical_assistance', // Medic specialty
  GATHER_INFO: 'gather_info'          // Information collection
}
```

### Role-Specific Capabilities

Character roles determine action availability through capability flags:

```javascript
// From character configuration
const characterCapabilities = {
  Gunner: {
    canMelee: false,
    canInteract: false,
    specialties: ['ranged_combat', 'tactical_positioning', 'surveillance'],
    themeColor: '#00FFFF'
  },
  Enforcer: {
    canMelee: true,
    canInteract: false,
    specialties: ['authority', 'intimidation', 'crowd_control'],
    themeColor: '#FF00FF'
  },
  Brute: {
    canMelee: true,
    canInteract: false,
    specialties: ['physical_force', 'barrier_removal', 'heavy_lifting'],
    themeColor: '#FFA500'
  },
  Medic: {
    canMelee: false,
    canInteract: true,
    specialties: ['healing', 'hacking', 'technical_analysis'],
    themeColor: '#00FF00'
  }
}
```

### Panel Layout Specifications

#### Combat Panel Dimensions
- **Width**: 200px (optimized for button grid)
- **Height**: 100% (matches main HUD height)
- **Positioning**: Slides from appropriate side based on HUD corner
- **Animation**: 400ms ease-out expansion/collapse

#### Out-of-Combat Panel Dimensions  
- **Width**: 220px (wider for additional actions)
- **Height**: 100% (matches main HUD height)
- **Positioning**: Opposite side from skills/equipment panels
- **Animation**: 400ms ease-out with contextual action fade-ins

#### Button Grid Layout
Combat actions use a structured 2×3 grid with role-specific arrangements:

```
┌──────────────────────┐
│   [ROLE] ACTIONS     │
├──────────────────────┤
│ [PRIMARY] [PRIMARY]  │  ← Most common actions
│ [SECOND]  [SECOND]   │  ← Secondary actions
│ [SPECIAL] [UTILITY]  │  ← Role/equipment specific
├──────────────────────┤
│ Actions: X/2         │  ← Action counter
│ [END TURN]           │  ← Always available
└──────────────────────┘
```

---

## Implementation Roadmap

### Phase 1: Foundation & Feature Flags (2-3 days)

**Objectives:**
- Establish feature flag infrastructure for safe development
- Create base action panel component architecture
- Integrate with existing HUD system without disruption

**Deliverables:**
1. Feature flag system in [`GameContext.jsx`](src/context/GameContext.jsx)
2. `ActionPanelBase.jsx` component with shared functionality
3. Modified [`CharacterHUD.jsx`](src/components/HUD/CharacterHUD.jsx) with conditional rendering
4. Basic CSS framework for panel styling

**Success Criteria:**
- [ ] Feature flags allow runtime toggling between old/new systems
- [ ] New components integrate without breaking existing functionality
- [ ] Basic panel expand/collapse animation works in all HUD corners

### Phase 2: Combat Action Panel (3-4 days)

**Objectives:**
- Replace [`CombatActionMenu.jsx`](src/components/Combat/CombatActionMenu.jsx) functionality within HUD panels
- Implement role-specific action layouts
- Connect to existing [`CombatSystem.js`](src/systems/CombatSystem.js) logic

**Deliverables:**
1. `CombatActionPanel.jsx` with full action integration
2. `ActionButton.jsx` reusable component with state management
3. Role-specific layout logic and button configurations
4. Integration with existing dice rolling system ([`useDice.js`](src/hooks/useDice.js))

**Success Criteria:**
- [ ] All combat actions work identically to current system
- [ ] Role-specific layouts display correctly for each character
- [ ] Action availability updates based on equipment and capabilities
- [ ] Dice rolling integration functions properly

### Phase 3: Out-of-Combat Action Panel (4-5 days)

**Objectives:**
- Implement exploration and social interaction capabilities
- Create proximity detection for environmental interactions
- Build contextual action system

**Deliverables:**
1. `OutOfCombatActionPanel.jsx` with core exploration actions
2. `ProximityDetection.js` utility for environmental interaction
3. `ContextualActions.jsx` component for dynamic action appearance
4. Enhanced skill check interface integration

**Success Criteria:**
- [ ] Out-of-combat panel appears when combat is inactive
- [ ] Proximity detection works with existing door system
- [ ] Contextual actions appear/disappear based on character position
- [ ] Core exploration actions integrate with skill system

### Phase 4: Social & Dialogue System (3-4 days)

**Objectives:**
- Build multi-player dialogue interface
- Implement role-specific social options
- Create environmental event notification system

**Deliverables:**
1. `DialogueSystem.jsx` with multi-corner display
2. `SocialInteraction.jsx` component for NPC encounters
3. `EnvironmentalEvents.jsx` for global notifications
4. Role-specific dialogue option system

**Success Criteria:**
- [ ] Dialogue appears simultaneously in all four HUD corners
- [ ] Only active speaker sees dialogue options
- [ ] Role-specific social actions appear correctly
- [ ] Environmental events display to all players

### Phase 5: Integration & Polish (2-3 days)

**Objectives:**
- Complete CSS styling and animations
- Integrate settings controls
- Performance optimization and testing

**Deliverables:**
1. Complete `ActionPanels.css` with all visual states
2. Settings menu integration for feature controls
3. Performance optimization for proximity detection
4. Comprehensive testing and bug fixes

**Success Criteria:**
- [ ] All animations are smooth and performant
- [ ] Settings allow user control of new features
- [ ] No performance regression with new system enabled
- [ ] Feature parity with existing combat system

---

## Integration Points

### Existing System Connections

#### [`CharacterHUD.jsx`](src/components/HUD/CharacterHUD.jsx)
**Current Functionality:** 502 lines containing basic action buttons (lines 205-260), expandable panels for skills/equipment
**Integration Approach:** 
- Add conditional rendering for new action panel system
- Preserve existing HUD drag functionality and panel system
- Maintain current turn state management and visual feedback

**Key Integration Points:**
```javascript
// Lines 21-22: Turn state detection
const isCurrentTurn = state.combatState === 'active' &&
                      state.turnOrder[state.currentTurnIndex]?.id === character.id;

// Lines 83-93: Action handling that needs extension
const handleActionClick = (actionType) => {
  // Extend for new action system
};
```

#### [`CombatSystem.js`](src/systems/CombatSystem.js)
**Current Functionality:** Comprehensive combat action execution with dice integration
**Integration Approach:**
- Preserve all existing combat logic
- Extend action availability checking
- Maintain compatibility with current action execution flow

**Key Integration Points:**
```javascript
// Lines 9-18: COMBAT_ACTIONS constants (preserved)
// Lines 57-100: Action execution methods (extended, not modified)
// Performance methods for strike, shoot, rest (unchanged)
```

#### [`GameContext.jsx`](src/context/GameContext.jsx) 
**Current Functionality:** 450+ lines of comprehensive state management
**Integration Approach:**
- Add new state properties for action panel system
- Preserve all existing state management
- Extend settings object for new feature flags

**Required Extensions:**
```javascript
// New state properties
combatActionPanelOpen: boolean
outOfCombatActionPanelOpen: boolean
selectedCombatAction: string | null
nearbyInteractableObjects: InteractableObject[]
globalDialogueActive: boolean
environmentalEvents: EnvironmentalEvent[]

// Settings extensions
settings: {
  // ... existing settings
  enableNewActionPanels: false,
  showLegacyButtons: true,
  proximityDetectionEnabled: true
}
```

#### [`useDice.js`](src/hooks/useDice.js)
**Current Functionality:** 97 lines handling skill checks and dice rolling
**Integration Approach:**
- Extend for contextual skill suggestions
- Add support for role-specific skill bonuses
- Maintain compatibility with existing dice mechanics

#### Turn Management Integration
**TurnSystem.js Integration:**
- Hook into turn advance events for panel visibility
- Maintain existing turn order and action counting
- Extend action tracking for new action types

**Initiative System:**
- Preserve existing initiative rolling
- Extend for out-of-combat to combat transitions
- Support social interaction turn management

### Map and Environmental Integration

#### [`mapLoader.js`](src/utils/mapLoader.js) Integration
**Environmental Object Detection:**
- Leverage existing door system data structures
- Extend interactive object definitions in map data
- Integrate with proximity detection system

**Existing Door System:**
```javascript
// Existing door structure that will be extended
doors: [{
  id: string,
  c: [x, y],              // coordinates  
  ds: number,             // door state (0=open, 1=closed, 2=locked)
  electronic: boolean     // for hacking interactions
}]
```

#### Proximity Detection System
**Implementation Strategy:**
```javascript
const detectNearbyObjects = (character, gameState) => {
  const range = 2; // Grid squares
  
  // Check existing doors
  const nearbyDoors = gameState.doors.filter(door => 
    calculateGridDistance(character, door) <= range
  );
  
  // Future: Add terminals, NPCs, containers
  return processInteractableObjects(nearbyDoors, character);
};
```

---

## Visual Design Standards

### Unified Theme Integration

#### Color System
Each character role uses consistent theme colors across all interfaces:

```css
/* CSS Custom Properties for theme colors */
:root {
  --gunner-color: #00FFFF;      /* Cyan */
  --enforcer-color: #FF00FF;    /* Magenta */  
  --brute-color: #FFA500;       /* Gold */
  --medic-color: #00FF00;       /* Neon Green */
}

/* Theme color RGB values for transparency effects */
.character-hud[data-role="Gunner"] {
  --theme-color: var(--gunner-color);
  --theme-color-rgb: 0, 255, 255;
}
```

#### Button State Standards

**Available State:**
```css
.action-button {
  background: rgba(var(--theme-color-rgb), 0.1);
  border: 2px solid var(--theme-color);
  color: var(--theme-color);
  box-shadow: 0 0 5px rgba(var(--theme-color-rgb), 0.3);
  transition: all 0.2s ease;
}
```

**Hover State:**
```css
.action-button:hover {
  background: rgba(var(--theme-color-rgb), 0.3);
  box-shadow: 0 0 15px var(--theme-color);
  transform: translateY(-2px);
}
```

**Disabled State:**
```css
.action-button--disabled {
  opacity: 0.3;
  border-color: #666;
  color: #666;
  cursor: not-allowed;
  box-shadow: none;
}
```

**Selected State:**
```css
.action-button--selected {
  background: var(--theme-color);
  color: #000;
  box-shadow: 0 0 20px var(--theme-color);
  animation: pulse 1s infinite;
}
```

**Equipment Required State:**
```css
.action-button--needs-equipment {
  border-style: dashed;
  opacity: 0.6;
}

.action-button--needs-equipment::after {
  content: "⚠";
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 10px;
  color: orange;
}
```

#### Contextual Action Styling
**Special styling for proximity-based actions:**
```css
.contextual-action-btn {
  background: linear-gradient(135deg,
    rgba(var(--theme-color-rgb), 0.2),
    rgba(255, 255, 255, 0.1)
  );
  border: 2px solid var(--theme-color);
  animation: contextualGlow 2s ease-in-out infinite;
}

@keyframes contextualGlow {
  0%, 100% { box-shadow: 0 0 10px rgba(var(--theme-color-rgb), 0.6); }
  50% { box-shadow: 0 0 20px var(--theme-color); }
}
```

### Animation Standards

#### Panel Transitions
```css
.action-panel-base {
  transform: translateX(-100%);
  transition: transform 0.4s ease-out;
}

.action-panel-base.open {
  transform: translateX(0);
}

/* Right-side panels */
.action-panel-base.top-right,
.action-panel-base.bottom-right {
  transform: translateX(100%);
}
```

#### Button Interactions
```css
/* Hover lift effect */
.action-button:hover {
  transform: translateY(-2px);
  transition: all 0.2s ease;
}

/* Click feedback */
.action-button:active {
  transform: translateY(0);
  transition: all 0.1s ease;
}
```

#### Dialogue System Styling
```css
.dialogue-panel {
  background: rgba(0, 0, 0, 0.95);
  border: 3px solid #fff;
  border-radius: 12px;
  box-shadow: 0 0 30px rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(10px);
  animation: dialogueAppear 0.5s ease-out;
}

@keyframes dialogueAppear {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```

---

## Component Architecture

### Component Hierarchy

```
src/components/Actions/
├── ActionPanelBase.jsx           # Shared panel logic and styling
├── CombatActionPanel.jsx         # Combat-specific actions
├── OutOfCombatActionPanel.jsx    # Exploration/social actions
├── ActionButton.jsx              # Reusable action button component
├── ContextualActions.jsx         # Dynamic environmental actions
├── SkillCheckInterface.jsx       # Enhanced skill rolling UI
├── DialogueSystem.jsx            # Multi-player dialogue interface
├── EnvironmentalEvents.jsx       # Global notifications
└── ActionPanels.css             # Comprehensive styling
```

### Core Component Specifications

#### ActionPanelBase.jsx
**Purpose:** Shared functionality for all action panels
**Props:**
```javascript
{
  character: Object,        // Character data
  corner: String,          // HUD corner position
  isOpen: Boolean,         // Panel visibility state
  onToggle: Function,      // Toggle handler
  children: ReactNode,     // Panel content
  panelType: String        // 'combat' | 'exploration' | 'dialogue'
}
```

**Responsibilities:**
- Panel positioning based on HUD corner
- Expand/collapse animation management
- Theme color application
- Shared keyboard navigation

#### ActionButton.jsx
**Purpose:** Reusable button component for all action types
**Props:**
```javascript
{
  action: String,          // Action type constant
  character: Object,       // Character data for capability checking
  available: Boolean,      // Action availability
  selected: Boolean,       // Currently selected state
  contextual: Boolean,     // Proximity-based action
  needsEquipment: Boolean, // Equipment dependency
  onClick: Function,       // Click handler
  disabled: Boolean        // Override disable state
}
```

**State Management:**
- Visual state (hover, active, disabled)
- Icon and label display
- Tooltip information
- Equipment requirement indicators

#### CombatActionPanel.jsx
**Purpose:** Combat action selection during active turns
**Integration Points:**
- [`CombatSystem.js`](src/systems/CombatSystem.js) action execution
- [`useDice.js`](src/hooks/useDice.js) for skill checks
- Turn management for action counting

**Key Features:**
- Role-specific button layouts
- Action availability checking
- Equipment dependency validation
- Turn action counter display
- End turn functionality

#### OutOfCombatActionPanel.jsx  
**Purpose:** Exploration and social actions outside combat
**Integration Points:**
- Proximity detection system
- Skill check interface
- Environmental object interaction
- Social interaction initiation

**Key Features:**
- Core exploration actions
- Contextual action section
- Skill check integration
- Inventory management access
- Social interaction triggers

---

## State Management

### GameContext Extensions

#### New State Properties
```javascript
// Action panel state
combatActionPanelOpen: boolean
outOfCombatActionPanelOpen: boolean  
selectedCombatAction: string | null
combatActionTargetMode: string | null

// Out-of-combat interaction state
nearbyInteractableObjects: InteractableObject[]
contextualActions: string[]
skillCheckInProgress: boolean

// Social interaction state  
globalDialogueActive: boolean
currentDialogueSpeaker: string | null
dialogueOptions: DialogueOption[]
participatingCharacters: string[]

// Environmental interaction state
environmentalEvents: EnvironmentalEvent[]
individualDiscoveries: Map<string, Discovery[]>
proximityDetectionEnabled: boolean

// Feature flags
settings: {
  // ... existing settings
  enableNewActionPanels: false,
  showLegacyButtons: true,
  debugActionPanels: false,
  proximityDetectionEnabled: true
}
```

#### Action Dispatchers
```javascript
// Action panel management
dispatch({ type: 'TOGGLE_COMBAT_PANEL', payload: { characterId, isOpen } })
dispatch({ type: 'SELECT_COMBAT_ACTION', payload: { action, characterId } })
dispatch({ type: 'SET_TARGETING_MODE', payload: { mode, characterId } })

// Out-of-combat actions  
dispatch({ type: 'UPDATE_NEARBY_OBJECTS', payload: { characterId, objects } })
dispatch({ type: 'ADD_CONTEXTUAL_ACTION', payload: { action, characterId } })
dispatch({ type: 'START_SKILL_CHECK', payload: { skill, character, context } })

// Social interactions
dispatch({ type: 'START_DIALOGUE', payload: { npc, initiatingCharacter, allCharacters } })
dispatch({ type: 'CHANGE_SPEAKER', payload: { newSpeakerId } })
dispatch({ type: 'SELECT_DIALOGUE_OPTION', payload: { option, speaker } })

// Environmental events
dispatch({ type: 'TRIGGER_ENVIRONMENTAL_EVENT', payload: { event, affectedCharacters } })
dispatch({ type: 'ADD_INDIVIDUAL_DISCOVERY', payload: { characterId, discovery } })
```

### Data Structures

#### InteractableObject
```javascript
{
  id: string,
  type: 'door' | 'terminal' | 'container' | 'npc',
  gridX: number,
  gridY: number,
  distance: number,
  properties: {
    locked?: boolean,
    electronic?: boolean,
    hackable?: boolean,
    conversationId?: string
  },
  requiredRole?: string,
  requiredEquipment?: string[]
}
```

#### DialogueOption
```javascript
{
  id: string,
  text: string,
  skillCheck?: {
    skill: string,
    difficulty: number,
    bonuses?: Object
  },
  roleSpecific?: boolean,
  requiresEquipment?: string[],
  consequences?: Object
}
```

#### EnvironmentalEvent
```javascript
{
  id: string,
  type: 'global' | 'individual',
  title: string,
  description: string,
  affectedCharacters: string[],
  actions?: DialogueOption[],
  dismissible: boolean,
  priority: 'low' | 'medium' | 'high'
}
```

---

## Feature Implementation Phases

### Development Timeline: 4 Weeks

#### Week 1: Foundation (5 days)
**Days 1-2: Feature Flag Infrastructure**
- Implement feature flag system in [`GameContext.jsx`](src/context/GameContext.jsx)
- Add settings controls in [`Menu.jsx`](src/components/Menu/Menu.jsx)
- Create `ActionPanelBase.jsx` component
- Basic integration hooks in [`CharacterHUD.jsx`](src/components/HUD/CharacterHUD.jsx)

**Days 3-4: Combat Action Panel Core**
- Build `CombatActionPanel.jsx` with role-specific layouts
- Create `ActionButton.jsx` reusable component
- Implement action availability logic
- Connect to existing [`CombatSystem.js`](src/systems/CombatSystem.js)

**Day 5: Integration Testing**
- Test feature flag toggling
- Verify backward compatibility
- Combat action functionality testing
- Performance impact assessment

#### Week 2: Enhanced Combat System (5 days)
**Days 1-2: Combat Action Completion**
- Complete all combat action integrations
- Implement action counter and turn management
- Add equipment dependency checking
- Role-specific action filtering

**Days 3-4: Out-of-Combat Foundation**
- Create `OutOfCombatActionPanel.jsx`
- Implement core exploration actions
- Basic proximity detection system
- Skill check interface integration

**Day 5: CSS Styling Foundation**
- Create comprehensive `ActionPanels.css`
- Implement all button states and animations
- Theme color integration
- Responsive design considerations

#### Week 3: Social & Environmental Systems (5 days)
**Days 1-2: Dialogue System**
- Build `DialogueSystem.jsx` with multi-corner display
- Implement speaker management
- Role-specific dialogue options
- NPC interaction framework

**Days 3-4: Environmental Interactions**
- Complete `ContextualActions.jsx`
- Proximity detection with existing door system
- Environmental event notifications
- Individual discovery system

**Day 5: Integration Testing**
- Multi-player dialogue testing
- Environmental interaction testing
- State management validation
- Cross-system integration verification

#### Week 4: Polish & Deployment (5 days)
**Days 1-2: Performance Optimization**
- Proximity detection throttling
- Component mounting optimization
- Memory usage optimization
- Animation performance tuning

**Days 3-4: User Experience Polish**
- Complete animation system
- Accessibility improvements
- Error handling and edge cases
- Settings menu completion

**Day 5: Documentation & Deployment**
- Final testing and bug fixes
- Documentation updates
- Deployment preparation
- User acceptance testing

### Success Metrics

#### Functional Requirements
- [ ] Combat actions maintain exact parity with current [`CombatActionMenu.jsx`](src/components/Combat/CombatActionMenu.jsx)
- [ ] Out-of-combat actions integrate seamlessly with [`useDice.js`](src/hooks/useDice.js)
- [ ] Environmental interactions respond correctly to character proximity
- [ ] Social system displays simultaneously across all four HUD corners
- [ ] Feature flags allow seamless switching between old and new systems

#### Performance Requirements  
- [ ] No measurable performance degradation with new system enabled
- [ ] Proximity detection operates efficiently without frame rate impact
- [ ] Panel animations maintain 60fps smoothness
- [ ] Memory usage remains within established bounds
- [ ] State updates batch properly to prevent excessive re-renders

#### User Experience Requirements
- [ ] Role-specific layouts provide intuitive action organization
- [ ] Visual feedback clearly indicates available, disabled, and selected states
- [ ] Responsive design maintains usability at all HUD scale settings
- [ ] Contextual actions appear and disappear with appropriate visual feedback
- [ ] Dialogue system provides clear indication of speaking turns and available options

---

## Cross-References

### Detailed Design Documents

1. **[`COMBAT_HUD_DESIGN.md`](docs/COMBAT_HUD_DESIGN.md)** - Comprehensive combat action panel design
   - Role-specific button configurations (lines 62-135)
   - Visual design specifications (lines 136-192) 
   - Interaction flow design (lines 206-251)
   - Out-of-combat action system (lines 370-909)

2. **[`ACTION_SYSTEM_IMPLEMENTATION_STRATEGY.md`](docs/ACTION_SYSTEM_IMPLEMENTATION_STRATEGY.md)** - Technical implementation details
   - Current architecture analysis (lines 8-23)
   - Component architecture specifications (lines 24-56)
   - Development phases breakdown (lines 115-543)
   - Risk mitigation strategies (lines 723-748)

### Key Source Files

1. **[`CharacterHUD.jsx`](src/components/HUD/CharacterHUD.jsx)** - Primary integration point
   - Current action button implementation (lines 83-93)
   - Turn state detection (lines 21-22)
   - HUD positioning and drag functionality

2. **[`CombatActionMenu.jsx`](src/components/Combat/CombatActionMenu.jsx)** - Component to be replaced
   - Action button definitions (lines 11-61)
   - Current action handling logic (lines 63-66)
   - UI structure to be integrated into HUDs

3. **[`CombatSystem.js`](src/systems/CombatSystem.js)** - Action execution logic
   - Combat action constants (lines 9-18)
   - Action execution methods (lines 57+)
   - Integration points for new system

4. **[`GameContext.jsx`](src/context/GameContext.jsx)** - State management foundation
   - Current state structure (lines 16-80)
   - Settings system (lines 50-69)
   - Extension points for new features

5. **[`useDice.js`](src/hooks/useDice.js)** - Skill check integration
   - Current dice rolling implementation
   - Skill check handling
   - Extension points for contextual skill suggestions

### Project Configuration Files

1. **[`NEON STRIKERS - DESIGN DOCUMENT.txt`](NEON STRIKERS - DESIGN DOCUMENT.txt)** - Overall game design context
   - Combat action definitions (lines 106-136)
   - Character role descriptions (lines 327-331)
   - Mission structure and gameplay flow

2. **[`package.json`](package.json)** - Dependencies and build configuration
3. **[`vite.config.js`](vite.config.js)** - Development environment setup

---

## Conclusion

This master design document represents the complete vision for transforming Neon Strikers' character interaction system from basic HUD buttons to a sophisticated, role-aware action selection interface. The design maintains full backward compatibility while introducing rich new capabilities for both combat and exploration gameplay.

### Key Achievements

1. **Comprehensive Integration**: Seamless integration with existing systems while providing extensive new functionality
2. **Role Differentiation**: Clear mechanical differences between character roles enhance strategic gameplay
3. **Environmental Richness**: Proximity-based interactions create immersive exploration experiences  
4. **Social Engagement**: Multi-player dialogue system supports collaborative storytelling
5. **Technical Excellence**: Modular architecture supports future expansion and maintenance

### Implementation Confidence

The detailed technical specifications, implementation strategy, and comprehensive testing plan provide high confidence for successful delivery. The feature flag approach ensures safe development and rollout, while the modular architecture supports incremental implementation and testing.

### Future Expansion Opportunities

The flexible architecture establishes a foundation for future enhancements:
- Additional character roles with unique capabilities
- Expanded environmental interaction types
- Complex multi-stage social encounters
- Dynamic mission objective systems
- Enhanced equipment interaction mechanics

This design represents a significant evolution in tactical RPG interface design, providing players with intuitive access to complex mechanics while maintaining the accessibility and visual appeal that makes Neon Strikers an engaging multiplayer experience.