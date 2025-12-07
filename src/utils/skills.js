/**
 * D&D 5e Skills System
 * Maps skills to their governing ability scores
 */

export const SKILLS = [
  { name: 'Acrobatics', ability: 'dex' },
  { name: 'Animal Handling', ability: 'wis' },
  { name: 'Arcana', ability: 'int' },
  { name: 'Athletics', ability: 'str' },
  { name: 'Deception', ability: 'cha' },
  { name: 'History', ability: 'int' },
  { name: 'Insight', ability: 'wis' },
  { name: 'Intimidation', ability: 'cha' },
  { name: 'Investigation', ability: 'int' },
  { name: 'Medicine', ability: 'wis' },
  { name: 'Nature', ability: 'int' },
  { name: 'Perception', ability: 'wis' },
  { name: 'Performance', ability: 'cha' },
  { name: 'Persuasion', ability: 'cha' },
  { name: 'Religion', ability: 'int' },
  { name: 'Sleight of Hand', ability: 'dex' },
  { name: 'Stealth', ability: 'dex' },
  { name: 'Survival', ability: 'wis' }
];

/**
 * Calculate ability modifier from ability score
 * @param {number} score - Ability score (1-30)
 * @returns {number} Modifier
 */
export function calculateModifier(score) {
  return Math.floor((score - 10) / 2);
}

/**
 * Get proficiency bonus based on CR/level
 * @param {number} cr - Challenge Rating or character level
 * @returns {number} Proficiency bonus
 */
export function getProficiencyBonus(cr) {
  if (cr < 0) cr = 0;
  if (cr >= 29) return 9;
  if (cr >= 25) return 8;
  if (cr >= 21) return 7;
  if (cr >= 17) return 6;
  if (cr >= 13) return 5;
  if (cr >= 9) return 4;
  if (cr >= 5) return 3;
  return 2;
}

/**
 * Check if creature has proficiency in a skill
 * @param {string} skillName - Name of the skill
 * @param {object} template - Creature template data
 * @returns {boolean} True if proficient
 */
export function hasSkillProficiency(skillName, template) {
  if (!template.skills) return false;
  
  // 5etools format: skills object with skill names as keys
  const normalizedSkillName = skillName.toLowerCase().replace(/\s+/g, '');
  const templateSkills = Object.keys(template.skills).map(s => 
    s.toLowerCase().replace(/\s+/g, '')
  );
  
  return templateSkills.includes(normalizedSkillName);
}

/**
 * Calculate skill bonus for a creature
 * @param {object} skill - Skill object with name and ability
 * @param {object} template - Creature template data
 * @param {object} instance - Creature instance (for overrides)
 * @returns {number} Total skill bonus
 */
export function calculateSkillBonus(skill, template, instance = null) {
  const abilityScore = template[skill.ability] || 10;
  const abilityMod = calculateModifier(abilityScore);
  
  // Check if creature has explicit skill bonus (5etools format)
  if (template.skills && template.skills[skill.name.toLowerCase()]) {
    // Use the explicit bonus from the template
    return template.skills[skill.name.toLowerCase()];
  }
  
  // Otherwise calculate: ability mod + (proficiency if proficient)
  const isProficient = hasSkillProficiency(skill.name, template);
  if (isProficient) {
    const profBonus = getProficiencyBonus(template.cr || 0);
    return abilityMod + profBonus;
  }
  
  return abilityMod;
}

/**
 * Check if creature has proficiency in a saving throw
 * @param {string} ability - Ability name (str, dex, con, int, wis, cha)
 * @param {object} template - Creature template data
 * @returns {boolean} True if proficient
 */
export function hasSaveProficiency(ability, template) {
  if (!template.saves) return false;
  
  // 5etools format: saves object with ability names as keys
  return ability in template.saves;
}

/**
 * Calculate saving throw bonus for an ability
 * @param {string} ability - Ability name (str, dex, con, int, wis, cha)
 * @param {object} template - Creature template data
 * @returns {number} Total save bonus
 */
export function calculateSaveBonus(ability, template) {
  const abilityScore = template[ability] || 10;
  const abilityMod = calculateModifier(abilityScore);
  
  // Check if creature has explicit save bonus (5etools format)
  if (template.saves && template.saves[ability]) {
    // Use the explicit bonus from the template
    return template.saves[ability];
  }
  
  // Otherwise just use ability modifier
  return abilityMod;
}

/**
 * Format modifier with + or - prefix
 * @param {number} modifier - Modifier value
 * @returns {string} Formatted modifier (e.g., "+3" or "-1")
 */
export function formatModifier(modifier) {
  if (modifier >= 0) return `+${modifier}`;
  return `${modifier}`;
}