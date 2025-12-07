/**
 * CrowdFavorPopup.jsx
 * Floating popup showing crowd favor changes (+/- value with description)
 * Appears when combat events trigger favor changes
 */

import React, { useState, useEffect } from 'react';
import './CrowdFavorPopup.css';

const CrowdFavorPopup = ({ favorChange, onComplete }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const { change, description, characterName, characterId } = favorChange || {};
  
  const isPositive = change > 0;
  const isNegative = change < 0;
  const isNeutral = change === 0;

  useEffect(() => {
    if (!favorChange) return;

    // Show popup
    setIsVisible(true);
    setIsExiting(false);

    // Start exit animation after 2.5 seconds
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, 2500);

    // Complete and cleanup after animation
    const completeTimer = setTimeout(() => {
      setIsVisible(false);
      if (onComplete) onComplete();
    }, 3000);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(completeTimer);
    };
  }, [favorChange, onComplete]);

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

  return (
    <div className={popupClasses}>
      <div className="favor-popup-content">
        <div className="favor-popup-icon">{getIcon()}</div>
        <div className="favor-popup-change">{changeText}</div>
        <div className="favor-popup-label">Crowd Favor</div>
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
