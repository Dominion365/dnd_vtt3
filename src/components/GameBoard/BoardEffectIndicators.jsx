import React, { useEffect, useMemo, useRef, useState } from 'react';
import { spellIconMapping } from '../../config/spellIconMapping';
import { getSizeSpaceOccupation } from '../../config/sizeModifiers';
import './BoardEffectIndicators.css';

const HOLD_DURATION = 700;

const getEntityName = (entity) => entity?.name || entity?.role || entity?.creatureName || 'Unknown target';

const getSpellIcon = (spellName) => {
  const exact = spellIconMapping[spellName];
  if (exact) return exact.icon || exact.fallback;
  const matchingName = Object.keys(spellIconMapping).find(name => name.toLowerCase() === String(spellName).toLowerCase());
  const match = matchingName ? spellIconMapping[matchingName] : null;
  return match?.icon || match?.fallback || null;
};

const BoardEffectIndicators = ({ state, dispatch }) => {
  const holdTimersRef = useRef(new Map());
  const completedHoldRef = useRef(new Set());
  const [activeTooltip, setActiveTooltip] = useState(null);
  const [holdingKey, setHoldingKey] = useState(null);

  useEffect(() => {
    dispatch({
      type: 'EXPIRE_ACTIVE_EFFECTS',
      payload: { currentRound: state.rightPanel?.round || 1 }
    });
  }, [state.rightPanel?.round, dispatch]);

  const entities = useMemo(() => {
    const allEntities = [
      ...(state.characters || []),
      ...(state.enemies || []),
      ...(state.turnOrder || []),
      ...(state.playerCharacters?.values ? [...state.playerCharacters.values()] : [])
    ].filter(entity => entity?.id != null);
    const merged = new Map();
    allEntities.forEach(entity => {
      const key = String(entity.id);
      const previous = merged.get(key) || {};
      merged.set(key, {
        ...previous,
        ...entity,
        gridX: entity.gridX ?? previous.gridX,
        gridY: entity.gridY ?? previous.gridY
      });
    });
    return [...merged.values()].filter(entity => entity.gridX != null && entity.gridY != null);
  }, [state.playerCharacters, state.characters, state.enemies, state.turnOrder]);

  const entityById = useMemo(() => new Map(entities.map(entity => [String(entity.id), entity])), [entities]);

  const indicators = useMemo(() => {
    const result = [];
    const currentRound = state.rightPanel?.round || 1;

    entities.forEach(entity => {
      const effects = state.activeEffects?.get?.(entity.id) || state.activeEffects?.[entity.id] || [];
      effects.forEach(effect => {
        if (!effect?.spellName) return;
        result.push({
          key: `effect:${entity.id}:${effect.id}`,
          entity,
          effect,
          name: effect.spellName,
          icon: getSpellIcon(effect.spellName),
          concentration: Boolean(effect.concentration),
          cancellable: Boolean(effect.cancellable || effect.concentration),
          roundsRemaining: effect.expiresRound ? Math.max(0, effect.expiresRound - currentRound) : null,
          cancel: () => dispatch({
            type: 'CANCEL_ACTIVE_EFFECT',
            payload: {
              effectId: effect.id,
              casterId: effect.casterId,
              spellName: effect.spellName,
              reason: 'ended voluntarily'
            }
          })
        });
      });
    });

    Object.entries(state.activeEffects || {}).forEach(([entityId, effects]) => {
      if (entityById.has(String(entityId))) return;
      (effects || []).forEach(effect => {
        if (!effect?.spellName || !effect.targetPosition) return;
        const areaEntity = {
          id: entityId,
          name: 'Spell area',
          gridX: effect.targetPosition.gridX,
          gridY: effect.targetPosition.gridY,
          size: 'Medium'
        };
        result.push({
          key: `area-effect:${entityId}:${effect.id}`,
          entity: areaEntity,
          effect,
          name: effect.spellName,
          icon: getSpellIcon(effect.spellName),
          concentration: Boolean(effect.concentration),
          cancellable: Boolean(effect.cancellable || effect.concentration),
          roundsRemaining: effect.expiresRound ? Math.max(0, effect.expiresRound - currentRound) : null,
          cancel: () => dispatch({
            type: 'CANCEL_ACTIVE_EFFECT',
            payload: { effectId: effect.id, casterId: effect.casterId, spellName: effect.spellName, reason: 'ended voluntarily' }
          })
        });
      });
    });

    Object.entries(state.concentratingCharacters || {}).forEach(([casterId, concentration]) => {
      const entity = entityById.get(String(casterId));
      if (!entity || !concentration?.spellName) return;
      const alreadyShown = result.some(indicator => (
        String(indicator.entity.id) === String(casterId) &&
        String(indicator.effect.id) === String(concentration.spellId)
      ));
      if (alreadyShown) return;
      result.push({
        key: `concentration:${casterId}:${concentration.spellId || concentration.spellName}`,
        entity,
        effect: { ...concentration, casterId, id: concentration.spellId },
        name: concentration.spellName,
        icon: getSpellIcon(concentration.spellName),
        concentration: true,
        cancellable: true,
        roundsRemaining: null,
        cancel: () => dispatch({ type: 'END_CONCENTRATION', payload: { characterId: casterId, reason: 'ended voluntarily' } })
      });
    });

    entities.forEach(entity => {
      if (entity.rageActive || entity.conditions?.some(condition => String(condition).toLowerCase() === 'raging')) {
        result.push({
          key: `ability:${entity.id}:rage`,
          entity,
          effect: { targetIds: [entity.id], casterName: getEntityName(entity), durationLabel: 'Until Rage ends' },
          name: 'Rage',
          icon: null,
          symbol: 'R',
          concentration: false,
          cancellable: true,
          roundsRemaining: null,
          cancel: () => dispatch({ type: 'END_RAGE', payload: { characterId: entity.id, reason: 'ended voluntarily' } })
        });
      }
      if (entity.wildShapeActive || entity.isWildShaped || entity.shapeshift?.active) {
        result.push({
          key: `ability:${entity.id}:wild-shape`,
          entity,
          effect: { targetIds: [entity.id], casterName: getEntityName(entity), durationLabel: 'Wild Shape active' },
          name: 'Wild Shape',
          icon: null,
          symbol: 'W',
          concentration: false,
          cancellable: true,
          roundsRemaining: null,
          cancel: () => dispatch({ type: 'EXIT_WILD_SHAPE', payload: { characterId: entity.id, reason: 'ended voluntarily' } })
        });
      }
    });

    Object.values(state.summonedCreatures || {}).forEach(summon => {
      const entity = entityById.get(String(summon.id));
      if (!entity) return;
      const spellName = summon.spellName || summon.name || 'Summoned creature';
      result.push({
        key: `summon:${summon.id}`,
        entity,
        effect: {
          targetIds: [summon.id],
          casterName: summon.summonerName,
          durationLabel: summon.durationLabel || 'Until dismissed'
        },
        name: spellName,
        icon: getSpellIcon(spellName),
        symbol: summon.isSpectralWeapon ? 'S' : 'M',
        concentration: Boolean(summon.concentration),
        cancellable: true,
        roundsRemaining: summon.remainingRounds ?? null,
        cancel: () => dispatch({ type: 'DISMISS_SUMMON', payload: { summonId: summon.id, reason: 'dismissed voluntarily' } })
      });
    });

    return result;
  }, [entities, entityById, state.activeEffects, state.concentratingCharacters, state.summonedCreatures, state.rightPanel?.round, dispatch]);

  const groupedIndicators = useMemo(() => {
    const groups = new Map();
    indicators.forEach(indicator => {
      const id = String(indicator.entity.id);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(indicator);
    });
    return groups;
  }, [indicators]);

  const clearHold = (key) => {
    const timer = holdTimersRef.current.get(key);
    if (timer) clearTimeout(timer);
    holdTimersRef.current.delete(key);
    setHoldingKey(current => current === key ? null : current);
  };

  const startHold = (event, indicator) => {
    event.stopPropagation();
    setActiveTooltip(indicator.key);
    if (!indicator.cancellable) return;
    clearHold(indicator.key);
    completedHoldRef.current.delete(indicator.key);
    setHoldingKey(indicator.key);
    const timer = setTimeout(() => {
      completedHoldRef.current.add(indicator.key);
      holdTimersRef.current.delete(indicator.key);
      setHoldingKey(null);
      setActiveTooltip(null);
      indicator.cancel();
    }, HOLD_DURATION);
    holdTimersRef.current.set(indicator.key, timer);
  };

  const finishHold = (event, indicator) => {
    event.stopPropagation();
    clearHold(indicator.key);
  };

  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 50;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  const zoom = state.zoomScale || 1;

  return (
    <div className="board-effect-layer" aria-label="Active spell and ability effects">
      {[...groupedIndicators.entries()].map(([entityId, entityIndicators]) => {
        const entity = entityIndicators[0]?.entity;
        if (entityIndicators.length === 0) return null;
        const occupation = getSizeSpaceOccupation(entity.size);
        const centerX = state.panOffsetX + (gridOffsetX + (entity.gridX + (occupation.width || 1) / 2) * gridSize) * zoom;
        const centerY = state.panOffsetY + (gridOffsetY + entity.gridY * gridSize) * zoom;
        const topOffset = Math.max(18, gridSize * zoom * 0.22);

        return (
          <div
            className="board-effect-stack"
            key={entityId}
            style={{
              left: centerX,
              top: centerY - topOffset,
              transform: `translate(-50%, -100%) rotate(${-Number(state.battlemapRotation || 0)}deg)`
            }}
          >
            {entityIndicators.slice(0, 6).map(indicator => {
              const targetIds = indicator.effect.targetIds || (indicator.effect.targetId ? [indicator.effect.targetId] : []);
              const targetNames = targetIds
                .map(id => {
                  const targetEntity = entityById.get(String(id)) || (String(id) === String(entity.id) ? entity : null);
                  return targetEntity ? getEntityName(targetEntity) : null;
                })
                .filter(Boolean);
              const detailParts = [
                indicator.effect.casterName ? `Cast by ${indicator.effect.casterName}` : null,
                targetNames.length ? `Affecting ${targetNames.join(', ')}` : null,
                indicator.roundsRemaining !== null ? `${indicator.roundsRemaining} rounds remaining` : indicator.effect.durationLabel,
                indicator.cancellable ? 'Hold to end' : null
              ].filter(Boolean);
              const tooltipVisible = activeTooltip === indicator.key;

              return (
                <button
                  type="button"
                  key={indicator.key}
                  className={`board-effect-indicator ${indicator.concentration ? 'is-concentration' : ''} ${indicator.cancellable ? 'is-cancellable' : ''} ${holdingKey === indicator.key ? 'is-holding' : ''}`}
                  aria-label={`${indicator.name}. ${detailParts.join('. ')}`}
                  aria-disabled={!indicator.cancellable}
                  title={`${indicator.name}${detailParts.length ? ` - ${detailParts.join(' - ')}` : ''}`}
                  onPointerEnter={() => setActiveTooltip(indicator.key)}
                  onPointerLeave={(event) => {
                    finishHold(event, indicator);
                    if (event.pointerType !== 'touch') setActiveTooltip(null);
                  }}
                  onPointerDown={(event) => startHold(event, indicator)}
                  onPointerUp={(event) => finishHold(event, indicator)}
                  onPointerCancel={(event) => finishHold(event, indicator)}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (completedHoldRef.current.delete(indicator.key)) return;
                    setActiveTooltip(current => current === indicator.key ? null : indicator.key);
                  }}
                >
                  {indicator.icon ? <img src={indicator.icon} alt="" draggable="false" /> : <span>{indicator.symbol || indicator.name.charAt(0)}</span>}
                  {indicator.concentration && <span className="board-effect-concentration-mark">C</span>}
                  {indicator.roundsRemaining !== null && indicator.roundsRemaining <= 9 && (
                    <span className="board-effect-rounds">{indicator.roundsRemaining}</span>
                  )}
                  {tooltipVisible && (
                    <span className="board-effect-tooltip" role="tooltip">
                      <strong>{indicator.name}</strong>
                      {detailParts.map(part => <span key={part}>{part}</span>)}
                    </span>
                  )}
                </button>
              );
            })}
            {entityIndicators.length > 6 && <span className="board-effect-more">+{entityIndicators.length - 6}</span>}
          </div>
        );
      })}
    </div>
  );
};

export default BoardEffectIndicators;
