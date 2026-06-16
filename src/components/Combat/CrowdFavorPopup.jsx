/**
 * CrowdFavorPopup.jsx
 * Floating popup showing crowd favor changes (+/- value with description)
 * Appears when combat events trigger favor changes
 */

import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext/index';
import './CrowdFavorPopup.css';

const CrowdFavorPopup = ({ favorChange, onComplete, currentCrowdFavor = 0 }) => {
  const { state } = useGame();
  const uiScale = state?.settings?.uiScale ?? 1;
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const { change, description, characterName, characterId } = favorChange || {};
  
  const isPositive = change > 0;
  const isNegative = change < 0;
  const isNeutral = change === 0;
  
  // Calculate new total after this change
  const newTotal = currentCrowdFavor + (change || 0);

  useEffect(() => {
    if (!favorChange) return;

    // Show popup
    setIsVisible(true);
    setIsExiting(false);

    // Start exit animation after 4.5 seconds
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, 4500);

    // Complete and cleanup after animation
    const completeTimer = setTimeout(() => {
      setIsVisible(false);
      if (onComplete) onComplete();
    }, 5000);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(completeTimer);
    };
  }, [favorChange, onComplete]);
  
  // Handle manual close
  const handleClose = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      if (onComplete) onComplete();
    }, 300);
  };

  if (!favorChange || !isVisible) return null;

  // Format change display
  const changeText = isPositive ? `+${change}` : isNegative ? `${change}` : '±0';
  
  // Get icon based on change
  const getIcon = () => {
    if (change >= 10) return '🎉';
    if (change >= 5) return '👏';
    if (change > 0) return '👍';
    if (change <= -10) return '😱';
    if (change <= -5) return '👎';
    if (change < 0) return '😐';
    return '🤷';
  };

  const popupClasses = [
    'crowd-favor-popup',
    isPositive ? 'positive' : isNegative ? 'negative' : 'neutral',
    isExiting ? 'exiting' : ''
  ].filter(Boolean).join(' ');

  // Combine scale with the centering transform from CSS
  const transformStyle = uiScale !== 1 
    ? { transform: `translate(-50%, -50%) scale(${uiScale})` }
    : undefined;

  return (
    <div 
      className={popupClasses}
      style={transformStyle}
    >
      <button 
        type="button"
        className="favor-popup-close" 
        onClick={handleClose}
        onPointerDown={(e) => e.stopPropagation()}
        title="Close"
      >
        ✕
      </button>
      <div className="favor-popup-content">
        <div className="favor-popup-icon">{getIcon()}</div>
        <div className="favor-popup-change">{changeText}</div>
        <div className="favor-popup-label">Crowd Favor</div>
        <div className="favor-popup-total">
          Total: {newTotal}
        </div>
        <div className="favor-popup-description">{description}</div>
        {characterName && (
          <div className="favor-popup-character">{characterName}</div>
        )}
      </div>
    </div>
  );
};

// Queue manager for multiple favor popups
export const CrowdFavorPopupQueue = ({ queue = [], onClear }) => {
  const [currentPopup, setCurrentPopup] = useState(null);
  const [remainingQueue, setRemainingQueue] = useState([]);

  useEffect(() => {
    if (queue.length > 0 && !currentPopup) {
      const [next, ...rest] = queue;
      setCurrentPopup(next);
      setRemainingQueue(rest);
    }
  }, [queue, currentPopup]);

  const handleComplete = () => {
    if (remainingQueue.length > 0) {
      const [next, ...rest] = remainingQueue;
      setCurrentPopup(next);
      setRemainingQueue(rest);
    } else {
      setCurrentPopup(null);
      if (onClear) onClear();
    }
  };

  return <CrowdFavorPopup favorChange={currentPopup} onComplete={handleComplete} />;
};

export default CrowdFavorPopup;
