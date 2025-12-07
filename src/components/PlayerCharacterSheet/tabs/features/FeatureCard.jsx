import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useDice } from '../../../../hooks/useDice';
import '../../PCSheet.css';

/**
 * FeatureCard - Individual feature/trait display component
 * Displays feature name, source, description, usage tracking, and actions
 */
const FeatureCard = ({ feature, characterId, character }) => {
  const { dispatch } = useGame();
  const { roll } = useDice();
  const [isExpanded, setIsExpanded] = useState(false);

  // Determine feature type from source
  const getFeatureType = () => {
    if (!feature.source) return 'other';
    const sourceLower = feature.source.toLowerCase();
    if (sourceLower === 'feat') return 'feat';
    if (sourceLower.includes('fighter') || sourceLower.includes('wizard') ||
        sourceLower.includes('cleric') || sourceLower.includes('rogue') ||
        sourceLower.includes('ranger') || sourceLower.includes('paladin') ||
        sourceLower.includes('monk') || sourceLower.includes('druid') ||
        sourceLower.includes('bard') || sourceLower.includes('barbarian') ||
        sourceLower.includes('warlock') || sourceLower.includes('sorcerer')) {
      return 'class';
    }
    if (sourceLower.includes('dwarf') || sourceLower.includes('elf') ||
        sourceLower.includes('halfling') || sourceLower.includes('human') ||
        sourceLower.includes('dragonborn') || sourceLower.includes('gnome') ||
        sourceLower.includes('half-orc') || sourceLower.includes('half-elf') ||
        sourceLower.includes('tiefling')) {
      return 'race';
    }
    return 'other';
  };

  const featureType = getFeatureType();

  // Handle using a limited feature
  const handleUse = () => {
    if (!feature.uses || feature.uses.current <= 0) return;

    dispatch({
      type: 'USE_PC_FEATURE',
      payload: {
        characterId,
        featureId: feature.id
      }
    });

    // If feature has a roll formula, roll it
    if (feature.rollFormula) {
      // Replace @level with character level
      const formula = feature.rollFormula.replace('@level', character.level);
      const result = roll(formula, { character, forceRoll: true });
      
      // Handle both Promise (confirmation dialog) and direct result
      if (result && typeof result.then === 'function') {
        result.then(resolvedResult => {
          if (resolvedResult && resolvedResult.rolls && resolvedResult.rolls.length > 0) {
            dispatch({
              type: 'ADD_DICE_ROLL_LOG',
              payload: {
                id: `roll-${Date.now()}-${Math.random()}`,
                user: character.name || 'Player',
                character: character,
                purpose: `${feature.name} Feature`,
                rollType: 'feature',
                dieType: formula.match(/\d*d\d+/)?.[0] || 'd20',
                notation: formula,
                modifier: 0,
                result: resolvedResult,
                total: resolvedResult.total,
                timestamp: Date.now()
              }
            });
          }
        });
      } else if (result && result.rolls && result.rolls.length > 0) {
        dispatch({
          type: 'ADD_DICE_ROLL_LOG',
          payload: {
            id: `roll-${Date.now()}-${Math.random()}`,
            user: character.name || 'Player',
            character: character,
            purpose: `${feature.name} Feature`,
            rollType: 'feature',
            dieType: formula.match(/\d*d\d+/)?.[0] || 'd20',
            notation: formula,
            modifier: 0,
            result: result,
            total: result.total,
            timestamp: Date.now()
          }
        });
      }
    }
  };

  // Handle restoring a feature
  const handleRestore = () => {
    if (!feature.uses) return;

    dispatch({
      type: 'RESTORE_PC_FEATURE',
      payload: {
        characterId,
        featureId: feature.id
      }
    });
  };

  // Render usage indicator (●●○○○ style)
  const renderUsageIndicator = () => {
    if (!feature.uses) return null;

    const { max, current } = feature.uses;
    const indicators = [];
    
    for (let i = 0; i < max; i++) {
      indicators.push(
        <span key={i} className={`feature-use-dot ${i < current ? 'available' : 'used'}`}>
          {i < current ? '●' : '○'}
        </span>
      );
    }

    return (
      <div className="feature-uses">
        <span className="feature-uses-label">Uses:</span>
        <span className="feature-uses-dots">{indicators}</span>
        <span className="feature-uses-count">({current}/{max})</span>
      </div>
    );
  };

  // Determine if feature is passive
  const isPassive = !feature.uses || feature.uses.max === null;

  // Get action type badge text
  const getActionTypeBadge = () => {
    if (!feature.actionType) return null;
    
    const badges = {
      'action': 'Action',
      'bonus action': 'Bonus Action',
      'reaction': 'Reaction',
      'free': 'Free'
    };

    return badges[feature.actionType.toLowerCase()] || feature.actionType;
  };

  // Get recharge type text
  const getRechargeType = () => {
    if (!feature.uses) return null;
    
    const types = {
      'short rest': 'Short Rest',
      'long rest': 'Long Rest',
      'at-will': 'At Will',
      'charges': 'Charges'
    };

    return types[feature.uses.resetOn] || feature.uses.resetOn;
  };

  return (
    <div className={`feature-card ${featureType}-feature ${isPassive ? 'passive' : 'active'}`}>
      <div className="feature-card-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="feature-card-title">
          <span className="feature-name">{feature.name}</span>
          {feature.source && (
            <span className="feature-source">({feature.source})</span>
          )}
        </div>
        <div className="feature-card-badges">
          {isPassive && (
            <span className="feature-badge passive-badge">Passive</span>
          )}
          {getActionTypeBadge() && (
            <span className="feature-badge action-badge">{getActionTypeBadge()}</span>
          )}
          {getRechargeType() && (
            <span className="feature-badge recharge-badge">{getRechargeType()}</span>
          )}
          <span className={`feature-expand-icon ${isExpanded ? 'expanded' : ''}`}>▼</span>
        </div>
      </div>

      {isExpanded && (
        <div className="feature-card-body">
          {renderUsageIndicator()}
          
          <div className="feature-description">
            {feature.description}
          </div>

          {feature.rollFormula && (
            <div className="feature-roll-formula">
              <strong>Roll:</strong> {feature.rollFormula.replace('@level', character.level)}
            </div>
          )}

          {feature.tags && feature.tags.length > 0 && (
            <div className="feature-tags">
              {feature.tags.map((tag, index) => (
                <span key={index} className="feature-tag">{tag}</span>
              ))}
            </div>
          )}

          {!isPassive && (
            <div className="feature-actions">
              <button
                className="feature-use-btn"
                onClick={handleUse}
                disabled={!feature.uses || feature.uses.current <= 0}
              >
                Use Feature
              </button>
              <button
                className="feature-restore-btn"
                onClick={handleRestore}
                disabled={!feature.uses || feature.uses.current >= feature.uses.max}
              >
                Restore
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FeatureCard;