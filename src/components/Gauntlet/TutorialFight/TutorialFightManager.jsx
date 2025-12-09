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
import { getMonster } from '../../../utils/monsterDataLoader';
import { parse5eToolsMonster } from '../../../utils/monsterDataParser';
import { getTokenImagePath } from '../../../utils/monsterImageUtils';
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
  
  // Setup the tutorial fight on mount
  useEffect(() => {
    // Guard against running setup multiple times (React Strict Mode runs effects twice)
    if (setupCompleteRef.current) {
      console.log('[TutorialFight] Setup already complete, skipping duplicate call');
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
    console.log('[TutorialFight] Starting setup with map-based spawn zones...');
    
    // 1. Load map data first to get spawn zones
    const mapData = await loadTutorialMapData();
    console.log('[TutorialFight] Map data loaded:', mapData ? 'success' : 'fallback mode');
    
    // 2. Set the arena map
    dispatch({
      type: 'SET_MAP',
      payload: {
        mapPath: TUTORIAL_ENCOUNTER.mapPath,
        isVideo: TUTORIAL_ENCOUNTER.isVideo,
        gridSize: TUTORIAL_ENCOUNTER.gridSize
      }
    });
    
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
    
    console.log('[TutorialFight] Player spawns generated:', playerSpawns.length, 'Characters prepared:', charactersWithHudPosition.length);
    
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
        
        const token = {
          ...charData.baseHero,
          id: charData.id,
          name: charData.name,
          gridX: spawn.x,
          gridY: spawn.y,
          isPlayer: true,
          hp: charData.baseHero.hitPoints?.current || charData.baseHero.hp,
          maxHp: charData.baseHero.hitPoints?.max || charData.baseHero.maxHp,
          hudCorner: spawn.corner.replace(/([A-Z])/g, '-$1').toLowerCase(),
          portraitPath: tokenPortraitPath,
          themeColor: charData.baseHero.themeColor || charData.themeColor || '#4A90E2'
        };
        
        console.log(`[TutorialFight] Spawning player ${charData.name} at (${spawn.x}, ${spawn.y}) with portrait: ${tokenPortraitPath}`);
        
        dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });
        playerPositions.push({ x: spawn.x, y: spawn.y, id: charData.id });
      }
    });
    
    // 6. Generate enemy spawns using map zones (but don't add them yet - wait for tutorial steps)
    const enemySpawns = await generateEnemySpawns(playerPositions);
    
    // Store for later spawning
    window.tutorialEnemySpawns = enemySpawns;
    
    // 7. Generate and spawn items on the ground using map zones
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
    
    console.log('[TutorialFight] Setup complete. Items:', itemSpawns.length, 'Enemies queued:', enemySpawns.length);
  };
  
  // Handle tutorial step advancement
  const handleNextStep = useCallback(() => {
    const nextStep = tutorialStep + 1;
    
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
        console.log('[TutorialFight] Combat started for initiative rolling');
      }
    }
  }, [tutorialStep, dispatch]);
  
  // Spawn enemies for combat using proper monster data loading
  // Returns the array of spawned enemies for immediate use
  const spawnEnemies = async () => {
    const enemySpawns = window.tutorialEnemySpawns || [];
    const modifiers = TUTORIAL_ENCOUNTER.enemies.modifiers;
    const spawnedEnemies = []; // Collect enemies for immediate return
    
    console.log('[TutorialFight] Starting enemy spawn process...');
    
    for (const spawn of enemySpawns) {
      try {
        // Load monster data using the proper loader (searches MM, MPMM, etc.)
        console.log(`[TutorialFight] Loading monster: ${spawn.type}`);
        const monsterData = await getMonster(spawn.type, ['MM', 'MPMM', 'XMM', 'XPHB']);
        
        if (monsterData) {
          console.log(`[TutorialFight] Monster data loaded:`, { name: monsterData.name, source: monsterData.source });
          
          // Parse the 5e tools monster data into game format
          const template = parse5eToolsMonster(monsterData);
          
          // Apply tutorial modifiers (easier enemies)
          const modifiedHP = Math.floor(template.hp.average * modifiers.hpMultiplier);
          const modifiedAC = template.ac.value + modifiers.acModifier;
          
          // Get token image path - use source from parsed template (e.g., 'MM')
          const imagePath = getTokenImagePath(template.name, template.source);
          const finalImagePath = imagePath || `/assets/monsters/images/MM/tokens/${template.name}.webp`;
          
          console.log(`[TutorialFight] Image path for ${template.name}:`, { 
            fromUtil: imagePath, 
            final: finalImagePath,
            source: template.source 
          });
          
          const enemy = {
            id: spawn.id,
            name: template.name,
            hp: modifiedHP,
            maxHp: modifiedHP,
            ac: modifiedAC,
            gridX: spawn.gridX,
            gridY: spawn.gridY,
            isPlayer: false,
            isTutorialEnemy: true,
            portraitPath: finalImagePath,
            templateId: template.id,
            cr: template.cr,
            // Include full action data for AI
            actions: template.actions || [],
            speed: template.speed || { walk: 30 },
            abilities: template.abilities || {},
            // Include senses for vision-based AI decisions (darkvision, blindsight, etc.)
            senses: template.senses || { passive: 10 },
            // AI behavior based on monster type
            role: 'minion',
            aiType: 'aggressive_melee'
          };
          
          dispatch({ type: 'ADD_ENEMY', payload: enemy });
          spawnedEnemies.push(enemy);
          console.log(`[TutorialFight] Spawned ${template.name} at (${spawn.gridX}, ${spawn.gridY}) with image: ${finalImagePath}`);
        } else {
          // Fallback: create basic enemy with minimal stats
          console.warn(`[TutorialFight] Monster "${spawn.type}" not found, using fallback`);
          const fallbackEnemy = createFallbackEnemy(spawn);
          dispatch({ type: 'ADD_ENEMY', payload: fallbackEnemy });
          spawnedEnemies.push(fallbackEnemy);
        }
      } catch (error) {
        console.warn(`[TutorialFight] Error loading monster: ${spawn.type}`, error);
        const fallbackEnemy = createFallbackEnemy(spawn);
        dispatch({ type: 'ADD_ENEMY', payload: fallbackEnemy });
        spawnedEnemies.push(fallbackEnemy);
      }
    }
    
    // Update state with all spawned enemies at once
    setSpawnedEnemiesData(spawnedEnemies);
    
    console.log('[TutorialFight] Spawned', spawnedEnemies.length, 'enemies');
    return spawnedEnemies; // Return for immediate use
  };
  
  // Create a fallback enemy when monster data cannot be loaded
  const createFallbackEnemy = (spawn) => {
    const modifiers = TUTORIAL_ENCOUNTER.enemies.modifiers;
    
    // Basic stats for Goblin/Giant Rat-type creatures
    const baseStats = {
      Goblin: { hp: 7, ac: 15, speed: 30, toHit: 4, damage: '1d6+2' },
      'Giant Rat': { hp: 7, ac: 12, speed: 30, toHit: 4, damage: '1d4+2' }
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
      actions: [{
        name: 'Scimitar',
        type: 'melee',
        toHit: stats.toHit,
        damage: stats.damage,
        damageType: 'slashing'
      }],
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
  
  // Handle battle intro complete - transition to initiative roll
  const handleBattleIntroComplete = useCallback(() => {
    setShowBattleIntro(false);
    setShowInitiativeRoll(true);
    
    console.log('[TutorialFight] Battle intro complete, starting initiative rolls');
  }, []);
  
  // Handle initiative rolls complete - show results overlay
  const handleInitiativeRollsComplete = useCallback((sortedResults) => {
    setShowInitiativeRoll(false);
    setInitiativeOrder(sortedResults);
    setShowInitiativeResults(true);
    
    console.log('[TutorialFight] Initiative rolls complete:', sortedResults);
  }, []);
  
  // Handle initiative results complete - set turn order and start combat
  const handleInitiativeResultsComplete = useCallback((finalOrder) => {
    setShowInitiativeResults(false);
    
    // Set the turn order in game state
    const turnOrder = finalOrder.map((entry, index) => ({
      id: entry.id,
      name: entry.name,
      initiative: entry.total,
      isPlayer: entry.isPlayer,
      order: index,
      portraitPath: entry.portraitPath
    }));
    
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
    
    console.log('[TutorialFight] Initiative results complete. Turn order set:', turnOrder);
    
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
      dispatch({
        type: 'UPDATE_PC_CURRENCY',
        payload: {
          characterId: pc.id,
          currencyType: 'gp',
          value: (pc.inventory?.gp || 0) + TUTORIAL_ENCOUNTER.rewards.skip
        }
      });
    });
    
    // Also update via Map if playerCharacters is a Map
    if (state.playerCharacters instanceof Map) {
      state.playerCharacters.forEach(pc => {
        dispatch({
          type: 'UPDATE_PC_CURRENCY',
          payload: {
            characterId: pc.id,
            currencyType: 'gp',
            value: (pc.inventory?.gp || 0) + TUTORIAL_ENCOUNTER.rewards.skip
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
      
      // Remove from ground items
      setGroundItems(prev => prev.filter(i => i.id !== item.id));
    }
  }, [state.playerCharacters, state.characters, dispatch]);
  
  // Monitor combat state for victory/defeat
  useEffect(() => {
    if (phase !== 'combat' || !combatStarted) return;
    
    // Check for victory - all enemies defeated
    const enemies = state.enemies || [];
    const tutorialEnemies = enemies.filter(e => e.isTutorialEnemy);
    const aliveEnemies = tutorialEnemies.filter(e => e.hp > 0);
    const defeatedCount = tutorialEnemies.filter(e => e.hp <= 0).length;
    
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
    if (checkAllPlayersIncapacitated(state.playerCharacters)) {
      handleDefeat();
    }
  }, [state.enemies, state.playerCharacters, phase, combatStarted, enemiesDefeatedCount]);
  
  // Track if AI turn is currently executing to prevent double-execution
  const aiTurnExecutingRef = React.useRef(false);
  
  // Keep a ref to always have latest state for AI execution
  const stateRef = React.useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  
  // Monitor turn order and trigger enemy AI when it's an enemy's turn
  useEffect(() => {
    if (phase !== 'combat' || !combatStarted) return;
    if (!state.turnOrder || state.turnOrder.length === 0) return;
    if (state.currentTurnIndex === undefined || state.currentTurnIndex === null) return;
    
    const currentTurn = state.turnOrder[state.currentTurnIndex];
    if (!currentTurn) return;
    
    // Check if it's an enemy's turn (not a player)
    if (!currentTurn.isPlayer) {
      // Prevent double execution
      if (aiTurnExecutingRef.current) return;
      
      // Find the enemy in state
      const enemy = state.enemies?.find(e => e.id === currentTurn.id);
      
      if (enemy && enemy.hp > 0) {
        // Mark AI as executing
        aiTurnExecutingRef.current = true;
        
        // Trigger AI turn with delay for visual feedback
        const executeAI = async () => {
          console.log('[TutorialFight] Executing AI turn for:', enemy.name);
          
          // Get fresh state from ref to avoid stale closure issues
          const freshState = stateRef.current;
          console.log('[TutorialFight] Fresh state characters:', freshState.characters?.length, 'Player chars:', freshState.characters?.filter(c => c.isPlayer)?.length);
          
          try {
            // Dynamically import the AI controller
            const { executeNewAITurn } = await import('../../../systems/ai/NewAIController');
            await executeNewAITurn(enemy, freshState, dispatch);
          } catch (error) {
            console.error('[TutorialFight] Error executing AI turn:', error);
          }
          
          // Small delay before advancing turn for visual clarity
          setTimeout(() => {
            aiTurnExecutingRef.current = false;
            dispatch({ type: 'ADVANCE_TURN' });
          }, 500);
        };
        
        // Start AI execution after a delay
        const timer = setTimeout(executeAI, 1000);
        return () => {
          clearTimeout(timer);
          aiTurnExecutingRef.current = false;
        };
      } else {
        // Enemy dead or missing, skip turn
        console.log('[TutorialFight] Enemy dead or missing, skipping turn:', currentTurn.name);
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
        dispatch({
          type: 'UPDATE_PC_CURRENCY',
          payload: {
            characterId: pc.id,
            currencyType: 'gp',
            value: (pc.inventory?.gp || 0) + TUTORIAL_ENCOUNTER.rewards.complete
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
  
  // Monitor for first kill
  useEffect(() => {
    if (phase !== 'combat') return;
    
    const enemies = state.enemies || [];
    const deadEnemies = enemies.filter(e => e.isTutorialEnemy && e.hp <= 0);
    
    if (deadEnemies.length > 0 && !shownTips.has('firstKill')) {
      setContextualTip('firstKill');
      setShownTips(prev => new Set([...prev, 'firstKill']));
    }
  }, [state.enemies, phase, shownTips]);
  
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
  
  // Get grid configuration values (same as GameBoardRenderer uses)
  const gridSize = state.gridConfiguration?.gridCellSize || state.gridSize || 60;
  const gridOffsetX = state.gridConfiguration?.gridOffsetX || state.gridOffsetX || 0;
  const gridOffsetY = state.gridConfiguration?.gridOffsetY || state.gridOffsetY || 0;
  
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
          onDismiss={() => setContextualTip(null)}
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
            console.log('[TutorialFight] Initiative rolling started');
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
        />
      )}
      
      {/* Defeat Overlay */}
      {phase === 'defeat' && (
        <VictoryDefeatOverlay
          type="defeat"
          onContinue={handleDefeatContinue}
          waveNumber={0}
          showStats={true}
        />
      )}
    </div>
  );
};

export default TutorialFightManager;
