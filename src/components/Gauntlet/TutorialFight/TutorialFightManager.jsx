/**
 * TutorialFightManager.jsx
 * Main orchestrator for the Gauntlet Tutorial Fight
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useGame } from '../../../context/GameContext';
import { useNotifications } from '../../../context/NotificationContext';
import TutorialOverlay, { ContextualTip } from './TutorialOverlay';
import { GroundItemsLayer } from './GroundItemToken';
import {
  TUTORIAL_ENCOUNTER,
  TUTORIAL_STEPS,
  generatePlayerSpawns,
  generateItemSpawns,
  generateEnemySpawns,
  generateAllSpawns,
  loadTutorialMapData
} from './TutorialEncounterData';
import { getHudTutorialStepsForCharacter } from './HudTutorialSteps';
import { getMonster } from '../../../utils/monsterDataLoader';
import { parse5eToolsMonster, generateAIProfile, createEntityInstance } from '../../../utils/monsterDataParser';
import { getTokenImagePath } from '../../../utils/monsterImageUtils';
import { getRenderedGridMetrics } from '../../GameBoard/GameBoardInputHelpers';


import VictoryDefeatOverlay, { checkAllPlayersIncapacitated, checkAllEnemiesDefeated } from './VictoryDefeatOverlay';
import BattleIntroOverlay from './BattleIntroOverlay';
import InitiativeRollOverlay from './InitiativeRollOverlay';
import InitiativeResultsOverlay from './InitiativeResultsOverlay';
import AnnouncerOverlay from '../AnnouncerOverlay';
import './TutorialFight.css';

const TutorialFightManager = ({
  selectedCharacters,
  onComplete,
  onSkip
}) => {
  const { state, dispatch, updateSettings } = useGame();
  const { addNotification } = useNotifications();

  // Tutorial state
  const [phase, setPhase] = useState('setup'); // setup, tutorial, combat, victory, defeat
  const [tutorialStep, setTutorialStep] = useState(0);
  const [groundItems, setGroundItems] = useState([]);
  const [showTutorialOverlay, setShowTutorialOverlay] = useState(true);
  const [contextualTip, setContextualTip] = useState(null);
  const [contextualTipData, setContextualTipData] = useState({}); // Extra data for tips (characterName, favorRoll)
  const [announcerMsg, setAnnouncerMsg] = useState(null);
  const [shownTips, setShownTips] = useState(new Set());
  const [combatStarted, setCombatStarted] = useState(false);
  const [enemiesDefeatedCount, setEnemiesDefeatedCount] = useState(0);
  const [itemsAtPlayerPositions, setItemsAtPlayerPositions] = useState({}); // { playerId: [items] }
  const [pickingUpItemId, setPickingUpItemId] = useState(null); // Currently being picked up
  const [showBattleIntro, setShowBattleIntro] = useState(false); // Battle intro overlay
  const [spawnedEnemiesData, setSpawnedEnemiesData] = useState([]); // Store enemy data for intro overlay
  const [showInitiativeRoll, setShowInitiativeRoll] = useState(false); // Initiative roll overlay
  const [showInitiativeResults, setShowInitiativeResults] = useState(false); // Initiative results overlay
  const [initiativeOrder, setInitiativeOrder] = useState([]); // Sorted initiative order
  const [playersData, setPlayersData] = useState([]); // Player data for initiative
  const setupCompleteRef = React.useRef(false); // Prevent duplicate setup in Strict Mode
  const hudTutorialCombatStartedRef = React.useRef(false);

  // Setup the tutorial fight on mount
  useEffect(() => {
    // Guard against running setup multiple times (React Strict Mode runs effects twice)
    if (setupCompleteRef.current) {
      return;
    }
    setupCompleteRef.current = true;

    setupTutorialFight();

    // Expose skip handler globally for Menu access
    window.gauntletTutorialSkipHandler = handleSkipTutorial;
    window.gauntletTutorialActive = true;

    return () => {
      // Cleanup on unmount
      delete window.gauntletTutorialSkipHandler;
      delete window.gauntletTutorialActive;
    };
  }, []);

  const setupTutorialFight = async () => {
    // A browser restart restores the live session snapshot. Clear the previous
    // encounter before spawning this tutorial's party and pickups.
    dispatch({ type: 'CLEAR_GAUNTLET_ENCOUNTER' });

    // 1. Load map data first to get spawn zones
    const mapData = await loadTutorialMapData();

    // 2. Set the arena map
    dispatch({
      type: 'SET_MAP',
      payload: {
        mapPath: TUTORIAL_ENCOUNTER.mapPath,
        isVideo: TUTORIAL_ENCOUNTER.isVideo,
        gridSize: TUTORIAL_ENCOUNTER.gridSize
      }
    });

    // 3. CRITICAL: Load the map data (walls, dimensions) to properly configure the grid
    // This ensures grid offsets and dimensions match the spawn zone coordinates
    if (mapData) {
      // Build dimensions object from map data for grid configuration
      const dimensions = {
        width: mapData.width || 1920,
        height: mapData.height || 1080,
        gridSize: mapData.grid?.size || TUTORIAL_ENCOUNTER.gridSize,
        background: mapData.background || { offsetX: 0, offsetY: 0 }
      };

      dispatch({
        type: 'LOAD_CUSTOM_JSON_WALLS',
        payload: {
          walls: mapData.walls || [],
          doors: mapData.doors || [],
          dimensions: dimensions
        }
      });
    }

    // 3. Prepare characters with hudPosition for zone-based spawning
    const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
    const charactersWithHudPosition = [];

    corners.forEach((corner) => {
      const charData = selectedCharacters[corner];
      if (charData && charData.baseHero) {
        charactersWithHudPosition.push({
          ...charData,
          hudPosition: corner
        });
      }
    });

    // 4. Generate player spawn positions using map zones
    const playerSpawns = await generatePlayerSpawns(charactersWithHudPosition);
    const playerPositions = [];
    const spawnedCharacterIds = new Set(); // Track spawned IDs to prevent duplicates

    // 5. Spawn player characters at generated positions (with duplicate prevention)
    playerSpawns.forEach((spawn) => {
      const charData = spawn.character;
      // Only spawn if character exists, has baseHero, and hasn't been spawned yet
      if (charData && charData.baseHero && !spawnedCharacterIds.has(charData.id)) {
        spawnedCharacterIds.add(charData.id);
        // Get the portrait path for the token - prioritize token image, then portrait
        const tokenPortraitPath = charData.baseHero.images?.token
          || charData.baseHero.portraitPath
          || charData.portrait
          || `/assets/characterportraits/${charData.id}.png`;

        // Extract AC from various possible formats in coop heroes
        const heroAC = charData.baseHero.ac
          ?? charData.baseHero.armorClass?.value
          ?? charData.baseHero.armorClass
          ?? 10;

        const token = {
          ...charData.baseHero,
          id: charData.id,
          name: charData.name,
          gridX: spawn.x,
          gridY: spawn.y,
          isPlayer: true,
          hp: charData.baseHero.hitPoints?.current || charData.baseHero.hp,
          maxHp: charData.baseHero.hitPoints?.max || charData.baseHero.maxHp,
          // Explicitly set AC for combat compatibility (WeaponSystem checks target.ac)
          ac: heroAC,
          hudCorner: spawn.corner.replace(/([A-Z])/g, '-$1').toLowerCase(),
          portraitPath: tokenPortraitPath,
          themeColor: charData.baseHero.themeColor || charData.themeColor || '#4A90E2'
        };

        dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });
        playerPositions.push({ x: spawn.x, y: spawn.y, id: charData.id });
      }
    });

    // 6. Generate enemy spawns using map zones (but don't add them yet - wait for tutorial steps)
    const enemySpawns = await generateEnemySpawns(playerPositions);

    // Store for later spawning
    window.tutorialEnemySpawns = enemySpawns;

    // 7. Generate and spawn items on the ground using map zones
    // Items are rendered by GroundItemsLayer component (React-based)
    // Do NOT also add to state.floorItems to avoid duplicate rendering
    const itemSpawns = await generateItemSpawns(playerPositions, enemySpawns);
    setGroundItems(itemSpawns);

    // 5. Enable player HUDs
    updateSettings({
      showPlayerHUDs: true,
      fogOfWarEnabled: true, // Enable fog for arena visibility
      gauntletArenaMode: true // Special mode for dim visibility
    });

    // 6. Start tutorial phase
    setPhase('tutorial');
    setTutorialStep(0);
  };

  const getSelectedTutorialPlayers = useCallback(() => {
    const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

    return corners.reduce((players, corner) => {
      const charData = selectedCharacters[corner];
      if (!charData?.baseHero) return players;

      players.push({
        id: charData.id,
        name: charData.name,
        corner,
        totalSteps: getHudTutorialStepsForCharacter(charData.baseHero).length
      });
      return players;
    }, []);
  }, [selectedCharacters]);

  const startPlayerHudTutorial = useCallback(() => {
    const players = getSelectedTutorialPlayers();

    if (players.length === 0) {
      startCombat();
      return;
    }

    const playersById = players.reduce((acc, player) => {
      acc[player.id] = {
        characterId: player.id,
        name: player.name,
        corner: player.corner,
        stepIndex: 0,
        completed: false,
        totalSteps: player.totalSteps
      };
      return acc;
    }, {});

    dispatch({
      type: 'UPDATE_GAUNTLET_STATE',
      payload: {
        hudTutorial: {
          active: true,
          startedAt: Date.now(),
          playerIds: players.map((player) => player.id),
          players: playersById
        }
      }
    });

    setShowTutorialOverlay(false);
  }, [dispatch, getSelectedTutorialPlayers]);

  // Handle tutorial step advancement
  const handleNextStep = useCallback(() => {
    const nextStep = tutorialStep + 1;

    if (TUTORIAL_STEPS[tutorialStep]?.id === 'skip-option') {
      startPlayerHudTutorial();
      return;
    }

    if (nextStep >= TUTORIAL_STEPS.length) {
      // Tutorial complete, start combat
      startCombat();
    } else {
      setTutorialStep(nextStep);

      const currentStepData = TUTORIAL_STEPS[nextStep];

      // Check if we're at the "begin" step (last cinematic before combat)
      if (currentStepData?.id === 'begin') {
        // Spawn enemies now
        spawnEnemies();
      }

      // Handle initiative rolling step
      if (currentStepData?.id === 'initiative-roll') {
        // Start combat but don't spawn enemies yet
        dispatch({ type: 'START_COMBAT' });
      }
    }
  }, [tutorialStep, dispatch, startPlayerHudTutorial]);

  // Spawn enemies for combat using proper monster data loading
  // Returns the array of spawned enemies for immediate use
  const spawnEnemies = async () => {
    const enemySpawns = window.tutorialEnemySpawns || [];
    const modifiers = TUTORIAL_ENCOUNTER.enemies.modifiers;
    const spawnedEnemies = []; // Collect enemies for immediate return

    for (const spawn of enemySpawns) {
      try {
        // Load monster data using the proper loader (searches MM, MPMM, etc.)
        const monsterData = await getMonster(spawn.type, ['MM', 'MPMM', 'XMM', 'XPHB']);

        if (monsterData) {

          // Parse the 5e tools monster data into game format
          const template = parse5eToolsMonster(monsterData);

          // Apply tutorial modifiers (easier enemies)
          const modifiedHP = Math.floor(template.hp.average * modifiers.hpMultiplier);
          const modifiedAC = template.ac.value + modifiers.acModifier;

          // Get token image path - use source from parsed template (e.g., 'MM')
          const imagePath = getTokenImagePath(template.name, template.source);
          const finalImagePath = imagePath || `/assets/monsters/images/MM/tokens/${template.name}.webp`;

          const aiProfile = generateAIProfile(template);

          const enemy = {
            ...createEntityInstance(spawn.id, template),
            name: template.name,
            ac: modifiedAC,
            isPlayer: false,
            isTutorialEnemy: true,
            portraitPath: finalImagePath,
            cr: template.cr,
            // Ensure actions are copied
            actions: template.actions || [],
            speed: template.speed || { walk: 30 },
            senses: template.senses || { passive: 10 },
            // Set stats from modifiers
            currentHP: modifiedHP,
            maxHP: modifiedHP,
            // IMPORTANT: Add gridX/gridY for token rendering
            gridX: spawn.gridX,
            gridY: spawn.gridY,
            position: { x: spawn.gridX, y: spawn.gridY }, // Keep for compatibility
            // Also add hp for compatibility with token HP tracking
            hp: modifiedHP,
            maxHp: modifiedHP
          };

          dispatch({ type: 'ADD_ENEMY', payload: enemy });
          spawnedEnemies.push(enemy);

        } else {
          // Fallback: create basic enemy with minimal stats
          const fallbackEnemy = createFallbackEnemy(spawn);
          dispatch({ type: 'ADD_ENEMY', payload: fallbackEnemy });
          spawnedEnemies.push(fallbackEnemy);
        }
      } catch (error) {
        const fallbackEnemy = createFallbackEnemy(spawn);
        dispatch({ type: 'ADD_ENEMY', payload: fallbackEnemy });
        spawnedEnemies.push(fallbackEnemy);
      }
    }

    // Update state with all spawned enemies at once
    setSpawnedEnemiesData(spawnedEnemies);

    return spawnedEnemies; // Return for immediate use
  };

  // Create a fallback enemy when monster data cannot be loaded
  const createFallbackEnemy = (spawn) => {
    const modifiers = TUTORIAL_ENCOUNTER.enemies.modifiers;

    // Basic stats for Goblin/Giant Rat-type creatures with proper action format for AI
    const baseStats = {
      Goblin: {
        hp: 7, ac: 15, speed: 30, toHit: 4, damage: '1d6+2', damageType: 'slashing',
        actionName: 'Scimitar',
        actionEntry: '{@atk mw} {@hit 4} to hit, reach 5 ft., one target. {@h}5 ({@damage 1d6 + 2}) slashing damage.'
      },
      'Giant Rat': {
        hp: 7, ac: 12, speed: 30, toHit: 4, damage: '1d4+2', damageType: 'piercing',
        actionName: 'Bite',
        actionEntry: '{@atk mw} {@hit 4} to hit, reach 5 ft., one target. {@h}4 ({@damage 1d4 + 2}) piercing damage.'
      }
    };

    const stats = baseStats[spawn.type] || baseStats.Goblin;

    // Generate image path for fallback - use MM as default source
    const fallbackImage = `/assets/monsters/images/MM/tokens/${spawn.type}.webp`;

    return {
      id: spawn.id,
      name: spawn.type,
      hp: Math.floor(stats.hp * modifiers.hpMultiplier),
      maxHp: Math.floor(stats.hp * modifiers.hpMultiplier),
      ac: stats.ac + modifiers.acModifier,
      gridX: spawn.gridX,
      gridY: spawn.gridY,
      isPlayer: false,
      isTutorialEnemy: true,
      portraitPath: fallbackImage,
      speed: { walk: stats.speed },
      // Action format compatible with AI controller (has both entries and legacy format)
      actions: [{
        name: stats.actionName,
        type: 'melee',
        toHit: stats.toHit,
        damage: stats.damage,
        damageType: stats.damageType,
        reach: 5,
        // Include entries array in 5e tools format for AI parsing
        entries: [
          `{@atk mw} {@hit ${stats.toHit}} to hit, reach 5 ft., one target. {@h}${stats.damage} ${stats.damageType} damage.`
        ]
      }],
      // Include abilities for attack modifier calculations
      abilities: {
        str: 10, dex: 15, con: 10, int: 2, wis: 10, cha: 4
      },
      role: 'minion',
      aiType: 'aggressive_melee'
    };
  };

  // Start actual combat
  const startCombat = () => {
    setPhase('combat');
    setShowTutorialOverlay(false);
    setCombatStarted(true);

    // Prepare players data for initiative overlays
    const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
    const playersForInit = [];

    corners.forEach((corner) => {
      const charData = selectedCharacters[corner];
      if (charData && charData.baseHero) {
        playersForInit.push({
          id: charData.id,
          name: charData.name,
          character: charData.baseHero,
          hudCorner: corner,
          hudSettings: {
            diceMode: charData.diceMode || charData.baseHero.settings?.dice?.diceMode || 'auto',
            colorTint: charData.themeColor || charData.baseHero.themeColor || '#9b59b6',
            diceColor: charData.diceColor || '#9b59b6',
            diceScale: charData.diceScale || 6
          }
        });
      }
    });

    setPlayersData(playersForInit);

    // Always show battle intro overlay - enemies were already spawned in the 'begin' step
    // The spawnedEnemiesData state will be used by the overlay
    setShowBattleIntro(true);

    // Add to chat
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'Announcer',
        text: 'The Culling has begun! Survive or die!',
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  useEffect(() => {
    const hudTutorial = state.gauntletState?.hudTutorial;
    if (phase !== 'tutorial' || !hudTutorial?.active || hudTutorialCombatStartedRef.current) return;

    const playerIds = hudTutorial.playerIds || [];
    if (playerIds.length === 0) return;

    const allPlayersReady = playerIds.every((playerId) => hudTutorial.players?.[playerId]?.completed);
    if (!allPlayersReady) return;

    hudTutorialCombatStartedRef.current = true;

    const beginFight = async () => {
      dispatch({
        type: 'UPDATE_GAUNTLET_STATE',
        payload: {
          hudTutorial: {
            ...hudTutorial,
            active: false,
            completedAt: Date.now()
          }
        }
      });

      await spawnEnemies();
      startCombat();
    };

    beginFight();
  }, [state.gauntletState?.hudTutorial, phase, dispatch]);

  // Handle battle intro complete - transition to initiative roll
  const handleBattleIntroComplete = useCallback(() => {
    setShowBattleIntro(false);
    setShowInitiativeRoll(true);
  }, []);

  // Handle initiative rolls complete - show results overlay
  const handleInitiativeRollsComplete = useCallback((sortedResults) => {
    setShowInitiativeRoll(false);
    setInitiativeOrder(sortedResults);
    setShowInitiativeResults(true);
  }, []);

  // Handle initiative results complete - set turn order and start combat
  const handleInitiativeResultsComplete = useCallback((finalOrder) => {
    setShowInitiativeResults(false);

    // Initialize combat stats tracking for victory screen
    const playerCharacters = (state.characters || []).filter(c => c.isPlayer);
    const enemies = state.enemies || [];
    dispatch({
      type: 'INIT_COMBAT_STATS',
      payload: {
        characters: playerCharacters,
        enemies: enemies
      }
    });

    // Set the turn order in game state - include hp, maxHp, themeColor for initiative tracker display
    const turnOrder = finalOrder.map((entry, index) => {
      // Find the full entity data from characters or enemies
      const fullEntity = state.characters?.find(c => c.id === entry.id)
        || state.enemies?.find(e => e.id === entry.id)
        || entry;

      return {
        id: entry.id,
        name: entry.name,
        initiative: entry.total,
        isPlayer: entry.isPlayer,
        order: index,
        portraitPath: entry.portraitPath || fullEntity?.portraitPath,
        // Include HP data for initiative tracker display
        hp: fullEntity?.hp ?? fullEntity?.hitPoints?.current ?? entry.hp ?? 10,
        maxHp: fullEntity?.maxHp ?? fullEntity?.hitPoints?.max ?? entry.maxHp ?? 10,
        // Include theme color for styling
        themeColor: fullEntity?.themeColor || entry.themeColor || '#4A90E2',
        // Include role for display
        role: fullEntity?.role || entry.role,
        // Include hudCorner for orientation
        hudCorner: fullEntity?.hudCorner || entry.hudCorner
      };
    });

    dispatch({
      type: 'SET_TURN_ORDER',
      payload: turnOrder
    });

    // Set the first combatant as active
    if (turnOrder.length > 0) {
      dispatch({
        type: 'SET_CURRENT_TURN',
        payload: {
          characterId: turnOrder[0].id,
          turnIndex: 0
        }
      });

      // Show turn notification for first turn
      dispatch({
        type: 'SHOW_TURN_NOTIFICATION',
        payload: {
          characterId: turnOrder[0].id,
          characterName: turnOrder[0].name,
          isPlayer: turnOrder[0].isPlayer
        }
      });
    }

    // Add to chat
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        text: `Initiative order determined. ${turnOrder[0]?.name || 'First combatant'} goes first!`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  }, [dispatch]);

  // Handle skip tutorial
  const handleSkipTutorial = useCallback(() => {
    // Give players 30 GP each
    state.playerCharacters?.forEach?.(pc => {
      const currentGold = pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0;
      dispatch({
        type: 'UPDATE_PC_CURRENCY',
        payload: {
          characterId: pc.id,
          currencyType: 'gold',
          value: currentGold + TUTORIAL_ENCOUNTER.rewards.skip
        }
      });
    });

    // Also update via Map if playerCharacters is a Map
    if (state.playerCharacters instanceof Map) {
      state.playerCharacters.forEach(pc => {
        const currentGold = pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0;
        dispatch({
          type: 'UPDATE_PC_CURRENCY',
          payload: {
            characterId: pc.id,
            currencyType: 'gold',
            value: currentGold + TUTORIAL_ENCOUNTER.rewards.skip
          }
        });
      });
    }

    // Clear any spawned enemies
    state.enemies?.forEach?.(enemy => {
      if (enemy.isTutorialEnemy) {
        dispatch({ type: 'REMOVE_CHARACTER', payload: enemy.id });
      }
    });

    // Notify
    addNotification?.({
      type: 'info',
      message: `Tutorial skipped. Each player received ${TUTORIAL_ENCOUNTER.rewards.skip} GP.`
    });

    // Complete - use onComplete to ensure proper navigation to hub
    onComplete?.();
  }, [state.playerCharacters, state.enemies, dispatch, addNotification, onComplete]);

  // Handle item pickup
  const handleItemPickup = useCallback((item, playerId) => {
    // Find the player who picked up the item - check both playerCharacters and characters
    let player = null;
    let characterFromArray = null;

    // First check playerCharacters Map
    if (state.playerCharacters instanceof Map) {
      player = state.playerCharacters.get(playerId);
    } else if (Array.isArray(state.playerCharacters)) {
      player = state.playerCharacters.find(p => p.id === playerId);
    }

    // Also check state.characters array (where tokens are stored in gauntlet mode)
    if (state.characters) {
      characterFromArray = state.characters.find(c => c.id === playerId && c.isPlayer);
    }

    // If no specific player found by ID, use the first one
    if (!player && state.playerCharacters) {
      if (state.playerCharacters instanceof Map) {
        player = state.playerCharacters.values().next().value;
      } else if (Array.isArray(state.playerCharacters)) {
        player = state.playerCharacters[0];
      }
    }

    // Get character from state.characters if not found yet
    if (!characterFromArray && state.characters && player) {
      characterFromArray = state.characters.find(c => c.id === player.id && c.isPlayer);
    }

    const targetId = player?.id || characterFromArray?.id;
    const targetName = player?.name || characterFromArray?.name || 'Character';

    if (targetId) {
      const newItem = {
        ...item,
        id: `tutorial-${item.id}-${Date.now()}`,
        equipped: false,
        isTutorialItem: true // Mark as tutorial item (removed after)
      };

      // Add item to playerCharacters Map inventory
      dispatch({
        type: 'ADD_INVENTORY_ITEM',
        payload: {
          characterId: targetId,
          item: newItem
        }
      });

      // ALSO update state.characters array (where HUD reads inventory from in gauntlet mode)
      dispatch({
        type: 'UPDATE_CHARACTER_INVENTORY',
        payload: {
          characterId: targetId,
          item: newItem
        }
      });

      // Chat notification
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: targetName,
          text: `picked up ${item.name}`,
          type: 'action',
          timestamp: Date.now()
        }
      });

      // Remove from ground items (local state only - items are rendered by GroundItemsLayer)
      setGroundItems(prev => prev.filter(i => i.id !== item.id));
    }
  }, [state.playerCharacters, state.characters, dispatch]);

  // Monitor combat state for victory/defeat
  useEffect(() => {
    if (phase !== 'combat' || !combatStarted) return;

    // Check for victory - all enemies defeated
    // Note: Enemies use currentHP (from entity instance) or hp (from token updates)
    const enemies = state.enemies || [];
    const tutorialEnemies = enemies.filter(e => e.isTutorialEnemy);
    const aliveEnemies = tutorialEnemies.filter(e => {
      const hp = e.hp ?? e.currentHP ?? 0;
      return hp > 0;
    });
    const defeatedCount = tutorialEnemies.filter(e => {
      const hp = e.hp ?? e.currentHP ?? 0;
      return hp <= 0;
    }).length;

    // Update defeated count for stats
    if (defeatedCount !== enemiesDefeatedCount) {
      setEnemiesDefeatedCount(defeatedCount);
    }

    if (tutorialEnemies.length > 0 && aliveEnemies.length === 0) {
      // Victory!
      handleVictory();
      return;
    }

    // Check for defeat - all players incapacitated
    // Check BOTH state.characters (tokens with updated HP) AND state.playerCharacters (base data)
    // In Gauntlet mode, HP is updated on tokens in state.characters
    const playerTokens = (state.characters || []).filter(c => c.isPlayer);
    const allPlayersDown = playerTokens.length > 0 && playerTokens.every(p => {
      const hp = p.hp ?? p.hitPoints?.current ?? 0;
      return hp <= 0;
    });

    if (allPlayersDown) {
      handleDefeat();
      return;
    }

    // Fallback check on playerCharacters Map
    if (checkAllPlayersIncapacitated(state.playerCharacters)) {
      handleDefeat();
    }
  }, [state.enemies, state.playerCharacters, state.characters, phase, combatStarted, enemiesDefeatedCount]);

  // Track if AI turn is currently executing to prevent double-execution
  const aiTurnExecutingRef = React.useRef(false);

  // Keep a ref to always have latest state for AI execution
  const stateRef = React.useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Track the enemy ID whose turn is currently executing to prevent re-triggers
  const currentExecutingEnemyRef = React.useRef(null);

  // Monitor turn order and trigger enemy AI when it's an enemy's turn
  useEffect(() => {
    if (phase !== 'combat' || !combatStarted) return;
    if (!state.turnOrder || state.turnOrder.length === 0) return;
    if (state.currentTurnIndex === undefined || state.currentTurnIndex === null) return;

    const currentTurn = state.turnOrder[state.currentTurnIndex];
    if (!currentTurn) return;

    // Check if it's an enemy's turn (not a player)
    if (!currentTurn.isPlayer) {
      // Prevent double execution - check both the general flag AND specific enemy
      if (aiTurnExecutingRef.current) {
        return;
      }

      // Also check if we're already executing for THIS specific enemy
      if (currentExecutingEnemyRef.current === currentTurn.id) {
        return;
      }

      // Find the enemy in state
      const enemy = state.enemies?.find(e => e.id === currentTurn.id);

      // Check HP using both possible field names
      const enemyHp = enemy?.hp ?? enemy?.currentHP ?? 0;
      if (enemy && enemyHp > 0) {
        // Mark AI as executing with both flags
        aiTurnExecutingRef.current = true;
        currentExecutingEnemyRef.current = currentTurn.id;

        // Trigger AI turn with delay for visual feedback
        const executeAI = async () => {
          // Get fresh state from ref to avoid stale closure issues
          const freshState = stateRef.current;

          try {
            // Dynamically import the AI controller
            const { executeNewAITurn } = await import('../../../systems/ai/NewAIController');
            await executeNewAITurn(enemy, freshState, dispatch);
          } catch (error) {
            // Error executing AI turn
          }

          // Small delay before advancing turn for visual clarity
          setTimeout(() => {
            aiTurnExecutingRef.current = false;
            currentExecutingEnemyRef.current = null;
            dispatch({ type: 'ADVANCE_TURN' });
          }, 500);
        };

        // Start AI execution after a delay
        const timer = setTimeout(executeAI, 1000);

        // IMPORTANT: Don't reset the ref in cleanup - only clear the timer
        // The ref should only be reset when the turn actually completes
        return () => {
          clearTimeout(timer);
          // Only reset if the timer was cancelled before execution started
          if (currentExecutingEnemyRef.current === currentTurn.id && !aiTurnExecutingRef.current) {
            currentExecutingEnemyRef.current = null;
          }
        };
      } else {
        // Enemy dead or missing, skip turn
        const timer = setTimeout(() => {
          dispatch({ type: 'ADVANCE_TURN' });
        }, 500);
        return () => clearTimeout(timer);
      }
    }
  }, [state.currentTurnIndex, state.turnOrder, phase, combatStarted, state.enemies, dispatch]);

  // Handle victory
  const handleVictory = () => {
    setPhase('victory');

    // Give completion reward (50 GP)
    if (state.playerCharacters instanceof Map) {
      state.playerCharacters.forEach(pc => {
        const currentGold = pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0;
        dispatch({
          type: 'UPDATE_PC_CURRENCY',
          payload: {
            characterId: pc.id,
            currencyType: 'gold',
            value: currentGold + TUTORIAL_ENCOUNTER.rewards.complete
          }
        });
      });
    }

    // Remove tutorial items from inventory (they don't carry over)
    if (state.playerCharacters instanceof Map) {
      state.playerCharacters.forEach(pc => {
        const tutorialItems = pc.inventory?.items?.filter(i => i.isTutorialItem) || [];
        tutorialItems.forEach(item => {
          dispatch({
            type: 'REMOVE_INVENTORY_ITEM',
            payload: {
              characterId: pc.id,
              itemId: item.id
            }
          });
        });
      });
    }

    // Add notification
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        text: `Tutorial complete! Each player earned ${TUTORIAL_ENCOUNTER.rewards.complete} GP.`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };

  // Handle defeat
  const handleDefeat = () => {
    setPhase('defeat');

    // Add defeat notification
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        text: 'All gladiators have fallen. The arena claims its toll.',
        type: 'system',
        timestamp: Date.now()
      }
    });

    // Clear tutorial enemies
    const enemies = state.enemies || [];
    enemies.forEach(enemy => {
      if (enemy.isTutorialEnemy) {
        dispatch({ type: 'REMOVE_CHARACTER', payload: enemy.id });
      }
    });
  };

  // Handle continue from victory/defeat overlay
  const handleVictoryContinue = () => {
    onComplete?.();
  };

  const handleDefeatContinue = () => {
    // On defeat, return to menu or restart
    onSkip?.();
  };

  // Show contextual tips during combat
  useEffect(() => {
    if (phase !== 'combat') return;

    // Check for first damage taken
    if (state.playerCharacters instanceof Map) {
      state.playerCharacters.forEach(pc => {
        const currentHp = pc.hp || pc.hitPoints?.current;
        const maxHp = pc.maxHp || pc.hitPoints?.max;

        if (currentHp < maxHp && !shownTips.has('firstDamage')) {
          setContextualTip('firstDamage');
          setShownTips(prev => new Set([...prev, 'firstDamage']));
        }

        if (currentHp <= maxHp * 0.3 && !shownTips.has('lowHealth')) {
          setContextualTip('lowHealth');
          setShownTips(prev => new Set([...prev, 'lowHealth']));
        }
      });
    }
  }, [state.playerCharacters, phase, shownTips]);

  // Monitor for first kill - track who got first blood and roll favor
  useEffect(() => {
    if (phase !== 'combat') return;

    const enemies = state.enemies || [];
    const deadEnemies = enemies.filter(e => e.isTutorialEnemy && e.hp <= 0);

    if (deadEnemies.length > 0 && !shownTips.has('firstKill')) {
      // Roll 1d4 for crowd favor
      const favorRoll = Math.floor(Math.random() * 4) + 1;

      // Try to find who got the kill from the current turn (most likely the killer)
      let killerName = 'A gladiator';
      const currentTurn = state.turnOrder?.[state.currentTurnIndex];
      if (currentTurn?.isPlayer) {
        killerName = currentTurn.name;
      } else {
        // Check last player who acted (previous turn)
        const prevIndex = state.currentTurnIndex > 0 ? state.currentTurnIndex - 1 : state.turnOrder?.length - 1;
        const prevTurn = state.turnOrder?.[prevIndex];
        if (prevTurn?.isPlayer) {
          killerName = prevTurn.name;
        }
      }

      // Set tip data with character name and favor roll
      setContextualTipData({
        characterName: killerName,
        favorRoll: favorRoll
      });
      setContextualTip('firstKill');
      setShownTips(prev => new Set([...prev, 'firstKill']));

      // Log the favor gain
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'Crowd',
          text: `${killerName} draws FIRST BLOOD! +${favorRoll} Crowd Favor!`,
          type: 'system',
          timestamp: Date.now()
        }
      });
    }
  }, [state.enemies, phase, shownTips, state.turnOrder, state.currentTurnIndex, dispatch]);

  // Get player positions for item pickup detection
  const getPlayerPositions = () => {
    const positions = [];
    if (state.characters) {
      state.characters.forEach(char => {
        if (char.isPlayer) {
          positions.push({
            id: char.id,
            gridX: char.gridX,
            gridY: char.gridY
          });
        }
      });
    }
    return positions;
  };

  // Handle items at player positions callback
  // Use a ref to track last state and avoid unnecessary dispatches
  const lastItemsAtPositionRef = React.useRef('{}');

  const handleItemsAtPosition = useCallback((itemsByPlayer) => {
    // Check if anything actually changed
    const newState = JSON.stringify(itemsByPlayer);
    if (newState === lastItemsAtPositionRef.current) {
      return; // No change, skip update
    }
    lastItemsAtPositionRef.current = newState;

    setItemsAtPlayerPositions(itemsByPlayer);

    // Update gauntlet state so HUD can access items at player positions
    dispatch({
      type: 'UPDATE_GAUNTLET_STATE',
      payload: {
        itemsAtPlayerPositions: itemsByPlayer
      }
    });
  }, [dispatch]);

  // Handle pickup action from HUD
  const handlePickupAction = useCallback((itemId, playerId) => {
    const items = itemsAtPlayerPositions[playerId] || [];
    const item = items.find(i => i.id === itemId);

    if (item) {
      // Start pickup animation
      setPickingUpItemId(itemId);

      // Add to player inventory after animation
      setTimeout(() => {
        handleItemPickup(item, playerId);
        setPickingUpItemId(null);

        // Update items at positions (remove the picked up item)
        setItemsAtPlayerPositions(prev => {
          const newItems = { ...prev };
          if (newItems[playerId]) {
            newItems[playerId] = newItems[playerId].filter(i => i.id !== itemId);
            if (newItems[playerId].length === 0) {
              delete newItems[playerId];
            }
          }
          // Update gauntlet state
          dispatch({
            type: 'UPDATE_GAUNTLET_STATE',
            payload: {
              itemsAtPlayerPositions: newItems
            }
          });
          return newItems;
        });
      }, 300);
    }
  }, [itemsAtPlayerPositions, handleItemPickup, dispatch]);

  // Expose pickup handler globally for HUD access
  useEffect(() => {
    window.gauntletPickupItem = handlePickupAction;
    return () => {
      delete window.gauntletPickupItem;
    };
  }, [handlePickupAction]);

  // Handle item picked up callback from GroundItemsLayer
  const handleItemPickedUp = useCallback((item) => {
    // Item has been removed from ground, update local state
    setGroundItems(prev => prev.filter(i => i.id !== item.id));
  }, []);

  // Use the same scaled grid metrics as the canvas. The map data uses native
  // 1920x1080 cells, while the in-app board can be rendered at a smaller size.
  const { gridSize, gridOffsetX, gridOffsetY } = getRenderedGridMetrics(state);

  return (
    <div className={`tutorial-fight-container ${phase === 'combat' ? 'tutorial-fight-active' : ''}`}>
      {/* Ground Items Layer */}
      <GroundItemsLayer
        items={groundItems}
        gridSize={gridSize}
        gridOffsetX={gridOffsetX}
        gridOffsetY={gridOffsetY}
        panOffsetX={state.panOffsetX || 0}
        panOffsetY={state.panOffsetY || 0}
        zoomScale={state.zoomScale || 1}
        battlemapRotation={state.battlemapRotation || 0}
        playerPositions={getPlayerPositions()}
        onItemsAtPosition={handleItemsAtPosition}
        onItemPickedUp={handleItemPickedUp}
        pickingUpItemId={pickingUpItemId}
        visibleCells={state.visibleCells}
      />

      {/* Tutorial Overlay */}
      {showTutorialOverlay && phase === 'tutorial' && (
        <TutorialOverlay
          currentStep={tutorialStep}
          onNextStep={handleNextStep}
          onSkipTutorial={handleSkipTutorial}
          showSkipButton={true}
        />
      )}


      {/* Contextual Tips */}
      {contextualTip && (
        <ContextualTip
          tipId={contextualTip}
          onDismiss={() => {
            setContextualTip(null);
            setContextualTipData({});
          }}
          characterName={contextualTipData.characterName}
          favorRoll={contextualTipData.favorRoll}
        />
      )}

      {/* Battle Intro Overlay - shows monsters at fight start */}
      {showBattleIntro && (
        <BattleIntroOverlay
          enemies={spawnedEnemiesData}
          title="FIGHT!"
          subtitle="Defeat all enemies to survive"
          duration={10000}
          onComplete={handleBattleIntroComplete}
        />
      )}

      {/* Initiative Roll Overlay - prompts players to roll initiative */}
      {showInitiativeRoll && (
        <InitiativeRollOverlay
          players={playersData}
          enemies={spawnedEnemiesData}
          dispatch={dispatch}
          gameState={state}
          onStartRolling={() => {
            // Initiative rolling started
          }}
          onComplete={handleInitiativeRollsComplete}
        />
      )}

      {/* Initiative Results Overlay - shows sorted initiative order */}
      {showInitiativeResults && (
        <InitiativeResultsOverlay
          initiativeOrder={initiativeOrder}
          players={playersData}
          onComplete={handleInitiativeResultsComplete}
          onTieBreakerComplete={(newOrder) => {
            setInitiativeOrder(newOrder);
          }}
        />
      )}

      {/* Announcer Overlay */}
      {announcerMsg && (
        <AnnouncerOverlay
          message={announcerMsg.message}
          subtext={announcerMsg.subtext}
          type={announcerMsg.type}
          duration={announcerMsg.duration}
          onComplete={() => setAnnouncerMsg(null)}
        />
      )}

      {/* Victory Overlay */}
      {phase === 'victory' && (
        <VictoryDefeatOverlay
          type="victory"
          onContinue={handleVictoryContinue}
          goldEarned={TUTORIAL_ENCOUNTER.rewards.complete}
          waveNumber={0}
          enemiesDefeated={enemiesDefeatedCount}
          showStats={true}
          combatStats={state.gauntletState?.combatStats}
          characters={state.characters?.filter(c => c.isPlayer) || []}
          enemies={spawnedEnemiesData}
        />
      )}

      {/* Defeat Overlay */}
      {phase === 'defeat' && (
        <VictoryDefeatOverlay
          type="defeat"
          onContinue={handleDefeatContinue}
          waveNumber={0}
          showStats={true}
          combatStats={state.gauntletState?.combatStats}
          characters={state.characters?.filter(c => c.isPlayer) || []}
          enemies={spawnedEnemiesData}
        />
      )}
    </div>
  );
};

export default TutorialFightManager;
