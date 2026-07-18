import React, { useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import { DEMO_VILLAGE_PLACES } from '../../data/adventure/demoVillageAdventure';
import './AdventurePlacePanel.css';

const REQUIRED_CLUES_FOR_FORTRESS = 3;

const AdventurePlacePanel = () => {
  const { state, dispatch, updateAdventureState } = useGame();
  const adventureState = state.adventureState || {};
  const exploration = adventureState.exploration || {};

  const places = adventureState.places?.length ? adventureState.places : DEMO_VILLAGE_PLACES;
  const cluesFound = adventureState.cluesFound || [];
  const fortressUnlocked = adventureState.fortressUnlocked || cluesFound.length >= REQUIRED_CLUES_FOR_FORTRESS;
  const playerTokens = useMemo(
    () => (state.characters || []).filter(character => character?.isPlayer && character.id),
    [state.characters]
  );
  const partyOrder = exploration.partyOrder?.length
    ? exploration.partyOrder
    : playerTokens.map(character => character.id);
  const orderedPlayerTokens = useMemo(() => {
    const ordered = partyOrder
      .map(characterId => playerTokens.find(character => character.id === characterId))
      .filter(Boolean);
    const orderedIds = new Set(ordered.map(character => character.id));
    return [
      ...ordered,
      ...playerTokens.filter(character => !orderedIds.has(character.id))
    ];
  }, [partyOrder, playerTokens]);
  const activeCharacter = playerTokens.find(character => character.id === exploration.currentCharacterId) || orderedPlayerTokens[0];
  const rollByCharacterId = useMemo(() => {
    const entries = exploration.initiativeRolls || [];
    return entries.reduce((acc, entry) => {
      acc[entry.id] = entry;
      return acc;
    }, {});
  }, [exploration.initiativeRolls]);
  const selectedPlace = useMemo(
    () => places.find(place => place.id === adventureState.selectedPlaceId) || places[0],
    [places, adventureState.selectedPlaceId]
  );

  if (!state.adventureModeActive || adventureState.step !== 'active') {
    return null;
  }

  const isLocked = (place) => Boolean(place.requiresClues && !fortressUnlocked && cluesFound.length < place.requiresClues);

  const selectPlace = (place) => {
    const locked = isLocked(place);
    const visitLog = {
      ...(adventureState.visitLog || {}),
      [place.id]: Date.now()
    };

    const nextClues = (!locked && place.clueId && !cluesFound.includes(place.clueId))
      ? [...cluesFound, place.clueId]
      : cluesFound;

    updateAdventureState({
      selectedPlaceId: place.id,
      currentAct: place.act,
      placePanelOpen: true,
      visitLog,
      cluesFound: nextClues,
      fortressUnlocked: fortressUnlocked || nextClues.length >= REQUIRED_CLUES_FOR_FORTRESS
    });
  };

  const closePanel = () => {
    updateAdventureState({ placePanelOpen: false });
  };

  const openPanel = () => {
    updateAdventureState({ placePanelOpen: true });
  };

  const getDexModifier = (character) => {
    const rawScore = character?.abilityScores?.dexterity ||
      character?.stats?.dexterity ||
      character?.stats?.dex ||
      character?.dexterity ||
      character?.dex ||
      10;
    const score = typeof rawScore === 'object'
      ? rawScore.total ?? rawScore.value ?? rawScore.score ?? ((rawScore.base || 10) + (rawScore.bonus || 0))
      : rawScore;

    return Math.floor(((Number(score) || 10) - 10) / 2);
  };

  const setCurrentExplorer = (characterId, orderSource = exploration.orderSource || 'table-choice') => {
    const character = playerTokens.find(token => token.id === characterId);
    if (!character) return;

    const nextPartyOrder = partyOrder.includes(characterId)
      ? partyOrder
      : [...partyOrder, characterId];

    updateAdventureState({
      exploration: {
        ...exploration,
        partyOrder: nextPartyOrder,
        currentCharacterId: characterId,
        orderSource
      }
    });
    dispatch({ type: 'SELECT_CHARACTER', payload: character });
    dispatch({ type: 'RESET_TURN_STATE', payload: { characterId } });
  };

  const useFreeOrder = () => {
    updateAdventureState({
      exploration: {
        ...exploration,
        partyOrder: partyOrder.length ? partyOrder : playerTokens.map(character => character.id),
        currentCharacterId: activeCharacter?.id || partyOrder[0],
        orderSource: 'table-choice'
      }
    });
  };

  const rollExplorationOrder = () => {
    if (!playerTokens.length) return;

    const rolls = playerTokens
      .map(character => {
        const roll = Math.floor(Math.random() * 20) + 1;
        const bonus = getDexModifier(character);
        return {
          id: character.id,
          name: character.name || 'Hero',
          roll,
          bonus,
          total: roll + bonus
        };
      })
      .sort((a, b) => b.total - a.total || b.roll - a.roll);
    const nextOrder = rolls.map(entry => entry.id);
    const firstCharacter = playerTokens.find(character => character.id === nextOrder[0]);

    updateAdventureState({
      exploration: {
        ...exploration,
        partyOrder: nextOrder,
        currentCharacterId: nextOrder[0],
        orderSource: 'initiative-roll',
        initiativeRolls: rolls,
        round: 1,
        turnCount: 1
      }
    });

    if (firstCharacter) {
      dispatch({ type: 'SELECT_CHARACTER', payload: firstCharacter });
      dispatch({ type: 'RESET_TURN_STATE', payload: { characterId: firstCharacter.id } });
    }
  };

  const getMarkerStyle = (place) => {
    const marker = place.marker || { x: 0, y: 0 };
    const gc = state.gridConfiguration || {};
    const scaleX = gc.scaleFactorX || 1;
    const scaleY = gc.scaleFactorY || scaleX;
    const offsetX = gc.gridOffsetX || 0;
    const offsetY = gc.gridOffsetY || 0;
    const zoom = state.zoomScale || 1;

    return {
      left: `${(state.panOffsetX || 0) + (offsetX + marker.x * scaleX) * zoom}px`,
      top: `${(state.panOffsetY || 0) + (offsetY + marker.y * scaleY) * zoom}px`,
      transform: `translate(-50%, -50%) scale(${Math.max(0.75, Math.min(1.15, zoom))})`
    };
  };

  const selectedLocked = selectedPlace ? isLocked(selectedPlace) : false;
  const visitedIds = adventureState.visitLog || {};
  const clueCount = cluesFound.length;

  return (
    <>
      <div className="adventure-map-markers" aria-label="Adventure locations">
        {places.map((place, index) => {
          const locked = isLocked(place);
          const visited = Boolean(visitedIds[place.id]);
          const selected = selectedPlace?.id === place.id;

          return (
            <button
              key={place.id}
              type="button"
              className={[
                'adventure-map-marker',
                visited ? 'visited' : '',
                selected ? 'selected' : '',
                locked ? 'locked' : ''
              ].filter(Boolean).join(' ')}
              style={getMarkerStyle(place)}
              title={locked ? `${place.name} - find more clues first` : place.name}
              onClick={() => selectPlace(place)}
            >
              <span>{index + 1}</span>
            </button>
          );
        })}
      </div>

      {!adventureState.placePanelOpen ? (
        <button type="button" className="adventure-journal-toggle" onClick={openPanel}>
          Story
        </button>
      ) : (
        <aside className="adventure-place-panel" aria-label="Adventure story">
          <div className="adventure-place-header">
            <div>
              <span className="adventure-place-act">{selectedPlace?.act || 'Adventure'}</span>
              <h2>{selectedPlace?.name || 'Oakhaven'}</h2>
            </div>
            <button type="button" className="adventure-place-close" onClick={closePanel} aria-label="Hide story panel">
              X
            </button>
          </div>

          <div className="adventure-progress">
            <span>Clues {Math.min(clueCount, REQUIRED_CLUES_FOR_FORTRESS)} / {REQUIRED_CLUES_FOR_FORTRESS}</span>
            <span>{fortressUnlocked ? 'Fortress open' : 'Search village'}</span>
          </div>

          {playerTokens.length > 0 && (
            <section className="adventure-turn-order" aria-label="Exploration turn order">
              <div className="adventure-turn-summary">
                <div>
                  <span>Exploration Turn</span>
                  <strong>{activeCharacter?.name || 'Choose a hero'}</strong>
                </div>
                <div className="adventure-turn-actions">
                  <button type="button" onClick={useFreeOrder}>Free choice</button>
                  <button type="button" onClick={rollExplorationOrder}>Roll order</button>
                </div>
              </div>
              <div className="adventure-turn-roster">
                {orderedPlayerTokens.map(character => {
                  const roll = rollByCharacterId[character.id];
                  const active = activeCharacter?.id === character.id;
                  return (
                    <button
                      key={character.id}
                      type="button"
                      className={active ? 'active' : ''}
                      onClick={() => setCurrentExplorer(character.id, 'table-choice')}
                    >
                      <span>{character.name || 'Hero'}</span>
                      <small>{roll ? `${roll.total} (${roll.roll}${roll.bonus >= 0 ? '+' : ''}${roll.bonus})` : 'Ready'}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {selectedLocked ? (
            <div className="adventure-place-locked">
              Find {selectedPlace.requiresClues} village clues before entering this fortress area.
            </div>
          ) : (
            <>
              <p className="adventure-read-aloud">{selectedPlace?.readAloud}</p>
              <dl className="adventure-place-details">
                <div>
                  <dt>Clue</dt>
                  <dd>{selectedPlace?.clue || 'No obvious clue yet.'}</dd>
                </div>
                <div>
                  <dt>Reward</dt>
                  <dd>{selectedPlace?.reward || 'No reward listed.'}</dd>
                </div>
                <div>
                  <dt>Encounter</dt>
                  <dd>{selectedPlace?.encounter || 'No encounter listed.'}</dd>
                </div>
              </dl>
              <p className="adventure-gm-note">{selectedPlace?.gmNotes}</p>
            </>
          )}

          <div className="adventure-location-list">
            {places.map(place => {
              const locked = isLocked(place);
              const visited = Boolean(visitedIds[place.id]);
              return (
                <button
                  key={place.id}
                  type="button"
                  className={[
                    'adventure-location-button',
                    selectedPlace?.id === place.id ? 'selected' : '',
                    visited ? 'visited' : '',
                    locked ? 'locked' : ''
                  ].filter(Boolean).join(' ')}
                  onClick={() => selectPlace(place)}
                >
                  <span>{place.name}</span>
                  <small>{locked ? 'Locked' : place.phase}</small>
                </button>
              );
            })}
          </div>
        </aside>
      )}
    </>
  );
};

export default AdventurePlacePanel;
