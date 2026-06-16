import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useDice } from '../../hooks/useDice';
import { getSkillDiceNotation } from '../../utils/dice';
import DiceResult from '../Dice/DiceResult';
import EquipmentDetail from './EquipmentDetail';
import CombatActionPanel from '../Actions/CombatActionPanel';
import { CombatSystem, COMBAT_ACTIONS } from '../../systems/CombatSystem';
import { getItemType } from '../../utils/itemUtils';
import './CharacterHUD.css';

// Helper function to format skill names properly
const formatSkillName = (skillName) => {
  // Convert to title case for multi-word skills
  return skillName.split(' ').map(word =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
};

const CharacterHUD = ({ character, corner }) => {
  const { state, incrementActions, advanceTurn, selectCharacter, updateHudPosition, dispatch, toggleMenu, setMenuOrientation, animationManager } = useGame();
  const { skillCheck, currentRoll, clearRoll, trigger3DDiceRoll } = useDice();
  const [showSkills, setShowSkills] = useState(false);
  const [showEquipment, setShowEquipment] = useState(false);
  const [showDiceResult, setShowDiceResult] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [showCombatActions, setShowCombatActions] = useState(false);
  const [isDraggingHud, setIsDraggingHud] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDraggingScroll, setIsDraggingScroll] = useState(false);
  const [scrollStart, setScrollStart] = useState({ y: 0, scrollTop: 0 });
  const hudRef = useRef(null);
  const equipmentPanelRef = useRef(null);
  const isCurrentTurn = (state.combatState === 'active' || state.combatState === 'rolling_initiative') &&
    state.turnOrder[state.currentTurnIndex]?.id === character.id;
  const isSelected = state.selectedChar?.id === character.id;
  const customPosition = state.hudPositions[character.id];
  const hasPendingMovement = state.pendingMovement?.characterId === character.id;
  const isManualConfirm = state.settings.moveConfirmationMode === 'manual';

  useEffect(() => {
    if (isDraggingHud) {
      const handleMouseMove = (e) => {
        if (hudRef.current) {
          const newX = e.clientX - dragOffset.x;
          const newY = e.clientY - dragOffset.y;
          hudRef.current.style.left = `${newX}px`;
          hudRef.current.style.top = `${newY}px`;
          hudRef.current.style.right = 'auto';
          hudRef.current.style.bottom = 'auto';
          hudRef.current.style.transition = 'none';

          // Maintain rotation for top HUDs during drag with lift effect
          if (corner.includes('top')) {
            hudRef.current.style.transform = `scale(${state.settings.hudScale * 1.05}) rotate(180deg) translateY(5px)`;
          } else {
            hudRef.current.style.transform = `scale(${state.settings.hudScale * 1.05}) translateY(-5px)`;
          }
        }
      };

      const handleMouseUp = (e) => {
        if (hudRef.current) {
          const rect = hudRef.current.getBoundingClientRect();
          updateHudPosition(character.id, rect.left, rect.top);
          hudRef.current.style.transition = '';
        }
        setIsDraggingHud(false);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDraggingHud, dragOffset, character.id, updateHudPosition, corner, state.settings.hudScale]);

  const handleMoveHudStart = (e) => {
    e.stopPropagation();
    if (hudRef.current) {
      const rect = hudRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDraggingHud(true);
    }
  };

  const handleFlipScreen = (e) => {
    e.stopPropagation();
    dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' });
  };

  const handleMenuToggle = (e) => {
    e.stopPropagation();

    // Determine orientation based on corner
    const orientation = (corner === 'top-left' || corner === 'top-right') ? 180 : 0;

    if (state.menuOpen) {
      // If menu is already open, check if we need to flip it
      if (state.menuOrientation !== orientation) {
        setMenuOrientation(orientation);
      } else {
        // Same orientation, so close it
        toggleMenu(false);
      }
    } else {
      // Open menu with appropriate orientation
      toggleMenu(true, orientation);
    }
  };

  const handleActionClick = async (actionType) => {
    if (!isCurrentTurn) return;
    if (state.actionsTakenThisTurn >= 2) return;

    console.log(`[CharacterHUD] Executing action: ${actionType} for ${character.role}`);

    // Cancel any active modes when selecting a new action
    dispatch({ type: 'CANCEL_ALL_MODES' });

    const combatSystem = new CombatSystem(state, dispatch, animationManager);

    try {
      switch (actionType) {
        case COMBAT_ACTIONS.RELOAD:
          await handleReloadAction(combatSystem);
          break;

        case COMBAT_ACTIONS.REST:
          await handleRestAction(combatSystem);
          break;

        case COMBAT_ACTIONS.MOVE:
          handleMoveAction();
          break;

        case COMBAT_ACTIONS.SHOOT:
          handleShootAction();
          break;

        case COMBAT_ACTIONS.STRIKE:
          handleStrikeAction();
          break;

        case COMBAT_ACTIONS.THROW_GRENADE:
          handleGrenadeAction();
          break;

        case COMBAT_ACTIONS.INTERACT:
          handleInteractAction();
          break;

        default:
          console.warn(`[CharacterHUD] Unknown action type: ${actionType}`);
      }
    } catch (error) {
      console.error(`[CharacterHUD] Action failed:`, error);
    }
  };

  const handleReloadAction = async (combatSystem) => {
    const weapon = character.equipment?.mainHand;

    if (!weapon) {
      console.warn('[CharacterHUD] No weapon equipped to reload');
      return;
    }

    if (!weapon.currentAmmo !== undefined) {
      console.warn('[CharacterHUD] Weapon does not use ammunition');
      return;
    }

    if (weapon.currentAmmo >= weapon.magazineSize) {
      console.warn('[CharacterHUD] Weapon already fully loaded');
      return;
    }

    const ammoToReload = weapon.magazineSize - weapon.currentAmmo;

    dispatch({
      type: 'RELOAD_WEAPON',
      payload: {
        characterId: character.id,
        weaponId: weapon.id,
        newAmmo: weapon.magazineSize
      }
    });

    console.log(`[CharacterHUD] Reloaded ${weapon.name}: +${ammoToReload} ammo (${weapon.magazineSize}/${weapon.magazineSize})`);

    incrementActions();

    if (state.actionsTakenThisTurn + 1 >= 2) {
      setShowCombatActions(false);
    }
  };

  const handleRestAction = async (combatSystem) => {
    console.log(`[CharacterHUD] ${character.role} performing REST action`);

    const result = await combatSystem.performRest(character);

    console.log('[CharacterHUD] REST result:', result);

    setShowDiceResult(true);
    incrementActions();

    if (state.actionsTakenThisTurn + 1 >= 2) {
      setShowCombatActions(false);
    }
  };

  const handleMoveAction = () => {
    console.log(`[CharacterHUD] ${character.role} initiating MOVE action`);

    dispatch({
      type: 'SET_MOVEMENT_MODE',
      payload: {
        active: true,
        characterId: character.id
      }
    });

    // NOTE: Action point is NOT consumed here - it will be consumed when movement is executed in GameBoard
  };

  const handleShootAction = () => {
    console.log(`[CharacterHUD] ${character.role} initiating SHOOT action`);

    const weapon = character.equipment?.mainHand;

    if (!weapon) {
      console.warn('[CharacterHUD] No weapon equipped for shooting');
      return;
    }

    if (weapon.currentAmmo !== undefined && weapon.currentAmmo <= 0) {
      console.warn('[CharacterHUD] Weapon is out of ammo');
      return;
    }

    dispatch({
      type: 'SET_TARGETING_MODE',
      payload: {
        active: true,
        attackType: 'ranged',
        characterId: character.id,
        range: weapon.range || 6
      }
    });

    // NOTE: Action point will be consumed when attack is executed in GameBoard
  };

  const handleStrikeAction = () => {
    console.log(`[CharacterHUD] ${character.role} initiating STRIKE action`);

    dispatch({
      type: 'SET_TARGETING_MODE',
      payload: {
        active: true,
        attackType: 'melee',
        characterId: character.id,
        range: 1.5
      }
    });

    // NOTE: Action point will be consumed when attack is executed in GameBoard
  };

  const handleGrenadeAction = () => {
    console.log(`[CharacterHUD] ${character.role} initiating THROW_GRENADE action`);

    const grenade = character.equipment?.grenade;

    if (!grenade) {
      console.warn('[CharacterHUD] No grenade equipped');
      return;
    }

    dispatch({
      type: 'SET_TARGETING_MODE',
      payload: {
        active: true,
        attackType: 'grenade',
        characterId: character.id,
        range: 6,
        aoeSize: 3
      }
    });

    // NOTE: Action point will be consumed when grenade is thrown in GameBoard
  };

  const handleInteractAction = () => {
    console.log(`[CharacterHUD] ${character.role} initiating INTERACT action`);

    dispatch({
      type: 'SET_INTERACTION_MODE',
      payload: {
        active: true,
        characterId: character.id,
        range: 2
      }
    });

    // NOTE: Action point will be consumed when interaction is executed in GameBoard
  };

  const handleConfirmMovement = () => {
    console.log(`[CharacterHUD] ${character.role} confirming movement`);
    dispatch({ type: 'CONFIRM_MOVEMENT' });
    dispatch({ type: 'CANCEL_ALL_MODES' });
  };

  const handleEndTurn = () => {
    if (!isCurrentTurn) return;
    advanceTurn();
  };

  const handleHUDClick = () => {
    selectCharacter(character);
  };

  const getHPPercentage = () => (character.hp / character.maxHp) * 100;
  const getSPPercentage = () => (character.sp / character.maxSp) * 100;

  const getTopHUDTransform = () => {
    const scaleDiff = state.settings.hudScale - 1;
    const offsetX = scaleDiff * 125; // Horizontal offset to move HUDs inward as they scale
    const offsetY = scaleDiff * 75; // Vertical offset to maintain distance from top (accounts for 180° rotation)

    return corner === 'top-left'
      ? `translate(${offsetX}px, ${offsetY}px) scale(${state.settings.hudScale}) rotate(180deg)`
      : `translate(${-offsetX}px, ${offsetY}px) scale(${state.settings.hudScale}) rotate(180deg)`;
  };

  const getHudStyle = () => {
    const baseStyle = {
      '--theme-color': character.themeColor,
      opacity: 1 - state.settings.hudTransparency
    };

    if (customPosition || isDraggingHud) {
      return {
        ...baseStyle,
        position: 'fixed',
        left: customPosition ? `${customPosition.x}px` : undefined,
        top: customPosition ? `${customPosition.y}px` : undefined,
        right: customPosition ? 'auto' : undefined,
        bottom: customPosition ? 'auto' : undefined,
        transform: corner.includes('top')
          ? `scale(${state.settings.hudScale}) rotate(180deg)`
          : `scale(${state.settings.hudScale})`,
        transformOrigin: 'center',
        transition: isDraggingHud ? 'none' : 'border-color 0.3s ease, box-shadow 0.3s ease'
      };
    }

    return {
      ...baseStyle,
      transform: corner.includes('top')
        ? getTopHUDTransform()
        : `scale(${state.settings.hudScale})`,
      transformOrigin: corner.includes('bottom')
        ? `${corner.includes('left') ? 'bottom left' : 'bottom right'}`
        : 'center'
    };
  };

  useEffect(() => {
    console.log('[CharacterHUD]', {
      role: character.role,
      isCurrentTurn,
      showCombatActions,
      combatState: state.combatState,
      currentTurnIndex: state.currentTurnIndex,
      turnOrderLength: state.turnOrder.length
    });
    setShowCombatActions(isCurrentTurn);
  }, [isCurrentTurn, character.role, state.combatState, state.currentTurnIndex, state.turnOrder.length]);

  return (
    <div
      ref={hudRef}
      className={`character-hud ${corner} ${isCurrentTurn ? 'active-turn' : ''} ${isSelected ? 'selected' : ''} ${showSkills ? 'skills-open' : ''} ${showCombatActions ? 'combat-actions-open' : ''} ${isDraggingHud ? 'dragging' : ''}`}
      style={getHudStyle()}
      onClick={handleHUDClick}
    >
      <button
        className="hud-control-button hud-flip-button"
        onClick={handleFlipScreen}
        title="Flip Screen"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a9 9 0 11-9-9 9 9 0 019 9z" />
          <path d="M9 12l-2 2 2 2" />
          <path d="M15 12l2-2-2-2" />
        </svg>
      </button>
      <button
        className="hud-control-button hud-move-button"
        onMouseDown={handleMoveHudStart}
        title="Move HUD (drag)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3" />
        </svg>
      </button>

      <div className="hud-main-content">
        <div className="hud-header">
          <div className="hud-role">{character.role}</div>
          <div className="hud-portrait" onMouseDown={(e) => e.stopPropagation()}>
            <img src={character.portraitPath} alt={character.role} draggable="false" />
          </div>
        </div>

        <div className="hud-stats">
          <div className="stat-bar hp-bar">
            <div className="stat-label">HP</div>
            <div className="bar-container">
              <div
                className="bar-fill hp-fill"
                style={{ width: `${getHPPercentage()}%` }}
              />
            </div>
            <div className="stat-value">{character.hp}/{character.maxHp}</div>
          </div>

          <div className="stat-bar sp-bar">
            <div className="stat-label">SP</div>
            <div className="bar-container">
              <div
                className="bar-fill sp-fill"
                style={{ width: `${getSPPercentage()}%` }}
              />
            </div>
            <div className="stat-value">{character.sp}/{character.maxSp}</div>
          </div>
        </div>

        <div className="hud-buttons">
          <button
            className="hud-icon-button"
            onClick={(e) => {
              e.stopPropagation();
              setShowSkills(!showSkills);
              setShowEquipment(false);
            }}
            title="Toggle Skills"
          >
            ⚡
          </button>
          <button
            className="hud-icon-button"
            onClick={(e) => {
              e.stopPropagation();
              setShowEquipment(!showEquipment);
              setShowSkills(false);
            }}
            title="Toggle Equipment"
          >
            🎒
          </button>
          <button
            className="hud-icon-button"
            onClick={handleMenuToggle}
            title="Menu"
          >
            ⚙️
          </button>
        </div>
      </div>

      <CombatActionPanel
        character={character}
        corner={corner}
        isOpen={isCurrentTurn}
        actionsTaken={state.actionsTakenThisTurn}
        maxActions={2}
        onActionClick={handleActionClick}
        onEndTurn={handleEndTurn}
      />

      {hasPendingMovement && isManualConfirm && (
        <div className="movement-confirm-panel">
          <button
            className="confirm-movement-button"
            onClick={(e) => {
              e.stopPropagation();
              handleConfirmMovement();
            }}
            title="Confirm Movement"
          >
            ✓ Confirm Move
          </button>
        </div>
      )}

      <div className={`skills-panel ${showSkills ? 'open' : ''}`}>
        <h4>Skills</h4>
        {Object.entries(character.skills).map(([skill, data]) => {
          // Parse dice notation (e.g., "2d12" or "1d12")
          const diceMatch = data.dice.match(/(\d+)d\d+/);
          const numDice = diceMatch ? parseInt(diceMatch[1]) : 1;

          return (
            <div
              key={skill}
              className="skill-row"
              onClick={(e) => {
                e.stopPropagation();

                console.log('[CharacterHUD DIAGNOSTIC] Skill clicked:', {
                  skill,
                  characterRole: character.role,
                  use3DDice: state.settings.use3DDice,
                  timestamp: new Date().toISOString()
                });

                const notation = getSkillDiceNotation(character, skill);
                const skillData = character.skills[skill];
                const modifier = skillData?.modifier || 0;

                if (state.settings.use3DDice) {
                  // Use 3D dice
                  console.log('[CharacterHUD] Using 3D dice path');
                  console.log('[CharacterHUD DIAGNOSTIC] Calling trigger3DDiceRoll with notation:', notation);
                  trigger3DDiceRoll(notation);
                  console.log('[CharacterHUD DIAGNOSTIC] trigger3DDiceRoll called successfully');
                } else {
                  // Use 2D dice
                  console.log('[CharacterHUD] Using 2D dice path (3D dice disabled in settings)');
                  const result = skillCheck(character, skill);
                  setShowDiceResult(true);

                  // Dispatch descriptive dice roll result to show in dice roll tab
                  dispatch({
                    type: 'ADD_DICE_ROLL_LOG',
                    payload: {
                      id: `roll-${Date.now()}-${Math.random()}`,
                      user: character.name || character.role,
                      character: character,
                      purpose: `${formatSkillName(skill)} Check`,
                      rollType: 'skill',
                      dieType: skillData?.dice || '2d12',
                      notation: notation,
                      modifier: modifier,
                      result: result,
                      total: result?.total || 0,
                      timestamp: Date.now()
                    }
                  });
                }
              }}
              style={{ cursor: 'pointer' }}
              title="Click to roll"
            >
              <span className="skill-name">{formatSkillName(skill)}:</span>
              <span className="skill-value" style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                {[...Array(numDice)].map((_, i) => (
                  <svg
                    key={i}
                    width="12"
                    height="12"
                    viewBox="0 0 512 512"
                    fill="currentColor"
                    style={{ opacity: 0.8 }}
                  >
                    <path d="M450.169 181.354L379.685 84.29 265.629 47.325v92.652l96.384 70.031zm-91.46-28.416a19.735 19.735 0 0 1-3.004 6.606 16.563 16.563 0 0 1-11.924 6.857q-7.548.918-15.729-5.056-8.18-5.974-9.599-13.439a16.563 16.563 0 0 1 2.922-13.414 19.747 19.747 0 0 1 5.378-4.866q3.422-2.206 9.026-1.574a18.757 18.757 0 0 1-1.717-10.421 21.082 21.082 0 0 1 4.03-9.802 19.246 19.246 0 0 1 13.666-7.99q8.633-1.108 17.779 5.57 9.146 6.677 10.326 14.952a20.033 20.033 0 0 1-3.827 15.204 20.772 20.772 0 0 1-8.145 6.797 16.312 16.312 0 0 1-10.17 1.192q2.038 5.461.989 9.384zm-10.731-8.287a8.252 8.252 0 0 1-1.717 6.189 8.907 8.907 0 0 1-15.669-3.685 8.562 8.562 0 0 1 1.908-6.367 8.347 8.347 0 0 1 5.33-3.578 8.252 8.252 0 0 1 6.451 1.825 8.347 8.347 0 0 1 3.757 5.628zm9.54-11.77a10.732 10.732 0 0 1-11.472-8.346q-.548-3.709 2.504-7.894a10.851 10.851 0 0 1 6.654-4.77 10.732 10.732 0 0 1 11.543 8.43 10.851 10.851 0 0 1-2.469 7.775q-2.945 4.198-6.653 4.806zm-110.968 7.096V47.325L132.494 84.29 62.01 181.354l88.156 28.618zm-112.66-21.798l37.895-26.52a31.73 31.73 0 0 1 5.056 12.664q1.55 7.155-2.79 19.413a98.304 98.304 0 0 0-4.341 14.524 13.904 13.904 0 0 0 2.158 10.314 10.732 10.732 0 0 0 6.034 4.472 8.347 8.347 0 0 0 7.154-1.574q4.961-3.47 4.162-8.43a22.418 22.418 0 0 0-3.577-7.644l10.577-7.393q4.674 7.25 5.425 13.2 1.443 11.328-9.682 19.079-8.789 6.153-17.386 4.913-8.597-1.24-14.214-9.242a21.237 21.237 0 0 1-3.97-13.486 44.513 44.513 0 0 1 3.112-12.568l2.194-6.141q2.063-5.76 2.659-8.12a15.025 15.025 0 0 0 .43-4.77l-24.16 16.908zm64.7 215.412h114.998l35.51-109.37-93.009-67.598-93.009 67.599zm89.266-95.072a8.347 8.347 0 0 0-6.797-2.838q-6.058 0-8.24 4.52a22.382 22.382 0 0 0-1.49 8.346h-12.855q.322-8.62 3.124-13.927 5.319-10.112 18.889-10.112 10.731 0 17.063 5.962 6.332 5.962 6.237 15.633a21.25 21.25 0 0 1-4.484 13.32 44.585 44.585 0 0 1-9.659 8.62l-5.318 3.769q-4.996 3.577-6.832 5.127a15 15 0 0 0-3.1 3.685h29.488v11.685h-46.207a31.73 31.73 0 0 1 3.125-13.271q2.838-6.75 13.414-14.31a98.602 98.602 0 0 0 11.925-9.408 13.916 13.916 0 0 0 4.15-9.682 10.732 10.732 0 0 0-2.433-7.13zm-79.607-1.812a58.536 58.536 0 0 0 8.776-.835 12.377 12.377 0 0 0 6.511-3.577 11.686 11.686 0 0 0 2.6-4.842 11.125 11.125 0 0 0 .512-2.707h11.09v67.54h-13.606v-46.553H208.25v-9.038zM196.468 352.67l-54.434 75.04 114.055 36.965 114.056-36.965-54.434-75.04H196.468zm77.27 83.792q-5.64 7.226-17.517 7.214-12.76 0-18.817-10.672-4.71-8.347-4.71-21.464a97.78 97.78 0 0 1 .656-12.58 38.444 38.444 0 0 1 4.52-14.309 23.121 23.121 0 0 1 7.571-7.87 20.414 20.414 0 0 1 11.197-2.981q9.408 0 15 4.77a18.328 18.328 0 0 1 6.285 12.83h-13.165a6.773 6.773 0 0 0-1.252-3.577 7.286 7.286 0 0 0-6.475-3.172q-6.474 0-9.217 7.262a45.062 45.062 0 0 0-2.051 11.829 14.905 14.905 0 0 1 5.724-4.281 20.975 20.975 0 0 1 22.19 4.77 21.833 21.833 0 0 1 5.748 15.609 26.34 26.34 0 0 1-5.64 16.61zm-10.732-24.612q2.885 3.148 2.885 9.063a13.868 13.868 0 0 1-2.54 8.645 8.275 8.275 0 0 1-6.963 3.327 9.36 9.36 0 0 1-7.453-3.446 13.248 13.248 0 0 1-2.862-8.884q0-6.75 3.911-9.778a9.456 9.456 0 0 1 5.962-2.05 9.241 9.241 0 0 1 7.131 3.111zm119.147-112.195l27.879 8.347-4.77 16.157zm-14.31-71.546l-36.81 113.28 54.483 74.993L456 319.366V199.503zm66.073 86.952l-13.927-4.162-7.656 25.614-11.113-3.315-32.196-35.523 4.27-14.309 40.434 12.08 2.183-7.322 9.956 2.97-2.182 7.32 13.928 4.162zm-289.76-86.952L56 199.491v119.934l70.484 97.016 54.482-74.992zM72.54 286.24l44.43-14-4.77-15.143 8.621-2.719a58.536 58.536 0 0 0 3.435 8.12 12.377 12.377 0 0 0 5.33 5.14 11.686 11.686 0 0 0 5.401 1.026 11.137 11.137 0 0 0 2.731-.322l3.327 10.576-64.391 20.272zm18.47 58.596l-4.09-12.974 44.43-13.999-4.77-15.144 8.622-2.718a58.68 58.68 0 0 0 3.434 8.12 12.365 12.365 0 0 0 5.33 5.14 11.65 11.65 0 0 0 5.402 1.025 11.102 11.102 0 0 0 2.73-.322l3.328 10.577z" />
                  </svg>
                ))}
                {data.modifier !== 0 && (
                  <span style={{ marginLeft: '4px' }}>
                    {data.modifier > 0 ? '+' : ''}{data.modifier}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>

      <div
        ref={equipmentPanelRef}
        className={`equipment-panel ${showEquipment ? 'open' : ''}`}
        onMouseDown={(e) => {
          if (!equipmentPanelRef.current) return;
          e.stopPropagation();
          setIsDraggingScroll(true);
          setScrollStart({
            y: e.clientY,
            scrollTop: equipmentPanelRef.current.scrollTop
          });
        }}
        onMouseMove={(e) => {
          if (!isDraggingScroll || !equipmentPanelRef.current) return;
          e.preventDefault();
          const deltaY = e.clientY - scrollStart.y;
          equipmentPanelRef.current.scrollTop = scrollStart.scrollTop - deltaY;
        }}
        onMouseUp={() => setIsDraggingScroll(false)}
        onMouseLeave={() => setIsDraggingScroll(false)}
        style={{ cursor: isDraggingScroll ? 'grabbing' : 'grab' }}
      >
        <h4>Equipment</h4>

        <div className="equipment-grid">
          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.mainHand) {
                setSelectedEquipment(character.equipment.mainHand);
              }
            }}
            style={{ cursor: character.equipment?.mainHand ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Main Hand</div>
            <div className={`slot-content ${character.equipment?.mainHand ? '' : 'empty'}`}>
              {character.equipment?.mainHand ? (
                <div className="weapon-display">
                  <span className="weapon-name">{character.equipment.mainHand.name}</span>
                  {getItemType(character.equipment.mainHand) === 'weapon' && (
                    <span className="hand-icons">
                      {character.equipment.mainHand.hands === 2 ? '✋✋' : '✋'}
                    </span>
                  )}
                </div>
              ) : 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.offHand) {
                setSelectedEquipment(character.equipment.offHand);
              }
            }}
            style={{ cursor: character.equipment?.offHand ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Off Hand</div>
            <div className={`slot-content ${character.equipment?.offHand ? '' : 'empty'}`}>
              {character.equipment?.offHand ? (
                <div className="weapon-display">
                  <span className="weapon-name">{character.equipment.offHand.name}</span>
                  {getItemType(character.equipment.offHand) === 'weapon' && (
                    <span className="hand-icons">✋</span>
                  )}
                </div>
              ) : 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.headband) {
                setSelectedEquipment(character.equipment.headband);
              }
            }}
            style={{ cursor: character.equipment?.headband ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Head</div>
            <div className={`slot-content ${character.equipment?.headband ? '' : 'empty'}`}>
              {character.equipment?.headband?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.armor) {
                setSelectedEquipment(character.equipment.armor);
              }
            }}
            style={{ cursor: character.equipment?.armor ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Armor</div>
            <div className={`slot-content ${character.equipment?.armor ? '' : 'empty'}`}>
              {character.equipment?.armor?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.necklace) {
                setSelectedEquipment(character.equipment.necklace);
              }
            }}
            style={{ cursor: character.equipment?.necklace ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Necklace</div>
            <div className={`slot-content ${character.equipment?.necklace ? '' : 'empty'}`}>
              {character.equipment?.necklace?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.ring1) {
                setSelectedEquipment(character.equipment.ring1);
              }
            }}
            style={{ cursor: character.equipment?.ring1 ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Ring 1</div>
            <div className={`slot-content ${character.equipment?.ring1 ? '' : 'empty'}`}>
              {character.equipment?.ring1?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.ring2) {
                setSelectedEquipment(character.equipment.ring2);
              }
            }}
            style={{ cursor: character.equipment?.ring2 ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Ring 2</div>
            <div className={`slot-content ${character.equipment?.ring2 ? '' : 'empty'}`}>
              {character.equipment?.ring2?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.cloak) {
                setSelectedEquipment(character.equipment.cloak);
              }
            }}
            style={{ cursor: character.equipment?.cloak ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Cloak</div>
            <div className={`slot-content ${character.equipment?.cloak ? '' : 'empty'}`}>
              {character.equipment?.cloak?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.gloves) {
                setSelectedEquipment(character.equipment.gloves);
              }
            }}
            style={{ cursor: character.equipment?.gloves ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Gloves</div>
            <div className={`slot-content ${character.equipment?.gloves ? '' : 'empty'}`}>
              {character.equipment?.gloves?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.belt) {
                setSelectedEquipment(character.equipment.belt);
              }
            }}
            style={{ cursor: character.equipment?.belt ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Belt</div>
            <div className={`slot-content ${character.equipment?.belt ? '' : 'empty'}`}>
              {character.equipment?.belt?.name || 'Empty'}
            </div>
          </div>

          <div
            className="equipment-slot"
            onClick={(e) => {
              e.stopPropagation();
              if (character.equipment?.boots) {
                setSelectedEquipment(character.equipment.boots);
              }
            }}
            style={{ cursor: character.equipment?.boots ? 'pointer' : 'default' }}
          >
            <div className="slot-label">Boots</div>
            <div className={`slot-content ${character.equipment?.boots ? '' : 'empty'}`}>
              {character.equipment?.boots?.name || 'Empty'}
            </div>
          </div>
        </div>
      </div>

      {showDiceResult && currentRoll && !state.settings.use3DDice && (
        <DiceResult
          rollResult={currentRoll}
          skillName={currentRoll.skillName}
          corner={corner}
          character={character}
          onClose={() => {
            setShowDiceResult(false);
            clearRoll();
          }}
        />
      )}

      {selectedEquipment && (
        <EquipmentDetail
          item={selectedEquipment}
          corner={corner}
          character={character}
          onClose={() => setSelectedEquipment(null)}
        />
      )}
    </div>
  );
};

export default CharacterHUD;
