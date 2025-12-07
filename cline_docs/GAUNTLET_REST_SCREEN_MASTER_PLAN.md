# 🏛️ Gauntlet Rest Screen - Master Implementation Plan

## Overview

The Gauntlet Rest Screen is the between-fights hub where players prepare for upcoming battles, interact with merchants, visit the tavern, walk the arena grounds, and engage with faction sponsors. This document serves as the master reference for the complete implementation.

---

## Table of Contents

1. [Design Philosophy](#design-philosophy)
2. [Architecture Overview](#architecture-overview)
3. [Screen Layout](#screen-layout)
4. [HUD Popup System](#hud-popup-system)
5. [Implementation Phases](#implementation-phases)
6. [File Structure](#file-structure)
7. [State Management](#state-management)
8. [Related Documentation](#related-documentation)

---

## Design Philosophy

### Core Principles

1. **Shared Table Play** - The game is designed for 4 players sitting around a shared screen/table
   - Top corner HUDs are rotated 180° so players can read from their side
   - Central UI elements must be readable from all orientations
   - All popups spawning from top HUDs must also be rotated 180°

2. **Combat-Centric Focus** - All items, activities, and choices should contribute to arena success
   - Merchants sell combat-relevant items
   - Tavern activities provide combat bonuses or gold for equipment
   - Random encounters offer combat advantages or story flavor

3. **Player Agency** - Each player has their own HUD with private activities
   - Secret sponsor missions
   - Individual haggling results
   - Personal storage/layaway system

4. **Risk vs Reward** - Many activities involve skill checks with meaningful consequences
   - Failed haggle can raise prices
   - Walking the grounds can result in debuffs
   - Sponsor missions can fail publicly

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     GAME SCREEN                              │
│  ┌─────────┐                              ┌─────────┐       │
│  │ TOP-LEFT│  ← 180° rotated              │TOP-RIGHT│ ←180° │
│  │   HUD   │                              │   HUD   │       │
│  └─────────┘                              └─────────┘       │
│                                                              │
│              ┌─────────────────────────┐                    │
│              │   REST PHASE SCREEN     │                    │
│              │   (Central, Rotatable)  │                    │
│              │   - Wave Info           │                    │
│              │   - Modifiers           │                    │
│              │   - Begin Combat        │                    │
│              └─────────────────────────┘                    │
│                                                              │
│  ┌─────────┐                              ┌─────────┐       │
│  │ BOT-LEFT│                              │BOT-RIGHT│       │
│  │   HUD   │                              │   HUD   │       │
│  └─────────┘                              └─────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
RestPhaseManager
├── RestPhaseScreen (central hub)
│   ├── WaveInfoPanel
│   ├── ModifiersPanel
│   └── ActionButtons (Rest/Heal, Begin Combat)
│
└── GauntletPlayerHUD (x4, one per corner)
    ├── RestActivitiesButton
    └── HudPopup (draggable, closable)
        ├── MerchantSelector
        │   ├── AlchemyMerchant
        │   ├── MagicItemsMerchant
        │   └── GeneralGoodsMerchant
        ├── TavernPanel
        ├── WalkTheGroundsPanel
        ├── SponsorPanel
        │   ├── MissionSelection
        │   └── DialogueScreen
        └── StoragePanel
```

---

## Screen Layout

### Central Rest Phase Screen

The central screen occupies the middle area, avoiding the corner HUDs. It uses the existing Glassmorphism styling.

```css
.rest-phase-screen {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 600px;
  max-width: 40vw;
  max-height: 60vh;
  /* Glassmorphism */
  background: rgba(20, 10, 40, 0.85);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(147, 112, 219, 0.3);
  border-radius: 16px;
}

/* Rotated state (when screen is flipped) */
.rest-phase-screen.rotated {
  transform: translate(-50%, -50%) rotate(180deg);
}
```

### HUD Popup Positioning

Popups spawn adjacent to their parent HUD:

| HUD Corner | Popup Position | Slide Direction |
|------------|----------------|-----------------|
| bottomLeft | Right of HUD | → slide right |
| bottomRight | Left of HUD | ← slide left |
| topLeft | Right of HUD | → slide right (rotated 180°) |
| topRight | Left of HUD | ← slide left (rotated 180°) |

---

## HUD Popup System

### Base HudPopup Component

```jsx
// HudPopup.jsx - Reusable draggable popup for HUD
const HudPopup = ({ 
  title,
  children, 
  corner,           // 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'
  onClose,
  initialPosition,  // Optional { x, y }
  width = 350,
  height = 'auto',
  zIndex = 1000
}) => {
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  const [position, setPosition] = useState(initialPosition || getDefaultPosition(corner));
  const [isDragging, setIsDragging] = useState(false);
  
  // ... drag handling logic
  
  return createPortal(
    <div 
      className={`hud-popup ${corner} ${isRotated ? 'rotated' : ''}`}
      style={{
        left: position.x,
        top: position.y,
        width,
        height,
        zIndex,
        transform: isRotated ? 'rotate(180deg)' : 'none'
      }}
    >
      <div className="hud-popup-header" onMouseDown={handleDragStart}>
        <span className="hud-popup-title">{title}</span>
        <button className="hud-popup-close" onClick={onClose}>✕</button>
      </div>
      <div className="hud-popup-content">
        {children}
      </div>
    </div>,
    document.body
  );
};
```

### Popup Styling

```css
.hud-popup {
  position: fixed;
  background: rgba(15, 5, 30, 0.95);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(147, 112, 219, 0.4);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  overflow: hidden;
}

.hud-popup.rotated {
  /* Content inside is rotated, so text reads correctly for top-side players */
}

.hud-popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: rgba(147, 112, 219, 0.15);
  cursor: grab;
  user-select: none;
}

.hud-popup-header:active {
  cursor: grabbing;
}

.hud-popup-close {
  background: rgba(239, 68, 68, 0.2);
  border: none;
  color: #ff6b6b;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 14px;
}
```

---

## Implementation Phases

### Phase 1: Core Architecture (Priority: HIGH)
- [ ] Create `HudPopup` base component
- [ ] Create `RestPhaseScreen` central container
- [ ] Add rotation support to rest screen
- [ ] Integrate with existing GauntletManager state machine

### Phase 2: Merchant System (Priority: HIGH)
- [ ] Create merchant data structures
- [ ] Implement random inventory generation
- [ ] Build skill-based haggling system
- [ ] Create storage/layaway system
- [ ] Build `EnhancedMerchantPanel` component

### Phase 3: Tavern & Activities (Priority: MEDIUM)
- [ ] Create `TavernPanel` component
- [ ] Implement performance for tips
- [ ] Add gambling mini-game
- [ ] Create rumor gathering system

### Phase 4: Random Encounters (Priority: MEDIUM)
- [ ] Create encounter event tables
- [ ] Build `WalkTheGroundsPanel` component
- [ ] Implement skill check resolution
- [ ] Add character-specific event weighting

### Phase 5: Sponsor System (Priority: MEDIUM)
- [ ] Enhance secret mission selection
- [ ] Create fullscreen dialogue component
- [ ] Implement gifting system
- [ ] Add dialogue trees

### Phase 6: Polish & Integration (Priority: LOW)
- [ ] Animations and transitions
- [ ] Sound effects integration
- [ ] Mobile/touch optimization
- [ ] Performance optimization

---

## File Structure

```
src/components/Gauntlet/RestPhase/
├── index.js                          # Exports
├── RestPhaseScreen.jsx               # Central rest screen
├── RestPhaseScreen.css               # Central screen styles
├── RestPhaseManager.jsx              # State machine wrapper
│
├── merchants/
│   ├── MerchantData.js               # NPC definitions, item pools
│   ├── MerchantInventoryGenerator.js # Random stock generation
│   ├── EnhancedMerchantPanel.jsx     # Full merchant UI
│   ├── EnhancedMerchantPanel.css
│   ├── MerchantSelector.jsx          # Choose which merchant
│   └── HaggleSystem.js               # Skill check logic
│
├── storage/
│   ├── StorageSystem.js              # Layaway logic
│   ├── StoragePanel.jsx              # UI component
│   └── StoragePanel.css
│
├── tavern/
│   ├── TavernData.js                 # Activities, rewards
│   ├── TavernPanel.jsx               # Main tavern UI
│   ├── TavernPanel.css
│   ├── PerformanceMinigame.jsx       # Performance roll
│   └── GamblingMinigame.jsx          # Gambling system
│
├── encounters/
│   ├── RandomEncounterData.js        # Event tables
│   ├── EncounterGenerator.js         # Selection logic
│   ├── WalkTheGroundsPanel.jsx       # Encounter UI
│   └── EncounterResultPanel.jsx      # Outcome display
│
└── sponsors/
    ├── SponsorMissionPanel.jsx       # Mission selection
    ├── SponsorDialoguePanel.jsx      # Fullscreen dialogue
    ├── SponsorDialogueData.js        # Dialogue trees
    ├── GiftingSystem.js              # Gift value calculation
    └── SponsorDialoguePanel.css

src/components/GauntletHUD/
├── components/
│   └── HudPopup.jsx                  # Base popup component
│   └── HudPopup.css
├── panels/
│   └── RestActivitiesPanel.jsx       # HUD integration
```

---

## State Management

### GauntletContext Additions

```javascript
// New state shape for rest phase
const initialRestPhaseState = {
  // Current phase
  phase: 'rest', // 'rest' | 'combat' | 'transition'
  
  // Merchant inventories (regenerated each rest phase)
  merchantInventories: {
    alchemy: [],      // Generated items
    magic: [],
    general: []
  },
  
  // Per-merchant relationship (persists across phases)
  merchantRelations: {
    'zyraxis': { priceModifier: 1.0, lockedUntilWave: null },
    'velindra': { priceModifier: 1.0, lockedUntilWave: null },
    'brom': { priceModifier: 1.0, lockedUntilWave: null }
  },
  
  // Player storage (4 slots per player)
  playerStorage: {
    // [characterId]: [{ item, merchantId, reservedPrice }, ...]
  },
  
  // Track which activities have been used this rest phase
  restActivitiesUsed: {
    // [characterId]: { performance: bool, gambling: number, rumors: bool, walk: bool }
  },
  
  // Secret missions (private per player)
  secretMissions: {
    // [characterId]: { missionId, factionId, revealed: false }
  },
  
  // Encounter results (for display)
  lastEncounterResult: null,
  
  // Tavern state
  tavernEvents: []
};
```

### Key Actions

```javascript
// Merchant actions
{ type: 'GENERATE_MERCHANT_INVENTORIES', payload: { wave, factionStandings } }
{ type: 'ATTEMPT_HAGGLE', payload: { characterId, merchantId, skill, itemId } }
{ type: 'BUY_ITEM', payload: { characterId, merchantId, itemId, finalPrice } }
{ type: 'SELL_ITEM', payload: { characterId, merchantId, item, finalPrice } }

// Storage actions
{ type: 'ADD_TO_STORAGE', payload: { characterId, item, merchantId, price } }
{ type: 'REMOVE_FROM_STORAGE', payload: { characterId, slotIndex } }
{ type: 'PURCHASE_FROM_STORAGE', payload: { characterId, slotIndex } }

// Tavern actions
{ type: 'PERFORM_FOR_TIPS', payload: { characterId, roll, modifier } }
{ type: 'GAMBLE', payload: { characterId, bet, roll } }
{ type: 'GATHER_RUMORS', payload: { characterId, roll, modifier } }

// Encounter actions
{ type: 'TRIGGER_RANDOM_ENCOUNTER', payload: { characterId } }
{ type: 'RESOLVE_ENCOUNTER', payload: { characterId, encounterId, roll, success } }

// Sponsor actions
{ type: 'SELECT_SECRET_MISSION', payload: { characterId, factionId, missionId } }
{ type: 'GIFT_TO_SPONSOR', payload: { characterId, factionId, item } }
{ type: 'OPEN_SPONSOR_DIALOGUE', payload: { factionId } }
```

---

## Related Documentation

- [GAUNTLET_REST_MERCHANTS.md](./GAUNTLET_REST_MERCHANTS.md) - Detailed merchant system
- [GAUNTLET_REST_TAVERN.md](./GAUNTLET_REST_TAVERN.md) - Tavern and social activities
- [GAUNTLET_REST_ENCOUNTERS.md](./GAUNTLET_REST_ENCOUNTERS.md) - Random encounter system
- [GAUNTLET_REST_SPONSORS.md](./GAUNTLET_REST_SPONSORS.md) - Sponsor interactions
- [GAUNTLET_REST_COMPONENTS.md](./GAUNTLET_REST_COMPONENTS.md) - Component specifications

---

## Implementation Checklist

### Week 1: Foundation
- [ ] Create HudPopup component with drag functionality
- [ ] Create RestPhaseScreen central container
- [ ] Add "Rest Activities" button to GauntletPlayerHUD
- [ ] Set up state structure in GauntletContext

### Week 2: Merchants
- [ ] Create MerchantData.js with all item pools
- [ ] Implement inventory generator
- [ ] Build EnhancedMerchantPanel
- [ ] Add haggling skill checks
- [ ] Create StoragePanel

### Week 3: Social
- [ ] Build TavernPanel
- [ ] Implement performance and gambling
- [ ] Create RandomEncounterData
- [ ] Build WalkTheGroundsPanel

### Week 4: Sponsors & Polish
- [ ] Create SponsorDialoguePanel
- [ ] Implement gifting system
- [ ] Add secret mission enhancements
- [ ] Final polish and testing

---

*Last Updated: December 2025*
