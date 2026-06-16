import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useDragScroll } from '../../hooks/useDragScroll';
import './LogsPanel.css';

// Define message type categories for filtering
const COMBAT_MESSAGE_TYPES = ['combat', 'system', 'narrative', 'warning', 'damage'];
const DICE_MESSAGE_TYPES = ['roll', 'dice'];

// Roll type icons and labels
const ROLL_TYPE_CONFIG = {
  attack: { icon: '⚔️', label: 'Attack', className: 'roll-type-attack' },
  damage: { icon: '💥', label: 'Damage', className: 'roll-type-damage' },
  save: { icon: '🛡️', label: 'Save', className: 'roll-type-save' },
  saving: { icon: '🛡️', label: 'Save', className: 'roll-type-save' },
  check: { icon: '🎯', label: 'Check', className: 'roll-type-check' },
  skill: { icon: '🎯', label: 'Skill', className: 'roll-type-check' },
  spell: { icon: '✨', label: 'Spell', className: 'roll-type-spell' },
  healing: { icon: '💚', label: 'Healing', className: 'roll-type-healing' },
  initiative: { icon: '⚡', label: 'Initiative', className: 'roll-type-initiative' },
  default: { icon: '🎲', label: 'Roll', className: 'roll-type-default' }
};

// Damage type colors and icons
const DAMAGE_TYPE_CONFIG = {
  fire: { icon: '🔥', color: '#ff6b35', className: 'damage-fire' },
  cold: { icon: '❄️', color: '#4fc3f7', className: 'damage-cold' },
  lightning: { icon: '⚡', color: '#ffd93d', className: 'damage-lightning' },
  thunder: { icon: '💨', color: '#90caf9', className: 'damage-thunder' },
  acid: { icon: '🧪', color: '#76ff03', className: 'damage-acid' },
  poison: { icon: '☠️', color: '#9ccc65', className: 'damage-poison' },
  necrotic: { icon: '💀', color: '#9c27b0', className: 'damage-necrotic' },
  radiant: { icon: '☀️', color: '#ffc107', className: 'damage-radiant' },
  force: { icon: '💫', color: '#e1bee7', className: 'damage-force' },
  psychic: { icon: '🧠', color: '#f48fb1', className: 'damage-psychic' },
  slashing: { icon: '🗡️', color: '#bdbdbd', className: 'damage-physical' },
  piercing: { icon: '🏹', color: '#bdbdbd', className: 'damage-physical' },
  bludgeoning: { icon: '🔨', color: '#bdbdbd', className: 'damage-physical' },
  default: { icon: '💢', color: '#ff5722', className: 'damage-default' }
};

const LogsPanel = ({
  messages = [],
  diceRolls = [],
  onSendMessage,
  onRollDice,
  onClearChat,
  onClearDice
}) => {
  const [messageInput, setMessageInput] = useState('');

  // Filter messages to only show player chat and system messages (not combat/dice messages)
  const chatMessages = useMemo(() => {
    return messages.filter(msg =>
      msg.type === 'chat' ||
      msg.type === 'player' ||
      msg.type === 'system' || // Include system messages (e.g., roll table results)
      (!msg.type && !msg.rollData) // Untyped messages without roll data are chat
    );
  }, [messages]);
  const [splitRatio, setSplitRatio] = useState(60); // Percentage for chat section
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);
  const [shouldAutoScrollChat, setShouldAutoScrollChat] = useState(true);
  const [shouldAutoScrollDice, setShouldAutoScrollDice] = useState(true);
  const chatEndRef = useRef(null);
  const chatMessagesRef = useRef(null);
  const diceRollsRef = useRef(null);
  const diceEndRef = useRef(null);
  const dividerRef = useRef(null);
  const containerRef = useRef(null);
  const MAX_CHARS = 500;

  // Dice types for quick roll buttons
  const diceTypes = [
    { sides: 4, icon: '/assets/icons/dice/d4black.svg' },
    { sides: 6, icon: '/assets/icons/dice/d6black.svg' },
    { sides: 8, icon: '/assets/icons/dice/d8black.svg' },
    { sides: 10, icon: '/assets/icons/dice/d10black.svg' },
    { sides: 12, icon: '/assets/icons/dice/d12black.svg' },
    { sides: 20, icon: '/assets/icons/dice/d20black.svg' }
  ];

  // Initialize drag-to-scroll for chat messages
  const chatScroll = useDragScroll({
    containerRef: chatMessagesRef,
    enabled: !isDraggingDivider,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => { },
    onDragEnd: () => { }
  });

  // Initialize drag-to-scroll for dice rolls
  const diceScroll = useDragScroll({
    containerRef: diceRollsRef,
    enabled: !isDraggingDivider,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => { },
    onDragEnd: () => { }
  });

  // Check if scrolled to bottom for chat
  const checkChatScrollPosition = () => {
    const container = chatMessagesRef.current;
    if (!container) return;

    const threshold = 10; // pixels from bottom
    const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
    setShouldAutoScrollChat(isAtBottom);
  };

  // Check if scrolled to bottom for dice
  const checkDiceScrollPosition = () => {
    const container = diceRollsRef.current;
    if (!container) return;

    const threshold = 10; // pixels from bottom
    const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
    setShouldAutoScrollDice(isAtBottom);
  };

  // Auto-scroll chat to bottom when new messages arrive (only if user is at bottom)
  useEffect(() => {
    if (shouldAutoScrollChat && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, shouldAutoScrollChat]);

  // Auto-scroll dice to bottom when new rolls arrive (only if user is at bottom)
  useEffect(() => {
    if (shouldAutoScrollDice && diceEndRef.current) {
      diceEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [diceRolls, shouldAutoScrollDice]);

  // Handle divider dragging for resizable split
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDraggingDivider || !containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const relativeY = e.clientY - containerRect.top;
      const newRatio = (relativeY / containerRect.height) * 100;

      // Constrain between 20% and 80%
      const constrainedRatio = Math.max(20, Math.min(80, newRatio));
      setSplitRatio(constrainedRatio);
    };

    const handleMouseUp = () => {
      setIsDraggingDivider(false);
    };

    if (isDraggingDivider) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingDivider]);

  const handleDividerMouseDown = (e) => {
    e.preventDefault();
    setIsDraggingDivider(true);
  };

  const handleSendMessage = () => {
    if (messageInput.trim() && messageInput.length <= MAX_CHARS) {
      onSendMessage?.(messageInput);
      setMessageInput('');
      // Ensure we scroll to bottom when user sends a message
      setShouldAutoScrollChat(true);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickRoll = (sides) => {
    const result = Math.floor(Math.random() * sides) + 1;
    onRollDice?.({
      user: 'Quick Roll',
      character: null,
      purpose: `Quick d${sides} Roll`,
      rollType: 'check',
      dieType: `d${sides}`,
      notation: `1d${sides}`,
      modifier: 0,
      result: result,
      total: result
    });
    // Enable auto-scroll when user makes a quick roll
    setShouldAutoScrollDice(true);
  };

  const getMessageClass = (type) => {
    switch (type) {
      case 'system':
        return 'message-system';
      case 'combat':
        return 'message-combat';
      default:
        return 'message-player';
    }
  };

  // Get roll type configuration
  const getRollTypeConfig = (rollType, purpose) => {
    if (rollType && ROLL_TYPE_CONFIG[rollType.toLowerCase()]) {
      return ROLL_TYPE_CONFIG[rollType.toLowerCase()];
    }
    // Try to detect from purpose string
    const purposeLower = (purpose || '').toLowerCase();
    if (purposeLower.includes('attack')) return ROLL_TYPE_CONFIG.attack;
    if (purposeLower.includes('damage')) return ROLL_TYPE_CONFIG.damage;
    if (purposeLower.includes('save') || purposeLower.includes('saving')) return ROLL_TYPE_CONFIG.save;
    if (purposeLower.includes('heal')) return ROLL_TYPE_CONFIG.healing;
    if (purposeLower.includes('spell')) return ROLL_TYPE_CONFIG.spell;
    if (purposeLower.includes('initiative')) return ROLL_TYPE_CONFIG.initiative;
    if (purposeLower.includes('check') || purposeLower.includes('skill')) return ROLL_TYPE_CONFIG.check;
    return ROLL_TYPE_CONFIG.default;
  };

  // Get damage type configuration
  const getDamageTypeConfig = (damageType) => {
    if (damageType && DAMAGE_TYPE_CONFIG[damageType.toLowerCase()]) {
      return DAMAGE_TYPE_CONFIG[damageType.toLowerCase()];
    }
    return DAMAGE_TYPE_CONFIG.default;
  };

  // Determine crit/fumble status
  const getCritStatus = (roll, individualRolls, dieType) => {
    // Check if this is a d20 roll
    const isD20 = dieType?.includes('d20') || dieType === 'd20';
    if (!isD20) return { isCrit: false, isFumble: false };

    // Check the first die result for natural 20 or 1
    const firstRoll = individualRolls?.[0] ?? roll;
    return {
      isCrit: firstRoll === 20,
      isFumble: firstRoll === 1
    };
  };

  // Get class for individual dice result
  const getDieResultClass = (value, maxValue) => {
    if (value === maxValue) return 'die-result-max';
    if (value === 1) return 'die-result-min';
    return '';
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleClearChat = () => {
    if (window.confirm('Are you sure you want to clear the chat log?')) {
      onClearChat?.();
    }
  };

  const handleClearDice = () => {
    if (window.confirm('Are you sure you want to clear the dice roll log?')) {
      onClearDice?.();
    }
  };

  // Parse die max value from notation
  const getDieMaxValue = (dieType) => {
    const match = dieType?.match(/d(\d+)/);
    return match ? parseInt(match[1]) : 20;
  };

  return (
    <div className="logs-panel" ref={containerRef}>
      <div
        className="chat-log-section"
        style={{ height: `${splitRatio}%` }}
      >
        <div className="section-header">
          <span className="section-title">Chat Log</span>
          <button
            className="clear-log-button"
            onClick={handleClearChat}
            title="Clear chat log"
            disabled={chatMessages.length === 0}
          >
            🗑️
          </button>
        </div>
        <div
          className="chat-messages fablecraft-scrollbar"
          ref={chatMessagesRef}
          tabIndex={0}
          aria-label="Chat messages"
          onScroll={checkChatScrollPosition}
        >
          {chatMessages.length === 0 ? (
            <div className="empty-state">No messages yet</div>
          ) : (
            chatMessages.map((msg, index) => (
              <div key={msg.id || index} className={`message ${getMessageClass(msg.type)}`}>
                <div className="message-header">
                  <span className="message-sender">{msg.sender}</span>
                  <span className="message-timestamp">
                    {formatTimestamp(msg.timestamp)}
                  </span>
                </div>
                <div className="message-content">{msg.content}</div>
                {/* Display roll data for combat messages */}
                {msg.type === 'combat' && msg.rollData && (
                  <div className="combat-roll-data">
                    <span className="roll-dice">{msg.rollData.dice}</span>
                    {msg.rollData.rolls && msg.rollData.rolls.length > 0 && (
                      <span className="roll-breakdown">
                        [{msg.rollData.rolls.join(', ')}]
                      </span>
                    )}
                    {msg.rollData.modifier !== 0 && msg.rollData.modifier !== undefined && (
                      <span className="roll-modifier">
                        {msg.rollData.modifier > 0 ? ` + ${msg.rollData.modifier}` : ` - ${Math.abs(msg.rollData.modifier)}`}
                      </span>
                    )}
                    <span className="roll-equals"> = </span>
                    <span className={`roll-total ${msg.rollData.rolls?.[0] === 20 ? 'crit' : ''} ${msg.rollData.rolls?.[0] === 1 ? 'fumble' : ''}`}>
                      {msg.rollData.total}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>
        <div className="chat-input-container">
          <textarea
            className="chat-input"
            placeholder="Type a message..."
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyPress={handleKeyPress}
            maxLength={MAX_CHARS}
            rows="2"
          />
          <div className="chat-input-footer">
            <span className="char-counter">
              {messageInput.length}/{MAX_CHARS}
            </span>
            <button
              className="send-button"
              onClick={handleSendMessage}
              disabled={!messageInput.trim() || messageInput.length > MAX_CHARS}
            >
              Send
            </button>
          </div>
        </div>
      </div>

      <div
        ref={dividerRef}
        className={`resize-divider ${isDraggingDivider ? 'dragging' : ''}`}
        onMouseDown={handleDividerMouseDown}
        title="Drag to resize"
      >
        <div className="resize-handle">⋮</div>
      </div>

      <div
        className="dice-log-section"
        style={{ height: `${100 - splitRatio}%` }}
      >
        <div className="section-header dice-header">
          <span className="section-title">Dice Rolls</span>
          <div className="quick-roll-buttons">
            {diceTypes.map(({ sides, icon }) => (
              <button
                key={sides}
                className="quick-roll-dice"
                onClick={() => handleQuickRoll(sides)}
                title={`Roll d${sides}`}
              >
                <img src={icon} alt={`d${sides}`} className="dice-icon" />
              </button>
            ))}
          </div>
          <button
            className="clear-log-button"
            onClick={handleClearDice}
            title="Clear dice roll log"
            disabled={diceRolls.length === 0}
          >
            🗑️
          </button>
        </div>
        <div
          className="dice-rolls fablecraft-scrollbar"
          ref={diceRollsRef}
          tabIndex={0}
          aria-label="Dice rolls"
          onScroll={checkDiceScrollPosition}
        >
          {diceRolls.length === 0 ? (
            <div className="empty-state">No dice rolls yet</div>
          ) : (
            diceRolls.map((roll, index) => {

              // Support both ADD_DICE_ROLL_LOG format (result) and ADD_COMBAT_MESSAGE format (rollData)
              const rollSource = roll.result || roll.rollData || {};

              // Parse die type from notation if not provided - check multiple sources
              const dieType = roll.dieType || roll.notation || rollSource?.dice ||
                (rollSource?.notation?.match(/\d*d\d+/)?.[0]) || '';
              const dieMaxValue = getDieMaxValue(dieType);

              // Handle both simple numbers and complex dice roll objects
              let baseRoll, rollTotal, individualRolls;

              if (typeof rollSource === 'object' && rollSource !== null) {
                // Complex dice roll object with {rolls, keptRolls, total, notation, parsed, modifier}
                // Also handles rollData format: {dice, rolls, modifier, total}
                individualRolls = rollSource.rolls || rollSource.keptRolls || [];

                // Calculate base roll sum from individual dice (without modifier)
                if (individualRolls.length > 0) {
                  baseRoll = individualRolls.reduce((a, b) => a + b, 0);
                } else if (rollSource.rawRoll !== undefined) {
                  // ActionExecutionSystem format with rawRoll
                  baseRoll = rollSource.rawRoll;
                  individualRolls = [rollSource.rawRoll];
                } else {
                  // Fallback: use total minus modifier to get base roll
                  baseRoll = (rollSource.total || 0) - (rollSource.modifier || 0);
                }

                rollTotal = rollSource.total || baseRoll;
              } else if (typeof roll.result === 'number') {
                // Simple number result
                baseRoll = roll.result;
                rollTotal = roll.result;
                individualRolls = [roll.result];
              } else {
                // No result data - show as unknown
                baseRoll = 0;
                rollTotal = roll.total || 0;
                individualRolls = [];
              }

              // Extract roll information robustly from multiple possible property names
              const rollerName = roll.user || roll.sender || roll.roller || roll.character?.name || 'Unknown';
              const purpose = roll.purpose || roll.content || roll.rollType || 'Roll';
              const targetName = roll.target || rollSource?.target || roll.rollData?.target || '';
              const rollType = roll.rollType || rollSource?.rollType || '';
              const damageType = roll.damageType || rollSource?.damageType || '';

              // Build display strings
              const user = typeof rollerName === 'string' ? rollerName : String(rollerName || 'Unknown');
              const purposeStr = typeof purpose === 'string' ? purpose : String(purpose || 'Roll');
              const timestamp = roll.timestamp || new Date().toISOString();
              const modifier = roll.modifier ?? (rollSource?.modifier ?? 0);
              const finalTotal = roll.total ?? (rollSource?.total ?? rollTotal);

              // Get configurations
              const rollTypeConfig = getRollTypeConfig(rollType, purposeStr);
              const damageTypeConfig = damageType ? getDamageTypeConfig(damageType) : null;

              // Determine crit/fumble status
              const critStatus = getCritStatus(baseRoll, individualRolls, dieType);

              // Build item class
              let itemClass = 'dice-roll-item';
              itemClass += ` ${rollTypeConfig.className}`;
              if (critStatus.isCrit) itemClass += ' dice-critical-success';
              if (critStatus.isFumble) itemClass += ' dice-critical-fail';
              if (damageTypeConfig) itemClass += ` ${damageTypeConfig.className}`;

              return (
                <div
                  key={roll.id || index}
                  className={itemClass}
                >
                  {/* Roll Type Badge */}
                  <div className="dice-roll-badge-row">
                    <span className={`roll-type-badge ${rollTypeConfig.className}`}>
                      <span className="badge-icon">{rollTypeConfig.icon}</span>
                      <span className="badge-label">{rollTypeConfig.label}</span>
                    </span>
                    {damageTypeConfig && (
                      <span className={`damage-type-badge ${damageTypeConfig.className}`} style={{ '--damage-color': damageTypeConfig.color }}>
                        <span className="badge-icon">{damageTypeConfig.icon}</span>
                        <span className="badge-label">{damageType}</span>
                      </span>
                    )}
                    <span className="dice-roll-timestamp">
                      {formatTimestamp(timestamp)}
                    </span>
                  </div>

                  {/* Purpose and Target */}
                  <div className="dice-roll-header">
                    <span className="dice-roll-purpose">
                      {purposeStr}
                      {targetName && <span className="dice-roll-target"> vs {targetName}</span>}
                    </span>
                    <span className="dice-roll-user">{user}</span>
                  </div>

                  {/* Crit/Fumble Banner */}
                  {critStatus.isCrit && (
                    <div className="crit-banner">
                      <span className="crit-icon">👑</span>
                      <span className="crit-text">CRITICAL HIT!</span>
                      <span className="crit-icon">👑</span>
                    </div>
                  )}
                  {critStatus.isFumble && (
                    <div className="fumble-banner">
                      <span className="fumble-icon">💀</span>
                      <span className="fumble-text">FUMBLE!</span>
                      <span className="fumble-icon">💀</span>
                    </div>
                  )}

                  {/* Save Result Banner - show SAVED or FAILED for saving throws */}
                  {roll.saveDC !== undefined && roll.savePassed === true && (
                    <div className="save-passed-banner">
                      <span className="save-icon">✓</span>
                      <span className="save-text">SAVED! (DC {roll.saveDC})</span>
                      <span className="save-icon">✓</span>
                    </div>
                  )}
                  {roll.saveDC !== undefined && roll.savePassed === false && (
                    <div className="save-failed-banner">
                      <span className="save-icon">✗</span>
                      <span className="save-text">FAILED! (DC {roll.saveDC})</span>
                      <span className="save-icon">✗</span>
                    </div>
                  )}

                  {/* Dice Results */}
                  <div className="dice-roll-result-section">
                    {/* Individual Dice Boxes */}
                    {individualRolls.length > 0 && (
                      <div className="dice-boxes">
                        {individualRolls.map((dieValue, dieIdx) => (
                          <span
                            key={dieIdx}
                            className={`die-box ${getDieResultClass(dieValue, dieMaxValue)}`}
                            title={dieValue === dieMaxValue ? 'Max roll!' : dieValue === 1 ? 'Min roll' : ''}
                          >
                            {dieValue}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Formula and Total */}
                    <div className="dice-roll-calculation">
                      <span className="die-notation">{dieType}</span>
                      {modifier !== 0 && (
                        <>
                          <span className="calc-operator">
                            {modifier > 0 ? '+' : '−'}
                          </span>
                          <span className="calc-modifier">
                            {Math.abs(modifier)}
                          </span>
                        </>
                      )}
                      <span className="calc-equals">=</span>
                      <span className={`calc-total ${critStatus.isCrit ? 'total-crit' : ''} ${critStatus.isFumble ? 'total-fumble' : ''}`}>
                        {finalTotal}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={diceEndRef} />
        </div>
      </div>
    </div>
  );
};

export default LogsPanel;
