import React, { useState, useCallback, useMemo } from 'react';
import { calculateProficiencyBonus } from '../../models/PlayerCharacter';
import { getSpeedDisplayWithEncumbrance, getEncumbranceStatus, calculateEffectiveSpeed, calculateInventoryWeight, calculateCarryingCapacity } from '../../utils/encumbranceUtils';
import ACBadge from './sidebar/ACBadge';
import InitiativeBadge from './sidebar/InitiativeBadge';
import HPBar from './sidebar/HPBar';
import HitDiceTracker from './sidebar/HitDiceTracker';
import DeathSaves from './sidebar/DeathSaves';
import ExhaustionTracker from './sidebar/ExhaustionTracker';
import FavoritesBar from './sidebar/FavoritesBar';
import PortraitChangeDialog from './portraits/PortraitChangeDialog';
import './portraits/portrait-change.css';

/**
 * PCSheetSidebar - Left sidebar with core combat stats
 * Phase 3: Complete sidebar implementation
 */
const PCSheetSidebar = ({ character, onCharacterUpdate, isEditMode = false }) => {
  const [showPortraitDialog, setShowPortraitDialog] = useState(false);

  // Calculate stats
  const profBonus = calculateProficiencyBonus(character.level);
  
  // Get speed display with encumbrance effects
  const speedDisplay = useMemo(() => character ? getSpeedDisplayWithEncumbrance(character) : '0 ft', [character]);
  const encumbrance = useMemo(() => character ? getEncumbranceStatus(character) : null, [character]);
  
  // Speed tooltip — same pattern as AC/Initiative tooltips (BonusBreakdown):
  // absolutely positioned under the stat box, sized to fit the sidebar so it
  // doesn't overflow horizontally, and z-indexed above sibling content.
  const [showSpeedTooltip, setShowSpeedTooltip] = useState(false);
  
  // Calculate speed breakdown for tooltip (only when showSpeedTooltip is true or character changes)
  const speedBreakdown = useMemo(() => {
    if (!character || !character.id) {
      return {
        baseSpeed: 30,
        penalty: 0,
        effectiveSpeed: 30,
        currentWeight: 0,
        maxCapacity: 1,
        normalLimit: 1,
        encumberedLimit: 2,
        heavilyEncumberedLimit: 3,
        status: 'normal',
        description: 'Unencumbered'
      };
    }
    
    const currentWeight = calculateInventoryWeight(character);
    const maxCapacity = calculateCarryingCapacity(character);
    const normalLimit = maxCapacity;
    const encumberedLimit = maxCapacity * 2;
    const heavilyEncumberedLimit = maxCapacity * 3;
    
    // Get base speed
    let baseSpeed;
    if (typeof character.speed === 'number') {
      baseSpeed = character.speed;
    } else if (typeof character.speed === 'object' && character.speed.walk) {
      baseSpeed = character.speed.walk;
    } else {
      baseSpeed = 30;
    }
    
    return {
      baseSpeed,
      penalty: encumbrance?.speedPenalty || 0,
      effectiveSpeed: calculateEffectiveSpeed(character),
      currentWeight,
      maxCapacity,
      normalLimit,
      encumberedLimit,
      heavilyEncumberedLimit,
      status: encumbrance?.status,
      description: encumbrance?.description
    };
  }, [character?.id, JSON.stringify(character?.speed), character?.inventory?.items?.length]);
  
  // Handle portrait click - open portrait change dialog
  const handlePortraitClick = useCallback(() => {
    setShowPortraitDialog(true);
  }, []);

  // Handle portrait change confirmation
  const handlePortraitConfirm = useCallback((updates) => {
    if (onCharacterUpdate) {
      const updatedCharacter = {
        ...character,
        images: {
          ...character.images,
          portrait: updates.heroImage || character.images?.portrait,
          token: updates.tokenImage || character.images?.token
        }
      };
      onCharacterUpdate(updatedCharacter);
    }
    setShowPortraitDialog(false);
  }, [character, onCharacterUpdate]);

  // Handle portrait dialog close
  const handlePortraitDialogClose = useCallback(() => {
    setShowPortraitDialog(false);
  }, []);
  
  // Get character initials for placeholder portrait
  const getInitials = () => {
    if (!character.name) return '?';
    const names = character.name.split(' ');
    if (names.length === 1) return names[0].substring(0, 2).toUpperCase();
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  };
  
  return (
    <>
      <div className={`pc-sheet-sidebar pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
        {/* Portrait */}
        <div 
          className={`pc-sidebar-portrait pc-portrait-${character.settings?.display?.portraitSize || 'medium'}`} 
          onClick={handlePortraitClick} 
          title="Click to change portrait"
          style={{ cursor: 'pointer' }}
        >
          {character.images?.portrait ? (
            <img 
              src={character.images.portrait} 
              alt={character.name} 
              className="pc-sidebar-portrait-image"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                borderRadius: '4px'
              }}
            />
          ) : (
            <div className="pc-sidebar-portrait-placeholder">
              {getInitials()}
            </div>
          )}
        </div>
        
        {/* AC Badge */}
        <div className="pc-sidebar-section">
          <ACBadge character={character} />
        </div>
        
        {/* Initiative */}
        <div className="pc-sidebar-section">
          <InitiativeBadge character={character} />
        </div>
        
        {/* Speed */}
        <div
          className="pc-sidebar-section"
          onMouseEnter={() => setShowSpeedTooltip(true)}
          onMouseLeave={() => setShowSpeedTooltip(false)}
        >
          <div className="pc-sidebar-stat-box">
            <span
              className="pc-sidebar-stat-value"
              style={{
                color: encumbrance.speedPenalty > 0 || encumbrance.status === 'overloaded'
                  ? encumbrance.color
                  : undefined
              }}
            >
              {speedDisplay}
            </span>
            <span className="pc-sidebar-stat-label">Speed</span>
          </div>

          {/* Speed Tooltip — drops down under the speed box, matches the
              AC/Initiative tooltip pattern */}
          {showSpeedTooltip && (
            <div className="pc-sidebar-tooltip">
              <div className="pc-sidebar-tooltip-title">Speed</div>
              <div className="pc-sidebar-tooltip-content">
                <div className="pc-speed-breakdown-row">
                  <span className="pc-speed-breakdown-label">Base:</span>
                  <span className="pc-speed-breakdown-value">{speedBreakdown.baseSpeed} ft</span>
                </div>
                {speedBreakdown.penalty > 0 && (
                  <div className="pc-speed-breakdown-row">
                    <span className="pc-speed-breakdown-label">Penalty:</span>
                    <span className="pc-speed-breakdown-value penalty">−{speedBreakdown.penalty} ft</span>
                  </div>
                )}
                {speedBreakdown.status === 'overloaded' && (
                  <div className="pc-speed-breakdown-row">
                    <span className="pc-speed-breakdown-label">Status:</span>
                    <span className="pc-speed-breakdown-value penalty">Overloaded</span>
                  </div>
                )}
                <div className="pc-speed-breakdown-divider" />
                <div className="pc-speed-breakdown-row">
                  <span className="pc-speed-breakdown-label">Effective:</span>
                  <span
                    className="pc-speed-breakdown-value total"
                    style={{ color: encumbrance.color }}
                  >
                    {speedBreakdown.effectiveSpeed} ft
                  </span>
                </div>
                <div className="pc-speed-breakdown-row">
                  <span className="pc-speed-breakdown-label">Load:</span>
                  <span className="pc-speed-breakdown-value">{speedBreakdown.currentWeight.toFixed(1)}/{speedBreakdown.maxCapacity} lb</span>
                </div>
                <div className="pc-speed-breakdown-row">
                  <span className="pc-speed-breakdown-label">Level:</span>
                  <span
                    className="pc-speed-breakdown-value"
                    style={{ color: encumbrance.color }}
                  >
                    {speedBreakdown.status === 'normal' && 'Normal'}
                    {speedBreakdown.status === 'encumbered' && 'Encumbered'}
                    {speedBreakdown.status === 'heavily-encumbered' && 'Heavily Enc.'}
                    {speedBreakdown.status === 'overloaded' && 'Overloaded'}
                  </span>
                </div>
                <div className="pc-speed-breakdown-encumbrance-limits">
                  <div>Normal: 0–{speedBreakdown.normalLimit} lb</div>
                  <div>Enc.: {speedBreakdown.normalLimit + 1}–{speedBreakdown.encumberedLimit} lb</div>
                  <div>Heavy: {speedBreakdown.encumberedLimit + 1}–{speedBreakdown.heavilyEncumberedLimit} lb</div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* Proficiency Bonus */}
        <div className="pc-sidebar-section">
          <div className="pc-sidebar-stat-box">
            <span className="pc-sidebar-stat-value">+{profBonus}</span>
            <span className="pc-sidebar-stat-label">Prof Bonus</span>
          </div>
        </div>
        
        {/* HP Bar */}
        <div className="pc-sidebar-section">
          <HPBar character={character} />
        </div>
        
        {/* Hit Dice */}
        <div className="pc-sidebar-section">
          <HitDiceTracker character={character} isEditMode={isEditMode} />
        </div>
        
        {/* Death Saves (only when HP = 0) */}
        <DeathSaves character={character} />
        
        {/* Exhaustion */}
        <div className="pc-sidebar-section">
          <ExhaustionTracker character={character} />
        </div>
        
        {/* Favorites */}
        <div className="pc-sidebar-section">
          <FavoritesBar character={character} />
        </div>
      </div>

      {/* Portrait Change Dialog */}
      {showPortraitDialog && (
        <PortraitChangeDialog
          character={character}
          onConfirm={handlePortraitConfirm}
          onClose={handlePortraitDialogClose}
        />
      )}
    </>
  );
};

export default PCSheetSidebar;