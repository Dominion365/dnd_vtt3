import React from 'react';
import ActionButton from './ActionButton';
import { COMBAT_ACTIONS } from '../../systems/CombatSystem';
import './ActionPanels.css';

const CombatActionPanel = ({
  character,
  corner,
  isOpen,
  actionsTaken,
  maxActions = 2,
  onActionClick,
  onEndTurn
}) => {
  const getAvailableActions = () => {
    const actions = [];
    
    actions.push({ 
      action: COMBAT_ACTIONS.MOVE, 
      label: 'MOVE', 
      isPrimary: true,
      tooltip: 'Move up to 4 squares',
      available: actionsTaken < maxActions
    });
    
    actions.push({ 
      action: COMBAT_ACTIONS.SHOOT, 
      label: 'SHOOT', 
      isPrimary: true,
      tooltip: 'Ranged attack with equipped weapon',
      available: actionsTaken < maxActions && character.inventory?.equipped?.main_hand
    });
    
    if (character.canMelee) {
      actions.push({ 
        action: COMBAT_ACTIONS.STRIKE, 
        label: 'STRIKE',
        tooltip: 'Melee attack in adjacent square',
        available: actionsTaken < maxActions
      });
    }
    
    actions.push({ 
      action: COMBAT_ACTIONS.RELOAD, 
      label: 'RELOAD',
      tooltip: 'Reload equipped weapon',
      available: actionsTaken < maxActions && character.inventory?.equipped?.main_hand
    });
    
    if (character.inventory?.equipped?.grenade) {
      actions.push({ 
        action: COMBAT_ACTIONS.THROW_GRENADE, 
        label: 'GRENADE',
        tooltip: 'Throw grenade (range 6)',
        available: actionsTaken < maxActions
      });
    }
    
    actions.push({ 
      action: COMBAT_ACTIONS.REST, 
      label: 'REST',
      tooltip: 'Gain SP/HP via survival roll',
      available: actionsTaken < maxActions
    });
    
    if (character.canInteract) {
      actions.push({ 
        action: COMBAT_ACTIONS.INTERACT, 
        label: 'INTERACT',
        isSpecial: true,
        tooltip: 'Heal allies or use objects',
        available: actionsTaken < maxActions
      });
    }
    
    return actions;
  };

  const getRoleSpecificLayout = () => {
    const actions = getAvailableActions();
    const role = character.role;
    
    if (role === 'Gunner') {
      return [
        actions.find(a => a.action === COMBAT_ACTIONS.MOVE),
        actions.find(a => a.action === COMBAT_ACTIONS.SHOOT),
        actions.find(a => a.action === COMBAT_ACTIONS.RELOAD),
        actions.find(a => a.action === COMBAT_ACTIONS.REST),
        actions.find(a => a.action === COMBAT_ACTIONS.THROW_GRENADE),
        null
      ].filter(a => a);
    }
    
    if (role === 'Brute') {
      return [
        actions.find(a => a.action === COMBAT_ACTIONS.MOVE),
        actions.find(a => a.action === COMBAT_ACTIONS.STRIKE),
        actions.find(a => a.action === COMBAT_ACTIONS.SHOOT),
        actions.find(a => a.action === COMBAT_ACTIONS.RELOAD),
        actions.find(a => a.action === COMBAT_ACTIONS.THROW_GRENADE),
        actions.find(a => a.action === COMBAT_ACTIONS.REST)
      ].filter(a => a);
    }
    
    if (role === 'Enforcer') {
      return [
        actions.find(a => a.action === COMBAT_ACTIONS.MOVE),
        actions.find(a => a.action === COMBAT_ACTIONS.SHOOT),
        actions.find(a => a.action === COMBAT_ACTIONS.STRIKE),
        actions.find(a => a.action === COMBAT_ACTIONS.RELOAD),
        actions.find(a => a.action === COMBAT_ACTIONS.THROW_GRENADE),
        actions.find(a => a.action === COMBAT_ACTIONS.REST)
      ].filter(a => a);
    }
    
    if (role === 'Medic') {
      return [
        actions.find(a => a.action === COMBAT_ACTIONS.MOVE),
        actions.find(a => a.action === COMBAT_ACTIONS.SHOOT),
        actions.find(a => a.action === COMBAT_ACTIONS.RELOAD),
        actions.find(a => a.action === COMBAT_ACTIONS.REST),
        actions.find(a => a.action === COMBAT_ACTIONS.THROW_GRENADE),
        actions.find(a => a.action === COMBAT_ACTIONS.INTERACT)
      ].filter(a => a);
    }
    
    return actions;
  };

  const handleActionClick = (action) => {
    if (onActionClick) {
      onActionClick(action);
    }
  };

  const handleEndTurn = (e) => {
    e.stopPropagation();
    if (onEndTurn) {
      onEndTurn();
    }
  };

  const layoutActions = getRoleSpecificLayout();

  if (!isOpen) {
    return null;
  }

  const actionsRemaining = maxActions - actionsTaken;

  return (
    <div className={`combat-action-panel ${corner}`}>
      <div className="action-panel-header">
        <span className="action-panel-title">
          {character.role.toUpperCase()} ACTIONS {actionsRemaining}/{maxActions}
        </span>
      </div>
      
      <div className="action-panel-body">
        <div className="action-grid">
          {layoutActions.map((actionData, index) => {
            if (!actionData) return <div key={index} className="action-spacer" />;
            
            return (
              <ActionButton
                key={actionData.action}
                action={actionData.action}
                label={actionData.label}
                isPrimary={actionData.isPrimary}
                isSpecial={actionData.isSpecial}
                available={actionData.available}
                disabled={!actionData.available}
                themeColor={character.themeColor}
                onClick={handleActionClick}
                tooltip={actionData.tooltip}
              />
            );
          })}
        </div>
        
        <div className="action-panel-footer">
          <button
            className="action-button action-end-turn"
            onClick={handleEndTurn}
            style={{
              '--action-theme-color': character.themeColor,
              borderColor: '#ff6464'
            }}
          >
            END TURN
          </button>
        </div>
      </div>
    </div>
  );
};

export default CombatActionPanel;