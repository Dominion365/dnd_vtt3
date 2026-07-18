import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import AdventureIntro from './AdventureIntro';
import AdventureCharacterSelection from './AdventureCharacterSelection';
import AdventurePlacePanel from './AdventurePlacePanel';
import AdventureNarrationManager from './AdventureNarrationManager';
import { getCoopHeroes } from '../../config/coopHeroes';
import {
    DEMO_VILLAGE_BUILDING_ZONES,
    DEMO_VILLAGE_MAP,
    DEMO_VILLAGE_MAP_DATA,
    DEMO_VILLAGE_START_POSITIONS,
    createDemoVillageAdventureState
} from '../../data/adventure/demoVillageAdventure';
import './Gauntlet.css';

const SHOW_ADVENTURE_PLACE_LAYER = false;

const AdventureManager = () => {
    const { state, dispatch, updateAdventureState } = useGame();

    // Use state.adventureState.step if it exists, otherwise default to local 'intro'
    const step = state.adventureState?.step || 'intro';

    const setStep = (newStep) => {
        updateAdventureState({ step: newStep });
    };

    const handleIntroContinue = () => {
        setStep('selection');
    };

    const handleSelectionComplete = async (selectedSlots) => {
        console.log('[AdventureManager] Selection complete:', selectedSlots);

        const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
        const spawnPoints = DEMO_VILLAGE_START_POSITIONS;
        const adventureParty = [];

        dispatch({ type: 'RESET_GAME_FOR_ADVENTURE' });
        dispatch({ type: 'SET_MAP', payload: DEMO_VILLAGE_MAP });
        dispatch({ type: 'LOAD_MAP_DATA', payload: DEMO_VILLAGE_MAP_DATA });
        dispatch({
            type: 'LOAD_ZONES_FROM_JSON',
            payload: {
                noTouchZones: [],
                monsterSpawnZones: [],
                playerSpawnZones: [],
                specialSpawnA: [],
                specialSpawnB: [],
                buildingEntryZones: DEMO_VILLAGE_BUILDING_ZONES
            }
        });
        dispatch({ type: 'CLEAR_ALL_ACTIVE_MORPH_ZONES' });
        dispatch({
            type: 'UPDATE_SETTINGS',
            payload: {
                showPlayerHUDs: true,
                fogOfWarEnabled: false,
                showGrid: true,
                showMusicWidget: true,
                physicalGridSize: null
            }
        });

        const coopHeroes = await getCoopHeroes();

        corners.forEach(corner => {
            const selection = selectedSlots[corner];
            if (selection) {
                const baseHero = coopHeroes.find(hero => hero.id === selection.id) || selection;
                const spawn = spawnPoints[corner];
                const hitPoints = baseHero.hitPoints || {};
                const maxHp = hitPoints.max || baseHero.maxHp || baseHero.hp || 10;
                const currentHp = hitPoints.current || baseHero.hp || maxHp;
                const portraitPath = baseHero.portraitPath || baseHero.images?.token || baseHero.images?.portrait || selection.portrait;

                const adventureHero = {
                    ...baseHero,
                    name: selection.name || baseHero.name,
                    hudCorner: corner.replace(/([A-Z])/g, '-$1').toLowerCase()
                };

                const token = {
                    ...adventureHero,
                    gridX: spawn.gridX,
                    gridY: spawn.gridY,
                    isPlayer: true,
                    hp: currentHp,
                    maxHp,
                    hitPoints: {
                        ...hitPoints,
                        current: currentHp,
                        max: maxHp
                    },
                    portraitPath,
                    framePath: adventureHero.framePath
                };

                dispatch({ type: 'ADD_PLAYER_CHARACTER', payload: adventureHero });
                dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });
                adventureParty.push(token);
                dispatch({
                    type: 'UPDATE_GAUNTLET_HUD_SETTINGS',
                    payload: {
                        corner,
                        settings: {
                            assignedCharacterId: selection.id,
                            colorTint: 'gold', // Set to gold for Adventure Mode
                            diceMode: 'digital',
                            requireMoveConfirmation: true,
                            fontScale: 1,
                            fontSize: 'medium'
                        }
                    }
                });
            }
        });

        updateAdventureState(createDemoVillageAdventureState(adventureParty));
        if (adventureParty[0]) {
            dispatch({ type: 'SELECT_CHARACTER', payload: adventureParty[0] });
            dispatch({ type: 'RESET_TURN_STATE', payload: { characterId: adventureParty[0].id } });
        }
    };

    if (!state.adventureModeActive) return null;

    return (
        <div className={`gauntlet-overlay adventure-overlay ${step === 'active' ? 'active-adventure' : ''}`}>
            {step === 'intro' && <AdventureIntro onContinue={handleIntroContinue} />}
            {step === 'selection' && (
                <AdventureCharacterSelection
                    onContinue={handleSelectionComplete}
                    onBack={() => setStep('intro')}
                />
            )}
            {step === 'active' && (
                <>
                    <AdventureNarrationManager />
                    {SHOW_ADVENTURE_PLACE_LAYER && <AdventurePlacePanel />}
                </>
            )}
            {/* GameBoard is handled by App.jsx based on adventureModeActive and step */}
        </div>
    );
};

export default AdventureManager;
