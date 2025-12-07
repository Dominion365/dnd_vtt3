# 🏪 Gauntlet Rest Screen - Merchant System

## Overview

The merchant system allows players to buy equipment, consumables, and magic items during the rest phase between arena battles. Three distinct merchant NPCs offer different types of wares, with pricing affected by skill-based haggling and faction standings.

---

## Table of Contents

1. [Merchant NPCs](#merchant-npcs)
2. [Item Pools](#item-pools)
3. [Random Inventory Generation](#random-inventory-generation)
4. [Haggling System](#haggling-system)
5. [Selling Items](#selling-items)
6. [Storage/Layaway System](#storagelayaway-system)
7. [Implementation Examples](#implementation-examples)

---

## Merchant NPCs

### 🧪 Zyraxis the Brewer (Alchemy Merchant)

| Property | Value |
|----------|-------|
| **Name** | Zyraxis the Brewer |
| **Race** | Drow Alchemist |
| **Location** | The Alchemist's Alcove |
| **Specialty** | Potions, poisons, alchemical items |
| **Inventory Size** | 8-12 items |
| **Quote** | "Every victory can be found at the bottom of a vial..." |

**Personality:** Calculating, speaks in riddles, always upselling. Respects cunning customers.

**Affiliated Faction:** Consortium of the Deep Bloom (+10% discount at Friendly standing)

---

### ✨ Velindra Shadowweave (Magic Items Merchant)

| Property | Value |
|----------|-------|
| **Name** | Velindra Shadowweave |
| **Race** | Drow Enchantress |
| **Location** | The Weave's Whisper |
| **Specialty** | Magic weapons, scrolls, wondrous items |
| **Inventory Size** | 8-15 items |
| **Quote** | "Power has a price. Are you willing to pay it?" |

**Personality:** Haughty, mysterious, tests customers' worth. Favors bold buyers.

**Affiliated Faction:** House Xil'raen (+10% discount at Friendly standing)

---

### 📦 Brom Ironhammer (General Goods Merchant)

| Property | Value |
|----------|-------|
| **Name** | Brom Ironhammer |
| **Race** | Duergar Blacksmith |
| **Location** | The Iron Forge |
| **Specialty** | Weapons, armor, adventuring gear |
| **Inventory Size** | 12-20 items |
| **Quote** | "Steel doesn't lie. Neither do I." |

**Personality:** Blunt, honest, no-nonsense. Respects direct customers.

**Affiliated Faction:** Gloomforged Syndicate (+10% discount at Friendly standing)

---

## Item Pools

### Alchemy Pool (Zyraxis)

```javascript
const ALCHEMY_ITEMS = {
  // Always Available (Common)
  common: [
    { id: 'potion-healing', name: 'Potion of Healing', price: 50, icon: '🧪', 
      type: 'consumable', rarity: 'common', effect: 'Heals 2d4+2 HP',
      weight: 0.5, tags: ['healing', 'combat'] },
    { id: 'antitoxin', name: 'Antitoxin', price: 50, icon: '💊',
      type: 'consumable', rarity: 'common', effect: 'Advantage on poison saves for 1 hour',
      weight: 0.1, tags: ['utility', 'combat'] },
    { id: 'acid-vial', name: 'Acid (vial)', price: 25, icon: '🧫',
      type: 'consumable', rarity: 'common', effect: '2d6 acid damage, ranged 20ft',
      weight: 1, tags: ['damage', 'ranged'] },
    { id: 'alchemist-fire', name: "Alchemist's Fire", price: 50, icon: '🔥',
      type: 'consumable', rarity: 'common', effect: '1d4 fire damage/turn, DC 10 DEX to extinguish',
      weight: 1, tags: ['damage', 'fire', 'dot'] },
    { id: 'oil-flask', name: 'Oil (flask)', price: 1, icon: '🛢️',
      type: 'consumable', rarity: 'common', effect: 'Flammable, 5ft fire damage area',
      weight: 1, tags: ['utility', 'fire'] },
  ],
  
  // Wave 2+ (Uncommon)
  uncommon: [
    { id: 'potion-greater-healing', name: 'Potion of Greater Healing', price: 150, icon: '🧪',
      type: 'consumable', rarity: 'uncommon', effect: 'Heals 4d4+4 HP',
      weight: 0.5, tags: ['healing', 'combat'], minWave: 2 },
    { id: 'potion-climbing', name: 'Potion of Climbing', price: 75, icon: '🧗',
      type: 'consumable', rarity: 'uncommon', effect: 'Climbing speed equal to walking speed for 1 hour',
      weight: 0.5, tags: ['utility'], minWave: 2 },
    { id: 'potion-heroism', name: 'Potion of Heroism', price: 180, icon: '💪',
      type: 'consumable', rarity: 'uncommon', effect: '10 temp HP, Bless effect for 1 hour',
      weight: 0.5, tags: ['buff', 'combat'], minWave: 2 },
    { id: 'basic-poison', name: 'Basic Poison (vial)', price: 100, icon: '☠️',
      type: 'consumable', rarity: 'uncommon', effect: 'DC 10 CON, 1d4 poison damage',
      weight: 0.1, tags: ['damage', 'poison'], minWave: 2 },
  ],
  
  // Wave 4+ (Rare)
  rare: [
    { id: 'potion-superior-healing', name: 'Potion of Superior Healing', price: 450, icon: '🧪',
      type: 'consumable', rarity: 'rare', effect: 'Heals 8d4+8 HP',
      weight: 0.5, tags: ['healing', 'combat'], minWave: 4, limited: true },
    { id: 'potion-fire-breath', name: 'Potion of Fire Breath', price: 250, icon: '🐉',
      type: 'consumable', rarity: 'rare', effect: '4d6 fire breath weapon, 3 uses',
      weight: 0.5, tags: ['damage', 'fire', 'combat'], minWave: 4, limited: true },
    { id: 'potion-resistance', name: 'Potion of Resistance', price: 300, icon: '🛡️',
      type: 'consumable', rarity: 'rare', effect: 'Resistance to one damage type for 1 hour',
      weight: 0.5, tags: ['defense', 'combat'], minWave: 4, limited: true },
    { id: 'drow-poison', name: 'Drow Poison (vial)', price: 200, icon: '🕷️',
      type: 'consumable', rarity: 'rare', effect: 'DC 13 CON or unconscious for 1 hour',
      weight: 0.1, tags: ['poison', 'control'], minWave: 4, limited: true },
  ]
};
```

### Magic Items Pool (Velindra)

```javascript
const MAGIC_ITEMS = {
  // Spell Scrolls (Levels 1-3 only)
  scrolls: [
    // Level 1 Scrolls (50-100 gp)
    { id: 'scroll-shield', name: 'Scroll of Shield', price: 75, icon: '📜',
      type: 'scroll', rarity: 'common', spellLevel: 1, 
      effect: '+5 AC reaction, blocks Magic Missile', tags: ['defense'] },
    { id: 'scroll-cure-wounds', name: 'Scroll of Cure Wounds', price: 75, icon: '📜',
      type: 'scroll', rarity: 'common', spellLevel: 1,
      effect: 'Heals 1d8 + spellcasting mod', tags: ['healing'] },
    { id: 'scroll-magic-missile', name: 'Scroll of Magic Missile', price: 75, icon: '📜',
      type: 'scroll', rarity: 'common', spellLevel: 1,
      effect: '3 darts, 1d4+1 force each, auto-hit', tags: ['damage'] },
    { id: 'scroll-thunderwave', name: 'Scroll of Thunderwave', price: 75, icon: '📜',
      type: 'scroll', rarity: 'common', spellLevel: 1,
      effect: '2d8 thunder, 15ft cube, push 10ft', tags: ['damage', 'aoe'] },
    
    // Level 2 Scrolls (150-250 gp, Wave 2+)
    { id: 'scroll-hold-person', name: 'Scroll of Hold Person', price: 200, icon: '📜',
      type: 'scroll', rarity: 'uncommon', spellLevel: 2, minWave: 2,
      effect: 'Paralyze humanoid, WIS save', tags: ['control'] },
    { id: 'scroll-invisibility', name: 'Scroll of Invisibility', price: 200, icon: '📜',
      type: 'scroll', rarity: 'uncommon', spellLevel: 2, minWave: 2,
      effect: 'Invisible for 1 hour or until attack/cast', tags: ['utility'] },
    { id: 'scroll-misty-step', name: 'Scroll of Misty Step', price: 150, icon: '📜',
      type: 'scroll', rarity: 'uncommon', spellLevel: 2, minWave: 2,
      effect: 'Teleport 30ft as bonus action', tags: ['mobility'] },
    { id: 'scroll-scorching-ray', name: 'Scroll of Scorching Ray', price: 200, icon: '📜',
      type: 'scroll', rarity: 'uncommon', spellLevel: 2, minWave: 2,
      effect: '3 rays, 2d6 fire each', tags: ['damage', 'fire'] },
      
    // Level 3 Scrolls (300-500 gp, Wave 4+)
    { id: 'scroll-fireball', name: 'Scroll of Fireball', price: 400, icon: '📜',
      type: 'scroll', rarity: 'rare', spellLevel: 3, minWave: 4, limited: true,
      effect: '8d6 fire, 20ft radius', tags: ['damage', 'aoe', 'fire'] },
    { id: 'scroll-counterspell', name: 'Scroll of Counterspell', price: 400, icon: '📜',
      type: 'scroll', rarity: 'rare', spellLevel: 3, minWave: 4, limited: true,
      effect: 'Cancel spell of 3rd level or lower', tags: ['control', 'reaction'] },
    { id: 'scroll-haste', name: 'Scroll of Haste', price: 450, icon: '📜',
      type: 'scroll', rarity: 'rare', spellLevel: 3, minWave: 4, limited: true,
      effect: 'Double speed, +2 AC, extra action', tags: ['buff'] },
  ],
  
  // Magic Weapons
  weapons: [
    { id: 'weapon-plus-1-dagger', name: '+1 Dagger', price: 300, icon: '🗡️',
      type: 'weapon', rarity: 'uncommon', minWave: 2,
      effect: '+1 to attack and damage rolls', damage: '1d4+1', tags: ['melee', 'finesse'] },
    { id: 'weapon-plus-1-longsword', name: '+1 Longsword', price: 400, icon: '⚔️',
      type: 'weapon', rarity: 'uncommon', minWave: 3,
      effect: '+1 to attack and damage rolls', damage: '1d8+1', tags: ['melee', 'versatile'] },
    { id: 'weapon-plus-1-shortbow', name: '+1 Shortbow', price: 400, icon: '🏹',
      type: 'weapon', rarity: 'uncommon', minWave: 3,
      effect: '+1 to attack and damage rolls', damage: '1d6+1', tags: ['ranged'] },
    { id: 'weapon-flametongue-dagger', name: 'Flame Tongue Dagger', price: 800, icon: '🔥',
      type: 'weapon', rarity: 'rare', minWave: 5, limited: true,
      effect: '+2d6 fire damage on hit, sheds light', damage: '1d4 + 2d6 fire', tags: ['melee', 'fire'] },
  ],
  
  // Wondrous Items
  wondrous: [
    { id: 'cloak-protection', name: 'Cloak of Protection', price: 500, icon: '🧥',
      type: 'wondrous', rarity: 'uncommon', slot: 'cloak', minWave: 3,
      effect: '+1 AC and saving throws', tags: ['defense'] },
    { id: 'ring-protection', name: 'Ring of Protection', price: 500, icon: '💍',
      type: 'wondrous', rarity: 'uncommon', slot: 'ring', minWave: 3,
      effect: '+1 AC and saving throws', tags: ['defense'] },
    { id: 'boots-elvenkind', name: 'Boots of Elvenkind', price: 350, icon: '👢',
      type: 'wondrous', rarity: 'uncommon', slot: 'feet', minWave: 2,
      effect: 'Advantage on Stealth checks', tags: ['stealth', 'utility'] },
    { id: 'gloves-thievery', name: 'Gloves of Thievery', price: 400, icon: '🧤',
      type: 'wondrous', rarity: 'uncommon', slot: 'hands', minWave: 2,
      effect: '+5 to Sleight of Hand and lockpicking', tags: ['utility', 'stealth'] },
    { id: 'amulet-health', name: 'Amulet of Health', price: 800, icon: '📿',
      type: 'wondrous', rarity: 'rare', slot: 'necklace', minWave: 5, limited: true,
      effect: 'Constitution score becomes 19', tags: ['stat', 'defense'] },
  ]
};
```

### General Goods Pool (Brom)

```javascript
const GENERAL_ITEMS = {
  // Weapons (Always Available)
  weapons: [
    { id: 'dagger', name: 'Dagger', price: 2, icon: '🗡️', type: 'weapon',
      damage: '1d4', properties: ['finesse', 'light', 'thrown'], range: '20/60' },
    { id: 'handaxe', name: 'Handaxe', price: 5, icon: '🪓', type: 'weapon',
      damage: '1d6', properties: ['light', 'thrown'], range: '20/60' },
    { id: 'javelin', name: 'Javelin', price: 5, icon: '🔱', type: 'weapon',
      damage: '1d6', properties: ['thrown'], range: '30/120' },
    { id: 'longsword', name: 'Longsword', price: 15, icon: '⚔️', type: 'weapon',
      damage: '1d8', properties: ['versatile'], versatileDamage: '1d10' },
    { id: 'shortsword', name: 'Shortsword', price: 10, icon: '⚔️', type: 'weapon',
      damage: '1d6', properties: ['finesse', 'light'] },
    { id: 'greataxe', name: 'Greataxe', price: 30, icon: '🪓', type: 'weapon',
      damage: '1d12', properties: ['heavy', 'two-handed'] },
    { id: 'greatsword', name: 'Greatsword', price: 50, icon: '⚔️', type: 'weapon',
      damage: '2d6', properties: ['heavy', 'two-handed'] },
    { id: 'shortbow', name: 'Shortbow', price: 25, icon: '🏹', type: 'weapon',
      damage: '1d6', properties: ['two-handed'], range: '80/320' },
    { id: 'longbow', name: 'Longbow', price: 50, icon: '🏹', type: 'weapon',
      damage: '1d8', properties: ['heavy', 'two-handed'], range: '150/600' },
    { id: 'light-crossbow', name: 'Light Crossbow', price: 25, icon: '🏹', type: 'weapon',
      damage: '1d8', properties: ['loading', 'two-handed'], range: '80/320' },
  ],
  
  // Armor
  armor: [
    { id: 'leather-armor', name: 'Leather Armor', price: 10, icon: '🥋', type: 'armor',
      ac: 11, acType: 'light', maxDex: null },
    { id: 'studded-leather', name: 'Studded Leather', price: 45, icon: '🥋', type: 'armor',
      ac: 12, acType: 'light', maxDex: null },
    { id: 'chain-shirt', name: 'Chain Shirt', price: 50, icon: '⛓️', type: 'armor',
      ac: 13, acType: 'medium', maxDex: 2 },
    { id: 'scale-mail', name: 'Scale Mail', price: 50, icon: '🐉', type: 'armor',
      ac: 14, acType: 'medium', maxDex: 2, stealthDisadvantage: true },
    { id: 'breastplate', name: 'Breastplate', price: 400, icon: '🛡️', type: 'armor',
      ac: 14, acType: 'medium', maxDex: 2, minWave: 2 },
    { id: 'half-plate', name: 'Half Plate', price: 750, icon: '🛡️', type: 'armor',
      ac: 15, acType: 'medium', maxDex: 2, stealthDisadvantage: true, minWave: 3 },
    { id: 'chain-mail', name: 'Chain Mail', price: 75, icon: '⛓️', type: 'armor',
      ac: 16, acType: 'heavy', strReq: 13, stealthDisadvantage: true },
    { id: 'splint', name: 'Splint Armor', price: 200, icon: '🛡️', type: 'armor',
      ac: 17, acType: 'heavy', strReq: 15, stealthDisadvantage: true, minWave: 2 },
    { id: 'plate', name: 'Plate Armor', price: 1500, icon: '🛡️', type: 'armor',
      ac: 18, acType: 'heavy', strReq: 15, stealthDisadvantage: true, minWave: 4 },
    { id: 'shield', name: 'Shield', price: 10, icon: '🛡️', type: 'shield',
      ac: 2 },
  ],
  
  // Adventuring Gear
  gear: [
    { id: 'rope-50', name: 'Rope (50 ft)', price: 1, icon: '🪢', type: 'gear' },
    { id: 'torch-5', name: 'Torches (5)', price: 1, icon: '🔦', type: 'gear', quantity: 5 },
    { id: 'rations-5', name: 'Rations (5 days)', price: 3, icon: '🍖', type: 'gear', quantity: 5 },
    { id: 'healer-kit', name: "Healer's Kit", price: 5, icon: '🩹', type: 'gear',
      effect: 'Stabilize dying creature (10 uses)' },
    { id: 'arrows-20', name: 'Arrows (20)', price: 1, icon: '🏹', type: 'ammo', quantity: 20 },
    { id: 'bolts-20', name: 'Crossbow Bolts (20)', price: 1, icon: '🏹', type: 'ammo', quantity: 20 },
    { id: 'manacles', name: 'Manacles', price: 2, icon: '⛓️', type: 'gear',
      effect: 'Restrain creature, DC 20 STR to break' },
    { id: 'caltrops', name: 'Caltrops (bag of 20)', price: 1, icon: '📌', type: 'gear',
      effect: '5ft area, DC 15 DEX or stop and take 1 piercing' },
    { id: 'ball-bearings', name: 'Ball Bearings (bag of 1000)', price: 1, icon: '⚫', type: 'gear',
      effect: '10ft area, DC 10 DEX or fall prone' },
  ]
};
```

---

## Random Inventory Generation

### Generator Algorithm

```javascript
// MerchantInventoryGenerator.js

const generateMerchantInventory = (merchantType, wave, factionStandings) => {
  const pool = getMerchantPool(merchantType);
  const inventory = [];
  
  // Determine inventory size based on merchant type
  const sizeRanges = {
    alchemy: { min: 8, max: 12 },
    magic: { min: 8, max: 15 },
    general: { min: 12, max: 20 }
  };
  
  const { min, max } = sizeRanges[merchantType];
  const targetSize = min + Math.floor(Math.random() * (max - min + 1));
  
  // Get faction bonus slots
  const affiliatedFaction = getMerchantFaction(merchantType);
  const factionStanding = factionStandings[affiliatedFaction] || 10;
  const bonusSlots = factionStanding >= 50 ? 2 : factionStanding >= 25 ? 1 : 0;
  
  // Step 1: Add guaranteed common items (40% of inventory)
  const commonItems = pool.common || [];
  const commonCount = Math.ceil(targetSize * 0.4);
  inventory.push(...selectRandomItems(commonItems, commonCount));
  
  // Step 2: Add wave-appropriate uncommon items (30%)
  if (wave >= 2) {
    const uncommonItems = (pool.uncommon || []).filter(i => !i.minWave || i.minWave <= wave);
    const uncommonCount = Math.ceil(targetSize * 0.3);
    inventory.push(...selectRandomItems(uncommonItems, uncommonCount));
  }
  
  // Step 3: Add wave-appropriate rare items (20%)
  if (wave >= 4) {
    const rareItems = (pool.rare || []).filter(i => !i.minWave || i.minWave <= wave);
    const rareCount = Math.ceil(targetSize * 0.2);
    inventory.push(...selectRandomItems(rareItems, rareCount, true)); // Limited items
  }
  
  // Step 4: Add bonus faction items
  if (bonusSlots > 0) {
    const factionItems = getFactionBonusItems(affiliatedFaction, wave);
    inventory.push(...selectRandomItems(factionItems, bonusSlots));
  }
  
  // Step 5: Add unique ID and restock info
  return inventory.map((item, index) => ({
    ...item,
    instanceId: `${merchantType}-${wave}-${index}-${Date.now()}`,
    restockWave: wave + 2, // When this specific item might reappear
    purchased: false
  }));
};

const selectRandomItems = (pool, count, respectLimited = false) => {
  const available = [...pool];
  const selected = [];
  
  while (selected.length < count && available.length > 0) {
    const index = Math.floor(Math.random() * available.length);
    const item = available[index];
    
    // Limited items can only appear once
    if (respectLimited && item.limited) {
      available.splice(index, 1);
    }
    
    // Check if item already selected
    if (!selected.find(s => s.id === item.id)) {
      selected.push({ ...item });
    }
    
    // Remove to avoid duplicates
    available.splice(index, 1);
  }
  
  return selected;
};
```

---

## Haggling System

### Skill Check Mechanics

Players can attempt to haggle when **buying** or **selling** items. They choose one of three skills:

| Skill | Best For | Flavor |
|-------|----------|--------|
| **Persuasion** | Friendly approach | "This would really help my family..." |
| **Intimidation** | Aggressive approach | "You don't want me as an enemy in the arena..." |
| **Deception** | Sneaky approach | "I heard the other merchant is selling for less..." |

### Haggle Resolution

```javascript
// HaggleSystem.js

const HAGGLE_CONFIG = {
  baseDC: {
    common: 10,
    uncommon: 12,
    rare: 15,
    veryRare: 18
  },
  
  results: {
    criticalSuccess: { // Nat 20
      priceModifier: 0.85, // 15% discount
      nextPurchaseModifier: 0.95, // 5% discount on next purchase
      message: "Impressed by your charm, the merchant offers an exceptional deal!"
    },
    success: { // Beat DC
      priceModifier: 0.90, // 10% discount for buying
      sellModifier: 1.10, // 10% better sell price (40% instead of 30%)
      message: "The merchant nods and adjusts the price."
    },
    failure: { // Miss DC
      priceModifier: 1.0, // No change
      message: "The merchant shakes their head. 'Price is firm.'"
    },
    criticalFailure: { // Nat 1
      priceModifier: 1.10, // 10% price INCREASE
      lockedTurns: 1, // Can't haggle with this merchant next rest phase
      message: "The merchant is offended! Prices increase and they refuse further negotiation."
    }
  }
};

const attemptHaggle = (character, merchantId, skill, item) => {
  // Get character's skill bonus
  const skillBonus = calculateSkillModifier(character, skill);
  
  // Roll d20
  const roll = rollD20();
  const total = roll + skillBonus;
  
  // Determine DC based on item rarity
  const dc = HAGGLE_CONFIG.baseDC[item.rarity] || 12;
  
  // Check for critical results
  if (roll === 20) {
    return {
      success: true,
      critical: true,
      roll,
      total,
      dc,
      ...HAGGLE_CONFIG.results.criticalSuccess
    };
  }
  
  if (roll === 1) {
    return {
      success: false,
      critical: true,
      roll,
      total,
      dc,
      ...HAGGLE_CONFIG.results.criticalFailure
    };
  }
  
  // Normal success/failure
  if (total >= dc) {
    return {
      success: true,
      critical: false,
      roll,
      total,
      dc,
      ...HAGGLE_CONFIG.results.success
    };
  }
  
  return {
    success: false,
    critical: false,
    roll,
    total,
    dc,
    ...HAGGLE_CONFIG.results.failure
  };
};
```

### Haggle UI Example

```jsx
// HaggleModal.jsx

const HaggleModal = ({ item, character, merchantId, onResult, onCancel }) => {
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [result, setResult] = useState(null);
  
  const skills = [
    { key: 'persuasion', label: 'Persuasion', icon: '💬', 
      bonus: calculateSkillModifier(character, 'persuasion') },
    { key: 'intimidation', label: 'Intimidation', icon: '😠',
      bonus: calculateSkillModifier(character, 'intimidation') },
    { key: 'deception', label: 'Deception', icon: '🎭',
      bonus: calculateSkillModifier(character, 'deception') }
  ];
  
  const handleAttempt = () => {
    const haggleResult = attemptHaggle(character, merchantId, selectedSkill, item);
    setResult(haggleResult);
    onResult(haggleResult);
  };
  
  return (
    <div className="haggle-modal">
      <h3>Haggle for {item.name}</h3>
      
      <div className="haggle-info">
        <p>Current Price: {item.price} gp</p>
        <p>DC: {HAGGLE_CONFIG.baseDC[item.rarity] || 12}</p>
      </div>
      
      {!result ? (
        <>
          <div className="skill-selection">
            <p>Choose your approach:</p>
            {skills.map(skill => (
              <button
                key={skill.key}
                className={`skill-btn ${selectedSkill === skill.key ? 'selected' : ''}`}
                onClick={() => setSelectedSkill(skill.key)}
              >
                <span className="skill-icon">{skill.icon}</span>
                <span className="skill-name">{skill.label}</span>
                <span className="skill-bonus">
                  {skill.bonus >= 0 ? '+' : ''}{skill.bonus}
                </span>
              </button>
            ))}
          </div>
          
          <div className="haggle-warning">
            ⚠️ Failed haggle attempts may increase prices!
          </div>
          
          <div className="haggle-actions">
            <button onClick={onCancel}>Cancel</button>
            <button 
              onClick={handleAttempt}
              disabled={!selectedSkill}
            >
              Attempt Haggle
            </button>
          </div>
        </>
      ) : (
        <div className={`haggle-result ${result.success ? 'success' : 'failure'}`}>
          <div className="roll-display">
            🎲 [{result.roll}] + {result.total - result.roll} = {result.total} vs DC {result.dc}
          </div>
          <div className="result-message">{result.message}</div>
          {result.success && (
            <div className="new-price">
              New Price: {Math.floor(item.price * result.priceModifier)} gp
            </div>
          )}
          <button onClick={onCancel}>Close</button>
        </div>
      )}
    </div>
  );
};
```

---

## Selling Items

### Base Sell Prices

| Result | Sell Value |
|--------|------------|
| No Haggle | 30% of purchase price |
| Successful Haggle | 40% of purchase price |
| Critical Success | 50% of purchase price |
| Failed Haggle | 20% of purchase price |
| Critical Failure | 10% of purchase price |

### Sell Restrictions

- **Mundane items** can be sold to any merchant
- **Magic items** can only be sold to Velindra
- **Potions/Alchemy** can only be sold to Zyraxis
- **Equipped items** must be unequipped first
- **Quest items** cannot be sold

---

## Storage/Layaway System

### Overview

Each player can reserve up to **4 items** across all merchants. Reserved items are held at their current price and can be purchased later when the player has sufficient gold.

### Storage Data Structure

```javascript
// StorageSystem.js

const STORAGE_CONFIG = {
  maxSlots: 4,
  reservationFee: 0, // Could add a fee in the future
  expirationWaves: null // Items never expire (could change to 3 waves)
};

const storageSchema = {
  // Per-player storage
  [characterId]: [
    {
      item: { /* item data */ },
      merchantId: 'velindra',
      reservedPrice: 350, // Price at time of reservation
      reservedWave: 2, // When it was reserved
      slotIndex: 0
    },
    // ... up to 4 slots
  ]
};

// Storage actions
const addToStorage = (characterId, item, merchantId, currentWave) => {
  const storage = getPlayerStorage(characterId);
  
  if (storage.length >= STORAGE_CONFIG.maxSlots) {
    return { success: false, error: 'Storage is full. Remove an item first.' };
  }
  
  // Check if item already in storage
  if (storage.find(s => s.item.id === item.id)) {
    return { success: false, error: 'Item already in storage.' };
  }
  
  storage.push({
    item: { ...item },
    merchantId,
    reservedPrice: item.price, // Lock in current price
    reservedWave: currentWave,
    slotIndex: storage.length
  });
  
  return { success: true };
};

const removeFromStorage = (characterId, slotIndex) => {
  const storage = getPlayerStorage(characterId);
  storage.splice(slotIndex, 1);
  
  // Re-index remaining items
  storage.forEach((item, index) => {
    item.slotIndex = index;
  });
  
  return { success: true };
};

const purchaseFromStorage = (characterId, slotIndex) => {
  const storage = getPlayerStorage(characterId);
  const slot = storage[slotIndex];
  
  if (!slot) {
    return { success: false, error: 'Invalid storage slot.' };
  }
  
  const playerGold = getPlayerGold(characterId);
  
  if (playerGold < slot.reservedPrice) {
    return { success: false, error: 'Not enough gold.' };
  }
  
  // Complete purchase
  deductGold(characterId, slot.reservedPrice);
  addItemToInventory(characterId, slot.item);
  removeFromStorage(characterId, slotIndex);
  
  return { success: true, item: slot.item, price: slot.reservedPrice };
};
```

### Storage Panel UI

```jsx
// StoragePanel.jsx

const StoragePanel = ({ characterId }) => {
  const storage = usePlayerStorage(characterId);
  const playerGold = usePlayerGold(characterId);
  
  return (
    <div className="storage-panel">
      <div className="storage-header">
        <h3>📦 Reserved Items</h3>
        <span className="storage-slots">{storage.length}/4 slots used</span>
      </div>
      
      <div className="storage-grid">
        {[0, 1, 2, 3].map(slotIndex => {
          const slot = storage[slotIndex];
          
          if (!slot) {
            return (
              <div key={slotIndex} className="storage-slot empty">
                <span className="empty-icon">+</span>
                <span className="empty-text">Empty Slot</span>
              </div>
            );
          }
          
          const canAfford = playerGold >= slot.reservedPrice;
          
          return (
            <div key={slotIndex} className={`storage-slot filled ${slot.item.rarity}`}>
              <div className="slot-item-icon">{slot.item.icon}</div>
              <div className="slot-item-info">
                <div className="slot-item-name">{slot.item.name}</div>
                <div className="slot-item-merchant">From: {slot.merchantId}</div>
                <div className="slot-item-price">{slot.reservedPrice} gp</div>
              </div>
              <div className="slot-actions">
                <button 
                  className="buy-btn"
                  onClick={() => handlePurchase(slotIndex)}
                  disabled={!canAfford}
                >
                  Buy
                </button>
                <button 
                  className="remove-btn"
                  onClick={() => handleRemove(slotIndex)}
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="storage-footer">
        <span className="gold-display">💰 {playerGold} gp</span>
      </div>
    </div>
  );
};
```

---

## Implementation Examples

### Full Merchant Panel Component

```jsx
// EnhancedMerchantPanel.jsx

const EnhancedMerchantPanel = ({ 
  merchantId, 
  character, 
  corner,
  onClose 
}) => {
  const [activeTab, setActiveTab] = useState('buy');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showHaggle, setShowHaggle] = useState(false);
  const [showStorage, setShowStorage] = useState(false);
  
  const { dispatch } = useGame();
  const merchantData = getMerchantData(merchantId);
  const inventory = useMerchantInventory(merchantId);
  const merchantRelation = useMerchantRelation(merchantId);
  const playerGold = character?.inventory?.gold || 0;
  const storage = usePlayerStorage(character?.id);
  
  const handleBuy = (item) => {
    const finalPrice = Math.floor(item.price * merchantRelation.priceModifier);
    
    if (playerGold < finalPrice) {
      showNotification('Not enough gold!');
      return;
    }
    
    dispatch({
      type: 'BUY_ITEM',
      payload: {
        characterId: character.id,
        merchantId,
        item,
        finalPrice
      }
    });
    
    showNotification(`Purchased ${item.name} for ${finalPrice} gp`);
  };
  
  const handleAddToStorage = (item) => {
    if (storage.length >= 4) {
      showNotification('Storage is full!');
      return;
    }
    
    dispatch({
      type: 'ADD_TO_STORAGE',
      payload: {
        characterId: character.id,
        item,
        merchantId,
        price: Math.floor(item.price * merchantRelation.priceModifier)
      }
    });
    
    showNotification(`Reserved ${item.name}`);
  };
  
  return (
    <div className="enhanced-merchant-panel">
      {/* Merchant Header */}
      <div className="merchant-header">
        <img src={merchantData.portrait} alt={merchantData.name} />
        <div className="merchant-info">
          <h2>{merchantData.name}</h2>
          <p className="merchant-quote">"{merchantData.quote}"</p>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="merchant-tabs">
        <button 
          className={activeTab === 'buy' ? 'active' : ''}
          onClick={() => setActiveTab('buy')}
        >
          Buy
        </button>
        <button 
          className={activeTab === 'sell' ? 'active' : ''}
          onClick={() => setActiveTab('sell')}
        >
          Sell
        </button>
        <button 
          className="storage-btn"
          onClick={() => setShowStorage(true)}
        >
          📦 {storage.length}/4
        </button>
      </div>
      
      {/* Gold Display */}
      <div className="gold-bar">
        <span>Your Gold:</span>
        <span className="gold-value">💰 {playerGold} gp</span>
        {merchantRelation.priceModifier !== 1 && (
          <span className={`price-modifier ${merchantRelation.priceModifier < 1 ? 'discount' : 'markup'}`}>
            {merchantRelation.priceModifier < 1 
              ? `${Math.round((1 - merchantRelation.priceModifier) * 100)}% OFF`
              : `${Math.round((merchantRelation.priceModifier - 1) * 100)}% ↑`
            }
          </span>
        )}
      </div>
      
      {/* Item List */}
      <div className="item-list">
        {activeTab === 'buy' ? (
          inventory.filter(i => !i.purchased).map(item => (
            <MerchantItemRow
              key={item.instanceId}
              item={item}
              mode="buy"
              priceModifier={merchantRelation.priceModifier}
              playerGold={playerGold}
              onBuy={() => handleBuy(item)}
              onHaggle={() => { setSelectedItem(item); setShowHaggle(true); }}
              onReserve={() => handleAddToStorage(item)}
              storageAvailable={storage.length < 4}
            />
          ))
        ) : (
          <SellItemsList
            character={character}
            merchantId={merchantId}
            priceModifier={merchantRelation.priceModifier}
          />
        )}
      </div>
      
      {/* Haggle Modal */}
      {showHaggle && selectedItem && (
        <HaggleModal
          item={selectedItem}
          character={character}
          merchantId={merchantId}
          onResult={(result) => {
            if (result.priceModifier !== 1) {
              dispatch({
                type: 'UPDATE_MERCHANT_RELATION',
                payload: { merchantId, priceModifier: result.priceModifier }
              });
            }
            setShowHaggle(false);
          }}
          onCancel={() => setShowHaggle(false)}
        />
      )}
      
      {/* Storage Panel */}
      {showStorage && (
        <StoragePanel
          characterId={character.id}
          onClose={() => setShowStorage(false)}
        />
      )}
    </div>
  );
};
```

---

*Last Updated: December 2025*
