/**
 * ChatTab.jsx
 * Chat tab component for GauntletPlayerHUD
 * Includes chat, dice rolls, and combat message sub-tabs
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';

// Combat Message Component - displays combat messages with roll data
export const CombatMessage = ({ message }) => {
  const { sender, content, rollData, timestamp } = message;

  // Format timestamp
  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="combat-message">
      <div className="combat-message-header">
        <span className="combat-sender">{sender}</span>
        <span className="combat-timestamp">{formatTime(timestamp)}</span>
      </div>
      <div className="combat-action">{content}</div>
      {rollData && (
        <div className="combat-roll">
          <span className="roll-dice">{rollData.dice}</span>
          <span className="roll-result">
            <span className="roll-values">[{Array.isArray(rollData.rolls) ? rollData.rolls.join(', ') : rollData.rolls}]</span>
            {rollData.modifier !== 0 && rollData.modifier !== undefined && (
              <span className="roll-modifier">
                {rollData.modifier > 0 ? ` + ${rollData.modifier}` : ` - ${Math.abs(rollData.modifier)}`}
              </span>
            )}
            <span className="roll-equals"> = </span>
            <strong className={`roll-total ${rollData.isCrit ? 'crit' : ''} ${rollData.isFumble ? 'fumble' : ''}`}>
              {rollData.total}
            </strong>
            {rollData.isCrit && <span className="roll-crit-label">CRIT!</span>}
            {rollData.isFumble && <span className="roll-fumble-label">FUMBLE!</span>}
          </span>
          {rollData.damage && (
            <div className="roll-damage">
              <span className="damage-label">Damage:</span>
              <span className="damage-value">{rollData.damage}</span>
              {rollData.damageType && <span className="damage-type">{rollData.damageType}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Chat Tab Component
const ChatTab = ({ character, state, dispatch, subTab, setSubTab, corner, isRotated }) => {
  const allMessages = state.rightPanel?.chatLogs || [];
  const diceRolls = state.rightPanel?.diceRolls || [];
  const messagesRef = useRef(null);
  const inputRef = useRef(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null); // 'chat', 'dice', or 'combat'
  const [inputValue, setInputValue] = useState('');

  // No drag scroll hook - using native touch scrolling instead

  // Define combat-related message types that should go to Combat tab
  const COMBAT_MESSAGE_TYPES = ['combat', 'system', 'narrative', 'warning', 'damage', 'effect_expired', 'condition_save', 'regeneration', 'feature_use', 'network'];
  // Define dice-related message types that should go to Dice tab  
  const DICE_MESSAGE_TYPES = ['roll', 'dice'];

  // Filter messages based on sub-tab
  const filteredMessages = useMemo(() => {
    switch (subTab) {
      case 'chat':
        // Show only player chat messages (type 'chat' or untyped messages that aren't combat/dice)
        return allMessages.filter(msg =>
          msg.type === 'chat' ||
          (!msg.type && !msg.rollData) // Untyped messages without roll data are chat
        );
      case 'dice':
        // Show dice rolls and roll-type messages from allMessages
        const rollMessages = allMessages.filter(msg =>
          DICE_MESSAGE_TYPES.includes(msg.type) || msg.rollData
        );

        // Also include dice rolls from the separate diceRolls array
        // These have a richer structure from ADD_DICE_ROLL_LOG dispatches
        const formattedDiceRolls = diceRolls.map((roll, idx) => {
          // Extract roll information from the dice roll log entry
          const rollerName = roll.user || roll.roller || roll.character?.name || 'Unknown';
          const purpose = roll.purpose || roll.rollType || 'Roll';
          const targetName = roll.target || '';
          const notation = roll.notation || roll.dieType || '';
          const modifier = roll.modifier ?? (roll.result?.modifier ?? 0);
          const total = roll.total ?? (roll.result?.total ?? roll.result);
          const rolls = roll.result?.rolls || [];
          const isCrit = roll.result?.isCrit || false;
          const isFumble = roll.result?.isFumble || false;

          return {
            id: roll.id || `dice-${idx}-${roll.timestamp}`,
            type: 'dice',
            sender: rollerName,
            content: targetName ? `${purpose} (vs ${targetName})` : purpose,
            rollData: {
              dice: notation,
              rolls: rolls,
              modifier: modifier,
              total: total,
              isCrit: isCrit,
              isFumble: isFumble,
              rollType: roll.rollType,
              target: targetName
            },
            timestamp: roll.timestamp
          };
        });

        // Merge and sort all dice messages
        const allDiceMessages = [...rollMessages, ...formattedDiceRolls];
        return allDiceMessages.sort((a, b) =>
          (a.timestamp || 0) - (b.timestamp || 0)
        );
      case 'combat':
        // Show combat messages (combat, system, narrative, warning, damage types)
        return allMessages.filter(msg =>
          COMBAT_MESSAGE_TYPES.includes(msg.type)
        );
      default:
        return allMessages;
    }
  }, [allMessages, diceRolls, subTab]);

  // Get message counts for badges
  const combatCount = allMessages.filter(msg => COMBAT_MESSAGE_TYPES.includes(msg.type)).length;
  const diceCount = allMessages.filter(msg => DICE_MESSAGE_TYPES.includes(msg.type) || msg.rollData).length + diceRolls.length;

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [filteredMessages]);

  // Get empty state message based on sub-tab
  const getEmptyMessage = () => {
    switch (subTab) {
      case 'chat':
        return 'Welcome to The Gauntlet!';
      case 'dice':
        return 'No dice rolls yet. Roll some dice!';
      case 'combat':
        return 'No combat actions yet. Start fighting!';
      default:
        return 'No messages';
    }
  };

  // Handle clearing logs for specific sub-tab
  const handleClearLogs = (type) => {
    if (dispatch) {
      dispatch({
        type: 'CLEAR_HUD_LOGS',
        payload: {
          logType: type,
          characterId: character?.id
        }
      });
    }
    setShowDeleteConfirm(null);
  };

  // Get trash icon style - rotated 180° for top HUDs
  const getTrashIconStyle = () => {
    return isRotated ? { transform: 'rotate(180deg)' } : {};
  };

  return (
    <div className="chat-tab-content">
      <div className="chat-sub-tabs">
        <button
          className={`chat-sub-tab ${subTab === 'chat' ? 'active' : ''}`}
          onClick={() => setSubTab('chat')}
        >
          Chat
        </button>
        <button
          className="chat-sub-tab-trash"
          onClick={() => setShowDeleteConfirm('chat')}
          title="Clear chat log"
          style={getTrashIconStyle()}
        >
          🗑️
        </button>

        <button
          className={`chat-sub-tab ${subTab === 'dice' ? 'active' : ''}`}
          onClick={() => setSubTab('dice')}
        >
          Dice
          {diceCount > 0 && <span className="chat-sub-tab-badge">{diceCount}</span>}
        </button>
        <button
          className="chat-sub-tab-trash"
          onClick={() => setShowDeleteConfirm('dice')}
          title="Clear dice log"
          style={getTrashIconStyle()}
        >
          🗑️
        </button>

        <button
          className={`chat-sub-tab ${subTab === 'combat' ? 'active' : ''}`}
          onClick={() => setSubTab('combat')}
        >
          Combat
          {combatCount > 0 && <span className="chat-sub-tab-badge combat">{combatCount}</span>}
        </button>
        <button
          className="chat-sub-tab-trash"
          onClick={() => setShowDeleteConfirm('combat')}
          title="Clear combat log"
          style={getTrashIconStyle()}
        >
          🗑️
        </button>
      </div>

      {/* Delete Confirmation Prompt */}
      {showDeleteConfirm && (
        <div className="chat-delete-confirm">
          <span>Clear {showDeleteConfirm} log?</span>
          <button
            className="chat-delete-yes"
            onClick={() => handleClearLogs(showDeleteConfirm)}
          >
            Yes
          </button>
          <button
            className="chat-delete-no"
            onClick={() => setShowDeleteConfirm(null)}
          >
            No
          </button>
        </div>
      )}

      <div className="chat-messages" ref={messagesRef}>
        {filteredMessages.length === 0 && (
          <div className="chat-message system">{getEmptyMessage()}</div>
        )}
        {filteredMessages.map((msg, i) => {
          // Use CombatMessage component for combat messages
          if (msg.type === 'combat') {
            return <CombatMessage key={msg.id || i} message={msg} />;
          }

          // Use special rendering for dice/roll messages
          if (msg.type === 'dice' || msg.type === 'roll') {
            const rollData = msg.rollData || {};
            const hasRolls = rollData.rolls && Array.isArray(rollData.rolls) && rollData.rolls.length > 0;
            const modifier = rollData.modifier ?? 0;
            const showModifier = modifier !== 0;

            return (
              <div key={msg.id || i} className={`chat-message dice-roll ${rollData.isCrit ? 'crit' : ''} ${rollData.isFumble ? 'fumble' : ''}`}>
                <div className="dice-roll-header">
                  <span className="chat-message-sender">{msg.sender || 'Unknown'}:</span>
                  <span className="dice-roll-content">{msg.content || msg.text || 'Roll'}</span>
                </div>
                {(rollData.dice || hasRolls || rollData.total !== undefined) && (
                  <div className="dice-roll-details">
                    {rollData.dice && <span className="roll-notation">{rollData.dice}</span>}
                    {hasRolls && (
                      <span className="roll-values">[{rollData.rolls.join(', ')}]</span>
                    )}
                    {showModifier && (
                      <span className="roll-modifier">
                        {modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`}
                      </span>
                    )}
                    {rollData.total !== undefined && (
                      <>
                        <span className="roll-equals"> = </span>
                        <strong className={`roll-total-value ${rollData.isCrit ? 'crit' : ''} ${rollData.isFumble ? 'fumble' : ''}`}>
                          {rollData.total}
                        </strong>
                      </>
                    )}
                    {rollData.isCrit && <span className="roll-crit-label"> CRIT!</span>}
                    {rollData.isFumble && <span className="roll-fumble-label"> FUMBLE!</span>}
                  </div>
                )}
              </div>
            );
          }

          // Default message rendering for combat-related messages
          // Handle messages that have combat content but might not have specific type handling
          if (COMBAT_MESSAGE_TYPES.includes(msg.type)) {
            return (
              <div key={msg.id || i} className={`chat-message ${msg.type || 'combat'}`}>
                {msg.sender && <span className="chat-message-sender">{msg.sender}:</span>}
                <span className="combat-action">{msg.content || msg.text}</span>
                {msg.timestamp && (
                  <span className="combat-timestamp">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
            );
          }

          // Default message rendering for other types
          return (
            <div key={msg.id || i} className={`chat-message ${msg.type || ''}`}>
              {msg.sender && <span className="chat-message-sender">{msg.sender}:</span>}
              {msg.content || msg.text}
            </div>
          );
        })}
      </div>

      <div className="chat-input-area">
        <input
          ref={inputRef}
          type="text"
          className="chat-input"
          placeholder="Type a message..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onFocus={(e) => {
            // Focus is handled normally, auto-attach will detect it
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && inputValue.trim()) {
              // Send message on Enter
              dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                  sender: character?.name || 'Player',
                  content: inputValue.trim(),
                  type: 'chat',
                  timestamp: Date.now()
                }
              });
              setInputValue('');
            }
          }}
        />
        <button
          className="chat-send-btn"
          onClick={() => {
            if (inputValue.trim()) {
              dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                  sender: character?.name || 'Player',
                  content: inputValue.trim(),
                  type: 'chat',
                  timestamp: Date.now()
                }
              });
              setInputValue('');
              // Refocus input after sending
              inputRef.current?.focus();
            }
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatTab;
