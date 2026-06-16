/**
 * characterCalculations.js
 * 
 * Calculate all derived character statistics from Charactermancer choices
 * Transforms wizard data into complete PlayerCharacter object
 */

import {
  calculateProficiencyBonus,
  calculateAbilityModifier,
  getTotalAbilityScore,
  SPELL_SLOTS_BY_LEVEL
} from '../models/PlayerCharacter.js';

// Re-export commonly used functions for convenience
export { calculateAbilityModifier, calculateProficiencyBonus } from '../models/PlayerCharacter.js';

/**
 * Calculate final ability scores with racial bonuses and choices
 * @param {Object} baseScores - Base ability scores from step 2
 * @param {Object} racialBonuses - Racial ability score bonuses from species
 * @param {Object} speciesChoices - Choices made in species step (ASIs)
 * @returns {Object} Final ability scores with bonuses applied
 */
export function calculateFinalAbilityScores(baseScores, racialBonuses = {}, speciesChoices = {}) {
  const finalScores = {};

  // Initialize with base scores
  Object.keys(baseScores).forEach(ability => {
    const base = baseScores[ability]?.base || baseScores[ability] || 10;
    finalScores[ability] = {
      base: base,
      bonus: 0
    };
  });

  // Apply fixed racial bonuses
  Object.keys(racialBonuses).forEach(ability => {
    if (finalScores[ability]) {
      finalScores[ability].bonus += (racialBonuses[ability] || 0);
    }
  });

  // Apply ability score choices
  // Look for choices with type 'ability'
  Object.values(speciesChoices).forEach(choice => {
    if (choice.type === 'ability' && choice.selections) {
      choice.selections.forEach(selection => {
        const abilityKey = selection.toLowerCase();
        if (finalScores[abilityKey]) {
          // Default to +1 for choices unless specified otherwise
          // (Complex logic for +2 choices would need amount metadata in choice object)
          const amount = choice.amount || 1;
          finalScores[abilityKey].bonus += amount;
        }
      });
    }
  });

  return finalScores;
}

/**
 * Calculate ability modifiers for all abilities
 * @param {Object} abilityScores - Ability scores object
 * @returns {Object} Ability modifiers
 */
export function calculateAllModifiers(abilityScores) {
  const modifiers = {};

  Object.keys(abilityScores).forEach(ability => {
    const total = getTotalAbilityScore(abilityScores[ability]);
    modifiers[ability] = calculateAbilityModifier(total);
  });

  return modifiers;
}

/**
 * Calculate initial HP based on class and CON modifier
 * @param {Object} classData - Class information
 * @param {number} conModifier - Constitution modifier
 * @returns {Object} HP data { max, current, temp }
 */
export function calculateInitialHP(classData, conModifier) {
  // Level 1 always gets max hit die + CON mod
  const hitDie = classData.hitDice || 'd8';
  const maxHitDieValue = parseInt(hitDie.substring(1));

  const maxHP = maxHitDieValue + conModifier;

  return {
    max: Math.max(1, maxHP), // Minimum 1 HP
    current: Math.max(1, maxHP),
    temp: 0
  };
}

/**
 * Calculate Armor Class from equipment and DEX modifier
 * @param {Object} equipment - Selected equipment
 * @param {number} dexModifier - Dexterity modifier
 * @returns {Object} AC data
 */
export function calculateInitialAC(equipment, dexModifier) {
  let baseAC = 10;
  let dexBonus = dexModifier;
  let shieldBonus = 0;

  // Check for armor
  const armor = equipment?.armor;
  if (armor && armor.ac) {
    baseAC = armor.ac;

    // Handle armor type restrictions on DEX bonus
    if (armor.armorType === 'heavy') {
      dexBonus = 0;
    } else if (armor.armorType === 'medium') {
      dexBonus = Math.min(dexModifier, armor.maxDexBonus || 2);
    }
  }

  // Check for shield
  const shield = equipment?.shield;
  if (shield && shield.ac) {
    shieldBonus = shield.ac;
  }

  return {
    base: baseAC,
    shield: shieldBonus,
    bonus: 0,
    total: baseAC + dexBonus + shieldBonus
  };
}

/**
 * Calculate initiative bonus
 * @param {number} dexModifier - Dexterity modifier
 * @returns {Object} Initiative data
 */
export function calculateInitiative(dexModifier) {
  return {
    bonus: dexModifier
  };
}

/**
 * Calculate speed from race
 * @param {Object} speciesData - Species/race data
 * @returns {Object} Speed data
 */
export function calculateSpeed(speciesData) {
  const speed = speciesData?.speed || { walk: 30 };

  return {
    walk: speed.walk || 30,
    fly: speed.fly || 0,
    swim: speed.swim || speed.walk || 30,
    climb: speed.climb || Math.floor((speed.walk || 30) / 2)
  };
}

/**
 * Compile all proficiencies from race, class, and background including choices
 * @param {Object} speciesData - Species data
 * @param {Object} classData - Class data
 * @param {Object} backgroundData - Background data
 * @param {Object} choices - All choices { speciesChoices, classChoices, backgroundChoices }
 * @returns {Object} Combined proficiencies
 */
export function compileProficiencies(speciesData, classData, backgroundData, choices = {}) {
  const proficiencies = {
    armor: [],
    weapons: [],
    tools: [],
    languages: ['Common'],
    saves: []
  };

  // Class proficiencies
  if (classData) {
    proficiencies.armor = classData.proficiencies?.armor || [];
    proficiencies.weapons = classData.proficiencies?.weapons || [];
    proficiencies.tools = [...(proficiencies.tools || []), ...(classData.proficiencies?.tools || [])];
    proficiencies.saves = classData.proficiencies?.saves || [];
  }

  // Helper function to extract proficiencies from object or array format
  const extractProficiencies = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) {
      return data.flatMap(item => {
        if (typeof item === 'string') return item;
        if (typeof item === 'object') return Object.keys(item).filter(key => item[key] === true);
        return [];
      });
    }
    if (typeof data === 'object') {
      return Object.keys(data).filter(key => data[key] === true);
    }
    return [];
  };

  // Racial proficiencies
  if (speciesData) {
    proficiencies.weapons = [...proficiencies.weapons, ...extractProficiencies(speciesData.proficiencies?.weapons)];
    proficiencies.tools = [...proficiencies.tools, ...extractProficiencies(speciesData.proficiencies?.tools)];
    proficiencies.languages = [...proficiencies.languages, ...extractProficiencies(speciesData.proficiencies?.languages)];

    // Also check for direct tool/language proficiencies on species
    proficiencies.tools = [...proficiencies.tools, ...extractProficiencies(speciesData.toolProficiencies)];
    proficiencies.languages = [...proficiencies.languages, ...extractProficiencies(speciesData.languageProficiencies)];
  }

  // Background proficiencies
  if (backgroundData) {
    proficiencies.tools = [...proficiencies.tools, ...extractProficiencies(backgroundData.toolProficiencies)];
    proficiencies.languages = [...proficiencies.languages, ...extractProficiencies(backgroundData.languages)];
    proficiencies.languages = [...proficiencies.languages, ...extractProficiencies(backgroundData.languageProficiencies)];
  }

  // Process Choices for Proficiencies (Tools and Languages)
  const allChoices = [
    ...(Object.values(choices.speciesChoices || {})),
    ...(Object.values(choices.classChoices || {})),
    ...(Object.values(choices.backgroundChoices || {}))
  ];

  allChoices.forEach(choice => {
    if (!choice.selections) return;

    if (choice.type === 'language') {
      proficiencies.languages.push(...choice.selections);
    } else if (choice.type === 'tool') {
      proficiencies.tools.push(...choice.selections);
    } else if (choice.type === 'proficiency') {
      // Generic proficiency choice could be armor or weapons
      choice.selections.forEach(selection => {
        const lowerSel = selection.toLowerCase();
        // Check for armor keywords
        if (lowerSel.includes('armor') || lowerSel.includes('shield')) {
          proficiencies.armor.push(selection);
        }
        // Check for weapon keywords or categories
        else if (lowerSel.includes('weapon') || lowerSel.includes('sword') || lowerSel.includes('axe') ||
          lowerSel.includes('bow') || lowerSel.includes('dagger') || lowerSel.includes('hammer') ||
          lowerSel.includes('mace') || lowerSel.includes('spear') || lowerSel.includes('staff')) {
          proficiencies.weapons.push(selection);
        }
        // Default fallback (could be a specific tool or weird edge case, but safer to add to weapons if unsure for now? 
        // Or maybe check against known armor/weapon lists? For now, strict check.)
        else {
          // If it's not clearly armor/shield, assume it might be a weapon proficiency (like "Longsword")
          proficiencies.weapons.push(selection);
        }
      });
    }
  });

  // Remove duplicates
  proficiencies.armor = [...new Set(proficiencies.armor)];
  proficiencies.weapons = [...new Set(proficiencies.weapons)];
  proficiencies.tools = [...new Set(proficiencies.tools)];
  proficiencies.languages = [...new Set(proficiencies.languages)];

  return proficiencies;
}

/**
 * Build skills object with proficiencies
 * @param {Array} classSkills - Skills selected from class
 * @param {Array} backgroundSkills - Skills from background
 * @param {Object} choices - All choices to check for skill selections
 * @returns {Object} Skills object
 */
export function buildSkills(classSkills = [], backgroundSkills = [], choices = {}) {
  // Helper to normalize skill inputs (strings or objects)
  const normalizeSkills = (skillList) => {
    if (!Array.isArray(skillList)) return [];
    return skillList.flatMap(item => {
      if (typeof item === 'string') return item;
      if (typeof item === 'object') return Object.keys(item).filter(key => item[key] === true);
      return [];
    });
  };

  const skills = {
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
  };

  const allSkillNames = [
    ...normalizeSkills(classSkills),
    ...normalizeSkills(backgroundSkills)
  ];

  // Add skills from choices (Race, etc.)
  const allChoices = [
    ...(Object.values(choices.speciesChoices || {})),
    ...(Object.values(choices.classChoices || {})),
    ...(Object.values(choices.backgroundChoices || {}))
  ];

  allChoices.forEach(choice => {
    if (choice.type === 'skill' && choice.selections) {
      allSkillNames.push(...choice.selections);
    }
  });

  // Apply proficiencies
  allSkillNames.forEach(skillName => {
    if (typeof skillName !== 'string') {
      console.warn('Invalid skill name encountered:', skillName);
      return;
    }
    // Convert "Animal Handling" to "animalHandling"
    const normalizedKey = skillName.replace(/\s+/g, '').replace(/^[A-Z]/, c => c.toLowerCase());

    // Handle camelCase check or direct match
    let key = normalizedKey;
    // Try to match with known keys
    if (!skills[key]) {
      // Try to find case-insensitive match
      const match = Object.keys(skills).find(k => k.toLowerCase() === skillName.toLowerCase().replace(/\s+/g, ''));
      if (match) key = match;
    }

    if (skills[key]) {
      skills[key].proficient = true;
    }
  });

  return skills;
}

/**
 * Build saving throws object
 * @param {Array} proficientSaves - Array of save proficiencies from class
 * @param {Object} choices - All choices to check for saving throw selections
 * @returns {Object} Saving throws object
 */
export function buildSavingThrows(proficientSaves = [], choices = {}) {
  const saves = {
    strength: { proficient: false, bonus: 0 },
    dexterity: { proficient: false, bonus: 0 },
    constitution: { proficient: false, bonus: 0 },
    intelligence: { proficient: false, bonus: 0 },
    wisdom: { proficient: false, bonus: 0 },
    charisma: { proficient: false, bonus: 0 }
  };

  const allSaves = [...proficientSaves];

  // Add saving throws from choices
  const allChoices = [
    ...(Object.values(choices.speciesChoices || {})),
    ...(Object.values(choices.classChoices || {})),
    ...(Object.values(choices.backgroundChoices || {}))
  ];

  allChoices.forEach(choice => {
    if ((choice.type === 'saving-throw' || choice.type === 'proficiency') && choice.selections) {
      // Check if selection matches a saving throw name
      choice.selections.forEach(sel => {
        const lowerSel = sel.toLowerCase();
        // If it explicitly says "Saving Throw" or is just the ability name
        const abilityMatch = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']
          .find(ability => lowerSel.includes(ability));

        if (abilityMatch) {
          allSaves.push(abilityMatch);
        }
      });
    }
  });

  allSaves.forEach(save => {
    // Normalize save name if needed
    const lowerSave = save.toLowerCase();
    const key = Object.keys(saves).find(k => lowerSave.includes(k));
    if (key && saves[key]) {
      saves[key].proficient = true;
    }
  });

  return saves;
}

/**
 * Build spellcasting object for spellcasters
 * @param {Object} classData - Class data
 * @param {Array} selectedCantrips - Selected cantrips
 * @param {Array} selectedSpells - Selected spells
 * @param {number} level - Character level
 * @param {number} spellcastingModifier - Spellcasting ability modifier
 * @param {Object} choices - Choices containing potential extra spells
 * @returns {Object|null} Spellcasting object or null if not a spellcaster
 */
export function buildSpellcasting(classData, selectedCantrips = [], selectedSpells = [], level = 1, spellcastingModifier = 0, choices = {}) {
  // Even if not a spellcaster class, race might give spellcasting (e.g. High Elf)
  // But typically the main spellcasting object is class-based.
  // Racial spells often go into 'features' or a separate spell list, 
  // but for this implementation we'll append to known spells if they fit the structure.

  const spellcastingAbility = classData.spellcasting?.ability || 'intelligence'; // Default for non-casters who might get cantrips
  const profBonus = calculateProficiencyBonus(level);

  // Calculate spell save DC and attack bonus
  const spellSaveDC = 8 + profBonus + spellcastingModifier;
  const spellAttackBonus = profBonus + spellcastingModifier;

  // Get spell slots for level
  const slots = SPELL_SLOTS_BY_LEVEL[level] || [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const spellSlots = {};
  for (let i = 1; i <= 9; i++) {
    spellSlots[i] = {
      max: slots[i - 1],
      current: slots[i - 1]
    };
  }

  // Collect spell choices
  const extraCantrips = [];
  const extraSpells = [];

  const allChoices = [
    ...(Object.values(choices.speciesChoices || {})),
    ...(Object.values(choices.classChoices || {})),
    ...(Object.values(choices.backgroundChoices || {})) // Strixhaven backgrounds etc
  ];

  allChoices.forEach(choice => {
    if (choice.type === 'spell' && choice.selections) {
      const isCantripChoice = (choice.id && choice.id.includes('cantrip')) ||
        (choice.label && choice.label.toLowerCase().includes('cantrip'));

      choice.selections.forEach(spellName => {
        // Create a minimal spell object
        const spellObj = { id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))), name: spellName, source: 'Choice' };

        if (isCantripChoice) {
          extraCantrips.push(spellObj);
        } else {
          // Default to known spells if not explicitly a cantrip choice
          // This covers things like Magic Initiate level 1 spells or other racial spells
          extraSpells.push(spellObj);
        }
      });
    }
  });

  // If class has no spellcasting and no extra spells, return null
  if (!classData.spellcasting && extraCantrips.length === 0 && extraSpells.length === 0) {
    return null;
  }

  // Calculate max prepared spells (for prepared casters)
  const maxPreparedSpells = classData.spellcasting?.preparedCaster
    ? Math.max(1, level + spellcastingModifier)
    : selectedSpells.length;

  // Determine initial prepared spells
  let preparedSpells = [];
  if (!classData.spellcasting?.preparedCaster) {
    // Known casters always have all known spells prepared
    preparedSpells = selectedSpells.map(s => s.id);
  } else {
    // Prepared casters: Auto-prepare spells up to the limit to populate the UI
    // This improves the new player experience by filling the HUD immediately
    const spellsToPrepare = [...selectedSpells, ...extraSpells].slice(0, maxPreparedSpells);
    preparedSpells = spellsToPrepare.map(s => s.id);
  }

  return {
    ability: spellcastingAbility,
    spellSaveDC,
    spellAttackBonus,
    cantrips: [...selectedCantrips, ...extraCantrips],
    knownSpells: [...selectedSpells, ...extraSpells],
    preparedSpells,
    spellSlots,
    maxPreparedSpells,
    ritualCaster: classData.spellcasting?.ritualCaster || false,
    spellcastingClass: classData.name,
    spellcastingLevel: level
  };
}

/**
 * Compile all features from race, class, and background including choices
 * @param {Object} speciesData - Species data
 * @param {Object} classData - Class data  
 * @param {Object} backgroundData - Background data
 * @param {Object} choices - All choices
 * @returns {Array} Array of features
 */
export function compileFeatures(speciesData, classData, backgroundData, choices = {}) {
  const features = [];

  // Helper function to extract description text from entries
  const extractDescription = (entries) => {
    if (!entries || !Array.isArray(entries)) return '';
    return entries.map(entry => {
      if (typeof entry === 'string') return entry;
      if (entry.entries) return extractDescription(entry.entries);
      return '';
    }).filter(text => text).join(' ');
  };

  // Racial traits - check both traits array and entries array
  if (speciesData?.traits) {
    speciesData.traits.forEach(trait => {
      features.push({
        id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
        name: trait.name,
        source: `Race: ${speciesData.name}`,
        description: trait.description || extractDescription(trait.entries),
        uses: trait.uses || null
      });
    });
  } else if (speciesData?.entries) {
    // Handle 5etools format where traits are in entries array
    speciesData.entries.forEach(entry => {
      if (entry.type === 'entries' && entry.name) {
        features.push({
          id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
          name: entry.name,
          source: `Race: ${speciesData.name}`,
          description: extractDescription(entry.entries),
          uses: null
        });
      }
    });
  }

  // Class features - check both features array and classFeatures array
  if (classData?.features) {
    classData.features.forEach(feature => {
      features.push({
        id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
        name: feature.name,
        source: `Class: ${classData.name}`,
        description: feature.description || extractDescription(feature.entries),
        uses: feature.uses || null
      });
    });
  } else if (classData?.classFeatures) {
    // Handle 5etools format where features are in classFeatures array
    Object.values(classData.classFeatures).forEach(levelFeatures => {
      if (Array.isArray(levelFeatures)) {
        levelFeatures.forEach(feature => {
          if (feature.name) {
            features.push({
              id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
              name: feature.name,
              source: `Class: ${classData.name}`,
              description: extractDescription(feature.entries),
              uses: feature.uses || null
            });
          }
        });
      }
    });
  }

  // Background feature
  if (backgroundData?.feature) {
    features.push({
      id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
      name: backgroundData.feature.name,
      source: `Background: ${backgroundData.name}`,
      description: backgroundData.feature.description || extractDescription(backgroundData.feature.entries),
      uses: null
    });
  }

  // Process Choices for Features (Feats, Fighting Styles, etc)
  const allChoices = [
    ...(Object.values(choices.speciesChoices || {})),
    ...(Object.values(choices.classChoices || {})),
    ...(Object.values(choices.backgroundChoices || {}))
  ];

  allChoices.forEach(choice => {
    if (!choice.selections) return;

    if (choice.type === 'feat' || choice.type === 'feature' || choice.type === 'fighting-style') {
      choice.selections.forEach(selection => {
        features.push({
          id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
          name: selection, // Selection is usually the name
          source: 'Choice',
          description: `Selected via ${choice.type}`,
          uses: null
        });
      });
    }
  });

  return features;
}

/**
 * Build starting inventory from equipment choices
 * @param {Object} equipmentChoices - Equipment selections
 * @param {Object} backgroundEquipment - Background starting equipment
 * @param {number} startingGold - Starting gold (if using gold method)
 * @returns {Object} Inventory object
 */
export function buildStartingInventory(equipmentChoices, backgroundEquipment = [], startingGold = 0) {
  const inventory = {
    cp: 0,
    sp: 0,
    gp: startingGold,
    ep: 0,
    pp: 0,
    items: []
  };

  // Add class equipment
  if (equipmentChoices.classChoices) {
    Object.values(equipmentChoices.classChoices).forEach(choice => {
      if (Array.isArray(choice)) {
        inventory.items.push(...choice);
      } else if (choice) {
        inventory.items.push(choice);
      }
    });
  }

  // Add background equipment
  if (backgroundEquipment) {
    inventory.items.push(...backgroundEquipment);
  }

  return inventory;
}

/**
 * Extract equipped items into equipment slots
 * @param {Array} items - All inventory items
 * @returns {Object} Equipment slots object
 */
export function populateEquipmentSlots(items) {
  const equipment = {
    armor: null,
    shield: null,
    mainHand: null,
    offHand: null,
    ring1: null,
    ring2: null,
    necklace: null,
    cloak: null,
    boots: null,
    gloves: null,
    belt: null,
    headband: null,
    wondrous: []
  };

  items.forEach(item => {
    if (!item.equipped) return;

    // Auto-equip based on item type
    if (item.type === 'armor' && item.armorType !== 'shield') {
      equipment.armor = item;
    } else if (item.armorType === 'shield') {
      equipment.shield = item;
    } else if (item.type === 'weapon') {
      if (!equipment.mainHand) {
        equipment.mainHand = item;
      } else if (!equipment.offHand && item.properties?.includes('light')) {
        equipment.offHand = item;
      }
    }
  });

  return equipment;
}

/**
 * Transform Charactermancer state into complete PlayerCharacter object
 * @param {Object} wizardState - Complete Charactermancer state
 * @returns {Object} PlayerCharacter object
 */
export function transformWizardStateToCharacter(wizardState) {
  const {
    step2_abilityScores,
    step3_species,
    step4_background,
    step5_class,
    step6_equipment,
    step7_personalization
  } = wizardState;

  const level = 1;

  // Aggregate choices for easier passing
  const allChoices = {
    speciesChoices: step3_species.choices || {},
    backgroundChoices: step4_background.choices || {},
    classChoices: step5_class.choices || {}
  };

  // Calculate final ability scores with racial bonuses AND choices
  const racialBonuses = step3_species.species?.abilityBonuses || {};
  const finalAbilityScores = calculateFinalAbilityScores(
    step2_abilityScores.abilityScores,
    racialBonuses,
    allChoices.speciesChoices // Pass species choices specifically for ASIs
  );

  // Calculate modifiers
  const modifiers = calculateAllModifiers(finalAbilityScores);

  // Build proficiencies with choices
  const proficiencies = compileProficiencies(
    step3_species.species,
    step5_class.characterClass,
    step4_background.background,
    allChoices
  );

  // Build skills and saves with choices
  const skills = buildSkills(
    step5_class.skills,
    step4_background.background?.skillProficiencies || [],
    allChoices
  );

  const savingThrows = buildSavingThrows(
    step5_class.characterClass?.proficiencies?.saves || [],
    allChoices
  );

  // Calculate HP
  const hitPoints = calculateInitialHP(
    step5_class.characterClass,
    modifiers.constitution
  );

  // Build inventory and equipment
  const inventory = buildStartingInventory(
    step6_equipment,
    step4_background.background?.startingEquipment || [],
    step6_equipment.startingGold
  );

  const equipment = populateEquipmentSlots(inventory.items);

  // Calculate AC
  const armorClass = calculateInitialAC(equipment, modifiers.dexterity);

  // Build spellcasting (if applicable)
  const spellcastingAbilityName = step5_class.characterClass?.spellcasting?.ability;
  const spellcastingMod = spellcastingAbilityName ? modifiers[spellcastingAbilityName] : 0;

  const spellcasting = buildSpellcasting(
    step5_class.characterClass,
    step5_class.spellcasting?.cantrips || [],
    step5_class.spellcasting?.spells || [],
    level,
    spellcastingMod,
    allChoices
  );

  // Compile features with choices
  const features = compileFeatures(
    step3_species.species,
    step5_class.characterClass,
    step4_background.background,
    allChoices
  );

  // Build character object
  const character = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
    name: step7_personalization.identity.name || 'Unnamed Hero',
    race: {
      name: step3_species.species?.name || 'Human',
      source: step3_species.species?.source || '',
      size: step3_species.species?.size || 'Medium',
      speed: step3_species.species?.speed || 30,
      bonuses: []
    },
    class: step5_class.characterClass?.name || 'Fighter',
    classes: step5_class.characterClass ? [{
      name: step5_class.characterClass.name || 'Fighter',
      source: step5_class.characterClass.source || '',
      level: level,
      hitDice: step5_class.characterClass.hitDice || 'd8',
      classFeatures: step5_class.characterClass.features || step5_class.characterClass.classFeatures || [],
      bonuses: []
    }] : [],
    level: level,
    experiencePoints: 0,

    // Include full data objects for character sheet access
    species: step3_species.species,
    subrace: step3_species.subrace,
    background: step4_background.background,
    characterClass: step5_class.characterClass,

    abilityScores: finalAbilityScores,
    savingThrows,
    skills,

    hitPoints,
    hp: hitPoints.current,
    currentHp: hitPoints.current,
    maxHp: hitPoints.max,
    hitDice: {
      total: level,
      current: level,
      die: step5_class.characterClass?.hitDice || 'd8'
    },
    armorClass,
    initiative: calculateInitiative(modifiers.dexterity),
    speed: calculateSpeed(step3_species.species),

    proficiencies,
    inventory,
    equipment,

    spellcasting: spellcasting || {
      ability: null,
      spellSaveDC: 8,
      spellAttackBonus: 0,
      knownSpells: [],
      preparedSpells: [],
      cantrips: [],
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
      },
      maxPreparedSpells: 0,
      ritualCaster: false,
      spellcastingClass: null,
      spellcastingLevel: 0
    },

    features,
    statusEffects: [],

    background: {
      name: step4_background.background?.name || '',
      trait: step7_personalization.personality.traits.join(', ') || '',
      ideal: step7_personalization.personality.ideals || '',
      bond: step7_personalization.personality.bonds || '',
      flaw: step7_personalization.personality.flaws || ''
    },

    appearance: {
      age: step7_personalization.identity.age || '',
      height: step7_personalization.identity.height || '',
      weight: step7_personalization.identity.weight || '',
      eyes: step7_personalization.identity.eyes || '',
      skin: step7_personalization.identity.skin || '',
      hair: step7_personalization.identity.hair || ''
    },

    alignment: step7_personalization.identity.alignment || 'True Neutral',
    deity: step7_personalization.identity.deity || '',
    notes: step7_personalization.personality.backstory || '',

    favorites: [],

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
        advantageQuickToggle: true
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

    images: {
      portrait: step7_personalization.images.portrait,
      token: step7_personalization.images.token || step7_personalization.images.portrait
    },

    version: 2,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  return character;
}