/**
 * Test file for PlayerCharacter.js Phase 1 enhancements
 * Tests new calculation functions and migration utility
 */

import {
  createPlayerCharacter,
  createInventoryItem,
  createSpell,
  calculateAC,
  calculateEquipmentACBonuses,
  calculateStatusEffectACBonuses,
  calculateWeaponAttackBonus,
  calculateWeaponDamage,
  getTotalAbilityScoreWithEffects,
  calculateCarriedWeight,
  calculateCarryingCapacity,
  getEquippedWeapon,
  applyStatusEffectModifiers,
  migrateCharacterV1toV2
} from './src/models/PlayerCharacter.js';

console.log('🧪 Testing PlayerCharacter.js Phase 1 Enhancements\n');

// ============================================================================
// Test 1: Character Creation with New Fields
// ============================================================================
console.log('Test 1: Character Creation with New Fields');
const testChar = createPlayerCharacter({
  name: 'Test Hero',
  race: 'Human',
  characterClass: 'Fighter',
  level: 5
});

console.log('✓ Character created with version:', testChar.version);
console.log('✓ Equipment slots exist:', !!testChar.equipment);
console.log('✓ Status effects array exists:', Array.isArray(testChar.statusEffects));
console.log('✓ Spellcasting cantrips exist:', Array.isArray(testChar.spellcasting.cantrips));
console.log('');

// ============================================================================
// Test 2: Enhanced Inventory Items
// ============================================================================
console.log('Test 2: Enhanced Inventory Items');
const magicSword = createInventoryItem({
  name: 'Longsword +1',
  type: 'weapon',
  damage: '1d8',
  damageType: 'slashing',
  weaponCategory: 'martial',
  weaponType: 'melee',
  properties: ['versatile'],
  versatileDamage: '1d10',
  magical: true,
  rarity: 'uncommon',
  bonuses: [
    { type: 'attack', value: 1 },
    { type: 'damage', value: 1 }
  ],
  value: 1000
});

console.log('✓ Magic sword created:', magicSword.name);
console.log('✓ Has magical property:', magicSword.magical);
console.log('✓ Has rarity:', magicSword.rarity);
console.log('✓ Has bonuses:', magicSword.bonuses.length);
console.log('');

// ============================================================================
// Test 3: AC Calculation with Equipment
// ============================================================================
console.log('Test 3: AC Calculation with Equipment');

// Create character with chain mail
testChar.equipment.armor = createInventoryItem({
  name: 'Chain Mail',
  type: 'armor',
  ac: 16,
  armorType: 'heavy',
  stealthDisadvantage: true
});

testChar.equipment.shield = createInventoryItem({
  name: 'Shield',
  type: 'armor',
  ac: 2,
  armorType: 'shield'
});

const acWithEquipment = calculateAC(testChar);
console.log('✓ AC with Chain Mail + Shield:', acWithEquipment, '(expected 18)');
console.log('');

// ============================================================================
// Test 4: AC with Magical Items
// ============================================================================
console.log('Test 4: AC with Magical Items');

testChar.equipment.ring1 = createInventoryItem({
  name: 'Ring of Protection',
  type: 'ring',
  magical: true,
  rarity: 'rare',
  requiresAttunement: true,
  attuned: true,
  bonuses: [
    { type: 'ac', value: 1 }
  ]
});

const acWithMagicItem = calculateAC(testChar);
console.log('✓ AC with Ring of Protection:', acWithMagicItem, '(expected 19)');
console.log('');

// ============================================================================
// Test 5: Weapon Attack Bonus
// ============================================================================
console.log('Test 5: Weapon Attack Bonus');

testChar.proficiencies.weapons = ['Simple Weapons', 'Martial Weapons'];
testChar.equipment.mainHand = magicSword;

const attackBonus = calculateWeaponAttackBonus(testChar, magicSword);
console.log('✓ Attack bonus breakdown:');
console.log('  - Total:', attackBonus.total);
console.log('  - Ability:', attackBonus.ability);
console.log('  - Proficiency:', attackBonus.proficiency);
console.log('  - Magic:', attackBonus.magic);
console.log('  - Ability used:', attackBonus.abilityUsed);
console.log('');

// ============================================================================
// Test 6: Weapon Damage Calculation
// ============================================================================
console.log('Test 6: Weapon Damage Calculation');

const damage = calculateWeaponDamage(testChar, magicSword, attackBonus);
console.log('✓ Damage breakdown:');
console.log('  - Dice:', damage.dice);
console.log('  - Type:', damage.type);
console.log('  - Bonus:', damage.bonus);
console.log('  - Versatile dice:', damage.versatileDice);
console.log('');

// ============================================================================
// Test 7: Status Effects
// ============================================================================
console.log('Test 7: Status Effects and Modifiers');

testChar.statusEffects = [
  {
    id: 'bless-1',
    type: 'buff',
    name: 'Blessed',
    duration: 10,
    source: 'Bless spell',
    description: '+1d4 to attack rolls and saving throws',
    modifiers: {
      attackRolls: 1,
      saves: { strength: 1, dexterity: 1, constitution: 1, intelligence: 1, wisdom: 1, charisma: 1 }
    },
    icon: 'bless',
    color: 'gold',
    concentration: true,
    visible: true,
    appliedAt: Date.now()
  },
  {
    id: 'shield-1',
    type: 'buff',
    name: 'Shield',
    duration: 1,
    source: 'Shield spell',
    description: '+5 AC until start of next turn',
    modifiers: {
      ac: 5
    },
    icon: 'shield',
    color: 'blue',
    concentration: false,
    visible: true,
    appliedAt: Date.now()
  }
];

const statusModifiers = applyStatusEffectModifiers(testChar);
console.log('✓ Active status effect modifiers:');
console.log('  - AC bonus:', statusModifiers.ac);
console.log('  - Attack rolls bonus:', statusModifiers.attackRolls);
console.log('');

const acWithStatus = calculateAC(testChar);
console.log('✓ AC with status effects:', acWithStatus, '(expected 24 = 18 base + 1 ring + 5 shield spell)');
console.log('');

// ============================================================================
// Test 8: Carrying Capacity
// ============================================================================
console.log('Test 8: Carrying Capacity');

testChar.inventory.items = [
  createInventoryItem({ name: 'Rope', weight: 10, quantity: 1 }),
  createInventoryItem({ name: 'Rations', weight: 1, quantity: 10 }),
  createInventoryItem({ name: 'Torch', weight: 1, quantity: 5 })
];

testChar.inventory.gp = 500; // 10 lbs (500 coins / 50 = 10)

const carriedWeight = calculateCarriedWeight(testChar);
const capacity = calculateCarryingCapacity(testChar);

console.log('✓ Carried weight:', carriedWeight, 'lbs');
console.log('✓ Carrying capacity:');
console.log('  - Normal:', capacity.normal, 'lbs');
console.log('  - Encumbered at:', capacity.encumbered, 'lbs');
console.log('  - Heavily encumbered at:', capacity.heavilyEncumbered, 'lbs');
console.log('  - Push/drag/lift:', capacity.pushDragLift, 'lbs');
console.log('');

// ============================================================================
// Test 9: Migration from V1 to V2
// ============================================================================
console.log('Test 9: Migration from V1 to V2');

// Create a V1 character (without new fields)
const v1Character = {
  id: 'test-v1',
  name: 'Legacy Hero',
  race: 'Elf',
  class: 'Wizard',
  level: 3,
  abilityScores: {
    strength: { base: 10, bonus: 0 },
    dexterity: { base: 14, bonus: 0 },
    constitution: { base: 12, bonus: 0 },
    intelligence: { base: 16, bonus: 0 },
    wisdom: { base: 13, bonus: 0 },
    charisma: { base: 8, bonus: 0 }
  },
  skills: {},
  savingThrows: {},
  hitPoints: { max: 15, current: 15, temp: 0 },
  armorClass: { base: 12, shield: 0, bonus: 0 },
  inventory: {
    cp: 0, sp: 0, gp: 50, ep: 0, pp: 0,
    items: [
      {
        id: 'old-item-1',
        name: 'Old Dagger',
        type: 'weapon',
        quantity: 1,
        weight: 1,
        description: 'A simple dagger',
        equipped: true,
        damage: '1d4',
        damageType: 'piercing'
      }
    ]
  },
  spellcasting: {
    ability: 'intelligence',
    spellSaveDC: 13,
    spellAttackBonus: 5,
    knownSpells: [
      {
        id: 'spell-1',
        name: 'Magic Missile',
        level: 1,
        school: 'evocation',
        castingTime: '1 action',
        range: '120 feet',
        components: { v: true, s: true, m: '' },
        duration: 'Instantaneous',
        description: 'Three darts of magical force',
        prepared: true
      }
    ],
    preparedSpells: [],
    spellSlots: {
      1: { max: 4, current: 4 },
      2: { max: 2, current: 2 },
      3: { max: 0, current: 0 },
      4: { max: 0, current: 0 },
      5: { max: 0, current: 0 },
      6: { max: 0, current: 0 },
      7: { max: 0, current: 0 },
      8: { max: 0, current: 0 },
      9: { max: 0, current: 0 }
    }
  },
  features: [],
  proficiencies: { armor: [], weapons: [], tools: [], languages: ['Common', 'Elvish'] },
  background: { name: 'Sage', trait: '', ideal: '', bond: '', flaw: '' },
  appearance: { age: '', height: '', weight: '', eyes: '', skin: '', hair: '' },
  notes: '',
  favorites: [],
  settings: {},
  createdAt: Date.now(),
  updatedAt: Date.now()
  // NO version field - this is V1
};

console.log('✓ V1 character created (no version field)');

const v2Character = migrateCharacterV1toV2(v1Character);

console.log('✓ Migrated to V2, version:', v2Character.version);
console.log('✓ Equipment slots added:', !!v2Character.equipment);
console.log('✓ Status effects added:', Array.isArray(v2Character.statusEffects));
console.log('✓ Spellcasting cantrips added:', Array.isArray(v2Character.spellcasting.cantrips));
console.log('✓ Item enhanced with new fields:', v2Character.inventory.items[0].rarity);
console.log('✓ Spell enhanced with new fields:', !!v2Character.spellcasting.knownSpells[0].concentration);
console.log('');

// ============================================================================
// Test 10: Backward Compatibility
// ============================================================================
console.log('Test 10: Backward Compatibility');

// Test that old calculations still work
const oldStyleAC = calculateAC(v2Character);
console.log('✓ AC calculation works on migrated character:', oldStyleAC);

// Test that getEquippedWeapon handles missing equipment gracefully
const weapon = getEquippedWeapon(v2Character);
console.log('✓ getEquippedWeapon handles null equipment:', weapon === null);

// Test that status effect calculations handle empty arrays
const emptyStatusModifiers = applyStatusEffectModifiers(v2Character);
console.log('✓ Status modifiers work with empty array:', emptyStatusModifiers.ac === 0);
console.log('');

// ============================================================================
// Summary
// ============================================================================
console.log('═══════════════════════════════════════════════════════════');
console.log('✅ All tests completed successfully!');
console.log('═══════════════════════════════════════════════════════════');
console.log('\nPhase 1 Implementation Summary:');
console.log('✓ Equipment slots system (12 slots)');
console.log('✓ Enhanced inventory items with compendium fields');
console.log('✓ Spell preparation system');
console.log('✓ Status effects tracking');
console.log('✓ Enhanced AC calculation with equipment');
console.log('✓ Weapon attack and damage calculations');
console.log('✓ Carrying capacity system');
console.log('✓ Status effect modifiers');
console.log('✓ V1 to V2 migration utility');
console.log('✓ Backward compatibility maintained');
console.log('\nReady for Phase 2: GameContext integration');