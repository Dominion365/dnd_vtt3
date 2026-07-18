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
  { id: 'black', name: 'Black', color: '#000000' },
  { id: 'red', name: 'Red', color: '#ff4a4a' },
  { id: 'orange', name: 'Orange', color: '#ff8c00' },
  { id: 'gold', name: 'Gold', color: '#ffd700' },
  { id: 'green', name: 'Green', color: '#4aff7a' },
  { id: 'blue', name: 'Blue', color: '#4a9eff' },
  { id: 'pink', name: 'Pink', color: '#ff69b4' },
  { id: 'white', name: 'White', color: '#ffffff' }
];

const DICE_MODES = [
  { id: 'digital', name: '3D Dice', description: 'Animated 3D dice' },
  { id: 'auto', name: 'Auto Rolls', description: 'Instant results' },
  { id: 'manual-raw', name: 'Manual (Raw)', description: 'Enter dice, bonuses added' },
  { id: 'manual-total', name: 'Manual (Total)', description: 'Enter total, bonuses shown' }
];

const DICE_ROLL_LOCATIONS = [
  { id: 'hud', name: 'Over HUD', description: 'Roll directly over this player HUD' },
  { id: 'inward', name: 'Beside HUD', description: 'Roll inward, between the left and right HUDs' },
  { id: 'center', name: 'Screen Center', description: 'Roll in the center of the shared screen' }
];

const DEFAULT_DICE_COLOR = '#9b59b6';
const DEFAULT_DICE_TEXT_COLOR = '#ffffff';
const DEFAULT_DICE_SCALE = 6;
const DEFAULT_FONT_SCALE = 1;
const FONT_SCALE_MIN = 0.85;
const FONT_SCALE_MAX = 1.25;

const normalizeHexColor = (value, fallback = DEFAULT_DICE_COLOR) => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toLowerCase() : fallback;
};

const normalizeFontScale = (value, fallback = DEFAULT_FONT_SCALE) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return fallback;
  return Math.max(FONT_SCALE_MIN, Math.min(FONT_SCALE_MAX, numericValue));
};

const legacyFontSizeToScale = (fontSize) => {
  if (fontSize === 'small') return 0.92;
  if (fontSize === 'large') return 1.12;
  return DEFAULT_FONT_SCALE;
};

const SettingsPanel = ({ settings, onUpdate, characters, onClose, corner = 'center', character = null }) => {
  const { dispatch } = useGame();
  const initialDiceColor = normalizeHexColor(settings.diceColor || DEFAULT_DICE_COLOR);
  const initialDiceTextColor = normalizeHexColor(settings.diceTextColor, DEFAULT_DICE_TEXT_COLOR);
  const initialFontScale = normalizeFontScale(settings.fontScale, legacyFontSizeToScale(settings.fontSize));
  const [localSettings, setLocalSettings] = useState({
    ...settings,
    diceColor: initialDiceColor,
    diceTextColor: initialDiceTextColor,
    diceScale: settings.diceScale || DEFAULT_DICE_SCALE,
    diceRollLocation: settings.diceRollLocation || 'inward',
    diceMode: settings.diceMode || 'digital',
    fontScale: initialFontScale,
    requireMoveConfirmation: settings.requireMoveConfirmation !== false,
    tokenRingSync: settings.tokenRingSync !== false // Default to true
  });

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showCustomDiceColor, setShowCustomDiceColor] = useState(false);
  const [customDiceColor, setCustomDiceColor] = useState(initialDiceColor);
  const [showCustomDiceTextColor, setShowCustomDiceTextColor] = useState(false);
  const [customDiceTextColor, setCustomDiceTextColor] = useState(initialDiceTextColor);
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

  const handleFontScaleChange = (value) => {
    const nextFontScale = normalizeFontScale(value);
    setLocalSettings(prev => ({ ...prev, fontScale: nextFontScale }));
    onUpdate({ fontScale: nextFontScale });
  };

  const adjustFontScale = (delta) => {
    handleFontScaleChange(fontScale + delta);
  };

  const selectedCharacter = characters.find(c => c.id === localSettings.assignedCharacterId) || character;
  const currentDiceColor = normalizeHexColor(localSettings.diceColor || DEFAULT_DICE_COLOR);
  const currentDiceTextColor = normalizeHexColor(localSettings.diceTextColor, DEFAULT_DICE_TEXT_COLOR);
  const currentDiceScale = localSettings.diceScale || DEFAULT_DICE_SCALE;

  const rollTestDie = (overrides = {}) => {
    const diceColor = normalizeHexColor(overrides.diceColor || currentDiceColor);
    const diceTextColor = normalizeHexColor(overrides.diceTextColor || currentDiceTextColor, DEFAULT_DICE_TEXT_COLOR);
    const diceScale = overrides.diceScale || currentDiceScale;
    const diceRollLocation = overrides.diceRollLocation || localSettings.diceRollLocation || 'inward';

    dispatch({
      type: 'SHOW_3D_DICE',
      payload: {
        notation: '1d20',
        autoRoll: true,
        position: corner,
        rollerId: selectedCharacter?.id || null,
        rollerName: selectedCharacter?.name || 'Test Roll',
        rollerToken: selectedCharacter?.images?.token || selectedCharacter?.tokenPath || null,
        rollType: 'settings',
        rollLabel: 'Test Die Roll',
        modifier: 0,
        diceColor,
        diceTextColor,
        diceScale,
        diceRollLocation,
        showPopup: false,
        popupDuration: 2500
      }
    });
  };

  const handleDiceModeSelect = (modeId) => {
    handleChange('diceMode', modeId);
    if (modeId === 'digital') {
      rollTestDie();
    }
  };

  const handleDiceRollLocationSelect = (locationId) => {
    handleChange('diceRollLocation', locationId);
    rollTestDie({ diceRollLocation: locationId });
  };

  const handleOpenCustomDiceColor = () => {
    setCustomDiceColor(currentDiceColor);
    setShowCustomDiceColor(true);
  };

  const handleAcceptCustomDiceColor = () => {
    const acceptedColor = normalizeHexColor(customDiceColor);
    handleChange('diceColor', acceptedColor);
    setCustomDiceColor(acceptedColor);
    setShowCustomDiceColor(false);
    rollTestDie({ diceColor: acceptedColor });
  };

  const handleOpenCustomDiceTextColor = () => {
    setCustomDiceTextColor(currentDiceTextColor);
    setShowCustomDiceTextColor(true);
  };

  const handleAcceptCustomDiceTextColor = () => {
    const acceptedColor = normalizeHexColor(customDiceTextColor, DEFAULT_DICE_TEXT_COLOR);
    handleChange('diceTextColor', acceptedColor);
    setCustomDiceTextColor(acceptedColor);
    setShowCustomDiceTextColor(false);
    rollTestDie({ diceTextColor: acceptedColor });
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

    onUpdate({
      ...localSettings,
      diceColor: currentDiceColor,
      diceTextColor: currentDiceTextColor,
      diceScale: currentDiceScale,
      fontScale: normalizeFontScale(localSettings.fontScale),
      requireMoveConfirmation: localSettings.requireMoveConfirmation !== false
    });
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

  const fontScale = normalizeFontScale(localSettings.fontScale);
  const fontScalePercent = Math.round(fontScale * 100);

  return (
    <div style={{ padding: '14px', textAlign: 'left' }}>
      {/* Font Size */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
          Font Scale: {fontScalePercent}%
        </div>
        <div className="font-scale-control">
          <button type="button" className="font-scale-step" onClick={() => adjustFontScale(-0.01)} title="Smaller text">
            A-
          </button>
          <input
            type="range"
            min={FONT_SCALE_MIN * 100}
            max={FONT_SCALE_MAX * 100}
            step={1}
            value={fontScalePercent}
            onChange={(e) => handleFontScaleChange(parseInt(e.target.value, 10) / 100)}
            style={{ flex: 1 }}
          />
          <button type="button" className="font-scale-step" onClick={() => adjustFontScale(0.01)} title="Larger text">
            A+
          </button>
        </div>
      </div>

      {/* Color Tint */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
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
      <div style={{ marginBottom: '14px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px',
          borderRadius: '8px',
          background: 'rgba(40, 40, 60, 0.3)',
          cursor: 'pointer'
        }}
          data-testid="token-ring-sync-toggle"
          role="button"
          aria-pressed={localSettings.tokenRingSync}
          tabIndex={0}
          onClick={() => handleChange('tokenRingSync', !localSettings.tokenRingSync)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleChange('tokenRingSync', !localSettings.tokenRingSync);
            }
          }}
        >
          <div>
            <div style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))', fontWeight: 500 }}>
              Sync Token Ring Color
            </div>
            <div style={{ fontSize: 'calc(0.65rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)' }}>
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
      <div style={{ marginBottom: '14px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px',
          borderRadius: '8px',
          background: 'rgba(40, 40, 60, 0.3)',
          cursor: 'pointer'
        }}
          onClick={() => handleChange('requireMoveConfirmation', localSettings.requireMoveConfirmation === false)}
        >
          <div>
            <div style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))', fontWeight: 500 }}>
              Require Move Confirmation
            </div>
            <div style={{ fontSize: 'calc(0.65rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)' }}>
              Show confirm/cancel buttons after moving
            </div>
          </div>
          <div style={{
            width: '44px',
            height: '24px',
            borderRadius: '12px',
            background: localSettings.requireMoveConfirmation !== false ? 'var(--accent-purple)' : 'rgba(60, 60, 80, 0.6)',
            padding: '2px',
            transition: 'background 0.2s ease'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: 'white',
              transform: localSettings.requireMoveConfirmation !== false ? 'translateX(20px)' : 'translateX(0)',
              transition: 'transform 0.2s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Dice Color */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
          3D Dice Color
        </div>
        <div className="dice-color-grid">
          {DICE_COLORS.map(color => (
            <button
              type="button"
              key={color.id}
              className={`dice-color-swatch ${localSettings.diceColor === color.color ? 'selected' : ''}`}
              onClick={() => handleChange('diceColor', color.color)}
              style={{
                '--dice-color': color.color
              }}
              title={color.name}
            />
          ))}
          <button
            type="button"
            className={`custom-dice-color-swatch ${!DICE_COLORS.some(color => color.color.toLowerCase() === currentDiceColor) ? 'selected' : ''}`}
            onClick={handleOpenCustomDiceColor}
            title="Custom Color"
            style={{
              '--custom-dice-color': currentDiceColor
            }}
          >
            <span />
          </button>
        </div>

        {showCustomDiceColor && (
          <div className="custom-dice-color-panel">
            <div className="custom-dice-color-preview" style={{ '--custom-dice-color': normalizeHexColor(customDiceColor) }}>
              <input
                type="color"
                value={normalizeHexColor(customDiceColor)}
                onChange={(e) => setCustomDiceColor(e.target.value)}
                aria-label="Custom dice color"
              />
              <input
                type="text"
                value={customDiceColor}
                onChange={(e) => setCustomDiceColor(e.target.value)}
                aria-label="Custom dice color hex"
                maxLength={7}
              />
            </div>
            <div className="custom-dice-color-actions">
              <button type="button" onClick={() => rollTestDie({ diceColor: normalizeHexColor(customDiceColor) })}>
                Test Die Roll
              </button>
              <button type="button" className="primary" onClick={handleAcceptCustomDiceColor}>
                Accept
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dice Text Color */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
          3D Dice Text Color
        </div>
        <div className="dice-color-grid" aria-label="3D dice text color">
          {DICE_COLORS.map(color => (
            <button
              type="button"
              key={`text-${color.id}`}
              className={`dice-color-swatch ${currentDiceTextColor === color.color.toLowerCase() ? 'selected' : ''}`}
              onClick={() => handleChange('diceTextColor', color.color)}
              style={{ '--dice-color': color.color }}
              title={`${color.name} dice text`}
              aria-label={`${color.name} dice text`}
            />
          ))}
          <button
            type="button"
            className={`custom-dice-color-swatch ${!DICE_COLORS.some(color => color.color.toLowerCase() === currentDiceTextColor) ? 'selected' : ''}`}
            onClick={handleOpenCustomDiceTextColor}
            title="Custom Dice Text Color"
            aria-label="Custom dice text color"
            style={{ '--custom-dice-color': currentDiceTextColor }}
          >
            <span />
          </button>
        </div>

        {showCustomDiceTextColor && (
          <div className="custom-dice-color-panel">
            <div
              className="custom-dice-color-preview"
              style={{ '--custom-dice-color': normalizeHexColor(customDiceTextColor, DEFAULT_DICE_TEXT_COLOR) }}
            >
              <input
                type="color"
                value={normalizeHexColor(customDiceTextColor, DEFAULT_DICE_TEXT_COLOR)}
                onChange={(e) => setCustomDiceTextColor(e.target.value)}
                aria-label="Custom dice text color picker"
              />
              <input
                type="text"
                value={customDiceTextColor}
                onChange={(e) => setCustomDiceTextColor(e.target.value)}
                aria-label="Custom dice text color hex"
                maxLength={7}
              />
            </div>
            <div className="custom-dice-color-actions">
              <button
                type="button"
                onClick={() => rollTestDie({
                  diceTextColor: normalizeHexColor(customDiceTextColor, DEFAULT_DICE_TEXT_COLOR)
                })}
              >
                Test Die Roll
              </button>
              <button type="button" className="primary" onClick={handleAcceptCustomDiceTextColor}>
                Accept
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dice Size */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
          3D Dice Size: {localSettings.diceScale || 6}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))' }}>🎲−</span>
          <input
            type="range"
            min={2}
            max={35}
            step={0.5}
            value={localSettings.diceScale || 6}
            onChange={(e) => handleChange('diceScale', parseFloat(e.target.value))}
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))' }}>🎲+</span>
        </div>
      </div>

      {/* Dice Roll Location */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
          3D Dice Roll Location
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {DICE_ROLL_LOCATIONS.map(location => (
            <button
              type="button"
              key={location.id}
              onClick={() => handleDiceRollLocationSelect(location.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '2px',
                padding: '9px 10px',
                borderRadius: '8px',
                background: localSettings.diceRollLocation === location.id ? 'rgba(155, 89, 182, 0.2)' : 'rgba(40, 40, 60, 0.3)',
                border: localSettings.diceRollLocation === location.id ? '1px solid var(--border-active)' : '1px solid transparent',
                color: 'inherit',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%'
              }}
            >
              <span style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))', fontWeight: 600 }}>
                {location.name}
              </span>
              <span style={{ fontSize: 'calc(0.65rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)' }}>
                {location.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Dice Mode */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
          Dice Mode
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {DICE_MODES.map(mode => (
            <div
              key={mode.id}
              onClick={() => handleDiceModeSelect(mode.id)}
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
                <div style={{ fontSize: 'calc(0.8rem * var(--hud-font-scale, 1))', fontWeight: 500, marginBottom: '2px' }}>
                  {mode.name}
                </div>
                <div style={{ fontSize: 'calc(0.65rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)' }}>
                  {mode.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Character */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ fontSize: 'calc(0.7rem * var(--hud-font-scale, 1))', color: 'var(--text-muted)', marginBottom: '8px' }}>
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
          fontSize: 'calc(0.85rem * var(--hud-font-scale, 1))',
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
