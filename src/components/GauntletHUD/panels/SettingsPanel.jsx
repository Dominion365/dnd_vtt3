/**
 * SettingsPanel.jsx
 * HUD Settings panel for customizing the player HUD
 */

import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../../../context/GameContext';
import { useDragScroll } from '../../../hooks/useDragScroll';

// Color tints with associated ring colors for token sync
const COLOR_TINTS = [
  { id: 'dark', name: 'Dark', bg: 'rgba(15, 15, 20, 0.90)', ringColor: '#666666' },
  { id: 'red', name: 'Red', bg: 'rgba(60, 20, 20, 0.90)', ringColor: '#ff4a4a' },
  { id: 'green', name: 'Green', bg: 'rgba(20, 60, 20, 0.90)', ringColor: '#4aff7a' },
  { id: 'blue', name: 'Blue', bg: 'rgba(20, 20, 60, 0.90)', ringColor: '#4a9eff' },
  { id: 'gold', name: 'Gold', bg: 'rgba(60, 50, 10, 0.90)', ringColor: '#ffd700' },
  { id: 'purple', name: 'Purple', bg: 'rgba(40, 20, 60, 0.90)', ringColor: '#9b59b6' }
];

// Dice color options (separate from HUD color)
const DICE_COLORS = [
  { id: 'red', name: 'Red', color: '#ff4a4a' },
  { id: 'orange', name: 'Orange', color: '#ff8c00' },
  { id: 'gold', name: 'Gold', color: '#ffd700' },
  { id: 'green', name: 'Green', color: '#4aff7a' },
  { id: 'blue', name: 'Blue', color: '#4a9eff' },
  { id: 'purple', name: 'Purple', color: '#9b59b6' },
  { id: 'pink', name: 'Pink', color: '#ff69b4' },
  { id: 'white', name: 'White', color: '#ffffff' }
];

const DICE_MODES = [
  { id: 'digital', name: '3D Dice', description: 'Animated 3D dice' },
  { id: 'auto', name: 'Auto Rolls', description: 'Instant results' },
  { id: 'manual-raw', name: 'Manual (Raw)', description: 'Enter dice, bonuses added' },
  { id: 'manual-total', name: 'Manual (Total)', description: 'Enter total, bonuses shown' }
];

const FONT_SIZES = ['small', 'medium', 'large'];

const SettingsPanel = ({ settings, onUpdate, characters, onClose }) => {
  const { dispatch } = useGame();
  const [localSettings, setLocalSettings] = useState({
    ...settings,
    tokenRingSync: settings.tokenRingSync !== false // Default to true
  });

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const dropdownOptionsRef = useRef(null);

  // Enable touch-drag scrolling for the dropdown list
  useDragScroll({
    containerRef: dropdownOptionsRef,
    enabled: isDropdownOpen,
    direction: 'vertical',
    overscrollBehavior: 'clamp'
  });

  // Click outside to close character dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChange = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    // If token ring sync is enabled and color changed, update character's themeColor
    if (localSettings.tokenRingSync && localSettings.assignedCharacterId) {
      const selectedTint = COLOR_TINTS.find(t => t.id === localSettings.colorTint);
      if (selectedTint) {
        dispatch({
          type: 'UPDATE_PC_FIELD',
          payload: {
            characterId: localSettings.assignedCharacterId,
            path: 'themeColor',
            value: selectedTint.ringColor
          }
        });
      }
    }

    onUpdate(localSettings);
    onClose();
  };

  // Update character theme color when color tint changes and sync is enabled
  useEffect(() => {
    if (localSettings.tokenRingSync && localSettings.assignedCharacterId && localSettings.colorTint) {
      const selectedTint = COLOR_TINTS.find(t => t.id === localSettings.colorTint);
      if (selectedTint) {
        dispatch({
          type: 'UPDATE_PC_FIELD',
          payload: {
            characterId: localSettings.assignedCharacterId,
            path: 'themeColor',
            value: selectedTint.ringColor
          }
        });
      }
    }
  }, [localSettings.colorTint, localSettings.tokenRingSync, localSettings.assignedCharacterId, dispatch]);

  const fontSizeIndex = FONT_SIZES.indexOf(localSettings.fontSize || 'medium');

  return (
    <div style={{ padding: '20px', textAlign: 'left' }}>
      {/* Font Size */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          Font Size
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.8rem' }}>A-</span>
          <input
            type="range"
            min={0}
            max={2}
            value={fontSizeIndex >= 0 ? fontSizeIndex : 1}
            onChange={(e) => handleChange('fontSize', FONT_SIZES[parseInt(e.target.value)])}
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: '0.8rem' }}>A+</span>
        </div>
      </div>

      {/* Color Tint */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          HUD Color
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
          {COLOR_TINTS.map(color => (
            <div
              key={color.id}
              onClick={() => handleChange('colorTint', color.id)}
              style={{
                aspectRatio: '1',
                borderRadius: '8px',
                background: color.bg,
                border: localSettings.colorTint === color.id ? '2px solid white' : '2px solid transparent',
                cursor: 'pointer',
                position: 'relative'
              }}
              title={color.name}
            >
              {/* Show ring color indicator */}
              <div style={{
                position: 'absolute',
                bottom: '2px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: color.ringColor,
                border: '1px solid rgba(255,255,255,0.3)'
              }} />
            </div>
          ))}
        </div>
      </div>

      {/* Token Ring Sync Toggle */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px',
          borderRadius: '8px',
          background: 'rgba(40, 40, 60, 0.3)',
          cursor: 'pointer'
        }}
          onClick={() => handleChange('tokenRingSync', !localSettings.tokenRingSync)}
        >
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
              Sync Token Ring Color
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
              Match character token ring to HUD color
            </div>
          </div>
          <div style={{
            width: '44px',
            height: '24px',
            borderRadius: '12px',
            background: localSettings.tokenRingSync ? 'var(--accent-purple)' : 'rgba(60, 60, 80, 0.6)',
            padding: '2px',
            transition: 'background 0.2s ease'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: 'white',
              transform: localSettings.tokenRingSync ? 'translateX(20px)' : 'translateX(0)',
              transition: 'transform 0.2s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Move Confirmation Toggle */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px',
          borderRadius: '8px',
          background: 'rgba(40, 40, 60, 0.3)',
          cursor: 'pointer'
        }}
          onClick={() => handleChange('requireMoveConfirmation', !localSettings.requireMoveConfirmation)}
        >
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
              Require Move Confirmation
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
              Show confirm/cancel buttons after moving
            </div>
          </div>
          <div style={{
            width: '44px',
            height: '24px',
            borderRadius: '12px',
            background: localSettings.requireMoveConfirmation ? 'var(--accent-purple)' : 'rgba(60, 60, 80, 0.6)',
            padding: '2px',
            transition: 'background 0.2s ease'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: 'white',
              transform: localSettings.requireMoveConfirmation ? 'translateX(20px)' : 'translateX(0)',
              transition: 'transform 0.2s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Dice Color */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          3D Dice Color
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '8px' }}>
          {DICE_COLORS.map(color => (
            <div
              key={color.id}
              onClick={() => handleChange('diceColor', color.color)}
              style={{
                aspectRatio: '1',
                borderRadius: '8px',
                background: color.color,
                border: localSettings.diceColor === color.color ? '3px solid white' : '2px solid rgba(255,255,255,0.2)',
                cursor: 'pointer',
                boxShadow: localSettings.diceColor === color.color ? `0 0 10px ${color.color}` : 'none',
                transition: 'all 0.2s ease'
              }}
              title={color.name}
            />
          ))}
        </div>
      </div>

      {/* Dice Size */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          3D Dice Size: {localSettings.diceScale || 6}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.8rem' }}>🎲−</span>
          <input
            type="range"
            min={2}
            max={15}
            step={0.5}
            value={localSettings.diceScale || 6}
            onChange={(e) => handleChange('diceScale', parseFloat(e.target.value))}
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: '0.8rem' }}>🎲+</span>
        </div>
      </div>

      {/* Dice Mode */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          Dice Mode
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {DICE_MODES.map(mode => (
            <div
              key={mode.id}
              onClick={() => handleChange('diceMode', mode.id)}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '10px',
                borderRadius: '8px',
                background: localSettings.diceMode === mode.id ? 'rgba(155, 89, 182, 0.2)' : 'rgba(40, 40, 60, 0.3)',
                border: localSettings.diceMode === mode.id ? '1px solid var(--border-active)' : '1px solid transparent',
                cursor: 'pointer'
              }}
            >
              <div style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                border: `2px solid ${localSettings.diceMode === mode.id ? 'var(--accent-purple)' : 'var(--text-muted)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px'
              }}>
                {localSettings.diceMode === mode.id && (
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: 'var(--accent-purple)'
                  }} />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 500, marginBottom: '2px' }}>
                  {mode.name}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                  {mode.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Character */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          Character
        </div>
        <div className={`hud-custom-dropdown ${isDropdownOpen ? 'open' : ''}`} ref={dropdownRef}>
          <button
            type="button"
            className="hud-dropdown-toggle"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDropdownOpen(!isDropdownOpen);
            }}
          >
            {localSettings.assignedCharacterId ? (
              characters.find(c => c.id === localSettings.assignedCharacterId)?.name || 'Select Character'
            ) : '-- Select --'}
          </button>

          {isDropdownOpen && (
            <div className="hud-dropdown-options" ref={dropdownOptionsRef}>
              <div
                className={`hud-dropdown-option ${!localSettings.assignedCharacterId ? 'selected' : ''}`}
                onClick={() => {
                  handleChange('assignedCharacterId', '');
                  setIsDropdownOpen(false);
                }}
              >
                <div className="hud-dropdown-option-name">-- Select --</div>
              </div>

              {characters.map(char => (
                <div
                  key={char.id}
                  className={`hud-dropdown-option ${localSettings.assignedCharacterId === char.id ? 'selected' : ''}`}
                  onClick={() => {
                    handleChange('assignedCharacterId', char.id);
                    setIsDropdownOpen(false);
                  }}
                >
                  <div className="hud-dropdown-option-name">{char.name}</div>
                  <div className="hud-dropdown-option-meta">{char.race} {char.class}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        style={{
          width: '100%',
          padding: '12px',
          borderRadius: '8px',
          background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-purple-dark))',
          border: 'none',
          color: 'white',
          fontSize: '0.85rem',
          fontWeight: 600,
          cursor: 'pointer'
        }}
      >
        Save Settings
      </button>
    </div>
  );
};

export default SettingsPanel;
