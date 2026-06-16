/**
 * QuestBanter.jsx - Party Banter Display for Faction Quests
 * 
 * This component displays inter-party dialogue and reactions:
 * - Character dialogue bubbles
 * - Reaction expressions
 * - Auto-advance or click-to-continue
 */

import React, { memo, useState, useEffect, useCallback, useMemo } from 'react';
import { getClassProfile } from '../QuestTypes';
import './QuestBanter.css';

const QuestBanter = memo(({
  banterLines,
  partyMembers,
  onBanterComplete,
  autoAdvance = false,
  isRotated = false,
  factionColor = '#9b59b6'
}) => {
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  
  // Get current banter line
  const currentLine = useMemo(() => {
    if (!banterLines || !Array.isArray(banterLines)) return null;
    return banterLines[currentLineIndex];
  }, [banterLines, currentLineIndex]);
  
  // Get character info for current speaker
  const currentSpeaker = useMemo(() => {
    if (!currentLine || !partyMembers) return null;
    return partyMembers.find(m => m.id === currentLine.characterId);
  }, [currentLine, partyMembers]);
  
  // Get class profile for speaker
  const speakerClassProfile = useMemo(() => {
    if (!currentSpeaker) return null;
    return getClassProfile(currentSpeaker.class);
  }, [currentSpeaker]);
  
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
        
        // Auto-advance if enabled
        if (autoAdvance) {
          setTimeout(() => handleAdvance(), 2000);
        }
      }
    }, 30);
    
    return () => clearInterval(typeInterval);
  }, [currentLine, autoAdvance]);
  
  // Skip typing animation
  const handleSkipTyping = useCallback(() => {
    if (currentLine?.text) {
      setDisplayedText(currentLine.text);
      setIsTyping(false);
    }
  }, [currentLine]);
  
  // Advance to next line
  const handleAdvance = useCallback(() => {
    if (isTyping) {
      handleSkipTyping();
      return;
    }
    
    if (currentLineIndex < banterLines.length - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      onBanterComplete?.();
    }
  }, [isTyping, handleSkipTyping, currentLineIndex, banterLines, onBanterComplete]);
  
  // Get reaction emoji
  const getReactionEmoji = useCallback((reaction) => {
    switch (reaction) {
      case 'amused': return '😄';
      case 'annoyed': return '😒';
      case 'surprised': return '😲';
      case 'skeptical': return '🤨';
      case 'proud': return '😏';
      case 'worried': return '😟';
      case 'embarrassed': return '😳';
      case 'excited': return '🤩';
      case 'thoughtful': return '🤔';
      case 'angry': return '😠';
      default: return null;
    }
  }, []);
  
  if (!banterLines || banterLines.length === 0) {
    return null;
  }
  
  return (
    <div 
      className={`quest-banter ${isRotated ? 'rotated' : ''}`}
      style={{
        '--faction-color': factionColor,
        '--faction-glow': `${factionColor}66`
      }}
      onClick={handleAdvance}
    >
      {/* Header */}
      <div className="qb-header">
        <span className="qb-icon">💬</span>
        <span className="qb-title">Party Banter</span>
        <span className="qb-progress">{currentLineIndex + 1}/{banterLines.length}</span>
      </div>
      
      {/* Party Portraits */}
      <div className="qb-party-row">
        {partyMembers?.map((member) => {
          const isCurrentSpeaker = member.id === currentLine?.characterId;
          const classProfile = getClassProfile(member.class);
          const reaction = currentLine?.reactions?.[member.id];
          
          return (
            <div 
              key={member.id}
              className={`qb-member ${isCurrentSpeaker ? 'speaking' : ''}`}
            >
              <div className="qb-portrait-container">
                <img 
                  src={member.portrait || '/assets/characterportraits/default_character.webp'}
                  alt={member.name}
                  className="qb-portrait"
                  onError={(e) => {
                    e.target.src = '/assets/characterportraits/default_character.webp';
                  }}
                />
                {reaction && (
                  <span className="qb-reaction">{getReactionEmoji(reaction)}</span>
                )}
                {isCurrentSpeaker && (
                  <span className="qb-speaking-indicator">▼</span>
                )}
              </div>
              <span className="qb-member-name">{member.name?.split(' ')[0]}</span>
              <span className="qb-member-class">{classProfile?.name || member.class}</span>
            </div>
          );
        })}
      </div>
      
      {/* Current Dialogue */}
      <div className="qb-dialogue-bubble">
        {currentSpeaker && (
          <div className="qb-speaker-info">
            <span className="qb-speaker-icon">{speakerClassProfile?.icon || '⚔️'}</span>
            <span className="qb-speaker-name">{currentSpeaker.name}</span>
          </div>
        )}
        <p className="qb-dialogue-text">
          "{displayedText}"
          {isTyping && <span className="qb-cursor">▌</span>}
        </p>
        {currentLine?.action && (
          <span className="qb-action-text">*{currentLine.action}*</span>
        )}
      </div>
      
      {/* Continue Prompt */}
      <div className="qb-continue-prompt">
        {isTyping ? 'Click to skip...' : 'Click to continue...'}
      </div>
    </div>
  );
});

QuestBanter.displayName = 'QuestBanter';

export default QuestBanter;
