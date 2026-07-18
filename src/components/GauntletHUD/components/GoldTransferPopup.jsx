/**
 * GoldTransferPopup.jsx
 * HUD-anchored gold transfer component for inventory
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../../context/GameContext';

const GoldTransferPopup = ({ 
  character, 
  partyMembers, 
  onClose, 
  onTransfer,
  corner,
  isRotated = false,
  anchorRef
}) => {
  const { state } = useGame();
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  const [amount, setAmount] = useState(10);
  
  // Check for gold in multiple places - need to check BOTH state.characters (tokens) 
  // AND state.playerCharacters (source of truth for currency updates)
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
  
  // Use the higher value (in case one source is outdated)
  const currentGold = Math.max(tokenGold, pcMapGold);
  const otherMembers = partyMembers.filter(m => m.id !== character?.id);
  
  const handleTransfer = () => {
    if (!selectedRecipient || amount <= 0 || amount > currentGold) return;
    onTransfer(selectedRecipient, amount);
    onClose();
  };

  const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
  const isTopHud = corner === 'topLeft' || corner === 'topRight';
  const hudRect = anchorRef?.current?.getBoundingClientRect();
  const popupStyle = hudRect ? {
    width: `${hudRect.width}px`,
    maxWidth: `${hudRect.width}px`,
    maxHeight: `${hudRect.height}px`,
    ...(isLeftHud
      ? { left: `${hudRect.right + 10}px`, right: 'auto' }
      : { right: `${window.innerWidth - hudRect.left + 10}px`, left: 'auto' }),
    ...(isTopHud
      ? { top: `${hudRect.top}px`, bottom: 'auto' }
      : { bottom: `${window.innerHeight - hudRect.bottom}px`, top: 'auto' })
  } : undefined;

  const popupClasses = [
    'gold-transfer-hud-popup',
    corner,
    isRotated ? 'rotated' : '',
    isLeftHud ? 'position-right' : 'position-left'
  ].filter(Boolean).join(' ');
  
  return createPortal(
    <div className="gold-transfer-popup-backdrop">
      <div className={popupClasses} style={popupStyle}>
        <div className="gold-transfer-popup-header">
          <span className="gold-transfer-popup-title">Send Gold</span>
          <button className="gold-transfer-popup-close" onClick={onClose} aria-label="Close">
            X
          </button>
        </div>
        <div className="gold-transfer-popup-body">
      <div className="gold-transfer-content hudpopup-content">
        <div className="gold-transfer-balance">
          Your Gold: <strong>{currentGold} GP</strong>
        </div>
        
        <div className="gold-transfer-section">
          <div className="gold-transfer-label">Send to:</div>
          <div className="gold-transfer-recipients">
            {otherMembers.length === 0 ? (
              <div className="gold-transfer-empty">No other party members</div>
            ) : (
              otherMembers.map(member => {
                const memberGold = member.inventory?.gold || member.inventory?.gp || member.gold || 0;
                return (
                  <div 
                    key={member.id}
                    className={`gold-transfer-recipient ${selectedRecipient === member.id ? 'selected' : ''}`}
                    onClick={() => setSelectedRecipient(member.id)}
                  >
                    <div className="recipient-portrait">
                      <img 
                        src={member.images?.token || member.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
                        alt={member.name}
                        onError={(e) => {
                          e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                        }}
                      />
                    </div>
                    <div className="recipient-info">
                      <div className="recipient-name">{member.name}</div>
                      <div className="recipient-gold">💰 {memberGold} GP</div>
                    </div>
                    {selectedRecipient === member.id && (
                      <div className="recipient-check">✓</div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
        
        <div className="gold-transfer-section">
          <div className="gold-transfer-label">Amount:</div>
          <div className="gold-transfer-amount">
            <button 
              className="gold-amount-btn"
              onClick={() => setAmount(Math.max(1, amount - 10))}
            >
              -10
            </button>
            <button 
              className="gold-amount-btn"
              onClick={() => setAmount(Math.max(1, amount - 1))}
            >
              -1
            </button>
            <input 
              type="number"
              className="gold-amount-input"
              value={amount}
              min={1}
              max={currentGold}
              onChange={(e) => setAmount(Math.min(currentGold, Math.max(1, parseInt(e.target.value) || 0)))}
            />
            <button 
              className="gold-amount-btn"
              onClick={() => setAmount(Math.min(currentGold, amount + 1))}
            >
              +1
            </button>
            <button 
              className="gold-amount-btn"
              onClick={() => setAmount(Math.min(currentGold, amount + 10))}
            >
              +10
            </button>
          </div>
          <div className="gold-transfer-presets">
            <button onClick={() => setAmount(Math.min(currentGold, 10))}>10</button>
            <button onClick={() => setAmount(Math.min(currentGold, 25))}>25</button>
            <button onClick={() => setAmount(Math.min(currentGold, 50))}>50</button>
            <button onClick={() => setAmount(Math.min(currentGold, 100))}>100</button>
            <button onClick={() => setAmount(currentGold)}>All</button>
          </div>
        </div>
      </div>
      
      <div className="gold-transfer-actions">
        <button className="gold-transfer-cancel" onClick={onClose}>
          Cancel
        </button>
        <button 
          className={`gold-transfer-send ${(!selectedRecipient || amount <= 0 || amount > currentGold) ? 'disabled' : ''}`}
          onClick={handleTransfer}
          disabled={!selectedRecipient || amount <= 0 || amount > currentGold}
        >
          Send {amount} GP
        </button>
      </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default GoldTransferPopup;
