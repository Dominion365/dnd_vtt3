import React from 'react';
import './CombatActionMenu.css';
import { COMBAT_ACTIONS } from '../../systems/CombatSystem';

const CombatActionMenu = ({ 
  entity, 
  actionsRemaining, 
  onAction, 
  availableActions = [] 
}) => {
  const actionButtons = [
    {
      type: COMBAT_ACTIONS.MOVE,
      label: 'Move',
      icon: '🏃',
      description: 'Move up to 4 squares',
      enabled: true
    },
    {
      type: COMBAT_ACTIONS.SHOOT,
      label: 'Shoot',
      icon: '🔫',
      description: 'Ranged attack',
      enabled: true
    },
    {
      type: COMBAT_ACTIONS.STRIKE,
      label: 'Strike',
      icon: '👊',
      description: 'Melee attack',
      enabled: true
    },
    {
      type: COMBAT_ACTIONS.THROW_GRENADE,
      label: 'Grenade',
      icon: '💣',
      description: 'Throw grenade (range 6)',
      enabled: entity?.inventory?.equipped?.grenade !== undefined
    },
    {
      type: COMBAT_ACTIONS.RELOAD,
      label: 'Reload',
      icon: '🔄',
      description: 'Reload weapon',
      enabled: entity?.inventory?.equipped?.main_hand?.needsReload || false
    },
    {
      type: COMBAT_ACTIONS.REST,
      label: 'Rest',
      icon: '💤',
      description: 'Gain SP/HP',
      enabled: true
    },
    {
      type: COMBAT_ACTIONS.INTERACT,
      label: 'Interact',
      icon: '🔧',
      description: 'Use objects',
      enabled: true
    }
  ];

  const handleActionClick = (actionType) => {
    if (actionsRemaining <= 0) return;
    onAction(actionType);
  };

  return (
    <div className="combat-action-menu">
      <div className="action-header">
        <h3>{entity?.role || entity?.name}</h3>
        <div className="actions-remaining">
          Actions: {actionsRemaining}/2
        </div>
      </div>
      
      <div className="action-buttons">
        {actionButtons.map(action => (
          <button
            key={action.type}
            className={`action-button ${!action.enabled ? 'disabled' : ''} ${actionsRemaining <= 0 ? 'no-actions' : ''}`}
            onClick={() => handleActionClick(action.type)}
            disabled={!action.enabled || actionsRemaining <= 0}
            title={action.description}
          >
            <span className="action-icon">{action.icon}</span>
            <span className="action-label">{action.label}</span>
          </button>
        ))}
      </div>

      {actionsRemaining <= 0 && (
        <div className="action-footer">
          <button 
            className="end-turn-button"
            onClick={() => onAction('end_turn')}
          >
            End Turn
          </button>
        </div>
      )}
    </div>
  );
};

export default CombatActionMenu;