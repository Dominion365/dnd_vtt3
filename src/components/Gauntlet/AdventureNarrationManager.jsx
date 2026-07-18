import { useEffect, useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import {
  buildDemoVillageCharacterPrompt,
  DEMO_VILLAGE_PLACES,
  findDemoVillagePlaceAtMapPoint
} from '../../data/adventure/demoVillageAdventure';

const getCharacterMapPoint = (character, gridConfiguration = {}) => {
  const mapGridSize = gridConfiguration.mapGridSize ||
    (gridConfiguration.mapPixelWidth && gridConfiguration.gridColumns
      ? gridConfiguration.mapPixelWidth / gridConfiguration.gridColumns
      : 80);

  return {
    x: (character.gridX + 0.5) * mapGridSize,
    y: (character.gridY + 0.5) * mapGridSize
  };
};

const AdventureNarrationManager = () => {
  const { state, updateAdventureState } = useGame();
  const adventureState = state.adventureState || {};
  const exploration = adventureState.exploration || {};
  const activeCharacterId = exploration.currentCharacterId;

  const playerTokens = useMemo(
    () => (state.characters || []).filter(character => character?.isPlayer && character.id),
    [state.characters]
  );

  const tokenPositionSignature = playerTokens
    .map(character => `${character.id}:${character.gridX}:${character.gridY}`)
    .join('|');

  useEffect(() => {
    if (!state.adventureModeActive || adventureState.step !== 'active') return;
    if (!playerTokens.length) return;

    if (!activeCharacterId) {
      updateAdventureState({
        exploration: {
          ...exploration,
          partyOrder: exploration.partyOrder?.length
            ? exploration.partyOrder
            : playerTokens.map(character => character.id),
          currentCharacterId: playerTokens[0].id
        }
      });
      return;
    }

    const places = adventureState.places?.length ? adventureState.places : DEMO_VILLAGE_PLACES;
    const discoveries = adventureState.characterDiscoveries || {};
    const privatePrompts = adventureState.privatePrompts || {};
    let nextDiscoveries = discoveries;
    let nextPrivatePrompts = privatePrompts;
    let addedPrompt = false;

    playerTokens.forEach(token => {
      if (token.gridX === undefined || token.gridY === undefined) return;

      const mapPoint = getCharacterMapPoint(token, state.gridConfiguration || {});
      const place = findDemoVillagePlaceAtMapPoint(mapPoint.x, mapPoint.y, places);
      if (!place) return;

      const discoveryKey = `${token.id}:${place.id}`;
      if (nextDiscoveries[discoveryKey]) return;

      const prompt = buildDemoVillageCharacterPrompt(token, place, 'arrival');
      const existingPrompts = nextPrivatePrompts[token.id] || [];

      nextDiscoveries = {
        ...nextDiscoveries,
        [discoveryKey]: {
          placeId: place.id,
          discoveredAt: Date.now()
        }
      };
      nextPrivatePrompts = {
        ...nextPrivatePrompts,
        [token.id]: [prompt, ...existingPrompts].slice(0, 3)
      };
      addedPrompt = true;
    });

    if (!addedPrompt) return;

    updateAdventureState({
      characterDiscoveries: {
        ...nextDiscoveries
      },
      privatePrompts: {
        ...nextPrivatePrompts
      }
    });
  }, [
    state.adventureModeActive,
    adventureState.step,
    adventureState.places,
    adventureState.characterDiscoveries,
    adventureState.privatePrompts,
    activeCharacterId,
    exploration,
    playerTokens,
    tokenPositionSignature,
    state.gridConfiguration,
    updateAdventureState
  ]);

  return null;
};

export default AdventureNarrationManager;
