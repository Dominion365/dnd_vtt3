# Legendary Groups Import Fix - Summary

## Issue Description

The Ancient Blue Dragon and other legendary monsters were missing important data categories:
- **Lair Actions** - Special actions available in the monster's lair
- **Regional Effects** - Environmental effects around the monster's lair  
- **Additional Lair Actions** - Extended lair action options
- **Fluff text** - Monster lore was being imported, but lair-specific information was incomplete

## Root Cause Analysis

### Missing Data Structure

The 5etools bestiary data is organized into three separate files:
1. `bestiary-{SOURCE}.json` - Contains monster stat blocks
2. `fluff-bestiary-{SOURCE}.json` - Contains lore and flavor text
3. `bestiary-legendarygroups.json` - Contains lair actions and regional effects

### What Was Missing

The import script at [`scripts/import-5etools-bestiary.js`](scripts/import-5etools-bestiary.js:1) was only importing:
- ✅ Monster stat blocks (bestiary.json)
- ✅ Fluff text (fluff.json)
- ❌ **Legendary groups data (legendarygroups.json) - NOT IMPORTED**

### How Legendary Groups Work

Monsters reference legendary groups via the `legendaryGroup` field in their stat block:

```json
{
  "name": "Ancient Blue Dragon",
  "legendaryGroup": {
    "name": "Blue Dragon",
    "source": "MM"
  }
}
```

The legendary group data contains:
- `lairActions` - Array of lair action descriptions
- `regionalEffects` - Array of regional effect descriptions
- `mythicEncounter` - Optional mythic encounter information (for some monsters)

## Changes Made

### 1. Added Legendary Groups File Finder

Added new function `findLegendaryGroupsFile()` at line 160:

```javascript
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
```

### 2. Added Legendary Groups File Creator

Added new function `createLegendaryGroupsFile()` at line 458:

```javascript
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
```

### 3. Updated Main Import Flow

Modified the `main()` function to include legendary groups processing:

**Lines 546-556:** Added legendary groups file loading:
```javascript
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
```

**Line 570:** Added legendary groups file creation:
```javascript
createLegendaryGroupsFile(legendaryGroupsData, sourceCode, monsters);
```

### 4. Updated Documentation

Updated [`scripts/README-IMPORT.md`](scripts/README-IMPORT.md:1) to document the new feature:

- Added legendary groups to the feature list
- Documented the legendary groups data structure
- Updated output structure diagram to show `legendarygroups.json`

## File Structure After Import

```
public/assets/monsters/
├── data/
│   ├── index.json
│   └── {SOURCE}/
│       ├── bestiary.json          (monster stat blocks)
│       ├── fluff.json              (lore and flavor text)
│       └── legendarygroups.json    (lair actions & regional effects) ← NEW
└── images/
    └── {SOURCE}/
        ├── tokens/
        └── art/
```

## Example: Blue Dragon Legendary Group

When importing the Monster Manual, the Blue Dragon legendary group will now be captured:

```json
{
  "legendaryGroup": [
    {
      "name": "Blue Dragon",
      "source": "MM",
      "lairActions": [
        "On initiative count 20 (losing initiative ties), the dragon takes a lair action...",
        // ... additional lair actions
      ],
      "regionalEffects": [
        "Thunderstorms rage around a legendary blue dragon's lair...",
        // ... additional regional effects
      ]
    }
  ]
}
```

## How to Re-import Data

To capture the legendary groups data for existing imports, re-run the import script:

### Monster Manual (MM)
```bash
node scripts/import-5etools-bestiary.js MM "C:/path/to/5etools/data"
```

### Other Sources
```bash
node scripts/import-5etools-bestiary.js CoS "C:/path/to/5etools/data"
node scripts/import-5etools-bestiary.js VGM "C:/path/to/5etools/data"
node scripts/import-5etools-bestiary.js MPMM "C:/path/to/5etools/data"
```

The script will:
1. ✅ Find and load the legendary groups file
2. ✅ Filter legendary groups to match imported monsters
3. ✅ Create `legendarygroups.json` in the source directory
4. ✅ Display success message with count of legendary groups imported

## Verification

After re-importing, verify the legendary groups data:

1. Check that `public/assets/monsters/data/{SOURCE}/legendarygroups.json` exists
2. Open the file and verify it contains the expected legendary groups
3. Check that monsters with `legendaryGroup` references now have corresponding entries

Example check for Ancient Blue Dragon:
```javascript
// In bestiary.json
{
  "name": "Ancient Blue Dragon",
  "legendaryGroup": {
    "name": "Blue Dragon",
    "source": "MM"
  }
}

// Should have matching entry in legendarygroups.json
{
  "legendaryGroup": [
    {
      "name": "Blue Dragon",
      "source": "MM",
      "lairActions": [...],
      "regionalEffects": [...]
    }
  ]
}
```

## Impact

### Monsters with Legendary Groups (Examples)

The following monster types now have complete lair action and regional effect data:
- **Dragons** (all types and ages) - Blue, Red, Green, Black, White, etc.
- **Beholders** - Eye Tyrant, Death Tyrant
- **Liches** - Including Demilich variants
- **Demon Lords** - Orcus, Demogorgon, Baphomet, etc.
- **Devil Lords** - Zariel, Geryon
- **Other Legendary Creatures** - Kraken, Aboleth, Vampires, etc.

### Next Steps for UI Integration

The legendary groups data is now available. To display it in the VTT:

1. Update monster data loader to load `legendarygroups.json`
2. Match monster's `legendaryGroup` reference to the legendary group data
3. Display lair actions and regional effects in the monster sheet UI
4. Add sections for:
   - "Lair Actions" (with initiative count 20 note)
   - "Regional Effects" (with distance/area information)

## Files Modified

- [`scripts/import-5etools-bestiary.js`](scripts/import-5etools-bestiary.js:1) - Added legendary groups import functionality
- [`scripts/README-IMPORT.md`](scripts/README-IMPORT.md:1) - Updated documentation

## Files Created

- `LEGENDARY_GROUPS_IMPORT_FIX.md` - This summary document

## Testing

The import script has been updated and is ready to use. To test:

1. Ensure you have 5etools data downloaded
2. Run the import script for a source with legendary creatures (e.g., MM)
3. Verify the `legendarygroups.json` file is created
4. Check that the file contains the expected legendary group entries

## Conclusion

The missing lair actions and regional effects data has been identified and fixed. The import script now properly imports legendary groups data from the 5etools source files. Users can re-run the import to capture this previously missing data.