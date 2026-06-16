/**
 * MedallionPortrait.jsx - Character portrait inside a medallion frame
 * 
 * Displays a character's portrait positioned inside a gold, silver, or bronze
 * medallion frame for the Hall of Fame display.
 * 
 * Medallion images located at: /public/assets/campaign/gauntlet/overlays/medallion_tokens/
 */

import React from 'react';
import './MedallionPortrait.css';

const MEDALLION_PATHS = {
    gold: '/assets/campaign/gauntlet/overlays/medallion_tokens/gold_medallion.webp',
    silver: '/assets/campaign/gauntlet/overlays/medallion_tokens/silver_medallion.webp',
    bronze: '/assets/campaign/gauntlet/overlays/medallion_tokens/bronze_medallion.webp'
};

const RANK_LABELS = {
    gold: '1st',
    silver: '2nd',
    bronze: '3rd'
};

/**
 * MedallionPortrait Component
 * 
 * @param {Object} props
 * @param {string} props.characterId - The character's ID
 * @param {string} props.characterName - Display name
 * @param {string} props.portraitUrl - URL to character portrait image
 * @param {'gold'|'silver'|'bronze'} props.rank - Which medallion to use
 * @param {number} [props.size=80] - Size in pixels
 * @param {boolean} [props.showRank=true] - Show rank label
 * @param {boolean} [props.showName=true] - Show character name below
 * @param {number} [props.contribution] - Optional contribution amount to display
 * @param {string} [props.className] - Additional CSS classes
 * @param {Function} [props.onClick] - Click handler
 */
const MedallionPortrait = ({
    characterId,
    characterName,
    portraitUrl,
    rank = 'gold',
    size = 80,
    showRank = true,
    showName = true,
    contribution = null,
    className = '',
    onClick
}) => {
    const medallionPath = MEDALLION_PATHS[rank] || MEDALLION_PATHS.gold;
    const rankLabel = RANK_LABELS[rank] || '';
    
    // Portrait is positioned inside the medallion circle
    // The medallion has a circular opening - portrait needs to be ~60% of medallion size
    // and centered within it
    const portraitSize = Math.floor(size * 0.6);
    const portraitOffset = Math.floor((size - portraitSize) / 2);
    
    return (
        <div 
            className={`medallion-portrait ${rank} ${className}`}
            style={{ width: size, height: size }}
            onClick={onClick}
        >
            {/* Medallion frame (background) */}
            <img 
                src={medallionPath}
                alt={`${rank} medallion`}
                className="medallion-frame"
                style={{ width: size, height: size }}
            />
            
            {/* Character portrait (centered inside medallion) */}
            <div 
                className="portrait-container"
                style={{
                    width: portraitSize,
                    height: portraitSize,
                    top: portraitOffset,
                    left: portraitOffset
                }}
            >
                {portraitUrl ? (
                    <img 
                        src={portraitUrl}
                        alt={characterName || characterId}
                        className="character-portrait"
                    />
                ) : (
                    <div className="portrait-placeholder">
                        {characterName?.charAt(0) || '?'}
                    </div>
                )}
            </div>
            
            {/* Rank badge */}
            {showRank && (
                <div className={`rank-badge ${rank}`}>
                    {rankLabel}
                </div>
            )}
            
            {/* Contribution amount */}
            {contribution !== null && (
                <div className="contribution-badge">
                    {contribution}g
                </div>
            )}
            
            {/* Character name */}
            {showName && characterName && (
                <div className="medallion-name">
                    {characterName}
                </div>
            )}
        </div>
    );
};

/**
 * Helper to get portrait URL for a character
 * Uses the same pattern as elsewhere in the codebase
 */
export const getCharacterPortraitUrl = (character) => {
    if (!character) return null;
    
    // Check various portrait property names
    return character.portraitUrl || 
           character.portrait || 
           character.image ||
           (character.portraitPath ? `/assets/characterportraits/${character.portraitPath}` : null);
};

/**
 * MedallionRow - Display multiple medallions in a row (for hall of fame)
 */
export const MedallionRow = ({ 
    contributors, 
    characters, 
    size = 80, 
    showContribution = true 
}) => {
    const getCharacter = (charId) => {
        if (Array.isArray(characters)) {
            return characters.find(c => c.id === charId || c.characterId === charId);
        }
        return characters?.[charId];
    };
    
    const ranks = ['gold', 'silver', 'bronze'];
    
    return (
        <div className="medallion-row">
            {contributors.slice(0, 3).map((contrib, index) => {
                const char = getCharacter(contrib.charId);
                return (
                    <MedallionPortrait
                        key={contrib.charId}
                        characterId={contrib.charId}
                        characterName={char?.name || contrib.charId}
                        portraitUrl={getCharacterPortraitUrl(char)}
                        rank={ranks[index]}
                        size={size}
                        showRank={true}
                        showName={true}
                        contribution={showContribution ? contrib.contribution : null}
                    />
                );
            })}
        </div>
    );
};

export default MedallionPortrait;
