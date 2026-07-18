/**
 * Script to count monsters in each source and update index.json
 */
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'public', 'assets', 'monsters', 'data');
const indexPath = path.join(dataDir, 'index.json');

// Read the current index
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

// Get all source directories
const sources = fs.readdirSync(dataDir, { withFileTypes: true })
  .filter(dirent => dirent.isDirectory())
  .map(dirent => dirent.name);

console.log(`Found ${sources.length} source directories\n`);

let totalMonsters = 0;

// For each source directory
for (const sourceCode of sources) {
  const bestiaryPath = path.join(dataDir, sourceCode, 'bestiary.json');
  const fluffPath = path.join(dataDir, sourceCode, 'fluff.json');
  
  if (fs.existsSync(bestiaryPath)) {
    try {
      const bestiaryData = JSON.parse(fs.readFileSync(bestiaryPath, 'utf8'));
      const monsterCount = bestiaryData.monster ? bestiaryData.monster.length : 0;
      const hasFluff = fs.existsSync(fluffPath);
      const hasTokens = fs.existsSync(path.join(__dirname, 'public', 'assets', 'monsters', 'images', sourceCode, 'tokens'));
      const hasArt = fs.existsSync(path.join(__dirname, 'public', 'assets', 'monsters', 'images', sourceCode, 'art'));
      
      // Update the index entry
      if (index.sources[sourceCode]) {
        index.sources[sourceCode].monsterCount = monsterCount;
        index.sources[sourceCode].hasTokens = hasTokens;
        index.sources[sourceCode].hasArt = hasArt;
        
        console.log(`✅ ${sourceCode}: ${monsterCount} monsters, fluff: ${hasFluff}, tokens: ${hasTokens}, art: ${hasArt}`);
        totalMonsters += monsterCount;
      } else {
        console.log(`⚠️  ${sourceCode}: Not in index.json!`);
      }
    } catch (error) {
      console.error(`❌ ${sourceCode}: Error reading bestiary.json - ${error.message}`);
    }
  }
}

// Update total count and date
index.totalMonsters = totalMonsters;
index.lastUpdated = new Date().toISOString().split('T')[0];

// Write updated index
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));

console.log(`\n✅ Index updated! Total monsters: ${totalMonsters}`);
console.log(`📝 Updated index.json saved`);