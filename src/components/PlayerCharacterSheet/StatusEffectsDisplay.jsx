import React from 'react';
import { useGame } from '../../context/GameContext';
import './StatusEffectsDisplay.css';

/**
 * StatusEffectsDisplay - Display active status effects on a character
 * 
 * Features:
 * - List active status effects
 * - Show effect modifiers (+2 AC, advantage on DEX saves, etc.)
 * - Duration tracking (turns remaining)
 * - Remove effect button
 * - Visual indicators (icons, colors)
 * - Integrate with status effects from Phase 2
 * 
 * @param {Object} props
 * @param {string} props.characterId - Character ID
 */
const StatusEffectsDisplay = ({ characterId }) => {
  const { dispatch, state } = useGame();
  const character = state?.playerCharacters?.get(characterId);

  if (!character) return null;

  const statusEffects = character.statusEffects || [];

  const handleRemoveEffect = (effectId) => {
    dispatch({
      type: 'REMOVE_STATUS_EFFECT',
      payload: {
        characterId,
        effectId
      }
    });
  };

  if (statusEffects.length === 0) {
    return (
      <div className="status-effects-display">
        <div className="status-effects-header">
          <h3 className="status-effects-title">Status Effects</h3>
        </div>
        <div className="status-effects-empty">
          <p>No active effects</p>
        </div>
      </div>
    );
  }

  return (
    <div className="status-effects-display">
      <div className="status-effects-header">
        <h3 className="status-effects-title">Status Effects</h3>
        <span className="status-effects-count">{statusEffects.length}</span>
      </div>

      <div className="status-effects-list">
        {statusEffects.map((effect) => (
          <StatusEffectCard
            key={effect.id}
            effect={effect}
            onRemove={() => handleRemoveEffect(effect.id)}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * StatusEffectCard - Individual status effect card
 */
const StatusEffectCard = ({ effect, onRemove }) => {
  const {
    id,
    name,
    type,
    description,
    duration,
    modifiers,
    icon,
    source
  } = effect;

  // Get effect type class for styling
  const effectTypeClass = `status-effect--${type || 'neutral'}`;

  // Format duration display
  const formatDuration = () => {
    if (!duration) return null;
    
    if (duration.type === 'permanent') {
      return 'Permanent';
    } else if (duration.type === 'turns') {
      const turns = duration.remaining || duration.turns;
      return `${turns} turn${turns !== 1 ? 's' : ''}`;
    } else if (duration.type === 'rounds') {
      const rounds = duration.remaining || duration.rounds;
      return `${rounds} round${rounds !== 1 ? 's' : ''}`;
    } else if (duration.type === 'concentration') {
      return 'Concentration';
    }
    return null;
  };

  // Format modifiers for display
  const formatModifiers = () => {
    if (!modifiers || modifiers.length === 0) return null;

    return modifiers.map((mod, index) => {
      const sign = mod.value >= 0 ? '+' : '';
      return (
        <div key={index} className="status-effect__modifier">
          {sign}{mod.value} {mod.type}
        </div>
      );
    });
  };

  return (
    <div className={`status-effect-card ${effectTypeClass}`}>
      <div className="status-effect__header">
        <div className="status-effect__icon">
          {icon || getDefaultIcon(type)}
        </div>
        <div className="status-effect__info">
          <div className="status-effect__name">{name}</div>
          {formatDuration() && (
            <div className="status-effect__duration">{formatDuration()}</div>
          )}
        </div>
        <button
          className="status-effect__remove-btn"
          onClick={onRemove}
          title="Remove effect"
        >
          ✕
        </button>
      </div>

      {description && (
        <div className="status-effect__description">
          {description}
        </div>
      )}

      {modifiers && modifiers.length > 0 && (
        <div className="status-effect__modifiers">
          {formatModifiers()}
        </div>
      )}

      {source && (
        <div className="status-effect__source">
          Source: {source}
        </div>
      )}
    </div>
  );
};

/**
 * Get default icon for effect type
 */
function getDefaultIcon(type) {
  const icons = {
    buff: '✨',
    debuff: '💀',
    condition: '⚠️',
    spell: '🔮',
    item: '🎁',
    ability: '⚡',
    neutral: '●'
  };
  return icons[type] || icons.neutral;
}

export default StatusEffectsDisplay;