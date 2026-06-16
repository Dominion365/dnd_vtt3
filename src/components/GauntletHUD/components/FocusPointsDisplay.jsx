/**
 * FocusPointsDisplay.jsx
 * Displays Monk's Focus Points resource in the HUD
 * Shows current/max with visual pip indicators
 */

import React from 'react';
import { getMaxFocusPoints, getFocusSaveDC, getMartialArtsDie, getFlurryStrikes, getPatientDefenseTempHP } from '../../../utils/monkUtils.js';
import './FocusPointsDisplay.css';

const FocusPointsDisplay = ({ 
  character, 
  onSpendPoint, 
  onRestorePoint, 
  onFlurryOfBlows,
  onPatientDefense,
  onStepOfTheWind,
  onStunningStrike,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Monks
  if (!character || character.class !== 'Monk') return null;
  
  // Get Focus Points from character features
  const focusPointsFeature = character.features?.find(f => 
    f.id === 'focus-points' || f.name?.toLowerCase() === 'focus points'
  );
  
  // Calculate max Focus Points based on level
  const level = character.level || 1;
  const maxFP = focusPointsFeature?.uses?.max || getMaxFocusPoints(level);
  
  // Get current Focus Points (default to max if not tracked)
  const currentFP = focusPointsFeature?.uses?.current ?? maxFP;
  
  // Get Focus save DC
  const saveDC = getFocusSaveDC(character);
  
  // Don't show if level 1 (Monks get Focus Points at level 2)
  if (level < 2) return null;
  
  // Create pip array for visual display
  const pips = [];
  for (let i = 0; i < maxFP; i++) {
    pips.push(i < currentFP);
  }
  
  // Check availability for abilities
  const canUseFlurry = currentFP >= 1 && isTurn && !turnState.bonusActionUsed;
  const canUsePatientDefense = currentFP >= 1 && isTurn && !turnState.bonusActionUsed;
  const canUseStepOfWind = currentFP >= 1 && isTurn && !turnState.bonusActionUsed;
  const canUseStunningStrike = currentFP >= 1 && level >= 5;
  
  // Get martial arts die and flurry strikes count
  const martialArtsDie = getMartialArtsDie(level);
  const flurryStrikes = getFlurryStrikes(level);
  const patientDefenseTempHP = getPatientDefenseTempHP(level);
  
  if (compact) {
    return (
      <div className="focus-points-compact">
        <div className="fp-info" title={`Focus Points: ${currentFP}/${maxFP} | DC ${saveDC}`}>
          <span className="fp-icon">🔮</span>
          <span className="fp-count">{currentFP}/{maxFP}</span>
        </div>
        <div className="fp-abilities-compact">
          <button 
            className={`fp-ability-btn ${canUseFlurry ? 'available' : 'unavailable'}`}
            onClick={onFlurryOfBlows}
            disabled={!canUseFlurry}
            title={canUseFlurry 
              ? `Flurry of Blows: ${flurryStrikes} unarmed strikes (${martialArtsDie}) (1 FP, Bonus)`
              : `Flurry of Blows: ${currentFP < 1 ? 'No FP' : 'Bonus action used'}`
            }
          >
            👊
          </button>
          <button 
            className={`fp-ability-btn ${canUsePatientDefense ? 'available' : 'unavailable'}`}
            onClick={onPatientDefense}
            disabled={!canUsePatientDefense}
            title={canUsePatientDefense 
              ? `Patient Defense: Dodge + Disengage${patientDefenseTempHP ? ` + ${patientDefenseTempHP} temp HP` : ''} (1 FP, Bonus)`
              : `Patient Defense: ${currentFP < 1 ? 'No FP' : 'Bonus action used'}`
            }
          >
            🛡️
          </button>
          <button 
            className={`fp-ability-btn ${canUseStepOfWind ? 'available' : 'unavailable'}`}
            onClick={onStepOfTheWind}
            disabled={!canUseStepOfWind}
            title={canUseStepOfWind 
              ? 'Step of the Wind: Dash + Disengage (1 FP, Bonus)'
              : `Step of the Wind: ${currentFP < 1 ? 'No FP' : 'Bonus action used'}`
            }
          >
            💨
          </button>
          {level >= 5 && (
            <button 
              className={`fp-ability-btn stunning ${canUseStunningStrike ? 'available' : 'unavailable'}`}
              onClick={onStunningStrike}
              disabled={!canUseStunningStrike}
              title={canUseStunningStrike 
                ? `Stunning Strike: CON save DC ${saveDC} or Stunned (1 FP, on hit)`
                : `Stunning Strike: ${currentFP < 1 ? 'No FP' : ''}`
              }
            >
              ✨
            </button>
          )}
        </div>
      </div>
    );
  }
  
  return (
    <div className="focus-points-display">
      <div className="focus-points-header">
        <span className="fp-icon">🔮</span>
        <span className="fp-label">Focus Points</span>
        <span className="fp-dc" title="Focus Save DC">DC {saveDC}</span>
      </div>
      
      <div className="focus-points-bar">
        <div className="fp-pips">
          {pips.map((filled, index) => (
            <div 
              key={index}
              className={`fp-pip ${filled ? 'filled' : 'empty'}`}
              onClick={() => {
                if (filled && onSpendPoint) {
                  onSpendPoint();
                } else if (!filled && onRestorePoint) {
                  onRestorePoint();
                }
              }}
              title={filled ? 'Click to spend' : 'Click to restore'}
            />
          ))}
        </div>
        <div className="fp-count-display">
          <span className="fp-current">{currentFP}</span>
          <span className="fp-separator">/</span>
          <span className="fp-max">{maxFP}</span>
        </div>
      </div>
      
      {/* Quick ability buttons */}
      <div className="fp-abilities">
        <button 
          className={`fp-ability ${canUseFlurry ? 'available' : 'unavailable'}`} 
          onClick={onFlurryOfBlows}
          disabled={!canUseFlurry}
          title={`Flurry of Blows: ${flurryStrikes}x ${martialArtsDie} (1 FP, Bonus)`}
        >
          <span className="ability-icon">👊</span>
          <span className="ability-cost">1</span>
          <span className="ability-name">Flurry</span>
        </button>
        <button 
          className={`fp-ability ${canUsePatientDefense ? 'available' : 'unavailable'}`} 
          onClick={onPatientDefense}
          disabled={!canUsePatientDefense}
          title={`Patient Defense: Dodge + Disengage${patientDefenseTempHP ? ` + ${patientDefenseTempHP} temp HP` : ''} (1 FP, Bonus)`}
        >
          <span className="ability-icon">🛡️</span>
          <span className="ability-cost">1</span>
          <span className="ability-name">Patient</span>
        </button>
        <button 
          className={`fp-ability ${canUseStepOfWind ? 'available' : 'unavailable'}`} 
          onClick={onStepOfTheWind}
          disabled={!canUseStepOfWind}
          title="Step of the Wind: Dash + Disengage (1 FP, Bonus)"
        >
          <span className="ability-icon">💨</span>
          <span className="ability-cost">1</span>
          <span className="ability-name">Step</span>
        </button>
        {level >= 5 && (
          <button 
            className={`fp-ability stunning ${canUseStunningStrike ? 'available' : 'unavailable'}`} 
            onClick={onStunningStrike}
            disabled={!canUseStunningStrike}
            title={`Stunning Strike: CON save DC ${saveDC} or Stunned (1 FP, on hit)`}
          >
            <span className="ability-icon">✨</span>
            <span className="ability-cost">1</span>
            <span className="ability-name">Stun</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default FocusPointsDisplay;
