/**
 * SkillPointPopup.jsx - Popup for assigning skill points after building contribution
 * 
 * Top 3 contributors get +2 skill points each (max +1 per skill).
 * This popup appears immediately after a building is completed.
 */

import React, { useState, useMemo } from 'react';
import { useGauntletOptional } from '../../../context/GauntletContext';
import MedallionPortrait, { getCharacterPortraitUrl } from './MedallionPortrait';
import './SkillPointPopup.css';

// Standard D&D skills
const SKILLS = [
    { id: 'acrobatics', name: 'Acrobatics', ability: 'DEX' },
    { id: 'animalHandling', name: 'Animal Handling', ability: 'WIS' },
    { id: 'arcana', name: 'Arcana', ability: 'INT' },
    { id: 'athletics', name: 'Athletics', ability: 'STR' },
    { id: 'deception', name: 'Deception', ability: 'CHA' },
    { id: 'history', name: 'History', ability: 'INT' },
    { id: 'insight', name: 'Insight', ability: 'WIS' },
    { id: 'intimidation', name: 'Intimidation', ability: 'CHA' },
    { id: 'investigation', name: 'Investigation', ability: 'INT' },
    { id: 'medicine', name: 'Medicine', ability: 'WIS' },
    { id: 'nature', name: 'Nature', ability: 'INT' },
    { id: 'perception', name: 'Perception', ability: 'WIS' },
    { id: 'performance', name: 'Performance', ability: 'CHA' },
    { id: 'persuasion', name: 'Persuasion', ability: 'CHA' },
    { id: 'religion', name: 'Religion', ability: 'INT' },
    { id: 'sleightOfHand', name: 'Sleight of Hand', ability: 'DEX' },
    { id: 'stealth', name: 'Stealth', ability: 'DEX' },
    { id: 'survival', name: 'Survival', ability: 'WIS' }
];

/**
 * SkillPointPopup Component
 * 
 * @param {Object} props
 * @param {Object} props.character - The character receiving skill points
 * @param {number} props.pointsToAssign - Number of skill points to assign (default 2)
 * @param {string} props.source - Source of the points (e.g., 'building_contribution')
 * @param {'gold'|'silver'|'bronze'} props.rank - Player's contribution rank
 * @param {string} props.buildingName - Name of the building that was completed
 * @param {boolean} props.isRotated - Whether the winner is seated at a top HUD
 * @param {Function} props.onConfirm - Called with { [skillId]: pointsAdded } when confirmed
 * @param {Function} props.onClose - Called when popup is closed
 */
const SkillPointPopup = ({
    character,
    pointsToAssign = 2,
    source = 'building_contribution',
    rank = 'gold',
    buildingName = '',
    isRotated = false,
    onConfirm,
    onClose
}) => {
    const gauntlet = useGauntletOptional();
    
    // Track allocated points: { [skillId]: pointsAdded }
    const [allocations, setAllocations] = useState({});
    
    // Calculate remaining points
    const pointsRemaining = useMemo(() => {
        const used = Object.values(allocations).reduce((sum, pts) => sum + pts, 0);
        return pointsToAssign - used;
    }, [allocations, pointsToAssign]);
    
    // Get character's current skill bonuses (if available)
    const getCurrentSkillBonus = (skillId) => {
        if (!character?.skills) return 0;
        const skill = character.skills[skillId];
        if (typeof skill === 'number') return skill;
        if (typeof skill === 'object') return skill.bonus || skill.value || 0;
        return 0;
    };
    
    // Get character's skill modification from previous stronghold awards
    const getStrongholdBonus = (skillId) => {
        const bonuses = character?.strongholdSkillBonuses || {};
        return bonuses[skillId] || 0;
    };
    
    // Can add more points to this skill? (max +1 per skill per building)
    const canAddToSkill = (skillId) => {
        return (allocations[skillId] || 0) < 1 && pointsRemaining > 0;
    };
    
    // Can remove points from this skill?
    const canRemoveFromSkill = (skillId) => {
        return (allocations[skillId] || 0) > 0;
    };
    
    // Add a point to a skill
    const addPoint = (skillId) => {
        if (!canAddToSkill(skillId)) return;
        setAllocations(prev => ({
            ...prev,
            [skillId]: (prev[skillId] || 0) + 1
        }));
    };
    
    // Remove a point from a skill
    const removePoint = (skillId) => {
        if (!canRemoveFromSkill(skillId)) return;
        setAllocations(prev => {
            const newVal = (prev[skillId] || 0) - 1;
            if (newVal <= 0) {
                const { [skillId]: removed, ...rest } = prev;
                return rest;
            }
            return { ...prev, [skillId]: newVal };
        });
    };
    
    // Handle confirm
    const handleConfirm = () => {
        if (pointsRemaining > 0) return; // Must use all points
        onConfirm?.(allocations);
        
        // Consume the skill points in context
        if (gauntlet?.consumeSkillPoints) {
            gauntlet.consumeSkillPoints(character.id);
        }
    };
    
    // Group skills by ability
    const skillsByAbility = useMemo(() => {
        const groups = {};
        SKILLS.forEach(skill => {
            if (!groups[skill.ability]) groups[skill.ability] = [];
            groups[skill.ability].push(skill);
        });
        return groups;
    }, []);
    
    const portraitUrl = getCharacterPortraitUrl(character);
    
    return (
        <div className="skill-point-popup-overlay">
            <div className={`skill-point-popup ${isRotated ? 'rotated' : ''}`}>
                {/* Header */}
                <div className="popup-header">
                    <MedallionPortrait
                        characterId={character?.id}
                        characterName={character?.name}
                        portraitUrl={portraitUrl}
                        rank={rank}
                        size={78}
                        preserveBannerRatio={true}
                        showRank={true}
                        showName={false}
                    />
                    <div className="header-text">
                        <h2>Skill Points Earned!</h2>
                        <p>
                            <span className="character-name">{character?.name}</span> earned 
                            <span className={`points-amount ${rank}`}> +{pointsToAssign} skill points</span>
                        </p>
                        {buildingName && (
                            <p className="source-text">
                                For contributing to: <strong>{buildingName}</strong>
                            </p>
                        )}
                    </div>
                </div>
                
                {/* Points remaining indicator */}
                <div className="points-remaining">
                    <span className="label">Points to assign:</span>
                    <span className={`count ${pointsRemaining === 0 ? 'complete' : ''}`}>
                        {pointsRemaining} / {pointsToAssign}
                    </span>
                </div>
                
                {/* Skill selection grid */}
                <div className="skill-grid">
                    {Object.entries(skillsByAbility).map(([ability, skills]) => (
                        <div key={ability} className="ability-group">
                            <div className="ability-header">{ability}</div>
                            {skills.map(skill => {
                                const currentBonus = getCurrentSkillBonus(skill.id);
                                const strongholdBonus = getStrongholdBonus(skill.id);
                                const allocated = allocations[skill.id] || 0;
                                const canAdd = canAddToSkill(skill.id);
                                const canRemove = canRemoveFromSkill(skill.id);
                                
                                return (
                                    <div 
                                        key={skill.id} 
                                        className={`skill-row ${allocated > 0 ? 'allocated' : ''}`}
                                    >
                                        <span className="skill-name">{skill.name}</span>
                                        <span className="skill-current">
                                            +{currentBonus + strongholdBonus}
                                            {strongholdBonus > 0 && (
                                                <span className="stronghold-bonus">
                                                    (+{strongholdBonus} SH)
                                                </span>
                                            )}
                                        </span>
                                        <div className="skill-controls">
                                            <button
                                                className="control-btn minus"
                                                onClick={() => removePoint(skill.id)}
                                                disabled={!canRemove}
                                            >
                                                −
                                            </button>
                                            <span className={`allocated-count ${allocated > 0 ? 'active' : ''}`}>
                                                {allocated > 0 ? `+${allocated}` : '—'}
                                            </span>
                                            <button
                                                className="control-btn plus"
                                                onClick={() => addPoint(skill.id)}
                                                disabled={!canAdd}
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                </div>
                
                {/* Footer with confirm button */}
                <div className="popup-footer">
                    <p className="instruction">
                        Assign all {pointsToAssign} points to confirm (max +1 per skill)
                    </p>
                    <button
                        className="confirm-btn"
                        onClick={handleConfirm}
                        disabled={pointsRemaining > 0}
                    >
                        {pointsRemaining > 0 
                            ? `Assign ${pointsRemaining} more point${pointsRemaining > 1 ? 's' : ''}`
                            : '✓ Confirm Skills'
                        }
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SkillPointPopup;
