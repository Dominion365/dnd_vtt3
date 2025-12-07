/**
 * 5etools Compendium Import Script
 * Imports spells, classes, races, items, backgrounds, and feats from 5etools
 * Organizes data by source book following the bestiary pattern
 * 
 * Usage: node scripts/import-5etools-compendium.js <5ETOOLS_DATA_PATH>
 * Example: node scripts/import-5etools-compendium.js "D:/Coding/5etools/data"
 */

const fs = require('fs');
const path = require('path');

// Configuration
const PROJECT_ROOT = path.join(__dirname, '..');
const COMPENDIUM_DATA_PATH = path.join(PROJECT_ROOT, 'public', 'assets', 'compendium');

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
  
  if (args.length < 1) {
    log('❌ Error: Missing required argument', 'red');
    log('\nUsage: node scripts/import-5etools-compendium.js <5ETOOLS_DATA_PATH>', 'yellow');
    log('Example: node scripts/import-5etools-compendium.js "D:/Coding/5etools/data"', 'cyan');
    process.exit(1);
  }
  
  return {
    fivetoolsPath: path.resolve(args[0])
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
  
  return fivetoolsPath;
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
 * Ensure directory exists
 */
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Import spells (already organized by source)
 */
function importSpells(fivetoolsPath) {
  log('\n📜 Importing Spells...', 'cyan');
  
  const spellsDir = path.join(fivetoolsPath, 'spells');
  const spellsIndexPath = path.join(spellsDir, 'index.json');
  
  if (!fs.existsSync(spellsIndexPath)) {
    log('⚠️  Spells index not found', 'yellow');
    return { sources: {}, totalSpells: 0 };
  }
  
  const index = loadJsonFile(spellsIndexPath);
  const sourcesData = {};
  let totalSpells = 0;
  
  for (const [sourceCode, fileName] of Object.entries(index)) {
    const sourceFilePath = path.join(spellsDir, fileName);
    
    if (!fs.existsSync(sourceFilePath)) {
      log(`  ⚠️  File not found: ${fileName}`, 'yellow');
      continue;
    }
    
    const spellData = loadJsonFile(sourceFilePath);
    if (!spellData || !spellData.spell) {
      log(`  ⚠️  Invalid spell data in ${fileName}`, 'yellow');
      continue;
    }
    
    // Create source directory
    const sourceDir = path.join(COMPENDIUM_DATA_PATH, 'data', 'spells', sourceCode);
    ensureDirectoryExists(sourceDir);
    
    // Write spells file
    const outputPath = path.join(sourceDir, 'spells.json');
    fs.writeFileSync(outputPath, JSON.stringify(spellData, null, '\t'));
    
    // Check for fluff file
    const fluffFileName = `fluff-${fileName}`;
    const fluffFilePath = path.join(spellsDir, fluffFileName);
    
    if (fs.existsSync(fluffFilePath)) {
      const fluffData = loadJsonFile(fluffFilePath);
      if (fluffData) {
        const fluffOutputPath = path.join(sourceDir, 'fluff.json');
        fs.writeFileSync(fluffOutputPath, JSON.stringify(fluffData, null, '\t'));
      }
    }
    
    const spellCount = spellData.spell.length;
    totalSpells += spellCount;
    sourcesData[sourceCode] = { spells: spellCount };
    
    log(`  ✅ ${sourceCode}: ${spellCount} spells`, 'green');
  }
  
  log(`✅ Imported ${totalSpells} total spells from ${Object.keys(sourcesData).length} sources`, 'green');
  return { sources: sourcesData, totalSpells };
}

/**
 * Import classes (need to reorganize by source)
 */
function importClasses(fivetoolsPath) {
  log('\n🎓 Importing Classes...', 'cyan');
  
  const classDir = path.join(fivetoolsPath, 'class');
  const classIndexPath = path.join(classDir, 'index.json');
  
  if (!fs.existsSync(classIndexPath)) {
    log('⚠️  Class index not found', 'yellow');
    return { sources: {}, totalClasses: 0 };
  }
  
  const index = loadJsonFile(classIndexPath);
  const sourceMap = {}; // source -> classes
  let totalClasses = 0;
  
  // Load all class files and organize by source
  for (const [className, fileName] of Object.entries(index)) {
    const classFilePath = path.join(classDir, fileName);
    
    if (!fs.existsSync(classFilePath)) {
      log(`  ⚠️  File not found: ${fileName}`, 'yellow');
      continue;
    }
    
    const classData = loadJsonFile(classFilePath);
    if (!classData || !classData.class) {
      log(`  ⚠️  Invalid class data in ${fileName}`, 'yellow');
      continue;
    }
    
    // Group classes by source
    classData.class.forEach(cls => {
      const source = cls.source;
      if (!sourceMap[source]) {
        sourceMap[source] = { classes: [] };
      }
      sourceMap[source].classes.push(cls);
    });
    
    // Also handle subclasses if present
    if (classData.subclass) {
      classData.subclass.forEach(subcls => {
        const source = subcls.source;
        if (!sourceMap[source]) {
          sourceMap[source] = { classes: [], subclasses: [] };
        }
        if (!sourceMap[source].subclasses) {
          sourceMap[source].subclasses = [];
        }
        sourceMap[source].subclasses.push(subcls);
      });
    }
    
    // Check for fluff file
    const fluffFileName = `fluff-${fileName}`;
    const fluffFilePath = path.join(classDir, fluffFileName);
    
    if (fs.existsSync(fluffFilePath)) {
      const fluffData = loadJsonFile(fluffFilePath);
      if (fluffData && fluffData.classFluff) {
        fluffData.classFluff.forEach(fluff => {
          const source = fluff.source;
          if (sourceMap[source]) {
            if (!sourceMap[source].fluff) {
              sourceMap[source].fluff = [];
            }
            sourceMap[source].fluff.push(fluff);
          }
        });
      }
    }
  }
  
  // Write out organized data by source
  const sourcesData = {};
  for (const [source, data] of Object.entries(sourceMap)) {
    const sourceDir = path.join(COMPENDIUM_DATA_PATH, 'data', 'classes', source);
    ensureDirectoryExists(sourceDir);
    
    // Write classes file
    const classOutput = {
      class: data.classes
    };
    if (data.subclasses && data.subclasses.length > 0) {
      classOutput.subclass = data.subclasses;
    }
    
    const outputPath = path.join(sourceDir, 'classes.json');
    fs.writeFileSync(outputPath, JSON.stringify(classOutput, null, '\t'));
    
    // Write fluff if available
    if (data.fluff && data.fluff.length > 0) {
      const fluffOutput = {
        classFluff: data.fluff
      };
      const fluffOutputPath = path.join(sourceDir, 'fluff.json');
      fs.writeFileSync(fluffOutputPath, JSON.stringify(fluffOutput, null, '\t'));
    }
    
    const classCount = data.classes.length;
    totalClasses += classCount;
    sourcesData[source] = { classes: classCount };
    
    log(`  ✅ ${source}: ${classCount} classes`, 'green');
  }
  
  log(`✅ Imported ${totalClasses} total classes from ${Object.keys(sourcesData).length} sources`, 'green');
  return { sources: sourcesData, totalClasses };
}

/**
 * Split items by source
 */
function importItems(fivetoolsPath) {
  log('\n⚔️  Importing Items...', 'cyan');
  
  const itemsFilePath = path.join(fivetoolsPath, 'items.json');
  const baseItemsFilePath = path.join(fivetoolsPath, 'items-base.json');
  
  // Load fluff data first (from both fluff files) - create a global fluff map
  const fluffFilePath = path.join(fivetoolsPath, 'fluff-items.json');
  const baseFluffFilePath = path.join(fivetoolsPath, 'fluff-items-base.json');
  const globalFluffMap = new Map(); // Map of "name|source" -> fluff data
  
  // Load regular item fluff
  if (fs.existsSync(fluffFilePath)) {
    const fluffData = loadJsonFile(fluffFilePath);
    if (fluffData && fluffData.itemFluff) {
      fluffData.itemFluff.forEach(fluff => {
        const key = `${fluff.name}|${fluff.source}`;
        globalFluffMap.set(key, fluff);
      });
      log(`  ✅ Loaded fluff for ${fluffData.itemFluff.length} items`, 'green');
    }
  }
  
  // Load base item fluff
  if (fs.existsSync(baseFluffFilePath)) {
    const baseFluffData = loadJsonFile(baseFluffFilePath);
    if (baseFluffData && baseFluffData.itemFluff) {
      baseFluffData.itemFluff.forEach(fluff => {
        const key = `${fluff.name}|${fluff.source}`;
        globalFluffMap.set(key, fluff);
      });
      log(`  ✅ Loaded fluff for ${baseFluffData.itemFluff.length} base items`, 'green');
    }
  }
  
  // Group items by source
  const sourceMap = {};
  
  // Import base items (weapons, armor, adventuring gear)
  if (fs.existsSync(baseItemsFilePath)) {
    log('  📦 Loading base items...', 'cyan');
    const baseItemsData = loadJsonFile(baseItemsFilePath);
    if (baseItemsData && baseItemsData.baseitem) {
      baseItemsData.baseitem.forEach(item => {
        const source = item.source;
        if (!sourceMap[source]) {
          sourceMap[source] = [];
        }
        sourceMap[source].push(item);
      });
      log(`  ✅ Loaded ${baseItemsData.baseitem.length} base items`, 'green');
    }
  } else {
    log('  ⚠️  Base items file not found', 'yellow');
  }
  
  // Import regular items (magic items, special items, etc.)
  if (fs.existsSync(itemsFilePath)) {
    log('  📦 Loading magic/special items...', 'cyan');
    const itemsData = loadJsonFile(itemsFilePath);
    if (itemsData && itemsData.item) {
      itemsData.item.forEach(item => {
        const source = item.source;
        if (!sourceMap[source]) {
          sourceMap[source] = [];
        }
        sourceMap[source].push(item);
      });
      log(`  ✅ Loaded ${itemsData.item.length} magic/special items`, 'green');
    }
  } else {
    log('  ⚠️  Items file not found', 'yellow');
  }
  
  if (Object.keys(sourceMap).length === 0) {
    log('⚠️  No items loaded', 'yellow');
    return { sources: {}, totalItems: 0 };
  }
  
  // Write out organized data by source
  const sourcesData = {};
  let totalItems = 0;
  
  for (const [source, items] of Object.entries(sourceMap)) {
    const sourceDir = path.join(COMPENDIUM_DATA_PATH, 'data', 'items', source);
    ensureDirectoryExists(sourceDir);
    
    // Write items file
    const itemOutput = {
      item: items
    };
    const outputPath = path.join(sourceDir, 'items.json');
    fs.writeFileSync(outputPath, JSON.stringify(itemOutput, null, '\t'));
    
    // Collect fluff data for this source
    const fluffForSource = [];
    items.forEach(item => {
      // First try direct match
      const directKey = `${item.name}|${item.source}`;
      if (globalFluffMap.has(directKey)) {
        fluffForSource.push(globalFluffMap.get(directKey));
      } else if (item.reprintedAs) {
        // If item has reprintedAs, try to find fluff from the reprinted version
        const reprintedArray = Array.isArray(item.reprintedAs) ? item.reprintedAs : [item.reprintedAs];
        for (const reprintedRef of reprintedArray) {
          // reprintedRef format: "ItemName|SOURCE" or just "ItemName"
          let reprintedKey = reprintedRef;
          if (typeof reprintedRef === 'object' && reprintedRef.uid) {
            reprintedKey = reprintedRef.uid;
          }
          
          if (globalFluffMap.has(reprintedKey)) {
            // Create a copy of the fluff with the original item's source
            const originalFluff = globalFluffMap.get(reprintedKey);
            const fluffCopy = {
              ...originalFluff,
              source: item.source,
              name: item.name,
              _originalSource: originalFluff.source
            };
            fluffForSource.push(fluffCopy);
            break; // Found fluff, no need to check other reprints
          }
        }
      }
    });
    
    // Write fluff if available
    if (fluffForSource.length > 0) {
      const fluffOutput = {
        itemFluff: fluffForSource
      };
      const fluffOutputPath = path.join(sourceDir, 'fluff.json');
      fs.writeFileSync(fluffOutputPath, JSON.stringify(fluffOutput, null, '\t'));
      log(`  📝 ${source}: ${fluffForSource.length} fluff entries`, 'cyan');
    }
    
    const itemCount = items.length;
    totalItems += itemCount;
    sourcesData[source] = { items: itemCount };
    
    log(`  ✅ ${source}: ${itemCount} items`, 'green');
  }
  
  log(`✅ Imported ${totalItems} total items from ${Object.keys(sourcesData).length} sources`, 'green');
  return { sources: sourcesData, totalItems };
}

/**
 * Split races by source
 */
function importRaces(fivetoolsPath) {
  log('\n👤 Importing Races...', 'cyan');
  
  const racesFilePath = path.join(fivetoolsPath, 'races.json');
  
  if (!fs.existsSync(racesFilePath)) {
    log('⚠️  Races file not found', 'yellow');
    return { sources: {}, totalRaces: 0 };
  }
  
  const racesData = loadJsonFile(racesFilePath);
  if (!racesData || !racesData.race) {
    log('⚠️  Invalid races data', 'yellow');
    return { sources: {}, totalRaces: 0 };
  }
  
  // Load fluff data
  const fluffFilePath = path.join(fivetoolsPath, 'fluff-races.json');
  let fluffBySource = {};
  
  if (fs.existsSync(fluffFilePath)) {
    const fluffData = loadJsonFile(fluffFilePath);
    if (fluffData && fluffData.raceFluff) {
      fluffData.raceFluff.forEach(fluff => {
        const source = fluff.source;
        if (!fluffBySource[source]) {
          fluffBySource[source] = [];
        }
        fluffBySource[source].push(fluff);
      });
    }
  }
  
  // Group races by source
  const sourceMap = {};
  racesData.race.forEach(race => {
    const source = race.source;
    if (!sourceMap[source]) {
      sourceMap[source] = [];
    }
    sourceMap[source].push(race);
  });
  
  // Write out organized data by source
  const sourcesData = {};
  let totalRaces = 0;
  
  for (const [source, races] of Object.entries(sourceMap)) {
    const sourceDir = path.join(COMPENDIUM_DATA_PATH, 'data', 'races', source);
    ensureDirectoryExists(sourceDir);
    
    // Write races file
    const raceOutput = {
      race: races
    };
    const outputPath = path.join(sourceDir, 'races.json');
    fs.writeFileSync(outputPath, JSON.stringify(raceOutput, null, '\t'));
    
    // Write fluff if available
    if (fluffBySource[source]) {
      const fluffOutput = {
        raceFluff: fluffBySource[source]
      };
      const fluffOutputPath = path.join(sourceDir, 'fluff.json');
      fs.writeFileSync(fluffOutputPath, JSON.stringify(fluffOutput, null, '\t'));
    }
    
    const raceCount = races.length;
    totalRaces += raceCount;
    sourcesData[source] = { races: raceCount };
    
    log(`  ✅ ${source}: ${raceCount} races`, 'green');
  }
  
  log(`✅ Imported ${totalRaces} total races from ${Object.keys(sourcesData).length} sources`, 'green');
  return { sources: sourcesData, totalRaces };
}

/**
 * Split backgrounds by source
 */
function importBackgrounds(fivetoolsPath) {
  log('\n📖 Importing Backgrounds...', 'cyan');
  
  const backgroundsFilePath = path.join(fivetoolsPath, 'backgrounds.json');
  
  if (!fs.existsSync(backgroundsFilePath)) {
    log('⚠️  Backgrounds file not found', 'yellow');
    return { sources: {}, totalBackgrounds: 0 };
  }
  
  const backgroundsData = loadJsonFile(backgroundsFilePath);
  if (!backgroundsData || !backgroundsData.background) {
    log('⚠️  Invalid backgrounds data', 'yellow');
    return { sources: {}, totalBackgrounds: 0 };
  }
  
  // Load fluff data
  const fluffFilePath = path.join(fivetoolsPath, 'fluff-backgrounds.json');
  let fluffBySource = {};
  
  if (fs.existsSync(fluffFilePath)) {
    const fluffData = loadJsonFile(fluffFilePath);
    if (fluffData && fluffData.backgroundFluff) {
      fluffData.backgroundFluff.forEach(fluff => {
        const source = fluff.source;
        if (!fluffBySource[source]) {
          fluffBySource[source] = [];
        }
        fluffBySource[source].push(fluff);
      });
    }
  }
  
  // Group backgrounds by source
  const sourceMap = {};
  backgroundsData.background.forEach(background => {
    const source = background.source;
    if (!sourceMap[source]) {
      sourceMap[source] = [];
    }
    sourceMap[source].push(background);
  });
  
  // Write out organized data by source
  const sourcesData = {};
  let totalBackgrounds = 0;
  
  for (const [source, backgrounds] of Object.entries(sourceMap)) {
    const sourceDir = path.join(COMPENDIUM_DATA_PATH, 'data', 'backgrounds', source);
    ensureDirectoryExists(sourceDir);
    
    // Write backgrounds file
    const backgroundOutput = {
      background: backgrounds
    };
    const outputPath = path.join(sourceDir, 'backgrounds.json');
    fs.writeFileSync(outputPath, JSON.stringify(backgroundOutput, null, '\t'));
    
    // Write fluff if available
    if (fluffBySource[source]) {
      const fluffOutput = {
        backgroundFluff: fluffBySource[source]
      };
      const fluffOutputPath = path.join(sourceDir, 'fluff.json');
      fs.writeFileSync(fluffOutputPath, JSON.stringify(fluffOutput, null, '\t'));
    }
    
    const backgroundCount = backgrounds.length;
    totalBackgrounds += backgroundCount;
    sourcesData[source] = { backgrounds: backgroundCount };
    
    log(`  ✅ ${source}: ${backgroundCount} backgrounds`, 'green');
  }
  
  log(`✅ Imported ${totalBackgrounds} total backgrounds from ${Object.keys(sourcesData).length} sources`, 'green');
  return { sources: sourcesData, totalBackgrounds };
}

/**
 * Split feats by source
 */
function importFeats(fivetoolsPath) {
  log('\n⭐ Importing Feats...', 'cyan');
  
  const featsFilePath = path.join(fivetoolsPath, 'feats.json');
  
  if (!fs.existsSync(featsFilePath)) {
    log('⚠️  Feats file not found', 'yellow');
    return { sources: {}, totalFeats: 0 };
  }
  
  const featsData = loadJsonFile(featsFilePath);
  if (!featsData || !featsData.feat) {
    log('⚠️  Invalid feats data', 'yellow');
    return { sources: {}, totalFeats: 0 };
  }
  
  // Load fluff data
  const fluffFilePath = path.join(fivetoolsPath, 'fluff-feats.json');
  let fluffBySource = {};
  
  if (fs.existsSync(fluffFilePath)) {
    const fluffData = loadJsonFile(fluffFilePath);
    if (fluffData && fluffData.featFluff) {
      fluffData.featFluff.forEach(fluff => {
        const source = fluff.source;
        if (!fluffBySource[source]) {
          fluffBySource[source] = [];
        }
        fluffBySource[source].push(fluff);
      });
    }
  }
  
  // Group feats by source
  const sourceMap = {};
  featsData.feat.forEach(feat => {
    const source = feat.source;
    if (!sourceMap[source]) {
      sourceMap[source] = [];
    }
    sourceMap[source].push(feat);
  });
  
  // Write out organized data by source
  const sourcesData = {};
  let totalFeats = 0;
  
  for (const [source, feats] of Object.entries(sourceMap)) {
    const sourceDir = path.join(COMPENDIUM_DATA_PATH, 'data', 'feats', source);
    ensureDirectoryExists(sourceDir);
    
    // Write feats file
    const featOutput = {
      feat: feats
    };
    const outputPath = path.join(sourceDir, 'feats.json');
    fs.writeFileSync(outputPath, JSON.stringify(featOutput, null, '\t'));
    
    // Write fluff if available
    if (fluffBySource[source]) {
      const fluffOutput = {
        featFluff: fluffBySource[source]
      };
      const fluffOutputPath = path.join(sourceDir, 'fluff.json');
      fs.writeFileSync(fluffOutputPath, JSON.stringify(fluffOutput, null, '\t'));
    }
    
    const featCount = feats.length;
    totalFeats += featCount;
    sourcesData[source] = { feats: featCount };
    
    log(`  ✅ ${source}: ${featCount} feats`, 'green');
  }
  
  log(`✅ Imported ${totalFeats} total feats from ${Object.keys(sourcesData).length} sources`, 'green');
  return { sources: sourcesData, totalFeats };
}

/**
 * Generate master sources.json and index.json
 */
function generateIndexFiles(allCategoryData) {
  log('\n📝 Generating index files...', 'cyan');
  
  // Collect all unique sources
  const allSources = new Set();
  Object.values(allCategoryData).forEach(categoryData => {
    Object.keys(categoryData.sources).forEach(source => allSources.add(source));
  });
  
  // Generate sources.json
  const sourcesData = {};
  allSources.forEach(source => {
    sourcesData[source] = {
      code: source,
      categories: {}
    };
    
    // Add category counts for this source
    Object.entries(allCategoryData).forEach(([category, data]) => {
      if (data.sources[source]) {
        sourcesData[source].categories[category] = data.sources[source];
      }
    });
  });
  
  const sourcesPath = path.join(COMPENDIUM_DATA_PATH, 'sources.json');
  fs.writeFileSync(sourcesPath, JSON.stringify(sourcesData, null, 2));
  log(`  ✅ Created sources.json with ${allSources.size} sources`, 'green');
  
  // Generate index.json
  const indexData = {
    categories: {
      spells: {
        path: 'data/spells',
        total: allCategoryData.spells.totalSpells
      },
      classes: {
        path: 'data/classes',
        total: allCategoryData.classes.totalClasses
      },
      items: {
        path: 'data/items',
        total: allCategoryData.items.totalItems
      },
      races: {
        path: 'data/races',
        total: allCategoryData.races.totalRaces
      },
      backgrounds: {
        path: 'data/backgrounds',
        total: allCategoryData.backgrounds.totalBackgrounds
      },
      feats: {
        path: 'data/feats',
        total: allCategoryData.feats.totalFeats
      }
    },
    sources: Array.from(allSources).sort(),
    lastUpdated: new Date().toISOString().split('T')[0]
  };
  
  const indexPath = path.join(COMPENDIUM_DATA_PATH, 'index.json');
  fs.writeFileSync(indexPath, JSON.stringify(indexData, null, 2));
  log(`  ✅ Created index.json`, 'green');
}

/**
 * Generate import summary
 */
function generateSummary(allCategoryData) {
  log('\n' + '='.repeat(60), 'bright');
  log('📊 COMPENDIUM IMPORT SUMMARY', 'bright');
  log('='.repeat(60), 'bright');
  
  log('\n📈 Items Imported:', 'cyan');
  log(`  Spells: ${allCategoryData.spells.totalSpells}`, 'green');
  log(`  Classes: ${allCategoryData.classes.totalClasses}`, 'green');
  log(`  Items: ${allCategoryData.items.totalItems}`, 'green');
  log(`  Races: ${allCategoryData.races.totalRaces}`, 'green');
  log(`  Backgrounds: ${allCategoryData.backgrounds.totalBackgrounds}`, 'green');
  log(`  Feats: ${allCategoryData.feats.totalFeats}`, 'green');
  
  const totalSources = new Set();
  Object.values(allCategoryData).forEach(data => {
    Object.keys(data.sources).forEach(source => totalSources.add(source));
  });
  
  log(`\n📚 Total Sources: ${totalSources.size}`, 'cyan');
  log(`\n✅ Top sources:`, 'cyan');
  Array.from(totalSources).sort().slice(0, 10).forEach(source => {
    log(`  - ${source}`, 'green');
  });
  
  log('\n' + '='.repeat(60), 'bright');
  log('✅ Import completed successfully!', 'green');
  log('='.repeat(60) + '\n', 'bright');
}

/**
 * Main import function
 */
function main() {
  log('\n🚀 5etools Compendium Import Script', 'bright');
  log('='.repeat(60) + '\n', 'bright');
  
  // Parse arguments
  const { fivetoolsPath } = parseArguments();
  
  log(`5etools Path: ${fivetoolsPath}`, 'cyan');
  
  // Validate paths
  validate5etoolsPath(fivetoolsPath);
  
  // Import all categories
  const allCategoryData = {
    spells: importSpells(fivetoolsPath),
    classes: importClasses(fivetoolsPath),
    items: importItems(fivetoolsPath),
    races: importRaces(fivetoolsPath),
    backgrounds: importBackgrounds(fivetoolsPath),
    feats: importFeats(fivetoolsPath)
  };
  
  // Generate index files
  generateIndexFiles(allCategoryData);
  
  // Generate summary
  generateSummary(allCategoryData);
}

// Run the script
try {
  main();
} catch (error) {
  log(`\n❌ Fatal error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
}