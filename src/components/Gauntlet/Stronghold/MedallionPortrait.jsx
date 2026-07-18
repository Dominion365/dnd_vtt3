/**
 * MedallionPortrait.jsx - Character portrait inside a medallion frame
 * 
 * Displays a character's portrait positioned inside a gold, silver, or bronze
 * medallion frame for the Hall of Fame display.
 * 
 * Medallion images located at: /public/assets/campaign/gauntlet/overlays/medallion_tokens/
 */

import React from 'react';
import { getHeroTemplates } from '../../../config/coopHeroes';
import './MedallionPortrait.css';

const MEDALLION_PATHS = {
    gold: '/assets/campaign/gauntlet/overlays/medallion_tokens/gold_medallion_transparent.png',
    silver: '/assets/campaign/gauntlet/overlays/medallion_tokens/silver_medallion_transparent.png',
    bronze: '/assets/campaign/gauntlet/overlays/medallion_tokens/bronze_medallion_transparent.png'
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
 * @param {boolean} [props.preserveBannerRatio=false] - Use the artwork's native 3:5 banner ratio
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
    preserveBannerRatio = false,
    showRank = true,
    showName = true,
    contribution = null,
    className = '',
    onClick
}) => {
    const medallionPath = MEDALLION_PATHS[rank] || MEDALLION_PATHS.gold;
    const rankLabel = RANK_LABELS[rank] || '';
    
    const frameWidth = size;
    const frameHeight = preserveBannerRatio ? Math.round(size * (5 / 3)) : size;
    const portraitSize = Math.floor(size * (preserveBannerRatio ? 0.57 : 0.6));
    const portraitLeft = Math.floor(size * (preserveBannerRatio ? 0.215 : 0.2));
    const portraitTop = preserveBannerRatio
        ? Math.floor(frameHeight * 0.18)
        : Math.floor((size - portraitSize) / 2);
    
    return (
        <div 
            className={`medallion-portrait ${rank} ${preserveBannerRatio ? 'banner-ratio' : ''} ${className}`}
            style={{ width: frameWidth, height: frameHeight }}
            onClick={onClick}
        >
            {/* Medallion frame (background) */}
            <img 
                src={medallionPath}
                alt={`${rank} medallion`}
                className="medallion-frame"
                style={{ width: frameWidth, height: frameHeight }}
            />
            
            {/* Character portrait (centered inside medallion) */}
            <div 
                className="portrait-container"
                style={{
                    width: portraitSize,
                    height: portraitSize,
                    top: portraitTop,
                    left: portraitLeft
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

    const liveImage = character.images?.token ||
        character.tokenPath ||
        character.token ||
        character.portraitUrl ||
        character.images?.portrait ||
        character.portrait ||
        character.image ||
        (character.portraitPath ? `/assets/characterportraits/${character.portraitPath}` : null);

    if (liveImage) return liveImage;

    const templates = Object.values(getHeroTemplates());
    const characterClass = typeof character.characterClass === 'string'
        ? character.characterClass
        : character.characterClass?.name;
    const template = templates.find(entry => entry.name === character.name) ||
        templates.find(entry => characterClass && entry.characterClass === characterClass);

    // Check various portrait property names
    return template?.images?.token || template?.images?.portrait || null;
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
