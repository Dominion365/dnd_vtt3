import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { getCoopHeroes } from '../../config/coopHeroes';
import PCSheetWindow from '../PlayerCharacterSheet/PCSheetWindow';
import { useMultiTouch } from '../DemoAdventure/MultiTouchManager';
import { KEYWORD_TOOLTIPS, CHARACTER_SKILL_TOOLTIPS, getCharacterSkillTooltipKey } from './characterTooltips';
import '../GauntletHUD/GauntletPlayerHUD.css'; // Import shared styles
import '../DemoAdventure/MultiTouchStyles.css'; // Import multitouch styles
import '../DemoAdventure/demoAdventure.css'; // Import demo adventure styles for hero-card
import './AdventureCharacterSelection.css'; // Import custom Adventure Mode styles

const AdventureCharacterSelection = ({ onContinue, onBack }) => {
    const { state, dispatch } = useGame();
    const [heroes, setHeroes] = useState([]);
    const [selectedSlots, setSelectedSlots] = useState({
        topLeft: null,
        topRight: null,
        bottomLeft: null,
        bottomRight: null
    });
    const [draggedHero, setDraggedHero] = useState(null);
    const [infoHero, setInfoHero] = useState(null);
    const [showSheet, setShowSheet] = useState(false);
    const [activeTooltip, setActiveTooltip] = useState(null); // {type: 'keyword'|'skill', content: 'text'}


    // Use global rotation
    const isFlipped = state.battlemapRotation === 180;

    // MultiTouch handling
    const {
        isMultiTouchEnabled,
        cleanupTouches
    } = useMultiTouch({
        onCharacterSelect: (character) => {
            console.log('[MultiTouch] Character selected:', character);
        },
        onCharacterAssign: (character, corner) => {
            handleMultiTouchAssign(character, corner);
        },
        enabled: true
    });

    const handleMultiTouchAssign = (character, corner) => {
        setSelectedSlots(prev => {
            const newState = { ...prev };
            Object.keys(newState).forEach(key => {
                if (newState[key]?.id === character.id) {
                    newState[key] = null;
                }
            });
            newState[corner] = {
                id: character.id,
                name: character.name,
                originalName: character.name,
                race: character.race,
                class: character.class,
                portrait: character.portrait
            };
            return newState;
        });
    };


    useEffect(() => {
        const loadHeroes = async () => {
            const heroesData = await getCoopHeroes();
            setHeroes(heroesData);
        };
        loadHeroes();
        return () => cleanupTouches();
    }, [cleanupTouches]);

    // Handle Tab key to flip screen
    useEffect(() => {
        const handleKeyPress = (e) => {
            if (e.key === 'Tab') {
                e.preventDefault(); // Prevent default tab focusing behavior
                dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' });
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [dispatch]);

    const handleDragStart = (e, hero) => {
        setDraggedHero(hero);
        e.dataTransfer.setData('heroId', hero.id);
    };

    const handleDragEnd = () => {
        setDraggedHero(null);
    };

    const handleDrop = (e, corner) => {
        e.preventDefault();
        const heroId = e.dataTransfer.getData('heroId');
        const hero = heroes.find(h => h.id === heroId);
        if (hero) {
            const currentSlot = Object.keys(selectedSlots).find(key => selectedSlots[key]?.id === hero.id);
            setSelectedSlots(prev => {
                const newState = { ...prev };
                if (currentSlot) newState[currentSlot] = null;
                newState[corner] = {
                    id: hero.id,
                    name: hero.name,
                    originalName: hero.name,
                    race: hero.race,
                    class: hero.class,
                    portrait: hero.images.portrait
                };
                return newState;
            });
        }
    };

    const handleDragOver = (e) => e.preventDefault();
    const handleNameChange = (corner, newName) => {
        setSelectedSlots(prev => ({
            ...prev,
            [corner]: { ...prev[corner], name: newName }
        }));
    };
    const removeHero = (corner) => {
        setSelectedSlots(prev => ({ ...prev, [corner]: null }));
    };
    const isHeroSelected = (heroId) => Object.values(selectedSlots).some(slot => slot?.id === heroId);
    const filledCount = Object.values(selectedSlots).filter(s => s).length;
    const canContinue = filledCount === 4;

    // Custom Styles for Adventure Mode
    const bgImage = '/assets/campaign/demo_village/landing_page/Landing_page_2_adventurermode.webp';

    const styles = {
        container: {
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${bgImage}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Cinzel', serif", // Or appropriate fantasy font
            color: '#4a0e0e' // Maroon text
        },
        parchmentArea: {
            position: 'absolute',
            // Adjust these values to fit the specific parchment in the image
            // Assuming a central parchment for now:
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '60%', // Reduced further to bring cards closer
            height: '70%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
        },
        heroGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)', // 4 columns = 3 rows for 11 heroes
            gap: '65px 0px', // 65px vertical (reduced by 15px more), minimal horizontal
            width: '100%',
            maxHeight: '100%',
            overflowY: 'visible', // Allow tooltips to show
            padding: '10px',
            justifyItems: 'center' // Center cards in their grid cells
        },
        header: {
            color: '#800000', // Maroon
            textShadow: '0 1px 2px rgba(255, 215, 0, 0.5)', // Gold shadow
            marginBottom: '1rem',
            textAlign: 'center',
            transform: 'translateY(-100px)', // Move up 100px
            background: 'rgba(255, 255, 255, 0.3)', // Slight backing for readability if moved off parchment center
            padding: '5px 20px',
            borderRadius: '20px',
            backdropFilter: 'blur(2px)' // Optional, for legibility
        },
        // We will use standard CSS classes for hero cards instead of inline styles
        // so we don't need heroCard styles here anymore, but keeping maroonBtn
        maroonBtn: {
            background: 'linear-gradient(to bottom, #800000, #4a0e0e)',
            border: '2px solid #ffd700', // Gold border
            color: '#ffd700',
            padding: '0.8rem 1.5rem',
            borderRadius: '30px',
            fontSize: '1.2rem',
            cursor: 'pointer',
            boxShadow: '0 4px 6px rgba(0,0,0,0.4)',
            fontWeight: 'bold',
            textShadow: '1px 1px 0 rgba(0,0,0,0.5)'
        }
    };

    return (
        <div className={`demo-selection-screen ${isFlipped ? 'screen-flipped' : ''}`} style={styles.container}>
            {/* Rotation Control */}
            <button
                className="flip-screen-button"
                style={styles.maroonBtn}
                onClick={() => dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' })}
            >
                🔄 Flip Screen (TAB)
            </button>

            {/* Parchment Container */}
            <div style={styles.parchmentArea}>
                <h2 style={styles.header}>Assemble Your Party</h2>

                {heroes.length === 0 ? (
                    <div className="selection-loading">Summoning Heroes...</div>
                ) : (
                    <div style={styles.heroGrid}>
                        {heroes.map(hero => (
                            <div
                                key={hero.id}
                                data-hero-id={hero.id}
                                className={`hero-card adventure-hero-card ${isHeroSelected(hero.id) ? 'selected' : ''}`}
                                // Tighter spacing, transform handled by CSS for hover effects
                                style={{ transform: 'scale(0.88)', margin: '-17px -25px' }}
                                draggable={!isHeroSelected(hero.id)}
                                onDragStart={(e) => handleDragStart(e, hero)}
                                onDragEnd={handleDragEnd}
                                onClick={() => { setInfoHero(hero); setShowSheet(false); }}
                                onTouchStart={(e) => {
                                    e.preventDefault();
                                    if (!isHeroSelected(hero.id)) {
                                        setInfoHero(hero);
                                        setShowSheet(false);
                                    }
                                }}
                            >
                                <img src={hero.images.portrait} alt={hero.name} className="hero-portrait" />
                                <div className="hero-class-badge">{hero.characterClass || hero.class}</div>
                                <div className="hero-name-tooltip">{hero.name}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Drop Zones (Fixed positioning on screen corners) */}
            {['topLeft', 'topRight', 'bottomLeft', 'bottomRight'].map(corner => (
                <div
                    key={corner}
                    className={`hud-zone ${corner.replace(/([A-Z])/g, '-$1').toLowerCase()} ${draggedHero ? 'active-drag' : ''}`}
                    onDrop={(e) => handleDrop(e, corner)}
                    onDragOver={handleDragOver}
                    style={{
                        borderColor: '#ffd700', // Gold border
                        backgroundColor: selectedSlots[corner] ? 'rgba(74, 14, 14, 0.7)' : 'rgba(0,0,0,0.3)' // Maroon tint when filled
                    }}
                >
                    {selectedSlots[corner] ? (
                        <div className="zone-filled">
                            <button className="remove-hero-btn" onClick={() => removeHero(corner)}>×</button>
                            <img src={selectedSlots[corner].portrait} alt="Portrait" style={{ borderColor: '#ffd700' }} />
                            <input
                                type="text"
                                className="zone-input"
                                value={selectedSlots[corner].name}
                                onChange={(e) => handleNameChange(corner, e.target.value)}
                                style={{ color: '#ffd700', textShadow: '1px 1px 0 #000' }}
                                data-keyboard-position={corner.startsWith('top') ? 'top' : 'bottom'}
                            />
                            <div className="zone-class-info" style={{ color: '#ddd' }}>
                                {selectedSlots[corner].race} {selectedSlots[corner].class}
                            </div>
                        </div>
                    ) : (
                        <div className="zone-placeholder" style={{ color: '#ffd700' }}>
                            {draggedHero ? 'Drop Here' : 'Empty Slot'}
                        </div>
                    )}
                </div>
            ))}

            {/* Footer Controls */}
            <div className="selection-footer" style={{ background: 'transparent', pointerEvents: 'none' }}>
                <div style={{ pointerEvents: 'auto', display: 'flex', gap: '1rem' }}>
                    <button
                        style={{ ...styles.maroonBtn, filter: 'grayscale(1)' }}
                        onClick={() => setSelectedSlots({ topLeft: null, topRight: null, bottomLeft: null, bottomRight: null })}
                    >
                        Reset
                    </button>
                    <button
                        style={{
                            ...styles.maroonBtn,
                            opacity: canContinue ? 1 : 0.6,
                            cursor: canContinue ? 'pointer' : 'not-allowed'
                        }}
                        disabled={!canContinue}
                        onClick={() => canContinue && onContinue(selectedSlots)}
                    >
                        {canContinue ? 'Begin Adventure' : `Select ${4 - filledCount} More`}
                    </button>
                </div>
            </div>

            {/* Info Modal */}
            {infoHero && (
                <div className="pc-sheet-overlay" style={{
                    background: 'rgba(0,0,0,0.8)',
                    zIndex: 5000,
                    position: 'fixed',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    {showSheet ? (
                        <PCSheetWindow
                            characterId={infoHero.id}
                            characterData={infoHero}
                            sheetState={{ position: { x: 0, y: 0 }, zIndex: 4001 }}
                            onClose={() => setShowSheet(false)}
                        />
                    ) : (
                        <div className="hero-info-modal" style={{
                            borderColor: '#ffd700',
                            background: '#2a0a0a',
                            position: 'relative',
                            transform: 'none',
                            top: 'auto',
                            left: 'auto'
                        }}>
                            <button className="close-modal-btn" onClick={() => setInfoHero(null)}>×</button>
                            <div className="hero-info-header">
                                <img src={infoHero.images.portrait} alt={infoHero.name} style={{ borderColor: '#ffd700' }} />
                                <div className="hero-details">
                                    <h3 style={{ color: '#ffd700' }}>{infoHero.name}</h3>
                                    <span style={{ color: '#ccc' }}>{infoHero.race} {infoHero.characterClass || infoHero.class}</span>
                                </div>
                            </div>

                            {/* Character Description */}
                            <div className="hero-description" style={{ color: '#ddd' }}>
                                "{infoHero.background?.trait || 'Ready for adventure.'}"
                            </div>


                            {/* Tags with Tooltips */}
                            <div className="hero-tags" style={{ position: 'relative' }}>
                                {infoHero.spellcasting?.knownSpells?.length > 0 && (
                                    <span
                                        className="hero-tag tooltip-trigger"
                                        style={{ borderColor: '#ffd700', cursor: 'help' }}
                                        onMouseEnter={() => setActiveTooltip({ type: 'keyword', content: `SPELLCASTER\n\n${KEYWORD_TOOLTIPS['Spellcaster']}` })}
                                        onMouseLeave={() => setActiveTooltip(null)}
                                    >
                                        ✨ Spellcaster
                                    </span>
                                )}
                                <span
                                    className="hero-tag tooltip-trigger"
                                    style={{ borderColor: '#ffd700', cursor: 'help' }}
                                    onMouseEnter={() => setActiveTooltip({ type: 'keyword', content: `LEVEL ${infoHero.level}\n\n${KEYWORD_TOOLTIPS['Level']}` })}
                                    onMouseLeave={() => setActiveTooltip(null)}
                                >
                                    ⚔ Level {infoHero.level}
                                </span>
                                {infoHero.features?.slice(0, 2).map(f => {
                                    const tooltip = KEYWORD_TOOLTIPS[f.name] || f.description || 'Special character feature.';
                                    return (
                                        <span
                                            key={f.name}
                                            className="hero-tag tooltip-trigger"
                                            style={{ borderColor: '#ffd700', cursor: 'help' }}
                                            onMouseEnter={() => setActiveTooltip({ type: 'keyword', content: `${f.name.toUpperCase()}\n\n${tooltip}` })}
                                            onMouseLeave={() => setActiveTooltip(null)}
                                        >
                                            {f.name}
                                        </span>
                                    );
                                })}
                            </div>

                            {/* Ability Scores Grid */}
                            <div className="hero-stats-grid">
                                <div className="stat-item">
                                    <div className="stat-label" style={{ color: '#ffd700' }}>STR</div>
                                    <div className="stat-value" style={{ color: '#fff' }}>{(infoHero.abilityScores?.strength?.base || 10) + (infoHero.abilityScores?.strength?.bonus || 0)}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-label" style={{ color: '#ffd700' }}>DEX</div>
                                    <div className="stat-value" style={{ color: '#fff' }}>{(infoHero.abilityScores?.dexterity?.base || 10) + (infoHero.abilityScores?.dexterity?.bonus || 0)}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-label" style={{ color: '#ffd700' }}>CON</div>
                                    <div className="stat-value" style={{ color: '#fff' }}>{(infoHero.abilityScores?.constitution?.base || 10) + (infoHero.abilityScores?.constitution?.bonus || 0)}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-label" style={{ color: '#ffd700' }}>INT</div>
                                    <div className="stat-value" style={{ color: '#fff' }}>{(infoHero.abilityScores?.intelligence?.base || 10) + (infoHero.abilityScores?.intelligence?.bonus || 0)}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-label" style={{ color: '#ffd700' }}>WIS</div>
                                    <div className="stat-value" style={{ color: '#fff' }}>{(infoHero.abilityScores?.wisdom?.base || 10) + (infoHero.abilityScores?.wisdom?.bonus || 0)}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-label" style={{ color: '#ffd700' }}>CHA</div>
                                    <div className="stat-value" style={{ color: '#fff' }}>{(infoHero.abilityScores?.charisma?.base || 10) + (infoHero.abilityScores?.charisma?.bonus || 0)}</div>
                                </div>
                            </div>


                            {/* Skill Proficiencies with Character-Specific Tooltips */}
                            {infoHero.skills && Object.keys(infoHero.skills).length > 0 && (() => {
                                const charKey = getCharacterSkillTooltipKey(infoHero.name);
                                const charSkillTooltips = CHARACTER_SKILL_TOOLTIPS[charKey] || {};

                                return (
                                    <div style={{ marginTop: '1rem', position: 'relative' }}>
                                        <h4 style={{ color: '#ffd700', fontSize: '0.9rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                            Skill Proficiencies
                                        </h4>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                                            {Object.entries(infoHero.skills)
                                                .filter(([_, value]) => value?.proficient || value?.expertise)
                                                .map(([skill, value]) => {
                                                    const skillKey = skill.toLowerCase();
                                                    const tooltip = charSkillTooltips[skillKey] || `${skill}: This character is proficient in this skill.`;
                                                    const expertiseTooltip = value.expertise ? KEYWORD_TOOLTIPS['Expertise'] : null;

                                                    return (
                                                        <span
                                                            key={skill}
                                                            className="hero-tag tooltip-trigger"
                                                            style={{
                                                                borderColor: value.expertise ? '#ff8800' : '#ffd700',
                                                                fontSize: '0.75rem',
                                                                padding: '2px 8px',
                                                                cursor: 'help'
                                                            }}
                                                            onMouseEnter={() => setActiveTooltip({
                                                                type: 'skill',
                                                                content: value.expertise ? `${skill.toUpperCase()} ★ EXPERTISE\n${expertiseTooltip}\n\n${tooltip}` : `${skill.toUpperCase()}\n\n${tooltip}`
                                                            })}
                                                            onMouseLeave={() => setActiveTooltip(null)}
                                                        >
                                                            {value.expertise && '★ '}{skill.charAt(0).toUpperCase() + skill.slice(1)}
                                                        </span>
                                                    );
                                                })
                                            }
                                        </div>
                                    </div>
                                );
                            })()}





                            <div className="info-actions" style={{
                                display: 'flex',
                                justifyContent: 'center',
                                gap: '1rem',
                                marginTop: '2rem'
                            }}>
                                <button style={styles.maroonBtn} onClick={() => setShowSheet(!showSheet)}>Full Sheet</button>
                                <button style={styles.maroonBtn} onClick={() => setInfoHero(null)}>Close</button>
                            </div>

                            {/* Floating Tooltip */}
                            {activeTooltip && (
                                <div className="adventure-tooltip" style={{
                                    position: 'absolute',
                                    bottom: '80px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    maxWidth: '350px',
                                    padding: '12px 16px',
                                    background: 'linear-gradient(135deg, rgba(40, 20, 10, 0.98), rgba(30, 15, 10, 0.98))',
                                    border: '2px solid #ffd700',
                                    borderRadius: '8px',
                                    color: '#f0e6d2',
                                    fontSize: '0.85rem',
                                    lineHeight: '1.5',
                                    textAlign: 'center',
                                    boxShadow: '0 4px 20px rgba(255, 215, 0, 0.3), 0 0 30px rgba(0, 0, 0, 0.6)',
                                    zIndex: 10000,
                                    pointerEvents: 'none',
                                    whiteSpace: 'pre-wrap'
                                }}>
                                    {activeTooltip.content}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AdventureCharacterSelection;
