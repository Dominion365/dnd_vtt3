/**
 * Test Suite for Enhanced Bonus System
 * 
 * This file contains test functions to verify that the bonus system
 * correctly extracts and applies bonuses from races, classes, and backgrounds
 */

import { 
  extractRaceBonuses, 
  extractClassBonuses, 
  extractBackgroundBonuses,
  applyAllCharacterBonuses,
  getCharacterBonusSummary
} from './bonusEngine.js';

import { createPlayerCharacter, applyCharacterSourceBonuses } from '../models/PlayerCharacter.js';
import { BonusTracker } from '../models/BonusTracker.js';

/**
 * Sample race data for testing (Human variant)
 */
const sampleRaceData = {
  name: 'Human (Variant)',
  ability: [
    { str: 1 },
    { dex: 1 },
    { con: 1 },
    { int: 1 },
    { wis: 1 },
    { cha: 1 }
  ],
  speed: { walk: 30 },
  skillProficiencies: [
    { choose: { from: ['athletics', 'acrobatics', 'sleight of hand', 'stealth'], count: 1 } }
  ],
  languageProficiencies: [
    'Common',
    { choose: { from: ['dwarvish', 'elvish', 'giant'], count: 1 } }
  ],
  entries: [
    {
      type: 'entries',
      name: 'Extra Language',
      entries: ['You can speak, read, and write one extra language of your choice.']
    }
  ]
};

/**
 * Sample class data for testing (Fighter level 1)
 */
const sampleClassData = {
  name: 'Fighter',
  proficiency: {
    armor: ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'],
    weapon: ['Simple Weapons', 'Martial Weapons'],
    savingThrows: ['strength', 'constitution']
  },
  classFeatures: [
    {
      level: 1,
      features: [
        {
          name: 'Fighting Style',
          entries: ['You adopt a particular style of fighting as your specialty.'],
          skillProficiencies: [
            { choose: { from: ['athletics', 'intimidation'], count: 1 } }
          ]
        }
      ]
    }
    ]
  ]
};

/**
 * Sample background data for testing (Soldier)
 */
const sampleBackgroundData = {
  name: 'Soldier',
  skillProficiencies: [
    'athletics',
    'intimidation'
  ],
  toolProficiencies: [
    'land vehicles',
    { choose: { from: ['gaming set', 'musical instrument'], count: 1 } }
  ],
  languageProficiencies: [
    'Common'
  ],
  startingEquipment: [
    'military uniform',
    'insignia of rank'
  ],
  entries: [
    {
      type: 'entries',
      name: 'Military Rank',
      entries: ['You have a military rank from your former service.']
    }
  ]
};

/**
 * Test race bonus extraction
 */
export function testRaceBonusExtraction() {
  console.log('Testing Race Bonus Extraction...');
  
  const bonuses = extractRaceBonuses(sampleRaceData);
  
  console.log(`Extracted ${bonuses.length} race bonuses:`);
  bonuses.forEach((bonus, index) => {
    console.log(`${index + 1}. ${bonus.type}.${bonus.subtype}: ${bonus.value} (${bonus.source})`);
  });
  
  // Verify expected bonuses
  const expectedTypes = ['ability', 'skill', 'language', 'speed', 'trait'];
  const foundTypes = new Set(bonuses.map(b => b.type));
  
  const missingTypes = expectedTypes.filter(type => !foundTypes.has(type));
  if (missingTypes.length > 0) {
    console.warn(`Missing expected bonus types: ${missingTypes.join(', ')}`);
  }
  
  return bonuses;
}

/**
 * Test class bonus extraction
 */
export function testClassBonusExtraction() {
  console.log('Testing Class Bonus Extraction...');
  
  const bonuses = extractClassBonuses(sampleClassData, 1);
  
  console.log(`Extracted ${bonuses.length} class bonuses:`);
  bonuses.forEach((bonus, index) => {
    console.log(`${index + 1}. ${bonus.type}.${bonus.subtype}: ${bonus.value} (${bonus.source})`);
  });
  
  // Verify expected bonuses
  const expectedTypes = ['proficiency'];
  const foundTypes = new Set(bonuses.map(b => b.type));
  
  const missingTypes = expectedTypes.filter(type => !foundTypes.has(type));
  if (missingTypes.length > 0) {
    console.warn(`Missing expected bonus types: ${missingTypes.join(', ')}`);
  }
  
  return bonuses;
}

/**
 * Test background bonus extraction
 */
export function testBackgroundBonusExtraction() {
  console.log('Testing Background Bonus Extraction...');
  
  const bonuses = extractBackgroundBonuses(sampleBackgroundData);
  
  console.log(`Extracted ${bonuses.length} background bonuses:`);
  bonuses.forEach((bonus, index) => {
    console.log(`${index + 1}. ${bonus.type}.${bonus.subtype}: ${bonus.value} (${bonus.source})`);
  });
  
  // Verify expected bonuses
  const expectedTypes = ['skill', 'tool', 'language', 'equipment', 'trait'];
  const foundTypes = new Set(bonuses.map(b => b.type));
  
  const missingTypes = expectedTypes.filter(type => !foundTypes.has(type));
  if (missingTypes.length > 0) {
    console.warn(`Missing expected bonus types: ${missingTypes.join(', ')}`);
  }
  
  return bonuses;
}

/**
 * Test complete bonus application to character
 */
export async function testCompleteBonusApplication() {
  console.log('Testing Complete Bonus Application...');
  
  // Create test character
  const character = createPlayerCharacter({
    name: 'Test Character',
    race: 'Human (Variant)',
    characterClass: 'Fighter',
    level: 1,
    abilityScores: {
      strength: { base: 14, bonus: 0 },
      dexterity: { base: 12, bonus: 0 },
      constitution: { base: 13, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 8, bonus: 0 },
      charisma: { base: 10, bonus: 0 }
    }
  });

  console.log('Base character created:', character.name);
  
  // Apply all bonuses
  const result = await applyCharacterSourceBonuses(character, {
    raceData: sampleRaceData,
    classData: sampleClassData,
    backgroundData: sampleBackgroundData,
    classLevel: 1
  });

  console.log(`Applied ${result.applied.length} bonuses:`);
  result.applied.forEach((bonus, index) => {
    console.log(`${index + 1}. ${bonus.type}.${bonus.subtype}: ${bonus.value} (${bonus.source})`);
  });

  if (result.requiresChoice.length > 0) {
    console.log(`Requires ${result.requiresChoice.length} choices:`);
    result.requiresChoice.forEach((bonus, index) => {
      console.log(`${index + 1}. ${bonus.type}.${bonus.subtype}: Choose from ${bonus.choiceOptions?.from?.join(', ')}`);
    });
  }

  if (result.errors.length > 0) {
    console.error(`Errors occurred: ${result.errors.join(', ')}`);
  }

  // Test bonus tracker
  const tracker = new BonusTracker(character);
  const validation = tracker.validateBonusConsistency();
  
  console.log('Bonus validation:', validation.valid ? 'PASSED' : 'FAILED');
  if (!validation.valid) {
    console.warn('Validation issues:', validation.issues);
    console.warn('Validation warnings:', validation.warnings);
  }

  // Test bonus summary
  const summary = getCharacterBonusSummary(character);

  return {
    character,
    result,
    validation,
    summary
  };
}

/**
 * Test calculated stats
 */
export function testCalculatedStats(character) {
  console.log('Testing Calculated Stats...');
  
  if (!character.calculatedStats) {
    console.warn('No calculated stats found on character');
    return;
  }

  console.log('Proficiency Bonus:', character.calculatedStats.proficiencyBonus);
  console.log('Ability Modifiers:', character.calculatedStats.abilityModifiers);
  console.log('AC:', character.calculatedStats.ac);
  console.log('Initiative:', character.calculatedStats.initiative);
  console.log('Skills:', character.calculatedStats.skills);
  console.log('Saves:', character.calculatedStats.saves);

  // Verify some basic calculations
  const expectedProfBonus = Math.floor((character.level - 1) / 4) + 2;
  if (character.calculatedStats.proficiencyBonus !== expectedProfBonus) {
    console.error(`Proficiency bonus mismatch: expected ${expectedProfBonus}, got ${character.calculatedStats.proficiencyBonus}`);
  }

  const expectedStrMod = Math.floor((character.abilityScores.strength.base + character.abilityScores.strength.bonus - 10) / 2);
  if (character.calculatedStats.abilityModifiers.strength !== expectedStrMod) {
    console.error(`Strength modifier mismatch: expected ${expectedStrMod}, got ${character.calculatedStats.abilityModifiers.strength}`);
  }
}

/**
 * Run all bonus system tests
 */
export async function runAllBonusTests() {
  console.log('=== Starting Bonus System Tests ===\n');
  
  try {
    // Test individual extraction functions
    const raceBonuses = testRaceBonusExtraction();
    const classBonuses = testClassBonusExtraction();
    const backgroundBonuses = testBackgroundBonusExtraction();
    
    console.log('\n--- Testing Complete Application ---\n');
    
    // Test complete application
    const { character, result, validation, summary } = await testCompleteBonusApplication();
    
    console.log('\n--- Testing Calculated Stats ---\n');
    testCalculatedStats(character);
    
    console.log('\n=== Bonus System Tests Complete ===');
    
    return {
      success: validation.valid && result.errors.length === 0,
      raceBonuses: raceBonuses.length,
      classBonuses: classBonuses.length,
      backgroundBonuses: backgroundBonuses.length,
      totalApplied: result.applied.length,
      totalTracked: summary.total,
      character
    };
    
  } catch (error) {
    console.error('Bonus system tests failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Create a simple test for manual verification
 */
export function createTestCharacter() {
  const character = createPlayerCharacter({
    name: 'Test Hero',
    race: 'Human (Variant)',
    characterClass: 'Fighter',
    level: 1,
    abilityScores: {
      strength: { base: 14, bonus: 0 },
      dexterity: { base: 12, bonus: 0 },
      constitution: { base: 13, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 8, bonus: 0 },
      charisma: { base: 10, bonus: 0 }
    }
  });

  // Manually apply some bonuses to test
  character.abilityScores.strength.bonus += 1; // Human variant bonus
  character.abilityScores.dexterity.bonus += 1;
  character.abilityScores.constitution.bonus += 1;
  character.abilityScores.intelligence.bonus += 1;
  character.abilityScores.wisdom.bonus += 1;
  character.abilityScores.charisma.bonus += 1;

  // Add proficiencies
  character.savingThrows.strength.proficient = true;
  character.savingThrows.constitution.proficient = true;
  character.skills.athletics.proficient = true;

  return character;
}

export default {
  testRaceBonusExtraction,
  testClassBonusExtraction,
  testBackgroundBonusExtraction,
  testCompleteBonusApplication,
  testCalculatedStats,
  runAllBonusTests,
  createTestCharacter,
  sampleData: {
    race: sampleRaceData,
    class: sampleClassData,
    background: sampleBackgroundData
  }
};