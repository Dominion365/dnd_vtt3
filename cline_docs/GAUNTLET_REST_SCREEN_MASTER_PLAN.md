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
  zIndex = 1000,
  enableSounds = true,
  animationDuration = 250
}) => {
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  const [position, setPosition] = useState(initialPosition || getDefaultPosition(corner));
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  
  // ... drag handling logic with entrance/exit animations
  
  return createPortal(
    <div 
      className={`hud-popup ${corner} ${isRotated ? 'rotated' : ''} ${isClosing ? 'closing' : ''}`}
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
        <button className="hud-popup-close" onClick={handleClose}>✕</button>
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
  
  /* Enhanced animations */
  opacity: 0;
  transform: scale(0.95) translateY(10px);
  transition: opacity 250ms ease-out, transform 250ms ease-out;
}

.hud-popup.visible {
  opacity: 1;
  transform: scale(1) translateY(0);
}

.hud-popup.closing {
  opacity: 0;
  transform: scale(0.95) translateY(10px);
}

.hud-popup.rotated {
  /* Content inside is rotated, so text reads correctly for top-side players */
}
```

---

## Implementation Phases

### Phase 1: Core Architecture (Priority: HIGH) ✅ COMPLETE
- [x] Create `HudPopup` base component
- [x] Create `RestPhaseScreen` central container
- [x] Add rotation support to rest screen
- [x] Integrate with existing GauntletManager state machine

### Phase 2: Merchant System (Priority: HIGH) ✅ COMPLETE
- [x] Create merchant data structures
- [x] Implement random inventory generation
- [x] Build skill-based haggling system
- [x] Create storage/layaway system
- [x] Build `EnhancedMerchantPanel` component

### Phase 3: Tavern & Activities (Priority: MEDIUM) ✅ COMPLETE
- [x] Create `TavernPanel` component
- [x] Implement performance for tips (PerformanceMinigame)
- [x] Add gambling mini-game (GamblingMinigame)
- [x] Create bar fight system (BarFightMinigame)
- [x] Create TavernData.js with all configuration

### Phase 4: Random Encounters (Priority: MEDIUM) ✅ COMPLETE
- [x] Create encounter event tables (RandomEncounterData.js)
- [x] Build `WalkTheGroundsPanel` component
- [x] Implement skill check resolution
- [x] Add character-specific event weighting

### Phase 5: Sponsor System (Priority: MEDIUM) ✅ COMPLETE
- [x] Enhance secret mission selection
- [x] Create fullscreen dialogue component
- [x] Implement gifting system
- [x] Add dialogue trees

### Phase 6: Polish & Integration (Priority: LOW) ✅ COMPLETE
- [x] Animations and transitions
  - [x] Enhanced entrance/exit animations with CSS transitions
  - [x] Staggered card animations in RestActivitiesPanel
  - [x] Button hover/click effects
  - [x] Gold sparkle animation effects
  - [x] RestPhaseAnimations.css with 40+ keyframe animations
- [x] Sound effects integration
  - [x] RestPhaseSFX.js - Web Audio API synthesized sounds
  - [x] useRestPhaseSFX.js - React hook for easy integration
  - [x] UI sounds (open, close, click, hover, success, error)
  - [x] Activity sounds (dice, coins, haggle, performance, bar fight)
- [x] Mobile/touch optimization
  - [x] Touch target classes (min 44px)
  - [x] Disable hover effects on touch devices
  - [x] Larger padding for touch interaction
  - [x] Reduced motion support (@media query)
- [x] Performance optimization
  - [x] Memoized HudPopup component
  - [x] Memoized RestActivitiesPanel component
  - [x] Memoized ActivityCard component
  - [x] useCallback for all event handlers

---

## File Structure

```
src/components/Gauntlet/RestPhase/
├── index.js                          # Exports
├── RestPhaseScreen.jsx               # Central rest screen
├── RestPhaseScreen.css               # Central screen styles
├── RestPhaseManager.jsx              # State machine wrapper
├── HudPopup.jsx                      # Base popup (memoized, animated)
├── HudPopup.css                      # Enhanced popup styles
├── RestActivitiesPanel.jsx           # Activities menu (memoized)
├── RestActivitiesPanel.css           # Animated activity cards
│
├── utils/
│   ├── RestPhaseSFX.js               # Web Audio API sound system
│   ├── useRestPhaseSFX.js            # React hook for sounds
│   └── RestPhaseAnimations.css       # Shared animation keyframes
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
│   ├── PerformanceMinigame.css
│   ├── GamblingMinigame.jsx          # Gambling system
│   ├── GamblingMinigame.css
│   ├── BarFightMinigame.jsx          # Bar fight system
│   └── BarFightMinigame.css
│
├── encounters/
│   ├── RandomEncounterData.js        # Event tables
│   ├── WalkTheGroundsPanel.jsx       # Encounter UI
│   └── WalkTheGroundsPanel.css
│
└── sponsors/
    ├── SponsorMissionPanel.jsx       # Mission selection
    ├── SponsorMissionPanel.css
    ├── SponsorDialoguePanel.jsx      # Fullscreen dialogue
    ├── SponsorDialoguePanel.css
    ├── SponsorDialogueData.js        # Dialogue trees
    ├── GiftingSystem.js              # Gift value calculation
    ├── GiftPanel.jsx                 # Gift selection UI
    └── GiftPanel.css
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

## Implementation Summary

### ALL PHASES COMPLETE ✅

The Gauntlet Rest Screen implementation is now fully complete with all 6 phases implemented:

1. **Core Architecture** - HudPopup, RestPhaseScreen, RestActivitiesPanel
2. **Merchant System** - 3 merchants, haggling, inventory generation, storage
3. **Tavern System** - Performance, gambling, bar fights, rumors
4. **Random Encounters** - 20+ encounters, location-based, class-specific bonuses
5. **Sponsor System** - Missions, dialogues, gifting, faction relationships
6. **Polish & Integration** - Animations, sounds, mobile optimization, performance

### Key Features Implemented
- 🎨 **40+ CSS animations** for smooth UI transitions
- 🔊 **Web Audio API sounds** for all interactions
- 📱 **Mobile-optimized** with proper touch targets
- ⚡ **Performance optimized** with React.memo
- ♿ **Accessibility** with reduced motion support

---

*Last Updated: December 2025*
*Status: IMPLEMENTATION COMPLETE*
