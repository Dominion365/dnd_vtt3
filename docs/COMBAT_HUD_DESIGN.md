# Combat Action HUD Design Document

## Overview

This document defines the design for integrating combat actions directly into the character HUDs, replacing both the existing basic HUD action buttons and the standalone CombatActionMenu. The combat interface expands contextually within each character's HUD during their active turn.

## Design Principles

### 1. Contextual Expansion
- Combat panel only appears during the character's active turn
- Automatically expands using existing panel slide mechanism
- Collapses when turn ends or no actions remaining

### 2. Role-Aware Interface
- Button layout adapts to character capabilities (`canMelee`, `canInteract`)
- Visual hierarchy emphasizes role-appropriate actions
- Equipment-dependent actions show availability status

### 3. Space Efficiency
- Leverages existing HUD panel system (slides out like Skills/Equipment)
- Maintains 4-corner layout without overlap
- Consistent with current HUD visual design

## Technical Specifications

### Panel Dimensions
- **Width**: 200px (slightly wider than skills panel for button grid)
- **Height**: Matches main HUD height (100%)
- **Positioning**: Uses existing panel slide system based on HUD corner

### Button Layout Grid
```
┌──────────────────────┐
│   COMBAT ACTIONS     │
├──────────────────────┤
│ [PRIMARY] [PRIMARY]  │  80px × 35px each
│ [SECOND]  [SECOND]   │  75px × 30px each
│ [SPECIAL] [UTILITY]  │  75px × 30px each
│ [SPECIALIST ACTION]  │  Full width × 25px
├──────────────────────┤
│ Actions: X/2         │  Status display
│ [END TURN]           │  Full width × 35px
└──────────────────────┘
```

## Combat Actions Mapping

### Core Actions (from CombatSystem.js)
1. **MOVE** - Movement up to 4 squares (universal)
2. **STRIKE** - Melee attack in adjacent square (role-specific)
3. **SHOOT** - Ranged attack with equipped weapon (universal)
4. **THROW_GRENADE** - Explosive attack, range 6 (equipment-dependent)
5. **RELOAD** - Reload equipped weapon (weapon-dependent)
6. **REST** - Gain SP/HP via survival roll (universal)
7. **INTERACT** - Use objects, heal allies (role-specific)

### Action Categories
- **Primary**: MOVE, SHOOT (always prominent)
- **Secondary**: STRIKE, RELOAD, GRENADE, REST
- **Specialist**: INTERACT (Medic only)

## Role-Specific Button Configurations

### Gunner (Ranged Specialist)
**Capabilities**: `canMelee: false, canInteract: false`
**Theme Color**: Cyan (#00FFFF)
**HUD Corner**: top-left

```
┌──────────────────────┐
│   GUNNER ACTIONS     │
├──────────────────────┤
│ [MOVE]    [SHOOT]    │ ← Primary actions
│ [RELOAD]  [REST]     │ ← Support actions  
│ [GRENADE] [ ---- ]   │ ← Equipment slot
├──────────────────────┤
│ Actions: 2/2         │
│ [END TURN]           │
└──────────────────────┘
```

### Enforcer (Close Combat)
**Capabilities**: `canMelee: true, canInteract: false`
**Theme Color**: Magenta (#FF00FF)
**HUD Corner**: bottom-left

```
┌──────────────────────┐
│   ENFORCER ACTIONS   │
├──────────────────────┤
│ [MOVE]    [SHOOT]    │ ← Primary actions
│ [STRIKE]  [RELOAD]   │ ← Combat actions
│ [GRENADE] [REST]     │ ← Support actions
├──────────────────────┤
│ Actions: 2/2         │
│ [END TURN]           │
└──────────────────────┘
```

### Brute (Melee Specialist)  
**Capabilities**: `canMelee: true, canInteract: false`
**Theme Color**: Gold (#FFA500)
**HUD Corner**: bottom-right

```
┌──────────────────────┐
│    BRUTE ACTIONS     │
├──────────────────────┤
│ [MOVE]    [STRIKE]   │ ← Melee priority
│ [SHOOT]   [RELOAD]   │ ← Backup ranged
│ [GRENADE] [REST]     │ ← Support actions
├──────────────────────┤
│ Actions: 2/2         │
│ [END TURN]           │
└──────────────────────┘
```

### Medic (Support Specialist)
**Capabilities**: `canMelee: false, canInteract: true`
**Theme Color**: Neon Green (#00FF00)
**HUD Corner**: top-right

```
┌──────────────────────┐
│    MEDIC ACTIONS     │
├──────────────────────┤
│ [MOVE]    [SHOOT]    │ ← Primary actions
│ [RELOAD]  [REST]     │ ← Support actions
│ [GRENADE] [INTERACT] │ ← Special + utility
├──────────────────────┤
│ Actions: 2/2         │
│ [END TURN]           │
└──────────────────────┘
```

## Visual Design Specifications

### Button States

#### Available State
```css
.combat-action-btn {
  background: rgba(var(--theme-color-rgb), 0.1);
  border: 2px solid var(--theme-color);
  color: var(--theme-color);
  box-shadow: 0 0 5px rgba(var(--theme-color-rgb), 0.3);
}

.combat-action-btn:hover {
  background: rgba(var(--theme-color-rgb), 0.3);
  box-shadow: 0 0 15px var(--theme-color);
  transform: translateY(-2px);
}
```

#### Disabled State  
```css
.combat-action-btn--disabled {
  opacity: 0.3;
  border-color: #666;
  color: #666;
  cursor: not-allowed;
  box-shadow: none;
}
```

#### Selected State
```css
.combat-action-btn--selected {
  background: var(--theme-color);
  color: #000;
  box-shadow: 0 0 20px var(--theme-color);
  animation: pulse 1s infinite;
}
```

#### Equipment Required State
```css
.combat-action-btn--needs-equipment {
  border-style: dashed;
  opacity: 0.6;
}

.combat-action-btn--needs-equipment::after {
  content: "⚠";
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 10px;
  color: orange;
}
```

### Button Icons and Labels

| Action | Icon | Label | Description |
|--------|------|-------|-------------|
| MOVE | 🏃 | MOVE | Movement action |
| STRIKE | 👊 | STRIKE | Melee attack |
| SHOOT | 🔫 | SHOOT | Ranged attack |
| THROW_GRENADE | 💣 | GRENADE | Explosive attack |
| RELOAD | 🔄 | RELOAD | Reload weapon |
| REST | 💤 | REST | Recover SP/HP |
| INTERACT | 🔧 | INTERACT | Use objects/heal |

## Interaction Flow Design

### 1. Turn Activation
```
Player Turn Starts
    ↓
Auto-expand Combat Panel
    ↓
Show available actions based on:
  - Character role capabilities
  - Equipment status
  - Resource availability (SP, ammo)
    ↓
Highlight primary actions
```

### 2. Action Selection
```
Player clicks action button
    ↓
Button enters "selected" state
    ↓
If requires target selection:
  - Cursor changes to crosshair
  - Valid targets highlighted
  - Game board shows range indicators
    ↓
Player confirms target OR cancels
    ↓
Execute action with dice rolling
    ↓
Update action counter
    ↓
Return to action selection OR end turn
```

### 3. Turn Completion
```
All actions used OR player clicks End Turn
    ↓
Collapse Combat Panel
    ↓
Advance to next player
    ↓
Expand Combat Panel for new active player
```

## Integration Points

### Existing Components
- **CharacterHUD.jsx**: Host component for combat panel
- **CombatSystem.js**: Action execution logic
- **useDice.js**: Dice rolling integration
- **DiceResult.jsx**: Result display
- **GameContext.jsx**: State management

### New CSS Classes
```css
/* Panel container */
.combat-panel { /* Based on .skills-panel */ }
.combat-panel.open { }

/* Button grid */
.combat-action-grid { }

/* Button variants */
.combat-action-btn { }
.combat-action-btn--primary { }
.combat-action-btn--secondary { }
.combat-action-btn--specialist { }

/* Button states */
.combat-action-btn--available { }
.combat-action-btn--disabled { }
.combat-action-btn--selected { }
.combat-action-btn--needs-equipment { }

/* Action counter */
.combat-actions-remaining { }

/* End turn button */
.combat-end-turn-btn { }
```

### State Management Extensions

#### GameContext Additions
```javascript
// Combat panel state
combatPanelOpen: boolean
selectedCombatAction: string | null
availableCombatActions: string[]

// Action tracking  
actionsRemainingThisTurn: number
combatActionsThisTurn: CombatAction[]
```

#### Action Availability Logic
```javascript
const getAvailableActions = (character, gameState) => {
  const actions = ['MOVE', 'SHOOT', 'REST'];
  
  if (character.canMelee) actions.push('STRIKE');
  if (character.canInteract) actions.push('INTERACT');
  if (character.inventory?.equipped?.grenade) actions.push('THROW_GRENADE');
  if (character.inventory?.equipped?.main_hand?.needsReload) actions.push('RELOAD');
  
  return actions;
};
```

## Animation and Transitions

### Panel Expansion
- **Duration**: 400ms (matches existing panels)
- **Easing**: ease-out
- **Direction**: Based on HUD corner (left/right slide)

### Button Interactions
- **Hover**: 200ms transform + glow
- **Selection**: Immediate state change + pulse animation
- **Disabled**: No transitions

### Turn Transitions
- **Panel Collapse**: 300ms slide-out
- **Panel Expand**: 400ms slide-in with 100ms delay

## Responsive Considerations

### Mobile/Small Screens
- Reduce button sizes proportionally
- Stack buttons vertically if needed
- Maintain touch-friendly 44px minimum touch targets

### HUD Scaling
- Respect existing `hudScale` setting
- Maintain button proportions at all scales
- Ensure text remains readable at minimum scale

## Implementation Priority

### Phase 1: Core Structure
1. Create combat panel component structure
2. Implement basic button grid layout
3. Add panel expand/collapse logic
4. Connect to turn system for auto-expansion

### Phase 2: Action Integration
1. Connect buttons to CombatSystem methods
2. Implement action availability logic
3. Add target selection integration
4. Connect dice rolling system

### Phase 3: Polish & States
1. Add all button states and animations
2. Implement role-specific layouts
3. Add equipment dependency checking
4. Polish visual design and transitions

This design provides a comprehensive, role-aware combat interface that integrates seamlessly with the existing HUD system while providing all the functionality of the current combat action menu in a more contextual and space-efficient manner.

---

# Out-of-Combat Actions HUD Design

## Overview

The out-of-combat action system extends the existing HUD design to provide comprehensive interaction capabilities when combat is not active. Unlike combat actions which are turn-based and restricted, out-of-combat actions allow free exploration, environmental interaction, social encounters, and skill usage without action economy limitations.

## Design Principles

### 1. Persistent Availability
- Out-of-combat panel remains accessible when `combatState !== 'active'`
- No turn restrictions or action limitations
- Players can act simultaneously and independently

### 2. Interaction Visibility Patterns
- **Individual Actions**: Personal interfaces (hacking, inventory, skill checks) shown only to acting player
- **Global Events**: Social interactions, dialogue, story events displayed to all four corners
- **Environmental Feedback**: Object interactions visible to all but controls limited to proximity

### 3. Contextual Activation
- Actions appear/disappear based on character proximity to interactive elements
- Role-specific capabilities determine available action sets
- Smart filtering prevents interface clutter

## Out-of-Combat Panel Structure

### Panel Dimensions
- **Width**: 220px (wider than combat panel for more actions)
- **Height**: Matches main HUD height (100%)
- **Positioning**: Uses existing panel slide system, appears opposite to skills/equipment panels

### Button Layout Grid
```
┌─────────────────────────┐
│   EXPLORATION ACTIONS   │
├─────────────────────────┤
│ [MOVE]     [SEARCH]     │  Core actions
│ [INTERACT] [EXAMINE]    │  Environmental
│ [USE_SKILL] [STEALTH]   │  Skill-based
│ [INVENTORY] [SOCIAL]    │  Management
├─────────────────────────┤
│ CONTEXTUAL ACTIONS      │  Dynamic section
│ [HACK_TERMINAL]         │  Appears when near
│ [TALK_TO_NPC]           │  interactive objects
│ [OPEN_CONTAINER]        │
├─────────────────────────┤
│ Status: Exploring       │
└─────────────────────────┘
```

## Core Out-of-Combat Actions

### Universal Actions (All Roles)
1. **MOVE** - Free movement without action cost restrictions
2. **SEARCH** - Perception checks to find hidden objects/secrets
3. **EXAMINE** - Get detailed information about objects/environment
4. **INTERACT** - Basic object interaction (doors, switches, containers)
5. **USE_SKILL** - Manual skill checks (stealth, agility, survival)
6. **INVENTORY** - Enhanced equipment management interface
7. **REST** - Healing/recovery without combat restrictions

### Environmental Interactions
1. **HACK_TERMINAL** - Complex tech skill sequences (Medic specialty)
2. **FORCE_LOCK** - Physical challenges (Brute specialty)
3. **BYPASS_SECURITY** - Stealth and tech combinations
4. **REPAIR_OBJECT** - Technical maintenance tasks
5. **INTIMIDATE_GUARD** - Social pressure (Enforcer specialty)
6. **SNEAK_PAST** - Stealth movement challenges

### Social Actions
1. **TALK_TO_NPC** - Initiate dialogue trees
2. **NEGOTIATE** - Persuasion-based interactions
3. **GATHER_INFO** - Information-gathering conversations
4. **LEADERSHIP** - Group coordination (role-dependent)

## Role-Specific Out-of-Combat Configurations

### Gunner (Tactical Specialist)
**Out-of-Combat Strengths**: Surveillance, ranged perception, tactical analysis
**Theme Color**: Cyan (#00FFFF)
**HUD Corner**: top-left

```
┌─────────────────────────┐
│   GUNNER EXPLORATION    │
├─────────────────────────┤
│ [MOVE]     [SEARCH]     │
│ [OVERWATCH] [EXAMINE]   │ ← Tactical positioning
│ [TECH_SCAN] [STEALTH]   │ ← Equipment-enhanced
│ [INVENTORY] [COORDINATE]│ ← Team leadership
├─────────────────────────┤
│ [SNIPER_POSITION]       │ ← When elevated terrain
│ [ELECTRONIC_SCAN]       │ ← Tech utility usage
├─────────────────────────┤
│ Status: Overwatch       │
└─────────────────────────┘
```

### Enforcer (Authority Specialist)
**Out-of-Combat Strengths**: Intimidation, crowd control, door breaching
**Theme Color**: Magenta (#FF00FF)
**HUD Corner**: bottom-left

```
┌─────────────────────────┐
│  ENFORCER OPERATIONS    │
├─────────────────────────┤
│ [MOVE]     [SEARCH]     │
│ [INTIMIDATE] [EXAMINE]  │ ← Social pressure
│ [BREACH]   [STEALTH]    │ ← Force entry
│ [INVENTORY] [COMMAND]   │ ← Authority actions
├─────────────────────────┤
│ [BREAK_DOWN_DOOR]       │ ← When near barriers
│ [QUESTION_SUSPECT]      │ ← Social encounters
├─────────────────────────┤
│ Status: On Patrol       │
└─────────────────────────┘
```

### Brute (Physical Specialist)
**Out-of-Combat Strengths**: Physical challenges, intimidation, barrier removal
**Theme Color**: Gold (#FFA500)
**HUD Corner**: bottom-right

```
┌─────────────────────────┐
│   BRUTE OPERATIONS      │
├─────────────────────────┤
│ [MOVE]     [SEARCH]     │
│ [FORCE]    [EXAMINE]    │ ← Physical solutions
│ [CLIMB]    [INTIMIDATE] │ ← Athletic abilities
│ [INVENTORY] [DEMOLISH]  │ ← Destructive options
├─────────────────────────┤
│ [LIFT_HEAVY_OBJECT]     │ ← Strength-based
│ [PUNCH_THROUGH_WALL]    │ ← Environmental
├─────────────────────────┤
│ Status: Ready           │
└─────────────────────────┘
```

### Medic (Support & Tech Specialist)
**Out-of-Combat Strengths**: Healing, hacking, technical analysis, stealth
**Theme Color**: Neon Green (#00FF00)
**HUD Corner**: top-right

```
┌─────────────────────────┐
│   MEDIC OPERATIONS      │
├─────────────────────────┤
│ [MOVE]     [SEARCH]     │
│ [HEAL]     [EXAMINE]    │ ← Medical abilities
│ [HACK]     [STEALTH]    │ ← Tech specialization
│ [INVENTORY] [ANALYZE]   │ ← Support functions
├─────────────────────────┤
│ [HACK_TERMINAL]         │ ← Tech interfaces
│ [TREAT_WOUNDS]          │ ← Medical care
│ [BYPASS_SECURITY]       │ ← Tech solutions
├─────────────────────────┤
│ Status: Analyzing       │
└─────────────────────────┘
```

## Contextual Action System

### Proximity Detection
- **Detection Range**: 2 grid squares (adjacent + 1 square away)
- **Object Types**: Doors, terminals, containers, NPCs, interactive elements
- **Visual Feedback**: Subtle glow on interactive objects when in range

### Action Availability Logic
```javascript
const getContextualActions = (character, nearbyObjects) => {
  const actions = [];
  
  nearbyObjects.forEach(obj => {
    switch(obj.type) {
      case 'door':
        if (obj.locked && character.role === 'Brute') actions.push('FORCE_DOOR');
        if (obj.electronic && character.canInteract) actions.push('HACK_DOOR');
        if (!obj.locked) actions.push('OPEN_DOOR');
        break;
        
      case 'terminal':
        if (character.canInteract) actions.push('HACK_TERMINAL');
        actions.push('EXAMINE_TERMINAL');
        break;
        
      case 'npc':
        actions.push('TALK_TO_NPC');
        if (character.role === 'Enforcer') actions.push('INTIMIDATE');
        if (character.role === 'Medic') actions.push('MEDICAL_ASSISTANCE');
        break;
        
      case 'container':
        actions.push('SEARCH_CONTAINER');
        if (obj.locked && character.role === 'Brute') actions.push('FORCE_CONTAINER');
        break;
    }
  });
  
  return actions;
};
```

## Skill Usage Integration

### Enhanced Skill Interface
- Leverages existing [`useDice.js`](src/hooks/useDice.js) hook
- Provides context-specific skill suggestions
- Shows role-appropriate skill bonuses

### Skill Check Scenarios
1. **Stealth Movement**: Stealth skill to avoid detection
2. **Lock Picking**: Agility + tool bonuses
3. **Information Gathering**: Social skills + role bonuses
4. **Technical Analysis**: Tech skill + equipment modifiers
5. **Physical Challenges**: Survival/Agility based on context

### Skill Check UI
```
┌─────────────────────────┐
│     SKILL CHECK         │
├─────────────────────────┤
│ [STEALTH]  2d12+1       │ ← Auto-calculated
│ [TECH]     2d12+2       │ ← With role bonus
│ [AGILITY]  1d12+0       │ ← Basic capability
│ [SURVIVAL] 2d12+1       │ ← Situational
├─────────────────────────┤
│ Suggested: STEALTH      │ ← Context hint
│ Difficulty: 9+          │ ← Standard threshold
└─────────────────────────┘
```

## Inventory Management Enhancements

### Out-of-Combat Inventory Features
- **Equipment Swapping**: Change loadouts freely
- **Item Usage**: Consume items without action restrictions
- **Repair/Maintenance**: Fix damaged equipment
- **Sharing**: Transfer items between party members

### Enhanced Equipment Panel
```
┌─────────────────────────┐
│   FIELD EQUIPMENT       │
├─────────────────────────┤
│ [Main] [Off] [Utility]  │ ← Quick slots
│ [Head] [Body] [Grenade] │ ← Armor/explosive
├─────────────────────────┤
│ FIELD ACTIONS           │
│ [SWAP_GEAR]            │ ← Change loadout
│ [USE_ITEM]             │ ← Consume supplies
│ [SHARE_ITEM]           │ ← Transfer to ally
│ [REPAIR]               │ ← Fix equipment
├─────────────────────────┤
│ Condition: Good         │ ← Equipment status
└─────────────────────────┘
```

## Social Interaction & Dialogue System

### Multi-Player Dialogue Display
When any character initiates social interaction, all four HUD corners show dialogue interface:

```
┌─────────────────────────┐
│      DIALOGUE           │  ← Shown to ALL players
├─────────────────────────┤
│ Security Guard:         │
│ "This area is restricted.│
│  Show me your ID."      │
├─────────────────────────┤
│ [SHOW_CREDENTIALS]      │ ← Only for initiating
│ [ATTEMPT_BLUFF]         │    player (Enforcer)
│ [BACK_AWAY]             │
│ [LET_SOMEONE_ELSE_TALK] │ ← Pass to another player
├─────────────────────────┤
│ Enforcer is speaking    │ ← Status indicator
└─────────────────────────┘
```

### Dialogue System Features
1. **Turn-Based Conversation**: Only one player speaks at a time
2. **Role-Specific Options**: Different choices based on character role
3. **Skill Integration**: Persuasion/intimidation skill checks
4. **Group Visibility**: All players see conversation progress
5. **Response Passing**: Players can yield speaking turn to others

## Environmental Storytelling & Events

### Global Event Notifications
Story events, environmental changes, and discoveries appear to all players:

```
┌─────────────────────────┐
│    ENVIRONMENTAL EVENT  │  ← Shown to ALL corners
├─────────────────────────┤
│ 🚨 ALERT: Security      │
│ cameras detected movement│
│ in the east corridor.   │
├─────────────────────────┤
│ The facility's lights   │
│ flicker ominously...    │
├─────────────────────────┤
│ [ACKNOWLEDGE]           │ ← Available to all
└─────────────────────────┘
```

### Personal Discovery Notifications
Individual findings shown only to discovering player:

```
┌─────────────────────────┐
│     DISCOVERY           │  ← Individual only
├─────────────────────────┤
│ 🔍 You notice a hidden  │
│ panel behind the desk.  │
├─────────────────────────┤
│ [EXAMINE_PANEL]         │ ← Action for discoverer
│ [CALL_OTHERS_OVER]      │ ← Share with team
│ [INVESTIGATE_ALONE]     │ ← Solo action
├─────────────────────────┤
│ Medic found secret      │ ← Role identification
└─────────────────────────┘
```

## State Management for Out-of-Combat

### GameContext Extensions
```javascript
// Out-of-combat state additions
outOfCombatPanelOpen: boolean
selectedOutOfCombatAction: string | null
nearbyInteractableObjects: InteractableObject[]
globalDialogueActive: boolean
currentDialogueSpeaker: string | null
environmentalEvents: EnvironmentalEvent[]
individualDiscoveries: Map<string, Discovery[]> // keyed by character ID

// Out-of-combat action tracking
skillCheckInProgress: boolean
inventoryManagementActive: boolean
socialInteractionActive: boolean
```

### Interactive Object Detection
```javascript
const detectNearbyObjects = (character, gameState) => {
  const range = 2; // Grid squares
  const objects = [];
  
  // Check doors
  gameState.doors.forEach(door => {
    const distance = calculateGridDistance(character, door);
    if (distance <= range) {
      objects.push({
        type: 'door',
        id: door.id,
        locked: door.ds === 2,
        electronic: door.hasElectronicLock,
        distance
      });
    }
  });
  
  // Check terminals, NPCs, containers, etc.
  // ... additional object detection logic
  
  return objects;
};
```

## Animation and Transition Specifications

### Panel Transitions
- **Out-of-Combat Panel Slide**: 400ms ease-out (matches existing panels)
- **Contextual Action Appearance**: 200ms fade-in when objects come in range
- **Skill Check UI**: 300ms slide-up from bottom of panel
- **Dialogue UI**: 500ms fade-in with slight scale animation (1.05 → 1.0)

### Visual Feedback
- **Interactive Object Highlight**: Subtle pulse animation (2s cycle)
- **Available Action Glow**: Soft glow with character theme color
- **Skill Check Success**: Brief green flash + success icon
- **Skill Check Failure**: Brief red flash + failure indication

### State Changes
- **Combat → Out-of-Combat**: 600ms transition delay to allow combat panel collapse
- **Individual → Global Dialogue**: 300ms cross-fade between interfaces
- **Environmental Event**: Urgent slide-down from top (400ms)

## Visual Design Specifications

### Out-of-Combat Button States

#### Available State
```css
.out-of-combat-action-btn {
  background: rgba(var(--theme-color-rgb), 0.15);
  border: 2px solid var(--theme-color);
  color: var(--theme-color);
  box-shadow: 0 0 8px rgba(var(--theme-color-rgb), 0.4);
  transition: all 0.3s ease;
}

.out-of-combat-action-btn:hover {
  background: rgba(var(--theme-color-rgb), 0.35);
  box-shadow: 0 0 18px var(--theme-color);
  transform: translateY(-1px);
}
```

#### Contextual Action State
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

### Dialogue Interface Styling
```css
.dialogue-panel {
  background: rgba(0, 0, 0, 0.95);
  border: 3px solid #fff;
  border-radius: 12px;
  box-shadow: 0 0 30px rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(10px);
}

.dialogue-speaker {
  color: var(--speaker-theme-color);
  font-weight: bold;
  text-shadow: 0 0 10px currentColor;
}

.dialogue-option {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  transition: all 0.2s ease;
}

.dialogue-option:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: #fff;
  transform: translateX(4px);
}
```

## Integration Points

### Existing System Connections
- **CharacterHUD.jsx**: Host component for out-of-combat panel
- **useDice.js**: Skill check integration
- **GameContext.jsx**: State management extensions
- **mapLoader.js**: Interactive object detection from map data
- **GameBoard.jsx**: Proximity detection and environmental interactions

### New Component Requirements
```
src/components/OutOfCombat/
├── OutOfCombatPanel.jsx
├── ContextualActions.jsx
├── SkillCheckInterface.jsx
├── DialogueSystem.jsx
├── EnvironmentalEvents.jsx
├── InventoryManager.jsx
└── SocialInteraction.jsx
```

### New CSS Classes
```css
/* Out-of-combat panel */
.out-of-combat-panel { }
.out-of-combat-panel.open { }

/* Action grid */
.out-of-combat-action-grid { }
.contextual-actions-section { }

/* Button variants */
.out-of-combat-action-btn { }
.contextual-action-btn { }
.skill-check-btn { }
.social-action-btn { }

/* Dialogue system */
.dialogue-panel { }
.dialogue-speaker { }
.dialogue-text { }
.dialogue-options { }
.dialogue-option { }

/* Environmental events */
.environmental-event { }
.global-notification { }
.individual-discovery { }

/* Enhanced inventory */
.field-equipment-panel { }
.equipment-action-btn { }
.item-transfer-interface { }
```

## Implementation Phases

### Phase 1: Core Out-of-Combat Structure
1. Create out-of-combat panel component
2. Implement basic action button grid
3. Add panel expand/collapse for non-combat states
4. Connect to existing skill system

### Phase 2: Environmental Interactions
1. Implement proximity detection system
2. Add contextual action appearance logic
3. Create environmental object interaction handlers
4. Integrate with existing door system

### Phase 3: Social & Dialogue Systems
1. Build dialogue interface component
2. Implement multi-player dialogue visibility
3. Add social action processing
4. Create conversation state management

### Phase 4: Enhanced Features
1. Add environmental event notifications
2. Implement individual discovery system
3. Enhanced inventory management
4. Polish animations and transitions

This comprehensive out-of-combat design extends the existing combat HUD system to provide rich exploration, social interaction, and environmental engagement capabilities while maintaining the established four-corner multiplayer interface paradigm.