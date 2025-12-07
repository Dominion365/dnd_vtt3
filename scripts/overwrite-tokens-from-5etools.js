const fs = require('fs');
const path = require('path');

// Define source and destination directories
const sourceDir = 'D:/Coding/5etools/img/bestiary/tokens';
const destDir = 'public/assets/monsters/images';

// Function to recursively copy files from source to destination
function copyTokensRecursively(source, dest) {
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
        const stats = fs.statSync(sourcePath);

        if (stats.isDirectory()) {
            // Recursively copy subdirectories
            copyTokensRecursively(sourcePath, destPath);
        } else if (stats.isFile() && item.endsWith('.webp')) {
            // Copy only .webp files (tokens)
            try {
                fs.copyFileSync(sourcePath, destPath);
                console.log(`Copied: ${sourcePath} -> ${destPath}`);
            } catch (error) {
                console.error(`Error copying ${sourcePath}:`, error.message);
            }
        }
    }
}

// Function to ensure tokens subdirectory exists
function ensureTokensDirectory(destPath) {
    const tokensPath = path.join(destPath, 'tokens');
    if (!fs.existsSync(tokensPath)) {
        fs.mkdirSync(tokensPath, { recursive: true });
        console.log(`Created tokens directory: ${tokensPath}`);
    }
    return tokensPath;
}

// Main execution function
function main() {
    console.log('Starting token overwrite process...');
    console.log(`Source: ${sourceDir}`);
    console.log(`Destination: ${destDir}`);
    console.log('----------------------------------------');

    try {
        // Check if source directory exists
        if (!fs.existsSync(sourceDir)) {
            console.error(`Source directory does not exist: ${sourceDir}`);
            return;
        }

        // Read all sourcebook directories
        const sourcebooks = fs.readdirSync(sourceDir);

        for (const sourcebook of sourcebooks) {
            const sourcebookSourcePath = path.join(sourceDir, sourcebook);
            const sourcebookDestPath = path.join(destDir, sourcebook);

            // Skip if it's not a directory
            if (!fs.statSync(sourcebookSourcePath).isDirectory()) {
                continue;
            }

            console.log(`\nProcessing sourcebook: ${sourcebook}`);

            // Ensure destination directory exists
            if (!fs.existsSync(sourcebookDestPath)) {
                fs.mkdirSync(sourcebookDestPath, { recursive: true });
                console.log(`Created sourcebook directory: ${sourcebookDestPath}`);
            }

            // Ensure tokens subdirectory exists
            const tokensDestPath = ensureTokensDirectory(sourcebookDestPath);

            // Copy tokens from source to destination
            copyTokensRecursively(sourcebookSourcePath, tokensDestPath);
        }

        console.log('\n----------------------------------------');
        console.log('Token overwrite process completed successfully!');
    } catch (error) {
        console.error('Error during token overwrite process:', error);
    }
}

// Run the script
main();