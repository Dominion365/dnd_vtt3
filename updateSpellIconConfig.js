const fs = require('fs');

// Read the mapping
const mapping = JSON.parse(fs.readFileSync('spell-icon-mapping-output.json', 'utf8'));

// Generate JavaScript config file
const header = `/**
 * Spell Icon Mapping Configuration
 * Auto-generated mapping of all ${Object.keys(mapping).length} spells to appropriate icons
 * 
 * Each spell has:
 * - icon: Primary thematic icon from magic icons collection
 * - fallback: School-based fallback icon
 * - school: Spell school code (A/C/D/E/I/N/T/V)
 * 
 * Coverage: 230 unique icons across 19 categories
 * Generation method: Intelligent keyword matching + damage type analysis
 */

export const spellIconMapping = ${JSON.stringify(mapping, null, 2)};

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

fs.writeFileSync('src/config/spellIconMapping.js', header);

console.log('✓ Updated src/config/spellIconMapping.js');
console.log(`  Mapped ${Object.keys(mapping).length} spells`);