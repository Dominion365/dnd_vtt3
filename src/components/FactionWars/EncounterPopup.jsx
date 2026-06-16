/**
 * EncounterPopup.jsx — Random encounter popup with skill check resolution
 * 
 * Uses FactionWarsPopup for HUD-anchored draggable positioning.
 */

import React, { useState } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { useGame } from '../../context/GameContext/index.js';
import FactionWarsPopup from './FactionWarsPopup';

const EncounterPopup = () => {
    const factionWars = useFactionWars();
    const { state: gameState, dispatch } = useGame();
    const encounter = factionWars.state.activeEncounter;
    const [resolved, setResolved] = useState(false);
    const [success, setSuccess] = useState(null);

    if (!encounter) return null;

    const charData = gameState.playerCharacters?.get?.(encounter.characterId);

    const handleSkillCheck = (pass) => {
        setResolved(true);
        setSuccess(pass);

        const rewards = pass ? encounter.successRewards : encounter.failConsequences;
        if (rewards) {
            if (rewards.gold && encounter.characterId) {
                const buyer = gameState.playerCharacters?.get?.(encounter.characterId);
                const currentGold = buyer?.inventory?.gold || buyer?.inventory?.gp || buyer?.gold || 0;
                const newGold = Math.max(0, currentGold + rewards.gold);
                dispatch({ type: 'UPDATE_PC_CURRENCY', payload: { characterId: encounter.characterId, value: newGold } });
            }
            if (rewards.reputation) {
                for (const [meter, amount] of Object.entries(rewards.reputation)) {
                    factionWars.updateReputation(meter, amount);
                }
            }
            if (rewards.factionStanding) {
                for (const [fid, amount] of Object.entries(rewards.factionStanding)) {
                    factionWars.updateFactionStanding(fid, amount);
                }
            }
            if (rewards.item && encounter.characterId) {
                dispatch({
                    type: 'ADD_INVENTORY_ITEM', payload: {
                        characterId: encounter.characterId,
                        item: { ...rewards.item, id: `enc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, equipped: false, quantity: 1 }
                    }
                });
            }
        }

        factionWars.logActivity({
            type: 'event',
            icon: encounter.icon || '⚡',
            text: `${pass ? '✅' : '❌'} ${encounter.title}: ${pass ? 'Success!' : 'Failed.'}`,
            characterId: encounter.characterId,
        });
    };

    const handleClose = () => {
        setResolved(false);
        setSuccess(null);
        factionWars.resolveEncounter();
    };

    return (
        <FactionWarsPopup
            characterId={encounter.characterId}
            title={encounter.title}
            icon={encounter.icon}
            onClose={resolved ? handleClose : undefined}
            width={320}
        >
            <div className="encounter-type-badge-row">
                <span className={`encounter-type-badge ${encounter.type}`}>{encounter.type}</span>
            </div>

            <p className="encounter-description">{encounter.description}</p>

            {!resolved && (
                <>
                    {encounter.skill && (
                        <div className="encounter-skill-check">
                            <span>🎲 {encounter.skill} check (DC {encounter.dc})</span>
                        </div>
                    )}
                    <div className="encounter-actions">
                        <button className="encounter-btn success" onClick={() => handleSkillCheck(true)}>
                            ✅ {encounter.skill ? `Pass (${encounter.skill} ≥ ${encounter.dc})` : 'Accept'}
                        </button>
                        <button className="encounter-btn fail" onClick={() => handleSkillCheck(false)}>
                            ❌ {encounter.skill ? `Fail (${encounter.skill} < ${encounter.dc})` : 'Decline'}
                        </button>
                    </div>
                </>
            )}

            {resolved && (
                <div className={`encounter-result ${success ? 'success' : 'fail'}`}>
                    <p>{success ? encounter.successText : encounter.failText}</p>
                    {success && encounter.successRewards?.gold && (
                        <span className="encounter-reward-tag">💰 {encounter.successRewards.gold > 0 ? '+' : ''}{encounter.successRewards.gold} gp</span>
                    )}
                    {!success && encounter.failConsequences?.gold && (
                        <span className="encounter-reward-tag negative">💰 {encounter.failConsequences.gold} gp</span>
                    )}
                    {success && encounter.successRewards?.lore && (
                        <span className="encounter-reward-tag lore">📜 {encounter.successRewards.lore}</span>
                    )}
                    <button className="encounter-close-btn" onClick={handleClose}>Continue</button>
                </div>
            )}
        </FactionWarsPopup>
    );
};

export default EncounterPopup;
