const fs = require('fs');

// Read all icon paths
const icons = JSON.parse(fs.readFileSync('temp-icons.json', 'utf8'));

// Organize by category
const categories = {};
icons.forEach(path => {
  const match = path.match(/magic\/([^\/]+)\//);
  if (match) {
    const category = match[1];
    if (!categories[category]) categories[category] = [];
    categories[category].push(path);
  }
});

// Generate markdown
let md = '### All Available Icons by Category\n\n';

Object.keys(categories).sort().forEach(cat => {
  md += `\n#### ${cat.charAt(0).toUpperCase() + cat.slice(1)} (${categories[cat].length} icons)\n`;
  categories[cat].sort().forEach(icon => {
    md += `- ${icon}\n`;
  });
});

fs.writeFileSync('icon-list-for-doc.md', md);
console.log('✓ Generated icon list');
console.log(`  Total categories: ${Object.keys(categories).length}`);
console.log(`  Total icons: ${icons.length}`);