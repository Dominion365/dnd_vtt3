/**
 * StoryEventPopup.jsx — Cinematic narrative event popup
 * 
 * Uses FactionWarsPopup for HUD-anchored draggable positioning.
 * Shows event title, narrative text, character token, NPC portrait,
 * skill check widget, and choice buttons for branching paths.
 */

import React, { useState, useEffect } from 'react';
import { useFactionWars } from '../../context/FactionWarsContext';
import { FACTIONS, DISTRICTS } from './FactionWarsData';
import FactionWarsPopup from './FactionWarsPopup';

const StoryEventPopup = ({ event, onClose }) => {
    const factionWars = useFactionWars();
    const [textRevealed, setTextRevealed] = useState(false);
    const [selectedChoice, setSelectedChoice] = useState(null);
    const [rollResult, setRollResult] = useState(null);
    const [isRolling, setIsRolling] = useState(false);
    const [consequencesShown, setConsequencesShown] = useState(false);

    // Typewriter text reveal
    useEffect(() => {
        const timer = setTimeout(() => setTextRevealed(true), 100);
        return () => clearTimeout(timer);
    }, [event]);

    const handleRollSkillCheck = (skill, dc, modifier = 0) => {
        setIsRolling(true);

        setTimeout(() => {
            const roll = Math.floor(Math.random() * 20) + 1;
            const total = roll + modifier;
            const success = total >= dc;
            const isCrit = roll === 20;
            const isFumble = roll === 1;

            setRollResult({
                roll, modifier, total, dc, skill,
                success: isCrit ? true : isFumble ? false : success,
                isCrit, isFumble,
            });
            setIsRolling(false);

            factionWars.dispatch({
                type: 'RESOLVE_SKILL_CHECK',
                payload: { roll, modifier, total, dc, skill, success, isCrit, isFumble },
            });
        }, 800);
    };

    const handleChoiceSelect = (choice) => {
        setSelectedChoice(choice);
        if (choice.skill && choice.dc) {
            handleRollSkillCheck(choice.skill, choice.dc, choice.modifier || 0);
        } else {
            applyConsequences(choice, true);
        }
    };

    const applyConsequences = (choice, success) => {
        const consequences = success ? choice.successConsequences : choice.failureConsequences;
        if (consequences) {
            factionWars.applyConsequences(consequences);
        }
        setConsequencesShown(true);
        factionWars.resolveEvent(event, choice, { success, roll: rollResult });
    };

    useEffect(() => {
        if (rollResult && selectedChoice && !consequencesShown) {
            applyConsequences(selectedChoice, rollResult.success);
        }
    }, [rollResult]);

    const relatedFaction = event.factionId ? FACTIONS[event.factionId] : null;
    const relatedDistrict = event.districtId ? DISTRICTS[event.districtId] : null;

    // Build title with faction icon
    const titleContent = (
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {relatedFaction && (
                <img src={relatedFaction.icon} alt={relatedFaction.shortName}
                    style={{ width: 24, height: 24, borderRadius: 4 }} />
            )}
            {event.title}
        </span>
    );

    return (
        <FactionWarsPopup
            characterId={event.characterId || null}
            title={event.title}
            icon={relatedFaction ? undefined : '📖'}
            onClose={consequencesShown ? onClose : undefined}
            width={380}
        >
            {/* Faction + Location Header */}
            <div className="event-header" style={{ border: 'none', padding: '0 0 8px', background: 'none' }}>
                {relatedFaction && (
                    <img src={relatedFaction.icon} alt={relatedFaction.shortName} className="event-faction-icon" />
                )}
                <div className="event-title-area">
                    {relatedDistrict && (
                        <span className="event-location">{relatedDistrict.icon} {relatedDistrict.shortName}</span>
                    )}
                </div>
            </div>

            {/* Narrative Text */}
            <div className={`event-narrative ${textRevealed ? 'revealed' : ''}`}>
                <p>{event.narrative}</p>
            </div>

            {/* Character Token */}
            {event.characterToken && (
                <div className="event-character-token">
                    <div className="token-frame">
                        <img src={event.characterToken} alt="Character" className="token-image" />
                    </div>
                    {event.characterName && <span className="token-name">{event.characterName}</span>}
                </div>
            )}

            {/* Skill Check Rolling */}
            {isRolling && (
                <div className="skill-check-rolling">
                    <div className="dice-spin">🎲</div>
                    <span>Rolling...</span>
                </div>
            )}

            {/* Roll Result */}
            {rollResult && (
                <div className={`skill-check-result ${rollResult.success ? 'success' : 'failure'} ${rollResult.isCrit ? 'critical' : ''} ${rollResult.isFumble ? 'fumble' : ''}`}>
                    <div className="roll-details">
                        <span className="roll-skill">{rollResult.skill}</span>
                        <span className="roll-dice">
                            d20: <strong>{rollResult.roll}</strong>
                            {rollResult.modifier !== 0 && ` + ${rollResult.modifier}`}
                            = <strong>{rollResult.total}</strong>
                        </span>
                        <span className="roll-dc">DC {rollResult.dc}</span>
                    </div>
                    <div className="roll-verdict">
                        {rollResult.isCrit ? '✨ Critical Success!' :
                            rollResult.isFumble ? '💀 Critical Failure!' :
                                rollResult.success ? '✅ Success!' : '❌ Failure!'}
                    </div>
                </div>
            )}

            {/* Consequence Summary */}
            {consequencesShown && selectedChoice && (
                <div className="consequence-summary">
                    <h4>Outcome</h4>
                    <p>{rollResult?.success ? selectedChoice.successText : selectedChoice.failureText || 'The situation resolves...'}</p>
                </div>
            )}

            {/* Choice Buttons */}
            {!selectedChoice && event.choices && (
                <div className="event-choices">
                    {event.choices.map((choice, i) => (
                        <button
                            key={i}
                            className="choice-btn"
                            onClick={() => handleChoiceSelect(choice)}
                            disabled={choice.locked}
                        >
                            <span className="choice-text">{choice.text}</span>
                            {choice.skill && (
                                <span className="choice-skill">{choice.skill} DC {choice.dc}</span>
                            )}
                            {choice.hint && (
                                <span className="choice-hint">{choice.hint}</span>
                            )}
                            {choice.locked && (
                                <span className="choice-locked">🔒 {choice.lockReason}</span>
                            )}
                        </button>
                    ))}
                </div>
            )}

            {/* Continue button */}
            {consequencesShown && (
                <button className="event-continue-btn" onClick={onClose}>
                    Continue ▸
                </button>
            )}
        </FactionWarsPopup>
    );
};

export default StoryEventPopup;
