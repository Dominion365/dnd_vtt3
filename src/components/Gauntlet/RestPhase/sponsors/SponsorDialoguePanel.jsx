/**
 * SponsorDialoguePanel.jsx - Interactive Dialogue System for Sponsor Visits
 * 
 * Displays dialogue trees allowing players to converse with faction leaders.
 * Supports branching conversations, effects, and actions.
 */

import React, { useState, useCallback, memo, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  FACTION_DATA, 
  DIALOGUE_TREES, 
  getStandingLevel,
  getStandingColor 
} from './SponsorDialogueData';
import './SponsorDialoguePanel.css';

const SponsorDialoguePanel = memo(({
  factionId,
  standing = 0,
  onClose,
  onAction,
  onStandingChange,
  isRotated = false,
  uiScale = 1,
  compact = false
}) => {
  const [currentNodeId, setCurrentNodeId] = useState('greeting');
  const [dialogueHistory, setDialogueHistory] = useState([]);
  const [isTyping, setIsTyping] = useState(true);
  const [displayedText, setDisplayedText] = useState('');
  
  const faction = FACTION_DATA[factionId];
  const dialogueTree = DIALOGUE_TREES[factionId];
  
  // Get standing level for greeting selection
  const standingLevel = useMemo(() => getStandingLevel(standing), [standing]);
  
  // Get current dialogue node
  const currentNode = useMemo(() => {
    if (!dialogueTree) return null;
    
    if (currentNodeId === 'greeting') {
      // Map standing level to greeting key
      let greetingKey = 'neutral';
      if (standingLevel === 'hostile' || standingLevel === 'unfriendly') {
        greetingKey = 'hostile';
      } else if (standingLevel === 'friendly') {
        greetingKey = 'friendly';
      } else if (standingLevel === 'favored' || standingLevel === 'champion') {
        greetingKey = 'favored';
      }
      
      return dialogueTree.greetings?.[greetingKey] || dialogueTree.greetings?.neutral;
    }
    
    return dialogueTree.nodes?.[currentNodeId];
  }, [dialogueTree, currentNodeId, standingLevel]);
  
  // Typewriter effect for dialogue text
  useEffect(() => {
    if (!currentNode?.text) return;
    
    setIsTyping(true);
    setDisplayedText('');
    
    const text = currentNode.text;
    let index = 0;
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
      } else {
        setIsTyping(false);
        clearInterval(typeInterval);
      }
    }, 20); // 20ms per character
    
    return () => clearInterval(typeInterval);
  }, [currentNode?.text]);
  
  // Skip typing animation
  const handleSkipTyping = useCallback(() => {
    if (currentNode?.text) {
      setDisplayedText(currentNode.text);
      setIsTyping(false);
    }
  }, [currentNode?.text]);
  
  // Handle option selection
  const handleSelectOption = useCallback((option) => {
    if (isTyping) {
      handleSkipTyping();
      return;
    }
    
    // Add to history
    setDialogueHistory(prev => [...prev, {
      nodeId: currentNodeId,
      text: currentNode?.text,
      selectedOption: option.text
    }]);
    
    // Handle action if present
    if (option.action) {
      if (option.action === 'leave') {
        onClose?.();
        return;
      }
      
      // Pass action to parent (show_missions, open_gift_interface, etc.)
      onAction?.(option.action, option);
      
      // If it's just an action without next node, close
      if (!option.next) {
        onClose?.();
        return;
      }
    }
    
    // Apply effects if present
    if (currentNode?.effects) {
      currentNode.effects.forEach(effect => {
        if (effect.type === 'standing' && onStandingChange) {
          onStandingChange(factionId, effect.amount);
        }
      });
    }
    
    // Navigate to next node
    if (option.next) {
      setCurrentNodeId(option.next);
    }
  }, [isTyping, handleSkipTyping, currentNodeId, currentNode, onClose, onAction, onStandingChange, factionId]);
  
  // Handle clicking on dialogue area to skip typing
  const handleDialogueClick = useCallback(() => {
    if (isTyping) {
      handleSkipTyping();
    }
  }, [isTyping, handleSkipTyping]);
  
  // Filter options based on requirements
  const availableOptions = useMemo(() => {
    if (!currentNode?.options) return [];
    
    return currentNode.options.filter(option => {
      // Check if option has requirements
      if (option.requirement) {
        if (option.requirement.standing && standing < option.requirement.standing) {
          return false;
        }
      }
      return true;
    });
  }, [currentNode?.options, standing]);
  
  if (!faction || !dialogueTree) {
    return null;
  }
  
  // Compact mode: render inline (for use inside HudPopup)
  if (compact) {
    return (
      <div 
        className={`sponsor-dialogue-compact ${isRotated ? 'rotated' : ''}`}
        style={{
          '--faction-color': faction.colors.primary,
          '--faction-secondary': faction.colors.secondary,
          '--faction-glow': faction.colors.glow
        }}
      >
        {/* Compact Header */}
        <div className="dialogue-compact-header">
          <div className="dialogue-speaker-compact">
            <img 
              src={faction.leader.portrait}
              alt={faction.leader.name}
              className="speaker-portrait-compact"
              onError={(e) => {
                e.target.src = '/assets/characterportraits/default_character.webp';
              }}
            />
            <div className="speaker-info-compact">
              <span className="speaker-name-compact">{faction.leader.name}</span>
              <span className="speaker-faction-compact">{faction.shortName || faction.name}</span>
            </div>
          </div>
          <div 
            className="standing-badge-compact"
            style={{ color: getStandingColor(standing) }}
          >
            {standing > 0 ? `+${standing}` : standing}
          </div>
        </div>
        
        {/* Dialogue Content */}
        <div 
          className="dialogue-content-compact"
          onClick={handleDialogueClick}
        >
          <p className="dialogue-text-compact">
            {displayedText}
            {isTyping && <span className="typing-cursor">▌</span>}
          </p>
        </div>
        
        {/* Options */}
        <div className="dialogue-options-compact">
          {!isTyping && availableOptions.map((option, index) => (
            <button
              key={index}
              className={`dialogue-option-compact ${option.action === 'leave' ? 'leave' : ''}`}
              onClick={() => handleSelectOption(option)}
            >
              <span className="option-number">{index + 1}.</span>
              <span className="option-text">{option.text}</span>
            </button>
          ))}
          
          {isTyping && (
            <div className="dialogue-continue-prompt-compact">
              Tap to continue...
            </div>
          )}
          
          {!isTyping && availableOptions.length === 0 && (
            <button
              className="dialogue-option-compact leave"
              onClick={onClose}
            >
              Farewell.
            </button>
          )}
        </div>
      </div>
    );
  }
  
  // Full-screen mode (original behavior)
  const content = (
    <div 
      className={`sponsor-dialogue-overlay ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': faction.colors.primary,
        '--faction-secondary': faction.colors.secondary,
        '--faction-glow': faction.colors.glow,
        '--ui-scale': uiScale,
        width: `${100 / uiScale}vw`,
        height: `${100 / uiScale}vh`
      }}
    >
      <div className="sponsor-dialogue-panel">
        {/* Header with faction info */}
        <div className="dialogue-header">
          <div className="dialogue-speaker">
            <div className="speaker-portrait">
              <img 
                src={faction.leader.portrait}
                alt={faction.leader.name}
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/default_character.webp';
                }}
              />
            </div>
            <div className="speaker-info">
              <h3 className="speaker-name">
                {faction.leader.title} {faction.leader.name}
              </h3>
              <span className="speaker-faction">{faction.name}</span>
            </div>
          </div>
          <button className="dialogue-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        
        {/* Dialogue content area */}
        <div 
          className="dialogue-content"
          onClick={handleDialogueClick}
        >
          {/* Dialogue history */}
          {dialogueHistory.length > 0 && (
            <div className="dialogue-history">
              {dialogueHistory.map((entry, index) => (
                <div key={index} className="history-entry">
                  <p className="history-npc-text">{entry.text}</p>
                  <p className="history-player-response">➤ {entry.selectedOption}</p>
                </div>
              ))}
            </div>
          )}
          
          {/* Current dialogue */}
          <div className="dialogue-current">
            <p className="dialogue-text">
              {displayedText}
              {isTyping && <span className="typing-cursor">▌</span>}
            </p>
          </div>
        </div>
        
        {/* Dialogue options */}
        <div className="dialogue-options">
          {!isTyping && availableOptions.map((option, index) => (
            <button
              key={index}
              className={`dialogue-option ${option.action === 'leave' ? 'leave' : ''}`}
              onClick={() => handleSelectOption(option)}
            >
              <span className="option-number">{index + 1}.</span>
              <span className="option-text">{option.text}</span>
              {option.cost && (
                <span className="option-cost">({option.cost} gold)</span>
              )}
            </button>
          ))}
          
          {/* Show continue prompt while typing */}
          {isTyping && (
            <div className="dialogue-continue-prompt">
              Click to continue...
            </div>
          )}
          
          {/* If node has an action but no options, show a continue button to trigger the action */}
          {!isTyping && availableOptions.length === 0 && currentNode?.action && (
            <button
              className="dialogue-option action"
              onClick={() => {
                onAction?.(currentNode.action, currentNode);
                onClose?.();
              }}
            >
              <span className="option-text">Continue...</span>
            </button>
          )}
          
          {/* If no options and no action (dead end), show leave option */}
          {!isTyping && availableOptions.length === 0 && !currentNode?.action && (
            <button
              className="dialogue-option leave"
              onClick={onClose}
            >
              <span className="option-text">Farewell.</span>
            </button>
          )}
        </div>
        
        {/* Standing indicator */}
        <div className="dialogue-standing">
          <span className="standing-label">Standing:</span>
          <span 
            className="standing-value"
            style={{ color: getStandingColor(standing) }}
          >
            {standing}
          </span>
        </div>
      </div>
    </div>
  );
  
  return createPortal(content, document.body);
});

SponsorDialoguePanel.displayName = 'SponsorDialoguePanel';

export default SponsorDialoguePanel;
