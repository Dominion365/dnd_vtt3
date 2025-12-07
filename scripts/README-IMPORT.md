# 5etools Bestiary Import Script

Automated script to import monster data, fluff text, and images from 5etools JSON files into the VTT bestiary system.

## Overview

This script handles the complete import process for 5etools bestiary books:
- ✅ Imports complete monster stat blocks (all fields)
- ✅ Imports fluff text and lore
- ✅ Imports legendary groups (lair actions, regional effects)
- ✅ Copies token images (with special character support)
- ✅ Copies art images
- ✅ Updates the bestiary index
- ✅ Generates detailed import summary

## Prerequisites

1. **Node.js** installed on your system
2. **5etools data** downloaded locally
   - Clone or download from: https://github.com/5etools-mirror-1/5etools-mirror-1.github.io
   - You need the `/data` directory from 5etools

## Usage

### Basic Command

```bash
node scripts/import-5etools-bestiary.js <SOURCE_CODE> <5ETOOLS_DATA_PATH>
```

### Parameters

- `SOURCE_CODE`: The source book code (e.g., CoS, MM, MPMM, VGM, MTF)
- `5ETOOLS_DATA_PATH`: Absolute or relative path to the 5etools `/data` directory

### Examples

**Import Curse of Strahd monsters:**
```bash
node scripts/import-5etools-bestiary.js CoS "C:/5etools/data"
```

**Import Monster Manual monsters:**
```bash
node scripts/import-5etools-bestiary.js MM "/home/user/5etools/data"
```

**Import Volo's Guide to Monsters:**
```bash
node scripts/import-5etools-bestiary.js VGM "./5etools-data/data"
```

## Available Source Codes

Common source codes include:

| Code | Book Name |
|------|-----------|
| MM | Monster Manual |
| MPMM | Mordenkainen Presents: Monsters of the Multiverse |
| VGM | Volo's Guide to Monsters |
| MTF | Mordenkainen's Tome of Foes |
| CoS | Curse of Strahd |
| BGDIA | Baldur's Gate: Descent into Avernus |
| IDRotF | Icewind Dale: Rime of the Frostmaiden |
| ToA | Tomb of Annihilation |
| SKT | Storm King's Thunder |
| OotA | Out of the Abyss |
| PotA | Princes of the Apocalypse |
| HotDQ | Hoard of the Dragon Queen |
| RoT | The Rise of Tiamat |

See the 5etools data files for the complete list.

## What Gets Imported

### Monster Data (bestiary.json)

The script imports ALL monster fields from 5etools:

- **Basic Info**: name, source, page, size, type, alignment
- **Stats**: AC, HP, speed, ability scores
- **Combat**: attacks, actions, reactions, legendary actions
- **Features**: traits, spellcasting, bonus actions
- **Details**: senses, languages, CR, proficiency bonus
- **Special**: save bonuses, skill bonuses, resistances, immunities
- **Variants**: NPC features, legendary groups, etc.

### Fluff Data (fluff.json)

- Lore and description entries
- Image references
- Additional flavor text
- Credits and sources

### Legendary Groups (legendarygroups.json)

- **Lair Actions**: Special actions that can be used in a monster's lair
- **Regional Effects**: Environmental effects around a monster's lair
- **Additional Lair Actions**: Extended lair action options
- Only imported for monsters with `legendaryGroup` references

### Images

**Token Images** (`/images/{SOURCE}/tokens/`):
- Copied with exact filenames (preserving spaces and special characters)
- Handles names like "Ancient Deep Crow", "K'thriss Drow'b", etc.
- Supports multiple image formats (webp, png, jpg)
- Converted to `.webp` format on import

**Art Images** (`/images/{SOURCE}/art/`):
- Full-size monster artwork
- Referenced in fluff entries
- Also converted to `.webp` format

### Index Update

The script automatically updates `public/assets/monsters/data/index.json` with:
- Monster count for the source
- Token availability flag
- Art availability flag
- Updated total monster count
- Last update timestamp

## Special Character Handling

The script properly handles monster names with:
- ✅ Spaces: "Ancient Deep Crow"
- ✅ Apostrophes: "K'thriss Drow'b"
- ✅ Hyphens: "Ki-rin"
- ✅ Parentheses: "Dragon (Ancient Red)"
- ✅ Unicode characters: "Môrgæn"

Images are saved with the EXACT monster name, preserving all special characters.

## Output Structure

After running the script, the following structure is created:

```
public/assets/monsters/
├── data/
│   ├── index.json (updated)
│   └── {SOURCE}/
│       ├── bestiary.json (created)
│       ├── fluff.json (created)
│       └── legendarygroups.json (created, if applicable)
└── images/
    └── {SOURCE}/
        ├── tokens/ (token images)
        │   ├── Monster Name.webp
        │   ├── K'thriss Drow'b.webp
        │   └── Ancient Deep Crow.webp
        └── art/ (artwork)
            ├── Monster Name.webp
            └── Another Monster.webp
```

## Import Summary

After completion, the script displays a detailed summary:

```
📊 IMPORT SUMMARY
============================================================

Source: CoS
Monsters imported: 36
Token images: 34
Art images: 28

📈 Monster by CR:
  CR 0: 2 monsters
  CR 1: 5 monsters
  CR 3: 4 monsters
  ...

🐉 Monsters by Type:
  undead: 12 monsters
  humanoid: 8 monsters
  beast: 6 monsters
  ...

✅ Import completed successfully!
```

## Troubleshooting

### "Bestiary directory not found"
Make sure you're pointing to the 5etools `/data` directory, not the root. The path should contain a `bestiary` folder.

### "Could not find bestiary file"
The source code might be incorrect. The script will list available bestiary files to help you find the right one.

### "No monsters found for this source"
The bestiary file might contain monsters from multiple sources. The script filters by exact source match.

### "Failed to find images"
- Check that the 5etools `/img` directory is in the parent of `/data`
- Some sources may not have images available
- The script continues even if images aren't found

## Testing

For initial testing, use a smaller source book:

```bash
# Small sources for testing (< 20 monsters)
node scripts/import-5etools-bestiary.js AI "C:/5etools/data"
node scripts/import-5etools-bestiary.js AWM "C:/5etools/data"
```

## Advanced Usage

### Batch Import

Create a batch script to import multiple sources:

**Windows (batch.bat):**
```batch
@echo off
node scripts/import-5etools-bestiary.js MM "C:/5etools/data"
node scripts/import-5etools-bestiary.js VGM "C:/5etools/data"
node scripts/import-5etools-bestiary.js MTF "C:/5etools/data"
node scripts/import-5etools-bestiary.js MPMM "C:/5etools/data"
```

**Linux/Mac (batch.sh):**
```bash
#!/bin/bash
node scripts/import-5etools-bestiary.js MM "/path/to/5etools/data"
node scripts/import-5etools-bestiary.js VGM "/path/to/5etools/data"
node scripts/import-5etools-bestiary.js MTF "/path/to/5etools/data"
node scripts/import-5etools-bestiary.js MPMM "/path/to/5etools/data"
```

### Re-importing

To re-import a source (updates existing data):
1. The script will overwrite `bestiary.json` and `fluff.json`
2. Images will be re-copied (overwrites existing)
3. Index entry will be updated

## Notes

- The script preserves the exact JSON structure from 5etools
- All monster data is imported as-is (no transformations)
- The VTT's monster parser handles rendering the data
- Large imports (like MM) may take several minutes
- Progress is shown with dots for each image copied

## Support

If you encounter issues:
1. Check that your 5etools data is up to date
2. Verify the source code is correct
3. Ensure you have write permissions to the project directories
4. Check the console output for specific error messages

## Related Scripts

- `count-monsters.js` - Count monsters in imported sources
- `test-image-loading.js` - Test image path resolution