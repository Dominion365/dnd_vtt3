/**
 * characterExport.js
 * 
 * Utilities for exporting character data to JSON format
 */

/**
 * Current export format version
 * @constant {string}
 */
export const EXPORT_VERSION = '1.0';

/**
 * Generate metadata for export
 * @param {Object} character - Character object
 * @returns {Object} Metadata object
 */
export function generateExportMetadata(character) {
  return {
    version: EXPORT_VERSION,
    exportDate: new Date().toISOString(),
    source: 'D&D VTT Character Sheet',
    characterId: character.id || 'unknown',
    characterName: character.name || 'Unnamed Character',
    characterLevel: character.level || 1,
    characterClass: character.class || 'Unknown'
  };
}

/**
 * Export character to JSON format
 * @param {Object} character - Full character object
 * @param {Object} options - Export options
 * @param {boolean} options.includeSettings - Include character settings
 * @param {boolean} options.includeFavorites - Include favorites data
 * @param {boolean} options.includeCustomNotes - Include custom notes
 * @returns {Object} Formatted export data
 */
export function exportCharacterToJSON(character, options = {}) {
  const {
    includeSettings = true,
    includeFavorites = true,
    includeCustomNotes = true
  } = options;

  // Create base export structure
  const exportData = {
    metadata: generateExportMetadata(character),
    character: {
      // Identity
      id: character.id,
      name: character.name,
      race: character.race,
      background: character.background,
      alignment: character.alignment,
      age: character.age,
      height: character.height,
      weight: character.weight,
      eyes: character.eyes,
      skin: character.skin,
      hair: character.hair,
      
      // Class & Level
      class: character.class,
      level: character.level,
      subclass: character.subclass,
      experiencePoints: character.experiencePoints,
      
      // Ability Scores
      abilities: character.abilities,
      
      // Core Stats
      hitPoints: character.hitPoints,
      armorClass: character.armorClass,
      speed: character.speed,
      initiative: character.initiative,
      
      // Proficiencies
      proficiencies: character.proficiencies,
      
      // Skills
      skills: character.skills,
      
      // Saving Throws
      savingThrows: character.savingThrows,
      
      // Equipment & Inventory
      equipment: character.equipment,
      inventory: character.inventory,
      currency: character.currency,
      
      // Spells
      spells: character.spells,
      spellSlots: character.spellSlots,
      spellcastingAbility: character.spellcastingAbility,
      
      // Features & Traits
      features: character.features,
      traits: character.traits,
      
      // Biography
      personalityTraits: character.personalityTraits,
      ideals: character.ideals,
      bonds: character.bonds,
      flaws: character.flaws,
      backstory: character.backstory,
      
      // Resources
      resources: character.resources
    }
  };

  // Conditionally include optional data
  if (includeSettings && character.settings) {
    exportData.character.settings = character.settings;
  }

  if (includeFavorites && character.favorites) {
    exportData.character.favorites = character.favorites;
  }

  if (includeCustomNotes && character.customNotes) {
    exportData.character.customNotes = character.customNotes;
  }

  return exportData;
}

/**
 * Generate filename for character export
 * @param {Object} character - Character object
 * @param {string} format - File format (default: 'json')
 * @returns {string} Sanitized filename
 */
export function generateExportFilename(character, format = 'json') {
  // Sanitize character name for filename
  const safeName = (character.name || 'character')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  
  const level = character.level || 1;
  const className = (character.class || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  
  return `${safeName}_${className}_lvl${level}.${format}`;
}

/**
 * Download character data as JSON file
 * @param {Object} exportData - Export data object
 * @param {string} filename - Desired filename
 */
export function downloadCharacterJSON(exportData, filename) {
  // Convert to JSON string with formatting
  const jsonString = JSON.stringify(exportData, null, 2);
  
  // Create blob
  const blob = new Blob([jsonString], { type: 'application/json' });
  
  // Create download link
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  
  // Trigger download
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Copy character JSON to clipboard
 * @param {Object} exportData - Export data object
 * @returns {Promise<boolean>} Success status
 */
export async function copyCharacterToClipboard(exportData) {
  try {
    const jsonString = JSON.stringify(exportData, null, 2);
    await navigator.clipboard.writeText(jsonString);
    return true;
  } catch (error) {
    console.error('[characterExport] Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Validate export data structure
 * @param {Object} exportData - Export data to validate
 * @returns {Object} Validation result { valid: boolean, errors: string[] }
 */
export function validateExportData(exportData) {
  const errors = [];

  // Check metadata
  if (!exportData.metadata) {
    errors.push('Missing metadata');
  } else {
    if (!exportData.metadata.version) errors.push('Missing version in metadata');
    if (!exportData.metadata.exportDate) errors.push('Missing export date in metadata');
  }

  // Check character data
  if (!exportData.character) {
    errors.push('Missing character data');
  } else {
    const char = exportData.character;
    
    // Required fields
    if (!char.name) errors.push('Missing character name');
    if (!char.abilities) errors.push('Missing ability scores');
    if (char.level === undefined || char.level === null) errors.push('Missing character level');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}