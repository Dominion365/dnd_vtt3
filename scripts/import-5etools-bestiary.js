/**
 * 5etools Bestiary Import Script
 * Imports complete monster data, fluff text, and images from 5etools JSON files
 * 
 * Usage: node scripts/import-5etools-bestiary.js <SOURCE_CODE> <5ETOOLS_DATA_PATH>
 * Example: node scripts/import-5etools-bestiary.js CoS "C:/5etools/data"
 */

const fs = require('fs');
const path = require('path');

// Configuration
const PROJECT_ROOT = path.join(__dirname, '..');
const MONSTER_DATA_PATH = path.join(PROJECT_ROOT, 'public', 'assets', 'monsters', 'data');
const MONSTER_IMAGE_PATH = path.join(PROJECT_ROOT, 'public', 'assets', 'monsters', 'images');
const INDEX_PATH = path.join(MONSTER_DATA_PATH, 'index.json');

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  blue: '\x1b[34m'
};

/**
 * Log with color
 */
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Parse command-line arguments
 */
function parseArguments() {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    log('❌ Error: Missing required arguments', 'red');
    log('\nUsage: node scripts/import-5etools-bestiary.js <SOURCE_CODE> <5ETOOLS_DATA_PATH>', 'yellow');
    log('Example: node scripts/import-5etools-bestiary.js CoS "C:/5etools/data"', 'cyan');
    log('\nAvailable source codes: CoS, MM, MPMM, VGM, MTF, etc.', 'cyan');
    process.exit(1);
  }
  
  return {
    sourceCode: args[0],
    fivetoolsPath: path.resolve(args[1])
  };
}

/**
 * Validate 5etools data path
 */
function validate5etoolsPath(fivetoolsPath) {
  if (!fs.existsSync(fivetoolsPath)) {
    log(`❌ Error: 5etools data path does not exist: ${fivetoolsPath}`, 'red');
    process.exit(1);
  }
  
  const bestiaryPath = path.join(fivetoolsPath, 'bestiary');
  if (!fs.existsSync(bestiaryPath)) {
    log(`❌ Error: Bestiary directory not found: ${bestiaryPath}`, 'red');
    log('Make sure you\'re pointing to the 5etools data directory that contains the "bestiary" folder.', 'yellow');
    process.exit(1);
  }
  
  return bestiaryPath;
}

/**
 * Find bestiary file for source code
 */
function findBestiaryFile(bestiaryPath, sourceCode) {
  const files = fs.readdirSync(bestiaryPath);
  
  // Look for files that match the source code pattern
  const possibleNames = [
    `bestiary-${sourceCode.toLowerCase()}.json`,
    `bestiary-${sourceCode}.json`,
    `${sourceCode.toLowerCase()}.json`,
    `${sourceCode}.json`
  ];
  
  for (const fileName of possibleNames) {
    if (files.includes(fileName)) {
      return path.join(bestiaryPath, fileName);
    }
  }
  
  // If not found, list available files
  log(`❌ Error: Could not find bestiary file for source code "${sourceCode}"`, 'red');
  log('\nAvailable bestiary files:', 'yellow');
  files.filter(f => f.endsWith('.json')).forEach(f => log(`  - ${f}`, 'cyan'));
  process.exit(1);
}

/**
 * Find fluff file for source code
 */
function findFluffFile(bestiaryFile, sourceCode) {
  // Fluff files are in the same directory as the bestiary file
  const bestiaryDir = path.dirname(bestiaryFile);
  
  if (!fs.existsSync(bestiaryDir)) {
    log('⚠️  Warning: Bestiary directory not found', 'yellow');
    return null;
  }
  
  const files = fs.readdirSync(bestiaryDir);
  
  const possibleNames = [
    `fluff-bestiary-${sourceCode.toLowerCase()}.json`,
    `fluff-bestiary-${sourceCode}.json`,
    `fluff-${sourceCode.toLowerCase()}.json`,
    `fluff-${sourceCode}.json`
  ];
  
  for (const fileName of possibleNames) {
    if (files.includes(fileName)) {
      return path.join(bestiaryDir, fileName);
    }
  }
  
  log('⚠️  No fluff file found', 'yellow');
  return null;
}

/**
 * Find legendary groups file
 */
function findLegendaryGroupsFile(bestiaryFile) {
  const bestiaryDir = path.dirname(bestiaryFile);
  
  if (!fs.existsSync(bestiaryDir)) {
    log('⚠️  Warning: Bestiary directory not found', 'yellow');
    return null;
  }
  
  const files = fs.readdirSync(bestiaryDir);
  
  const possibleNames = [
    'bestiary-legendarygroups.json',
    'legendarygroups.json',
    'legendary-groups.json'
  ];
  
  for (const fileName of possibleNames) {
    if (files.includes(fileName)) {
      return path.join(bestiaryDir, fileName);
    }
  }
  
  log('⚠️  No legendary groups file found', 'yellow');
  return null;
}

/**
 * Find image directory for source code
 */
function find5etoolsImageDir(fivetoolsPath, sourceCode) {
  const imgDir = path.join(path.dirname(fivetoolsPath), 'img', 'bestiary');
  
  if (!fs.existsSync(imgDir)) {
    log('⚠️  Warning: No image directory found', 'yellow');
    return null;
  }
  
  // Look for source-specific directory
  const possibleDirs = [
    path.join(imgDir, sourceCode),
    path.join(imgDir, sourceCode.toUpperCase()),
    path.join(imgDir, sourceCode.toLowerCase())
  ];
  
  for (const dir of possibleDirs) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  
  return null;
}

/**
 * Load and parse JSON file
 */
function loadJsonFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    log(`❌ Error reading file ${filePath}: ${error.message}`, 'red');
    return null;
  }
}

/**
 * Filter monsters by source
 */
function filterMonstersBySource(monsters, sourceCode) {
  return monsters.filter(monster => monster.source === sourceCode);
}

/**
 * Copy image file with special character handling
 */
function copyImageFile(sourcePath, destPath) {
  try {
    // Create destination directory if it doesn't exist
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    
    // Copy file
    fs.copyFileSync(sourcePath, destPath);
    return true;
  } catch (error) {
    log(`  ⚠️  Failed to copy image: ${error.message}`, 'yellow');
    return false;
  }
}

/**
 * Find and copy token image for a monster
 * Handles spaces, apostrophes, and other special characters
 */
function copyTokenImage(monster, sourceImageDir, destTokenDir) {
  if (!sourceImageDir) return false;
  
  const monsterName = monster.name;
  
  // Generate possible filename variations
  const variations = [
    monsterName, // Exact match with spaces and special chars
    monsterName.replace(/'/g, "'"), // Try different apostrophe
    monsterName.replace(/'/g, "'"), // Try another apostrophe variant
    monsterName.replace(/['']/g, ''), // Remove apostrophes but keep spaces
    monsterName.replace(/\s+/g, ' '), // Normalize spaces
    monsterName.replace(/\s+/g, '_'), // Replace spaces with underscores
    monsterName.replace(/[^a-zA-Z0-9\s]/g, ''), // Remove special chars but keep spaces
    monsterName.replace(/[^a-zA-Z0-9]/g, ''), // Remove all non-alphanumeric
  ];
  
  // Add lowercase variations
  variations.push(...variations.map(v => v.toLowerCase()));
  
  // Remove duplicates
  const uniqueVariations = [...new Set(variations)];
  
  // Try to find the image file
  const extensions = ['.webp', '.png', '.jpg', '.jpeg'];
  
  for (const variation of uniqueVariations) {
    for (const ext of extensions) {
      const fileName = variation + ext;
      const sourcePath = path.join(sourceImageDir, fileName);
      
      if (fs.existsSync(sourcePath)) {
        // Use the EXACT original monster name for destination (preserve spaces and special chars)
        const destFileName = monsterName + '.webp';
        const destPath = path.join(destTokenDir, destFileName);
        
        if (copyImageFile(sourcePath, destPath)) {
          return true;
        }
      }
    }
  }
  
  // Also check in subdirectories
  if (fs.existsSync(sourceImageDir)) {
    const subdirs = fs.readdirSync(sourceImageDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);
    
    for (const subdir of subdirs) {
      const subdirPath = path.join(sourceImageDir, subdir);
      for (const variation of uniqueVariations) {
        for (const ext of extensions) {
          const fileName = variation + ext;
          const sourcePath = path.join(subdirPath, fileName);
          
          if (fs.existsSync(sourcePath)) {
            const destFileName = monsterName + '.webp';
            const destPath = path.join(destTokenDir, destFileName);
            
            if (copyImageFile(sourcePath, destPath)) {
              return true;
            }
          }
        }
      }
    }
  }
  
  return false;
}

/**
 * Copy all token images for monsters
 */
function copyTokenImages(monsters, sourceImageDir, sourceCode) {
  const destTokenDir = path.join(MONSTER_IMAGE_PATH, sourceCode, 'tokens');
  
  let copiedCount = 0;
  let failedMonsters = [];
  
  log('\n📸 Copying token images...', 'cyan');
  
  for (const monster of monsters) {
    const success = copyTokenImage(monster, sourceImageDir, destTokenDir);
    if (success) {
      copiedCount++;
      process.stdout.write('.');
    } else {
      failedMonsters.push(monster.name);
    }
  }
  
  log(`\n✅ Copied ${copiedCount} token images`, 'green');
  
  if (failedMonsters.length > 0) {
    log(`⚠️  Failed to find images for ${failedMonsters.length} monsters:`, 'yellow');
    failedMonsters.forEach(name => log(`  - ${name}`, 'yellow'));
  }
  
  return copiedCount;
}

/**
 * Copy art images from fluff data
 */
function copyArtImages(fluffData, sourceImageDir, sourceCode) {
  if (!fluffData || !fluffData.monsterFluff) return 0;
  
  const destArtDir = path.join(MONSTER_IMAGE_PATH, sourceCode, 'art');
  let copiedCount = 0;
  
  log('\n🎨 Copying art images...', 'cyan');
  
  for (const fluff of fluffData.monsterFluff) {
    if (!fluff.images || fluff.images.length === 0) continue;
    
    for (const image of fluff.images) {
      if (image.type !== 'image' || !image.href || image.href.type !== 'internal') continue;
      
      const imagePath = image.href.path;
      if (!imagePath || !imagePath.includes('bestiary/')) continue;
      
      // Extract filename from path
      const fileName = path.basename(imagePath);
      const sourcePath = path.join(sourceImageDir, fileName);
      
      if (fs.existsSync(sourcePath)) {
        const destFileName = `${fluff.name}.webp`;
        const destPath = path.join(destArtDir, destFileName);
        
        if (copyImageFile(sourcePath, destPath)) {
          copiedCount++;
          process.stdout.write('.');
        }
      }
    }
  }
  
  log(`\n✅ Copied ${copiedCount} art images`, 'green');
  return copiedCount;
}

/**
 * Create bestiary.json file
 */
function createBestiaryFile(monsters, sourceCode) {
  const outputDir = path.join(MONSTER_DATA_PATH, sourceCode);
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const bestiaryData = {
    monster: monsters
  };
  
  const outputPath = path.join(outputDir, 'bestiary.json');
  fs.writeFileSync(outputPath, JSON.stringify(bestiaryData, null, '\t'));
  
  log(`✅ Created bestiary.json with ${monsters.length} monsters`, 'green');
  return outputPath;
}

/**
 * Create fluff.json file
 */
function createFluffFile(fluffData, sourceCode, monsters) {
  if (!fluffData || !fluffData.monsterFluff) {
    log('⚠️  No fluff data to import', 'yellow');
    return null;
  }
  
  const outputDir = path.join(MONSTER_DATA_PATH, sourceCode);
  
  // Filter fluff entries to only include monsters from this source
  const monsterNames = new Set(monsters.map(m => m.name));
  
  // Also collect names referenced by _copy directives
  const copyReferences = new Set();
  fluffData.monsterFluff.forEach(fluff => {
    if (fluff.source === sourceCode && monsterNames.has(fluff.name) && fluff._copy) {
      copyReferences.add(fluff._copy.name);
    }
  });
  
  const filteredFluff = fluffData.monsterFluff.filter(fluff =>
    fluff.source === sourceCode && (
      monsterNames.has(fluff.name) || // Monster-specific fluff
      copyReferences.has(fluff.name)  // Shared fluff referenced by _copy
    )
  );
  
  const fluffOutput = {
    _meta: {
      internalCopies: ['monsterFluff']
    },
    monsterFluff: filteredFluff
  };
  
  const outputPath = path.join(outputDir, 'fluff.json');
  fs.writeFileSync(outputPath, JSON.stringify(fluffOutput, null, '\t'));
  
  log(`✅ Created fluff.json with ${filteredFluff.length} entries`, 'green');
  return outputPath;
}

/**
 * Create legendarygroups.json file
 */
function createLegendaryGroupsFile(legendaryGroupsData, sourceCode, monsters) {
  if (!legendaryGroupsData || !legendaryGroupsData.legendaryGroup) {
    log('⚠️  No legendary groups data to import', 'yellow');
    return null;
  }
  
  const outputDir = path.join(MONSTER_DATA_PATH, sourceCode);
  
  // Collect legendary group names referenced by monsters
  const legendaryGroupNames = new Set();
  monsters.forEach(monster => {
    if (monster.legendaryGroup) {
      legendaryGroupNames.add(monster.legendaryGroup.name);
    }
  });
  
  // Filter legendary groups to only include those referenced by this source's monsters
  const filteredLegendaryGroups = legendaryGroupsData.legendaryGroup.filter(group =>
    group.source === sourceCode && legendaryGroupNames.has(group.name)
  );
  
  if (filteredLegendaryGroups.length === 0) {
    log('⚠️  No legendary groups found for this source', 'yellow');
    return null;
  }
  
  const legendaryGroupsOutput = {
    legendaryGroup: filteredLegendaryGroups
  };
  
  const outputPath = path.join(outputDir, 'legendarygroups.json');
  fs.writeFileSync(outputPath, JSON.stringify(legendaryGroupsOutput, null, '\t'));
  
  log(`✅ Created legendarygroups.json with ${filteredLegendaryGroups.length} entries`, 'green');
  return outputPath;
}

/**
 * Update index.json
 */
function updateIndex(sourceCode, monsterCount, hasTokens, hasArt, sourceName) {
  const index = loadJsonFile(INDEX_PATH);
  
  if (!index) {
    log('❌ Error: Could not load index.json', 'red');
    return;
  }
  
  // Update or create source entry
  index.sources[sourceCode] = {
    name: sourceName || sourceCode,
    file: `${sourceCode}/bestiary.json`,
    fluff: `${sourceCode}/fluff.json`,
    monsterCount: monsterCount,
    hasTokens: hasTokens,
    hasArt: hasArt
  };
  
  // Recalculate total monsters
  index.totalMonsters = Object.values(index.sources)
    .reduce((sum, source) => sum + (source.monsterCount || 0), 0);
  
  // Update date
  index.lastUpdated = new Date().toISOString().split('T')[0];
  
  // Write updated index
  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2));
  
  log('✅ Updated index.json', 'green');
}

/**
 * Generate import summary
 */
function generateSummary(sourceCode, monsters, tokensCopied, artCopied) {
  log('\n' + '='.repeat(60), 'bright');
  log('📊 IMPORT SUMMARY', 'bright');
  log('='.repeat(60), 'bright');
  
  log(`\nSource: ${sourceCode}`, 'cyan');
  log(`Monsters imported: ${monsters.length}`, 'green');
  log(`Token images: ${tokensCopied}`, 'green');
  log(`Art images: ${artCopied}`, 'green');
  
  // Monster breakdown by CR
  const crCounts = {};
  monsters.forEach(monster => {
    const cr = monster.cr || 'Unknown';
    crCounts[cr] = (crCounts[cr] || 0) + 1;
  });
  
  log('\n📈 Monster by CR:', 'cyan');
  Object.entries(crCounts)
    .sort((a, b) => {
      const crA = a[0] === 'Unknown' ? 999 : parseFloat(a[0]);
      const crB = b[0] === 'Unknown' ? 999 : parseFloat(b[0]);
      return crA - crB;
    })
    .forEach(([cr, count]) => {
      log(`  CR ${cr}: ${count} monsters`, 'cyan');
    });
  
  // Monster breakdown by type
  const typeCounts = {};
  monsters.forEach(monster => {
    const type = typeof monster.type === 'string' ? monster.type : monster.type?.type || 'unknown';
    typeCounts[type] = (typeCounts[type] || 0) + 1;
  });
  
  log('\n🐉 Monsters by Type:', 'cyan');
  Object.entries(typeCounts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([type, count]) => {
      log(`  ${type}: ${count} monsters`, 'cyan');
    });
  
  log('\n' + '='.repeat(60), 'bright');
  log('✅ Import completed successfully!', 'green');
  log('='.repeat(60) + '\n', 'bright');
}

/**
 * Main import function
 */
function main() {
  log('\n🚀 5etools Bestiary Import Script', 'bright');
  log('='.repeat(60) + '\n', 'bright');
  
  // Parse arguments
  const { sourceCode, fivetoolsPath } = parseArguments();
  
  log(`Source Code: ${sourceCode}`, 'cyan');
  log(`5etools Path: ${fivetoolsPath}`, 'cyan');
  
  // Validate paths
  const bestiaryPath = validate5etoolsPath(fivetoolsPath);
  
  // Find bestiary file
  log('\n🔍 Locating bestiary file...', 'yellow');
  const bestiaryFile = findBestiaryFile(bestiaryPath, sourceCode);
  log(`Found: ${path.basename(bestiaryFile)}`, 'green');
  
  // Load bestiary data
  log('\n📖 Loading bestiary data...', 'yellow');
  const bestiaryData = loadJsonFile(bestiaryFile);
  if (!bestiaryData || !bestiaryData.monster) {
    log('❌ Error: Invalid bestiary data', 'red');
    process.exit(1);
  }
  
  // Filter monsters by source
  const allMonsters = bestiaryData.monster;
  const monsters = filterMonstersBySource(allMonsters, sourceCode);
  log(`Found ${monsters.length} monsters for source ${sourceCode} (${allMonsters.length} total in file)`, 'green');
  
  if (monsters.length === 0) {
    log('❌ Error: No monsters found for this source', 'red');
    process.exit(1);
  }
  
  // Find and load fluff file
  log('\n📚 Looking for fluff data...', 'yellow');
  const fluffFile = findFluffFile(bestiaryFile, sourceCode);
  let fluffData = null;
  if (fluffFile) {
    log(`Found: ${path.basename(fluffFile)}`, 'green');
    fluffData = loadJsonFile(fluffFile);
  } else {
    log('⚠️  No fluff file found', 'yellow');
  }
  
  // Find and load legendary groups file
  log('\n⚔️  Looking for legendary groups data...', 'yellow');
  const legendaryGroupsFile = findLegendaryGroupsFile(bestiaryFile);
  let legendaryGroupsData = null;
  if (legendaryGroupsFile) {
    log(`Found: ${path.basename(legendaryGroupsFile)}`, 'green');
    legendaryGroupsData = loadJsonFile(legendaryGroupsFile);
  } else {
    log('⚠️  No legendary groups file found', 'yellow');
  }
  
  // Find image directory
  log('\n🖼️  Looking for images...', 'yellow');
  const sourceImageDir = find5etoolsImageDir(fivetoolsPath, sourceCode);
  if (sourceImageDir) {
    log(`Found: ${sourceImageDir}`, 'green');
  } else {
    log('⚠️  No image directory found', 'yellow');
  }
  
  // Create output files
  log('\n💾 Creating bestiary files...', 'yellow');
  createBestiaryFile(monsters, sourceCode);
  createFluffFile(fluffData, sourceCode, monsters);
  createLegendaryGroupsFile(legendaryGroupsData, sourceCode, monsters);
  
  // Copy images
  let tokensCopied = 0;
  let artCopied = 0;
  
  if (sourceImageDir) {
    tokensCopied = copyTokenImages(monsters, sourceImageDir, sourceCode);
    artCopied = copyArtImages(fluffData, sourceImageDir, sourceCode);
  }
  
  // Update index
  log('\n📝 Updating index...', 'yellow');
  const sourceName = bestiaryData._meta?.sources?.find(s => s.json === sourceCode)?.full || sourceCode;
  updateIndex(
    sourceCode,
    monsters.length,
    tokensCopied > 0,
    artCopied > 0,
    sourceName
  );
  
  // Generate summary
  generateSummary(sourceCode, monsters, tokensCopied, artCopied);
}

// Run the script
try {
  main();
} catch (error) {
  log(`\n❌ Fatal error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
}