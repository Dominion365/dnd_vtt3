/**
 * PotionOfferPopup.jsx
 * Popup shown to a conscious player when another character offers them a potion
 * Has a timer - if declined or timed out, the offering character doesn't spend their action
 */

import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import './PotionOfferPopup.css';

const OFFER_TIMEOUT_MS = 10000; // 10 seconds to respond

const PotionOfferPopup = ({
  offer,
  onAccept,
  onDecline,
  isRotated = false,
  corner = 'bottomLeft'
}) => {
  const [timeRemaining, setTimeRemaining] = useState(OFFER_TIMEOUT_MS);
  const startTimeRef = useRef(Date.now());
  const intervalRef = useRef(null);
  const onDeclineRef = useRef(onDecline);
  
  // Keep onDecline ref updated
  onDeclineRef.current = onDecline;
  
  useEffect(() => {
    if (!offer) return;
    
    startTimeRef.current = Date.now();
    setTimeRemaining(OFFER_TIMEOUT_MS);
    
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = Math.max(0, OFFER_TIMEOUT_MS - elapsed);
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        // Time's up - auto-decline
        console.log('[PotionOffer] Timed out, auto-declining');
        onDeclineRef.current();
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    }, 100);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [offer]);
  
  if (!offer) return null;
  
  const {
    giverName,
    giverToken,
    potionName,
    potionHealing,
    potionIcon
  } = offer;
  
  // Get timeout progress percentage
  const getTimeoutProgress = () => {
    return (timeRemaining / OFFER_TIMEOUT_MS) * 100;
  };
  
  // Determine position based on corner
  const positionClass = corner.includes('top') ? 'position-bottom' : 'position-top';
  const horizontalClass = corner.includes('Left') ? 'align-left' : 'align-right';
  
  const popupClasses = [
    'potion-offer-popup',
    positionClass,
    horizontalClass,
    isRotated ? 'rotated' : ''
  ].filter(Boolean).join(' ');
  
  return createPortal(
    <div className="potion-offer-popup-overlay">
      <div className={popupClasses}>
        <div className="potion-offer-content">
          {/* Header */}
          <div className="potion-offer-header">
            <span className="potion-offer-icon">{potionIcon || '🧪'}</span>
            <span className="potion-offer-title">Potion Offer!</span>
          </div>
          
          {/* Giver Info */}
          <div className="potion-offer-giver">
            {giverToken && (
              <img 
                src={giverToken} 
                alt={giverName}
                className="giver-portrait"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
            <div className="giver-message">
              <span className="giver-name">{giverName}</span>
              <span className="offer-text">wants to give you a potion.</span>
            </div>
          </div>
          
          {/* Potion Info */}
          <div className="potion-offer-info">
            <div className="potion-name">{potionName || 'Healing Potion'}</div>
            {potionHealing && (
              <div className="potion-healing">Heals: {potionHealing}</div>
            )}
          </div>
          
          {/* Question */}
          <div className="potion-offer-question">
            Do you accept?
          </div>
          
          {/* Timer display */}
          <div className="potion-offer-timer">
            <span className="timer-value">{Math.ceil(timeRemaining / 1000)}s</span>
          </div>
          
          {/* Timeout Progress Bar */}
          <div className="potion-offer-timeout-bar">
            <div 
              className="potion-offer-timeout-fill"
              style={{ width: `${getTimeoutProgress()}%` }}
            />
          </div>
          
          {/* Buttons */}
          <div className="potion-offer-buttons">
            <button
              className="potion-offer-btn accept"
              onClick={(e) => {
                e.stopPropagation();
                onAccept();
              }}
            >
              ✓ Yes, Accept
            </button>
            <button
              className="potion-offer-btn decline"
              onClick={(e) => {
                e.stopPropagation();
                onDecline();
              }}
            >
              ✕ No, Decline
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PotionOfferPopup;
