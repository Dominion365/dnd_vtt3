const fs = require('fs');
const path = require('path');

const MONSTER_DATA_BASE = path.join(__dirname, '../public/assets/monsters/data');
const OUTPUT_BASE = path.join(__dirname, '../src/data/ai_profiles');
const SOURCES = ['XPHB', 'XMM', 'XDMG'];

// Ensure output directories exist
const TYPE_DIRS = [
    'humanoids', 'undead', 'beasts', 'constructs', 'monstrosities',
    'fiends', 'aberrations', 'dragons', 'elementals', 'fey',
    'giants', 'oozes', 'plants', 'celestials'
];

TYPE_DIRS.forEach(dir => {
    const fullPath = path.join(OUTPUT_BASE, dir);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
    }
});

// Custom Logic Definitions
const CUSTOM_DEFINITIONS = {
    'goblin': {
        role: 'skirmisher',
        tactics: { hit_and_run: true, preferred_distance: 1, retreat_threshold: 0.4 },
        weights: { damage: 1, survivability: 2, positioning: 2 }
    },
    'zombie': {
        role: 'brute',
        tactics: { relentless: true, avoid_oas: false },
        weights: { damage: 1, survivability: 0.1, risk: 0 } // Mindless
    },
    'skeleton': {
        role: 'skirmisher', // Often ranged
        tactics: { preferred_distance: 12, maintain_range: true },
        weights: { damage: 1.2, positioning: 1.5 }
    },
    'aboleth': {
        role: 'controller',
        tree: 'controller_root_bt',
        tactics: { target_priorities: ['weak_will', 'charmed', 'closest'], preferred_distance: 6 },
        weights: { control: 2.0, damage: 0.8, survivability: 1.5 }
    },
    'adult black dragon': {
        role: 'boss',
        tree: 'dragon_root_bt',
        tactics: {
            use_breath_weapon_optimally: true,
            hit_and_run: true,
            preferred_distance: 2
        },
        weights: { damage: 2.0, survivability: 1.5, positioning: 1.5 }
    },
    'aarakocra': {
        role: 'skirmisher',
        tactics: { hit_and_run: true, preferred_distance: 1 },
        weights: { positioning: 2.0, survivability: 1.5 }
    }
};

function determineRole(monster) {
    // Basic heuristics for role assignment
    if (monster.spellcasting && monster.spellcasting.length > 0) return 'casting';

    // Check traits/actions for hints
    const combinedText = JSON.stringify(monster).toLowerCase();

    if (combinedText.includes('sneak attack') || combinedText.includes('stealth')) return 'skirmisher';
    if (combinedText.includes('multiattack') && (monster.con > 14 || monster.str > 16)) return 'brute';
    if (combinedText.includes('leadership') || combinedText.includes('allies')) return 'leader';
    if (monster.size && (monster.size.includes('L') || monster.size.includes('H') || monster.size.includes('G'))) return 'brute';

    // Default fallback
    return 'skirmisher'; // Safe default
}

function determineBehaviorTree(role) {
    const map = {
        'casting': 'caster_root_bt',
        'brute': 'zombie_attack_bt', // Using zombie attack as generic melee brute
        'skirmisher': 'goblin_br_follow_attack_bt', // Using goblin as generic skirmisher
        'leader': 'undead_leader_bt', // Using undead leader as generic leader
        'controller': 'spider_hunter_bt' // Using spider as generic controller
    };
    return map[role] || 'goblin_br_follow_attack_bt';
}

function generateProfile(monster) {
    const role = determineRole(monster);
    const tree = determineBehaviorTree(role);

    // Transform name to ID-safe string
    const safeName = monster.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const sourceSuffix = (monster.source || 'XPHB').toLowerCase();
    const id = `${safeName}_${sourceSuffix}`;

    // Map monster type to folder
    let typeDir = 'monstrosities'; // Default
    let typeStr = 'monstrosity';

    if (monster.type) {
        if (typeof monster.type === 'string') {
            typeStr = monster.type;
        } else if (typeof monster.type === 'object' && monster.type.type) {
            typeStr = monster.type.type;
        }
    }

    if (typeStr && typeof typeStr === 'string') {
        typeStr = typeStr.toLowerCase();
    } else {
        typeStr = 'monstrosity';
    }

    if (TYPE_DIRS.find(d => typeStr.includes(d.slice(0, -1)))) {
        // e.g. 'humanoid' -> 'humanoids'
        typeDir = TYPE_DIRS.find(d => typeStr.includes(d.slice(0, -1)));
    } else if (TYPE_DIRS.includes(typeStr + 's')) {
        typeDir = typeStr + 's';
    }

    // Adjust tactics based on stats
    const tactics = {
        target_priorities: ['closest'],
        retreat_threshold: 0.0,
        preferred_distance: 1,
        avoid_oas: false
    };

    if (role === 'casting' || role === 'skirmisher') {
        tactics.preferred_distance = 6; // Ranged preference
        tactics.retreat_threshold = 0.25;
        tactics.avoid_oas = true;
        tactics.target_priorities = ['low_hp', 'spellcaster', 'closest'];
    }

    if (role === 'leader') {
        tactics.target_priorities = ['healer', 'closest'];
    }

    const CUSTOM_DEFINITIONS = {
        'goblin': {
            role: 'skirmisher',
            tactics: { hit_and_run: true, preferred_distance: 1, retreat_threshold: 0.4 },
            weights: { damage: 1, survivability: 2, positioning: 2 }
        },
        'zombie': {
            role: 'brute',
            tactics: { relentless: true, avoid_oas: false },
            weights: { damage: 1, survivability: 0.1, risk: 0 } // Mindless
        },
        'skeleton': {
            role: 'skirmisher', // Often ranged
            tactics: { preferred_distance: 12, maintain_range: true },
            weights: { damage: 1.2, positioning: 1.5 }
        },
        'aboleth': {
            role: 'controller',
            tree: 'controller_root_bt',
            tactics: { target_priorities: ['weak_will', 'charmed', 'closest'], preferred_distance: 6 },
            weights: { control: 2.0, damage: 0.8, survivability: 1.5 }
        },
        'adult black dragon': {
            role: 'boss',
            tree: 'dragon_root_bt', // Need to ensure this tree exists or maps to a generic boss tree
            tactics: {
                use_breath_weapon_optimally: true,
                hit_and_run: true, // Flyby-like behavior for dragons
                preferred_distance: 2 // Reach 10ft = 2 squares
            },
            weights: { damage: 2.0, survivability: 1.5, positioning: 1.5 }
        },
        'aarakocra': {
            role: 'skirmisher',
            tactics: { hit_and_run: true, preferred_distance: 1 },
            weights: { positioning: 2.0, survivability: 1.5 }
        }
    };

    return { CUSTOM_DEFINITIONS };
}

function generateDynamicTactics(monster) {
    const tactics = {
        target_priorities: ['closest'],
        retreat_threshold: 0.1, // Most will fight until 10% HP
        preferred_distance: 1,
        avoid_oas: false
    };

    const weights = {
        damage: 1.0,
        survivability: 1.0,
        tactical: 1.0,
        risk: 1.0,
        resource: 1.0,
        positioning: 1.0,
        cohesion: 1.0,
        crowding: 1.0,
        control: 0.0
    };

    const combinedText = JSON.stringify(monster).toLowerCase();
    const actions = monster.action || [];
    const traits = monster.trait || [];

    // --- 1. Analyze Core Stats & Role Hints ---
    if (monster.ac && (monster.ac[0] >= 18 || (typeof monster.ac[0] === 'object' && monster.ac[0].ac >= 18))) {
        // High AC -> Likely a tank/brute
        weights.survivability = 1.5;
        weights.risk = 0.5; // Can take risks
    }

    if (monster.hp && monster.hp.average > 100) {
        // High HP -> Sponge
        weights.survivability = 0.5; // Doesn't care about dying
    }

    if (monster.speed && monster.speed.fly) {
        tactics.preferred_distance = 1; // Default to melee flyby unless ranged
        tactics.hit_and_run = true;
    }

    // --- 2. Analyze Actions ---
    let hasRangedAttack = false;
    let hasGrapple = false;
    let hasBreath = false;
    let hasRecharge = false;

    actions.forEach(a => {
        const aText = JSON.stringify(a).toLowerCase();
        if (aText.includes('r') && (aText.includes('range') || aText.includes('ranged'))) hasRangedAttack = true;
        if (aText.includes('grapple') || aText.includes('restrained')) hasGrapple = true;
        if (aText.includes('breath') || aText.includes('cone') || aText.includes('line')) hasBreath = true;
        if (a.name && (a.name.includes('Recharge') || aText.includes('{@recharge'))) hasRecharge = true;
        if (aText.includes('parry')) weights.survivability += 0.5;
    });

    if (hasRangedAttack && monster.dex > monster.str) {
        tactics.preferred_distance = 12; // Stay back
        tactics.maintain_range = true;
        weights.positioning = 1.5;
    }

    if (hasGrapple) {
        tactics.grapple_focus = true;
        weights.control = 1.5;
    }

    if (hasBreath || hasRecharge) {
        tactics.use_breath_weapon_optimally = true;
    }

    // --- 3. Analyze Traits ---
    if (combinedText.includes('pack tactics')) {
        tactics.seek_flanking = true;
        weights.cohesion = 2.0;
    }
    if (combinedText.includes('ambusher') || combinedText.includes('sneak attack')) {
        tactics.stealth_opener = true;
        tactics.seek_advantage = true;
        weights.damage = 1.5;
    }
    if (combinedText.includes('regeneration')) {
        // Can stall
        tactics.stall_tactics = true;
        weights.survivability = 1.2;
    }
    if (combinedText.includes('flyby')) {
        tactics.hit_and_run = true;
    }
    if (combinedText.includes('shadow stealth')) {
        tactics.use_shadows = true;
    }

    // --- 4. Analyze Spellcasting ---
    if (monster.spellcasting && monster.spellcasting.length > 0) {
        weights.resource = 1.5; // Spells are resources
        weights.tactical = 1.5;

        // Check for specific spell types
        if (combinedText.includes('fireball') || combinedText.includes('lightning bolt')) {
            tactics.aoe_focus = true;
        }
        if (combinedText.includes('hold person') || combinedText.includes('hypnotic pattern') || combinedText.includes('dominate')) {
            weights.control = 2.0;
            tactics.target_priorities = ['low_will_save', 'closest'];
        }
        if (combinedText.includes('cure wounds') || combinedText.includes('healing word')) {
            tactics.healer_behavior = true;
            tactics.target_priorities = ['hurt_ally'];
            weights.cohesion = 2.0;
        }

        // If fragile caster
        if ((monster.ac && monster.ac[0] < 15) && monster.hp.average < 60) {
            tactics.avoid_melee = true;
            tactics.retreat_threshold = 0.5; // Run early
            weights.survivability = 2.0;
        }
    }

    return { tactics, weights };
}

function generateProfile(monster) {
    // 1. Generate Dynamic Baseline first
    let { tactics, weights } = generateDynamicTactics(monster);

    // 2. Check for Custom Definition first (Exact or partial match)
    const lowerName = monster.name.toLowerCase();
    let customDef = null;

    // 1. Exact match
    if (CUSTOM_DEFINITIONS[lowerName]) {
        customDef = CUSTOM_DEFINITIONS[lowerName];
    }
    // 2. Partial match (e.g. "aarakocra skirmisher" matches "aarakocra")
    else {
        for (const [key, def] of Object.entries(CUSTOM_DEFINITIONS)) {
            if (lowerName.includes(key)) {
                customDef = def;
                break;
            }
        }
    }

    const role = customDef?.role || determineRole(monster);
    const tree = customDef?.tree || determineBehaviorTree(role);

    // Transform name to ID-safe string
    const safeName = monster.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const sourceSuffix = (monster.source || 'XPHB').toLowerCase();
    const id = `${safeName}_${sourceSuffix}`;

    // Map monster type to folder
    let typeDir = 'monstrosities'; // Default
    let typeStr = 'monstrosity';

    if (monster.type) {
        if (typeof monster.type === 'string') {
            typeStr = monster.type;
        } else if (typeof monster.type === 'object' && monster.type.type) {
            typeStr = monster.type.type;
        }
    }

    if (typeStr && typeof typeStr === 'string') {
        typeStr = typeStr.toLowerCase();
    } else {
        typeStr = 'monstrosity';
    }

    if (TYPE_DIRS.find(d => typeStr.includes(d.slice(0, -1)))) {
        // e.g. 'humanoid' -> 'humanoids'
        typeDir = TYPE_DIRS.find(d => typeStr.includes(d.slice(0, -1)));
    } else if (TYPE_DIRS.includes(typeStr + 's')) {
        typeDir = typeStr + 's';
    }

    // Default Tactics & Weights handled dynamically at start


    // Apply Role-based defaults
    if (role === 'casting' || role === 'skirmisher') {
        tactics.preferred_distance = 6; // Ranged preference
        tactics.retreat_threshold = 0.25;
        tactics.avoid_oas = true;
        tactics.target_priorities = ['low_hp', 'spellcaster', 'closest'];
    }

    if (role === 'leader') {
        tactics.target_priorities = ['healer', 'closest'];
    }

    if (role === 'brute') {
        weights.damage = 1.5;
        weights.survivability = 0.5;
        weights.risk = 0.5;
    } else if (role === 'casting') {
        weights.tactical = 1.5;
        weights.resource = 0.5; // Willing but careful
        weights.positioning = 1.2;
    }

    // Apply Custom Definition Overrides
    if (customDef) {
        if (customDef.tactics) tactics = { ...tactics, ...customDef.tactics };
        if (customDef.weights) weights = { ...weights, ...customDef.weights };
    }
    // Extract Trait Triggers & Tactics
    const traits = monster.trait || [];
    const traitText = JSON.stringify(traits).toLowerCase();

    // Detect special tactics
    if (traitText.includes('flyby')) {
        tactics.hit_and_run = true;
        tactics.preferred_distance = 1; // Swoop in
    }
    if (traitText.includes('pack tactics')) {
        tactics.seek_flanking = true;
    }
    if (traitText.includes('aggressive')) {
        tactics.aggressive_movement = true;
    }

    return {
        id: id,
        name: monster.name,
        source: monster.source || 'XPHB',
        type: typeStr,
        role: role === 'casting' ? 'caster' : role,
        behavior_tree: tree,
        weights: weights,
        tactics: tactics,
        triggers: [] // Default empty triggers
    };
}

// Main execution
try {
    let totalGenerated = 0;

    SOURCES.forEach(source => {
        const filePath = path.join(MONSTER_DATA_BASE, source, 'bestiary.json');
        if (!fs.existsSync(filePath)) {
            console.warn(`Source file not found: ${filePath}`);
            return;
        }

        console.log(`Processing ${source}...`);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        const monsters = data.monster || [];

        console.log(`Found ${monsters.length} monsters in ${source}.`);

        let generatedCount = 0;
        monsters.forEach(monster => {
            if (!monster.name) return;

            const profile = generateProfile(monster);

            // Determine output path
            let typeStr = 'monstrosity';
            if (monster.type) {
                if (typeof monster.type === 'string') {
                    typeStr = monster.type;
                } else if (typeof monster.type === 'object' && monster.type.type) {
                    typeStr = monster.type.type;
                }
            }

            if (typeStr && typeof typeStr === 'string') {
                typeStr = typeStr.toLowerCase();
            } else {
                typeStr = 'monstrosity';
            }

            let dir = 'monstrosities';
            if (typeStr.includes('humanoid')) dir = 'humanoids';
            else if (typeStr.includes('undead')) dir = 'undead';
            else if (typeStr.includes('beast')) dir = 'beasts';
            else if (typeStr.includes('construct')) dir = 'constructs';
            else if (typeStr.includes('fiend')) dir = 'fiends';
            else if (typeStr.includes('aberration')) dir = 'aberrations';
            else if (typeStr.includes('dragon')) dir = 'dragons';
            else if (typeStr.includes('elemental')) dir = 'elementals';
            else if (typeStr.includes('fey')) dir = 'fey';
            else if (typeStr.includes('giant')) dir = 'giants';
            else if (typeStr.includes('ooze')) dir = 'oozes';
            else if (typeStr.includes('plant')) dir = 'plants';
            else if (typeStr.includes('celestial')) dir = 'celestials';

            const safeName = monster.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
            const sourceSuffix = (monster.source || source).toLowerCase();
            const fileName = `${safeName}_${sourceSuffix}.json`;
            const filePath = path.join(OUTPUT_BASE, dir, fileName);

            fs.writeFileSync(filePath, JSON.stringify(profile, null, 2));
            generatedCount++;
        });

        console.log(`Generated ${generatedCount} profiles for ${source}.`);
        totalGenerated += generatedCount;
    });

    console.log(`Total profiles generated: ${totalGenerated}`);

} catch (error) {
    console.error('Error generating profiles:', error);
}
