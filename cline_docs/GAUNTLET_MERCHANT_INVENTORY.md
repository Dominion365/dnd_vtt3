# Gauntlet Merchant Inventory System

## Overview

The merchant inventory system provides randomized per-player stock for vendors in Gauntlet mode. Each player sees unique items based on their player ID and current wave number. Stock refreshes after each combat mission.

## Core Files

- `src/config/gauntletMerchantItems.js` - All item definitions organized by merchant and rarity
- `src/systems/MerchantInventoryGenerator.js` - Inventory generation and purchase/storage logic

## Merchants

### Zyraxis the Brewer (Alchemy)
- **Location**: The Alchemist's Alcove
- **Specializes in**: Potions, elixirs, consumables, temporary buffs
- **Stock Size**: 8-12 items

### Velindra Shadowweave (Magic)
- **Location**: The Weave's Whisper
- **Specializes in**: Magic equipment, rings, necklaces, cloaks, scrolls
- **Stock Size**: 8-15 items

### Brom Ironhammer (General)
- **Location**: The Iron Forge
- **Specializes in**: Weapons, armor, shields, practical gear
- **Stock Size**: 12-20 items

## Rarity Tiers & Appearance Chances

| Rarity | Appearance Chance | Price Multiplier | Color |
|--------|------------------|------------------|-------|
| Common | 80% | 1.0x | #9d9d9d |
| Uncommon | 50% | 1.5x | #1eff00 |
| Rare | 20% | 2.5x | #0070dd |
| Very Rare | 10% | 4.0x | #a335ee |
| Epic | 5% | 6.0x | #ff8000 |
| Legendary | 2% | 10.0x | #e6cc80 |
| Mythic | 1% | 15.0x | #ff4040 |

## Item Bonuses

### Skill Bonuses
Items can provide +1, +2, or +3 bonuses to D&D 5e skills:
- STR: Athletics
- DEX: Acrobatics, Sleight of Hand, Stealth
- INT: Arcana, History, Investigation, Nature, Religion
- WIS: Animal Handling, Insight, Medicine, Perception, Survival
- CHA: Deception, Intimidation, Performance, Persuasion

### Crowd Favor Bonuses
Items provide starting favor bonuses for combat (capped at +25):
- Common items: +2
- Uncommon items: +4-5
- Rare items: +8
- Very Rare items: +12
- Epic items: +15-18
- Legendary items: +20
- Mythic items: +25 (cap)

## Stock Generation

### Seeded Random Generation
Each player sees deterministic but unique stock:
```javascript
const seed = `${playerId}-${merchantId}-${wave}`;
// Same seed = same items every time
```

### Wave-Locked Items
Higher rarity items unlock at later waves:
- Wave 1: Common, Uncommon available
- Wave 2-3: Rare items appear
- Wave 4-5: Very Rare items
- Wave 6-7: Epic items
- Wave 8-9: Legendary items
- Wave 10+: Mythic items

### Limited Items
Some powerful items are flagged `limited: true`:
- Only purchasable once per run
- Won't reappear after purchase
- Tracked in `previousPurchases` array

## Storage System

Players can reserve items for later purchase:
- 4 storage slots per player
- Reserved items maintain their price
- Items persist between waves
- Can be purchased or removed anytime

## Usage Examples

### Generate Inventory
```javascript
import { generateMerchantInventory } from '../systems/MerchantInventoryGenerator';

const inventory = generateMerchantInventory('zyraxis', 'player-123', 3);
// Returns array of items for wave 3
```

### Get All Merchants
```javascript
import { getAllMerchantInventories } from '../systems/MerchantInventoryGenerator';

const merchants = getAllMerchantInventories('player-123', 3);
// { zyraxis: {...}, velindra: {...}, brom: {...} }
```

### Process Purchase
```javascript
import { processPurchase } from '../systems/MerchantInventoryGenerator';

const result = processPurchase(inventory, 'item-instance-id', playerGold, 1.0);
if (result.success) {
  // Update player gold to result.newGold
  // Add item to player inventory
}
```

### Reserve Item for Storage
```javascript
import { reserveItem } from '../systems/MerchantInventoryGenerator';

const result = reserveItem(inventory, 'item-instance-id', currentStorage, 4);
if (result.success) {
  // Update storage to result.updatedStorage
}
```

### Calculate Equipment Bonuses
```javascript
import { 
  calculateEquippedSkillBonuses, 
  calculateEquippedFavorBonus 
} from '../systems/MerchantInventoryGenerator';

const skillBonuses = calculateEquippedSkillBonuses(equippedItems);
// { athletics: 2, stealth: 3, persuasion: 1 }

const favorBonus = calculateEquippedFavorBonus(equippedItems);
// 12 (capped at 25)
```

## Item Categories

### Equipment (Permanent)
- **Rings**: Skill bonuses, defense, favor
- **Necklaces/Amulets**: Skill bonuses, healing, defense
- **Cloaks**: Stealth, defense, favor
- **Headgear**: Skill bonuses, special abilities
- **Bracers**: Combat bonuses, skill bonuses
- **Boots**: Movement, skill bonuses
- **Weapons**: Attack/damage bonuses, special effects
- **Armor**: AC bonuses, special properties
- **Shields**: AC bonuses

### Consumables (One-Time Use)
- **Potions**: Healing, buffs, special effects
- **Elixirs**: Temporary skill/favor bonuses
- **Scrolls**: One-time spell casting
- **Throwables**: Damage items (acid, fire)
- **Poisons**: Weapon coatings

## Integration Points

### Rest Phase Screen
Stock displays in merchant visit screens during rest phase.

### Combat Start
Favor bonuses from equipment apply to starting crowd favor.

### Skill Checks
Skill bonuses from equipment add to relevant checks.

### Wave Completion
- Stock refreshes with new seed
- New items become available based on wave
- Storage persists
