# Gauntlet Player HUD — Design & Implementation Plan

## Table of Contents
1. [Design Philosophy](#1-design-philosophy)
2. [Visual Style Guide](#2-visual-style-guide)
3. [HUD Layout Architecture](#3-hud-layout-architecture)
4. [Header Section](#4-header-section)
5. [Tab System](#5-tab-system)
6. [Slide-Out Windows](#6-slide-out-windows)
7. [Touch Keyboard](#7-touch-keyboard)
8. [Settings Panel](#8-settings-panel)
9. [Combat Phase Features](#9-combat-phase-features)
10. [Rest Phase Features](#10-rest-phase-features)
11. [Random Events System](#11-random-events-system)
12. [Technical Implementation](#12-technical-implementation)

---

## 1. Design Philosophy

The Gauntlet Player HUD serves as the primary interface for player interaction in "The Gauntlet in The Dark" game mode. Designed for a **shared table experience** where 4 players sit around a central touchscreen display, each HUD must:

- **Be fully functional from any viewing angle** (180° rotation for top-side players)
- **Support touch-first interaction** with appropriately sized touch targets
- **Maintain visual consistency** with the dark Underdark/Drow aesthetic
- **Provide quick access** to all combat and roleplaying functions
- **Minimize screen clutter** through smart use of tabs and slide-out panels

### Core Principles
1. **Orientation Independence**: Top HUDs rotate 180° so players across the table can read them
2. **Corner Ownership**: Each player "owns" a corner of the screen
3. **Contextual Adaptation**: HUD content changes based on game phase (Combat vs Rest)
4. **Progressive Disclosure**: Complex options hidden in slide-outs, common actions always visible

---

## 2. Visual Style Guide

### Color Palette

```css
/* Base Colors - Matching GauntletStoryIntro.css */
--hud-bg-primary: rgba(15, 15, 25, 0.90);        /* Deep dark blue-black */
--hud-bg-secondary: rgba(20, 20, 30, 0.85);      /* Slightly lighter panels */
--hud-bg-tertiary: rgba(30, 30, 45, 0.80);       /* Interactive elements */

/* Accent Colors */
--accent-purple: #9b59b6;                         /* Primary accent (Drow theme) */
--accent-purple-dark: #8e44ad;                    /* Darker purple for gradients */
--accent-purple-glow: rgba(155, 89, 182, 0.5);   /* Glow effects */
--accent-gold: #ffd700;                           /* Character name highlights */
--accent-gold-glow: rgba(255, 215, 0, 0.4);      /* Gold glow */

/* Status Colors */
--color-health: #ff4a4a;                          /* HP bar and damage */
--color-health-bg: rgba(255, 74, 74, 0.2);       /* HP bar background */
--color-mana: #4a9eff;                            /* Spell slots */
--color-armor: #4aa3ff;                           /* AC indicator */
--color-success: #4aff7a;                         /* Success indicators */
--color-warning: #ffaa4a;                         /* Warning states */

/* Border & Glass Effects */
--border-subtle: rgba(255, 255, 255, 0.10);
--border-medium: rgba(255, 255, 255, 0.15);
--border-active: rgba(155, 89, 182, 0.50);

/* Text Colors */
--text-primary: #e8e8e8;
--text-secondary: #c0c0c0;
--text-muted: #888888;
--text-disabled: #555555;
```

### Glassmorphism Effects

```css
/* Standard panel glass effect */
.glass-panel {
  background: var(--hud-bg-primary);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

/* Interactive element glass */
.glass-button {
  background: rgba(155, 89, 182, 0.15);
  backdrop-filter: blur(10px);
  border: 1px solid var(--border-medium);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.glass-button:hover {
  background: rgba(155, 89, 182, 0.30);
  border-color: var(--border-active);
  box-shadow: 0 0 15px var(--accent-purple-glow);
}

.glass-button:active {
  background: rgba(155, 89, 182, 0.45);
  transform: scale(0.98);
}
```

### Typography

```css
/* Font Stack */
font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;

/* Scale */
--font-xs: 0.65rem;    /* 10.4px - Labels, hints */
--font-sm: 0.75rem;    /* 12px - Secondary text */
--font-base: 0.875rem; /* 14px - Body text */
--font-md: 1rem;       /* 16px - Important text */
--font-lg: 1.125rem;   /* 18px - Headers */
--font-xl: 1.25rem;    /* 20px - Large headers */

/* Weights */
--weight-normal: 400;
--weight-medium: 500;
--weight-semibold: 600;
--weight-bold: 700;
```

---

## 3. HUD Layout Architecture

### Corner Positioning System

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   [TOP-LEFT HUD]                         [TOP-RIGHT HUD]    │
│   ↻ Rotated 180°                         ↻ Rotated 180°     │
│   Slide-out: LEFT                        Slide-out: RIGHT   │
│                                                             │
│                                                             │
│                    ╔═══════════════════╗                    │
│                    ║                   ║                    │
│                    ║    GAME BOARD     ║                    │
│                    ║    (Center)       ║                    │
│                    ║                   ║                    │
│                    ╚═══════════════════╝                    │
│                                                             │
│                                                             │
│   [BOTTOM-LEFT HUD]                    [BOTTOM-RIGHT HUD]   │
│   Normal orientation                   Normal orientation    │
│   Slide-out: RIGHT                     Slide-out: LEFT      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### HUD Dimensions

```css
/* Base HUD Size (before scaling) */
.gauntlet-player-hud {
  width: 340px;
  min-height: 420px;
  max-height: 500px;
}

/* Responsive scaling via CSS custom properties */
--hud-scale: 1;  /* Adjustable per-player in settings */
transform: scale(var(--hud-scale));
```

### Slide-Out Direction Logic

| HUD Position   | Slide Direction | Reason |
|----------------|-----------------|--------|
| Bottom-Left    | → RIGHT         | Away from left screen edge |
| Bottom-Right   | ← LEFT          | Away from right screen edge |
| Top-Left       | ← LEFT          | Rotated, so "right" becomes "left" visually |
| Top-Right      | → RIGHT         | Rotated, so "left" becomes "right" visually |

---

## 4. Header Section

The header is always visible and contains essential controls and character info.

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ [⋮≡]  [↔]  [—]                          [CHARACTER HEADER] │
│ Move  Flip Mini                                             │
│                                                             │
│  ┌──────────┐   CHARACTER NAME                    [⚙]      │
│  │          │   Human Fighter                     [☰]      │
│  │  TOKEN   │   ████████████░░░░ 45/60 HP        Menu      │
│  │  IMAGE   │   ⛨ AC: 18                         Wheel     │
│  │          │                                               │
│  └──────────┘                                               │
└─────────────────────────────────────────────────────────────┘
```

### Header Components

#### 4.1 Control Buttons (Top-Left of Header)

**Move HUD Button** `[⋮≡]`
- **Action**: Hold and drag to reposition HUD anywhere on screen
- **Visual**: 6-dot grip pattern
- **Behavior**: On release, saves position to `hudPositions[characterId]`

**Flip Screen Button** `[↔]`
- **Action**: Click to toggle battlemap rotation (same as TAB key)
- **Note**: Only flips the game board, NOT the HUDs (HUDs stay in corners)
- **Visual**: Double arrow or rotation icon

**Minimize Button** `[—]`
- **Action**: Collapses HUD to minimal state showing only token + name
- **States**: Full → Compact → Minimized
- **Restore**: Click minimized HUD to expand

#### 4.2 Menu Wheel (Top-Right of Header)

**Quick Tap**: Opens last-used menu section
**Hold (500ms)**: Opens full radial "M" menu with options:
- Character Sheet (full view)
- Party Overview
- Quest Log
- Game Settings
- Help/Tutorial
- Forfeit (with confirmation)

```
        [Party]
           │
  [Quest] ─┼─ [Sheet]
           │
   [Help] ─┼─ [Settings]
           │
       [Forfeit]
```

#### 4.3 Character Token

```css
.character-token-frame {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  border: 3px solid var(--hud-tint-color, var(--accent-purple));
  box-shadow: 
    0 0 15px var(--hud-tint-glow, var(--accent-purple-glow)),
    inset 0 0 20px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}
```

- **Ring Color**: Matches player's chosen HUD tint color
- **Image**: Character token from `character.images.token`
- **Glow Effect**: Pulses gently when it's the player's turn

#### 4.4 Character Info

**Name**: Gold highlighted (`#ffd700`) with text shadow
**Class/Race**: Uppercase, purple accent, smaller font
**HP Bar**: Visual bar + numeric display (current/max)
**AC**: Shield icon + number

```
┌──────────────────────────────────┐
│ ALDRIC THE BOLD                  │  ← Gold, bold
│ Human Fighter                    │  ← Purple, small caps
│ ████████████████░░░░░ 45/60 HP  │  ← Red gradient bar
│ ⛨ 18                             │  ← Blue AC badge
└──────────────────────────────────┘
```

---

## 5. Tab System

### Tab Bar Design

```
┌─────────────────────────────────────────────────────────────┐
│ [💬] [⚔️] [📊] [🎒] [⚔] [✨] [▶️]                           │
│ Chat  Init  Skill  Inv  Equip Spell Act                     │
└─────────────────────────────────────────────────────────────┘
```

Each tab is a 48×48px touch target with icon + optional label below.

### 5.1 Chat / Dice Results / Combat Info Tab `[💬]`

**Primary content area** for real-time information.

#### Sub-sections (swipeable or segmented control):

**Chat Log**
- Party chat messages
- System announcements
- NPC dialogue during rest phase

**Dice Results**
- Recent roll history
- Shows: Roll type, dice, modifiers, total
- Color-coded: Success (green), Failure (red), Critical (gold/red)

**Combat Info**
- Current phase indicator
- Crowd Favor meter (mini version)
- Active mission objective
- Status effects on self

```
┌─────────────────────────────────────────────────────────────┐
│ [Chat] [Dice] [Combat]                                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ 🎲 Attack Roll: [14] + 5 = 19 ✓ HIT                        │
│ 🎲 Damage: [6] + 3 = 9 slashing                            │
│ 📢 Crowd cheers! (+5 Favor)                                │
│ ⚔️ Drow Warrior takes 9 damage                              │
│                                                             │
│ ─────────────────────────────────────────────────────────── │
│ ▶ Next: Grishnak the Orc (Enemy)                           │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 Initiative Tab `[⚔️]`

Shows turn order and combatant status.

#### Player Health Display
- Actual HP numbers for party members
- Health bar visual

#### Monster Health Display (Descriptive)
| HP Percentage | Description |
|---------------|-------------|
| 100% | Uninjured |
| 100% - 75% | Barely Injured |
| 75% - 50% | Injured |
| 50% - 25% | Badly Injured |
| 25% - 0% | Near Death |

```
┌─────────────────────────────────────────────────────────────┐
│ INITIATIVE ORDER                                            │
├─────────────────────────────────────────────────────────────┤
│ ▶ 18  [👤] Aldric        ████████░░  45/60 HP              │  ← Current turn
│   15  [👤] Lyra          ██████████  32/32 HP              │
│   14  [🕷️] Drow Warrior   Injured                          │
│   12  [👤] Grimlock      ████░░░░░░  18/45 HP              │
│   10  [🕷️] Giant Spider   Badly Injured                    │
│    8  [👤] Thalia        ██████████  28/28 HP              │
│    5  [🕷️] Drow Archer    Uninjured                        │
└─────────────────────────────────────────────────────────────┘
```

### 5.3 Skills Tab `[📊]`

Full skill list with proficiency indicators and roll buttons.

#### Proficiency Indicators
- `○` Not Proficient
- `●` Proficient
- `◆` Expertise

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ SKILLS                                           [Roll d20] │
├─────────────────────────────────────────────────────────────┤
│ ● Acrobatics (DEX)           +5            [🎲]             │
│ ○ Animal Handling (WIS)      +1            [🎲]             │
│ ◆ Athletics (STR)            +8            [🎲]             │
│ ● Perception (WIS)           +4            [🎲]             │
│ ...                                                         │
├─────────────────────────────────────────────────────────────┤
│ PASSIVE SCORES                                              │
│ 👁️ Perception: 14   🧠 Insight: 11   🔍 Investigation: 10  │
└─────────────────────────────────────────────────────────────┘
```

### 5.4 Inventory Tab `[🎒]`

All carried items with actions.

#### Item Actions (on tap/click):
- **View**: Opens Item Compendium popup
- **Use**: For consumables (potions, scrolls)
- **Equip**: For equipment items → moves to Equipment tab
- **Trade**: Opens trade interface (if adjacent to ally or in rest phase)
- **Drop**: Remove from inventory

```
┌─────────────────────────────────────────────────────────────┐
│ INVENTORY                              Gold: 127 💰         │
├─────────────────────────────────────────────────────────────┤
│ ┌─────┐                                                     │
│ │ 🧪  │ Potion of Healing (x3)              [Use] [Trade]  │
│ └─────┘ Heals 2d4+2 HP                                     │
│ ┌─────┐                                                     │
│ │ 📜  │ Scroll of Fireball                  [Use] [Trade]  │
│ └─────┘ One-time spell cast                                │
│ ┌─────┐                                                     │
│ │ 💎  │ Ruby (50gp)                               [Trade]  │
│ └─────┘ Valuable gemstone                                  │
└─────────────────────────────────────────────────────────────┘
```

### 5.5 Equipment Tab `[⚔]`

Paper doll style equipment view.

#### Equipment Slots
| Slot | Description |
|------|-------------|
| Head | Helmets, circlets, hats |
| Body | Armor, robes |
| Main Hand | Primary weapon |
| Off Hand | Shield, secondary weapon, focus |
| Bracers/Gauntlets | Arm protection, magical bracers |
| Feet | Boots, greaves |
| Necklace | Amulets, necklaces, periapts |
| Cloak | Cloaks, capes |

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ EQUIPMENT                                                   │
├─────────────────────────────────────────────────────────────┤
│                    ┌───────┐                                │
│                    │ HEAD  │  Helm of Awareness             │
│                    └───────┘                                │
│         ┌───────┐           ┌───────┐                      │
│         │CLOAK  │           │AMULET │  Amulet of Health    │
│         └───────┘           └───────┘                      │
│                    ┌───────┐                                │
│                    │ BODY  │  Chain Mail                    │
│                    └───────┘                                │
│   ┌───────┐                         ┌───────┐              │
│   │ MAIN  │  Longsword +1           │  OFF  │  Shield      │
│   └───────┘                         └───────┘              │
│         ┌───────┐           ┌───────┐                      │
│         │BRACERS│  --empty--│ FEET  │  Boots of Speed      │
│         └───────┘           └───────┘                      │
└─────────────────────────────────────────────────────────────┘
```

#### Item Interactions
- **Tap slot**: Opens context menu (View/Unequip/Trade)
- **View**: Opens Item Compendium popup with full description
- **Unequip**: Moves item to inventory
- **Trade**: Opens trade interface

### 5.6 Spells Tab `[✨]`

Spellcasting interface with slot management.

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ SPELLS                                                      │
├─────────────────────────────────────────────────────────────┤
│ SPELL SLOTS                                                 │
│ 1st: ●●●○  2nd: ●●○  3rd: ●○                              │
├─────────────────────────────────────────────────────────────┤
│ CANTRIPS                                                    │
│ ┌─────┐                                                     │
│ │ 🔥  │ Fire Bolt                    [Cast] [Quick] [Info] │
│ └─────┘                                                     │
├─────────────────────────────────────────────────────────────┤
│ 1ST LEVEL                                                   │
│ ┌─────┐                                                     │
│ │ ✨  │ Magic Missile               [Cast] [Quick] [Info]  │
│ └─────┘                                                     │
│ ┌─────┐                                                     │
│ │ 🛡️  │ Shield                      [Cast] [Quick] [Info]  │
│ └─────┘                                                     │
└─────────────────────────────────────────────────────────────┘
```

#### Spell Actions
- **Cast**: Initiates spell casting (targeting if needed)
- **Quick**: Adds to Quick Actions bar in Actions tab
- **Info**: Opens Spell Compendium popup

### 5.7 Actions Tab `[▶️]`

Main combat action interface.

#### Action Categories

**Standard Actions**
- Attack (with equipped weapon)
- Cast Spell (quick-cast from prepared)
- Dash
- Disengage
- Dodge
- Help
- Hide
- Ready
- Grapple
- Shove

**Bonus Actions**
- Offhand Attack (if dual wielding)
- Class-specific (Cunning Action, etc.)
- **Showboat** (Gauntlet-specific: Performance check for Crowd Favor)

**Reactions**
- Opportunity Attack
- Shield (spell)
- Class-specific

**Free Actions**
- Drop item
- Interact with object

**Other**
- Short Rest
- End Turn

#### Quick Actions Bar
Player-customizable bar with 6 slots for frequently used actions/spells.

```
┌─────────────────────────────────────────────────────────────┐
│ QUICK ACTIONS                                               │
│ [⚔️] [🔥] [✨] [🛡️] [🏃] [⏹️]                               │
│ Atk  Fire  MM   Shld Dash  End                             │
├─────────────────────────────────────────────────────────────┤
│ ACTIONS                                                     │
│ ┌───────────────────────────────────────────────────────┐  │
│ │ ⚔️ Attack         │ 🏃 Dash          │ 🛡️ Dodge       │  │
│ ├───────────────────────────────────────────────────────┤  │
│ │ 🤝 Help           │ 👁️ Hide          │ ⏸️ Ready       │  │
│ ├───────────────────────────────────────────────────────┤  │
│ │ 🤼 Grapple        │ 💪 Shove         │ 🚫 Disengage   │  │
│ └───────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│ BONUS ACTIONS                                               │
│ [🎭 Showboat]  [⚔️ Offhand Attack]                          │
├─────────────────────────────────────────────────────────────┤
│                              [⏹️ END TURN]                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 6. Slide-Out Windows

### Slide-Out Behavior

```css
/* Base slide-out panel */
.slide-out-panel {
  position: absolute;
  width: 300px;
  max-height: 400px;
  background: var(--hud-bg-primary);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-medium);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  transform: translateX(-100%); /* or translateX(100%) for right-slide */
  opacity: 0;
  transition: transform 0.3s ease, opacity 0.3s ease;
  z-index: 100;
}

.slide-out-panel.open {
  transform: translateX(0);
  opacity: 1;
}
```

### Direction by HUD Position

```javascript
const getSlideDirection = (corner) => {
  switch (corner) {
    case 'bottomLeft':
    case 'topRight':
      return 'right';  // Slides out to the right
    case 'topLeft':
    case 'bottomRight':
      return 'left';   // Slides out to the left
    default:
      return 'right';
  }
};
```

### Slide-Out Types

1. **Item Compendium Popup** - Full item details from 5e data
2. **Spell Compendium Popup** - Full spell details
3. **Trade Interface** - Item exchange with party members
4. **Character Sheet** - Full character details (from menu wheel)
5. **Settings Panel** - HUD customization
6. **Faction Standing** - Detailed faction relationships
7. **Mission Details** - Current mission objectives

---

## 7. Touch Keyboard

### Design

Compact on-screen keyboard for text input via touch.

```
┌─────────────────────────────────────────────────────────────┐
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Input: Player_Name                              [Clear] │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ [1][2][3][4][5][6][7][8][9][0]                              │
│ [Q][W][E][R][T][Y][U][I][O][P]                              │
│  [A][S][D][F][G][H][J][K][L]                                │
│ [⇧] [Z][X][C][V][B][N][M] [⌫]                              │
│ [123]  [        SPACE        ]  [Enter ↵]                   │
└─────────────────────────────────────────────────────────────┘
```

### Key States

```css
/* Default key */
.keyboard-key {
  min-width: 36px;
  height: 40px;
  background: rgba(60, 60, 80, 0.6);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  color: var(--text-primary);
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.1s ease;
}

/* Pressed state - Color feedback */
.keyboard-key:active,
.keyboard-key.pressed {
  background: var(--accent-purple);
  border-color: var(--accent-purple);
  transform: scale(0.95);
  box-shadow: 0 0 10px var(--accent-purple-glow);
}

/* Shift active */
.keyboard-key.shift-active {
  background: rgba(155, 89, 182, 0.4);
  border-color: var(--accent-purple);
}

/* Special keys */
.keyboard-key.special {
  background: rgba(80, 80, 100, 0.6);
  min-width: 50px;
}

.keyboard-key.space {
  flex: 1;
  min-width: 150px;
}

.keyboard-key.enter {
  background: linear-gradient(135deg, var(--accent-purple), var(--accent-purple-dark));
  min-width: 70px;
}
```

### Keyboard Functionality

| Key | Function |
|-----|----------|
| `⇧` (Shift) | Toggle caps for next letter OR hold for continuous caps |
| `⌫` (Backspace) | Delete last character |
| `Space` | Insert space character |
| `Enter ↵` | Submit/confirm input |
| `123` | Toggle number/symbol row |
| `Clear` | Clear entire input field |

### Implementation Notes

```javascript
const TouchKeyboard = ({ value, onChange, onSubmit, onClose }) => {
  const [isShiftActive, setIsShiftActive] = useState(false);
  const [showNumbers, setShowNumbers] = useState(false);
  
  const handleKeyPress = (key) => {
    // Visual feedback
    // Handled via CSS :active and brief state toggle
    
    if (key === 'SHIFT') {
      setIsShiftActive(!isShiftActive);
      return;
    }
    
    if (key === 'BACKSPACE') {
      onChange(value.slice(0, -1));
      return;
    }
    
    if (key === 'SPACE') {
      onChange(value + ' ');
      return;
    }
    
    if (key === 'ENTER') {
      onSubmit(value);
      return;
    }
    
    // Regular character
    const char = isShiftActive ? key.toUpperCase() : key.toLowerCase();
    onChange(value + char);
    
    // Auto-disable shift after one character (unless held)
    if (isShiftActive && !isShiftHeld) {
      setIsShiftActive(false);
    }
  };
  
  // ...
};
```

---

## 8. Settings Panel

### Accessible via gear icon `[⚙]` in header or Menu Wheel.

```
┌─────────────────────────────────────────────────────────────┐
│ HUD SETTINGS                                         [✕]   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ FONT SIZE                                                   │
│ [A-] ████████████████░░░░ [A+]                             │
│       Small          Large                                  │
│                                                             │
│ ─────────────────────────────────────────────────────────── │
│                                                             │
│ HUD COLOR TINT                                              │
│ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐           │
│ │Dark │ │ Red │ │Green│ │Blue │ │Gold │ │Purpl│           │
│ │ ✓   │ │     │ │     │ │     │ │     │ │     │           │
│ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘           │
│                                                             │
│ (Also changes character token ring color)                   │
│                                                             │
│ ─────────────────────────────────────────────────────────── │
│                                                             │
│ DICE ROLLING MODE                                           │
│                                                             │
│ ○ Digital 3D Dice                                          │
│   Animated 3D dice rolls on screen                         │
│                                                             │
│ ○ Automatic Rolls                                          │
│   Instant results, no animation                            │
│                                                             │
│ ○ Manual Entry (Raw Dice)                                  │
│   Input your physical dice roll                            │
│   Game adds bonuses automatically                          │
│                                                             │
│ ● Manual Entry (Full Total)                                │
│   Input your complete result                               │
│   Bonuses shown for reference only                         │
│                                                             │
│ ─────────────────────────────────────────────────────────── │
│                                                             │
│ ASSIGNED CHARACTER                                          │
│ [▼ Aldric the Bold                               ]         │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                              [Save Settings]                │
└─────────────────────────────────────────────────────────────┘
```

### Color Tint Options

```javascript
const HUD_COLOR_TINTS = [
  {
    id: 'dark',
    name: 'Dark',
    bg: 'rgba(15, 15, 20, 0.90)',
    ring: '#666666',
    accent: '#888888'
  },
  {
    id: 'red',
    name: 'Red',
    bg: 'rgba(60, 20, 20, 0.90)',
    ring: '#ff4a4a',
    accent: '#cc3333'
  },
  {
    id: 'green',
    name: 'Green',
    bg: 'rgba(20, 60, 20, 0.90)',
    ring: '#4aff7a',
    accent: '#33cc55'
  },
  {
    id: 'blue',
    name: 'Blue',
    bg: 'rgba(20, 20, 60, 0.90)',
    ring: '#4a9eff',
    accent: '#3366cc'
  },
  {
    id: 'gold',
    name: 'Gold',
    bg: 'rgba(60, 50, 10, 0.90)',
    ring: '#ffd700',
    accent: '#cc9900'
  },
  {
    id: 'purple',
    name: 'Purple',
    bg: 'rgba(40, 20, 60, 0.90)',
    ring: '#9b59b6',
    accent: '#8e44ad'
  }
];
```

### Manual Roll Prompt

When dice mode is set to "Manual Entry", the player sees this popup when a roll is needed:

```
┌─────────────────────────────────────────────────────────────┐
│ MANUAL ROLL REQUIRED                                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Roll: Attack Roll                                           │
│ Dice: 1d20                                                  │
│                                                             │
│ Your Bonus: +7 (shown for reference)                        │
│                                                             │
│ Enter your roll:                                            │
│         ┌─────────────────┐                                │
│    [-]  │       14        │  [+]                           │
│         └─────────────────┘                                │
│                                                             │
│ Total: 21  (if Raw Mode)                                   │
│ -or-                                                        │
│ Total: 14  (if Full Total Mode)                            │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│ [Cancel]                              [Confirm Roll]        │
└─────────────────────────────────────────────────────────────┘
```

---

## 9. Combat Phase Features

### 9.1 Turn Indicator

When it's the player's turn:
- Token ring pulses with glow animation
- "YOUR TURN" banner appears briefly
- HUD border gains accent glow

```css
.gauntlet-player-hud.active-turn {
  border-color: var(--accent-gold);
  box-shadow: 
    0 0 30px var(--accent-gold-glow),
    inset 0 0 20px rgba(255, 215, 0, 0.1);
}

.character-token-frame.active-turn {
  animation: turnPulse 2s infinite;
}

@keyframes turnPulse {
  0%, 100% { box-shadow: 0 0 15px var(--accent-gold-glow); }
  50% { box-shadow: 0 0 30px rgba(255, 215, 0, 0.8); }
}
```

### 9.2 Action Economy Tracker

Visual indicator of available actions this turn:

```
┌─────────────────────────────────────────────────────┐
│ [●] Action   [●] Bonus   [●] Reaction   [●] Move   │
│      ↓            ↓            ↓             ↓      │
│   (used)     (available)  (available)    25/30ft   │
└─────────────────────────────────────────────────────┘
```

### 9.3 Targeting Mode

When selecting a target for an attack/spell:
- Valid targets highlight with ring
- Range indicator shown
- Tap target to confirm
- Cancel button in HUD

### 9.4 Crowd Favor Widget (Gauntlet-specific)

Compact display of current crowd favor:

```
┌────────────────────────────┐
│ 🏟️ CROWD FAVOR: 67/100    │
│ ████████████████░░░░░░    │
│ "The crowd loves you!"    │
└────────────────────────────┘
```

### 9.5 Secret Goal Widget (Gauntlet-specific)

Shows the player's current secret mission:

```
┌────────────────────────────┐
│ 🎯 SECRET GOAL             │
│ "Get a Killing Blow"      │
│ Status: In Progress       │
└────────────────────────────┘
```

---

## 10. Rest Phase Features

During the rest/merchant phase between combat waves, the HUD adapts to show different options.

### 10.1 Rest Phase Tab Modifications

**Actions Tab becomes "Activities" Tab:**
- Visit Merchants
- Talk to NPCs
- View Faction Standings
- Review Mission Briefing
- Check Statistics
- Walk the Grounds (random events)

### 10.2 Merchant Interface

```
┌─────────────────────────────────────────────────────────────┐
│ FORGE-BOSS DRANVEK'S EMPORIUM                              │
│ "Your gold, my goods. Simple transaction."                 │
├─────────────────────────────────────────────────────────────┤
│ [Buy] [Sell] [Haggle]                   Your Gold: 127 💰  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────┐                                                     │
│ │ ⚔️  │ Longsword                              50 gp  [Buy]│
│ └─────┘                                                     │
│ ┌─────┐                                                     │
│ │ 🛡️  │ Shield                                 10 gp  [Buy]│
│ └─────┘                                                     │
│ ┌─────┐                                                     │
│ │ 🧪  │ Potion of Healing                      50 gp  [Buy]│
│ └─────┘                                                     │
│ ┌─────┐                                                     │
│ │ ⚔️  │ +1 Longsword (RARE)                   350 gp  [Buy]│
│ └─────┘ ★ Limited Stock!                                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 10.3 Haggle System

- **Skill Check**: Charisma (Persuasion) vs DC based on item rarity
- **Success**: 10-20% discount on purchase OR 10-20% better sell price
- **Failure**: Merchant offended, prices increase 10% for this rest phase
- **Critical Fail**: Merchant refuses to deal with player this round

```
┌─────────────────────────────────────────────────────────────┐
│ HAGGLE ATTEMPT                                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Item: +1 Longsword                                         │
│ Current Price: 350 gp                                       │
│                                                             │
│ Your Persuasion: +5                                         │
│ Difficulty: DC 15 (Rare item)                              │
│                                                             │
│ [Attempt Haggle]     [Pay Full Price]     [Cancel]         │
│                                                             │
│ ⚠️ Warning: Failed haggle increases prices!                │
└─────────────────────────────────────────────────────────────┘
```

### 10.4 Faction Standings Panel

```
┌─────────────────────────────────────────────────────────────┐
│ FACTION STANDINGS                                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────┐ House Xil'raen                                     │
│ │ 🕷️  │ Standing: FRIENDLY (35)                            │
│ └─────┘ ████████████░░░░░░░░░░                             │
│         Next: Favored at 50                                │
│                                                             │
│ ┌─────┐ Gloomforged Syndicate                              │
│ │ ⚒️  │ Standing: NEUTRAL (15)                             │
│ └─────┘ ██████░░░░░░░░░░░░░░░░                             │
│                                                             │
│ ┌─────┐ House Zauvirr                                      │
│ │ 🗡️  │ Standing: UNFRIENDLY (-10)                         │
│ └─────┘ ░░░░░░░░░░░░░░░░░░░░░░  ⚠️ Rival!                  │
│                                                             │
│ ...more factions...                                        │
│                                                             │
│ [View Mission Rewards]                                      │
└─────────────────────────────────────────────────────────────┘
```

### 10.5 Statistics / Bragging Rights

```
┌─────────────────────────────────────────────────────────────┐
│ YOUR GAUNTLET STATISTICS                                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ 🏆 COMBAT RECORDS                                           │
│    Total Damage Dealt: 847                                  │
│    Most Damage (Single Hit): 32 (Fireball)                 │
│    Most Damage (Single Round): 45                          │
│    Killing Blows: 12                                        │
│    Hardest Enemy Slain: CR 5 Drow Elite                    │
│                                                             │
│ 💀 SURVIVAL                                                 │
│    Times Downed: 2                                          │
│    Times Revived Allies: 3                                  │
│    Total Damage Taken: 234                                  │
│    Healing Received: 156                                    │
│                                                             │
│ 📊 FAVORITES                                                │
│    Most Used Spell: Fire Bolt (23 casts)                   │
│    Favorite Weapon: Longsword +1                           │
│    Most Rolled Skill: Perception (18 times)                │
│                                                             │
│ 🎭 SHOWMANSHIP                                              │
│    Crowd Favor Earned: 340                                  │
│    Successful Showboats: 7                                  │
│    Secret Goals Completed: 4/5                             │
│                                                             │
│ 🗺️ MOVEMENT                                                 │
│    Total Distance: 1,240 ft                                │
│    Times Dashed: 8                                          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 11. Random Events System

### Walking the Grounds

During rest phase, players can "Walk the Grounds" for random encounters.

#### Event Types

| Type | Description | Outcome |
|------|-------------|---------|
| Flavor | Pure story/atmosphere | No mechanical effect |
| Skill Check | Challenge requiring a roll | Success: Bonus/Info, Fail: Minor penalty |
| Loot Find | Discover hidden items | Gain gold/item |
| NPC Encounter | Meet interesting characters | Story beats, potential ally |
| Story Beat | Main plot progression | Advances narrative |
| Challenge | Mini-game or puzzle | Reward on completion |

#### Example Events

**Flavor Event:**
```
┌─────────────────────────────────────────────────────────────┐
│ 🌑 RANDOM ENCOUNTER                                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ You pass by a group of Duergar slaves being marched        │
│ to the arena. Their hollow eyes meet yours briefly         │
│ before they shuffle on. You recognize the look—you         │
│ wore it yourself not long ago.                             │
│                                                             │
│                              [Continue]                     │
└─────────────────────────────────────────────────────────────┘
```

**Skill Check Event:**
```
┌─────────────────────────────────────────────────────────────┐
│ 🔍 RANDOM ENCOUNTER                                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ A hooded figure beckons you into a shadowy alcove.         │
│ They whisper of a secret cache hidden beneath the          │
│ arena—if you can pick the lock without alerting guards.    │
│                                                             │
│ SKILL CHECK: Sleight of Hand (DC 14)                       │
│ Your Bonus: +5                                              │
│                                                             │
│ [Attempt Check]     [Walk Away]                            │
│                                                             │
│ 💡 Success: Gain 2d10 gold                                 │
│ 💀 Failure: Lose 1d10 gold (bribe guard)                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 12. Technical Implementation

### 12.1 Component Structure

```
src/components/GauntletHUD/
├── GauntletPlayerHUD.jsx          # Main HUD container
├── GauntletPlayerHUD.css          # Core styles
├── components/
│   ├── HUDHeader.jsx              # Header with controls
│   ├── HUDTabBar.jsx              # Tab navigation
│   ├── HUDSlideOut.jsx            # Slide-out panel wrapper
│   ├── TouchKeyboard.jsx          # On-screen keyboard
│   └── tabs/
│       ├── ChatTab.jsx
│       ├── InitiativeTab.jsx
│       ├── SkillsTab.jsx
│       ├── InventoryTab.jsx
│       ├── EquipmentTab.jsx
│       ├── SpellsTab.jsx
│       └── ActionsTab.jsx
├── widgets/
│   ├── CrowdFavorWidget.jsx
│   ├── SecretGoalWidget.jsx
│   ├── ManualRollPrompt.jsx
│   ├── TurnIndicator.jsx
│   └── ActionEconomyTracker.jsx
├── panels/
│   ├── SettingsPanel.jsx
│   ├── MerchantPanel.jsx
│   ├── FactionStandingsPanel.jsx
│   ├── StatisticsPanel.jsx
│   └── TradePanel.jsx
└── hooks/
    ├── useHUDPosition.js
    ├── useSlideDirection.js
    └── useDiceMode.js
```

### 12.2 State Management

```javascript
// GauntletHUDState (per player)
{
  // Position & Display
  corner: 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight',
  customPosition: { x: number, y: number } | null,
  isMinimized: boolean,
  
  // Settings
  settings: {
    fontSize: 'small' | 'medium' | 'large',
    colorTint: 'dark' | 'red' | 'green' | 'blue' | 'gold' | 'purple',
    diceMode: 'digital' | 'auto' | 'manual-raw' | 'manual-total',
  },
  
  // Active State
  activeTab: 'chat' | 'initiative' | 'skills' | 'inventory' | 'equipment' | 'spells' | 'actions',
  activeSlideOut: string | null,
  
  // Input
  keyboardOpen: boolean,
  keyboardTarget: string | null,
  
  // Character Assignment
  assignedCharacterId: string,
}
```

### 12.3 Key CSS Variables for Theming

```css
:root {
  /* Scaling */
  --hud-scale: 1;
  --font-scale: 1;
  
  /* Color Tint (overridden by settings) */
  --hud-tint-bg: rgba(15, 15, 25, 0.90);
  --hud-tint-ring: #9b59b6;
  --hud-tint-accent: #8e44ad;
  --hud-tint-glow: rgba(155, 89, 182, 0.5);
}

.gauntlet-player-hud {
  background: var(--hud-tint-bg);
  transform: scale(var(--hud-scale));
}

.character-token-frame {
  border-color: var(--hud-tint-ring);
  box-shadow: 0 0 15px var(--hud-tint-glow);
}
```

### 12.4 Rotation Handling

```jsx
const GauntletPlayerHUD = ({ corner, characterId }) => {
  const isRotated = corner.includes('top');
  const slideDirection = getSlideDirection(corner);
  
  return (
    <div 
      className={`gauntlet-player-hud ${corner} ${isRotated ? 'rotated' : ''}`}
      style={{
        transform: isRotated ? 'rotate(180deg) scale(var(--hud-scale))' : 'scale(var(--hud-scale))'
      }}
    >
      {/* HUD content */}
    </div>
  );
};
```

### 12.5 Touch Target Sizes

Per touch accessibility guidelines:
- **Minimum**: 44×44px for all interactive elements
- **Recommended**: 48×48px for primary actions
- **Spacing**: 8px minimum between touch targets

---

## Summary

This document outlines the complete design for the Gauntlet Player HUD, a comprehensive touch-friendly interface for the "Gauntlet in The Dark" game mode. Key features include:

1. **Four-corner HUD system** with 180° rotation for shared table play
2. **Glassmorphism visual style** matching the existing Gauntlet aesthetic
3. **Tab-based navigation** for organized access to all features
4. **Smart slide-out panels** that extend away from screen edges
5. **Touch keyboard** for text input without physical keyboards
6. **Customizable settings** including color tints and dice modes
7. **Combat-optimized** with initiative tracking, action economy, and quick actions
8. **Rest phase features** including merchants, factions, and statistics
9. **Random events system** for exploration during downtime

The design prioritizes touch interaction, visual clarity, and seamless integration with the existing D&D VTT architecture.
