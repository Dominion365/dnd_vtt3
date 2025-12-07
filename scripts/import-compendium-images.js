const fs = require('fs');
const path = require('path');

// Define source and destination directories
const sourceBaseDir = 'D:/Coding/5etools/img';
const destBaseDir = 'public/assets/compendium/images';

// Categories to import
const categories = [
    { name: 'items', hasSubfolders: false },
    { name: 'spells', hasSubfolders: false },
    { name: 'classes', hasSubfolders: false },
    { name: 'races', hasSubfolders: false },
    { name: 'backgrounds', hasSubfolders: false },
    { name: 'feats', hasSubfolders: false }
];

// Statistics tracking
const stats = {
    totalFiles: 0,
    totalCategories: 0,
    categoryCounts: {}
};

/**
 * Recursively copy image files from source to destination
 */
function copyImagesRecursively(source, dest, category) {
    // Create destination directory if it doesn't exist
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
        console.log(`Created directory: ${dest}`);
    }

    // Read all items in the source directory
    const items = fs.readdirSync(source);

    for (const item of items) {
        const sourcePath = path.join(source, item);
        const destPath = path.join(dest, item);

        // Get stats to determine if it's a directory or file
        const itemStats = fs.statSync(sourcePath);

        if (itemStats.isDirectory()) {
            // Recursively copy subdirectories
            copyImagesRecursively(sourcePath, destPath, category);
        } else if (itemStats.isFile() && item.endsWith('.webp')) {
            // Copy only .webp files
            try {
                fs.copyFileSync(sourcePath, destPath);
                stats.totalFiles++;
                stats.categoryCounts[category] = (stats.categoryCounts[category] || 0) + 1;
                console.log(`Copied: ${item} -> ${category}`);
            } catch (error) {
                console.error(`Error copying ${sourcePath}:`, error.message);
            }
        }
    }
}

/**
 * Generate image index for a category
 */
function generateImageIndex(categoryPath, category) {
    const index = {};
    
    function scanDirectory(dir, prefix = '') {
        if (!fs.existsSync(dir)) return;
        
        const items = fs.readdirSync(dir);
        
        for (const item of items) {
            const itemPath = path.join(dir, item);
            const itemStats = fs.statSync(itemPath);
            
            if (itemStats.isDirectory()) {
                // This is a source directory (e.g., PHB, XGE)
                const source = item;
                scanDirectory(itemPath, source + '/');
            } else if (itemStats.isFile() && item.endsWith('.webp')) {
                // Extract item name from filename (remove .webp extension)
                const itemName = item.replace('.webp', '');
                const relativePath = prefix + item;
                
                // Map item name to image path
                if (!index[itemName]) {
                    index[itemName] = [];
                }
                index[itemName].push(relativePath);
            }
        }
    }
    
    scanDirectory(categoryPath);
    
    // Write index file
    const indexPath = path.join(categoryPath, 'image-index.json');
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
    console.log(`Generated image index: ${indexPath}`);
    console.log(`  - ${Object.keys(index).length} unique items indexed`);
}

/**
 * Create README file documenting the structure
 */
function createReadme() {
    const readmeContent = `# Compendium Images

This directory contains images imported from 5etools for compendium categories.

## Structure

\`\`\`
compendium/images/
  items/{SOURCE}/       - Item images organized by source book
  spells/{SOURCE}/      - Spell illustrations organized by source book
  classes/{SOURCE}/     - Class artwork organized by source book
  races/{SOURCE}/       - Race artwork organized by source book
  backgrounds/{SOURCE}/ - Background images organized by source book
  feats/{SOURCE}/       - Feat images organized by source book
\`\`\`

## Source Abbreviations

Common source abbreviations:
- PHB - Player's Handbook
- XGE - Xanathar's Guide to Everything
- TCE - Tasha's Cauldron of Everything
- DMG - Dungeon Master's Guide
- SCAG - Sword Coast Adventurer's Guide
- VGM - Volo's Guide to Monsters
- MTF - Mordenkainen's Tome of Foes
- ERLW - Eberron: Rising from the Last War
- GGR - Guildmasters' Guide to Ravnica
- MOT - Mythic Odysseys of Theros
- And many more...

## Image Index

Each category contains an \`image-index.json\` file that maps item names to their image paths.

Example structure:
\`\`\`json
{
  "Fireball": ["PHB/Fireball.webp"],
  "Magic Missile": ["PHB/Magic Missile.webp"],
  "Barbarian": ["PHB/Barbarian.webp"]
}
\`\`\`

## Import Information

- Imported from: D:/Coding/5etools/img
- Import date: ${new Date().toISOString()}
- Total images: ${stats.totalFiles}
- Categories: ${stats.totalCategories}

### Images per Category:
${Object.entries(stats.categoryCounts).map(([cat, count]) => `- ${cat}: ${count} images`).join('\n')}
`;

    const readmePath = path.join(destBaseDir, 'README.md');
    fs.writeFileSync(readmePath, readmeContent);
    console.log(`\nCreated README: ${readmePath}`);
}

/**
 * Main execution function
 */
function main() {
    console.log('========================================');
    console.log('Starting Compendium Images Import');
    console.log('========================================');
    console.log(`Source: ${sourceBaseDir}`);
    console.log(`Destination: ${destBaseDir}`);
    console.log('----------------------------------------\n');

    try {
        // Check if source directory exists
        if (!fs.existsSync(sourceBaseDir)) {
            console.error(`Source directory does not exist: ${sourceBaseDir}`);
            return;
        }

        // Process each category
        for (const category of categories) {
            console.log(`\n=== Processing: ${category.name} ===`);
            stats.totalCategories++;
            
            const categorySourceDir = path.join(sourceBaseDir, category.name);
            const categoryDestDir = path.join(destBaseDir, category.name);

            // Check if category source exists
            if (!fs.existsSync(categorySourceDir)) {
                console.log(`Skipping ${category.name} - source directory not found`);
                continue;
            }

            // Read all source directories (e.g., PHB, XGE, etc.)
            const sources = fs.readdirSync(categorySourceDir);

            for (const source of sources) {
                const sourceDir = path.join(categorySourceDir, source);
                
                // Skip if it's not a directory
                if (!fs.statSync(sourceDir).isDirectory()) {
                    continue;
                }

                console.log(`\nProcessing source: ${source}`);
                
                const destDir = path.join(categoryDestDir, source);

                // Copy images
                copyImagesRecursively(sourceDir, destDir, category.name);
            }

            // Generate image index for this category
            console.log(`\nGenerating index for ${category.name}...`);
            generateImageIndex(categoryDestDir, category.name);
        }

        // Create README
        createReadme();

        console.log('\n========================================');
        console.log('Import Completed Successfully!');
        console.log('========================================');
        console.log(`Total images imported: ${stats.totalFiles}`);
        console.log(`Categories processed: ${stats.totalCategories}`);
        console.log('\nImage counts by category:');
        Object.entries(stats.categoryCounts).forEach(([cat, count]) => {
            console.log(`  ${cat}: ${count} images`);
        });

    } catch (error) {
        console.error('\n❌ Error during import process:', error);
        throw error;
    }
}

// Run the script
main();