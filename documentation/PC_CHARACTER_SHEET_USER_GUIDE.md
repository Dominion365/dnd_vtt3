# D&D 5e Player Character Sheet - User Guide

**Version:** 1.0  
**Last Updated:** 2025-11-09  
**Status:** Production Ready

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Character Sheet Overview](#character-sheet-overview)
3. [Core Features](#core-features)
4. [Tabs Reference](#tabs-reference)
5. [Keyboard Shortcuts](#keyboard-shortcuts)
6. [Settings & Customization](#settings--customization)
7. [Import & Export](#import--export)
8. [Tips & Best Practices](#tips--best-practices)
9. [Troubleshooting](#troubleshooting)

---

## Getting Started

### Opening a Character Sheet

The Player Character Sheet appears as a draggable window overlay on your VTT interface. You can:
- Move it by dragging the header
- Minimize/restore using the header buttons
- Close it completely with the × button

### First Look

Your character sheet displays:
- **Header**: Name, class, level, XP bar, rest buttons
- **Sidebar**: Portrait, AC, HP, initiative, speed, hit dice, favorites
- **Main Area**: Ability scores and tabbed content
- **Tabs**: Details, Inventory, Spells, Features, Biography

---

## Character Sheet Overview

### Header Section

**Character Name**
- Click to edit your character's name
- Press Enter to save, Escape to cancel

**Class & Level**
- Displays current class and level (e.g., "Fighter 3")
- Supports multiclassing display

**Inspiration** ⭐
- Click to toggle inspiration
- Glows when active

**XP Progress Bar**
- Visual bar showing progress to next level
- Displays current/next level XP values

**Rest Buttons**
- **Short Rest**: Restores short rest resources, allows hit dice spending
- **Long Rest**: Fully restores HP, spell slots, and hit dice

**Window Controls**
- **Settings** ⚙️: Open character settings
- **Import/Export** 📦: Manage character data
- **Minimize** −: Minimize window
- **Close** ×: Close character sheet

### Sidebar

**Portrait**
- Displays character initials by default
- Click to change (feature coming soon)

**AC Badge**
- Shows current Armor Class
- Hover to see calculation breakdown
- Gear icon opens AC configuration (coming soon)

**HP Bar**
- Click current HP to edit manually
- Visual bar shows HP percentage
- Displays temporary HP when present
- Color-coded: Green (healthy), Yellow (wounded), Red (critical)

**Initiative**
- Shows initiative bonus
- Auto-calculated from DEX modifier

**Speed**
- Displays movement speed in feet

**Proficiency Bonus**
- Auto-calculated based on level

**Hit Dice**
- Shows available hit dice by type (d6, d8, d10, d12)
- Click a dot to spend a hit die and heal
- Healing = Hit Die roll + CON modifier (minimum 1 HP)

**Death Saves** (when HP = 0)
- Track successes and failures
- Click boxes to toggle
- 3 successes = stabilized
- 3 failures = death

**Exhaustion**
- Track exhaustion levels 1-6
- Click level pips to set
- Shows current effect

**Favorites**
- Quick-access slots for abilities, spells, attacks
- Drag items from tabs to favorite (coming soon)
- Click to execute favorite action

---

## Core Features

### Ability Scores

Six ability scores displayed prominently:
- **STR** (Strength)
- **DEX** (Dexterity)
- **CON** (Constitution)
- **INT** (Intelligence)
- **WIS** (Wisdom)
- **CHA** (Charisma)

Each shows:
- **Modifier** (large, color-coded: green positive, red negative)
- **Base Score** (below modifier)
- **Roll Button**: Click to roll ability check (d20 + modifier)

**Auto-Calculations:**
- Modifiers calculated from scores
- Saves calculated with proficiency
- Skills calculated with ability + proficiency

### Tabs System

Five tabs organize character information:

1. **Details** 📋 - Skills, saves, proficiencies, senses
2. **Inventory** 🎒 - Equipment, weapons, items, currency
3. **Spells** ✨ - Spellcasting, spell lists, slot tracking
4. **Features** ⚔️ - Class features, racial traits, feats
5. **Biography** 📖 - Personality, appearance, backstory

---

## Tabs Reference

### Details Tab

**Skills Section**
- All 18 D&D 5e skills
- Toggle proficiency: None → Half → Proficient → Expert
- Click skill name to roll skill check
- Shows passive scores (Perception, Investigation, Insight)

**Saving Throws**
- All 6 ability saves
- Toggle proficiency on/off
- Click to roll saving throw

**Senses**
- Darkvision range
- Other special senses
- Passive scores

**Proficiencies**
- Armor proficiencies
- Weapon proficiencies
- Tool proficiencies
- Languages known

### Inventory Tab

**Currency Tracker**
- CP, SP, EP, GP, PP
- Click values to edit
- Auto-converts for purchases

**Carrying Capacity**
- Visual bar shows encumbrance
- Current weight / Max capacity
- Based on Strength score

**Attunement**
- Shows X/3 attuned items
- Tracks magical item attunement

**Equipment Lists**
- Weapons with attack/damage rolls
- Armor with AC calculations
- Consumables with uses tracking
- Tools and other items
- Container organization

**Actions**
- **Equip/Unequip**: Toggle equipped status
- **Attune**: Attune to magical items
- **Use**: Use consumable items
- **Delete**: Remove item from inventory

### Spells Tab

**Spellcasting Header**
- Choose spellcasting ability (INT/WIS/CHA)
- View Spell Save DC (auto-calculated)
- View Spell Attack Bonus (auto-calculated)
- Track prepared spell count (X/Y max)

**Spell Slot Tracker**
- Spell slots by level (1st-9th)
- Visual dots for current/max slots
- Click to spend or restore slots
- Auto-restores on long rest

**Spell Lists**
- Organized by level (Cantrips, 1st-9th)
- Prepare toggle for prepared casters
- Components display (V, S, M)
- School icons
- Concentration indicator
- Ritual indicator

**Spell Actions**
- **Cast**: Expends spell slot, rolls if applicable
- **Cast as Ritual**: No slot required (+10 minutes)
- **Upcast**: Cast at higher level
- **Prepare/Unprepare**: Toggle preparation

### Features Tab

**Class Features**
- Features organized by class
- Limited-use features with pip tracking
- Click to use feature
- Auto-restores on short/long rest

**Racial Traits**
- Features from character race
- Usage tracking for limited abilities

**Feats**
- Selected character feats
- Benefits and bonuses displayed

### Biography Tab

**Characteristics**
- Alignment, Faith, Age
- Height, Weight
- Eyes, Skin, Hair

**Personality**
- Personality Traits
- Ideals
- Bonds
- Flaws

**Appearance**
- Physical description

**Backstory**
- Character history
- Rich text editor

---

## Keyboard Shortcuts

### General
- **Tab**: Navigate between elements
- **Enter**: Activate focused button
- **Escape**: Cancel editing/close dialogs

### Character Name
- **Click**: Start editing
- **Enter**: Save changes
- **Escape**: Cancel editing

### Navigation
- **Tab**: Move through controls
- **Shift+Tab**: Move backwards
- **Arrow Keys**: Navigate within groups

---

## Settings & Customization

Access settings via the ⚙️ button in the header.

### Display Settings
- **Font Size**: Small, Medium, Large
- **Compact Mode**: Reduce spacing
- **Show Optional Fields**: Toggle advanced fields
- **Portrait Size**: Adjust sidebar portrait

### Dice Settings
- **Auto-Roll**: Automatically execute rolls
- **Show Results**: Display roll results
- **Crit Notifications**: Alert on critical hits
- **Advantage Quick Toggle**: Quick advantage/disadvantage

### Character Settings
- **Default Rest Type**: Short or Long
- **Auto-Track Resources**: Auto-decrement uses
- **Auto-Calculate**: Enable stat auto-calculation
- **Confirm Actions**: Show confirmation dialogs

### Advanced Settings
- **Debug Mode**: Enable debug logging
- **Custom Scripts**: Allow user macros

---

## Import & Export

Access via the 📦 button in the header.

### Export Options

**Export Formats:**
- **JSON** (`.json`): Complete character data
- **D&D Beyond** (coming soon)
- **Foundry VTT** (coming soon)

**Export Methods:**
- **Download File**: Save to computer
- **Copy to Clipboard**: Copy JSON data

### Import Options

**Import Sources:**
- **JSON File**: Upload `.json` character file
- **Paste Data**: Paste JSON from clipboard
- **D&D Beyond** (coming soon)

**Import Modes:**
- **Replace**: Overwrite current character
- **Merge**: Combine with existing data
- **New Character**: Create new character

---

## Tips & Best Practices

### Character Management
1. **Save Often**: Use Export to backup your character regularly
2. **Use Favorites**: Pin frequently-used abilities for quick access
3. **Track Resources**: Mark off limited-use features as you use them
4. **Update HP Immediately**: Keep HP current during combat

### Combat Efficiency
1. **Prepare Spell Slots**: Know what slots you have before combat
2. **Check Hit Dice**: Monitor available healing resources
3. **Use Favorites Bar**: Quick-cast common spells and attacks
4. **Track Exhaustion**: Don't forget to update after forced marches

### Organization
1. **Name Items Clearly**: Easy-to-understand item names
2. **Attune Important Items**: Don't forget to attune magical items
3. **Categorize Features**: Keep class features organized
4. **Update Biography**: Keep personality and backstory current

---

## Troubleshooting

### Common Issues

**Character sheet won't open**
- Check if another sheet is open (close first)
- Refresh the page
- Clear browser cache

**Stats not calculating**
- Ensure Auto-Calculate is enabled in settings
- Check that all required fields have values
- Verify ability scores are set

**Changes not saving**
- Check browser's localStorage is enabled
- Ensure sufficient storage space
- Export character as backup

**Spell slots not restoring**
- Use Long Rest button in header
- Check spell slot tracker for manual restore
- Verify rest settings in character preferences

**Debug logs appearing**
- Check Settings → Advanced → Debug Mode
- Toggle off if unwanted
- Logs only appear in browser console (F12)

### Getting Help

If you encounter issues:
1. Check this user guide
2. Review the documentation folder
3. Check browser console for errors (F12)
4. Export character data before troubleshooting
5. Report issues with steps to reproduce

---

## Accessibility Features

The character sheet is designed for accessibility:

- **Keyboard Navigation**: Full keyboard support
- **Screen Reader Compatible**: ARIA labels throughout
- **High Contrast**: Clear visual hierarchy
- **Focus Indicators**: Visible focus states
- **Semantic HTML**: Proper element roles

**For Screen Reader Users:**
- Tab through controls in logical order
- Buttons announce their purpose
- Progress bars announce values
- Groups are properly labeled

---

## Version History

**v1.0 (2025-11-09)**
- Initial production release
- Full D&D 5e character sheet
- All 5 tabs implemented
- Settings and import/export
- Favorites system
- Accessibility support

---

**End of User Guide**

For technical documentation, see:
- [`PC_CHARACTER_SHEET_ARCHITECTURE.md`](../docs/PC_CHARACTER_SHEET_ARCHITECTURE.md:1)
- [`PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md`](../docs/PC_CHARACTER_SHEET_IMPLEMENTATION_PLAN.md:1)
- [`PHASE_16_COMPLETION_SUMMARY.md`](PHASE_16_COMPLETION_SUMMARY.md:1)