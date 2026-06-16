const fs = require('fs');
const path = require('path');

const itemsFilePath = 'd:\\Coding\\DND_VTT2\\src\\config\\items.js';
const content = fs.readFileSync(itemsFilePath, 'utf8');

const categories = ['WEAPONS', 'CONSUMABLES', 'GRENADES', 'ARMOR', 'UTILITIES'];
const items = [];

// Helper to extract properties from an object string
function extractProps(block) {
    const props = {};

    const nameMatch = block.match(/name:\s*['"](.+?)['"]/);
    if (nameMatch) props.name = nameMatch[1];

    const descMatch = block.match(/description:\s*['"](.+?)['"]/);
    if (descMatch) props.description = descMatch[1];

    const idMatch = block.match(/id:\s*['"](.+?)['"]/);
    if (idMatch) props.id = idMatch[1];

    return props;
}

categories.forEach(category => {
    // Find the block for the category
    const categoryRegex = new RegExp(`export const ${category} = \\{([\\s\\S]*?)\\};`, 'm');
    const match = content.match(categoryRegex);

    if (match) {
        const block = match[1];
        // Split by new ItemClassName(...) to find individual items
        // This is still regex based so it's a bit approximate but should work for this file structure

        const lines = block.split('\n');
        let currentItem = null;
        let currentBlock = '';

        for (const line of lines) {
            // Check for start of new item: KEY: new Class({
            const newStart = line.match(/^\s*(\w+):\s*new\s+\w+\(\{/);
            if (newStart) {
                if (currentItem) {
                    const props = extractProps(currentBlock);
                    if (props.name) {
                        items.push({ category, key: currentItem, ...props });
                    }
                }
                currentItem = newStart[1];
                currentBlock = line;
            } else if (currentItem) {
                currentBlock += '\n' + line;
            }
        }
        // Process the last item
        if (currentItem) {
            const props = extractProps(currentBlock);
            if (props.name) {
                items.push({ category, key: currentItem, ...props });
            }
        }
    }
});

console.log(JSON.stringify(items, null, 2));
