/**
 * InitiativeTab.jsx
 * Initiative/turn order tab component for GauntletPlayerHUD
 * Displays turn order with portraits and health status
 * Click to focus camera on token, long-press to open character/bestiary sheet
 */

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useDragScroll } from '../../../hooks/useDragScroll';
import { formatMonsterHp, getHealthColor, canSeeExactMonsterHp } from '../../../utils/healthDisplay';

// Long press duration in milliseconds
const LONG_PRESS_DURATION = 500;

// Initiative Tab Component
const InitiativeTab = ({ state, currentCharacter, onHighlightEntity, dispatch }) => {
  const turnOrder = state.turnOrder || [];
  const animationTimerRef = useRef(null);
  const initiativeRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const [pressedEntityId, setPressedEntityId] = useState(null);

  // Add drag scroll to initiative list
  useDragScroll({
    containerRef: initiativeRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });

  // Find full entity data with grid position from state.characters or state.enemies
  const getEntityWithPosition = useCallback((entity) => {
    // Check characters array first (for players)
    const character = state.characters?.find(c => c.id === entity.id);
    if (character && character.gridX !== undefined) {
      return character;
    }

    // Check enemies array
    const enemy = state.enemies?.find(e => e.id === entity.id);
    if (enemy && enemy.gridX !== undefined) {
      return enemy;
    }

    // Return original entity as fallback
    return entity;
  }, [state.characters, state.enemies]);

  // Handle entity click to focus camera on token
  const handleEntityClick = useCallback((entity) => {
    console.log('[InitiativeTab] Click on entity:', entity.name, entity.id);

    // Clear any existing animation timer
    if (animationTimerRef.current) {
      clearTimeout(animationTimerRef.current);
      animationTimerRef.current = null;
    }

    // Trigger highlight animation
    if (onHighlightEntity) {
      onHighlightEntity(entity.id);
    }

    // Find full entity with grid position
    const fullEntity = getEntityWithPosition(entity);
    console.log('[InitiativeTab] Full entity data:', fullEntity.name, 'gridX:', fullEntity.gridX, 'gridY:', fullEntity.gridY);

    // Focus camera on the entity's position
    if (dispatch && fullEntity.gridX !== undefined && fullEntity.gridY !== undefined) {
      console.log('[InitiativeTab] Dispatching FOCUS_CAMERA_ON_POSITION');
      dispatch({
        type: 'FOCUS_CAMERA_ON_POSITION',
        payload: {
          gridX: fullEntity.gridX,
          gridY: fullEntity.gridY,
          entityId: entity.id,
          animate: true
        }
      });
    } else {
      console.log('[InitiativeTab] No grid position found for entity');
    }
  }, [onHighlightEntity, dispatch, getEntityWithPosition]);

  // Handle long press start - opens character sheet or bestiary
  const handlePressStart = useCallback((entity, e) => {
    e.preventDefault();
    setPressedEntityId(entity.id);

    // Start long press timer
    longPressTimerRef.current = setTimeout(() => {
      // Long press detected - open sheet
      const isPlayer = state.playerCharacters?.has(entity.id);
      console.log('[InitiativeTab] Long press on:', entity.name, 'isPlayer:', isPlayer);

      if (dispatch) {
        if (isPlayer) {
          // Open player character sheet using OPEN_PC_SHEET
          console.log('[InitiativeTab] Opening PC sheet for:', entity.id);
          dispatch({
            type: 'OPEN_PC_SHEET',
            payload: {
              characterId: entity.id,
              initialTab: 'details'
            }
          });
        } else {
          // Open bestiary/monster sheet
          // Get full entity data from enemies array
          const fullEnemy = state.enemies?.find(e => e.id === entity.id) || entity;
          console.log('[InitiativeTab] Opening bestiary sheet for:', entity.id, fullEnemy);
          dispatch({
            type: 'OPEN_BESTIARY_SHEET',
            payload: {
              monsterId: entity.id,
              monsterData: fullEnemy,
              source: 'initiative-tab'
            }
          });
        }
      }

      // Clear pressed state but DON'T call handleEntityClick
      longPressTimerRef.current = null;
      setPressedEntityId(null);
    }, LONG_PRESS_DURATION);
  }, [dispatch, state.playerCharacters, state.enemies]);

  // Handle press end - cancel long press if released early
  const handlePressEnd = useCallback((entity, e) => {
    const wasLongPress = longPressTimerRef.current === null && pressedEntityId === null;

    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;

      // If released before long press duration, treat as click
      if (pressedEntityId === entity.id) {
        handleEntityClick(entity);
      }
    }

    setPressedEntityId(null);
  }, [pressedEntityId, handleEntityClick]);

  // Handle press cancel (e.g., drag started)
  const handlePressCancel = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressedEntityId(null);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current);
      }
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  // Get portrait/token path for an entity
  const getEntityPortrait = (entity, isPlayer) => {
    if (isPlayer) {
      // For player characters, check multiple possible paths
      return entity.images?.token ||
        entity.tokenPath ||
        entity.portraitPath ||
        '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
    } else {
      // For monsters/enemies
      return entity.portraitPath ||
        entity.tokenPath ||
        entity.token ||
        '/assets/monsters/tokens/default_monster.webp';
    }
  };

  // Get user role from state
  const userRole = state.userRole || state.networkState?.role || 'player';
  const showExactHpToPlayers = state?.settings?.showExactHpToPlayers || false;

  return (
    <div className="initiative-tab-content" ref={initiativeRef} data-tutorial-id="initiative-list">
      {turnOrder.length === 0 ? (
        <div className="chat-message system">No combat active</div>
      ) : (
        turnOrder.map((entity, idx) => {
          const isCurrent = idx === state.currentTurnIndex;
          const isPlayer = state.playerCharacters?.has(entity.id);
          const isHighlighted = state.highlightedEntity === entity.id;
          const hp = entity.hp || entity.hitPoints?.current || 0;
          const maxHp = entity.maxHp || entity.hitPoints?.max || 1;
          const portraitPath = getEntityPortrait(entity, isPlayer);

          // Format HP display based on role
          const hpDisplay = isPlayer
            ? { display: `${hp}/${maxHp}`, percentage: (hp / maxHp) * 100, showExact: true }
            : formatMonsterHp(hp, maxHp, userRole, showExactHpToPlayers);

          return (
            <div
              key={entity.id || idx}
              className={`initiative-row ${isCurrent ? 'current' : ''} ${isPlayer ? 'player' : 'enemy'} ${isHighlighted ? 'highlighted' : ''} ${pressedEntityId === entity.id ? 'pressed' : ''}`}
              onMouseDown={(e) => handlePressStart(entity, e)}
              onMouseUp={(e) => handlePressEnd(entity, e)}
              onMouseLeave={handlePressCancel}
              onTouchStart={(e) => handlePressStart(entity, e)}
              onTouchEnd={(e) => handlePressEnd(entity, e)}
              onTouchCancel={handlePressCancel}
              title={`Click to focus • Long-press for ${isPlayer ? 'character' : 'monster'} sheet`}
            >
              <div className="initiative-score">{entity.initiative || '-'}</div>
              <div className="initiative-portrait">
                <img
                  src={portraitPath}
                  alt={entity.name}
                  onError={(e) => {
                    e.target.src = isPlayer
                      ? '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'
                      : '/assets/monsters/tokens/default_monster.webp';
                  }}
                />
                {isCurrent && <div className="initiative-current-indicator">▶</div>}
              </div>
              <div className="initiative-info">
                <div className="initiative-name">{entity.name}</div>
                <div className="initiative-health">
                  {isPlayer ? (
                    <>
                      <div className="initiative-hp-bar">
                        <div
                          className="initiative-hp-fill"
                          style={{ width: `${Math.max(0, Math.min(100, hpDisplay.percentage))}%` }}
                        />
                      </div>
                      <div className="initiative-hp-text">{hpDisplay.display}</div>
                    </>
                  ) : (
                    <div
                      className="initiative-status"
                      style={{
                        color: getHealthColor(hpDisplay.state),
                        fontWeight: canSeeExactMonsterHp(userRole, showExactHpToPlayers) ? 'bold' : 'normal'
                      }}
                    >
                      {canSeeExactMonsterHp(userRole, showExactHpToPlayers) ? hpDisplay.display : hpDisplay.state}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default InitiativeTab;
