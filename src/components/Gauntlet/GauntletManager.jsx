import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useNotifications } from '../../context/NotificationContext';
import GauntletIntro from './GauntletIntro';
import GauntletHub from './GauntletHub';
import PartyEquipmentPanel from './RestPhase/PartyEquipmentPanel';
import GauntletStoryIntro from './GauntletStoryIntro';
import TutorialFightManager from './TutorialFight';
import CrowdFavorBar from './CrowdFavorBar';
import FavorTutorialOverlay from './FavorTutorialOverlay';
import { RestPhaseScreen } from './RestPhase';
import SponsorHubPanel from './RestPhase/sponsors/SponsorHubPanel';
import SponsorVisitScreen from './RestPhase/sponsors/SponsorVisitScreen';
import { QuestCentralDisplay, getQuest } from './FactionQuests';
import { FACTION_DATA } from './RestPhase/sponsors/SponsorDialogueData';
import { GAUNTLET_MODIFIERS } from './GauntletModifiers';
import { getRandomGoal, SPONSORS } from './GauntletLogic';
import { generateWave, generateTheme, generateCuratedWave } from './BattleGenerator';
import { generateShopInventory } from './LootGenerator';
import { getNextEncounter } from './GauntletEncounters';
import { getAllMerchantInventories } from '../../systems/MerchantInventoryGenerator';
import { useGauntletOptional } from '../../context/GauntletContext';
import { getBanterLine } from './BanterSystem';
import SpeechBubble from './SpeechBubble';
import AnnouncerOverlay from './AnnouncerOverlay';
import DemoCharacterSelection from '../DemoAdventure/DemoCharacterSelection';
import { getCoopHeroes } from '../../config/coopHeroes';
import { getSpellSlots } from '../../utils/spellReference';
import './Gauntlet.css';

/**
 * Level Up Configuration
 * Maps wave completion to new character level
 */
const LEVEL_UP_WAVES = {
    5: 4,   // After wave 5, characters become level 4
    12: 5   // After wave 12, characters become level 5
};

/**
 * Hit dice by class for HP calculation
 */
const HIT_DICE_BY_CLASS = {
    'Barbarian': 12,
    'Fighter': 10,
    'Paladin': 10,
    'Ranger': 10,
    'Cleric': 8,
    'Druid': 8,
    'Monk': 8,
    'Rogue': 8,
    'Warlock': 8,
    'Bard': 8,
    'Sorcerer': 6,
    'Wizard': 6
};

/**
 * Calculate HP increase for level up
 * @param {string} characterClass - The character's class
 * @param {number} conMod - Constitution modifier
 * @returns {number} - HP increase amount
 */
const calculateLevelUpHP = (characterClass, conMod) => {
    const hitDie = HIT_DICE_BY_CLASS[characterClass] || 8;
    const avgRoll = Math.floor(hitDie / 2) + 1; // Average roll (rounded up) for hit die
    return avgRoll + conMod;
};

const GauntletManager = () => {
    const { state, dispatch, updateSettings, startCombat, endCombat, updateGauntletState, addCrowdFavor, assignSecretGoal } = useGame();
    const notifications = useNotifications();
    const gauntlet = useGauntletOptional();

    // Driving step and wave from global state if available, but keep local for immediate UI responsiveness if needed
    // However, after a load, we MUST sync these.
    const [step, setStepLocal] = useState(state.gauntletState?.step || 'intro');
    const [wave, setWaveLocal] = useState(state.gauntletState?.wave || 1);
    const [selectedModifiers, setSelectedModifiers] = useState([]);
    const [showPartyEquipment, setShowPartyEquipment] = useState(false);
    const [showSponsors, setShowSponsors] = useState(false);
    const [selectedSponsorId, setSelectedSponsorId] = useState(null);
    const [nextWaveTheme, setNextWaveTheme] = useState(null); // Stores full theme object
    const [isLoadingCombat, setIsLoadingCombat] = useState(false);
    const [shopInventory, setShopInventory] = useState([]);
    const [activeSponsor, setActiveSponsor] = useState(null);
    const [activeBubbles, setActiveBubbles] = useState([]);
    const [announcerMsg, setAnnouncerMsg] = useState(null); // { message, subtext, type }
    const [selectedCharacters, setSelectedCharacters] = useState(null); // Store selected characters for story intro
    const [currentArena, setCurrentArena] = useState(null); // Current arena configuration
    const [currentEncounter, setCurrentEncounter] = useState(null); // Current encounter data
    const [useCuratedEncounters, setUseCuratedEncounters] = useState(true); // Toggle for curated vs random
    const [pendingLevelUp, setPendingLevelUp] = useState(null); // Stores new level when level up is pending
    const [merchantInventories, setMerchantInventories] = useState(null); // Merchant inventories for current rest phase
    const [restPhaseSeed, setRestPhaseSeed] = useState(null); // Unique seed for each rest phase
    const [showFavorTutorial, setShowFavorTutorial] = useState(false); // Show favor tutorial for wave 1
    const [favorTutorialShown, setFavorTutorialShown] = useState(false); // Track if favor tutorial has been shown

    // Effect to sync local state with global state (crucial for loading saves)
    useEffect(() => {
        if (state.gauntletState?.step && state.gauntletState.step !== step) {
            console.log(`[GauntletManager] Syncing step from global state: ${state.gauntletState.step}`);
            setStepLocal(state.gauntletState.step);
        }
    }, [state.gauntletState?.step]);

    useEffect(() => {
        if (state.gauntletState?.wave && state.gauntletState.wave !== wave) {
            console.log(`[GauntletManager] Syncing wave from global state: ${state.gauntletState.wave}`);
            setWaveLocal(state.gauntletState.wave);
        }
    }, [state.gauntletState?.wave]);

    useEffect(() => {
        if (state.gauntletState?.selectedModifiers && JSON.stringify(state.gauntletState.selectedModifiers) !== JSON.stringify(selectedModifiers)) {
            console.log(`[GauntletManager] Syncing modifiers from global state`);
            setSelectedModifiers(state.gauntletState.selectedModifiers);
        }
    }, [state.gauntletState?.selectedModifiers]);

    useEffect(() => {
        if (state.gauntletState?.activeSponsor !== undefined && state.gauntletState.activeSponsor !== activeSponsor) {
            console.log(`[GauntletManager] Syncing activeSponsor from global state: ${state.gauntletState.activeSponsor}`);
            setActiveSponsor(state.gauntletState.activeSponsor);
        }
    }, [state.gauntletState?.activeSponsor]);

    useEffect(() => {
        if (state.gauntletState?.shopInventory && JSON.stringify(state.gauntletState.shopInventory) !== JSON.stringify(shopInventory)) {
            console.log(`[GauntletManager] Syncing shopInventory from global state`);
            setShopInventory(state.gauntletState.shopInventory);
        }
    }, [state.gauntletState?.shopInventory]);

    // Effect to restore selectedCharacters from global state if needed
    useEffect(() => {
        if (!selectedCharacters && state.playerCharacters.size > 0 && ['story_intro', 'tutorial_fight'].includes(step)) {
            const restoredCharacters = {};
            state.playerCharacters.forEach(char => {
                if (char.hudCorner) {
                    restoredCharacters[char.hudCorner] = {
                        id: char.id,
                        name: char.name,
                        originalName: char.originalName || char.name,
                        race: char.race,
                        class: char.class || char.characterClass,
                        portrait: char.portrait,
                        baseHero: char // Use the character object as baseHero for restoration
                    };
                }
            });
            if (Object.keys(restoredCharacters).length > 0) {
                console.log(`[GauntletManager] Restored selectedCharacters from global state`);
                setSelectedCharacters(restoredCharacters);
            }
        }
    }, [state.playerCharacters, step, selectedCharacters]);

    // Sync step to global state so HUDContainer can check it
    const setStep = (newStep) => {
        setStepLocal(newStep);
        dispatch({ type: 'UPDATE_GAUNTLET_STATE', payload: { step: newStep } });
    };

    const setWave = (newWave) => {
        setWaveLocal(newWave);
        dispatch({ type: 'UPDATE_GAUNTLET_STATE', payload: { wave: newWave } });
    };

    // Global TAB key handler for screen flipping in gauntlet mode
    useEffect(() => {
        const handleKeyDown = (e) => {
            // TAB key flips the screen throughout gauntlet mode
            if (e.key === 'Tab') {
                e.preventDefault();
                dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' });
            }
        };

        // Only add listener when gauntlet mode is active
        if (state.gauntletModeActive) {
            window.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [state.gauntletModeActive, dispatch]);

    // Initialize theme and shop on first load or when wave changes (before hub)
    // Use a ref to prevent infinite loops - only prepare once per hub entry
    const hubPreparedRef = React.useRef(false);
    const lastPreparedWaveRef = React.useRef(0);

    useEffect(() => {
        const prepareHub = async () => {
            // If we are in the hub and haven't prepared for this wave yet
            if (step === 'hub' && (!hubPreparedRef.current || lastPreparedWaveRef.current !== wave)) {
                hubPreparedRef.current = true;
                lastPreparedWaveRef.current = wave;

                // For curated encounters, preview the next encounter
                if (useCuratedEncounters && wave <= 10) {
                    const nextEncounter = getNextEncounter(wave);
                    if (nextEncounter) {
                        // Set a preview theme based on the encounter
                        setNextWaveTheme({
                            id: nextEncounter.theme,
                            name: nextEncounter.name,
                            description: nextEncounter.description,
                        });
                    }
                } else {
                    // Fall back to random theme for waves beyond 10
                    const theme = generateTheme();
                    setNextWaveTheme(theme);
                }
                // Generate Shop - refresh every wave
                const inventory = await generateShopInventory(wave);
                setShopInventory(inventory);

                // Generate Merchant Inventories - refresh every rest phase with a unique seed
                // Use wave + timestamp to ensure unique inventory each rest phase
                const newSeed = `rest-${wave}-${Date.now()}`;
                setRestPhaseSeed(newSeed);

                // Generate inventory for all merchants using "party" as playerId (shared party inventory)
                const allMerchants = getAllMerchantInventories('party', wave, {
                    previousPurchases: gauntlet?.state?.merchantPreviousPurchases || []
                });
                setMerchantInventories(allMerchants);

                // Also store in GauntletContext for access from GauntletPlayerHUD
                if (gauntlet?.setMerchantInventories) {
                    gauntlet.setMerchantInventories(allMerchants);
                }

                console.log('[GauntletManager] Generated merchant inventories for rest phase:',
                    Object.entries(allMerchants).map(([id, m]) => `${m.name}: ${m.inventory.length} items`).join(', ')
                );
            } else if (step !== 'hub') {
                // Reset the flag when leaving hub
                hubPreparedRef.current = false;
            }
        };
        prepareHub();
    }, [step, wave, useCuratedEncounters]);

    // Backstories mapping (simple for now)
    const backstories = {
        'Fighter': "Captured while defending a caravan against a Drow raiding party. Your strength amused them.",
        'Cleric': "Captured while tending the wounded after a goblinoid raid. They mocked your gods as they dragged you down.",
        'Rogue': "Caught stealing from a Drow merchant on the surface. A fatal mistake.",
        'Wizard': "Trapped by a cursed mirror illusion you failed to unravel. Now you serve as entertainment.",
        'Barbarian': "Brought here in chains after slaying a dozen slavers. They want to see if you can slay a hundred more.",
        'Monk': "Brought here in disgrace after refusing a ruling matron’s order.",
        'Paladin': "Your oath was tested, and you were overwhelmed by sheer numbers. Your faith is your only weapon left.",
        'Ranger': "Hunted in the Underdark tunnels for sport, then captured when you finally collapsed from exhaustion.",
        'Bard': "Your song insulted a high priestess. Now you must sing with your blade.",
        'Druid': "Captured protecting a sacred grove. They burned it before your eyes.",
        'Sorcerer': "Your wild magic surged at the wrong moment, teleporting you directly into a Drow patrol."
    };

    const handleIntroContinue = () => {
        setStep('selection');
    };

    const handleSelectionComplete = async (selectedSlots) => {
        // Store the selected characters with their full info for the story intro
        const coopHeroes = await getCoopHeroes();
        const fullCharacterData = {};

        // Reset game state for gauntlet first
        dispatch({ type: 'RESET_GAME_FOR_GAUNTLET' });

        ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'].forEach(corner => {
            const slotData = selectedSlots[corner];
            if (slotData) {
                const baseHero = coopHeroes.find(h => h.id === slotData.id);
                if (baseHero) {
                    fullCharacterData[corner] = {
                        id: slotData.id,
                        name: slotData.name,
                        originalName: slotData.originalName || baseHero.name,
                        race: baseHero.race,
                        class: baseHero.class || baseHero.characterClass,
                        portrait: slotData.portrait || baseHero.images?.portrait,
                        baseHero: baseHero // Keep reference for later
                    };

                    // Add character to playerCharacters immediately so HUDs can display them
                    const newHero = {
                        ...baseHero,
                        name: slotData.name,
                        hudCorner: corner, // Use camelCase format for consistency
                        // Keep full inventory/equipment for now - will reset after tutorial
                    };

                    dispatch({ type: 'ADD_PLAYER_CHARACTER', payload: newHero });

                    console.log(`[GauntletManager] Added character ${slotData.name} to corner ${corner}`);
                }
            }
        });

        setSelectedCharacters(fullCharacterData);
        setStep('story_intro');
    };

    const handleStoryComplete = () => {
        // Transition to tutorial fight instead of directly to hub
        setStep('tutorial_fight');
    };

    const handleTutorialComplete = () => {
        // Characters are already in playerCharacters from selection
        // Now update them for hub (reset inventory/equipment, spawn tokens)
        const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

        corners.forEach(corner => {
            const charData = selectedCharacters[corner];
            if (charData && charData.baseHero) {
                const baseHero = charData.baseHero;

                // Update existing character - reset inventory and equipment for hub
                // Update inventory items
                dispatch({
                    type: 'UPDATE_PC_FIELD',
                    payload: {
                        characterId: baseHero.id,
                        path: 'inventory.items',
                        value: []
                    }
                });

                // Update gold
                dispatch({
                    type: 'UPDATE_PC_FIELD',
                    payload: {
                        characterId: baseHero.id,
                        path: 'inventory.gold',
                        value: baseHero.inventory?.gp || 50
                    }
                });

                // Update equipment
                dispatch({
                    type: 'UPDATE_PC_FIELD',
                    payload: {
                        characterId: baseHero.id,
                        path: 'equipment',
                        value: {
                            armor: null, shield: null, mainHand: null, offHand: null,
                            ring1: null, ring2: null, necklace: null, cloak: null,
                            boots: null, gloves: null, belt: null, headband: null,
                            wondrous: []
                        }
                    }
                });

                // Spawn Token for hub
                let spawnX = 5, spawnY = 5;
                if (corner === 'topLeft') { spawnX = 4; spawnY = 4; }
                if (corner === 'topRight') { spawnX = 6; spawnY = 4; }
                if (corner === 'bottomLeft') { spawnX = 4; spawnY = 6; }
                if (corner === 'bottomRight') { spawnX = 6; spawnY = 6; }

                // Get the character from state to build token
                const character = state.playerCharacters.get(baseHero.id);
                if (character) {
                    const token = {
                        ...character,
                        gridX: spawnX,
                        gridY: spawnY,
                        isPlayer: true,
                        hp: character.hitPoints?.current || baseHero.hitPoints?.current,
                        maxHp: character.hitPoints?.max || baseHero.hitPoints?.max
                    };
                    dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });
                }
            }
        });

        // Update Settings
        updateSettings({
            showPlayerHUDs: true,
            fogOfWarEnabled: false, // Arena usually lit?
            showMusicWidget: true
        });

        setStep('hub');
    };

    const handleTutorialSkip = () => {
        // Same as complete, but gold is handled by TutorialFightManager (30 GP)
        handleTutorialComplete();
    };

    const handleToggleModifier = (modId) => {
        setSelectedModifiers(prev => {
            if (prev.includes(modId)) {
                return prev.filter(id => id !== modId);
            } else {
                return [...prev, modId];
            }
        });
    };

    const handleStartCombat = async () => {
        setIsLoadingCombat(true);

        // ===== CLEANUP FROM PREVIOUS FIGHT =====
        // 0. Clear all enemies from the last fight
        state.enemies.forEach(enemy => {
            dispatch({ type: 'REMOVE_CHARACTER', payload: enemy.id });
        });

        // Clear floor items from the last fight
        dispatch({ type: 'CLEAR_FLOOR_ITEMS' });

        // Clear combat log from previous fight
        dispatch({ type: 'CLEAR_COMBAT_LOG' });

        console.log('[GauntletManager] Cleared previous fight data - enemies and floor items removed');

        // ===== WAVE 1 FAVOR TUTORIAL =====
        // For wave 1 (fight 2), show the favor tutorial before continuing
        if (wave === 1 && !favorTutorialShown) {
            setShowFavorTutorial(true);
            setIsLoadingCombat(false);
            return; // Wait for tutorial to complete before continuing
        }

        // Continue with combat setup
        await startCombatAfterTutorial();
    };

    // Handle favor tutorial completion
    const handleFavorTutorialComplete = async () => {
        console.log('[GauntletManager] Favor tutorial completed');
        setShowFavorTutorial(false);
        setFavorTutorialShown(true);
        // Continue with combat setup
        await startCombatAfterTutorial();
    };

    // Handle favor tutorial skip
    const handleFavorTutorialSkip = async () => {
        console.log('[GauntletManager] Favor tutorial skipped');
        setShowFavorTutorial(false);
        setFavorTutorialShown(true);
        // Continue with combat setup
        await startCombatAfterTutorial();
    };

    // Separate function to start combat after favor tutorial (or skip it)
    const startCombatAfterTutorial = async () => {
        setIsLoadingCombat(true);

        let battleData;

        // 1. Generate Battle - Use curated encounters for waves 1-10, random after
        if (useCuratedEncounters && wave <= 10) {
            // Use curated pre-defined encounters
            battleData = await generateCuratedWave(wave, selectedModifiers);

            // Store encounter and arena data
            setCurrentEncounter(battleData.encounter);
            setCurrentArena(battleData.arena);

            // Set the arena map in game state
            if (battleData.arena) {
                dispatch({
                    type: 'SET_MAP',
                    payload: {
                        mapPath: battleData.arena.mapPath,
                        isVideo: battleData.arena.isVideo,
                        gridSize: battleData.arena.gridSize,
                    }
                });

                console.log(`[GauntletManager] Arena set: ${battleData.arena.name} (${battleData.arena.mapPath})`);
            }
        } else {
            // Fall back to random generation for waves beyond 10 or if curated is disabled
            const averageLevel = 3; // Fixed for Level 3 Co-op heroes for now
            battleData = await generateWave(wave, averageLevel, 4, selectedModifiers, nextWaveTheme);
        }

        // 2. Spawn Enemies
        battleData.enemies.forEach(enemy => {
            dispatch({ type: 'ADD_ENEMY', payload: enemy });
        });

        // 3. Announce Theme with encounter-specific announcer line
        const announcerLine = battleData.announcerLine || battleData.themeName;
        if (announcerLine) {
            setAnnouncerMsg({
                message: `Wave ${wave}`,
                subtext: announcerLine,
                type: 'warning'
            });

            dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                    sender: 'Announcer',
                    text: `Wave ${wave}: ${battleData.themeName}`,
                    type: 'system',
                    timestamp: Date.now()
                }
            });

            // Clear next theme so it regenerates for the *following* wave when we return to Hub
            setNextWaveTheme(null);
        }

        // 4. Apply Modifiers & Environment
        if (selectedModifiers.includes('mod_darkness')) {
            updateSettings({ fogOfWarEnabled: true });
        } else {
            updateSettings({ fogOfWarEnabled: false });
        }

        // Apply Player Conditions (e.g. Poison modifier)
        if (selectedModifiers.includes('mod_poison')) {
            state.playerCharacters.forEach(pc => {
                dispatch({
                    type: 'ADD_STATUS_EFFECT',
                    payload: {
                        characterId: pc.id,
                        effect: {
                            id: `poison-${Date.now()}`,
                            name: 'Poisoned',
                            description: '1d4 damage per turn',
                            duration: 5
                        }
                    }
                });
            });
        }

        // Apply Sponsor Boons
        if (activeSponsor) {
            const sponsor = SPONSORS.find(s => s.id === activeSponsor);
            if (sponsor && sponsor.effect) {
                state.playerCharacters.forEach(pc => {
                    dispatch({
                        type: 'ADD_STATUS_EFFECT',
                        payload: {
                            characterId: pc.id,
                            effect: {
                                id: `sponsor-${activeSponsor}-${Date.now()}`,
                                name: sponsor.effect.name,
                                description: sponsor.effect.description,
                                duration: 99, // Lasts entire wave
                                modifiers: sponsor.effect.modifiers
                            }
                        }
                    });
                });

                dispatch({
                    type: 'ADD_CHAT_MESSAGE',
                    payload: {
                        sender: 'Sponsor',
                        text: `House ${sponsor.name} grants their favor: ${sponsor.effect.name}`,
                        timestamp: Date.now()
                    }
                });

                setAnnouncerMsg({
                    message: `${sponsor.name} Pledged`,
                    subtext: sponsor.effect.name,
                    type: 'info'
                });
            }
        }

        // 5. Assign Secret Goals
        state.playerCharacters.forEach(pc => {
            const goal = getRandomGoal();
            assignSecretGoal(pc.id, goal);
            dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                    sender: 'System',
                    text: `${pc.name} received a secret goal! Check your HUD.`,
                    timestamp: Date.now()
                }
            });
        });

        // 6. Initialize Crowd Favor for each character
        // Reset global favor and initialize per-character favor with equipment bonuses
        updateGauntletState({ favor: 0 });

        // Initialize individual crowd favor for each player character
        // This calculates starting favor based on equipment, background, class, etc.
        state.playerCharacters.forEach(pc => {
            dispatch({
                type: 'INITIALIZE_CROWD_FAVOR',
                payload: {
                    characterId: pc.id,
                    character: pc
                }
            });
        });

        console.log('[GauntletManager] Initialized crowd favor for all player characters');

        setIsLoadingCombat(false);
        setStep('active');
    };

    const handleShop = () => {
        setShowPartyEquipment(true);
    };

    const handleSponsors = () => {
        setShowSponsors(true);
        setSelectedSponsorId(null); // Start at sponsor hub
    };

    const handleSelectSponsor = (factionId) => {
        setSelectedSponsorId(factionId);
    };

    const handleCloseSponsorVisit = () => {
        setSelectedSponsorId(null); // Go back to sponsor hub
    };

    const handleCloseSponsors = () => {
        setShowSponsors(false);
        setSelectedSponsorId(null);
    };

    /**
     * Handle mission selection from a sponsor
     * @param {Object} missionData - { characterId, factionId, missionId, mission }
     */
    const handleSelectMission = (missionData) => {
        const { characterId, factionId, missionId, mission } = missionData;

        console.log('[GauntletManager] Mission selected:', missionData);

        // Update player mission in GauntletContext
        if (gauntlet?.selectMission) {
            gauntlet.selectMission(characterId, factionId, missionId, mission);
        }

        // Also store in local state for game state persistence
        dispatch({
            type: 'UPDATE_GAUNTLET_STATE',
            payload: {
                playerMissions: {
                    ...(state.gauntletState?.playerMissions || {}),
                    [characterId]: {
                        missionStatus: 'pending',
                        selectedFaction: factionId,
                        selectedMission: missionId,
                        missionData: mission
                    }
                }
            }
        });

        // Notify player
        notifications.success(`Mission Accepted: ${mission.name}`, { duration: 3000 });

        dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
                sender: 'System',
                text: `Mission accepted: "${mission.name}" for ${FACTION_DATA[factionId]?.name || factionId}`,
                timestamp: Date.now()
            }
        });

        // Close the sponsor visit screen after accepting
        setSelectedSponsorId(null);
    };

    /**
     * Handle starting a faction quest
     * @param {Object} quest - Quest data from QuestRegistry
     */
    const handleStartQuest = (quest) => {
        console.log('[GauntletManager] Starting faction quest:', quest);

        if (gauntlet?.startFactionQuest) {
            gauntlet.startFactionQuest(
                quest.id,
                quest.factionId,
                quest.tier,
                quest
            );

            // Close the sponsor screens
            setShowSponsors(false);
            setSelectedSponsorId(null);
        }
    };

    /**
     * Handle faction standing changes
     * @param {string} factionId - Faction ID
     * @param {number} amount - Standing change amount
     */
    const handleStandingChange = (factionId, amount) => {
        if (gauntlet?.updateStanding) {
            gauntlet.updateStanding(factionId, amount);
        }

        // Also update in game state
        const currentStandings = state.gauntletState?.factionStandings || gauntlet?.state?.factionStandings || {};
        const newStanding = Math.max(-100, Math.min(100, (currentStandings[factionId] || 10) + amount));

        dispatch({
            type: 'UPDATE_GAUNTLET_STATE',
            payload: {
                factionStandings: {
                    ...currentStandings,
                    [factionId]: newStanding
                }
            }
        });
    };

    /**
     * Handle Long Rest - Full recovery between waves (FREE in Gauntlet mode)
     * Restores: HP, spell slots, status effects, feature uses
     */
    const handleRest = () => {
        // Long Rest - Free in Gauntlet mode (between waves)
        state.playerCharacters.forEach(char => {
            // 1. Restore HP to max
            const maxHp = char.hitPoints?.max || char.maxHp || 100;
            dispatch({
                type: 'UPDATE_HP',
                payload: {
                    entityId: char.id,
                    newHp: maxHp
                }
            });

            // Also update character's hitPoints directly using UPDATE_PC_FIELD
            dispatch({
                type: 'UPDATE_PC_FIELD',
                payload: {
                    characterId: char.id,
                    path: 'hitPoints.current',
                    value: char.hitPoints?.max || maxHp
                }
            });

            // 2. Restore all spell slots
            if (char.spellcasting?.spellSlots) {
                dispatch({
                    type: 'LONG_REST_SPELLS',
                    payload: { characterId: char.id }
                });
            }

            // 3. Clear all status effects
            dispatch({
                type: 'CLEAR_STATUS_EFFECTS',
                payload: { characterId: char.id }
            });

            // 4. Restore all features (both short rest and long rest)
            dispatch({
                type: 'LONG_REST_FEATURES',
                payload: { characterId: char.id }
            });

            // 5. Restore hit dice (half of total, minimum 1)
            if (char.hitDice) {
                const hitDiceToRestore = Math.max(1, Math.floor(char.hitDice.total / 2));
                const newCurrent = Math.min(char.hitDice.total, (char.hitDice.current || 0) + hitDiceToRestore);
                dispatch({
                    type: 'UPDATE_PC_FIELD',
                    payload: {
                        characterId: char.id,
                        path: 'hitDice.current',
                        value: newCurrent
                    }
                });
            }
        });

        // Notify players
        dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
                sender: 'System',
                text: 'Party completed a Long Rest! HP, spell slots, and abilities restored.',
                timestamp: Date.now()
            }
        });

        setAnnouncerMsg({
            message: "Long Rest Complete",
            subtext: "All resources restored",
            type: 'info'
        });
    };

    /**
     * Handle Level Up for all characters
     * @param {number} newLevel - The new level for all characters
     */
    const handleLevelUp = (newLevel) => {
        state.playerCharacters.forEach(char => {
            // Get character class and constitution modifier
            const characterClass = char.characterClass || char.class || 'Fighter';
            const conScore = char.abilityScores?.constitution
                ? (char.abilityScores.constitution.base || 10) + (char.abilityScores.constitution.bonus || 0)
                : 10;
            const conMod = Math.floor((conScore - 10) / 2);

            // Calculate HP increase
            const hpIncrease = calculateLevelUpHP(characterClass, conMod);
            const newMaxHp = (char.hitPoints?.max || 20) + hpIncrease;
            const newCurrentHp = (char.hitPoints?.current || 20) + hpIncrease;

            // Get new spell slots
            const newSpellSlots = getSpellSlots(characterClass, newLevel);

            // Build updates object
            const updates = {
                level: newLevel,
                hitPoints: {
                    ...char.hitPoints,
                    max: newMaxHp,
                    current: newCurrentHp
                },
                hitDice: {
                    ...char.hitDice,
                    total: newLevel,
                    current: (char.hitDice?.current || 0) + 1 // Gain one hit die
                }
            };

            // Update spell slots if character has spellcasting
            if (char.spellcasting) {
                updates.spellcasting = {
                    ...char.spellcasting,
                    spellSlots: newSpellSlots
                };
            }

            // Dispatch the updates using UPDATE_PC_FIELD for each field
            // Update level
            dispatch({
                type: 'UPDATE_PC_FIELD',
                payload: {
                    characterId: char.id,
                    path: 'level',
                    value: newLevel
                }
            });

            // Update hit points
            dispatch({
                type: 'UPDATE_PC_FIELD',
                payload: {
                    characterId: char.id,
                    path: 'hitPoints',
                    value: {
                        ...char.hitPoints,
                        max: newMaxHp,
                        current: newCurrentHp
                    }
                }
            });

            // Update hit dice
            dispatch({
                type: 'UPDATE_PC_FIELD',
                payload: {
                    characterId: char.id,
                    path: 'hitDice',
                    value: {
                        ...char.hitDice,
                        total: newLevel,
                        current: (char.hitDice?.current || 0) + 1
                    }
                }
            });

            // Update spell slots if character has spellcasting
            if (char.spellcasting) {
                dispatch({
                    type: 'UPDATE_PC_FIELD',
                    payload: {
                        characterId: char.id,
                        path: 'spellcasting',
                        value: {
                            ...char.spellcasting,
                            spellSlots: newSpellSlots
                        }
                    }
                });
            }

            console.log(`[GauntletManager] Leveled up ${char.name} to level ${newLevel}. HP: ${newMaxHp} (+${hpIncrease})`);
        });

        // Notify players
        dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
                sender: 'System',
                text: `Level Up! All party members are now Level ${newLevel}!`,
                timestamp: Date.now()
            }
        });

        // Show announcer message
        setAnnouncerMsg({
            message: `LEVEL UP!`,
            subtext: `Party reaches Level ${newLevel}`,
            type: 'victory'
        });

        // Update gauntlet state to indicate level up is available (for HUD panels)
        dispatch({
            type: 'UPDATE_GAUNTLET_STATE',
            payload: {
                pendingLevelUp: newLevel,
                levelUpWave: wave
            }
        });

        // Clear pending level up after processing
        setPendingLevelUp(null);
    };

    const handleBuyItem = (item) => {
        // Logic to buy item: check gold of first char (or selected), deduct, add item
        // Simplified: Just add to first character for now as party inventory is not fully unified
        const pc = Array.from(state.playerCharacters.values())[0];
        if (pc) {
            const currentGold = pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0;
            if (currentGold >= item.cost) {
                dispatch({
                    type: 'UPDATE_PC_CURRENCY',
                    payload: {
                        characterId: pc.id,
                        currencyType: 'gold',
                        value: currentGold - item.cost
                    }
                });

                // Add item to inventory
                // Construct full item object
                const newItem = {
                    id: `shop-${item.id}-${Date.now()}`,
                    name: item.name,
                    type: item.type,
                    description: item.description,
                    equipped: false
                };

                dispatch({
                    type: 'ADD_INVENTORY_ITEM',
                    payload: {
                        characterId: pc.id,
                        item: newItem
                    }
                });

                // Feedback?
                dispatch({
                    type: 'ADD_CHAT_MESSAGE',
                    payload: {
                        sender: 'Shopkeeper',
                        text: `Bought ${item.name} for ${item.cost} GP.`,
                        timestamp: Date.now()
                    }
                });

            } else {
                alert("Not enough gold!");
            }
        }
    };

    // Banter Logic - Monitor Chat Logs for events
    useEffect(() => {
        if (step !== 'active') return;

        const logs = state.rightPanel.chatLogs;
        if (logs.length === 0) return;

        const lastLog = logs[logs.length - 1];
        // Avoid duplicate triggers (simple timestamp check or ID if available)
        // We rely on the fact that logs updates trigger this effect

        // Trigger Banter?
        // We need to parse the log text or rely on structured data if available.
        // Ideally the log object has metadata. Assuming standard log structure.

        let category = null;
        let sourceName = null; // Name of character speaking

        if (lastLog.text.includes('Critical Hit!')) category = 'CRIT';
        else if (lastLog.text.includes('Miss!')) category = 'MISS';
        else if (lastLog.text.includes('defeated')) category = 'KILL';
        else if (lastLog.text.includes('Healed')) category = 'HEAL';

        // Find the source character
        if (category) {
            // Find character by name in log text or sender
            // Sender usually is the character name
            sourceName = lastLog.sender;

            const character = state.playerCharacters.get(Array.from(state.playerCharacters.keys()).find(key => {
                return state.playerCharacters.get(key).name === sourceName;
            }));

            if (character) {
                // Generate Line
                const text = getBanterLine(category, character.class);

                // Add Bubble
                const id = Date.now();
                const bubble = {
                    id,
                    text,
                    characterId: character.id,
                    duration: 3000
                };

                setActiveBubbles(prev => [...prev, bubble]);

                // Cleanup
                setTimeout(() => {
                    setActiveBubbles(prev => prev.filter(b => b.id !== id));
                }, 3000);
            }
        }

    }, [state.rightPanel.chatLogs, step, state.playerCharacters]);

    // Monitor combat state to return to Hub & Award Gold
    useEffect(() => {
        if (step === 'active' && state.combatState === 'inactive') {
            // Check if all enemies are dead
            const enemiesAlive = state.enemies.some(e => e.hp > 0);
            // Ensure we actually spawned enemies (combat might be inactive initially before spawn)
            const enemiesExist = state.enemies.length > 0;

            if (!enemiesAlive && enemiesExist) {
                // Victory!
                // Trigger Victory Banter
                const pcKeys = Array.from(state.playerCharacters.keys());
                if (pcKeys.length > 0) {
                    const randomPC = state.playerCharacters.get(pcKeys[Math.floor(Math.random() * pcKeys.length)]);
                    const text = getBanterLine('VICTORY', randomPC.class);
                    const id = Date.now();
                    setActiveBubbles(prev => [...prev, { id, text, characterId: randomPC.id, duration: 4000 }]);
                    setTimeout(() => setActiveBubbles(prev => prev.filter(b => b.id !== id)), 4000);
                }

                const baseGold = 50 * wave;
                const favorBonus = Math.floor(baseGold * (state.gauntletState.favor / 100));
                const totalReward = baseGold + favorBonus;

                // Remove Sponsor Effects
                if (activeSponsor) {
                    state.playerCharacters.forEach(pc => {
                        // Ideally we track effect IDs to remove exact ones, but clear all "sponsor-*" effects?
                        // Context action 'REMOVE_STATUS_EFFECT' needs an ID.
                        // We can filter effects in PC state.
                        // For now, let's iterate and remove effects that start with 'sponsor-'
                        if (pc.statusEffects) {
                            pc.statusEffects.forEach(ef => {
                                if (ef.id.startsWith('sponsor-')) {
                                    dispatch({ type: 'REMOVE_STATUS_EFFECT', payload: { characterId: pc.id, effectId: ef.id } });
                                }
                            });
                        }
                    });
                    setActiveSponsor(null); // Reset sponsor selection
                }

                // Distribute Gold
                state.playerCharacters.forEach(pc => {
                    const currentGold = pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0;
                    dispatch({
                        type: 'UPDATE_PC_CURRENCY',
                        payload: {
                            characterId: pc.id,
                            currencyType: 'gold',
                            value: currentGold + totalReward
                        }
                    });
                });

                dispatch({
                    type: 'ADD_CHAT_MESSAGE',
                    payload: {
                        sender: 'System',
                        text: `Wave ${wave} Complete! Earned ${totalReward} GP per hero.`,
                        timestamp: Date.now()
                    }
                });

                // Delay return to Hub to show Victory message
                setAnnouncerMsg({
                    message: "VICTORY!",
                    subtext: `Wave ${wave} Cleared - ${totalReward} GP Earned`,
                    type: 'victory'
                });

                // Check for level up trigger
                const newLevel = LEVEL_UP_WAVES[wave];
                if (newLevel) {
                    console.log(`[GauntletManager] Wave ${wave} completed - Level up triggered! New level: ${newLevel}`);
                    setPendingLevelUp(newLevel);
                }

                setTimeout(() => {
                    // Process level up if pending
                    if (newLevel) {
                        handleLevelUp(newLevel);
                    }

                    setWave(prev => prev + 1);
                    setShopInventory([]); // Clear shop to force refresh next hub
                    setStep('hub');
                }, 4000);
            }
        }
    }, [state.combatState, state.enemies, step, wave, state.gauntletState.favor, state.playerCharacters, dispatch]);

    if (!state.gauntletModeActive) return null;

    return (
        <div className={`gauntlet-overlay ${step === 'active' || step === 'tutorial_fight' ? 'active-combat' : ''}`}>
            {step === 'active' && <CrowdFavorBar favor={state.gauntletState.favor} />}
            {step === 'intro' && <GauntletIntro onContinue={handleIntroContinue} />}
            {step === 'selection' && (
                <DemoCharacterSelection
                    onContinue={handleSelectionComplete}
                    onBack={() => setStep('intro')}
                />
            )}
            {step === 'story_intro' && selectedCharacters && (
                <GauntletStoryIntro
                    selectedCharacters={selectedCharacters}
                    onComplete={handleStoryComplete}
                />
            )}
            {step === 'tutorial_fight' && selectedCharacters && (
                <TutorialFightManager
                    selectedCharacters={selectedCharacters}
                    onComplete={handleTutorialComplete}
                    onSkip={handleTutorialSkip}
                />
            )}
            {step === 'hub' && (
                <>
                    <RestPhaseScreen
                        onStartCombat={handleStartCombat}
                        onShop={handleShop}
                        onRest={handleRest}
                        onSponsors={handleSponsors}
                        merchantInventories={merchantInventories}
                        restPhaseSeed={restPhaseSeed}
                        isRotated={state.battlemapRotation === 180}
                    />
                    {showPartyEquipment && (
                        <PartyEquipmentPanel
                            onClose={() => setShowPartyEquipment(false)}
                            isRotated={state.battlemapRotation === 180}
                        />
                    )}
                    {showSponsors && !selectedSponsorId && (
                        <div className="gauntlet-panel-overlay">
                            <SponsorHubPanel
                                factionStandings={gauntlet?.state?.groupFactionStandings || state.gauntletState?.groupFactionStandings || {}}
                                playerMissions={gauntlet?.state?.playerMissions || {}}
                                onSelectSponsor={handleSelectSponsor}
                                onClose={handleCloseSponsors}
                                isRotated={state.battlemapRotation === 180}
                            />
                        </div>
                    )}
                    {showSponsors && selectedSponsorId && (
                        <div className="gauntlet-panel-overlay">
                            <SponsorVisitScreen
                                factionId={selectedSponsorId}
                                character={Array.from(state.playerCharacters.values())[0]}
                                factionStandings={gauntlet?.state?.groupFactionStandings || state.gauntletState?.groupFactionStandings || {}}
                                waveNumber={wave}
                                playerMission={
                                    // Get the current player's mission (first character for now)
                                    (gauntlet?.state?.playerMissions || state.gauntletState?.playerMissions || {})[
                                    Array.from(state.playerCharacters.values())[0]?.id
                                    ]
                                }
                                onSelectMission={handleSelectMission}
                                onOpenGifts={() => console.log('Open gifts interface - TODO')}
                                onOpenGroupMission={() => console.log('Open group mission - TODO')}
                                onStandingChange={handleStandingChange}
                                onStartQuest={handleStartQuest}
                                onBack={handleCloseSponsorVisit}
                                onClose={handleCloseSponsors}
                                isRotated={state.battlemapRotation === 180}
                            />
                        </div>
                    )}
                </>
            )}
            {/* Faction Quest Screen - shown when a quest is active */}
            {gauntlet?.state?.factionQuest?.active && (() => {
                const quest = getQuest(gauntlet.state.factionQuest.active.questId);
                const currentSceneIndex = gauntlet.state.factionQuest.currentSceneIndex || 0;
                const currentScene = quest?.scenes?.[currentSceneIndex];
                return (
                    <div className="gauntlet-panel-overlay faction-quest-active">
                        <QuestCentralDisplay
                            quest={quest}
                            questState={gauntlet.state.factionQuest}
                            currentScene={currentScene}
                            partyMembers={Array.from(state.playerCharacters.values())}
                            onAdvanceScene={(sceneId, index) => gauntlet.advanceQuestScene(sceneId, index)}
                            onChallengeComplete={(result) => {
                                gauntlet.recordQuestChallenge(result.challengeId, result.success, result.characterId);
                                if (result.successPoints) gauntlet.addQuestSuccessPoints(result.successPoints, result.characterId);
                                if (result.meterChange) gauntlet.updateQuestMeter(result.meterChange);
                            }}
                            onChoiceSelected={(choiceId, characterId) => gauntlet.recordQuestChoice(choiceId, characterId)}
                            onQuestComplete={(outcome, rewards) => gauntlet.completeFactionQuest(outcome, rewards)}
                            onAbortQuest={() => gauntlet.abortFactionQuest()}
                            factionColor={gauntlet.state.factionQuest.active.factionId === 'house_xilraen' ? '#9b59b6' : '#3498db'}
                            isRotated={state.battlemapRotation === 180}
                        />
                    </div>
                );
            })()}

            {/* Favor Tutorial Overlay - shown before wave 1 combat */}
            {showFavorTutorial && (
                <FavorTutorialOverlay
                    onComplete={handleFavorTutorialComplete}
                    onSkip={handleFavorTutorialSkip}
                />
            )}

            {/* active step just renders bubbles & overlay */}
            {step === 'active' && (
                <>
                    {/* Debug Button */}
                    <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', zIndex: 1000 }}>
                        <button className="gauntlet-btn" onClick={() => setStep('hub')}>Return to Hub (Debug)</button>
                    </div>

                    {/* Speech Bubbles Overlay */}
                    {activeBubbles.map(bubble => {
                        const char = state.characters.find(c => c.id === bubble.characterId);
                        if (!char) return null;
                        // We need grid position. state.characters has gridX/gridY
                        return (
                            <SpeechBubble
                                key={bubble.id}
                                text={bubble.text}
                                x={char.gridX}
                                y={char.gridY}
                                duration={bubble.duration}
                                gridSize={state.gridSize || 60}
                            />
                        );
                    })}

                    {/* Announcer Overlay */}
                    {announcerMsg && (
                        <AnnouncerOverlay
                            message={announcerMsg.message}
                            subtext={announcerMsg.subtext}
                            type={announcerMsg.type}
                            onComplete={() => setAnnouncerMsg(null)}
                        />
                    )}
                </>
            )}
        </div>
    );
};

export default GauntletManager;
