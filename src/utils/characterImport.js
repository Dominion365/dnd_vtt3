/**
 * characterImport.js
 * 
 * Utilities for importing and validating character data from JSON files
 */

import { EXPORT_VERSION } from './characterExport';

/**
 * Parse and validate imported JSON file
 * @param {string} jsonString - JSON string from file
 * @returns {Object} Parse result { success: boolean, data: Object, errors: string[] }
 */
export function parseCharacterJSON(jsonString) {
  const errors = [];
  let data = null;

  try {
    data = JSON.parse(jsonString);
  } catch (error) {
    errors.push(`Invalid JSON format: ${error.message}`);
    return { success: false, data: null, errors };
  }

  return { success: true, data, errors };
}

/**
 * Validate character data structure
 * @param {Object} importData - Imported data object
 * @returns {Object} Validation result { valid: boolean, errors: string[], warnings: string[] }
 */
export function validateCharacterData(importData) {
  const errors = [];
  const warnings = [];

  // Check top-level structure
  if (!importData) {
    errors.push('Import data is null or undefined');
    return { valid: false, errors, warnings };
  }

  // Check for metadata
  if (!importData.metadata) {
    warnings.push('Missing metadata - file may be from older version');
  } else {
    // Version compatibility check
    if (importData.metadata.version !== EXPORT_VERSION) {
      warnings.push(`Version mismatch: expected ${EXPORT_VERSION}, got ${importData.metadata.version}`);
    }
  }

  // Check character data
  if (!importData.character) {
    errors.push('Missing character data');
    return { valid: false, errors, warnings };
  }

  const char = importData.character;

  // Required fields
  if (!char.name || char.name.trim() === '') {
    errors.push('Character name is required');
  }

  if (!char.abilities) {
    errors.push('Missing ability scores');
  } else {
    // Validate ability scores structure
    const requiredAbilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
    for (const ability of requiredAbilities) {
      if (!char.abilities[ability]) {
        errors.push(`Missing ability score: ${ability}`);
      } else if (typeof char.abilities[ability].base !== 'number') {
        errors.push(`Invalid ${ability} ability score: must be a number`);
      }
    }
  }

  if (char.level === undefined || char.level === null) {
    errors.push('Character level is required');
  } else if (typeof char.level !== 'number' || char.level < 1 || char.level > 20) {
    errors.push('Character level must be between 1 and 20');
  }

  // Optional but recommended fields
  if (!char.class) {
    warnings.push('Character class is missing');
  }

  if (!char.race) {
    warnings.push('Character race is missing');
  }

  // Validate HP structure
  if (char.hitPoints) {
    if (typeof char.hitPoints.max !== 'number' || char.hitPoints.max < 1) {
      errors.push('Invalid max HP');
    }
    if (typeof char.hitPoints.current !== 'number') {
      errors.push('Invalid current HP');
    }
  } else {
    warnings.push('Missing hit points data');
  }

  // Validate inventory structure
  if (char.inventory && !Array.isArray(char.inventory)) {
    errors.push('Inventory must be an array');
  }

  // Validate spells structure
  if (char.spells && !Array.isArray(char.spells)) {
    errors.push('Spells must be an array');
  }

  // Validate features structure
  if (char.features && !Array.isArray(char.features)) {
    errors.push('Features must be an array');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Extract preview information from character data
 * @param {Object} characterData - Character data object
 * @returns {Object} Preview data
 */
export function extractCharacterPreview(characterData) {
  if (!characterData || !characterData.character) {
    return {
      name: 'Unknown',
      class: 'Unknown',
      level: 0,
      race: 'Unknown',
      valid: false
    };
  }

  const char = characterData.character;
  const meta = characterData.metadata || {};

  return {
    name: char.name || 'Unnamed Character',
    class: char.class || 'Unknown',
    level: char.level || 1,
    race: char.race || 'Unknown',
    background: char.background || 'Unknown',
    exportDate: meta.exportDate || 'Unknown',
    source: meta.source || 'Unknown',
    version: meta.version || 'Unknown',
    valid: true
  };
}

/**
 * Sanitize imported character data
 * Remove potentially dangerous or invalid data
 * @param {Object} characterData - Character data to sanitize
 * @returns {Object} Sanitized character data
 */
export function sanitizeCharacterData(characterData) {
  // Create a deep copy to avoid mutating original
  const sanitized = JSON.parse(JSON.stringify(characterData));

  // Ensure character object exists
  if (!sanitized.character) {
    return null;
  }

  const char = sanitized.character;

  // Sanitize strings (remove script tags, etc.)
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    return str
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '');
  };

  // Sanitize text fields
  const textFields = ['name', 'race', 'class', 'background', 'alignment', 
                      'backstory', 'personalityTraits', 'ideals', 'bonds', 'flaws'];
  
  for (const field of textFields) {
    if (char[field]) {
      char[field] = sanitizeString(char[field]);
    }
  }

  // Ensure numeric fields are valid numbers
  if (char.level !== undefined) {
    char.level = Math.max(1, Math.min(20, parseInt(char.level) || 1));
  }

  if (char.experiencePoints !== undefined) {
    char.experiencePoints = Math.max(0, parseInt(char.experiencePoints) || 0);
  }

  // Ensure abilities are valid
  if (char.abilities) {
    const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
    for (const ability of abilities) {
      if (char.abilities[ability] && char.abilities[ability].base) {
        char.abilities[ability].base = Math.max(1, Math.min(30, parseInt(char.abilities[ability].base) || 10));
      }
    }
  }

  return sanitized;
}

/**
 * Merge imported character data with existing character
 * @param {Object} existingChar - Current character data
 * @param {Object} importedChar - Imported character data
 * @param {Object} mergeOptions - Options for merge
 * @param {boolean} mergeOptions.mergeInventory - Merge inventory items
 * @param {boolean} mergeOptions.mergeSpells - Merge spell lists
 * @param {boolean} mergeOptions.mergeFeatures - Merge features
 * @returns {Object} Merged character data
 */
export function mergeCharacterData(existingChar, importedChar, mergeOptions = {}) {
  const {
    mergeInventory = false,
    mergeSpells = false,
    mergeFeatures = false
  } = mergeOptions;

  // Start with imported character as base
  const merged = { ...importedChar };

  // Merge inventory
  if (mergeInventory && existingChar.inventory && importedChar.inventory) {
    merged.inventory = [...existingChar.inventory, ...importedChar.inventory];
  }

  // Merge spells
  if (mergeSpells && existingChar.spells && importedChar.spells) {
    const spellMap = new Map();
    
    // Add existing spells
    existingChar.spells.forEach(spell => {
      spellMap.set(spell.id || spell.name, spell);
    });
    
    // Add imported spells (will overwrite duplicates)
    importedChar.spells.forEach(spell => {
      spellMap.set(spell.id || spell.name, spell);
    });
    
    merged.spells = Array.from(spellMap.values());
  }

  // Merge features
  if (mergeFeatures && existingChar.features && importedChar.features) {
    const featureMap = new Map();
    
    // Add existing features
    existingChar.features.forEach(feature => {
      featureMap.set(feature.id || feature.name, feature);
    });
    
    // Add imported features
    importedChar.features.forEach(feature => {
      featureMap.set(feature.id || feature.name, feature);
    });
    
    merged.features = Array.from(featureMap.values());
  }

  return merged;
}

/**
 * Read file as text
 * @param {File} file - File object from input
 * @returns {Promise<string>} File contents as string
 */
export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      resolve(event.target.result);
    };
    
    reader.onerror = (error) => {
      reject(error);
    };
    
    reader.readAsText(file);
  });
}

/**
 * Validate file type
 * @param {File} file - File to validate
 * @returns {Object} Validation result { valid: boolean, error: string }
 */
export function validateFileType(file) {
  if (!file) {
    return { valid: false, error: 'No file provided' };
  }

  // Check file extension
  const validExtensions = ['.json'];
  const fileName = file.name.toLowerCase();
  const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));

  if (!hasValidExtension) {
    return { valid: false, error: 'File must be a .json file' };
  }

  // Check MIME type
  const validMimeTypes = ['application/json', 'text/json', 'text/plain'];
  if (file.type && !validMimeTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type' };
  }

  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    return { valid: false, error: 'File too large (max 10MB)' };
  }

  return { valid: true, error: null };
}