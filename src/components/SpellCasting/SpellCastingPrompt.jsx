/**
 * SpellCastingPrompt.jsx
 * A draggable popup for spell slot selection when casting spells outside combat
 * Positions itself next to the casting character's HUD or center screen if no HUD
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getSpellIcon } from '../../config/spellIconMapping';
import './SpellCastingPrompt.css';

// Get spell school icon
const getSchoolIcon = (school) => {
  const schools = {
    'Abjuration': '🛡️', 'A': '🛡️',
    'Conjuration': '🌀', 'C': '🌀',
    'Divination': '👁️', 'D': '👁️',
    'Enchantment': '💫', 'E': '💫',
    'Evocation': '💥', 'V': '💥',
    'Illusion': '🌫️', 'I': '🌫️',
    'Necromancy': '💀', 'N': '💀',
    'Transmutation': '🔄', 'T': '🔄'
  };
  return schools[school] || '✨';
};

const SpellCastingPrompt = ({
  spell,
  caster,
  hudCorner, // 'bottomLeft', 'bottomRight', 'topLeft', 'topRight', or null for center
  spellSlots, // { 1: { current: 2, max: 4 }, 2: { current: 1, max: 3 }, ... }
  usedSlots, // { 1: 2, 2: 2, ... }
  onConfirm, // (spell, slotLevel) => void
  onCancel,
  isRotated = false // For top HUDs that are rotated 180°
}) => {
  const [selectedSlotLevel, setSelectedSlotLevel] = useState(spell.level || 1);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const promptRef = useRef(null);

  const isCantrip = (spell.level || 0) === 0;

  // Calculate initial position based on HUD corner
  useEffect(() => {
    if (position !== null) return; // Already positioned

    const promptWidth = 320;
    const promptHeight = 400;
    const padding = 20;

    let x, y;

    if (!hudCorner) {
      // Center of screen
      x = (window.innerWidth - promptWidth) / 2;
      y = (window.innerHeight - promptHeight) / 2;
    } else {
      switch (hudCorner) {
        case 'bottomLeft':
        case 'topRight':
          // Popup appears to the RIGHT of the HUD
          x = 380 + padding; // HUD width + padding
          y = hudCorner === 'bottomLeft'
            ? window.innerHeight - promptHeight - padding - 100
            : padding + 100;
          break;
        case 'topLeft':
        case 'bottomRight':
          // Popup appears to the LEFT of the HUD
          x = window.innerWidth - 380 - promptWidth - padding;
          y = hudCorner === 'topLeft'
            ? padding + 100
            : window.innerHeight - promptHeight - padding - 100;
          break;
        default:
          x = (window.innerWidth - promptWidth) / 2;
          y = (window.innerHeight - promptHeight) / 2;
      }
    }

    // Clamp to viewport
    x = Math.max(padding, Math.min(window.innerWidth - promptWidth - padding, x));
    y = Math.max(padding, Math.min(window.innerHeight - promptHeight - padding, y));

    setPosition({ x, y });
  }, [hudCorner, position]);

  // Get available spell slots at each level
  const getAvailableSlots = useCallback(() => {
    const available = {};
    if (!spellSlots || isCantrip) return available;

    // Debug log to help identify the format
    console.log('[SpellCastingPrompt] spellSlots:', spellSlots);

    for (let level = spell.level || 1; level <= 9; level++) {
      const slotData = spellSlots[level];

      if (!slotData) continue;

      let total, remaining;

      // Handle different spellSlot formats:
      // Format 1: { 1: 4, 2: 3 } (just numbers - total slots)
      // Format 2: { 1: { max: 4, current: 2 } } where current = remaining slots
      // Format 3: { 1: { max: 4, used: 1 } } where used = consumed slots
      // Format 4: { 1: { total: 4, remaining: 3 } }

      if (typeof slotData === 'number') {
        // Format 1: Just a number (total slots)
        total = slotData;
        remaining = slotData - (usedSlots?.[level] || 0);
      } else if (typeof slotData === 'object') {
        // Object format - check various property names
        total = slotData.max ?? slotData.total ?? slotData.slots ?? 0;

        // Check if 'current' means remaining (common in 5etools format)
        // or if we have explicit 'remaining' or 'used'
        if (slotData.remaining !== undefined) {
          remaining = slotData.remaining;
        } else if (slotData.used !== undefined) {
          remaining = total - slotData.used;
        } else if (slotData.current !== undefined) {
          // In most D&D VTT systems, 'current' means remaining slots
          remaining = slotData.current;
        } else {
          // Default to total if no usage data
          remaining = total - (usedSlots?.[level] || 0);
        }
      } else {
        continue;
      }

      // Account for externally tracked used slots (only for plain number format
      // which doesn't track its own usage; object formats already handle remaining/used internally)
      // Note: For number format, usedSlots was already applied above in the remaining calculation

      if (total > 0) {
        available[level] = {
          total: total,
          used: total - remaining,
          remaining: remaining
        };
      }
    }

    console.log('[SpellCastingPrompt] availableSlots:', available);
    return available;
  }, [spellSlots, usedSlots, spell.level, isCantrip]);

  const availableSlots = getAvailableSlots();
  const canCast = isCantrip || (availableSlots[selectedSlotLevel]?.remaining > 0);

  // Handle dragging
  const handleMouseDown = (e) => {
    if (e.target.closest('.spell-prompt-content')) return; // Don't drag from content area

    e.preventDefault();
    if (promptRef.current) {
      const rect = promptRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  // Handle touch events for dragging
  const handleTouchStart = (e) => {
    if (e.target.closest('.spell-prompt-content')) return;

    const touch = e.touches[0];
    if (promptRef.current) {
      const rect = promptRef.current.getBoundingClientRect();
      setDragOffset({
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      });
      setIsDragging(true);
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleTouchMove = (e) => {
      const touch = e.touches[0];
      setPosition({
        x: touch.clientX - dragOffset.x,
        y: touch.clientY - dragOffset.y
      });
    };

    const handleTouchEnd = () => {
      setIsDragging(false);
    };

    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, dragOffset]);

  // Format spell range
  const formatRange = () => {
    const range = spell.range;
    if (!range) return 'Touch';
    if (typeof range === 'string') return range;
    if (range.distance?.type === 'self') return 'Self';
    if (range.distance?.type === 'touch') return 'Touch';
    if (range.distance?.amount) {
      return `${range.distance.amount} ${range.distance.type || 'feet'}`;
    }
    return range.type || 'Touch';
  };

  // Format casting time
  const formatCastingTime = () => {
    if (!spell.time) return '1 action';
    const time = spell.time[0];
    return `${time.number || 1} ${time.unit || 'action'}`;
  };

  // Format duration
  const formatDuration = () => {
    const dur = spell.duration?.[0];
    if (!dur) return 'Instantaneous';
    if (dur.concentration) {
      const amount = dur.duration?.amount || 1;
      const type = dur.duration?.type || 'minute';
      return `Conc., up to ${amount} ${type}${amount > 1 ? 's' : ''}`;
    }
    if (dur.type === 'instant') return 'Instantaneous';
    if (dur.duration?.amount) {
      return `${dur.duration.amount} ${dur.duration.type}${dur.duration.amount > 1 ? 's' : ''}`;
    }
    return dur.type || 'Instantaneous';
  };

  const handleConfirm = () => {
    onConfirm(spell, isCantrip ? 0 : selectedSlotLevel);
  };

  if (!position) return null;

  // Determine if prompt should be rotated (for top HUDs)
  const shouldRotate = isRotated && (hudCorner === 'topLeft' || hudCorner === 'topRight');

  const promptContent = (
    <div
      ref={promptRef}
      className={`spell-casting-prompt ${shouldRotate ? 'rotated' : ''} ${isDragging ? 'dragging' : ''}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {/* Drag Handle */}
      <div className="spell-prompt-drag-handle">
        <span className="drag-dots">⋮≡</span>
        <span className="spell-prompt-title">Cast Spell</span>
        <button className="spell-prompt-close" onClick={onCancel}>✕</button>
      </div>

      <div className="spell-prompt-content">
        {/* Spell Info Header */}
        <div className="spell-prompt-header">
          <div className="spell-prompt-icon">
            <img
              src={getSpellIcon(spell)}
              alt={spell.name}
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
            <span className="spell-icon-fallback" style={{ display: 'none' }}>
              {getSchoolIcon(spell.school)}
            </span>
          </div>
          <div className="spell-prompt-info">
            <div className="spell-prompt-name">{spell.name}</div>
            <div className="spell-prompt-meta">
              {isCantrip ? 'Cantrip' : `Level ${spell.level}`} • {spell.school}
            </div>
          </div>
        </div>

        {/* Spell Details */}
        <div className="spell-prompt-details">
          <div className="spell-detail-row">
            <span className="spell-detail-label">⏱ Casting Time:</span>
            <span className="spell-detail-value">{formatCastingTime()}</span>
          </div>
          <div className="spell-detail-row">
            <span className="spell-detail-label">📍 Range:</span>
            <span className="spell-detail-value">{formatRange()}</span>
          </div>
          <div className="spell-detail-row">
            <span className="spell-detail-label">⏳ Duration:</span>
            <span className="spell-detail-value">{formatDuration()}</span>
          </div>
        </div>

        {/* Spell Tags */}
        <div className="spell-prompt-tags">
          {spell.concentration && (
            <span className="spell-tag concentration">🎯 Concentration</span>
          )}
          {spell.ritual && (
            <span className="spell-tag ritual">📖 Ritual</span>
          )}
        </div>

        {/* Slot Selection (for leveled spells) */}
        {!isCantrip && Object.keys(availableSlots).length > 0 && (
          <div className="spell-slot-selection">
            <div className="slot-selection-label">Cast at Level:</div>
            <div className="slot-buttons">
              {Object.entries(availableSlots).map(([level, data]) => (
                <button
                  key={level}
                  className={`slot-btn ${parseInt(level) === selectedSlotLevel ? 'selected' : ''} ${data.remaining <= 0 ? 'empty' : ''}`}
                  onClick={() => setSelectedSlotLevel(parseInt(level))}
                  disabled={data.remaining <= 0}
                  title={`Level ${level}: ${data.remaining}/${data.total} slots remaining`}
                >
                  <span className="slot-level">{level}</span>
                  <span className="slot-remaining">({data.remaining})</span>
                </button>
              ))}
            </div>
            {selectedSlotLevel > spell.level && (
              <div className="upcast-notice">
                ⬆️ Upcasting at level {selectedSlotLevel}!
              </div>
            )}
          </div>
        )}

        {/* No Slots Warning */}
        {!isCantrip && Object.keys(availableSlots).length === 0 && (
          <div className="no-slots-warning">
            ⚠️ No spell slots available!
          </div>
        )}

        {/* Caster Info */}
        <div className="spell-caster-info">
          <span className="caster-label">Caster:</span>
          <span className="caster-name">{caster?.name || 'Unknown'}</span>
        </div>

        {/* Action Buttons */}
        <div className="spell-prompt-actions">
          <button
            className="spell-prompt-btn cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className={`spell-prompt-btn confirm ${!canCast ? 'disabled' : ''}`}
            onClick={handleConfirm}
            disabled={!canCast}
          >
            {isCantrip ? '✨ Cast Cantrip' : `✨ Cast (Level ${selectedSlotLevel})`}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(promptContent, document.body);
};

export default SpellCastingPrompt;
