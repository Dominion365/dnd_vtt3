/**
 * PlayerCharacter.js
 * 
 * Core data model for D&D 5e Player Characters
 * Includes factory functions, calculations, and utilities for PC management
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * XP thresholds for each level (1-20)
 * @constant {number[]}
 */
export const XP_BY_LEVEL = [
  0,      // Level 1
  300,    // Level 2
  900,    // Level 3
  2700,   // Level 4
  6500,   // Level 5
  14000,  // Level 6
  23000,  // Level 7
  34000,  // Level 8
  48000,  // Level 9
  64000,  // Level 10
  85000,  // Level 11
  100000, // Level 12
  120000, // Level 13
  140000, // Level 14
  165000, // Level 15
  195000, // Level 16
  225000, // Level 17
  265000, // Level 18
  305000, // Level 19
  355000  // Level 20
];

/**
 * Spell slots available by class level and spell level
 * [character level][spell level 1-9]
 * @constant {number[][]}
 */
export const SPELL_SLOTS_BY_LEVEL = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // Level 0 (not used)
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Level 1
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Level 2
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Level 3
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Level 4
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Level 5
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Level 6
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Level 7
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Level 8
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Level 9
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Level 10
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // Level 11
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // Level 12
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // Level 13
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // Level 14
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // Level 15
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // Level 16
  [4, 3, 3, 3, 2, 1, 1, 1, 1], // Level 17
  [4, 3, 3, 3, 3, 1, 1, 1, 1], // Level 18
  [4, 3, 3, 3, 3, 2, 1, 1, 1], // Level 19
  [4, 3, 3, 3, 3, 2, 2, 1, 1]  // Level 20
];

// ============================================================================
// CALCULATION UTILITIES
// ============================================================================

/**
 * Calculate proficiency bonus based on character level
 * @param {number} level - Character level (1-20)
 * @returns {number} Proficiency bonus
 */
export function calculateProficiencyBonus(level) {
  return Math.floor((level - 1) / 4) + 2;
}

/**
 * Calculate ability modifier from ability score
 * @param {number} score - Ability score
 * @returns {number} Ability modifier
 */
export function calculateAbilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

/**
 * Get total ability score including base and bonuses
 * @param {Object} abilityData - Ability score data object
 * @param {number} abilityData.base - Base ability score
 * @param {number} [abilityData.bonus=0] - Additional bonuses
 * @returns {number} Total ability score
 */
export function getTotalAbilityScore(abilityData) {
  if (!abilityData) return 10; // Default to 10 if ability data is undefined
  // Handle both object format { base: 10, bonus: 0 } and raw number format
  if (typeof abilityData === 'number') return abilityData;
  return (abilityData.base ?? abilityData.score ?? 10) + (abilityData.bonus ?? 0);
}

/**
 * Calculate skill modifier for a character
 * @param {Object} character - Player character object
 * @param {string} skillName - Name of the skill (lowercase)
 * @returns {number} Skill modifier
 */
export function calculateSkillModifier(character, skillName) {
  const skillAliases = {
    animal_handling: 'animalHandling',
    sleight_of_hand: 'sleightOfHand'
  };
  const normalizedSkillName = skillAliases[skillName] || skillName;
  const abilityMap = {
    acrobatics: 'dexterity',
    animalHandling: 'wisdom',
    arcana: 'intelligence',
    athletics: 'strength',
    deception: 'charisma',
    history: 'intelligence',
    insight: 'wisdom',
    intimidation: 'charisma',
    investigation: 'intelligence',
    medicine: 'wisdom',
    nature: 'intelligence',
    perception: 'wisdom',
    performance: 'charisma',
    persuasion: 'charisma',
    religion: 'intelligence',
    sleightOfHand: 'dexterity',
    stealth: 'dexterity',
    survival: 'wisdom'
  };
  const abilityAliases = {
    str: 'strength', dex: 'dexterity', con: 'constitution',
    int: 'intelligence', wis: 'wisdom', cha: 'charisma'
  };

  const skills = character?.skills || {};
  const skill = Array.isArray(skills)
    ? null
    : (skills[normalizedSkillName] || skills[skillName]);
  const rawAbilityName = String(skill?.ability || abilityMap[normalizedSkillName] || 'charisma').toLowerCase();
  const abilityName = abilityAliases[rawAbilityName] || rawAbilityName;
  const abilityData = character?.abilityScores?.[abilityName];
  const fallbackAbility = character?.abilities?.[abilityName]
    ?? character?.abilities?.[abilityName.slice(0, 3)];
  const abilityScore = abilityData !== undefined
    ? getTotalAbilityScore(abilityData)
    : getTotalAbilityScore(fallbackAbility);
  const abilityMod = calculateAbilityModifier(abilityScore);

  // Some imports provide the finished modifier without proficiency metadata.
  const hasProficiencyMetadata = skill && (
    'proficient' in skill || 'expertise' in skill || 'ability' in skill
  );
  if (!hasProficiencyMetadata && Number.isFinite(skill?.modifier)) {
    return skill.modifier;
  }

  const listedSkill = Array.isArray(skills) && (
    skills.includes(normalizedSkillName) || skills.includes(skillName)
  );
  const listedProficiency = character?.skillProficiencies?.includes?.(normalizedSkillName)
    || character?.proficiencies?.skills?.includes?.(normalizedSkillName);
  const proficient = Boolean(skill?.proficient || listedSkill || listedProficiency);
  const expertise = Boolean(skill?.expertise);
  const proficiencyBonus = Number.isFinite(character?.proficiencyBonus)
    ? character.proficiencyBonus
    : calculateProficiencyBonus(character?.level || 1);
  const proficiencyModifier = expertise
    ? proficiencyBonus * 2
    : proficient
      ? proficiencyBonus
      : 0;

  return abilityMod + proficiencyModifier + (Number(skill?.bonus) || 0);
}

/**
 * Calculate passive score for a skill (typically Perception or Investigation)
 * @param {Object} character - Player character object
 * @param {string} skillName - Name of the skill
 * @returns {number} Passive score (10 + skill modifier)
 */
export function calculatePassiveScore(character, skillName) {
  return 10 + calculateSkillModifier(character, skillName);
}

/**
 * Calculate total AC from equipped armor and modifiers
 * @param {Object} character - Player character object
 * @returns {number} Total armor class
 */
export function calculateAC(character) {
  // Add null safety for abilityScores
  if (!character?.abilityScores) return 10;

  const dexMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores?.dexterity)
  );
  const conMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores?.constitution)
  );
  const wisMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores?.wisdom)
  );

  let baseAC = 10;
  let dexBonus = dexMod;
  let maxDexBonus = null;

  // Check for equipped armor
  const equippedArmor = character.equipment?.armor;
  const armorAC = equippedArmor?.armorData?.ac || equippedArmor?.ac;
  const armorType = equippedArmor?.armorData?.armorType || equippedArmor?.armorType;

  if (armorAC) {
    baseAC = armorAC;

    // Handle armor type restrictions on Dex bonus
    if (armorType === 'heavy') {
      dexBonus = 0; // Heavy armor: no Dex bonus
    } else if (armorType === 'medium') {
      const maxDex = equippedArmor?.armorData?.maxDexBonus || equippedArmor?.maxDexBonus || 2;
      dexBonus = Math.min(dexMod, maxDex);
    }
    // Light armor: full Dex bonus (no change needed)
  } else {
    const className = character.characterClass || character.class || '';
    const subclassName = character.subclass || '';
    const featureNames = (character.features || []).map(feature => String(feature?.name || feature?.id || '').toLowerCase());
    const hasFeature = (name) => featureNames.some(featureName => featureName.includes(name));

    if (className === 'Barbarian' || hasFeature('unarmored defense barbarian')) {
      baseAC = 10;
      dexBonus = dexMod + conMod;
    } else if (className === 'Monk' || hasFeature('unarmored defense monk')) {
      const hasShield = Boolean(character.equipment?.shield);
      if (!hasShield) {
        baseAC = 10;
        dexBonus = dexMod + wisMod;
      }
    } else if (String(subclassName).includes('Draconic') || hasFeature('draconic resilience')) {
      baseAC = 13;
      dexBonus = dexMod;
    }
  }

  let totalAC = baseAC + dexBonus;

  // Add shield bonus
  const equippedShield = character.equipment?.shield;
  const shieldAC = equippedShield?.armorData?.ac || equippedShield?.ac;
  if (shieldAC) {
    totalAC += shieldAC;
  }

  // Legacy support: check old armorClass structure
  if (character.armorClass?.shield && !equippedShield) {
    totalAC += character.armorClass.shield;
  }

  // Add misc bonuses (magical items, spells, class features)
  if (character.armorClass?.bonus) {
    totalAC += character.armorClass.bonus;
  }

  // Apply bonuses from equipped items
  const equipmentBonuses = calculateEquipmentACBonuses(character);
  totalAC += equipmentBonuses;

  // Apply status effect bonuses
  const statusBonuses = calculateStatusEffectACBonuses(character);
  totalAC += statusBonuses;

  return totalAC;
}

/**
 * Calculate AC bonuses from all equipped items
 * @param {Object} character - Player character object
 * @returns {number} Total AC bonus from equipment
 */
export function calculateEquipmentACBonuses(character) {
  let bonus = 0;

  if (!character.equipment) return bonus;

  // Check all equipment slots
  Object.values(character.equipment).forEach(item => {
    if (!item) return;

    // Handle arrays (wondrous items)
    if (Array.isArray(item)) {
      item.forEach(wondrousItem => {
        if (wondrousItem.bonuses) {
          wondrousItem.bonuses.forEach(b => {
            if (b.type === 'ac') bonus += b.value;
          });
        }
      });
    } else {
      // Single item
      if (item.bonuses) {
        item.bonuses.forEach(b => {
          if (b.type === 'ac') bonus += b.value;
        });
      }
    }
  });

  return bonus;
}

/**
 * Calculate AC bonuses from status effects
 * @param {Object} character - Player character object
 * @returns {number} Total AC bonus from status effects
 */
export function calculateStatusEffectACBonuses(character) {
  let bonus = 0;

  if (!character.statusEffects) return bonus;

  character.statusEffects.forEach(effect => {
    if (effect.duration !== 0 && effect.modifiers?.ac) {
      bonus += effect.modifiers.ac;
    }
  });

  return bonus;
}

/**
 * Calculate spell save DC for a spellcaster
 * @param {Object} character - Player character object
 * @returns {number} Spell save DC
 */
export function calculateSpellSaveDC(character) {
  if (!character.spellcasting?.ability) return 8;

  const spellcastingAbility = character.spellcasting.ability;
  const abilityScore = getTotalAbilityScore(character.abilityScores[spellcastingAbility]);
  const abilityMod = calculateAbilityModifier(abilityScore);
  const profBonus = calculateProficiencyBonus(character.level);

  return 8 + profBonus + abilityMod;
}

/**
 * Calculate spell attack bonus for a spellcaster
 * @param {Object} character - Player character object
 * @returns {number} Spell attack bonus
 */
export function calculateSpellAttackBonus(character) {
  if (!character.spellcasting?.ability) return 0;

  const spellcastingAbility = character.spellcasting.ability;
  const abilityScore = getTotalAbilityScore(character.abilityScores[spellcastingAbility]);
  const abilityMod = calculateAbilityModifier(abilityScore);
  const profBonus = calculateProficiencyBonus(character.level);

  return profBonus + abilityMod;
}

/**
 * Calculate initiative bonus for a character
 * @param {Object} character - Player character object
 * @returns {number} Initiative bonus
 */
export function calculateInitiative(character) {
  // Add null safety for abilityScores
  if (!character?.abilityScores) return 0;

  const dexMod = calculateAbilityModifier(
    getTotalAbilityScore(character.abilityScores?.dexterity)
  );

  // Add any initiative bonuses (e.g., from feats or items)
  const initiativeBonus = character.combat?.initiativeBonus || 0;

  return dexMod + initiativeBonus;
}

/**
 * Get total ability score including equipment and status effects
 * @param {Object} character - Player character object
 * @param {string} ability - Ability name ('strength', 'dexterity', etc.)
 * @returns {number} Total ability score
 */
export function getTotalAbilityScoreWithEffects(character, ability) {
  // Add null safety for abilityScores
  if (!character?.abilityScores?.[ability]) return 10;

  const abilityData = character.abilityScores[ability];
  let total = (abilityData.base || 10) + (abilityData.bonus || 0);

  // Equipment bonuses
  if (character.equipment) {
    Object.values(character.equipment).forEach(item => {
      if (!item) return;

      if (Array.isArray(item)) {
        item.forEach(wondrousItem => {
          if (wondrousItem.bonuses) {
            wondrousItem.bonuses.forEach(bonus => {
              if (bonus.type === 'ability' && bonus.ability === ability) {
                total += bonus.value;
              }
            });
          }
        });
      } else if (item.bonuses) {
        item.bonuses.forEach(bonus => {
          if (bonus.type === 'ability' && bonus.ability === ability) {
            total += bonus.value;
          }
        });
      }
    });
  }

  // Status effect bonuses
  if (character.statusEffects) {
    character.statusEffects.forEach(effect => {
      if (effect.duration !== 0 && effect.modifiers?.abilityScores?.[ability]) {
        total += effect.modifiers.abilityScores[ability];
      }
    });
  }

  return total;
}

/**
 * Calculate attack bonus for a weapon
 * @param {Object} character - Player character object
 * @param {Object} weapon - Weapon item object
 * @returns {Object} Attack bonus breakdown
 */
export function calculateWeaponAttackBonus(character, weapon) {
  const profBonus = calculateProficiencyBonus(character.level);

  // Determine ability modifier (STR for melee, DEX for ranged, finesse = choice)
  let abilityMod = 0;
  let abilityUsed = 'strength';

  if (weapon.weaponType === 'ranged' || weapon.properties?.includes('finesse')) {
    const strMod = calculateAbilityModifier(
      getTotalAbilityScore(character.abilityScores.strength)
    );
    const dexMod = calculateAbilityModifier(
      getTotalAbilityScore(character.abilityScores.dexterity)
    );

    if (weapon.properties?.includes('finesse')) {
      // Finesse: use higher of STR or DEX
      if (dexMod > strMod) {
        abilityMod = dexMod;
        abilityUsed = 'dexterity';
      } else {
        abilityMod = strMod;
      }
    } else {
      // Ranged: use DEX
      abilityMod = dexMod;
      abilityUsed = 'dexterity';
    }
  } else {
    // Melee: use STR
    abilityMod = calculateAbilityModifier(
      getTotalAbilityScore(character.abilityScores.strength)
    );
  }

  // Check proficiency
  let proficiencyBonus = 0;
  const weaponCategory = weapon.weaponCategory || 'simple';
  const proficiencies = character.proficiencies?.weapons || [];

  const isProficient = proficiencies.some(prof => {
    return prof.toLowerCase().includes(weaponCategory) ||
      prof.toLowerCase().includes(weapon.name.toLowerCase());
  });

  if (isProficient) {
    proficiencyBonus = profBonus;
  }

  // Magical weapon bonus
  let magicBonus = 0;
  if (weapon.bonuses) {
    weapon.bonuses.forEach(bonus => {
      if (bonus.type === 'attack') {
        magicBonus += bonus.value;
      }
    });
  }

  const totalBonus = abilityMod + proficiencyBonus + magicBonus;

  return {
    total: totalBonus,
    ability: abilityMod,
    proficiency: proficiencyBonus,
    magic: magicBonus,
    abilityUsed
  };
}

/**
 * Calculate damage for a weapon attack
 * @param {Object} character - Player character object
 * @param {Object} weapon - Weapon item object
 * @param {Object} attackBonus - Attack bonus breakdown from calculateWeaponAttackBonus
 * @returns {Object} Damage breakdown
 */
export function calculateWeaponDamage(character, weapon, attackBonus) {
  const baseDamage = weapon.damage || '1d4';
  const damageType = weapon.damageType || 'bludgeoning';

  // Ability modifier
  const abilityMod = attackBonus.ability;

  // Magical weapon bonus
  let magicBonus = 0;
  if (weapon.bonuses) {
    weapon.bonuses.forEach(bonus => {
      if (bonus.type === 'damage') {
        magicBonus += bonus.value;
      }
    });
  }

  // Two-handed versatile damage
  let versatileDamage = null;
  if (weapon.properties?.includes('versatile') && weapon.versatileDamage) {
    versatileDamage = weapon.versatileDamage;
  }

  return {
    dice: baseDamage,
    type: damageType,
    bonus: abilityMod + magicBonus,
    versatileDice: versatileDamage,
    breakdown: {
      ability: abilityMod,
      magic: magicBonus
    }
  };
}

/**
 * Calculate total weight of carried items
 * @param {Object} character - Player character object
 * @returns {number} Total weight in pounds
 */
export function calculateCarriedWeight(character) {
  let weight = 0;

  if (character.inventory?.items) {
    character.inventory.items.forEach(item => {
      weight += (item.weight || 0) * (item.quantity || 1);
    });
  }

  // Add currency weight (50 coins = 1 lb)
  const currency = character.inventory || {};
  const totalCoins = (currency.cp || 0) + (currency.sp || 0) +
    (currency.gp || 0) + (currency.ep || 0) + (currency.pp || 0);
  weight += Math.floor(totalCoins / 50);

  return weight;
}

/**
 * Calculate carrying capacity
 * @param {Object} character - Player character object
 * @returns {Object} Carrying capacity limits
 */
export function calculateCarryingCapacity(character) {
  const strScore = getTotalAbilityScoreWithEffects(character, 'strength');

  return {
    normal: strScore * 15,        // Normal carrying capacity
    pushDragLift: strScore * 30,  // Push, drag, or lift
    encumbered: strScore * 5,     // Encumbered threshold
    heavilyEncumbered: strScore * 10, // Heavily encumbered threshold
    current: calculateCarriedWeight(character)
  };
}

/**
 * Get the currently equipped weapon from mainHand slot
 * @param {Object} character - Player character object
 * @returns {Object|null} Equipped weapon or null
 */
export function getEquippedWeapon(character) {
  return character.equipment?.mainHand || null;
}

/**
 * Apply status effect modifiers to a character
 * @param {Object} character - Player character object
 * @returns {Object} Summary of active modifiers
 */
export function applyStatusEffectModifiers(character) {
  const modifiers = {
    abilityScores: {},
    ac: 0,
    saves: {},
    skills: {},
    speed: 0,
    attackRolls: 0,
    damageRolls: 0
  };

  if (!character.statusEffects) return modifiers;

  character.statusEffects.forEach(effect => {
    if (effect.duration === 0) return; // Skip expired effects

    if (effect.modifiers) {
      // Ability scores
      if (effect.modifiers.abilityScores) {
        Object.entries(effect.modifiers.abilityScores).forEach(([ability, value]) => {
          modifiers.abilityScores[ability] = (modifiers.abilityScores[ability] || 0) + value;
        });
      }

      // AC
      if (effect.modifiers.ac) {
        modifiers.ac += effect.modifiers.ac;
      }

      // Saves
      if (effect.modifiers.saves) {
        Object.entries(effect.modifiers.saves).forEach(([save, value]) => {
          modifiers.saves[save] = (modifiers.saves[save] || 0) + value;
        });
      }

      // Skills
      if (effect.modifiers.skills) {
        Object.entries(effect.modifiers.skills).forEach(([skill, value]) => {
          modifiers.skills[skill] = (modifiers.skills[skill] || 0) + value;
        });
      }

      // Speed
      if (effect.modifiers.speed) {
        modifiers.speed += effect.modifiers.speed;
      }

      // Attack rolls
      if (effect.modifiers.attackRolls) {
        modifiers.attackRolls += effect.modifiers.attackRolls;
      }

      // Damage rolls
      if (effect.modifiers.damageRolls) {
        modifiers.damageRolls += effect.modifiers.damageRolls;
      }
    }
  });

  return modifiers;
}

// ============================================================================
// MIGRATION UTILITIES
// ============================================================================

/**
 * Migrate character from version 1 to version 2
 * Adds new fields while preserving existing data
 * @param {Object} character - Version 1 character object
 * @returns {Object} Version 2 character object
 */
export function migrateCharacterV1toV2(character) {
  // If already version 2, return as-is
  if (character.version === 2) return character;

  const migratedCharacter = { ...character };

  // Add equipment slots if missing
  if (!migratedCharacter.equipment) {
    migratedCharacter.equipment = {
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
  }

  // Add statusEffects array if missing
  if (!migratedCharacter.statusEffects) {
    migratedCharacter.statusEffects = [];
  }

  // Enhance spellcasting structure if present
  if (migratedCharacter.spellcasting) {
    if (!migratedCharacter.spellcasting.cantrips) {
      migratedCharacter.spellcasting.cantrips = [];
    }
    if (!migratedCharacter.spellcasting.maxPreparedSpells) {
      migratedCharacter.spellcasting.maxPreparedSpells = 0;
    }
    if (!migratedCharacter.spellcasting.ritualCaster) {
      migratedCharacter.spellcasting.ritualCaster = false;
    }
    if (!migratedCharacter.spellcasting.spellcastingClass) {
      migratedCharacter.spellcasting.spellcastingClass = null;
    }
    if (!migratedCharacter.spellcasting.spellcastingLevel) {
      migratedCharacter.spellcasting.spellcastingLevel = 0;
    }
  }

  // Enhance inventory items with new fields
  if (migratedCharacter.inventory?.items) {
    migratedCharacter.inventory.items = migratedCharacter.inventory.items.map(item => {
      return {
        ...item,
        equippedSlot: item.equippedSlot || null,
        source: item.source || null,
        rarity: item.rarity || 'common',
        requiresAttunement: item.requiresAttunement || false,
        attuned: item.attuned || false,
        magical: item.magical || false,
        cursed: item.cursed || false,
        bonuses: item.bonuses || [],
        weaponCategory: item.weaponCategory || null,
        weaponType: item.weaponType || null,
        properties: item.properties || [],
        range: item.range || null,
        versatileDamage: item.versatileDamage || null,
        armorType: item.armorType || null,
        stealthDisadvantage: item.stealthDisadvantage || false,
        strengthRequirement: item.strengthRequirement || null,
        maxDexBonus: item.maxDexBonus || null,
        consumable: item.consumable || false,
        uses: item.uses || null,
        value: item.value || 0
      };
    });
  }

  // Enhance spells with new fields
  if (migratedCharacter.spellcasting?.knownSpells) {
    migratedCharacter.spellcasting.knownSpells = migratedCharacter.spellcasting.knownSpells.map(spell => {
      return {
        ...spell,
        concentration: spell.concentration || false,
        ritual: spell.ritual || false,
        attack: spell.attack || null,
        save: spell.save || null,
        damage: spell.damage || null,
        healing: spell.healing || null,
        areaOfEffect: spell.areaOfEffect || null,
        targetType: spell.targetType || 'single',
        targetCount: spell.targetCount || 1,
        higherLevelDescription: spell.higherLevelDescription || '',
        alwaysPrepared: spell.alwaysPrepared || false,
        source: spell.source || null,
        sourceClass: spell.sourceClass || []
      };
    });
  }

  // Set version to 2
  migratedCharacter.version = 2;

  // Update timestamp
  migratedCharacter.updatedAt = Date.now();

  return migratedCharacter;
}

// ============================================================================
// DEFAULT STRUCTURE FACTORIES
// ============================================================================

/**
 * Create default skills structure with D&D 5e skills
 * @returns {Object} Skills object with all 18 D&D 5e skills
 */
export function createDefaultSkills() {
  return {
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
}

/**
 * Create default inventory structure
 * @returns {Object} Empty inventory object
 */
export function createDefaultInventory() {
  return {
    cp: 0,
    sp: 0,
    gp: 0,
    ep: 0,
    pp: 0,
    items: []
  };
}

/**
 * Create default spellcasting structure
 * @returns {Object} Default spellcasting object
 */
export function createDefaultSpellcasting() {
  return {
    ability: null, // 'intelligence', 'wisdom', or 'charisma'
    spellSaveDC: 8,
    spellAttackBonus: 0,

    // Spell lists
    knownSpells: [],          // Spells the character knows
    preparedSpells: [],       // IDs of prepared spells
    cantrips: [],             // Cantrips known (always prepared)

    // Slot tracking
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

    // Spell preparation limits
    maxPreparedSpells: 0,     // Calculated: class level + spellcasting ability modifier

    // Ritual casting
    ritualCaster: false,      // Can cast rituals without preparation

    // Metadata
    spellcastingClass: null,  // Primary spellcasting class
    spellcastingLevel: 0      // Effective spellcaster level
  };
}

// ============================================================================
// ITEM FACTORIES
// ============================================================================

/**
 * Create an inventory item
 * @param {Object} data - Item data
 * @param {string} data.name - Item name
 * @param {string} [data.type='item'] - Item type
 * @param {number} [data.quantity=1] - Item quantity
 * @param {number} [data.weight=0] - Item weight in pounds
 * @param {string} [data.description=''] - Item description
 * @returns {Object} Inventory item object
 */
export function createInventoryItem(data) {
  return {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
    name: data.name,
    type: data.type || 'item',
    quantity: data.quantity || 1,
    weight: data.weight || 0,
    description: data.description || '',

    // Equipment flags
    equipped: data.equipped || false,
    equippedSlot: data.equippedSlot || null, // 'mainHand', 'armor', etc.

    // Compendium integration
    source: data.source || null,              // 'PHB', 'DMG', etc.
    rarity: data.rarity || 'common',          // 'common', 'uncommon', 'rare', etc.
    requiresAttunement: data.requiresAttunement || false,
    attuned: data.attuned || false,

    // Magical properties
    magical: data.magical || false,
    cursed: data.cursed || false,
    bonuses: data.bonuses || [],              // Array of bonus objects

    // Weapon-specific
    damage: data.damage || data.weaponData?.damage || null,              // '1d8'
    damageType: data.damageType || data.weaponData?.damageType || null,      // 'slashing', 'piercing', etc.
    weaponCategory: data.weaponCategory || data.weaponData?.weaponCategory || null, // 'simple', 'martial'
    weaponType: data.weaponType || data.weaponData?.weaponType || null,      // 'melee', 'ranged'
    properties: data.properties || data.weaponData?.properties || [],        // ['finesse', 'versatile', 'light']
    attackBonus: data.attackBonus || data.weaponData?.attackBonus || 0,
    range: data.range || data.weaponData?.range || null,                // { normal: 20, long: 60 }
    versatileDamage: data.versatileDamage || data.weaponData?.versatileDamage || null, // '1d10' for versatile weapons

    // Armor-specific
    ac: data.ac || data.armorData?.ac || null,                      // Base AC value
    armorType: data.armorType || data.armorData?.armorType || null,        // 'light', 'medium', 'heavy', 'shield'
    stealthDisadvantage: data.stealthDisadvantage || data.armorData?.stealthDisadvantage || false,
    strengthRequirement: data.strengthRequirement || data.armorData?.strengthRequirement || null,
    maxDexBonus: data.maxDexBonus || data.armorData?.maxDexBonus || null,    // For medium armor

    // Store nested data if provided for UI consistency
    weaponData: data.weaponData || (data.type === 'weapon' ? {
      damage: data.damage,
      damageType: data.damageType,
      attackBonus: data.attackBonus || 0,
      properties: data.properties || []
    } : null),
    armorData: data.armorData || (data.type === 'armor' ? {
      ac: data.ac,
      armorType: data.armorType,
      stealthDisadvantage: data.stealthDisadvantage
    } : null),

    // Consumables
    consumable: data.consumable || false,
    uses: data.uses || null,                  // { max: 3, current: 3 }

    // Additional properties
    value: data.value || 0,                   // Gold piece value
    ...data                                   // Spread additional properties
  };
}

/**
 * Create a feature/trait
 * @param {Object} data - Feature data
 * @param {string} data.name - Feature name
 * @param {string} [data.source=''] - Source (class, race, feat, etc.)
 * @param {string} [data.description=''] - Feature description
 * @returns {Object} Feature object
 */
export function createFeature(data) {
  return {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
    name: data.name,
    source: data.source || '',
    description: data.description || '',
    uses: data.uses || null, // { max: number, current: number, resetOn: 'short'|'long' }
    ...data
  };
}

/**
 * Create a spell
 * @param {Object} data - Spell data
 * @param {string} data.name - Spell name
 * @param {number} data.level - Spell level (0-9)
 * @param {string} data.school - School of magic
 * @returns {Object} Spell object
 */
export function createSpell(data) {
  return {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
    name: data.name,
    level: data.level,                        // 0-9
    school: data.school,                      // 'evocation', 'abjuration', etc.

    // Casting
    castingTime: data.castingTime || '1 action',
    range: data.range || 'Self',
    components: data.components || { v: false, s: false, m: '' },
    duration: data.duration || 'Instantaneous',

    // Spell properties
    concentration: data.concentration || false,
    ritual: data.ritual || false,

    // Mechanics
    attack: data.attack || null,              // 'ranged' | 'melee' | null
    save: data.save || null,                  // 'dexterity', 'wisdom', null
    damage: data.damage || null,              // { base: '8d6', type: 'fire', scalingDice: '1d6' }
    healing: data.healing || null,            // { base: '2d8', scalingDice: '1d8' }
    areaOfEffect: data.areaOfEffect || null,  // { type: 'sphere', size: 20 }

    // Targeting
    targetType: data.targetType || 'single', // 'single', 'multiple', 'area', 'self'
    targetCount: data.targetCount || 1,

    // Description
    description: data.description || '',
    higherLevelDescription: data.higherLevelDescription || '',

    // State
    prepared: data.prepared || false,
    alwaysPrepared: data.alwaysPrepared || false, // From class features

    // Source
    source: data.source || null,              // 'PHB', 'XGE', etc.
    sourceClass: data.sourceClass || [],      // ['wizard', 'sorcerer']

    ...data
  };
}

// ============================================================================
// MAIN FACTORY
// ============================================================================

/**
 * Create a new player character
 * @param {Object} options - Character creation options
 * @param {string} options.name - Character name
 * @param {string} [options.race='Human'] - Character race
 * @param {string} [options.class='Fighter'] - Character class
 * @param {number} [options.level=1] - Character level
 * @param {Object} [options.abilityScores] - Custom ability scores
 * @returns {Object} Complete player character object
 */
export function createPlayerCharacter(options = {}) {
  const {
    name = 'Unnamed Hero',
    race = 'Human',
    characterClass = 'Fighter',
    level = 1,
    abilityScores = null
  } = options;

  // Default ability scores (standard array)
  const defaultAbilities = {
    strength: { base: 15, bonus: 0 },
    dexterity: { base: 14, bonus: 0 },
    constitution: { base: 13, bonus: 0 },
    intelligence: { base: 12, bonus: 0 },
    wisdom: { base: 10, bonus: 0 },
    charisma: { base: 8, bonus: 0 }
  };

  const character = {
    // Basic Info
    id: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Math.random().toString(36).substring(2) + Date.now().toString(36))),
    name,
    race,
    class: characterClass,
    level,
    experiencePoints: 0,

    // Core Stats
    abilityScores: abilityScores || defaultAbilities,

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
    skills: createDefaultSkills(),

    // Combat Stats
    hitPoints: {
      max: 10,
      current: 10,
      temp: 0
    },
    hitDice: {
      total: 1,
      current: 1,
      die: 'd10'
    },
    armorClass: {
      base: 10,
      shield: 0,
      bonus: 0
    },
    initiative: {
      bonus: 0
    },
    speed: {
      walk: 30,
      fly: 0,
      swim: 30,
      climb: 15
    },

    // Proficiencies
    proficiencies: {
      armor: [],
      weapons: [],
      tools: [],
      languages: ['Common']
    },

    // Inventory
    inventory: createDefaultInventory(),

    // Equipment Slots
    equipment: {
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
    },

    // Spellcasting
    spellcasting: createDefaultSpellcasting(),

    // Features & Traits
    features: [],

    // Status Effects
    statusEffects: [],            // Array of StatusEffect objects

    // Background & Personality
    background: {
      name: '',
      trait: '',
      ideal: '',
      bond: '',
      flaw: ''
    },

    // Appearance
    appearance: {
      age: '',
      height: '',
      weight: '',
      eyes: '',
      skin: '',
      hair: ''
    },

    // Character Images (token and portrait)
    images: {
      token: '/assets/characterportraits/default_character_token.webp',
      portrait: '/assets/characterportraits/default_character_token.webp'
    },

    // Notes
    notes: '',

    // Favorites system
    favorites: [],

    // Bonus tracking system - Phase 2
    bonusSources: {
      abilityScores: { str: [], dex: [], con: [], int: [], wis: [], cha: [] },
      skills: {},
      proficiencies: { armor: [], weapons: [], tools: [], saves: [] },
      ac: [],
      saves: { str: [], dex: [], con: [], int: [], wis: [], cha: [] },
      speed: { walk: [], fly: [], swim: [], climb: [] },
      languages: [],
      traits: []
    },

    // Calculated stats cache - Phase 2
    calculatedStats: {
      proficiencyBonus: 2,
      abilityModifiers: {
        strength: 0,
        dexterity: 0,
        constitution: 0,
        intelligence: 0,
        wisdom: 0,
        charisma: 0
      },
      ac: 10,
      initiative: 0,
      saves: {
        strength: 0,
        dexterity: 0,
        constitution: 0,
        intelligence: 0,
        wisdom: 0,
        charisma: 0
      },
      skills: {},
      spellSaveDC: 8,
      spellAttackBonus: 0,
      passivePerception: 10
    },

    // Settings system - Phase 14
    settings: {
      display: {
        fontSize: 'medium', // 'small' | 'medium' | 'large'
        compactMode: false,
        showOptionalFields: true,
        portraitSize: 'medium' // 'small' | 'medium' | 'large'
      },
      dice: {
        autoRoll: false,
        showResults: true,
        critNotifications: true,
        advantageQuickToggle: true
      },
      character: {
        defaultRestType: 'long', // 'short' | 'long'
        autoTrackResources: true,
        autoCalculate: true,
        confirmActions: false
      },
      advanced: {
        debugMode: false,
        enableCustomScripts: false
      }
    },

    // Version
    version: 2,                   // Data model version for migrations

    // Metadata
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  return character;
}

/**
 * Create a sample Level 1 Fighter for testing
 * @returns {Object} Sample player character
 */
export function createSampleFighter() {
  const fighter = createPlayerCharacter({
    name: 'Aldric Strongarm',
    race: 'Human',
    characterClass: 'Fighter',
    level: 1,
    abilityScores: {
      strength: { base: 16, bonus: 0 },
      dexterity: { base: 14, bonus: 0 },
      constitution: { base: 15, bonus: 0 },
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 12, bonus: 0 },
      charisma: { base: 8, bonus: 0 }
    }
  });

  // Fighter proficiencies
  fighter.savingThrows.strength.proficient = true;
  fighter.savingThrows.constitution.proficient = true;

  // Fighter skill proficiencies (choose 2)
  fighter.skills.athletics.proficient = true;
  fighter.skills.intimidation.proficient = true;

  // Fighter HP (10 + CON mod)
  const conMod = calculateAbilityModifier(getTotalAbilityScore(fighter.abilityScores.constitution));
  fighter.hitPoints.max = 10 + conMod;
  fighter.hitPoints.current = fighter.hitPoints.max;
  fighter.hitDice.die = 'd10';

  // Basic equipment
  fighter.inventory.items = [
    createInventoryItem({
      name: 'Chain Mail',
      type: 'armor',
      weight: 55,
      equipped: true,
      ac: 16
    }),
    createInventoryItem({
      name: 'Longsword',
      type: 'weapon',
      weight: 3,
      equipped: true,
      damage: '1d8',
      damageType: 'slashing'
    }),
    createInventoryItem({
      name: 'Shield',
      type: 'armor',
      weight: 6,
      equipped: true,
      ac: 2
    }),
    createInventoryItem({
      name: 'Handaxe',
      type: 'weapon',
      quantity: 2,
      weight: 2,
      damage: '1d6',
      damageType: 'slashing'
    }),
    createInventoryItem({
      name: 'Explorer\'s Pack',
      type: 'gear',
      weight: 59
    })
  ];

  // Set AC from equipment
  fighter.armorClass.base = 16; // Chain mail
  fighter.armorClass.shield = 2; // Shield

  fighter.inventory.gp = 10;

  // Fighter features
  fighter.features = [
    createFeature({
      name: 'Fighting Style: Defense',
      source: 'Fighter',
      description: 'While wearing armor, you gain +1 bonus to AC.'
    }),
    createFeature({
      name: 'Second Wind',
      source: 'Fighter',
      description: 'You can use a bonus action to regain HP equal to 1d10 + fighter level.',
      uses: {
        max: 1,
        current: 1,
        resetOn: 'short'
      }
    })
  ];

  // Apply Fighting Style: Defense bonus
  fighter.armorClass.bonus = 1;

  fighter.proficiencies.armor = ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'];
  fighter.proficiencies.weapons = ['Simple Weapons', 'Martial Weapons'];

  fighter.background.name = 'Soldier';
  fighter.background.trait = 'I face problems head-on. A simple, direct solution is the best path to success.';
  fighter.background.ideal = 'Greater Good. Our lot is to lay down our lives in defense of others.';
  fighter.background.bond = 'I would still lay down my life for the people I served with.';
  fighter.background.flaw = 'I made a terrible mistake in battle that cost many lives—and I would do anything to keep that mistake secret.';

  return fighter;
}

/**
 * Create a Level 10 Fighter for testing
 * @returns {Object} Level 10 Fighter character
 */
export function createLevel10Fighter() {
  const fighter = createPlayerCharacter({
    name: 'Captain Valeros',
    race: 'Human',
    characterClass: 'Fighter',
    level: 10,
    abilityScores: {
      strength: { base: 20, bonus: 0 }, // Maxed out STR
      dexterity: { base: 14, bonus: 0 },
      constitution: { base: 18, bonus: 0 }, // High CON
      intelligence: { base: 10, bonus: 0 },
      wisdom: { base: 12, bonus: 0 },
      charisma: { base: 14, bonus: 0 }
    }
  });

  // Level 10 Fighter Stats
  const conMod = calculateAbilityModifier(getTotalAbilityScore(fighter.abilityScores.constitution));
  // HP: 10 + (6 * 9) + (4 * 10) = 10 + 54 + 40 = 104 (assuming average rolls for levels 2-10)
  fighter.hitPoints.max = 10 + (6 * 9) + (conMod * 10);
  fighter.hitPoints.current = fighter.hitPoints.max;
  fighter.hitDice = {
    total: 10,
    current: 10,
    die: 'd10'
  };

  // Proficiencies
  fighter.savingThrows.strength.proficient = true;
  fighter.savingThrows.constitution.proficient = true;
  fighter.skills.athletics.proficient = true;
  fighter.skills.intimidation.proficient = true;
  fighter.skills.perception.proficient = true; // Human bonus skill

  // Equipment - Magic Items
  fighter.inventory.items = [
    createInventoryItem({
      name: 'Flame Tongue Longsword',
      type: 'weapon',
      weight: 3,
      equipped: true,
      damage: '1d8',
      damageType: 'slashing',
      rarity: 'rare',
      requiresAttunement: true,
      attuned: true,
      magical: true,
      description: 'You can use a bonus action to speak this magic sword\'s command word, causing flames to erupt from the blade. These flames shed bright light in a 40-foot radius and dim light for an additional 40 feet. While the sword is ablaze, it deals an extra 2d6 fire damage to any target it hits. The flames last until you use a bonus action to speak the command word again or until you drop or sheathe the sword.',
      bonuses: [{ type: 'damage', value: 0 }] // Effect handled manually or via custom script
    }),
    createInventoryItem({
      name: '+1 Plate Armor',
      type: 'armor',
      weight: 65,
      equipped: true,
      ac: 19, // 18 + 1
      armorType: 'heavy',
      rarity: 'rare',
      magical: true,
      bonuses: [{ type: 'ac', value: 1 }]
    }),
    createInventoryItem({
      name: 'Flame Tongue Longsword',
      type: 'weapon',
      weight: 3,
      equipped: true,
      damage: '1d8',
      damageType: 'slashing',
      rarity: 'rare',
      requiresAttunement: true,
      attuned: true,
      magical: true,
      description: 'You can use a bonus action to speak this magic sword\'s command word, causing flames to erupt from the blade. These flames shed bright light in a 40-foot radius and dim light for an additional 40 feet. While the sword is ablaze, it deals an extra 2d6 fire damage to any target it hits. The flames last until you use a bonus action to speak the command word again or until you drop or sheathe the sword.',
      bonuses: [{ type: 'damage', value: 0 }] // Effect handled manually or via custom script
    }),
    createInventoryItem({
      name: 'Shield of Protection',
      type: 'armor',
      weight: 6,
      equipped: true,
      ac: 2,
      rarity: 'uncommon',
      magical: true,
      // Shield typically gives +2 AC. "Shield of Protection" isn't standard 5e item name, maybe "+1 Shield" or "Ring of Protection".
      // Let's assume standard Shield for base +2.
    }),
    createInventoryItem({
      name: 'Heavy Crossbow',
      type: 'weapon',
      weight: 18,
      equipped: false,
      damage: '1d10',
      damageType: 'piercing',
      range: { normal: 100, long: 400 },
      properties: ['heavy', 'loading', 'two-handed']
    }),
    createInventoryItem({
      name: 'Potion of Healing (Greater)',
      type: 'consumable',
      quantity: 3,
      weight: 0.5,
      consumable: true,
      rarity: 'uncommon'
    })
  ];

  fighter.equipment.mainHand = fighter.inventory.items[0];
  fighter.equipment.armor = fighter.inventory.items[1];
  fighter.equipment.shield = fighter.inventory.items[2];

  // Also populate inventory.equipped for UI components
  fighter.inventory.equipped = {
    main_hand: fighter.inventory.items[0],
    armor: fighter.inventory.items[1],
    shield: fighter.inventory.items[2],
  };

  // Calculate AC: 19 (Armor) + 2 (Shield) + 1 (Fighting Style) = 22
  fighter.armorClass.base = 19;
  fighter.armorClass.shield = 2;

  // Features
  fighter.features = [
    createFeature({
      name: 'Fighting Style: Defense',
      source: 'Fighter',
      description: 'While wearing armor, you gain a +1 bonus to AC.'
    }),
    createFeature({
      name: 'Second Wind',
      source: 'Fighter',
      description: 'On your turn, you can use a bonus action to regain hit points equal to 1d10 + your fighter level.',
      uses: { max: 1, current: 1, resetOn: 'short' },
      activationType: 'bonus action'
    }),
    createFeature({
      name: 'Action Surge',
      source: 'Fighter',
      description: 'On your turn, you can take one additional action.',
      uses: { max: 1, current: 1, resetOn: 'short' }, // One use at lvl 10 (gets 2 at 17)
      activationType: 'free'
    }),
    createFeature({
      name: 'Extra Attack (2)',
      source: 'Fighter',
      description: 'You can attack three times whenever you take the Attack action on your turn.'
    }),
    createFeature({
      name: 'Indomitable',
      source: 'Fighter',
      description: 'You can reroll a saving throw that you fail. You must use the new roll.',
      uses: { max: 1, current: 1, resetOn: 'long' }
    }),
    createFeature({
      name: 'Martial Archetype: Champion',
      source: 'Fighter',
      description: 'Improved Critical: Your weapon attacks score a critical hit on a roll of 19 or 20.'
    }),
    createFeature({
      name: 'Remarkable Athlete',
      source: 'Fighter',
      description: 'You can add half your proficiency bonus (round up) to any Strength, Dexterity, or Constitution check you make that doesn\'t already use your proficiency bonus.'
    }),
    createFeature({
      name: 'Additional Fighting Style: Dueling',
      source: 'Fighter',
      description: 'When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.'
    })
  ];

  // Apply Fighting Style: Defense
  fighter.armorClass.bonus = 1;

  // Apply Dueling Bonus Logic would go here in a real engine, but we can simulate it
  // We'll just verify it appears in the features list for now.

  return fighter;
}

// ============================================================================
// BONUS SYSTEM INTEGRATION
// ============================================================================

/**
 * Automatically applies bonuses when character's race, class, or background changes
 * Integrates with the enhanced bonus engine
 *
 * @param {Object} character - Character object
 * @param {Object} options - Options for bonus application
 * @param {Object} options.raceData - Race compendium data
 * @param {Object} options.classData - Class compendium data
 * @param {Object} options.backgroundData - Background compendium data
 * @param {number} options.classLevel - Character level (defaults to character.level)
 * @returns {Promise<Object>} Result of bonus application
 */
export async function applyCharacterSourceBonuses(character, options = {}) {
  const {
    raceData,
    classData,
    backgroundData,
    classLevel = character.level || 1
  } = options;

  // Import bonus engine functions
  const { safeImport } = await import('../utils/resourceLoader.js');
  const { applyAllCharacterBonuses } = await safeImport('../utils/bonusEngine.js');

  try {
    const result = applyAllCharacterBonuses(character, {
      raceData,
      classData,
      backgroundData,
      classLevel
    });

    // Update character metadata
    if (raceData) {
      character.race = raceData.name;
    }
    if (classData) {
      character.class = classData.name;
    }
    if (backgroundData) {
      character.background.name = backgroundData.name;
    }

    // Update timestamp
    character.updatedAt = Date.now();

    return result;
  } catch (error) {
    console.error('Error applying character source bonuses:', error);
    return {
      applied: [],
      requiresChoice: [],
      errors: [`Failed to apply bonuses: ${error.message}`],
      sources: []
    };
  }
}

/**
 * Updates character level and recalculates all level-dependent bonuses
 *
 * @param {Object} character - Character object
 * @param {number} newLevel - New character level
 * @param {Object} classData - Class compendium data for bonus recalculation
 * @returns {Promise<Object>} Result of bonus application
 */
export async function updateCharacterLevel(character, newLevel, classData = null) {
  const oldLevel = character.level;
  character.level = newLevel;

  // Update level-dependent stats
  character.calculatedStats.proficiencyBonus = Math.floor((newLevel - 1) / 4) + 2;

  // Recalculate class bonuses if class data provided
  if (classData) {
    const { safeImport } = await import('../utils/resourceLoader.js');
    const { applyAllCharacterBonuses } = await safeImport('../utils/bonusEngine.js');

    // Remove old class bonuses
    const { removeBonusSource } = await safeImport('../utils/bonusEngine.js');
    removeBonusSource(character, character.class, 'class');

    // Apply new class bonuses at new level
    const result = applyAllCharacterBonuses(character, {
      classData,
      classLevel: newLevel
    });

    character.updatedAt = Date.now();
    return result;
  }

  // Basic level update without class data
  character.updatedAt = Date.now();
  return {
    applied: [],
    requiresChoice: [],
    errors: [],
    sources: [{ type: 'level', name: `Level ${newLevel}`, count: 0 }]
  };
}

/**
 * Creates a character with automatic bonus application
 * Enhanced version of createPlayerCharacter that applies compendium bonuses
 *
 * @param {Object} options - Character creation options
 * @param {string} options.name - Character name
 * @param {string} options.race - Character race name
 * @param {string} options.characterClass - Character class name
 * @param {number} options.level - Character level
 * @param {string} options.background - Background name
 * @param {Object} options.raceData - Race compendium data
 * @param {Object} options.classData - Class compendium data
 * @param {Object} options.backgroundData - Background compendium data
 * @param {Object} options.abilityScores - Custom ability scores
 * @returns {Promise<Object>} Character with applied bonuses
 */
export async function createPlayerCharacterWithBonuses(options = {}) {
  // Create base character first
  const character = createPlayerCharacter({
    name: options.name,
    race: options.race,
    characterClass: options.characterClass,
    level: options.level,
    abilityScores: options.abilityScores
  });

  // Apply compendium bonuses if data provided
  if (options.raceData || options.classData || options.backgroundData) {
    const result = await applyCharacterSourceBonuses(character, {
      raceData: options.raceData,
      classData: options.classData,
      backgroundData: options.backgroundData,
      classLevel: options.level
    });

    // Return character with bonus application result
    return {
      character,
      bonusResult: result
    };
  }

  return {
    character,
    bonusResult: {
      applied: [],
      requiresChoice: [],
      errors: [],
      sources: []
    }
  };
}

/**
 * Gets a comprehensive summary of all bonuses affecting a character
 * Useful for debugging and UI display
 *
 * @param {Object} character - Character object
 * @returns {Promise<Object>} Detailed bonus summary
 */
export async function getBonusBreakdown(character) {
  const { safeImport } = await import('../utils/resourceLoader.js');
  const { getCharacterBonusSummary } = await safeImport('../utils/bonusEngine.js');

  const summary = getCharacterBonusSummary(character);

  // Add calculated totals
  const calculatedTotals = {
    abilityScores: {},
    skills: {},
    saves: {},
    ac: character.calculatedStats?.ac || 10,
    initiative: character.calculatedStats?.initiative || 0,
    proficiencyBonus: character.calculatedStats?.proficiencyBonus || 2,
    spellSaveDC: character.calculatedStats?.spellSaveDC || 8,
    spellAttackBonus: character.calculatedStats?.spellAttackBonus || 0,
    passivePerception: character.calculatedStats?.passivePerception || 10
  };

  // Calculate ability score totals
  if (character.abilityScores) {
    for (const [ability, data] of Object.entries(character.abilityScores)) {
      const base = data.base || 10;
      const bonus = data.bonus || 0;
      const total = base + bonus;
      const modifier = Math.floor((total - 10) / 2);

      calculatedTotals.abilityScores[ability] = {
        base,
        bonus,
        total,
        modifier,
        sources: summary.bySource ? Object.keys(summary.bySource).filter(source =>
          summary.bySource[source].some(b => b.type === 'abilityScores' && b.subtype === ability.substring(0, 3))
        ) : []
      };
    }
  }

  // Calculate skill totals
  if (character.skills) {
    for (const [skill, data] of Object.entries(character.skills)) {
      const abilityMod = calculatedTotals.abilityScores[data.ability]?.modifier || 0;
      const profBonus = data.proficient ? calculatedTotals.proficiencyBonus : 0;
      const expertiseBonus = data.expertise ? calculatedTotals.proficiencyBonus : 0;
      const miscBonus = data.bonus || 0;
      const total = abilityMod + profBonus + expertiseBonus + miscBonus;

      calculatedTotals.skills[skill] = {
        ability: data.ability,
        abilityMod,
        proficient: data.proficient,
        expertise: data.expertise,
        profBonus,
        expertiseBonus,
        miscBonus,
        total,
        sources: summary.bySource ? Object.keys(summary.bySource).filter(source =>
          summary.bySource[source].some(b => b.type === 'skills' && b.subtype === skill)
        ) : []
      };
    }
  }

  return {
    summary,
    calculatedTotals,
    characterSources: {
      race: character.race,
      class: character.class,
      background: character.background?.name,
      level: character.level
    }
  };
}
