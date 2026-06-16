/**
 * CalimportMapOverlay.jsx — Interactive district hotspots, faction icons,
 * and character tokens on the Calimport map
 * 
 * Renders clickable district regions, faction icons with glow effects,
 * and character portraits at their assigned districts. Supports selecting
 * a character and clicking a district to initiate movement.
 */

import React, { useMemo, useCallback } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { useGame } from '../../context/GameContext/index.js';
import { DISTRICTS, FACTIONS, FACTION_IDS } from './FactionWarsData';

const CalimportMapOverlay = ({ onDistrictClick }) => {
    const factionWars = useFactionWars();
    const { state: gameState } = useGame();
    const { state: fwState } = factionWars;

    // Compute faction icon styles based on influence
    const factionStyles = useMemo(() => {
        const styles = {};
        FACTION_IDS.forEach(id => {
            const faction = FACTIONS[id];
            const influence = fwState.factionInfluence[id] || 0;
            const standing = fwState.factionStandings[id] || 0;

            const glowIntensity = influence / 10;
            let glowColor = faction.color;
            if (standing > 0) glowColor = '#4CAF50';
            else if (standing < 0) glowColor = '#f44336';

            styles[id] = {
                filter: `drop-shadow(0 0 ${4 + glowIntensity * 12}px ${glowColor})`,
                opacity: 0.7 + glowIntensity * 0.3,
                transform: `scale(${0.9 + glowIntensity * 0.15})`,
            };
        });
        return styles;
    }, [fwState.factionInfluence, fwState.factionStandings]);

    // Group characters by district
    const charsByDistrict = useMemo(() => {
        const grouped = {};
        for (const [charId, distId] of Object.entries(fwState.characterDistricts || {})) {
            if (!grouped[distId]) grouped[distId] = [];
            grouped[distId].push(charId);
        }
        return grouped;
    }, [fwState.characterDistricts]);

    const selectedChar = fwState.selectedCharacterForMove;

    // Handle district click — either select for movement or open panel
    const handleDistrictClick = useCallback((districtId) => {
        if (selectedChar) {
            const currentDistrict = fwState.characterDistricts[selectedChar];
            if (currentDistrict === districtId) {
                // Same district — just deselect
                factionWars.selectCharacterForMove(null);
            } else {
                // Request move — show confirmation dialog
                factionWars.requestMove(selectedChar, districtId);
            }
        } else {
            onDistrictClick(districtId);
        }
    }, [selectedChar, fwState.characterDistricts, factionWars, onDistrictClick]);

    // Handle clicking a character token — select for movement
    const handleCharTokenClick = useCallback((e, charId) => {
        e.stopPropagation();
        if (selectedChar === charId) {
            factionWars.selectCharacterForMove(null);
        } else {
            factionWars.selectCharacterForMove(charId);
        }
    }, [selectedChar, factionWars]);

    return (
        <div className="calimport-map-overlay">
            {/* District Hotspot Regions */}
            {Object.values(DISTRICTS).map(district => {
                const isSelected = fwState.selectedDistrict === district.id;
                const isMoveTarget = selectedChar && fwState.characterDistricts[selectedChar] !== district.id;

                return (
                    <div
                        key={district.id}
                        className={`district-hotspot ${isSelected ? 'selected' : ''} ${isMoveTarget ? 'move-target' : ''}`}
                        style={{
                            left: `${district.mapPosition.x}%`,
                            top: `${district.mapPosition.y}%`,
                        }}
                        onClick={() => handleDistrictClick(district.id)}
                        title={selectedChar && isMoveTarget
                            ? `Move to ${district.name}`
                            : `${district.name} — ${district.tone}`
                        }
                    >
                        <div className="district-marker">
                            <span className="district-icon">{district.icon}</span>
                            <span className="district-label">{district.shortName}</span>
                        </div>
                        {isMoveTarget && (
                            <div className="move-indicator">🚶 Move Here</div>
                        )}
                    </div>
                );
            })}

            {/* Faction Icons at their home districts */}
            {FACTION_IDS.map(factionId => {
                const faction = FACTIONS[factionId];
                const district = DISTRICTS[faction.homeDistrict];
                if (!district) return null;

                const sameFactions = FACTION_IDS.filter(id => FACTIONS[id].homeDistrict === faction.homeDistrict);
                const offsetIndex = sameFactions.indexOf(factionId);
                const xOffset = offsetIndex * 5;

                return (
                    <div
                        key={factionId}
                        className="faction-icon-container"
                        style={{
                            left: `${district.mapPosition.x + xOffset + 3}%`,
                            top: `${district.mapPosition.y - 8}%`,
                            ...factionStyles[factionId],
                        }}
                        title={`${faction.name} (Influence: ${fwState.factionInfluence[factionId] || 0}, Standing: ${fwState.factionStandings[factionId] || 0})`}
                    >
                        <img
                            src={faction.icon}
                            alt={faction.shortName}
                            className="faction-icon-image"
                        />
                    </div>
                );
            })}

            {/* Character Tokens */}
            {Object.entries(charsByDistrict).map(([districtId, charIds]) => {
                const district = DISTRICTS[districtId];
                if (!district) return null;

                return charIds.map((charId, index) => {
                    const charData = gameState.playerCharacters?.get?.(charId);
                    if (!charData) return null;

                    const isSelectedForMove = selectedChar === charId;
                    const xOffset = (index - (charIds.length - 1) / 2) * 4;

                    return (
                        <div
                            key={charId}
                            className={`map-char-token ${isSelectedForMove ? 'selected' : ''}`}
                            style={{
                                left: `${district.mapPosition.x + xOffset}%`,
                                top: `${district.mapPosition.y + 6}%`,
                            }}
                            onClick={(e) => handleCharTokenClick(e, charId)}
                            title={`${charData.name || 'Character'} — Click to select for movement`}
                        >
                            {charData.image ? (
                                <img src={charData.image} alt={charData.name} className="map-char-portrait" />
                            ) : (
                                <div className="map-char-placeholder">
                                    {(charData.name || '?')[0]}
                                </div>
                            )}
                            <span className="map-char-name">{charData.name?.split(' ')[0] || '?'}</span>
                        </div>
                    );
                });
            })}
        </div>
    );
};

export default CalimportMapOverlay;
