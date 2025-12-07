import { loadAllMonsters, getMonster } from '../../utils/monsterDataLoader';
import { parse5eToolsMonster } from '../../utils/monsterDataParser';
import { getTokenImagePath } from '../../utils/monsterImageUtils';
import { getNextEncounter, getEnemySpawnData } from './GauntletEncounters';
import { getEnemySpawnPosition } from './GauntletArenas';

// --- Configuration ---

// XP Thresholds per Character Level (DMG p. 82)
// [Easy, Medium, Hard, Deadly]
const XP_THRESHOLDS = {
    1: [25, 50, 75, 100],
    2: [50, 100, 150, 200],
    3: [75, 150, 225, 400],
    4: [125, 250, 375, 500],
    5: [250, 500, 750, 1100],
    6: [300, 600, 900, 1400],
    7: [350, 750, 1100, 1700],
    8: [450, 900, 1400, 2100],
    9: [550, 1100, 1600, 2400],
    10: [600, 1200, 1900, 2800],
    // ... extrapolate if needed
};

// Multipliers for number of monsters (DMG p. 82)
const ENCOUNTER_MULTIPLIERS = {
    1: 1.0,
    2: 1.5,
    3: 2.0, // 3-6
    7: 2.5, // 7-10
    11: 3.0, // 11-14
    15: 4.0 // 15+
};

const getMultiplier = (count) => {
    if (count <= 1) return 1.0;
    if (count === 2) return 1.5;
    if (count <= 6) return 2.0;
    if (count <= 10) return 2.5;
    if (count <= 14) return 3.0;
    return 4.0;
};

// Themes definition
const THEMES = {
    SPIDERS: {
        id: 'spiders',
        name: 'The Chitinous Horde',
        types: ['beast', 'monstrosity'],
        keywords: ['spider', 'ettercap', 'drider', 'choldrith'],
        sources: ['MM', 'VGM', 'MTF', 'XPHB']
    },
    DROW: {
        id: 'drow',
        name: 'Drow War Party',
        types: ['humanoid'],
        keywords: ['drow', 'elf'],
        sources: ['MM', 'VGM', 'MTF', 'XPHB']
    },
    UNDERDARK: {
        id: 'underdark',
        name: 'Horrors of the Deep',
        types: ['aberration', 'monstrosity'],
        keywords: ['hook horror', 'umber hulk', 'roper', 'grell', 'troglodyte', 'grimlock'],
        sources: ['MM', 'VGM', 'XPHB']
    },
    UNDEAD: {
        id: 'undead',
        name: 'The Risen Dead',
        types: ['undead'],
        keywords: ['zombie', 'skeleton', 'wight', 'ghoul'],
        sources: ['MM', 'XPHB']
    },
    DEMONS: {
        id: 'demons',
        name: 'Abyssal Incursion',
        types: ['fiend'],
        keywords: ['demon', 'dretch', 'manes', 'quasit', 'vrock'],
        sources: ['MM', 'VGM', 'MTF', 'XPHB']
    }
};

// --- Helper Functions ---

const getXPThreshold = (level, difficulty = 'Medium') => {
    const thresholds = XP_THRESHOLDS[level] || XP_THRESHOLDS[10];
    switch (difficulty) {
        case 'Easy': return thresholds[0];
        case 'Medium': return thresholds[1];
        case 'Hard': return thresholds[2];
        case 'Deadly': return thresholds[3];
        default: return thresholds[1];
    }
};

const calculatePartyBudget = (partyLevel, partySize, difficulty) => {
    const perChar = getXPThreshold(partyLevel, difficulty);
    return perChar * partySize;
};

// Convert CR to XP
const CR_TO_XP = {
    "0": 10, "1/8": 25, "1/4": 50, "1/2": 100,
    "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800,
    "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900
};

const getXPFromCR = (cr) => {
    if (typeof cr === 'number') {
        if (cr < 1 && cr > 0) {
            if (cr === 0.125) return 25;
            if (cr === 0.25) return 50;
            if (cr === 0.5) return 100;
        }
        // approximate for integers if not in map
        const key = String(cr);
        if (CR_TO_XP[key]) return CR_TO_XP[key];
    }
    // Fallback or string handling
    const key = String(cr);
    return CR_TO_XP[key] || 0;
};

// Helper to safely parse CR string or number
const parseCR = (crValue) => {
    if (typeof crValue === 'number') return crValue;
    if (!crValue) return 0;

    // Handle object format: { cr: "1/2" }
    if (typeof crValue === 'object' && crValue.cr !== undefined) {
      crValue = crValue.cr;
    }

    // Handle string fractions
    if (typeof crValue === 'string') {
      if (crValue === '0') return 0;
      if (crValue.includes('/')) {
        const [num, denom] = crValue.split('/').map(Number);
        return num / denom;
      }
      return parseFloat(crValue) || 0;
    }

    return 0;
};


// --- Generator Logic ---

export const generateTheme = () => {
    const themeKeys = Object.keys(THEMES);
    const randomThemeKey = themeKeys[Math.floor(Math.random() * themeKeys.length)];
    return THEMES[randomThemeKey];
};

export const generateWave = async (waveNumber, partyLevel = 3, partySize = 4, modifiers = [], forcedTheme = null) => {
    // 1. Determine Difficulty & Budget
    // Waves 1-3: Medium to Hard
    // Waves 4-6: Hard to Deadly
    // Waves 7+: Deadly+

    let difficulty = 'Medium';
    if (waveNumber > 3) difficulty = 'Hard';
    if (waveNumber > 6) difficulty = 'Deadly';

    // Modifier adjustments
    if (modifiers.includes('mod_extra_enemy')) {
        // Just boost budget
        difficulty = difficulty === 'Medium' ? 'Hard' : 'Deadly';
    }

    // Elite Modifier Check
    const isElite = modifiers.includes('mod_elite');

    let budget = calculatePartyBudget(partyLevel, partySize, difficulty);

    // Scale budget linearly for high waves
    if (waveNumber > 10) {
        budget = budget * (1 + ((waveNumber - 10) * 0.1));
    }

    console.log(`[BattleGenerator] Generating Wave ${waveNumber} (Level ${partyLevel}, ${difficulty}). Budget: ${budget} XP`);

    // 2. Select Theme
    // Use forced theme if provided, otherwise pick random
    const theme = forcedTheme || generateTheme();

    console.log(`[BattleGenerator] Theme: ${theme.name}`);

    // 3. Load Monsters
    // We need to load all monsters to filter.
    // Optimization: Cache this or preload? For now, we load all.
    const allMonsters = await loadAllMonsters();

    // 4. Filter by Theme & CR
    const validMonsters = allMonsters.filter(m => {
        // CR Filter: Don't spawn things way too strong for the party level
        // Max CR = Party Level + 2 (for boss)
        const numericCR = parseCR(m.cr);

        if (numericCR > partyLevel + 2) return false;

        // Theme Filter
        const nameLower = m.name.toLowerCase();
        const typeLower = (typeof m.type === 'string' ? m.type : m.type.type).toLowerCase();

        // Check keywords
        const matchesKeyword = theme.keywords.some(k => nameLower.includes(k));
        const matchesType = theme.types.some(t => typeLower.includes(t));

        return matchesKeyword || matchesType;
    });

    if (validMonsters.length === 0) {
        console.error("[BattleGenerator] No valid monsters found for theme!", theme);
        // Fallback to generic simple monsters?
        return { enemies: [], themeName: theme.name };
    }

    // 5. Select Monsters to fill Budget
    const selectedEnemies = [];
    let currentXP = 0;

    // Strategy:
    // - Pick 1 "Leader" (Higher CR)
    // - Fill rest with "Minions" (Lower CR)

    // Sort by CR desc
    validMonsters.sort((a, b) => {
         const numA = parseCR(a.cr);
         const numB = parseCR(b.cr);
         return numB - numA;
    });

    // Try to find a leader (CR approx equal to Party Level or slightly less)
    const leaderCandidates = validMonsters.filter(m => {
        const num = parseCR(m.cr);
        return num <= partyLevel && num >= partyLevel - 2;
    });

    if (leaderCandidates.length > 0) {
        const leader = leaderCandidates[Math.floor(Math.random() * leaderCandidates.length)];
        const xp = getXPFromCR(leader.cr);

        // Add Leader
        const leaderTemplate = parse5eToolsMonster(leader);
        const leaderInstance = createGameEntity(leaderTemplate, 0, isElite); // 0 = index
        selectedEnemies.push(leaderInstance);
        currentXP += xp;
    }

    // Fill with minions
    let attempts = 0;
    while (currentXP * getMultiplier(selectedEnemies.length + 1) < budget && attempts < 50) {
        attempts++;

        // Calculate remaining budget considering multiplier
        // This is tricky because adding a monster increases multiplier for ALL.
        // Simplified: Just add until we overshoot raw XP too much or hit count limit.

        if (selectedEnemies.length >= 8) break; // Hard cap on count for performance

        // Pick a minion (CR < Party Level - 1)
        const minionCandidates = validMonsters.filter(m => {
            const num = parseCR(m.cr);
            return num <= Math.max(0.125, partyLevel - 2);
        });

        if (minionCandidates.length === 0) break;

        const minion = minionCandidates[Math.floor(Math.random() * minionCandidates.length)];
        const xp = getXPFromCR(minion.cr);

        // Check if adding this exceeds budget significantly
        if (currentXP + xp > budget * 1.2) continue; // Allow small overshoot

        const minionTemplate = parse5eToolsMonster(minion);
        const minionInstance = createGameEntity(minionTemplate, selectedEnemies.length, isElite);
        selectedEnemies.push(minionInstance);
        currentXP += xp;
    }

    return {
        enemies: selectedEnemies,
        themeName: theme.name
    };
};

// Helper to convert parsed template to GameContext enemy object
const createGameEntity = (template, index, isElite = false) => {
    // Determine spawn position (simple logic for now)
    // Center is 8,8 approx. Scatter around.
    const offsetX = (index % 3) * 2;
    const offsetY = Math.floor(index / 3) * 2;

    // Random side?
    // Let's spawn them on the right side mostly
    const spawnX = 12 + Math.floor(Math.random() * 4);
    const spawnY = 4 + Math.floor(Math.random() * 8);

    // Get Image
    // Use token if available, else generic
    // The parser returns template.fluff which might have images?
    // No, parser doesn't resolve images fully to paths yet.
    // We construct path assuming standard structure or use `template.source`.

    // We can try to construct the path based on name/source
    // /assets/monsters/tokens/Source/Name.png - This structure is not guaranteed.
    // The file listing showed /assets/monsters/tokens/Beasts/Boar.png
    // It seems tokens are organized by Type? Or just flat in some cases?
    // Memory says: `public/assets/monsters/images/` and `public/assets/monsters/tokens`

    // For now, use a placeholder or try to guess.
    // The GauntletManager used `/assets/monsters/tokens/Beasts/Boar.png`

    // Use getTokenImagePath from monsterImageUtils to resolve the token path
    const imagePath = getTokenImagePath(template.name, template.source);

    // Fallback if null (though getTokenImagePath returns a path string even if file doesn't exist, it handles normalization)
    // If we want to be safe against non-existent files, we might need to check "imageExists" but that is async.
    // For now, let's trust the util to generate the standard path.
    const finalImagePath = imagePath || `/assets/monsters/tokens/${template.name}.png`;

    // Apply Elite Modifiers
    const maxHp = isElite ? Math.floor(template.hp.average * 1.2) : template.hp.average;
    const ac = isElite ? template.ac.value + 1 : template.ac.value;
    const name = isElite ? `Elite ${template.name}` : template.name;

    return {
        id: `enemy-${template.id}-${Date.now()}-${index}`,
        name: name,
        hp: maxHp,
        maxHp: maxHp,
        ac: ac,
        gridX: spawnX,
        gridY: spawnY,
        isPlayer: false,
        image: finalImagePath,
        templateId: template.id,
        cr: template.cr,
        xp: getXPFromCR(template.cr)
    };
};

/**
 * Generate a wave using pre-defined curated encounters
 * @param {number} waveNumber - Wave number (1-10+)
 * @param {Array} modifiers - Active modifiers
 * @returns {Promise<Object>} Battle data with enemies and arena
 */
export const generateCuratedWave = async (waveNumber, modifiers = []) => {
    // Get the pre-defined encounter for this wave
    const encounter = getNextEncounter(waveNumber);
    
    if (!encounter) {
        console.error(`[BattleGenerator] No encounter found for wave ${waveNumber}`);
        return { enemies: [], themeName: 'Unknown', arena: null, encounter: null };
    }

    console.log(`[BattleGenerator] Loading curated encounter: "${encounter.name}" (Wave ${waveNumber})`);

    // Get spawn data for all enemies in the encounter
    const enemySpawnData = getEnemySpawnData(encounter);
    const arena = encounter.arena;

    // Check for Elite modifier
    const isElite = modifiers.includes('mod_elite');

    // Load and create enemy entities
    const selectedEnemies = [];

    for (const spawnInfo of enemySpawnData) {
        try {
            // Load the monster data
            const monsterData = await getMonster(spawnInfo.name, [spawnInfo.source, 'MM', 'MPMM']);
            
            if (!monsterData) {
                console.warn(`[BattleGenerator] Monster "${spawnInfo.name}" not found in source "${spawnInfo.source}"`);
                continue;
            }

            // Parse the monster template
            const template = parse5eToolsMonster(monsterData);

            // Get spawn position based on arena and spawn zone
            const spawnPos = getEnemySpawnPosition(arena, spawnInfo.index, spawnInfo.spawnZone);

            // Create the game entity
            const enemy = createGameEntityFromTemplate(
                template,
                spawnInfo.index,
                isElite,
                spawnPos,
                spawnInfo.role
            );

            selectedEnemies.push(enemy);
        } catch (error) {
            console.error(`[BattleGenerator] Error loading monster "${spawnInfo.name}":`, error);
        }
    }

    return {
        enemies: selectedEnemies,
        themeName: encounter.name,
        arena: arena,
        encounter: encounter,
        announcerLine: encounter.announcerLine,
        specialRules: encounter.specialRules,
        rewards: encounter.rewards,
    };
};

/**
 * Create a game entity from a parsed template with custom spawn position
 * @param {Object} template - Parsed monster template
 * @param {number} index - Enemy index
 * @param {boolean} isElite - Whether to apply elite modifications
 * @param {Object} spawnPos - Spawn position {x, y}
 * @param {string} role - Enemy role (boss, leader, soldier, minion)
 * @returns {Object} Game entity
 */
const createGameEntityFromTemplate = (template, index, isElite = false, spawnPos = null, role = 'minion') => {
    // Use provided spawn position or generate default
    const gridX = spawnPos?.x ?? (12 + Math.floor(Math.random() * 4));
    const gridY = spawnPos?.y ?? (4 + Math.floor(Math.random() * 8));

    // Get token image path
    const imagePath = getTokenImagePath(template.name, template.source);
    const finalImagePath = imagePath || `/assets/monsters/tokens/${template.name}.png`;

    // Apply role-based modifications
    let hpMultiplier = 1.0;
    let acBonus = 0;
    let namePrefix = '';

    switch (role) {
        case 'boss':
            hpMultiplier = 1.5;
            acBonus = 2;
            namePrefix = 'Champion ';
            break;
        case 'leader':
            hpMultiplier = 1.25;
            acBonus = 1;
            namePrefix = '';
            break;
        case 'brute':
            hpMultiplier = 1.1;
            acBonus = 0;
            break;
        case 'soldier':
        case 'minion':
        default:
            break;
    }

    // Apply Elite modifier on top of role
    if (isElite) {
        hpMultiplier *= 1.2;
        acBonus += 1;
        namePrefix = 'Elite ' + namePrefix;
    }

    const maxHp = Math.floor(template.hp.average * hpMultiplier);
    const ac = template.ac.value + acBonus;
    const name = namePrefix + template.name;

    return {
        id: `enemy-${template.id}-${Date.now()}-${index}`,
        name: name,
        hp: maxHp,
        maxHp: maxHp,
        ac: ac,
        gridX: gridX,
        gridY: gridY,
        isPlayer: false,
        image: finalImagePath,
        templateId: template.id,
        cr: template.cr,
        xp: getXPFromCR(template.cr),
        role: role,
    };
};

// Export THEMES for use elsewhere
export { THEMES };
