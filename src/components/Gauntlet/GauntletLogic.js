// Phase 2: Crowd Favor & Secret Goals Logic

export const CROWD_THRESHOLDS = {
    INTERESTED: 20,
    WATCHING: 40,
    APPLAUDING: 60,
    ROARING: 80,
    FRENZIED: 100
};

const UNIVERSAL_GOALS = [
    { id: 'goal_hit_twice', text: 'Hit enemies with two attacks', type: 'combat', trigger: 'attack_hit', count: 2 },
    { id: 'goal_crit', text: 'Score a critical hit', type: 'combat', trigger: 'crit' },
    { id: 'goal_kill', text: 'Deal the killing blow to an enemy', type: 'combat', trigger: 'kill' }
];

const CLASS_GOALS = [
    { id: 'goal_barbarian_rage', text: 'Enter Rage', type: 'class', trigger: 'feature', classes: ['Barbarian'], requiresAnyFeature: ['Rage'], actionTypes: ['ENTER_RAGE'] },
    { id: 'goal_barbarian_reckless', text: 'Use Reckless Attack', type: 'class', trigger: 'feature', classes: ['Barbarian'], requiresAnyFeature: ['Reckless Attack'], actionTypes: ['RECKLESS_ATTACK'] },
    { id: 'goal_bard_inspiration', text: 'Give an ally Bardic Inspiration', type: 'class', trigger: 'feature', classes: ['Bard'], requiresAnyFeature: ['Bardic Inspiration'], actionTypes: ['BARDIC_INSPIRATION'] },
    { id: 'goal_bard_mockery', text: 'Cast Vicious Mockery', type: 'class', trigger: 'spell_name', classes: ['Bard'], requiresAnySpell: ['Vicious Mockery'], spellNames: ['Vicious Mockery'] },
    { id: 'goal_cleric_guiding_bolt', text: 'Cast Guiding Bolt', type: 'class', trigger: 'spell_name', classes: ['Cleric'], requiresAnySpell: ['Guiding Bolt'], spellNames: ['Guiding Bolt'] },
    { id: 'goal_cleric_healing_word', text: 'Cast Healing Word', type: 'class', trigger: 'spell_name', classes: ['Cleric'], requiresAnySpell: ['Healing Word'], spellNames: ['Healing Word'] },
    { id: 'goal_druid_wild_shape', text: 'Use Wild Shape', type: 'class', trigger: 'feature', classes: ['Druid'], requiresAnyFeature: ['Wild Shape', 'Combat Wild Shape'], actionTypes: ['ENTER_WILD_SHAPE', 'WILD_SHAPE'] },
    { id: 'goal_druid_moonbeam', text: 'Cast Moonbeam', type: 'class', trigger: 'spell_name', classes: ['Druid'], requiresAnySpell: ['Moonbeam'], spellNames: ['Moonbeam'] },
    { id: 'goal_fighter_action_surge', text: 'Use Action Surge', type: 'class', trigger: 'feature', classes: ['Fighter'], requiresAnyFeature: ['Action Surge'], actionTypes: ['ACTION_SURGE'] },
    { id: 'goal_fighter_second_wind', text: 'Use Second Wind', type: 'class', trigger: 'feature', classes: ['Fighter'], requiresAnyFeature: ['Second Wind'], actionTypes: ['SECOND_WIND'] },
    { id: 'goal_monk_flurry', text: 'Use Flurry of Blows', type: 'class', trigger: 'feature', classes: ['Monk'], requiresAnyFeature: ['Ki', 'Focus Points', 'Flurry of Blows'], matchFeatureNames: ['Flurry of Blows'], actionTypes: ['FLURRY_OF_BLOWS'] },
    { id: 'goal_monk_patient_defense', text: 'Use Patient Defense', type: 'class', trigger: 'feature', classes: ['Monk'], requiresAnyFeature: ['Ki', 'Focus Points', 'Patient Defense'], matchFeatureNames: ['Patient Defense'], actionTypes: ['PATIENT_DEFENSE'] },
    { id: 'goal_paladin_smite', text: 'Use Divine Smite', type: 'class', trigger: 'feature', classes: ['Paladin'], requiresAnyFeature: ['Divine Smite'], actionTypes: ['DIVINE_SMITE'] },
    { id: 'goal_paladin_lay_on_hands', text: 'Use Lay on Hands', type: 'class', trigger: 'feature', classes: ['Paladin'], requiresAnyFeature: ['Lay on Hands'], actionTypes: ['LAY_ON_HANDS'] },
    { id: 'goal_ranger_hunters_mark', text: "Cast Hunter's Mark", type: 'class', trigger: 'spell_name', classes: ['Ranger'], requiresAnySpell: ["Hunter's Mark"], spellNames: ["Hunter's Mark"] },
    { id: 'goal_rogue_sneak_attack', text: 'Use Sneak Attack', type: 'class', trigger: 'feature', classes: ['Rogue'], requiresAnyFeature: ['Sneak Attack'], actionTypes: ['APPLY_SNEAK_ATTACK'] },
    { id: 'goal_rogue_cunning_action', text: 'Use Cunning Action', type: 'class', trigger: 'feature', classes: ['Rogue'], requiresAnyFeature: ['Cunning Action'], actionTypes: ['CUNNING_ACTION'] },
    { id: 'goal_sorcerer_metamagic', text: 'Use a Metamagic option', type: 'class', trigger: 'feature', classes: ['Sorcerer'], requiresAnyFeature: ['Metamagic'], actionTypes: ['CAREFUL_SPELL', 'QUICKENED_SPELL', 'TWINNED_SPELL', 'EMPOWERED_SPELL', 'SEEKING_SPELL', 'TRANSMUTED_SPELL', 'SUBTLE_SPELL', 'EXTENDED_SPELL', 'DISTANT_SPELL', 'HEIGHTENED_SPELL'] },
    { id: 'goal_warlock_eldritch_blast', text: 'Cast Eldritch Blast', type: 'class', trigger: 'spell_name', classes: ['Warlock'], requiresAnySpell: ['Eldritch Blast'], spellNames: ['Eldritch Blast'] },
    { id: 'goal_warlock_hex', text: 'Cast Hex', type: 'class', trigger: 'spell_name', classes: ['Warlock'], requiresAnySpell: ['Hex'], spellNames: ['Hex'] },
    { id: 'goal_wizard_leveled_spell', text: 'Cast a spell using a spell slot', type: 'class', trigger: 'leveled_spell', classes: ['Wizard'], requiresSpellcasting: true }
];

export const GAUNTLET_GOALS = {
    UNIVERSAL: UNIVERSAL_GOALS,
    CLASS_SPECIFIC: CLASS_GOALS,
    // Legacy group names are retained for old saves and callers.
    BENIGN: UNIVERSAL_GOALS,
    CHAOTIC: CLASS_GOALS
};

// Export alias for backwards compatibility
export const SECRET_GOALS = GAUNTLET_GOALS;

export const SPONSORS = [
    {
        id: 'house_xalyth',
        name: 'House Xalyth',
        specialty: 'Poisons & Dark Magic',
        effect: {
            name: 'Xalyth\'s Blessing',
            description: 'Attacks deal +1d4 Poison damage. CON saves -1.',
            modifiers: { damageBonus: '1d4', damageType: 'poison', save: { con: -1 } }
        }
    },
    {
        id: 'house_viorna',
        name: 'House Viorna',
        specialty: 'Shadow Arts',
        effect: {
            name: 'Viorna\'s Shroud',
            description: 'Movement Speed +10ft. AC -1.',
            modifiers: { speed: 10, ac: -1 }
        }
    },
    {
        id: 'house_kelryn',
        name: 'House Kel\'Ryn',
        specialty: 'Gladiatorial Combat',
        effect: {
            name: 'Kel\'Ryn\'s Strength',
            description: '+2 to Attack Rolls. Cannot cast spells (Silence).',
            modifiers: { attackBonus: 2, silence: true }
        }
    },
    {
        id: 'lolth_priestesses',
        name: 'Priestesses of Lolth',
        specialty: 'Divine Chaos',
        effect: {
            name: 'Lolth\'s Favor',
            description: 'Regenerate 2 HP start of turn. Disadvantage on Wisdom Saves.',
            modifiers: { regen: 2, saveDisadvantage: 'wis' }
        }
    }
];

const normalizeName = value => String(value || '').trim().toLowerCase().replace(/[’]/g, "'");

const getCharacterNames = (items = []) => items
    .map(item => normalizeName(typeof item === 'string' ? item : item?.name || item?.id))
    .filter(Boolean);

export const getEligibleGoals = (character) => {
    if (!character) return [...UNIVERSAL_GOALS];

    const characterClass = normalizeName(character.characterClass || character.class);
    const featureNames = getCharacterNames(character.features);
    const knownSpells = getCharacterNames([
        ...(character.spellcasting?.cantrips || []),
        ...(character.spellcasting?.knownSpells || []),
        ...(character.spells || [])
    ]);
    const hasAny = (available, required = []) => required.some(name => available.includes(normalizeName(name)));

    const classGoals = CLASS_GOALS.filter(goal => {
        if (!goal.classes?.some(name => normalizeName(name) === characterClass)) return false;
        if (goal.requiresAnyFeature && !hasAny(featureNames, goal.requiresAnyFeature)) return false;
        if (goal.requiresAnySpell && !hasAny(knownSpells, goal.requiresAnySpell)) return false;
        if (goal.requiresSpellcasting && knownSpells.length === 0) return false;
        return true;
    });

    return [...UNIVERSAL_GOALS, ...classGoals];
};

export const getRandomGoal = (character, options = {}) => {
    const eligible = getEligibleGoals(character);
    const excludedIds = new Set(options.excludeIds || []);
    const available = eligible.filter(goal => !excludedIds.has(goal.id));
    const pool = available.length > 0 ? available : eligible;
    const classGoals = pool.filter(goal => goal.type === 'class');
    const preferredPool = classGoals.length > 0 && Math.random() < 0.6 ? classGoals : pool;
    return preferredPool[Math.floor(Math.random() * preferredPool.length)];
};

export const checkGauntletGoal = (goal, eventData, currentProgress = 0) => {
    // This function returns { completed: boolean, progress: number }
    if (!goal) return { completed: false, progress: currentProgress };

    switch (goal.trigger) {
        case 'crit':
            if (eventData.type === 'attack_roll' && eventData.isCrit) return { completed: true, progress: 1 };
            break;
        case 'attack_hit':
            if (eventData.type === 'attack_roll' && eventData.hit) {
                const newProgress = currentProgress + 1;
                return { completed: newProgress >= (goal.count || 1), progress: newProgress };
            }
            break;
        case 'dash':
            if (eventData.type === 'action' && eventData.action === 'DASH') {
                const newProgress = currentProgress + 1;
                return { completed: newProgress >= (goal.count || 1), progress: newProgress };
            }
            break;
        case 'damage_ally':
            if (eventData.type === 'damage' && eventData.targetIsAlly) return { completed: true, progress: 1 };
            break;
        case 'kill':
            if (eventData.type === 'kill') {
                 const newProgress = currentProgress + 1;
                 // For "exactly 1", we only know at end of combat, but for now lets mark true if > 0
                 // The logic for "exactly X" usually implies failing if > X.
                 // We'll simplify to "Get a Kill" for MVP or handle failure externally.
                 return { completed: true, progress: newProgress };
            }
            break;
        case 'skip_turn':
             if (eventData.type === 'turn_end' && eventData.actionsTaken === 0) return { completed: true, progress: 1 };
             break;
        case 'heal':
             if (eventData.type === 'heal' && eventData.amount > 0) return { completed: true, progress: 1 };
             break;
        case 'dodge':
             if (eventData.type === 'action' && eventData.action === 'DODGE') return { completed: true, progress: 1 };
             break;
        case 'help':
             if (eventData.type === 'action' && eventData.action === 'HELP') return { completed: true, progress: 1 };
             break;
        case 'feature': {
             if (eventData.type !== 'feature') break;
             const eventAction = String(eventData.actionType || '').toUpperCase();
             const eventFeature = normalizeName(eventData.featureName);
             const matchesAction = goal.actionTypes?.includes(eventAction);
             const featureNames = goal.matchFeatureNames || goal.requiresAnyFeature;
             const matchesFeature = featureNames?.some(name => normalizeName(name) === eventFeature);
             if (matchesAction || matchesFeature) return { completed: true, progress: 1 };
             break;
        }
        case 'spell_name':
             if (eventData.type === 'spell' && goal.spellNames?.some(name => normalizeName(name) === normalizeName(eventData.spellName))) {
                 return { completed: true, progress: 1 };
             }
             break;
        case 'leveled_spell':
             if (eventData.type === 'spell' && Number(eventData.spellLevel) > 0) return { completed: true, progress: 1 };
             break;
        default:
            break;
    }
    return { completed: false, progress: currentProgress };
};

const findEntityHp = (state, entityId) => {
    const entity = state.enemies?.find?.(item => item.id === entityId)
        || state.characters?.find?.(item => item.id === entityId)
        || state.turnOrder?.find?.(item => item.id === entityId);
    return entity?.hp ?? entity?.hitPoints?.current;
};

const getGoalEventFromAction = (action, previousState, nextState) => {
    const payload = action.payload || {};
    if (action.type === 'RECORD_COMBAT_ATTACK') {
        return { characterId: payload.attackerId, event: { type: 'attack_roll', hit: payload.hit, isCrit: payload.isCritical } };
    }
    if (action.type === 'CAST_SPELL') {
        const spell = payload.spell?.spell || payload.spell;
        return {
            characterId: payload.characterId,
            event: { type: 'spell', spellName: spell?.name, spellLevel: payload.spellLevel ?? spell?.level ?? 0 }
        };
    }
    if (action.type === 'USE_CHARACTER_FEATURE') {
        return {
            characterId: payload.characterId,
            event: { type: 'feature', featureName: payload.featureName, actionType: payload.featureData?.actionType }
        };
    }
    if (payload.characterId) {
        return {
            characterId: payload.characterId,
            event: { type: 'feature', featureName: payload.featureName, actionType: action.type }
        };
    }
    if (action.type === 'UPDATE_HP' && previousState.enemies?.some?.(enemy => enemy.id === payload.entityId)) {
        const hpBefore = findEntityHp(previousState, payload.entityId);
        const hpAfter = findEntityHp(nextState, payload.entityId);
        const activeEntity = previousState.turnOrder?.[previousState.currentTurnIndex];
        if (hpBefore > 0 && hpAfter <= 0 && activeEntity?.isPlayer) {
            return { characterId: activeEntity.id, event: { type: 'kill' } };
        }
    }
    return null;
};

export const applyGauntletGoalAction = (previousState, nextState, action) => {
    if (!previousState.gauntletModeActive || !nextState?.gauntletState?.goals) return nextState;
    const goalEvent = getGoalEventFromAction(action, previousState, nextState);
    if (!goalEvent?.characterId) return nextState;

    const previousGoal = previousState.gauntletState?.goals?.[goalEvent.characterId];
    if (!previousGoal || previousGoal.completed) return nextState;
    const check = checkGauntletGoal(previousGoal, goalEvent.event, previousGoal.progress || 0);
    if (!check.completed && check.progress === (previousGoal.progress || 0)) return nextState;

    const currentTokens = nextState.gauntletState.sponsorTokens || 0;
    return {
        ...nextState,
        gauntletState: {
            ...nextState.gauntletState,
            sponsorTokens: check.completed && !previousGoal.completed && typeof currentTokens === 'number'
                ? currentTokens + 1
                : currentTokens,
            goals: {
                ...nextState.gauntletState.goals,
                [goalEvent.characterId]: {
                    ...nextState.gauntletState.goals[goalEvent.characterId],
                    progress: check.progress,
                    completed: check.completed
                }
            }
        }
    };
};
