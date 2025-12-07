/**
 * Script to update spell icon mappings
 * Reads from documentation/SPELL_ICON_MAPPING.json and updates src/config/spellIconMapping.js
 */

const fs = require('fs');
const path = require('path');

// Read the new mapping
const newMapping = JSON.parse(fs.readFileSync('./documentation/SPELL_ICON_MAPPING.json', 'utf8'));

// Read the current mapping file
const currentFile = fs.readFileSync('./src/config/spellIconMapping.js', 'utf8');

// Extract school information from current file
const schoolPattern = /"([^"]+)":\s*\{[^}]*"school":\s*"([^"]+)"/g;
const schoolMap = {};
let match;
while ((match = schoolPattern.exec(currentFile)) !== null) {
  schoolMap[match[1]] = match[2];
}

// School to fallback icon mapping
const schoolFallbacks = {
  'A': 'public/assets/icons/schools/abjuration.svg',
  'C': 'public/assets/icons/schools/conjuration.svg',
  'D': 'public/assets/icons/schools/divination.svg',
  'E': 'public/assets/icons/schools/enchantment.svg',
  'I': 'public/assets/icons/schools/illusion.svg',
  'N': 'public/assets/icons/schools/necromancy.svg',
  'T': 'public/assets/icons/schools/transmutation.svg',
  'V': 'public/assets/icons/schools/evocation.svg'
};

// Build the new mapping object
const spellMappingEntries = [];

// Get all spell names from current mapping (to preserve order and school info)
const spellNamePattern = /^  "([^"]+)":\s*\{/gm;
const spellNames = [];
while ((match = spellNamePattern.exec(currentFile)) !== null) {
  spellNames.push(match[1]);
}

// Process each spell
for (let i = 0; i < spellNames.length; i++) {
  const spellName = spellNames[i];
  const school = schoolMap[spellName] || 'T';
  const fallback = schoolFallbacks[school];
  const newIcon = newMapping[spellName];
  
  const entry = [
    `  "${spellName}": {`,
    `    "icon": ${newIcon ? `"${newIcon}"` : 'null'},`,
    `    "fallback": "${fallback}",`,
    `    "school": "${school}"`,
    `  }`
  ].join('\n');
  
  spellMappingEntries.push(entry);
}

// Generate the new file content
const fileContent = `/**
 * Spell Icon Mapping Configuration
 * Auto-generated mapping of all 540 spells to appropriate icons
 * 
 * Each spell has:
 * - icon: Primary thematic icon from magic icons collection
 * - fallback: School-based fallback icon
 * - school: Spell school code (A/C/D/E/I/N/T/V)
 * 
 * Coverage: 230 unique icons across 19 categories
 * Generation method: Intelligent keyword matching + damage type analysis
 */

export const spellIconMapping = {
${spellMappingEntries.join(',\n')}
};

/**
 * Get the appropriate icon for a spell
 * @param {Object} spell - Spell object with name property
 * @returns {string} Icon path
 */
export function getSpellIcon(spell) {
  const mapping = spellIconMapping[spell.name];
  return mapping?.icon || mapping?.fallback || 'public/assets/icons/schools/transmutation.svg';
}

/**
 * Get all unique icon paths used in the mapping
 * @returns {string[]} Array of unique icon paths
 */
export function getUniqueIcons() {
  const icons = new Set();
  Object.values(spellIconMapping).forEach(m => {
    if (m.icon) icons.add(m.icon);
  });
  return Array.from(icons);
}
`;

// Write the updated file
fs.writeFileSync('./src/config/spellIconMapping.js', fileContent, 'utf8');

console.log('✓ Updated spell icon mappings successfully!');
console.log(`✓ Processed ${spellNames.length} spells`);
console.log(`✓ Applied ${Object.keys(newMapping).length} new icon mappings`);