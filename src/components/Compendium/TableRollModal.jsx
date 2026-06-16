import React, { useRef } from 'react';
import ReactDOM from 'react-dom';
import Draggable from 'react-draggable';
import { useGame } from '../../context/GameContext';
import { rollDiceWithIntegration } from '../../utils/diceRollIntegration';

const TableRollModal = ({ tableName, events, onClose }) => {
    const { state, dispatch } = useGame();
    const nodeRef = useRef(null);

    if (!events || !events.length) return null;

    const handleRoll = () => {
        const sides = events.length;
        rollDiceWithIntegration(dispatch, state, {
            notation: `1d${sides}`,
            rollType: 'roll',
            rollLabel: `${tableName} Roll`,
            rollerName: 'DM Table',
            logToChat: false, // We'll log the result manually to include the table text
            showPopup: false
        }).then(result => {
            // Constrain roll index to bounds just in case
            const rollIndex = Math.max(0, Math.min(result.total - 1, events.length - 1));
            const selectedEvent = events[rollIndex];

            // Format the event for chat
            const eventText = typeof selectedEvent === 'string'
                ? selectedEvent
                : `${selectedEvent.name}: ${selectedEvent.prediction} - ${selectedEvent.consequences}`;

            dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                    sender: 'System',
                    content: `Rolled on **${tableName}** (Result: ${result.total}):\n\n${eventText}`,
                    type: 'system',
                    timestamp: Date.now()
                }
            });
        });
    };

    return ReactDOM.createPortal(
        <Draggable nodeRef={nodeRef} handle=".table-modal-header">
            <div
                ref={nodeRef}
                className="compendium-item-window adventure-window"
                style={{
                    position: 'fixed',
                    zIndex: state.maxWindowZIndex + 10,
                    top: '20%',
                    left: '50%',
                    transform: 'translate(-50%, -20%)',
                    width: '450px',
                    maxHeight: '70vh',
                    display: 'flex',
                    flexDirection: 'column'
                }}
            >
                <div className="table-modal-header compendium-window-header" style={{ cursor: 'grab' }}>
                    <div className="compendium-window-title-area">
                        <span className="compendium-window-icon">🎲</span>
                        <div className="compendium-window-title">{tableName}</div>
                    </div>
                    <div className="compendium-window-controls">
                        <button className="compendium-window-btn close-btn" onClick={onClose} title="Close window">❌</button>
                    </div>
                </div>

                <div className="compendium-window-content" style={{ overflowY: 'auto', padding: '15px' }}>
                    <button
                        onClick={handleRoll}
                        style={{
                            width: '100%',
                            padding: '12px',
                            background: '#013e70',
                            color: 'white',
                            border: '1px solid #4a90e2',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            fontSize: '1.1rem',
                            marginBottom: '15px',
                            transition: 'background 0.2s'
                        }}
                        onMouseOver={(e) => e.target.style.background = '#0258a0'}
                        onMouseOut={(e) => e.target.style.background = '#013e70'}
                    >
                        Roll 1d{events.length}
                    </button>

                    <ul className="event-list" style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                        {events.map((ev, idx) => (
                            <li key={idx} style={{ marginBottom: '10px', paddingBottom: '10px', borderBottom: '1px solid #2a2a2a' }}>
                                <strong>{idx + 1}.</strong> {typeof ev === 'string' ? ev : `${ev.name}`}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </Draggable>,
        document.body
    );
};

export default TableRollModal;
