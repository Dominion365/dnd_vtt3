/**
 * MoveConfirmDialog.jsx — Confirmation popup for character movement
 * 
 * Uses FactionWarsPopup for HUD-anchored draggable positioning.
 * Shows character portrait → district with confirm/cancel.
 */

import React from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { useGame } from '../../context/GameContext/index.js';
import { DISTRICTS } from './FactionWarsData';
import { getRemainingActions } from './ActionEconomy';
import { rollForEncounter } from './RandomEncounters';
import FactionWarsPopup from './FactionWarsPopup';

const MoveConfirmDialog = () => {
    const factionWars = useFactionWars();
    const { state: gameState } = useGame();
    const pendingMove = factionWars.state.pendingMove;

    if (!pendingMove) return null;

    const { charId, targetDistrictId } = pendingMove;
    const district = DISTRICTS[targetDistrictId];
    const charData = gameState.playerCharacters?.get?.(charId);
    const charActions = factionWars.state.characterActions[charId];
    const remaining = getRemainingActions(charActions);
    const canAfford = remaining >= 1;
    const currentDistrict = DISTRICTS[factionWars.state.characterDistricts[charId]];

    const handleConfirm = () => {
        if (!canAfford) return;
        factionWars.spendAction(charId, 1, 'move', `Moved to ${district.name}`);
        factionWars.confirmMove();
        factionWars.logActivity({
            type: 'movement',
            icon: '🚶',
            text: `${charData?.name || 'Character'} moved to ${district.name}`,
            characterId: charId,
        });
        // Roll for random encounter at the target district
        const encounter = rollForEncounter(targetDistrictId);
        if (encounter) {
            factionWars.setActiveEncounter({ ...encounter, characterId: charId, districtId: targetDistrictId });
        }
    };

    const handleCancel = () => {
        factionWars.cancelMove();
    };

    return (
        <FactionWarsPopup
            characterId={charId}
            title="Confirm Movement"
            icon="🚶"
            onClose={handleCancel}
            width={280}
        >
            {/* Character */}
            <div className="move-confirm-char">
                {charData?.image ? (
                    <img src={charData.image} alt={charData.name} className="move-confirm-portrait" />
                ) : (
                    <div className="move-confirm-placeholder">{(charData?.name || '?')[0]}</div>
                )}
                <span className="move-confirm-name">{charData?.name || 'Character'}</span>
            </div>

            {/* Arrow */}
            <div className="move-confirm-arrow">
                {currentDistrict && (
                    <span className="move-from">{currentDistrict.icon} {currentDistrict.shortName}</span>
                )}
                <span className="move-arrow-icon">→</span>
                <span className="move-to">{district.icon} {district.shortName}</span>
            </div>

            {/* Cost */}
            <div className={`move-confirm-cost ${!canAfford ? 'cannot-afford' : ''}`}>
                ⚡ 1 action {!canAfford && '(not enough actions!)'}
                <span className="move-actions-remaining">({remaining} remaining)</span>
            </div>

            {/* Buttons */}
            <div className="move-confirm-buttons" style={{ marginTop: 10 }}>
                <button className="move-cancel-btn" onClick={handleCancel}>Cancel</button>
                <button
                    className="move-confirm-btn"
                    onClick={handleConfirm}
                    disabled={!canAfford}
                >
                    ✅ Move
                </button>
            </div>
        </FactionWarsPopup>
    );
};

export default MoveConfirmDialog;
