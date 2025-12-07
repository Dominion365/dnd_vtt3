const fs = require('fs');

// Load spell and icon data
const spells = JSON.parse(fs.readFileSync('temp-spells.json', 'utf8'));
const icons = JSON.parse(fs.readFileSync('temp-icons.json', 'utf8'));

// School mappings
const schoolMap = {
  'A': 'abjuration',
  'C': 'conjuration',
  'D': 'divination',
  'E': 'enchantment',
  'V': 'evocation',
  'I': 'illusion',
  'N': 'necromancy',
  'T': 'transmutation'
};

// Generate markdown with all spells and icon list
let output = '# Spell Icon Mapping List\n\n';
output += 'Complete list of all 540 spells with available icon files for manual mapping.\n\n';
output += '---\n\n';
output += '## All Spells (Alphabetical)\n\n';

// Sort spells alphabetically
const sortedSpells = spells.sort((a, b) => a.name.localeCompare(b.name));

sortedSpells.forEach(spell => {
  const school = schoolMap[spell.school] || 'unknown';
  output += `### ${spell.name}\n`;
  output += `- **Level**: ${spell.level} | **School**: ${school}\n`;
  output += `- **Chosen Icon**: \n`;
  output += `- **Fallback**: public/assets/icons/schools/${school}.svg\n\n`;
});

output += '\n---\n\n';
output += '## Available Icon Categories\n\n';
output += 'See icon-list-for-doc.md for complete categorized icon list.\n\n';
output += `**Total Spells**: ${spells.length}\n`;
output += `**Total Available Icons**: ${icons.length}\n`;

fs.writeFileSync('docs/SPELL_ICON_MAPPING.md', output);
console.log(`✓ Generated spell icon mapping list`);
console.log(`  Total spells: ${spells.length}`);