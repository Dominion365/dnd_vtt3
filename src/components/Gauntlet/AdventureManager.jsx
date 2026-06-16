import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import AdventureIntro from './AdventureIntro';
import AdventureCharacterSelection from './AdventureCharacterSelection';
import './Gauntlet.css';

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

    const handleSelectionComplete = (selectedSlots) => {
        console.log('[AdventureManager] Selection complete:', selectedSlots);

        // Convert selectedSlots to character data and dispatch actions
        // This is similar to GauntletManager's handleSelectionComplete logic
        const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

        // First, clear any existing characters to start fresh
        dispatch({ type: 'RESET_GAME_FOR_ADVENTURE' });

        // For each filled slot, update HUD settings with 'gold' tint and character ID
        corners.forEach(corner => {
            const selection = selectedSlots[corner];
            if (selection) {
                // Update HUD settings for this corner to use gold by default
                dispatch({
                    type: 'UPDATE_GAUNTLET_HUD_SETTINGS',
                    payload: {
                        corner,
                        settings: {
                            assignedCharacterId: selection.id,
                            colorTint: 'gold', // Set to gold for Adventure Mode
                            diceMode: 'digital',
                            fontSize: 'medium'
                        }
                    }
                });
            }
        });

        setStep('active');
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
            {/* GameBoard is handled by App.jsx based on adventureModeActive and step */}
        </div>
    );
};

export default AdventureManager;
