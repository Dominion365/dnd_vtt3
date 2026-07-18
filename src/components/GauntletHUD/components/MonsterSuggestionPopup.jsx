import React, { useState, useEffect } from 'react';
import Draggable from 'react-draggable';
import { useGame } from '../../../context/GameContext';
import './MonsterSuggestionPopup.css';

const MonsterSuggestionPopup = () => {
    const { state, dispatch } = useGame();

    // Guard against undefined state just in case
    const suggestionState = state.monsterSuggestionState || {};
    const { active, enemyId, suggestions, hoveredSuggestionIndex } = suggestionState;

    // Position state (persisted per session, basically)
    const [position, setPosition] = useState({
        x: window.innerWidth / 2 - 200,
        y: window.innerHeight / 2 - 200
    });

    // Re-center if window resizes drastically
    useEffect(() => {
        const handleResize = () => {
            setPosition(prev => {
                // Just keeping it in bounds if needed
                return {
                    x: Math.min(prev.x, window.innerWidth - 400),
                    y: Math.min(prev.y, window.innerHeight - 300)
                };
            });
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    if (!active || !enemyId) return null;

    const enemy = state.turnOrder?.find(e => e.id === enemyId) || state.enemies?.find(e => e.id === enemyId);
    if (!enemy) return null;

    const handleDragStop = (e, data) => {
        setPosition({ x: data.x, y: data.y });
    };

    const handleExecute = (suggestion) => {
        dispatch({ type: 'EXECUTE_SUGGESTED_ACTION', payload: { enemyId, suggestion } });
        dispatch({ type: 'HIDE_MONSTER_SUGGESTION' });
    };

    const handleRunDefaultAI = () => {
        dispatch({ type: 'RESUME_AI_TURN', payload: { enemyId } });
        dispatch({ type: 'HIDE_MONSTER_SUGGESTION' });
    };

    const handleSkip = () => {
        dispatch({ type: 'HIDE_MONSTER_SUGGESTION' });
    };

    const handleMouseEnter = (index) => {
        dispatch({ type: 'SET_HOVERED_MONSTER_SUGGESTION', payload: index });
    };

    const handleMouseLeave = () => {
        dispatch({ type: 'SET_HOVERED_MONSTER_SUGGESTION', payload: null });
    };

    return (
        <Draggable
            handle=".suggestion-header"
            position={position}
            onStop={handleDragStop}
            bounds="parent"
        >
            <div className="monster-suggestion-popup" style={{
                position: 'fixed',
                zIndex: 10000,
                width: '400px',
                background: 'rgba(20, 20, 25, 0.95)',
                border: '1px solid #aa8844',
                borderRadius: '8px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)',
                color: '#eee',
                display: 'flex',
                flexDirection: 'column',
                backdropFilter: 'blur(4px)'
            }}>
                <div className="suggestion-header" style={{
                    padding: '10px 15px',
                    background: 'linear-gradient(180deg, #3a2211, #1a0f08)',
                    borderBottom: '1px solid #aa8844',
                    borderTopLeftRadius: '7px',
                    borderTopRightRadius: '7px',
                    cursor: 'grab',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h3 style={{ margin: 0, fontSize: 'calc(1rem * var(--hud-font-scale, 1))', color: '#eeddcc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>🧠</span> AI Actions: {enemy.name}
                    </h3>
                    <div style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))', color: '#aaa' }}>
                        {enemy.hp} HP
                    </div>
                </div>

                <div className="suggestion-content" style={{ padding: '15px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {(!suggestions || suggestions.length === 0) ? (
                        <div style={{ textAlign: 'center', color: '#aaa', fontStyle: 'italic', padding: '20px' }}>
                            No viable tactical actions found.
                        </div>
                    ) : (
                        suggestions.map((suggestion, index) => {
                            const isHovered = hoveredSuggestionIndex === index;
                            const hasOAs = suggestion.provokesOAs && suggestion.provokesOAs.length > 0;

                            return (
                                <div
                                    key={index}
                                    className="suggestion-item"
                                    onMouseEnter={() => handleMouseEnter(index)}
                                    onMouseLeave={handleMouseLeave}
                                    style={{
                                        background: isHovered ? 'rgba(170, 136, 68, 0.2)' : 'rgba(30, 30, 35, 0.8)',
                                        border: `1px solid ${isHovered ? '#aa8844' : '#444'}`,
                                        borderRadius: '4px',
                                        padding: '10px',
                                        transition: 'all 0.2s ease',
                                        cursor: 'pointer'
                                    }}
                                    onClick={() => handleExecute(suggestion)}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                                        <strong style={{ color: '#fff', fontSize: 'calc(1.05rem * var(--hud-font-scale, 1))' }}>
                                            {suggestion.actionDef.name}
                                        </strong>
                                        <span style={{
                                            fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))',
                                            background: '#333',
                                            padding: '2px 6px',
                                            borderRadius: '10px',
                                            color: suggestion.score > 80 ? '#4CAF50' : suggestion.score > 50 ? '#FFC107' : '#aaa'
                                        }}>
                                            Score: {suggestion.score.toFixed(0)}
                                        </span>
                                    </div>

                                    <div style={{ fontSize: 'calc(0.9rem * var(--hud-font-scale, 1))', color: '#ccc', marginBottom: '8px' }}>
                                        {suggestion.description}
                                    </div>

                                    {suggestion.target && (
                                        <div style={{ fontSize: 'calc(0.85rem * var(--hud-font-scale, 1))', color: '#aaa', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                            <span>🎯</span> Target: {suggestion.target.name || 'Group'}
                                        </div>
                                    )}

                                    {suggestion.destination && (
                                        <div style={{ fontSize: 'calc(0.85rem * var(--hud-font-scale, 1))', color: '#aaa', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '4px' }}>
                                            <span>👣</span> Move to: ({suggestion.destination.x}, {suggestion.destination.y})
                                        </div>
                                    )}

                                    {hasOAs && (
                                        <div style={{
                                            marginTop: '8px',
                                            padding: '4px 8px',
                                            background: 'rgba(255, 68, 68, 0.15)',
                                            border: '1px solid rgba(255, 68, 68, 0.4)',
                                            borderRadius: '4px',
                                            fontSize: 'calc(0.85rem * var(--hud-font-scale, 1))',
                                            color: '#ff6666',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '5px'
                                        }}>
                                            <span>⚠️</span> Provokes Opportunity Attack ({suggestion.provokesOAs.length} enemies)
                                        </div>
                                    )}

                                    {isHovered && (
                                        <button
                                            style={{
                                                marginTop: '10px',
                                                width: '100%',
                                                padding: '6px',
                                                background: '#aa8844',
                                                color: '#000',
                                                border: 'none',
                                                borderRadius: '4px',
                                                fontWeight: 'bold',
                                                cursor: 'pointer'
                                            }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleExecute(suggestion);
                                            }}
                                        >
                                            Execute Action
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="suggestion-footer" style={{
                    padding: '10px 15px',
                    background: 'rgba(10, 10, 15, 0.8)',
                    borderTop: '1px solid #333',
                    borderBottomLeftRadius: '7px',
                    borderBottomRightRadius: '7px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '10px'
                }}>
                    <button
                        onClick={handleRunDefaultAI}
                        style={{
                            flex: 1,
                            padding: '8px',
                            background: '#334455',
                            color: '#fff',
                            border: '1px solid #445566',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        Run Default AI
                    </button>
                    <button
                        onClick={handleSkip}
                        style={{
                            flex: 1,
                            padding: '8px',
                            background: '#553333',
                            color: '#fff',
                            border: '1px solid #664444',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        Skip / Close
                    </button>
                </div>
            </div>
        </Draggable >
    );
};

export default MonsterSuggestionPopup;
