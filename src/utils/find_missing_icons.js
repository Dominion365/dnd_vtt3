const fs = require('fs');
const path = require('path');

const phbPath = 'd:\\Coding\\DND_VTT2\\public\\assets\\compendium\\data\\items\\PHB\\items.json';
const mappingPath = 'd:\\Coding\\DND_VTT2\\src\\config\\itemIcons\\DnDItemIconMappings.js';
const generatedIconsPath = 'd:\\Coding\\DND_VTT2\\public\\assets\\icons\\generated';

function getAllFiles(dirPath, arrayOfFiles) {
    const files = fs.readdirSync(dirPath);
    arrayOfFiles = arrayOfFiles || [];

    files.forEach(function (file) {
        if (fs.statSync(dirPath + "/" + file).isDirectory()) {
            arrayOfFiles = getAllFiles(dirPath + "/" + file, arrayOfFiles);
        } else {
            arrayOfFiles.push(file);
        }
    });

    return arrayOfFiles;
}

try {
    const phbContent = fs.readFileSync(phbPath, 'utf8');
    const phbData = JSON.parse(phbContent);
    const phbItems = phbData.item;

    const mappingContent = fs.readFileSync(mappingPath, 'utf8');

    // Extract keys from the mapping file using regex
    const mappedKeys = new Set();
    const regex = /^\s*['"]?([a-zA-Z0-9\s\+\-\(\)]+)['"]?:\s*`/gm;
    let match;
    while ((match = regex.exec(mappingContent)) !== null) {
        mappedKeys.add(match[1].toLowerCase());
    }

    // Get existing generated files
    const existingFiles = new Set();
    if (fs.existsSync(generatedIconsPath)) {
        const files = getAllFiles(generatedIconsPath);
        files.forEach(file => {
            // Normalized: lowercase, remove extension, replace _ with space (for loose matching if needed) 
            // taking name from filename "chain_mail.webp" -> "chain mail" 
            // or just keeping "chain_mail" and normalizing item name to match
            const nameWithoutExt = path.basename(file, path.extname(file));
            existingFiles.add(nameWithoutExt.toLowerCase());
            existingFiles.add(nameWithoutExt.replace(/_/g, ' ').toLowerCase());
        });
    }

    const missingItems = phbItems.filter(item => {
        // Types filtering
        const type = item.type;
        const meaningfulTypes = ['M', 'R', 'A', 'HA', 'MA', 'LA', 'S', 'INS', 'T', 'G', 'SCF', 'P', 'SC', 'RG', 'WD'];
        if (!meaningfulTypes.includes(type)) return false;

        const lowerName = item.name.toLowerCase();

        // Check if mapped
        if (mappedKeys.has(lowerName)) return false;

        // Check if exists in file system (normalized)
        // Item Name: "Chain Mail" -> lower "chain mail"
        // File Name: "chain_mail.webp" -> normalized "chain mail"
        if (existingFiles.has(lowerName)) return false;

        return true;
    }).map(item => ({
        name: item.name,
        type: item.type,
        entries: item.entries
    }));

    console.log(JSON.stringify(missingItems, null, 2));
    console.log(`Total missing items: ${missingItems.length}`);

} catch (err) {
    console.error("Error reading files:", err);
}
