/**
 * Test script to verify fluff data loading for monsters
 */
const fs = require('fs');
const path = require('path');

function mergeFluffData(monsters, fluffData) {
  if (!fluffData || !fluffData.monsterFluff) {
    return;
  }
  
  const fluffMap = new Map();
  fluffData.monsterFluff.forEach(fluff => {
    const key = `${fluff.name}|${fluff.source}`;
    fluffMap.set(key, fluff);
  });
  
  monsters.forEach(monster => {
    const key = `${monster.name}|${monster.source}`;
    if (fluffMap.has(key)) {
      monster.fluff = fluffMap.get(key);
    }
  });
}

const testSources = ['AI', 'AATM', 'BAM'];

console.log('Testing Fluff Data Loading\n');
console.log('='.repeat(80) + '\n');

let totalMonsters = 0;
let monstersWithFluff = 0;
let monstersWithoutFluff = 0;

for (const sourceCode of testSources) {
  const bestiaryPath = path.join(__dirname, 'public', 'assets', 'monsters', 'data', sourceCode, 'bestiary.json');
  const fluffPath = path.join(__dirname, 'public', 'assets', 'monsters', 'data', sourceCode, 'fluff.json');
  
  if (!fs.existsSync(bestiaryPath)) {
    console.log(`⚠️  ${sourceCode}: Bestiary file not found\n`);
    continue;
  }
  
  const bestiaryData = JSON.parse(fs.readFileSync(bestiaryPath, 'utf8'));
  const monsters = bestiaryData.monster || [];
  
  if (fs.existsSync(fluffPath)) {
    const fluffData = JSON.parse(fs.readFileSync(fluffPath, 'utf8'));
    mergeFluffData(monsters, fluffData);
  }
  
  let withFluff = 0;
  let withoutFluff = 0;
  
  monsters.forEach(monster => {
    totalMonsters++;
    if (monster.fluff) {
      withFluff++;
      monstersWithFluff++;
    } else {
      withoutFluff++;
      monstersWithoutFluff++;
    }
  });
  
  console.log(`${sourceCode}: ${monsters.length} monsters`);
  console.log(`  ✅ With fluff: ${withFluff}`);
  console.log(`  ⚠️  Without fluff: ${withoutFluff}`);
  
  // Show a sample monster with fluff
  const sampleWithFluff = monsters.find(m => m.fluff);
  if (sampleWithFluff) {
    console.log(`  📖 Sample: "${sampleWithFluff.name}"`);
    if (sampleWithFluff.fluff.entries) {
      const firstEntry = sampleWithFluff.fluff.entries[0];
      const text = typeof firstEntry === 'string' 
        ? firstEntry 
        : firstEntry.entries?.[0]?.entries?.[0]?.entries?.[0] || JSON.stringify(firstEntry).substring(0, 100);
      const preview = typeof text === 'string' ? text.substring(0, 80) : '';
      console.log(`     "${preview}..."`);
    }
  }
  console.log();
}

console.log('='.repeat(80));
console.log(`\nTotal: ${totalMonsters} monsters`);
console.log(`✅ With fluff: ${monstersWithFluff} (${((monstersWithFluff/totalMonsters)*100).toFixed(1)}%)`);
console.log(`⚠️  Without fluff: ${monstersWithoutFluff} (${((monstersWithoutFluff/totalMonsters)*100).toFixed(1)}%)`);

if (monstersWithFluff === totalMonsters) {
  console.log('\n✅ Perfect! All monsters have fluff text.');
} else if (monstersWithFluff > 0) {
  console.log('\n⚠️  Some monsters are missing fluff text, but this might be expected.');
} else {
  console.log('\n❌ No monsters have fluff text! Something is wrong.');
}