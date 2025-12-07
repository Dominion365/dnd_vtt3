/**
 * characterStorage.js
 * 
 * Utilities for managing character storage in the filesystem and localStorage
 * Handles character CRUD operations, file management, and indexing
 */

/**
 * Character storage paths
 */
export const STORAGE_PATHS = {
  CHARACTERS_DIR: '/characters/',
  INDEX_FILE: '/characters/index.json',
  LOCALSTORAGE_KEY: 'vtt_character_list'
};

/**
 * Default folder categories
 */
export const DEFAULT_FOLDERS = {
  PLAYER_CHARACTERS: 'Player Characters',
  NPCS: 'NPCs'
};

/**
 * Create a blank character data structure
 * @param {Object} options - Character creation options
 * @param {string} options.name - Character name
 * @param {string} options.type - Character type ('PC' or 'NPC')
 * @returns {Object} Blank character data
 */
export function createBlankCharacter({ name = 'New Character', type = 'PC' } = {}) {
  const characterId = `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    id: characterId,
    name,
    type, // 'PC' or 'NPC'
    folder: type === 'PC' ? DEFAULT_FOLDERS.PLAYER_CHARACTERS : DEFAULT_FOLDERS.NPCS,
    
    // Basic Info
    level: 1,
    race: '',
    class: '',
    background: '',
    alignment: '',
    
    // Core Stats
    abilityScores: {
      strength: { base: 10, bonus: 0 },
      dexterity: { base: 10, bonus: 0 },
      constitution: { base: 10, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 10, bonus: 0 },
      charisma: { base: 10, bonus: 0 }
    },
    
    // Combat Stats
    hitPoints: {
      current: 10,
      max: 10,
      temp: 0
    },
    hitDice: {
      total: 1,
      current: 1,
      die: 'd8'
    },
    armorClass: {
      base: 10,
      shield: 0,
      bonus: 0
    },
    speed: 30,
    
    // Death Saves
    deathSaves: {
      successes: 0,
      failures: 0
    },
    
    // Saving Throws
    savingThrows: {
      strength: { proficient: false, bonus: 0 },
      dexterity: { proficient: false, bonus: 0 },
      constitution: { proficient: false, bonus: 0 },
      intelligence: { proficient: false, bonus: 0 },
      wisdom: { proficient: false, bonus: 0 },
      charisma: { proficient: false, bonus: 0 }
    },
    
    // Skills
    skills: {
      acrobatics: { ability: 'dexterity', proficient: false, expertise: false, bonus: 0 },
      animalHandling: { ability: 'wisdom', proficient: false, expertise: false, bonus: 0 },
      arcana: { ability: 'intelligence', proficient: false, expertise: false, bonus: 0 },
      athletics: { ability: 'strength', proficient: false, expertise: false, bonus: 0 },
      deception: { ability: 'charisma', proficient: false, expertise: false, bonus: 0 },
      history: { ability: 'intelligence', proficient: false, expertise: false, bonus: 0 },
      insight: { ability: 'wisdom', proficient: false, expertise: false, bonus: 0 },
      intimidation: { ability: 'charisma', proficient: false, expertise: false, bonus: 0 },
      investigation: { ability: 'intelligence', proficient: false, expertise: false, bonus: 0 },
      medicine: { ability: 'wisdom', proficient: false, expertise: false, bonus: 0 },
      nature: { ability: 'intelligence', proficient: false, expertise: false, bonus: 0 },
      perception: { ability: 'wisdom', proficient: false, expertise: false, bonus: 0 },
      performance: { ability: 'charisma', proficient: false, expertise: false, bonus: 0 },
      persuasion: { ability: 'charisma', proficient: false, expertise: false, bonus: 0 },
      religion: { ability: 'intelligence', proficient: false, expertise: false, bonus: 0 },
      sleightOfHand: { ability: 'dexterity', proficient: false, expertise: false, bonus: 0 },
      stealth: { ability: 'dexterity', proficient: false, expertise: false, bonus: 0 },
      survival: { ability: 'wisdom', proficient: false, expertise: false, bonus: 0 }
    },
    
    // Experience
    experiencePoints: 0,
    
    // Inspiration
    inspiration: false,
    
    // Exhaustion
    exhaustion: 0,
    
    // Equipment
    equipment: {
      armor: null,
      weapons: [],
      items: []
    },
    
    // Spellcasting
    spellcasting: {
      ability: null,
      knownSpells: [],
      preparedSpells: [],
      spellSlots: {
        1: { max: 0, current: 0 },
        2: { max: 0, current: 0 },
        3: { max: 0, current: 0 },
        4: { max: 0, current: 0 },
        5: { max: 0, current: 0 },
        6: { max: 0, current: 0 },
        7: { max: 0, current: 0 },
        8: { max: 0, current: 0 },
        9: { max: 0, current: 0 }
      }
    },
    
    // Inventory
    inventory: [],
    
    // Features & Traits
    features: [],
    
    // Biography
    biography: {
      appearance: '',
      personality: '',
      ideals: '',
      bonds: '',
      flaws: '',
      backstory: '',
      notes: ''
    },
    
    // Settings with defaults
    settings: {
      display: {
        fontSize: 'medium',
        compactMode: false,
        showOptionalFields: true,
        portraitSize: 'medium'
      },
      dice: {
        autoRoll: false,
        showResults: true,
        critNotifications: true,
        advantageToggle: true
      },
      character: {
        defaultRestType: 'long',
        autoTrackResources: true,
        autoCalculate: true,
        confirmActions: false
      },
      advanced: {
        debugMode: false,
        enableCustomScripts: false
      }
    },
    
    // Images
    portrait: null,
    token: null,
    
    // Permissions (for future multiplayer)
    owner: null,
    permissions: {
      view: ['all'],
      edit: ['owner', 'dm'],
      delete: ['owner', 'dm'],
      control: ['owner', 'dm']
    },
    
    // Metadata
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Load character list from localStorage
 * @returns {Array} Array of character metadata
 */
export function loadCharacterListFromLocalStorage() {
  try {
    const data = localStorage.getItem(STORAGE_PATHS.LOCALSTORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('[CharacterStorage] Failed to load character list from localStorage:', error);
    return [];
  }
}

/**
 * Save character list to localStorage
 * @param {Array} characters - Array of character metadata
 */
export function saveCharacterListToLocalStorage(characters) {
  try {
    localStorage.setItem(STORAGE_PATHS.LOCALSTORAGE_KEY, JSON.stringify(characters));
  } catch (error) {
    console.error('[CharacterStorage] Failed to save character list to localStorage:', error);
  }
}

/**
 * Load full character data
 * @param {string} characterId - Character ID
 * @returns {Promise<Object>} Full character data
 */
export async function loadCharacterData(characterId) {
  try {
    const response = await fetch(`${STORAGE_PATHS.CHARACTERS_DIR}${characterId}/data.json`);
    if (!response.ok) {
      throw new Error(`Failed to load character: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error('[CharacterStorage] Failed to load character data:', error);
    throw error;
  }
}

/**
 * Save character data to file system
 * Note: This is a mock function - actual file writing would need backend support
 * For now, we'll use localStorage as the primary storage
 * @param {Object} character - Full character data
 * @returns {Promise<boolean>} Success status
 */
export async function saveCharacterData(character) {
  try {
    // Update timestamp
    character.updatedAt = new Date().toISOString();
    
    // In a real implementation, this would write to the file system
    // For now, we'll store in localStorage with the character ID as key
    const storageKey = `vtt_character_${character.id}`;
    localStorage.setItem(storageKey, JSON.stringify(character));
    
    // Update the character list index
    const characterList = loadCharacterListFromLocalStorage();
    const existingIndex = characterList.findIndex(c => c.id === character.id);
    
    const metadata = {
      id: character.id,
      name: character.name || 'Unknown Character',
      type: character.type || 'PC',
      folder: character.folder || (character.type === 'PC' ? 'Player Characters' : 'NPCs'),
      level: character.level || 1,
      race: character.race || character.race?.name || '',
      class: character.class || (character.classes?.[0]?.name) || '',
      background: character.background || character.background?.name || '',
      portrait: character.portrait,
      token: character.token,
      hitPoints: character.hitPoints || {
        current: character.currentHp || character.hp || 10,
        max: character.maxHp || character.hpMax || 10,
        temp: character.tempHp || 0
      },
      armorClass: character.armorClass || {
        base: character.ac || 10,
        shield: character.armorClass?.shield || 0,
        bonus: character.armorClass?.bonus || 0,
        total: character.armorClass?.total
      },
      abilityScores: character.abilityScores || {
        strength: { base: 10, bonus: 0 },
        dexterity: { base: 10, bonus: 0 },
        constitution: { base: 10, bonus: 0 },
        intelligence: { base: 10, bonus: 0 },
        wisdom: { base: 10, bonus: 0 },
        charisma: { base: 10, bonus: 0 }
      },
      createdAt: character.createdAt || new Date().toISOString(),
      updatedAt: character.updatedAt || new Date().toISOString()
    };
    
    if (existingIndex >= 0) {
      characterList[existingIndex] = metadata;
    } else {
      characterList.push(metadata);
    }
    
    saveCharacterListToLocalStorage(characterList);
    return true;
  } catch (error) {
    console.error('[CharacterStorage] Failed to save character data:', error);
    return false;
  }
}

/**
 * Delete character and associated files
 * @param {string} characterId - Character ID
 * @returns {Promise<boolean>} Success status
 */
export async function deleteCharacter(characterId) {
  try {
    // Remove from localStorage
    const storageKey = `vtt_character_${characterId}`;
    localStorage.removeItem(storageKey);
    
    // Update character list
    const characterList = loadCharacterListFromLocalStorage();
    const updatedList = characterList.filter(c => c.id !== characterId);
    saveCharacterListToLocalStorage(updatedList);
    
    return true;
  } catch (error) {
    console.error('[CharacterStorage] Failed to delete character:', error);
    return false;
  }
}

/**
 * Load full character from localStorage
 * @param {string} characterId - Character ID
 * @returns {Object|null} Full character data or null if not found
 */
export function loadCharacterFromLocalStorage(characterId) {
  try {
    const storageKey = `vtt_character_${characterId}`;
    const data = localStorage.getItem(storageKey);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('[CharacterStorage] Failed to load character from localStorage:', error);
    return null;
  }
}

/**
 * Export character data with images
 * @param {Object} character - Full character data
 * @returns {Object} Export package with character data and image URLs
 */
export function exportCharacter(character) {
  return {
    version: '1.0',
    exportDate: new Date().toISOString(),
    character: {
      ...character,
      // Ensure images are included
      portrait: character.portrait,
      token: character.token
    }
  };
}

/**
 * Import character from JSON data
 * @param {Object} importData - Import data package
 * @returns {Object} Validated character data
 */
export function importCharacter(importData) {
  // Validate import data
  if (!importData.character) {
    throw new Error('Invalid import data: missing character object');
  }
  
  const character = importData.character;
  
  // Generate new ID to avoid conflicts
  const newId = `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    ...character,
    id: newId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Filter characters based on criteria
 * @param {Array} characters - Array of character metadata
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered characters
 */
export function filterCharacters(characters, filters) {
  return characters.filter(character => {
    // Type filter
    if (filters.type && filters.type !== 'all' && character.type !== filters.type) {
      return false;
    }
    
    // Class filter
    if (filters.class && filters.class !== 'all' && character.class !== filters.class) {
      return false;
    }
    
    // Race filter
    if (filters.race && filters.race !== 'all' && character.race !== filters.race) {
      return false;
    }
    
    // Level range
    if (filters.levelMin && character.level < filters.levelMin) {
      return false;
    }
    if (filters.levelMax && character.level > filters.levelMax) {
      return false;
    }
    
    // Search term
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const nameMatch = character.name?.toLowerCase().includes(searchLower) || false;
      const classMatch = (typeof character.class === 'string' ? character.class : character.class?.name || '')?.toLowerCase().includes(searchLower) || false;
      const raceMatch = (typeof character.race === 'string' ? character.race : character.race?.name || '')?.toLowerCase().includes(searchLower) || false;
      const backgroundMatch = (typeof character.background === 'string' ? character.background : character.background?.name || '')?.toLowerCase().includes(searchLower) || false;
      
      if (!nameMatch && !classMatch && !raceMatch && !backgroundMatch) {
        return false;
      }
    }
    
    return true;
  });
}

/**
 * Sort characters based on criteria
 * @param {Array} characters - Array of character metadata
 * @param {string} sortBy - Sort field ('name', 'level', 'class', 'type', 'date')
 * @param {string} sortOrder - Sort order ('asc' or 'desc')
 * @returns {Array} Sorted characters
 */
export function sortCharacters(characters, sortBy = 'name', sortOrder = 'asc') {
  const sorted = [...characters].sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'name':
        comparison = a.name.localeCompare(b.name);
        break;
      case 'level':
        comparison = (a.level || 0) - (b.level || 0);
        break;
      case 'class':
        comparison = (a.class || '').localeCompare(b.class || '');
        break;
      case 'race':
        comparison = (a.race || '').localeCompare(b.race || '');
        break;
      case 'background':
        comparison = (a.background || '').localeCompare(b.background || '');
        break;
      case 'type':
        comparison = (a.type || '').localeCompare(b.type || '');
        break;
      case 'date':
        comparison = new Date(a.createdAt) - new Date(b.createdAt);
        break;
      default:
        comparison = 0;
    }
    
    return sortOrder === 'asc' ? comparison : -comparison;
  });
  
  return sorted;
}

/**
 * Get characters grouped by folder
 * @param {Array} characters - Array of character metadata
 * @returns {Object} Characters grouped by folder
 */
export function groupCharactersByFolder(characters) {
  const grouped = {
    [DEFAULT_FOLDERS.PLAYER_CHARACTERS]: [],
    [DEFAULT_FOLDERS.NPCS]: []
  };
  
  characters.forEach(character => {
    const folder = character.folder || DEFAULT_FOLDERS.PLAYER_CHARACTERS;
    if (!grouped[folder]) {
      grouped[folder] = [];
    }
    grouped[folder].push(character);
  });
  
  return grouped;
}