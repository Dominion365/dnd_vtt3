/**
 * BonusTracker Class
 * 
 * Manages bonus sources for character stats
 * Provides methods to track, retrieve, and calculate bonuses
 * 
 * Phase 2: Automated Calculation Engine Implementation
 */

export class BonusTracker {
  constructor(character) {
    this.character = character;
    
    // Ensure bonusSources structure exists
    if (!this.character.bonusSources) {
      this.character.bonusSources = {
        abilityScores: { str: [], dex: [], con: [], int: [], wis: [], cha: [] },
        skills: {},
        proficiencies: { armor: [], weapons: [], tools: [], saves: [] },
        ac: [],
        saves: { str: [], dex: [], con: [], int: [], wis: [], cha: [] },
        speed: { walk: [], fly: [], swim: [], climb: [] },
        languages: [],
        traits: []
      };
    }
  }

  /**
   * Add a bonus and track its source
   * @param {Object} bonus - Bonus object with type, subtype, value, source, sourceType
   */
  addBonus(bonus) {
    if (!bonus || !bonus.type || !bonus.source) {
      console.warn('[BonusTracker] Invalid bonus object:', bonus);
      return;
    }

    const bonusRecord = {
      source: bonus.source,
      value: bonus.value,
      sourceType: bonus.sourceType,
      timestamp: Date.now()
    };

    // Map short ability names to full names
    const abilityMap = {
      str: 'strength',
      dex: 'dexterity',
      con: 'constitution',
      int: 'intelligence',
      wis: 'wisdom',
      cha: 'charisma'
    };

    switch (bonus.type) {
      case 'ability':
        const abilityName = abilityMap[bonus.subtype] || bonus.subtype;
        const shortName = Object.keys(abilityMap).find(key => abilityMap[key] === abilityName) || bonus.subtype;
        
        if (!this.character.bonusSources.abilityScores[shortName]) {
          this.character.bonusSources.abilityScores[shortName] = [];
        }
        this.character.bonusSources.abilityScores[shortName].push(bonusRecord);
        break;

      case 'skill':
        if (!this.character.bonusSources.skills[bonus.subtype]) {
          this.character.bonusSources.skills[bonus.subtype] = [];
        }
        this.character.bonusSources.skills[bonus.subtype].push(bonusRecord);
        break;

      case 'proficiency':
        if (bonus.subtype === 'armor') {
          this.character.bonusSources.proficiencies.armor.push(bonusRecord);
        } else if (bonus.subtype === 'weapon') {
          this.character.bonusSources.proficiencies.weapons.push(bonusRecord);
        } else if (bonus.subtype === 'tool') {
          this.character.bonusSources.proficiencies.tools.push(bonusRecord);
        } else if (bonus.subtype === 'save') {
          this.character.bonusSources.proficiencies.saves.push(bonusRecord);
        }
        break;

      case 'speed':
        if (!this.character.bonusSources.speed[bonus.subtype]) {
          this.character.bonusSources.speed[bonus.subtype] = [];
        }
        this.character.bonusSources.speed[bonus.subtype].push(bonusRecord);
        break;

      case 'language':
        this.character.bonusSources.languages.push(bonusRecord);
        break;

      case 'trait':
        this.character.bonusSources.traits.push(bonusRecord);
        break;

      default:
        if (!this.character.bonusSources[bonus.type]) {
          this.character.bonusSources[bonus.type] = [];
        }
        if (Array.isArray(this.character.bonusSources[bonus.type])) {
          this.character.bonusSources[bonus.type].push(bonusRecord);
        }
        break;
    }
  }

  /**
   * Get all bonuses for a specific stat
   * @param {string} statType - Type of stat ('abilityScores', 'skills', etc.)
   * @param {string} statName - Name of the specific stat
   * @returns {Array} Array of bonus objects
   */
  getBonusesForStat(statType, statName) {
    switch (statType) {
      case 'abilityScores':
        return this.character.bonusSources.abilityScores?.[statName] || [];
      
      case 'skills':
        return this.character.bonusSources.skills?.[statName] || [];
      
      case 'saves':
        return this.character.bonusSources.saves?.[statName] || [];
      
      case 'speed':
        return this.character.bonusSources.speed?.[statName] || [];
      
      case 'ac':
        return this.character.bonusSources.ac || [];
      
      case 'languages':
        return this.character.bonusSources.languages || [];
      
      case 'traits':
        return this.character.bonusSources.traits || [];
      
      case 'proficiencies':
        return this.character.bonusSources.proficiencies?.[statName] || [];
      
      default:
        return this.character.bonusSources[statType] || [];
    }
  }

  /**
   * Calculate total bonus from all sources
   * @param {string} statType - Type of stat
   * @param {string} statName - Name of the specific stat
   * @returns {number} Total bonus value
   */
  calculateTotalBonus(statType, statName) {
    const bonuses = this.getBonusesForStat(statType, statName);
    return bonuses.reduce((sum, bonus) => sum + (bonus.value || 0), 0);
  }

  /**
   * Get human-readable breakdown of bonuses
   * @param {string} statType - Type of stat
   * @param {string} statName - Name of the specific stat
   * @returns {Object} Breakdown with base, bonuses array, and total
   */
  getBreakdown(statType, statName) {
    const bonuses = this.getBonusesForStat(statType, statName);
    const total = this.calculateTotalBonus(statType, statName);

    return {
      bonuses: bonuses.map(b => ({
        source: b.source,
        value: b.value,
        sourceType: b.sourceType
      })),
      total,
      count: bonuses.length
    };
  }

  /**
   * Remove all bonuses from a specific source
   * @param {string} sourceName - Name of the source to remove
   * @param {string} sourceType - Type of source ('race', 'feat', etc.)
   */
  removeSource(sourceName, sourceType) {
    const removeFromArray = (arr) => {
      if (!Array.isArray(arr)) return arr;
      return arr.filter(bonus => 
        !(bonus.source === sourceName && bonus.sourceType === sourceType)
      );
    };

    const removeFromObject = (obj) => {
      if (!obj || typeof obj !== 'object') return obj;
      const result = {};
      for (const [key, value] of Object.entries(obj)) {
        if (Array.isArray(value)) {
          result[key] = removeFromArray(value);
        } else if (typeof value === 'object') {
          result[key] = removeFromObject(value);
        } else {
          result[key] = value;
        }
      }
      return result;
    };

    this.character.bonusSources = removeFromObject(this.character.bonusSources);
  }

  /**
   * Clear all bonuses for a specific stat
   * @param {string} statType - Type of stat
   * @param {string} statName - Name of the specific stat
   */
  clearStat(statType, statName) {
    switch (statType) {
      case 'abilityScores':
        if (this.character.bonusSources.abilityScores[statName]) {
          this.character.bonusSources.abilityScores[statName] = [];
        }
        break;
      
      case 'skills':
        if (this.character.bonusSources.skills[statName]) {
          this.character.bonusSources.skills[statName] = [];
        }
        break;
      
      case 'saves':
        if (this.character.bonusSources.saves[statName]) {
          this.character.bonusSources.saves[statName] = [];
        }
        break;
      
      case 'speed':
        if (this.character.bonusSources.speed[statName]) {
          this.character.bonusSources.speed[statName] = [];
        }
        break;
      
      case 'ac':
        this.character.bonusSources.ac = [];
        break;
      
      default:
        if (this.character.bonusSources[statType]) {
          this.character.bonusSources[statType] = [];
        }
        break;
    }
  }

  /**
   * Get all sources providing bonuses to the character
   * @returns {Array} Array of unique source names
   */
  getAllSources() {
    const sources = new Set();

    const collectSources = (obj) => {
      if (Array.isArray(obj)) {
        obj.forEach(bonus => {
          if (bonus.source) sources.add(bonus.source);
        });
      } else if (obj && typeof obj === 'object') {
        Object.values(obj).forEach(value => collectSources(value));
      }
    };

    collectSources(this.character.bonusSources);
    return Array.from(sources);
  }

  /**
   * Automatically updates and recalculates all bonuses for a character
   * This is the main integration point with the enhanced bonus system
   *
   * @param {Object} character - Character object to update
   * @param {Object} options - Options for bonus update
   * @returns {Object} Result of bonus update
   */
  async updateAllBonuses(options = {}) {
    const {
      raceData,
      classData,
      backgroundData,
      classLevel = this.character.level || 1,
      forceUpdate = false
    } = options;

    // Import bonus engine functions
    const { safeImport } = await import('../utils/resourceLoader.js');
    const { applyAllCharacterBonuses, getCharacterBonusSummary } = await safeImport('../utils/bonusEngine.js');

    try {
      // Check if update is needed
      const currentSources = this.getAllSources();
      const needsUpdate = forceUpdate ||
        !currentSources.includes(raceData?.name) ||
        !currentSources.includes(classData?.name) ||
        !currentSources.includes(backgroundData?.name);

      if (!needsUpdate && !forceUpdate) {
        return {
          updated: false,
          reason: 'No changes detected',
          summary: getCharacterBonusSummary(this.character)
        };
      }

      // Apply all character bonuses
      const result = applyAllCharacterBonuses(this.character, {
        raceData,
        classData,
        backgroundData,
        classLevel
      });

      // Update character metadata
      if (raceData) {
        this.character.race = raceData.name;
      }
      if (classData) {
        this.character.class = classData.name;
      }
      if (backgroundData) {
        this.character.background.name = backgroundData.name;
      }

      this.character.updatedAt = Date.now();

      return {
        updated: true,
        result,
        summary: getCharacterBonusSummary(this.character)
      };

    } catch (error) {
      console.error('Error updating character bonuses:', error);
      return {
        updated: false,
        error: error.message,
        summary: getCharacterBonusSummary(this.character)
      };
    }
  }

  /**
   * Gets a detailed breakdown of bonuses for a specific stat
   * Enhanced version that includes source details and calculations
   *
   * @param {string} statType - Type of stat ('abilityScores', 'skills', etc.)
   * @param {string} statName - Name of the specific stat
   * @returns {Object} Detailed breakdown with sources and calculations
   */
  getDetailedBreakdown(statType, statName) {
    const bonuses = this.getBonusesForStat(statType, statName);
    const total = this.calculateTotalBonus(statType, statName);

    // Get source details
    const sourceDetails = {};
    bonuses.forEach(bonus => {
      if (!sourceDetails[bonus.source]) {
        sourceDetails[bonus.source] = {
          sourceType: bonus.sourceType,
          value: 0,
          count: 0
        };
      }
      sourceDetails[bonus.source].value += bonus.value || 0;
      sourceDetails[bonus.source].count++;
    });

    // Calculate base value for stats that have them
    let baseValue = 0;
    if (statType === 'abilityScores' && this.character.abilityScores?.[statName]) {
      baseValue = this.character.abilityScores[statName].base || 10;
    }

    return {
      baseValue,
      bonuses: bonuses.map(b => ({
        source: b.source,
        sourceType: b.sourceType,
        value: b.value,
        timestamp: b.timestamp
      })),
      sourceDetails,
      total,
      count: bonuses.length,
      calculation: this.getCalculationBreakdown(statType, statName, baseValue, total)
    };
  }

  /**
   * Gets the calculation breakdown for a stat
   * Shows how the final value is calculated
   *
   * @param {string} statType - Type of stat
   * @param {string} statName - Name of stat
   * @param {number} baseValue - Base value of stat
   * @param {number} totalBonus - Total bonus value
   * @returns {Object} Calculation breakdown
   */
  getCalculationBreakdown(statType, statName, baseValue, totalBonus) {
    switch (statType) {
      case 'abilityScores':
        return {
          formula: `${baseValue} + ${totalBonus} = ${baseValue + totalBonus}`,
          modifier: Math.floor((baseValue + totalBonus - 10) / 2),
          description: `${statName} score with bonuses`
        };

      case 'skills':
        const skill = this.character.skills?.[statName];
        if (skill) {
          const abilityMod = Math.floor((baseValue - 10) / 2);
          const profBonus = skill.proficient ? Math.floor((this.character.level - 1) / 4) + 2 : 0;
          const expertiseBonus = skill.expertise ? Math.floor((this.character.level - 1) / 4) + 2 : 0;
          const miscBonus = skill.bonus || 0;
          const total = abilityMod + profBonus + expertiseBonus + miscBonus;
          
          return {
            formula: `${abilityMod} + ${profBonus} + ${expertiseBonus} + ${miscBonus} = ${total}`,
            abilityMod,
            profBonus,
            expertiseBonus,
            miscBonus,
            total,
            description: `${statName} skill modifier`
          };
        }
        break;

      case 'saves':
        const saveData = this.character.savingThrows?.[statName];
        if (saveData) {
          const abilityMod = Math.floor((baseValue - 10) / 2);
          const profBonus = saveData.proficient ? Math.floor((this.character.level - 1) / 4) + 2 : 0;
          const miscBonus = saveData.bonus || 0;
          const total = abilityMod + profBonus + miscBonus;
          
          return {
            formula: `${abilityMod} + ${profBonus} + ${miscBonus} = ${total}`,
            abilityMod,
            profBonus,
            miscBonus,
            total,
            description: `${statName} saving throw`
          };
        }
        break;

      default:
        return {
          formula: `${baseValue} + ${totalBonus} = ${baseValue + totalBonus}`,
          description: `${statType} ${statName}`
        };
    }

    return {
      formula: `${baseValue} + ${totalBonus} = ${baseValue + totalBonus}`,
      description: `${statType} ${statName}`
    };
  }

  /**
   * Validates bonus consistency and detects conflicts
   *
   * @returns {Object} Validation result with any conflicts found
   */
  validateBonusConsistency() {
    const issues = [];
    const warnings = [];

    // Check for duplicate non-stackable bonuses
    const nonStackableTypes = ['proficiency', 'language'];
    
    nonStackableTypes.forEach(type => {
      const typeBonuses = this.getBonusesForStat(type);
      const grouped = {};
      
      typeBonuses.forEach(bonus => {
        const key = `${bonus.subtype}`;
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key].push(bonus);
      });

      Object.entries(grouped).forEach(([subtype, bonuses]) => {
        if (bonuses.length > 1) {
          const sources = bonuses.map(b => b.source);
          warnings.push({
            type: 'duplicate_non_stackable',
            statType: type,
            subtype,
            sources,
            message: `Multiple non-stackable ${type} bonuses for ${subtype}`
          });
        }
      });
    });

    // Check for missing required data structures
    if (!this.character.abilityScores) {
      issues.push({
        type: 'missing_structure',
        message: 'Character missing abilityScores structure'
      });
    }

    if (!this.character.skills) {
      issues.push({
        type: 'missing_structure',
        message: 'Character missing skills structure'
      });
    }

    return {
      valid: issues.length === 0,
      issues,
      warnings,
      totalBonuses: this.getAllSources().length
    };
  }
}