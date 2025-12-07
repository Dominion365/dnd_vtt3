/**
 * Generate Import Report
 * Analyzes all imported sources and generates a comprehensive report
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const MONSTER_DATA_PATH = path.join(PROJECT_ROOT, 'public', 'assets', 'monsters', 'data');
const INDEX_PATH = path.join(MONSTER_DATA_PATH, 'index.json');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function main() {
  log('\n📊 IMPORT REPORT GENERATOR', 'bright');
  log('='.repeat(80), 'bright');
  
  // Load index
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  
  // Categorize sources
  const completed = [];
  const empty = [];
  const withTokens = [];
  const withArt = [];
  
  for (const [code, data] of Object.entries(index.sources)) {
    if (data.monsterCount > 0) {
      completed.push({ code, ...data });
      if (data.hasTokens) withTokens.push(code);
      if (data.hasArt) withArt.push(code);
    } else {
      empty.push(code);
    }
  }
  
  // Sort completed by monster count (descending)
  completed.sort((a, b) => b.monsterCount - a.monsterCount);
  
  // Display summary
  log('\n📈 SUMMARY', 'cyan');
  log(`Total Sources: ${Object.keys(index.sources).length}`, 'green');
  log(`Completed Imports: ${completed.length}`, 'green');
  log(`Empty Sources: ${empty.length}`, 'yellow');
  log(`Total Monsters: ${index.totalMonsters}`, 'bright');
  log(`Sources with Tokens: ${withTokens.length}`, 'green');
  log(`Sources with Art: ${withArt.length}`, 'green');
  
  // Display top 10 sources by monster count
  log('\n🏆 TOP 10 SOURCES BY MONSTER COUNT', 'cyan');
  completed.slice(0, 10).forEach((source, i) => {
    log(`${i + 1}. ${source.code}: ${source.monsterCount} monsters - ${source.name}`, 'blue');
  });
  
  // Display all completed sources
  log('\n✅ ALL COMPLETED IMPORTS', 'cyan');
  completed.forEach(source => {
    const tokens = source.hasTokens ? '🖼️' : '  ';
    const art = source.hasArt ? '🎨' : '  ';
    log(`${tokens}${art} ${source.code.padEnd(15)} ${String(source.monsterCount).padStart(4)} monsters - ${source.name}`, 'green');
  });
  
  // Display empty sources
  if (empty.length > 0) {
    log('\n⚠️  EMPTY SOURCES (No monsters)', 'yellow');
    empty.forEach(code => log(`  - ${code}`, 'yellow'));
  }
  
  // Monster count distribution
  const distribution = {
    '1-10': 0,
    '11-25': 0,
    '26-50': 0,
    '51-100': 0,
    '101+': 0
  };
  
  completed.forEach(source => {
    const count = source.monsterCount;
    if (count <= 10) distribution['1-10']++;
    else if (count <= 25) distribution['11-25']++;
    else if (count <= 50) distribution['26-50']++;
    else if (count <= 100) distribution['51-100']++;
    else distribution['101+']++;
  });
  
  log('\n📊 MONSTER COUNT DISTRIBUTION', 'cyan');
  Object.entries(distribution).forEach(([range, count]) => {
    log(`${range.padEnd(10)} monsters: ${count} sources`, 'blue');
  });
  
  log('\n' + '='.repeat(80), 'bright');
  log('Report generated successfully!', 'green');
  log('Last updated: ' + index.lastUpdated, 'cyan');
  log('='.repeat(80) + '\n', 'bright');
}

try {
  main();
} catch (error) {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
}