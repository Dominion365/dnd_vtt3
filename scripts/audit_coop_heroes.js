import { getCoopHeroes } from '../src/config/coopHeroes.js';
import { calculateAC } from '../src/models/PlayerCharacter.js';

// Mock browser globals if needed by the config (though hopefully it's pure JS)
// The config imports from PlayerCharacter.js which might use crypto.randomUUID
if (!global.crypto) {
  global.crypto = { randomUUID: () => 'uuid-' + Math.random() };
}

const heroes = getCoopHeroes();

console.log(`Loaded ${heroes.length} heroes.`);

let errors = 0;

heroes.forEach(hero => {
  console.log(`\nChecking ${hero.name} (${hero.class} - ${hero.race})...`);

  // 1. Check Ability Score Total
  let scoreSum = 0;
  Object.values(hero.abilityScores).forEach(stat => scoreSum += stat.base); // Ignoring bonuses for the 76 sum rule?
  // The prompt said: "use 76 abillitypoints for each... allocated". Usually this means base scores sum to 76 before racial bonuses?
  // Or total? Standard array (15,14,13,12,10,8) = 72. 76 is slightly higher (heroic).
  // Let's check what the code actually did.

  // In the code I wrote:
  // e.g. Cleric: 14+10+15+10+16+11 = 76. Bonuses were added separately (+2 Con, +1 Wis).
  // So the Base sum should be 76.
  if (scoreSum !== 76) {
    console.error(`❌ Ability Score Sum (Base) is ${scoreSum}, expected 76.`);
    errors++;
  } else {
    console.log(`✅ Ability Score Sum: 76`);
  }

  // 2. Check HP
  // Level 3 HP:
  // Level 1: Max Die + CON Mod
  // Level 2: Avg Die + CON Mod
  // Level 3: Avg Die + CON Mod
  // Avg of d6=4, d8=5, d10=6, d12=7

  const conScore = hero.abilityScores.constitution.base + (hero.abilityScores.constitution.bonus || 0);
  const conMod = Math.floor((conScore - 10) / 2);
  const hitDieStr = hero.hitDice.die;
  const dieVal = parseInt(hitDieStr.substring(1));
  const avgDie = Math.floor(dieVal / 2) + 1;

  let expectedHP = (dieVal + conMod) + ((avgDie + conMod) * 2);

  // Special cases
  if (hero.race.includes('Dwarf')) expectedHP += 3; // Dwarven Toughness (Level 3) -> Hill Dwarf usually
  if (hero.subclass?.includes('Draconic')) expectedHP += 3; // Draconic Resilience

  if (hero.hitPoints.max !== expectedHP) {
    console.error(`❌ HP is ${hero.hitPoints.max}, expected ${expectedHP} (Die: ${hitDieStr}, CON: ${conScore} (+${conMod})).`);
    errors++;
  } else {
    console.log(`✅ HP: ${hero.hitPoints.max}`);
  }

  // 3. Check AC
  // We can use the calculateAC helper if available, or do manual check
  // hero.armorClass.total is manually set in the config. Let's verify it matches logic.
  let expectedAC = 10;
  const dexScore = hero.abilityScores.dexterity.base + (hero.abilityScores.dexterity.bonus || 0);
  const dexMod = Math.floor((dexScore - 10) / 2);

  // Armor
  const armor = hero.equipment.armor;
  const shield = hero.equipment.shield;

  if (armor) {
    expectedAC = armor.ac;
    if (armor.armorType === 'light') expectedAC += dexMod;
    if (armor.armorType === 'medium') expectedAC += Math.min(dexMod, 2);
    // heavy gets no dex
  } else {
    // Unarmored
    expectedAC = 10 + dexMod;

    // Monk
    if (hero.class === 'Monk') {
      const wisScore = hero.abilityScores.wisdom.base + (hero.abilityScores.wisdom.bonus || 0);
      const wisMod = Math.floor((wisScore - 10) / 2);
      expectedAC += wisMod;
    }

    // Barbarian
    if (hero.class === 'Barbarian') {
      const conScore = hero.abilityScores.constitution.base + (hero.abilityScores.constitution.bonus || 0);
      const conMod = Math.floor((conScore - 10) / 2);
      expectedAC += conMod; // Unarmored Defense
    }

    // Draconic Sorcerer
    if (hero.subclass?.includes('Draconic')) {
      expectedAC = 13 + dexMod;
    }
  }

  if (shield) {
    expectedAC += shield.ac;
  }

  // Class Features/Fighting Styles
  const defenseStyle = hero.features.find(f => f.name === 'Fighting Style: Defense');
  if (defenseStyle && armor) expectedAC += 1;

  if (hero.armorClass.total !== expectedAC) {
    console.error(`❌ AC is ${hero.armorClass.total}, expected ${expectedAC}.`);
    errors++;
  } else {
    console.log(`✅ AC: ${hero.armorClass.total}`);
  }

  // 4. Check Equipment (Weapon)
  if (!hero.equipment.mainHand) {
    console.error(`❌ No Main Hand Weapon equipped.`);
    errors++;
  } else {
    console.log(`✅ Weapon: ${hero.equipment.mainHand.name}`);
  }

});

if (errors === 0) {
  console.log('\nAll characters passed verification!');
} else {
  console.log(`\nFound ${errors} errors.`);
  process.exit(1);
}
