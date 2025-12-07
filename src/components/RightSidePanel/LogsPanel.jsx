import React, { useState, useEffect, useRef } from 'react';
import { useDragScroll } from '../../hooks/useDragScroll';
import './LogsPanel.css';

const LogsPanel = ({ 
  messages = [], 
  diceRolls = [], 
  onSendMessage, 
  onRollDice,
  onClearChat,
  onClearDice
}) => {
  const [messageInput, setMessageInput] = useState('');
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
    onDragStart: () => {},
    onDragEnd: () => {}
  });

  // Initialize drag-to-scroll for dice rolls
  const diceScroll = useDragScroll({
    containerRef: diceRollsRef,
    enabled: !isDraggingDivider,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => {},
    onDragEnd: () => {}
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

  const getDiceResultClass = (roll, dieType) => {
    if (dieType === 'd20') {
      if (roll === 20) return 'dice-critical-success';
      if (roll === 1) return 'dice-critical-fail';
    }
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
            disabled={messages.length === 0}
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
          {messages.length === 0 ? (
            <div className="empty-state">No messages yet</div>
          ) : (
            messages.map((msg, index) => (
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
              
              // Parse die type from notation if not provided
              const dieType = roll.dieType || (roll.notation?.match(/\d*d\d+/)?.[0]) || '';
              
              // Handle both simple numbers and complex dice roll objects
              let baseRoll, rollTotal, individualRolls;
              
              if (typeof roll.result === 'object' && roll.result !== null) {
                // Complex dice roll object with {rolls, keptRolls, total, notation, parsed, modifier}
                individualRolls = roll.result.rolls || roll.result.keptRolls || [];
                
                // Calculate base roll sum from individual dice (without modifier)
                if (individualRolls.length > 0) {
                  baseRoll = individualRolls.reduce((a, b) => a + b, 0);
                } else {
                  // Fallback: use total minus modifier to get base roll
                  baseRoll = (roll.result.total || 0) - (roll.result.modifier || 0);
                }
                
                rollTotal = roll.result.total || baseRoll;
              } else {
                // Simple number
                baseRoll = roll.result;
                rollTotal = roll.result;
                individualRolls = [];
              }
              
              
              // Ensure all display values are primitive types for React rendering
              const purpose = typeof roll.purpose === 'string' ? roll.purpose : String(roll.purpose || 'Roll');
              const user = typeof roll.user === 'string' ? roll.user : String(roll.user || 'Unknown');
              const timestamp = roll.timestamp || new Date().toISOString();
              const modifier = typeof roll.modifier === 'number' ? roll.modifier : 0;
              const finalTotal = typeof roll.total === 'number' ? roll.total : rollTotal;
              const target = roll.target ? ` vs ${roll.target}` : '';
              
              // Calculate the display value for base roll (sum of individual dice)
              const displayBaseRoll = individualRolls.length > 0
                ? individualRolls.reduce((a, b) => a + b, 0)
                : baseRoll;
              
              return (
                <div
                  key={roll.id || index}
                  className={`dice-roll-item ${getDiceResultClass(displayBaseRoll, dieType)}`}
                >
                  <div className="dice-roll-header">
                    <span className="dice-roll-purpose">{purpose}{target}</span>
                    <span className="dice-roll-timestamp">
                      {formatTimestamp(timestamp)}
                    </span>
                  </div>
                  <div className="dice-roll-details">
                    <span className="dice-roll-user">{user}</span>
                    <div className="dice-roll-formula">
                      <span className="die-type">{dieType}</span>
                      {modifier !== 0 && (
                        <span className="modifier">
                          {modifier > 0 ? '+' : ''}{modifier}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="dice-roll-result">
                    {individualRolls.length > 0 ? (
                      <>
                        <span className="individual-rolls">
                          [{individualRolls.join(', ')}]
                        </span>
                        {modifier !== 0 && (
                          <>
                            <span className="operator">
                              {modifier > 0 ? ' + ' : ' - '}
                            </span>
                            <span className="modifier-value">
                              {Math.abs(modifier)}
                            </span>
                          </>
                        )}
                        <span className="equals"> = </span>
                        <span className="total-value">{finalTotal}</span>
                      </>
                    ) : (
                      <>
                        <span className="roll-value">{displayBaseRoll}</span>
                        {modifier !== 0 && (
                          <>
                            <span className="operator">
                              {modifier > 0 ? ' + ' : ' - '}
                            </span>
                            <span className="modifier-value">
                              {Math.abs(modifier)}
                            </span>
                            <span className="equals"> = </span>
                            <span className="total-value">{finalTotal}</span>
                          </>
                        )}
                      </>
                    )}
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
