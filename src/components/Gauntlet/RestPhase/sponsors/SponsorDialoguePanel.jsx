/**
 * SponsorDialoguePanel.jsx - Fullscreen Dialogue Component for Sponsor Interactions
 * 
 * Provides immersive dialogue experience with faction sponsors,
 * including dialogue trees, gift giving, and mission selection.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useGauntlet } from '../../../../context/GauntletContext';
import { 
  FACTION_DATA, 
  DIALOGUE_TREES,
  getStandingLevel,
  getStandingLabel,
  getStandingColor 
} from './SponsorDialogueData';
import { 
  calculateGiftValue, 
  getGiftResponse,
  getGiftableItems 
} from './GiftingSystem';
import GiftPanel from './GiftPanel';
import SponsorMissionPanel from './SponsorMissionPanel';
import './SponsorDialoguePanel.css';

const SponsorDialoguePanel = ({ 
  factionId, 
  character, 
  onClose,
  corner = 'bottomLeft'
}) => {
  const { 
    state, 
    updateFactionStanding,
    addGold,
    spendGold
  } = useGauntlet();
  
  const [currentNode, setCurrentNode] = useState('greeting');
  const [dialogueHistory, setDialogueHistory] = useState([]);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [showMissionPanel, setShowMissionPanel] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [typewriterText, setTypewriterText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const faction = FACTION_DATA[factionId];
  const standing = state.factionStandings?.[factionId] || 10;
  const standingLevel = getStandingLevel(standing);
  const dialogueTree = DIALOGUE_TREES[factionId];
  
  // Get appropriate greeting based on standing
  const getGreeting = useCallback(() => {
    if (!dialogueTree?.greetings) return null;
    
    if (standing <= -50) return dialogueTree.greetings.hostile;
    if (standing >= 50) return dialogueTree.greetings.favored;
    if (standing >= 25) return dialogueTree.greetings.friendly;
    return dialogueTree.greetings.neutral;
  }, [dialogueTree, standing]);
  
  // Initialize with greeting
  useEffect(() => {
    const greeting = getGreeting();
    if (greeting) {
      typeText(greeting.text);
    }
  }, [factionId]);
  
  // Typewriter effect
  const typeText = (text) => {
    setIsTyping(true);
    setTypewriterText('');
    
    let index = 0;
    const timer = setInterval(() => {
      if (index < text.length) {
        setTypewriterText(prev => prev + text[index]);
        index++;
      } else {
        clearInterval(timer);
        setIsTyping(false);
      }
    }, 20); // Adjust speed as needed
    
    return () => clearInterval(timer);
  };
  
  // Skip typewriter effect
  const skipTypewriter = () => {
    const currentDialogue = currentNode === 'greeting' 
      ? getGreeting() 
      : dialogueTree?.nodes?.[currentNode];
    
    if (currentDialogue && isTyping) {
      setTypewriterText(currentDialogue.text);
      setIsTyping(false);
    }
  };
  
  const handleOptionSelect = (option) => {
    if (isTyping) {
      skipTypewriter();
      return;
    }
    
    setIsAnimating(true);
    
    // Add player response to history
    setDialogueHistory(prev => [...prev, {
      speaker: 'player',
      text: option.text
    }]);
    
    setTimeout(() => {
      // Handle special actions
      if (option.action === 'leave') {
        onClose();
        return;
      }
      
      if (option.action === 'open_gift_interface') {
        setShowGiftPanel(true);
        setIsAnimating(false);
        return;
      }
      
      if (option.action === 'show_missions' || option.action === 'show_elite_missions') {
        setShowMissionPanel(true);
        setIsAnimating(false);
        return;
      }
      
      if (option.action === 'receive_blessing') {
        handleReceiveBlessing(option.blessing);
        setIsAnimating(false);
        return;
      }
      
      if (option.action === 'buy_intel') {
        handleBuyIntel(option.cost);
        setIsAnimating(false);
        return;
      }
      
      if (option.action === 'pay_debt') {
        handlePayDebt(option.cost);
        setIsAnimating(false);
        return;
      }
      
      // Navigate to next node
      if (option.next) {
        navigateToNode(option.next);
      }
      
      setIsAnimating(false);
    }, 300);
  };
  
  const navigateToNode = (nodeId) => {
    const nextNode = dialogueTree?.nodes?.[nodeId];
    
    if (!nextNode) {
      console.warn(`Dialogue node '${nodeId}' not found`);
      return;
    }
    
    // Check requirements
    if (nextNode.requirement) {
      if (nextNode.requirement.standing && standing < nextNode.requirement.standing) {
        // Add rejection message
        setDialogueHistory(prev => [...prev, {
          speaker: 'npc',
          text: "You haven't earned that privilege yet."
        }]);
        typeText("You haven't earned that privilege yet.");
        return;
      }
    }
    
    // Apply effects
    if (nextNode.effects) {
      nextNode.effects.forEach(effect => {
        if (effect.type === 'standing') {
          updateFactionStanding(factionId, effect.amount);
        }
        // Handle other effect types (knowledge, etc.) as needed
      });
    }
    
    setCurrentNode(nodeId);
    setDialogueHistory(prev => [...prev, {
      speaker: 'npc',
      text: nextNode.text
    }]);
    typeText(nextNode.text);
  };
  
  const handleGift = (item) => {
    const standingGain = calculateGiftValue(item, factionId);
    const response = getGiftResponse(standingGain, factionId);
    
    // Update standing
    updateFactionStanding(factionId, standingGain);
    
    // Remove item from inventory (this would need to be implemented in the game context)
    // For now, we just update the dialogue
    
    setShowGiftPanel(false);
    setDialogueHistory(prev => [...prev, {
      speaker: 'npc',
      text: response
    }]);
    typeText(response);
    
    // Reset to neutral greeting options
    setCurrentNode('gift_response');
  };
  
  const handleReceiveBlessing = (blessingId) => {
    // Apply standing cost (already defined in dialogue node effects)
    
    // Add blessing to character (this would need implementation in game context)
    
    const blessingResponse = `The blessing is granted. May it serve you well in the arena.`;
    setDialogueHistory(prev => [...prev, {
      speaker: 'npc',
      text: blessingResponse
    }]);
    typeText(blessingResponse);
  };
  
  const handleBuyIntel = (cost) => {
    if (!spendGold(cost)) {
      const response = "You don't have enough gold.";
      setDialogueHistory(prev => [...prev, {
        speaker: 'npc',
        text: response
      }]);
      typeText(response);
      return;
    }
    
    const response = "The information you seek... your enemies have weaknesses. Watch for them in the next battle.";
    setDialogueHistory(prev => [...prev, {
      speaker: 'npc',
      text: response
    }]);
    typeText(response);
  };
  
  const handlePayDebt = (cost) => {
    if (!spendGold(cost)) {
      const response = "Come back when you have the gold.";
      setDialogueHistory(prev => [...prev, {
        speaker: 'npc',
        text: response
      }]);
      typeText(response);
      return;
    }
    
    // Improve standing
    updateFactionStanding(factionId, 15);
    
    const response = "Debt paid. We're square. For now.";
    setDialogueHistory(prev => [...prev, {
      speaker: 'npc',
      text: response
    }]);
    typeText(response);
    setCurrentNode('greeting');
  };
  
  const handleMissionPanelClose = () => {
    setShowMissionPanel(false);
    
    // Return to dialogue
    const response = "Choose wisely in the arena.";
    setDialogueHistory(prev => [...prev, {
      speaker: 'npc',
      text: response
    }]);
    typeText(response);
  };
  
  // Get current dialogue options
  const getCurrentOptions = () => {
    if (currentNode === 'greeting') {
      return getGreeting()?.options || [];
    }
    if (currentNode === 'gift_response') {
      // After gifting, show greeting options again
      return getGreeting()?.options || [];
    }
    return dialogueTree?.nodes?.[currentNode]?.options || [];
  };
  
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  
  if (!faction || !dialogueTree) {
    return null;
  }
  
  return createPortal(
    <div className={`sponsor-dialogue-overlay ${isRotated ? 'rotated' : ''}`}>
      {/* Background with faction theming */}
      <div 
        className="dialogue-backdrop"
        style={{ 
          '--faction-primary': faction.colors.primary,
          '--faction-secondary': faction.colors.secondary,
          '--faction-glow': faction.colors.glow
        }}
        onClick={() => isTyping ? skipTypewriter() : null}
      />
      
      {/* Main dialogue container */}
      <div className="dialogue-container">
        {/* Leader portrait and info */}
        <div className="dialogue-leader-section">
          <div 
            className="leader-portrait-frame"
            style={{ borderColor: faction.colors.primary }}
          >
            <div 
              className="leader-portrait"
              style={{ 
                backgroundImage: faction.leader.portrait 
                  ? `url(${faction.leader.portrait})` 
                  : undefined,
                backgroundColor: faction.colors.primary
              }}
            >
              {!faction.leader.portrait && (
                <span className="faction-icon-large">{faction.icon}</span>
              )}
            </div>
          </div>
          
          <div className="leader-info">
            <h2 className="leader-name">
              {faction.leader.title} {faction.leader.name}
            </h2>
            <span className="faction-name">{faction.name}</span>
            <div 
              className="standing-display"
              style={{ color: getStandingColor(standing) }}
            >
              <span className="standing-label">{getStandingLabel(standing)}</span>
              <span className="standing-value">({standing})</span>
            </div>
          </div>
        </div>
        
        {/* Dialogue history */}
        <div className="dialogue-history">
          {dialogueHistory.map((entry, i) => (
            <div key={i} className={`dialogue-entry ${entry.speaker}`}>
              {entry.speaker === 'npc' && (
                <span className="speaker-name">{faction.leader.name}:</span>
              )}
              {entry.speaker === 'player' && (
                <span className="speaker-name">You:</span>
              )}
              <p>{entry.text}</p>
            </div>
          ))}
        </div>
        
        {/* Current dialogue */}
        <div className="dialogue-current">
          <div className="dialogue-text-box">
            <span className="speaker-indicator">{faction.leader.name}:</span>
            <p 
              className={`dialogue-text ${isTyping ? 'typing' : ''}`}
              onClick={skipTypewriter}
            >
              {typewriterText}
              {isTyping && <span className="typing-cursor">|</span>}
            </p>
          </div>
          
          {/* Response options */}
          {!isTyping && (
            <div className="dialogue-options">
              {getCurrentOptions().map((option, i) => (
                <button 
                  key={i}
                  className={`dialogue-option ${option.action === 'leave' ? 'leave-option' : ''}`}
                  onClick={() => handleOptionSelect(option)}
                  disabled={isAnimating}
                >
                  {option.text}
                </button>
              ))}
            </div>
          )}
        </div>
        
        {/* Close button */}
        <button className="dialogue-close-btn" onClick={onClose}>
          ✕
        </button>
      </div>
      
      {/* Gift Panel */}
      {showGiftPanel && (
        <GiftPanel
          factionId={factionId}
          character={character}
          inventory={character?.inventory?.items || []}
          onGift={handleGift}
          onClose={() => setShowGiftPanel(false)}
        />
      )}
      
      {/* Mission Panel */}
      {showMissionPanel && (
        <div className="mission-panel-overlay">
          <div className="mission-panel-container">
            <SponsorMissionPanel
              character={character}
              corner={corner}
              onClose={handleMissionPanelClose}
            />
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

export default SponsorDialoguePanel;
