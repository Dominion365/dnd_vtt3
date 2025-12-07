
import fs from 'fs';
import path from 'path';
import { transformWizardStateToCharacter } from './characterCalculations.js';
import { applyAllCharacterBonuses } from './bonusEngine.js';
import { calculateProficiencyBonus } from '../models/PlayerCharacter.js';

// Polyfill global.crypto for UUID generation if needed (Node 19+ has it)
if (!global.crypto) {
    global.crypto = { randomUUID: () => Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2) };
}

// Polyfill fetch for local file access
global.fetch = async (url) => {
    // Assume running from project root
    let filePath = url;
    if (url.startsWith('/')) {
        filePath = path.join(process.cwd(), 'public', url);
    } else {
         filePath = path.join(process.cwd(), 'public', url);
    }

    try {
        if (!fs.existsSync(filePath)) {
            console.warn(`MockFetch: File not found ${filePath}`);
            return {
                ok: false,
                status: 404,
                statusText: 'Not Found',
                json: async () => ({})
            };
        }
        const content = fs.readFileSync(filePath, 'utf8');
        return {
            ok: true,
            status: 200,
            headers: {
                get: (name) => name === 'content-type' ? 'application/json' : null
            },
            json: async () => JSON.parse(content)
        };
    } catch (e) {
        console.error(`Error reading file ${filePath}:`, e);
        return { ok: false, status: 500, json: async () => ({}) };
    }
};

// Load JSON helper
const loadJSON = (relativePath) => {
    const fullPath = path.join(process.cwd(), 'public/assets/compendium/data', relativePath);
    try {
        return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (e) {
        console.error(`Failed to load JSON: ${fullPath}`);
        return null;
    }
};

async function runTest() {
    console.log("Starting Character Creation Test...");

    // 1. Load Data
    console.log("Loading data...");

    const raceData = loadJSON('races/XPHB/races.json');
    if (!raceData) return;
    const races = raceData.race;

    const classData = loadJSON('classes/XPHB/classes.json');
    if (!classData) return;
    const classes = classData.class;
    const subclasses = classData.subclass; // XPHB has subclasses in the same file but separate array

    const bgData = loadJSON('backgrounds/XPHB/backgrounds.json');
    if (!bgData) return;
    const backgrounds = bgData.background;

    // Find specific entries
    const humanRace = races.find(r => r.name === 'Human');
    let clericClass = classes.find(c => c.name === 'Cleric');
    const acolyteBg = backgrounds.find(b => b.name === 'Acolyte');

    if (!humanRace || !clericClass || !acolyteBg) {
        console.error("Could not find required data (Human, Cleric, Acolyte).");
        return;
    }

    // Manually merge subclasses into class object
    if (subclasses) {
        subclasses.forEach(subclass => {
            if (subclass.className === 'Cleric') {
                if (!clericClass.subclasses) clericClass.subclasses = [];
                clericClass.subclasses.push(subclass);
            }
        });
    }

    console.log("Data loaded successfully.");

    // 2. Create Level 1 Character via Charactermancer Simulation
    console.log("Creating Level 1 Character...");

    const wizardState = {
        step2_abilityScores: {
            abilityScores: {
                strength: { base: 14, bonus: 0 },
                dexterity: { base: 10, bonus: 0 },
                constitution: { base: 14, bonus: 0 },
                intelligence: { base: 10, bonus: 0 },
                wisdom: { base: 15, bonus: 0 },
                charisma: { base: 8, bonus: 0 }
            }
        },
        step3_species: {
            species: humanRace,
            choices: {}
        },
        step4_background: {
            background: acolyteBg,
            choices: {}
        },
        step5_class: {
            characterClass: clericClass,
            skills: ['Medicine', 'Religion'],
            choices: {},
            spellcasting: { cantrips: [], spells: [] }
        },
        step6_equipment: {
             startingGold: 0,
             classChoices: {}
        },
        step7_personalization: {
            identity: { name: "Test Cleric" },
            personality: { traits: [], ideals: "", bonds: "", flaws: "", backstory: "" },
            images: { portrait: "", token: "" }
        }
    };

    // Transform
    let character = transformWizardStateToCharacter(wizardState);

    // Fix Level 1 Stats
    character.abilityScores.wisdom.base = 17;
    character.abilityScores.constitution.base = 15;

    console.log(`Level 1 Character Created: ${character.name}, ${character.race} ${character.class}`);

    // 3. Level Up Loop
    for (let level = 2; level <= 20; level++) {
        character.level = level;

        // HP
        const conMod = Math.floor((character.abilityScores.constitution.base - 10) / 2);
        character.hitPoints.max += (5 + conMod);
        character.hitPoints.current = character.hitPoints.max;

        // Subclass
        if (level === 3) {
            console.log(` [Lvl ${level}] Selecting Subclass: Life Domain`);
            const lifeDomain = clericClass.subclasses?.find(sc => sc.name.includes("Life"));
            if (lifeDomain) {
                 clericClass.subclass = lifeDomain.name;
            }
        }

        // PRE-PROCESS CLASS FEATURES for mock context
        if (clericClass.classFeatures) {
            clericClass.classFeatures = clericClass.classFeatures.map(f => {
                if (typeof f === 'string') {
                    const parts = f.split('|');
                    return {
                        name: parts[0],
                        level: parseInt(parts[3]),
                        entries: [f]
                    };
                }
                return f;
            });
        }

        if (clericClass.subclass) {
             const subclassData = clericClass.subclasses.find(sc => sc.name === clericClass.subclass);
             if (subclassData && subclassData.subclassFeatures) {
                 subclassData.subclassFeatures = subclassData.subclassFeatures.map(f => {
                    if (typeof f === 'string') {
                        const parts = f.split('|');
                        return {
                            name: parts[0],
                            level: parseInt(parts[5]),
                            entries: [f]
                        };
                    }
                    return f;
                 });
             }
        }

        // Apply Bonuses
        const result = applyAllCharacterBonuses(character, {
            classData: clericClass,
            classLevel: level,
            raceData: humanRace,
            backgroundData: acolyteBg
        });

        // Manually accumulate features (Simulating "Level Up" Logic)
        // We iterate class features and add them if they match the level
        // (This logic duplicates what `compileFeatures` does but for specific level increments)

        const addFeaturesForLevel = (sourceData, sourceName) => {
            let feats = sourceData.classFeatures || sourceData.subclassFeatures;
            if (!feats) return;

            // Handle object structure of classFeatures (sometimes grouped by level, but we flattened/parsed it above)
            // OR if it is an object with level keys? No, XPHB is flat array.

            feats.forEach(feat => {
                if (feat.level === level) {
                    // Check duplicate
                    if (!character.features.some(f => f.name === feat.name)) {
                        character.features.push({
                            id: global.crypto.randomUUID(),
                            name: feat.name,
                            source: sourceName,
                            description: feat.entries ? feat.entries.join(' ') : '',
                            level: level
                        });
                    }
                }
            });
        };

        addFeaturesForLevel(clericClass, "Class: Cleric");
        if (clericClass.subclass) {
             const subclassData = clericClass.subclasses.find(sc => sc.name === clericClass.subclass);
             if (subclassData) {
                 addFeaturesForLevel(subclassData, `Class: Cleric (${subclassData.name})`);
             }
        }

        // ASI
        if ([4, 8, 12, 16, 19].includes(level)) {
             if (character.abilityScores.wisdom.base < 20) {
                 character.abilityScores.wisdom.base = Math.min(20, character.abilityScores.wisdom.base + 2);
             } else if (character.abilityScores.constitution.base < 20) {
                 character.abilityScores.constitution.base = Math.min(20, character.abilityScores.constitution.base + 2);
             }
             console.log(` [Lvl ${level}] Applied ASI. WIS: ${character.abilityScores.wisdom.base}, CON: ${character.abilityScores.constitution.base}`);
        }
    }

    console.log("\n--- Final Level 20 Verification ---");
    console.log(`Level: ${character.level}`);
    console.log(`HP: ${character.hitPoints.max}`);
    console.log(`WIS: ${character.abilityScores.wisdom.base}`);

    const featureNames = character.features.map(f => f.name);
    console.log("Total Features:", featureNames.length);
    // console.log("Features:", featureNames);

    const di = featureNames.find(n => n.includes("Divine Intervention"));
    console.log("Divine Intervention:", di ? "Found" : "Missing");

    const sh = featureNames.find(n => n.includes("Supreme Healing"));
    console.log("Supreme Healing:", sh ? "Found" : "Missing");

    const gdi = featureNames.find(n => n.includes("Greater Divine Intervention"));
    console.log("Greater Divine Intervention (Lvl 20):", gdi ? "Found" : "Missing");

    console.log("Test Complete.");
}

runTest().catch(console.error);
