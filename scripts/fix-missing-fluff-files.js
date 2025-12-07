/**
 * Fix Missing Fluff Files
 * Creates empty placeholder fluff.json files for sources that don't have fluff data
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const MONSTER_DATA_PATH = path.join(PROJECT_ROOT, 'public', 'assets', 'monsters', 'data');
const INDEX_PATH = path.join(MONSTER_DATA_PATH, 'index.json');

// Empty fluff template
const EMPTY_FLUFF = {
  "_meta": {
    "internalCopies": ["monsterFluff"]
  },
  "monsterFluff": []
};

function log(message, color = 'reset') {
  const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m'
  };
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function main() {
  log('\n🔧 Fixing missing fluff files...', 'cyan');
  
  // Load index
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  
  let fixedCount = 0;
  
  // Check each source
  for (const [sourceCode, sourceData] of Object.entries(index.sources)) {
    const fluffPath = path.join(MONSTER_DATA_PATH, sourceCode, 'fluff.json');
    
    // Check if fluff file exists
    if (!fs.existsSync(fluffPath)) {
      log(`  Creating empty fluff file for ${sourceCode}`, 'yellow');
      
      // Create directory if it doesn't exist
      const sourceDir = path.dirname(fluffPath);
      if (!fs.existsSync(sourceDir)) {
        fs.mkdirSync(sourceDir, { recursive: true });
      }
      
      // Write empty fluff file
      fs.writeFileSync(fluffPath, JSON.stringify(EMPTY_FLUFF, null, '\t'));
      fixedCount++;
    }
  }
  
  log(`\n✅ Created ${fixedCount} empty fluff files`, 'green');
}

try {
  main();
} catch (error) {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
}