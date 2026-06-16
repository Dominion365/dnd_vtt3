/**
 * QuestDialogue.jsx - NPC Dialogue Display for Faction Quests
 * 
 * This component displays NPC dialogue with:
 * - Speaker portrait and info
 * - Typewriter text effect
 * - Party input options
 * - Dialogue history
 */

import React, { memo, useState, useEffect, useCallback, useMemo } from 'react';
import './QuestDialogue.css';

const QuestDialogue = memo(({
  speaker,
  dialogue,
  partyInputs,
  partyMembers,
  onDialogueComplete,
  onPartyInput,
  isRotated = false,
  factionColor = '#9b59b6'
}) => {
  const [currentDialogueIndex, setCurrentDialogueIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [dialogueHistory, setDialogueHistory] = useState([]);
  const [selectedInput, setSelectedInput] = useState(null);
  
  // Get current dialogue line
  const currentLine = useMemo(() => {
    if (!dialogue || !Array.isArray(dialogue)) return null;
    return dialogue[currentDialogueIndex];
  }, [dialogue, currentDialogueIndex]);
  
  // Get available party inputs
  const availableInputs = useMemo(() => {
    if (!partyInputs || !partyMembers) return [];
    
    return partyInputs.filter(input => {
      if (!input.condition) return true;
      
      // Check if party has the required class
      if (input.condition.hasClass) {
        return partyMembers.some(m => 
          m.class?.toLowerCase().includes(input.condition.hasClass.toLowerCase())
        );
      }
      
      return true;
    }).map(input => {
      // Find the party member who can make this input
      const qualifyingMember = partyMembers.find(m => {
        if (input.condition?.hasClass) {
          return m.class?.toLowerCase().includes(input.condition.hasClass.toLowerCase());
        }
        return false;
      });
      
      return {
        ...input,
        qualifyingMember
      };
    });
  }, [partyInputs, partyMembers]);
  
  // Typewriter effect
  useEffect(() => {
    if (!currentLine?.text) return;
    
    setIsTyping(true);
    setDisplayedText('');
    
    const text = currentLine.text;
    let index = 0;
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
      } else {
        setIsTyping(false);
        clearInterval(typeInterval);
      }
    }, 25);
    
    return () => clearInterval(typeInterval);
  }, [currentLine]);
  
  // Skip typing animation
  const handleSkipTyping = useCallback(() => {
    if (currentLine?.text) {
      setDisplayedText(currentLine.text);
      setIsTyping(false);
    }
  }, [currentLine]);
  
  // Advance to next dialogue line
  const handleContinue = useCallback(() => {
    if (isTyping) {
      handleSkipTyping();
      return;
    }
    
    // Add to history
    if (currentLine) {
      setDialogueHistory(prev => [...prev, {
        speaker: speaker?.name,
        text: currentLine.text,
        emotion: currentLine.emotion
      }]);
    }
    
    // Check if there's more dialogue
    if (currentDialogueIndex < dialogue.length - 1) {
      setCurrentDialogueIndex(prev => prev + 1);
    } else {
      // Dialogue complete
      onDialogueComplete?.();
    }
  }, [isTyping, handleSkipTyping, currentLine, currentDialogueIndex, dialogue, speaker, onDialogueComplete]);
  
  // Handle party input selection
  const handlePartyInput = useCallback((input) => {
    setSelectedInput(input);
    
    // Add party response to history
    setDialogueHistory(prev => [...prev, {
      speaker: input.qualifyingMember?.name || 'Party',
      text: input.option.text,
      isPartyInput: true
    }]);
    
    // Notify parent
    onPartyInput?.(input);
  }, [onPartyInput]);
  
  // Get emotion icon
  const getEmotionIcon = useCallback((emotion) => {
    switch (emotion) {
      case 'pleased': return '😊';
      case 'cold_anger': return '😠';
      case 'threatening': return '😈';
      case 'calculating': return '🤔';
      case 'approving': return '👍';
      case 'dismissive': return '😑';
      case 'neutral': return '😐';
      case 'displeased': return '😤';
      case 'cold': return '🥶';
      default: return null;
    }
  }, []);
  
  if (!dialogue || dialogue.length === 0) {
    return null;
  }
  
  return (
    <div 
      className={`quest-dialogue ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': factionColor,
        '--faction-glow': `${factionColor}66`
      }}
    >
      {/* Speaker Info */}
      <div className="qd-speaker-section">
        <div className="qd-portrait-container">
          <img 
            src={speaker?.portrait || '/assets/characterportraits/default_character.webp'}
            alt={speaker?.name}
            className="qd-portrait"
            onError={(e) => {
              e.target.src = '/assets/characterportraits/default_character.webp';
            }}
          />
          {currentLine?.emotion && (
            <span className="qd-emotion-indicator">
              {getEmotionIcon(currentLine.emotion)}
            </span>
          )}
        </div>
        <div className="qd-speaker-info">
          <h3 className="qd-speaker-name">
            {speaker?.title && <span className="qd-speaker-title">{speaker.title}</span>}
            {speaker?.name || 'Unknown'}
          </h3>
          {speaker?.faction && (
            <span className="qd-speaker-faction">{speaker.faction}</span>
          )}
        </div>
      </div>
      
      {/* Dialogue History */}
      {dialogueHistory.length > 0 && (
        <div className="qd-history">
          {dialogueHistory.map((entry, idx) => (
            <div 
              key={idx} 
              className={`qd-history-entry ${entry.isPartyInput ? 'party-input' : ''}`}
            >
              <span className="qd-history-speaker">{entry.speaker}:</span>
              <span className="qd-history-text">{entry.text}</span>
            </div>
          ))}
        </div>
      )}
      
      {/* Current Dialogue */}
      <div 
        className="qd-content"
        onClick={handleContinue}
      >
        <p className="qd-text">
          "{displayedText}"
          {isTyping && <span className="qd-cursor">▌</span>}
        </p>
      </div>
      
      {/* Party Inputs (if available and at end of dialogue) */}
      {!isTyping && currentDialogueIndex === dialogue.length - 1 && availableInputs.length > 0 && !selectedInput && (
        <div className="qd-party-inputs">
          <div className="qd-inputs-header">
            <span className="qd-inputs-label">Party Options:</span>
          </div>
          <div className="qd-inputs-list">
            {availableInputs.map((input, idx) => (
              <button
                key={idx}
                className="qd-input-button"
                onClick={() => handlePartyInput(input)}
              >
                {input.qualifyingMember && (
                  <img 
                    src={input.qualifyingMember.portrait || '/assets/characterportraits/default_character.webp'}
                    alt={input.qualifyingMember.name}
                    className="qd-input-portrait"
                    onError={(e) => {
                      e.target.src = '/assets/characterportraits/default_character.webp';
                    }}
                  />
                )}
                <div className="qd-input-content">
                  <span className="qd-input-speaker">
                    {input.qualifyingMember?.name || 'Party'}:
                  </span>
                  <span className="qd-input-text">"{input.option.text}"</span>
                </div>
                {input.option.effect && (
                  <span className="qd-input-effect">
                    ✨ Bonus
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Continue Button */}
      {!isTyping && (currentDialogueIndex < dialogue.length - 1 || availableInputs.length === 0 || selectedInput) && (
        <div className="qd-actions">
          <button 
            className="qd-continue-button"
            onClick={handleContinue}
          >
            {currentDialogueIndex < dialogue.length - 1 ? 'Continue...' : 'Proceed'}
          </button>
        </div>
      )}
      
      {/* Typing Prompt */}
      {isTyping && (
        <div className="qd-typing-prompt">
          Click to continue...
        </div>
      )}
    </div>
  );
});

QuestDialogue.displayName = 'QuestDialogue';

export default QuestDialogue;
