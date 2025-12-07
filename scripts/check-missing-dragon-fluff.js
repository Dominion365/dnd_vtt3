const fs = require('fs');
const path = require('path');

// Path to 5etools source
const FIVETOOLS_PATH = 'D:\\Coding\\5etools';
const FIVETOOLS_FLUFF = path.join(FIVETOOLS_PATH, 'data', 'bestiary', 'fluff-bestiary-mm.json');

// Path to imported fluff
const IMPORTED_FLUFF = path.join(__dirname, '..', 'public', 'assets', 'monsters', 'data', 'MM', 'fluff.json');

// Read files
const fiveToolsData = JSON.parse(fs.readFileSync(FIVETOOLS_FLUFF, 'utf8'));
const importedData = JSON.parse(fs.readFileSync(IMPORTED_FLUFF, 'utf8'));

const fiveToolsFluff = fiveToolsData.monsterFluff || [];
const importedFluff = importedData.monsterFluff || [];

// Find base dragon entries (those with entries, not just _copy)
const baseDragonEntries = fiveToolsFluff.filter(f => {
  const name = f.name || '';
  return (
    name.includes('Dragon') && 
    !name.includes('Adult') && 
    !name.includes('Ancient') && 
    !name.includes('Young') &&
    !name.includes('Wyrmling') &&
    f.entries && 
    f.entries.length > 0
  );
});

console.log('\n=== Base Dragon Fluff Entries in 5etools ===');
baseDragonEntries.forEach(f => {
  const imported = importedFluff.find(i => i.name === f.name && i.source === f.source);
  const status = imported ? '✓ IMPORTED' : '✗ MISSING';
  console.log(`${status}: "${f.name}" (${f.source})`);
});

console.log('\n=== Summary ===');
console.log(`Total base dragon entries in 5etools: ${baseDragonEntries.length}`);
console.log(`Missing in imported data: ${baseDragonEntries.filter(f => 
  !importedFluff.find(i => i.name === f.name && i.source === f.source)
).length}`);