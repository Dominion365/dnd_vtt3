/**
 * GauntletPlayerHUD.jsx
 * Main Player HUD component for Gauntlet mode
 * Supports 4-corner positioning with 180° rotation for shared table play
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext';
import { calculateAC, calculateSkillModifier } from '../../models/PlayerCharacter';
import { getCharacterActions, canCastSpell, canUseFeature } from '../../utils/characterActions';
import { getSpellIcon, spellIconMapping } from '../../config/spellIconMapping';
import { useDragScroll } from '../../hooks/useDragScroll';
import TouchKeyboard from './components/TouchKeyboard';
import SlideOutPanel from './components/SlideOutPanel';
import SettingsPanel from './panels/SettingsPanel';
import LevelUpPanel from './panels/LevelUpPanel';
import EquipmentManagementPanel from './panels/EquipmentManagementPanel';
import SpellPreparationPanel from './panels/SpellPreparationPanel';
import MerchantPanel from './panels/MerchantPanel';
import ShowboatPanel from './panels/ShowboatPanel';
import CompendiumItemWindow from '../Compendium/CompendiumItemWindow';
import SpellCastingInfo from './components/SpellCastingInfo';
import { FloatingQuickbar, QuickActionSlot, ActionSelectionModal } from './components/ActionQuickbar';
import RestActivitiesPanel from '../Gauntlet/RestPhase/RestActivitiesPanel';
import TavernPanel from '../Gauntlet/RestPhase/tavern/TavernPanel';
import WalkTheGroundsPanel from '../Gauntlet/RestPhase/encounters/WalkTheGroundsPanel';
import SponsorDialoguePanel from '../Gauntlet/RestPhase/sponsors/SponsorDialoguePanel';
import StoragePanel from '../Gauntlet/RestPhase/storage/StoragePanel';
import './GauntletPlayerHUD.css';

// Tab icons
const TabIcons = {
  chat: '💬',
  initiative: '⚔️',
  skills: '📊',
  inventory: '🎒',
  equipment: '🛡️',
  spells: '✨',
  actions: '▶️'
};

// Ability Scores configuration
const ABILITY_SCORES = [
  { key: 'strength', abbrev: 'STR', label: 'Strength' },
  { key: 'dexterity', abbrev: 'DEX', label: 'Dexterity' },
  { key: 'constitution', abbrev: 'CON', label: 'Constitution' },
  { key: 'intelligence', abbrev: 'INT', label: 'Intelligence' },
  { key: 'wisdom', abbrev: 'WIS', label: 'Wisdom' },
  { key: 'charisma', abbrev: 'CHA', label: 'Charisma' }
];

// Skills configuration
const SKILLS_CONFIG = [
  { key: 'acrobatics', label: 'Acrobatics', ability: 'DEX' },
  { key: 'animalHandling', label: 'Animal Handling', ability: 'WIS' },
  { key: 'arcana', label: 'Arcana', ability: 'INT' },
  { key: 'athletics', label: 'Athletics', ability: 'STR' },
  { key: 'deception', label: 'Deception', ability: 'CHA' },
  { key: 'history', label: 'History', ability: 'INT' },
  { key: 'insight', label: 'Insight', ability: 'WIS' },
  { key: 'intimidation', label: 'Intimidation', ability: 'CHA' },
  { key: 'investigation', label: 'Investigation', ability: 'INT' },
  { key: 'medicine', label: 'Medicine', ability: 'WIS' },
  { key: 'nature', label: 'Nature', ability: 'INT' },
  { key: 'perception', label: 'Perception', ability: 'WIS' },
  { key: 'performance', label: 'Performance', ability: 'CHA' },
  { key: 'persuasion', label: 'Persuasion', ability: 'CHA' },
  { key: 'religion', label: 'Religion', ability: 'INT' },
  { key: 'sleightOfHand', label: 'Sleight of Hand', ability: 'DEX' },
  { key: 'stealth', label: 'Stealth', ability: 'DEX' },
  { key: 'survival', label: 'Survival', ability: 'WIS' },
];

// Equipment slots
const EQUIPMENT_SLOTS = [
  { key: 'head', label: 'Head', icon: '🎭' },
  { key: 'necklace', label: 'Necklace', icon: '📿' },
  { key: 'cloak', label: 'Cloak', icon: '🧥' },
  { key: 'body', label: 'Body', icon: '🛡️' },
  { key: 'main_hand', label: 'Main Hand', icon: '⚔️' },
  { key: 'off_hand', label: 'Off Hand', icon: '🛡️' },
  { key: 'bracers', label: 'Bracers', icon: '🥊' },
  { key: 'feet', label: 'Feet', icon: '👢' },
];

// Get slide direction based on corner
const getSlideDirection = (corner) => {
  switch (corner) {
    case 'bottomLeft':
    case 'topRight':
      return 'right';
    case 'topLeft':
    case 'bottomRight':
      return 'left';
    default:
      return 'right';
  }
};

// Get descriptive health status for monsters
const getHealthStatus = (current, max) => {
  const percent = (current / max) * 100;
  if (percent >= 100) return 'Uninjured';
  if (percent >= 75) return 'Barely Injured';
  if (percent >= 50) return 'Injured';
  if (percent >= 25) return 'Badly Injured';
  return 'Near Death';
};

// Get icon based on item type
const getItemTypeIcon = (type) => {
  switch (type) {
    case 'weapon': return '⚔️';
    case 'armor': return '🛡️';
    case 'consumable': return '🧪';
    case 'gear': return '📦';
    case 'potion': return '🧪';
    case 'scroll': return '📜';
    case 'wand': return '🪄';
    default: return '✨';
  }
};

const GauntletPlayerHUD = ({ corner, characterId }) => {
  const { state, dispatch } = useGame();
  const hudRef = useRef(null);
  
  // HUD state
  const [activeTab, setActiveTab] = useState('actions');
  const [isMinimized, setIsMinimized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showSettings, setShowSettings] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [showEquipment, setShowEquipment] = useState(false);
  const [showSpellPrep, setShowSpellPrep] = useState(false);
  const [showMerchant, setShowMerchant] = useState(false);
  const [showShowboat, setShowShowboat] = useState(false);
  const [showRestActivities, setShowRestActivities] = useState(true); // Auto-show during rest phase
  const [showTavern, setShowTavern] = useState(false);
  const [showWalkGrounds, setShowWalkGrounds] = useState(false);
  const [showSponsors, setShowSponsors] = useState(false);
  const [showStorage, setShowStorage] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [keyboardValue, setKeyboardValue] = useState('');
  const [chatSubTab, setChatSubTab] = useState('chat');
  const [manualRoll, setManualRoll] = useState(null);
  
  // Get HUD settings from state
  const hudSettings = state.gauntletHudSettings?.[corner] || {
    fontSize: 'medium',
    colorTint: 'purple',
    diceMode: 'digital',
    assignedCharacterId: characterId
  };
  
  // Get character - try multiple sources for character ID
  const assignedId = hudSettings.assignedCharacterId || characterId;
  
  // Try to find character by ID or by corner mapping
  let character = null;
  
  // PRIORITY 1: Check state.characters array FIRST (has gridX/gridY from tokens in gauntlet mode)
  if (assignedId) {
    character = state.characters?.find(c => c.id === assignedId);
  }
  
  // PRIORITY 2: If not in characters array, try playerCharacters Map
  if (!character && assignedId && state.playerCharacters?.has(assignedId)) {
    const pcChar = state.playerCharacters.get(assignedId);
    // Merge with any token data from state.characters if available
    const tokenData = state.characters?.find(c => c.id === assignedId);
    character = tokenData ? { ...pcChar, ...tokenData } : pcChar;
  }
  
  // PRIORITY 3: Try to find by hudCorner property in playerCharacters
  if (!character && characterId) {
    const characters = Array.from(state.playerCharacters?.values() || []);
    const pcByCorner = characters.find(char => char.hudCorner === characterId);
    if (pcByCorner) {
      // Merge with token data if available
      const tokenData = state.characters?.find(c => c.id === pcByCorner.id);
      character = tokenData ? { ...pcByCorner, ...tokenData } : pcByCorner;
    }
  }
  
  // PRIORITY 4: Try matching corner name variations
  if (!character && characterId) {
    const cornerVariations = {
      'top-left': 'topLeft',
      'top-right': 'topRight', 
      'bottom-left': 'bottomLeft',
      'bottom-right': 'bottomRight'
    };
    
    const normalizedCorner = cornerVariations[characterId] || characterId;
    const characters = Array.from(state.playerCharacters?.values() || []);
    const pcByNormCorner = characters.find(char => char.hudCorner === normalizedCorner);
    if (pcByNormCorner) {
      // Merge with token data if available
      const tokenData = state.characters?.find(c => c.id === pcByNormCorner.id);
      character = tokenData ? { ...pcByNormCorner, ...tokenData } : pcByNormCorner;
    }
  }
  
  // Check if it's this character's turn
  const isCurrentTurn = character && 
    state.turnOrder?.[state.currentTurnIndex]?.id === character.id;
  
  // Check if HUD should be rotated (top corners)
  const isRotated = corner === 'topLeft' || corner === 'topRight';
  
  // Get custom position if set
  const customPosition = character ? state.hudPositions?.[character.id] : null;
  
  // Handle HUD dragging
  const handleDragStart = useCallback((e) => {
    e.preventDefault();
    if (hudRef.current) {
      const rect = hudRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
    }
  }, []);
  
  useEffect(() => {
    if (!isDragging) return;
    
    const handleMouseMove = (e) => {
      if (hudRef.current) {
        hudRef.current.style.left = `${e.clientX - dragOffset.x}px`;
        hudRef.current.style.top = `${e.clientY - dragOffset.y}px`;
        hudRef.current.style.right = 'auto';
        hudRef.current.style.bottom = 'auto';
      }
    };
    
    const handleMouseUp = (e) => {
      if (hudRef.current && character) {
        const rect = hudRef.current.getBoundingClientRect();
        dispatch({
          type: 'UPDATE_HUD_POSITION',
          payload: { characterId: character.id, x: rect.left, y: rect.top }
        });
      }
      setIsDragging(false);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, character, dispatch]);
  
  // Handle flip screen (TAB functionality)
  const handleFlipScreen = () => {
    dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' });
  };
  
  // Update HUD settings
  const updateSettings = (newSettings) => {
    dispatch({
      type: 'UPDATE_GAUNTLET_HUD_SETTINGS',
      payload: { corner, settings: { ...hudSettings, ...newSettings } }
    });
  };
  
  // Handle skill roll
  const handleSkillRoll = (skillKey, bonus) => {
    if (hudSettings.diceMode === 'manual-raw' || hudSettings.diceMode === 'manual-total') {
      setManualRoll({
        type: `${skillKey} Check`,
        dice: '1d20',
        bonus,
        mode: hudSettings.diceMode
      });
    } else if (hudSettings.diceMode === 'digital') {
      // Use 3D dice with enhanced state for Gauntlet mode
      dispatch({
        type: 'SHOW_3D_DICE',
        payload: {
          notation: '1d20',
          autoRoll: true,
          position: corner, // Roll in the player's HUD corner
          rollerId: character?.id || null,
          rollerName: character?.name || 'Unknown',
          rollerToken: character?.images?.token || character?.tokenPath || null,
          rollType: 'skill',
          rollLabel: `${skillKey} Check`,
          modifier: bonus,
          diceColor: hudSettings.diceColor || '#9b59b6',
          diceScale: hudSettings.diceScale || 6,
          showPopup: true,
          popupDuration: 3000,
          onComplete: (result) => {
            // Log to chat after dice animation completes
            const total = result.total + bonus;
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: character?.name || 'Unknown',
                content: `${skillKey}: [${result.rolls.join(', ')}] + ${bonus} = ${total}`,
                type: 'roll'
              }
            });
          }
        }
      });
    } else {
      // Auto roll mode - instant results
      const roll = Math.floor(Math.random() * 20) + 1;
      const total = roll + bonus;
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: character?.name || 'Unknown',
          content: `${skillKey}: [${roll}] + ${bonus} = ${total}`,
          type: 'system'
        }
      });
    }
  };
  
  // Confirm manual roll
  const confirmManualRoll = (value) => {
    const bonus = manualRoll.bonus || 0;
    const total = manualRoll.mode === 'manual-raw' ? value + bonus : value;
    
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character?.name || 'Unknown',
        content: `${manualRoll.type}: ${total}${manualRoll.mode === 'manual-raw' ? ` (${value} + ${bonus})` : ' (manual)'}`,
        type: 'system'
      }
    });
    
    setManualRoll(null);
  };
  
  // Handle movement confirmation
  const handleConfirmMovement = () => {
    dispatch({ type: 'CONFIRM_MOVEMENT' });
    dispatch({ type: 'CANCEL_ALL_MODES' });
    dispatch({ type: 'INCREMENT_ACTIONS' }); // Consume action point for movement
  };
  
  // Handle movement cancellation
  const handleCancelMovement = () => {
    dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
    dispatch({ type: 'CANCEL_ALL_MODES' });
  };
  
  // Handle action - dispatches actual game actions
  const handleAction = (actionType, actionData = null) => {
    if (!isCurrentTurn && actionType !== 'END_TURN') {
      console.log('Not your turn!');
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `It's not ${character?.name || 'your'}'s turn!`,
          type: 'system',
          timestamp: Date.now()
        }
      });
      return;
    }
    
    switch (actionType) {
      case 'END_TURN':
        dispatch({ type: 'ADVANCE_TURN' });
        break;
        
      case 'SHOWBOAT':
        setShowShowboat(true);
        break;
        
      // Movement
      case 'MOVE':
        if (!character) {
          return;
        }
        
        // In gauntlet mode, check if character has already moved this turn (unless Dash was used)
        if (state.gauntletModeActive) {
          const charSpeed = typeof character.speed === 'object' ? (character.speed?.walk || 30) : (character.speed || 30);
          const hasDashed = state.turnState?.movementMax > charSpeed;
          const hasAlreadyMoved = (state.turnState?.movementUsed || 0) > 0;
          
          if (hasAlreadyMoved && !hasDashed) {
            console.log('[Gauntlet] Character has already moved this turn. Use Dash for extra movement.');
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: 'System',
                content: `${character.name || 'Character'} has already moved this turn! Use Dash for extra movement.`,
                type: 'system',
                timestamp: Date.now()
              }
            });
            return;
          }
        }
        
        dispatch({
          type: 'SET_MOVEMENT_MODE',
          payload: {
            active: true,
            characterId: character.id
          }
        });
        dispatch({
          type: 'SELECT_CHARACTER',
          payload: character
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `${character.name || 'Character'} is moving. Click a destination.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        break;
        
      // Weapon attacks
      case 'WEAPON_ATTACK':
      case 'UNARMED_STRIKE':
        if (actionData) {
          dispatch({
            type: 'SET_TARGETING_MODE',
            payload: {
              active: true,
              attackType: 'melee',
              characterId: character?.id,
              range: actionData.range === '5 ft' ? 1 : 6,
              attackData: actionData
            }
          });
          dispatch({
            type: 'SELECT_CHARACTER',
            payload: character
          });
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `${character?.name || 'Character'} is targeting with ${actionData.name}. Click an enemy.`,
              type: 'system',
              timestamp: Date.now()
            }
          });
        }
        break;
        
      // Spell casting
      case 'CAST_SPELL':
      case 'CAST_CANTRIP':
        if (actionData?.spell) {
          dispatch({
            type: 'START_SPELL_TARGETING',
            payload: {
              spell: actionData.spell,
              slotLevel: actionData.spellLevel || 0,
              casterId: character?.id,
              casterName: character?.name
            }
          });
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: character?.name || 'Character',
              content: `is casting ${actionData.spell.name}...`,
              type: 'system',
              timestamp: Date.now()
            }
          });
        }
        break;
        
      // Features
      case 'USE_FEATURE':
        if (actionData) {
          // Pass full feature data including effect configuration
          dispatch({
            type: 'USE_CHARACTER_FEATURE',
            payload: {
              characterId: character?.id,
              featureId: actionData.feature?.id || actionData.id,
              featureName: actionData.feature?.name || actionData.name,
              featureData: {
                effectType: actionData.effectType,
                effectConfig: actionData.effectConfig,
                actionType: actionData.actionType,
                icon: actionData.icon
              }
            }
          });
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: character?.name || 'Character',
              content: `uses ${actionData.feature?.name || actionData.name}!`,
              type: 'combat',
              timestamp: Date.now()
            }
          });
        }
        break;
        
      // Standard actions
      case 'DASH':
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: character?.name || 'Character',
            content: `takes the Dash action! Movement doubled this turn.`,
            type: 'combat',
            timestamp: Date.now()
          }
        });
        // Grant bonus movement
        dispatch({
          type: 'UPDATE_TURN_STATE',
          payload: { movementMax: (character?.speed || 30) * 2 }
        });
        dispatch({ type: 'USE_ACTION' });
        break;
        
      case 'DODGE':
        dispatch({
          type: 'ADD_CONDITION',
          payload: {
            entityId: character?.id,
            condition: 'dodging',
            duration: 1,
            source: 'Dodge Action'
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: character?.name || 'Character',
            content: `takes the Dodge action! Attacks have disadvantage until next turn.`,
            type: 'combat',
            timestamp: Date.now()
          }
        });
        dispatch({ type: 'USE_ACTION' });
        break;
        
      case 'DISENGAGE':
        dispatch({
          type: 'ADD_CONDITION',
          payload: {
            entityId: character?.id,
            condition: 'disengaged',
            duration: 1,
            source: 'Disengage Action'
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: character?.name || 'Character',
            content: `takes the Disengage action! Movement won't provoke opportunity attacks.`,
            type: 'combat',
            timestamp: Date.now()
          }
        });
        dispatch({ type: 'USE_ACTION' });
        break;
        
      case 'HELP':
        // Help action requires selecting a target ally or enemy to help against
        dispatch({
          type: 'SET_TARGETING_MODE',
          payload: {
            active: true,
            attackType: 'help',
            characterId: character?.id,
            range: 1, // Must be within 5 feet
            actionData: actionData,
            actionType: 'HELP',
            actionName: 'Help',
            actionIcon: '🤝',
            validTargets: [] // Will be populated with allies and enemies in range
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `${character?.name || 'Character'} is preparing to Help. Click a creature within 5 feet.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        break;
        
      case 'HIDE':
        // Hide action triggers a Stealth check
        {
          const stealthBonus = calculateSkillModifier(character, 'stealth') || 0;
          const stealthRoll = Math.floor(Math.random() * 20) + 1;
          const stealthTotal = stealthRoll + stealthBonus;
          const isCrit = stealthRoll === 20;
          const isFumble = stealthRoll === 1;
          
          dispatch({
            type: 'ADD_CONDITION',
            payload: {
              entityId: character?.id,
              condition: 'hidden',
              duration: -1, // Until detected or revealed
              source: 'Hide Action',
              stealthResult: stealthTotal // Store the stealth result for passive perception checks
            }
          });
          
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: character?.name || 'Character',
              content: `attempts to Hide!`,
              type: 'combat',
              timestamp: Date.now(),
              rollData: {
                dice: '1d20',
                rolls: [stealthRoll],
                modifier: stealthBonus,
                total: stealthTotal,
                isCrit,
                isFumble
              }
            }
          });
          
          // Show result popup
          dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              actorName: character?.name || 'Character',
              actionName: 'Hide',
              actionIcon: '👁️',
              result: isCrit ? 'CRITICAL!' : isFumble ? 'FUMBLE!' : `Stealth: ${stealthTotal}`,
              isSuccess: !isFumble,
              rollDetails: {
                roll: stealthRoll,
                modifier: stealthBonus,
                total: stealthTotal
              }
            }
          });
          
          dispatch({ type: 'USE_ACTION' });
        }
        break;
        
      case 'READY':
        // Ready action - store the action to be triggered later
        dispatch({
          type: 'SET_READY_ACTION',
          payload: {
            characterId: character?.id,
            readiedAt: Date.now(),
            // The actual action to ready would come from a selection UI
            // For now, we just mark the character as having readied
            trigger: actionData?.trigger || 'When an enemy comes within range'
          }
        });
        dispatch({
          type: 'ADD_CONDITION',
          payload: {
            entityId: character?.id,
            condition: 'readied',
            duration: 1, // Until start of next turn
            source: 'Ready Action'
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: character?.name || 'Character',
            content: `readies an action! (Trigger: ${actionData?.trigger || 'custom condition'})`,
            type: 'combat',
            timestamp: Date.now()
          }
        });
        dispatch({ type: 'USE_ACTION' });
        break;
        
      case 'GRAPPLE':
        dispatch({
          type: 'SET_TARGETING_MODE',
          payload: {
            active: true,
            attackType: 'grapple',
            characterId: character?.id,
            range: 1,
            // Enhanced action data for confirmation popup
            actionType: 'GRAPPLE',
            actionName: 'Grapple',
            actionIcon: '🤼',
            actionData: {
              type: 'GRAPPLE',
              name: 'Grapple',
              description: 'Attempt to grapple a creature. Athletics vs Athletics/Acrobatics contest.'
            }
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `${character?.name || 'Character'} is attempting to grapple. Click a target within 5 feet.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        break;
        
      case 'SHOVE':
        dispatch({
          type: 'SET_TARGETING_MODE',
          payload: {
            active: true,
            attackType: 'shove',
            characterId: character?.id,
            range: 1,
            // Enhanced action data for confirmation popup
            actionType: 'SHOVE',
            actionName: 'Shove',
            actionIcon: '💪',
            actionData: {
              type: 'SHOVE',
              name: 'Shove',
              description: 'Attempt to shove a creature prone or push them 5 feet. Athletics vs Athletics/Acrobatics contest.',
              // Default to prone, can be changed in confirmation
              shoveType: 'prone'
            }
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `${character?.name || 'Character'} is attempting to shove. Click a target within 5 feet.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        break;
        
      case 'USE_OBJECT':
        dispatch({
          type: 'SET_INTERACTION_MODE',
          payload: {
            active: true,
            characterId: character?.id,
            range: 1
          }
        });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `${character?.name || 'Character'} is interacting with an object.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        break;
        
      default:
        console.log('[HUD] Unhandled action:', actionType, actionData);
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `Action: ${actionType}`,
            type: 'system',
            timestamp: Date.now()
          }
        });
    }
  };
  
  // Build HUD classes
  const hudClasses = [
    'gauntlet-player-hud',
    corner,
    isRotated ? 'rotated' : '',
    isMinimized ? 'minimized' : '',
    isCurrentTurn ? 'active-turn' : '',
    `font-${hudSettings.fontSize}`
  ].filter(Boolean).join(' ');
  
  // Get the theme color (colorTint from settings)
  const hudTheme = hudSettings.colorTint || 'purple';
  
  // Build HUD style - apply global HUD scale via CSS variable
  // The CSS handles rotation and scaling via .rotated class with var(--hud-scale)
  // Base scale is 0.7 so 100% slider gives a good readable size
  const hudScaleSetting = state.settings?.hudScale || 1;
  const hudScale = hudScaleSetting * 0.7; // 100% slider = 0.7 scale (was 0.5)
  
  const hudStyle = {
    '--hud-scale': hudScale
  };
  if (customPosition) {
    hudStyle.left = `${customPosition.x}px`;
    hudStyle.top = `${customPosition.y}px`;
    hudStyle.right = 'auto';
    hudStyle.bottom = 'auto';
  }
  
  // Get gauntlet state (only relevant in gauntlet mode)
  const gauntletState = state.gauntletState || {};
  const isGauntletMode = state.gauntletModeActive || false;
  const crowdFavor = gauntletState.crowdFavor || 0;
  const secretGoal = character ? gauntletState.goals?.[character.id] : null;
  const pendingLevelUp = gauntletState.pendingLevelUp || null;
  // Check for rest phase - can be indicated by phase, isRestPhase, or step === 'hub' (gauntlet mode only)
  const isRestPhase = isGauntletMode && (gauntletState.phase === 'rest' || gauntletState.isRestPhase || gauntletState.step === 'hub' || false);
  const merchantAvailable = gauntletState.merchantAvailable || isRestPhase;
  
  // Check for pending movement (movement confirmation)
  const hasPendingMovement = state.pendingMovement?.characterId === character?.id;
  const isManualConfirm = state.settings?.moveConfirmationMode === 'manual' || true; // Default to manual for gauntlet
  
  // Movement confirmation timeout (8 seconds)
  const MOVEMENT_TIMEOUT_MS = 8000;
  const [movementTimeRemaining, setMovementTimeRemaining] = useState(MOVEMENT_TIMEOUT_MS);
  
  // Timer effect for movement confirmation timeout
  useEffect(() => {
    if (!hasPendingMovement) {
      setMovementTimeRemaining(MOVEMENT_TIMEOUT_MS);
      return;
    }
    
    // Reset timer when new pending movement starts
    setMovementTimeRemaining(MOVEMENT_TIMEOUT_MS);
    
    const startTime = Date.now();
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, MOVEMENT_TIMEOUT_MS - elapsed);
      setMovementTimeRemaining(remaining);
      
      if (remaining <= 0) {
        // Time's up - cancel the movement
        console.log('[Movement Timeout] 8 seconds expired, cancelling movement');
        dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
        dispatch({ type: 'CANCEL_ALL_MODES' });
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `Movement cancelled - confirmation timed out`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        clearInterval(intervalId);
      }
    }, 100); // Update every 100ms for smooth countdown
    
    return () => clearInterval(intervalId);
  }, [hasPendingMovement, dispatch, state.pendingMovement?.timestamp]);
  
  
  // Calculate distance moved for confirmation display
  const getMovementDistance = () => {
    if (!state.pendingMovement) return 0;
    const { fromX, fromY, toX, toY } = state.pendingMovement;
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    // D&D movement: diagonal counts as 5ft (simplified)
    return Math.max(dx, dy) * 5;
  };
  
  // Get timeout progress percentage (for visual countdown)
  const getTimeoutProgress = () => {
    return (movementTimeRemaining / MOVEMENT_TIMEOUT_MS) * 100;
  };
  
  // Get items at this character's position (for pickup actions)
  // Check both gauntlet-specific items and general floor items from state
  const itemsAtPosition = useMemo(() => {
    if (!character) return [];
    
    const charX = character.gridX;
    const charY = character.gridY;
    
    // Get floor items at character's position
    const floorItemsAtPos = (state.floorItems || []).filter(item => 
      item.gridX === charX && item.gridY === charY
    );
    
    // Also check gauntlet-specific items
    const gauntletItems = gauntletState.itemsAtPlayerPositions?.[character.id] || [];
    
    // Combine and deduplicate by id
    const combined = [...floorItemsAtPos, ...gauntletItems];
    const uniqueItems = combined.filter((item, index, self) => 
      index === self.findIndex(i => i.id === item.id)
    );
    
    return uniqueItems;
  }, [character, state.floorItems, gauntletState.itemsAtPlayerPositions]);
  
  // Auto-open Level Up panel when pendingLevelUp is set for this character
  useEffect(() => {
    if (pendingLevelUp && character && !showLevelUp) {
      // Slight delay to let announcer message display first
      const timer = setTimeout(() => {
        setShowLevelUp(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [pendingLevelUp, character, showLevelUp]);
  
  // Handle level up confirmation
  const handleConfirmLevelUp = (levelUpData) => {
    if (!character) return;
    
    // Apply ASI or Feat choice
    if (levelUpData.asiChoice) {
      if (levelUpData.asiChoice.type === 'asi' && levelUpData.asiChoice.abilities) {
        // Apply ability score increases
        const abilityUpdates = {};
        levelUpData.asiChoice.abilities.forEach(abilityKey => {
          const currentScore = character.abilityScores?.[abilityKey];
          if (currentScore) {
            abilityUpdates[abilityKey] = {
              ...currentScore,
              base: Math.min(20, (currentScore.base || 10) + 1)
            };
          }
        });
        
        if (Object.keys(abilityUpdates).length > 0) {
          dispatch({
            type: 'UPDATE_PLAYER_CHARACTER',
            payload: {
              characterId: character.id,
              updates: {
                abilityScores: {
                  ...character.abilityScores,
                  ...abilityUpdates
                }
              }
            }
          });
        }
      } else if (levelUpData.asiChoice.type === 'feat' && levelUpData.asiChoice.feat) {
        // Add feat to character's features
        const feat = levelUpData.asiChoice.feat;
        const existingFeats = character.feats || [];
        
        dispatch({
          type: 'UPDATE_PLAYER_CHARACTER',
          payload: {
            characterId: character.id,
            updates: {
              feats: [...existingFeats, {
                id: feat.id,
                name: feat.name,
                description: feat.description,
                source: 'Level Up'
              }]
            }
          }
        });
        
        // Apply feat-specific effects
        if (feat.id === 'tough') {
          // Tough: +2 HP per level (including current level)
          const toughBonus = levelUpData.newLevel * 2;
          dispatch({
            type: 'UPDATE_PLAYER_CHARACTER',
            payload: {
              characterId: character.id,
              updates: {
                hitPoints: {
                  ...character.hitPoints,
                  max: (character.hitPoints?.max || 0) + toughBonus,
                  current: (character.hitPoints?.current || 0) + toughBonus
                }
              }
            }
          });
        }
      }
    }
    
    // Log the level up
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: 'System',
        text: `${character.name} has completed their level up choices!`,
        type: 'system',
        timestamp: Date.now()
      }
    });
    
    // Clear pending level up for this character (mark as processed)
    // This would ideally be per-character, but for now we use a simple approach
    dispatch({
      type: 'UPDATE_GAUNTLET_STATE',
      payload: { 
        pendingLevelUp: null,
        levelUpProcessed: true
      }
    });
    
    setShowLevelUp(false);
  };
  
  // Handle equipment changes
  const handleEquip = (slotKey, item, previousItem) => {
    if (!character) return;
    
    // Build updated equipment
    const updatedEquipment = {
      ...character.equipment,
      [slotKey]: item
    };
    
    // Build updated inventory - remove equipped item, add previous if exists
    let updatedItems = (character.inventory?.items || []).filter(i => i.id !== item.id);
    if (previousItem) {
      updatedItems = [...updatedItems, previousItem];
    }
    
    dispatch({
      type: 'UPDATE_PLAYER_CHARACTER',
      payload: {
        characterId: character.id,
        updates: {
          equipment: updatedEquipment,
          inventory: {
            ...character.inventory,
            items: updatedItems
          }
        }
      }
    });
    
    // Log the equip action
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `equipped ${item.name}${previousItem ? ` (swapped ${previousItem.name})` : ''}`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };
  
  const handleUnequip = (slotKey, item) => {
    if (!character) return;
    
    // Build updated equipment - remove from slot
    const updatedEquipment = {
      ...character.equipment
    };
    delete updatedEquipment[slotKey];
    
    // Add item back to inventory
    const updatedItems = [...(character.inventory?.items || []), item];
    
    dispatch({
      type: 'UPDATE_PLAYER_CHARACTER',
      payload: {
        characterId: character.id,
        updates: {
          equipment: updatedEquipment,
          inventory: {
            ...character.inventory,
            items: updatedItems
          }
        }
      }
    });
    
    // Log the unequip action
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `unequipped ${item.name}`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };
  
  // Handle spell preparation
  const handlePrepareSpells = (preparedSpellsList) => {
    if (!character) return;
    
    dispatch({
      type: 'UPDATE_PLAYER_CHARACTER',
      payload: {
        characterId: character.id,
        updates: {
          spellcasting: {
            ...character.spellcasting,
            preparedSpells: preparedSpellsList
          }
        }
      }
    });
    
    // Log the spell preparation
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `prepared ${preparedSpellsList.length} spells`,
        type: 'system',
        timestamp: Date.now()
      }
    });
    
    setShowSpellPrep(false);
  };
  
  // Handle merchant buy
  const handleBuyItem = (item, finalPrice) => {
    if (!character) return;
    
    const currentGold = character.inventory?.gold || character.gold || 0;
    if (currentGold < finalPrice) {
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'Merchant',
          content: `Not enough gold! You need ${finalPrice} gp.`,
          type: 'system',
          timestamp: Date.now()
        }
      });
      return;
    }
    
    // Add item to inventory and deduct gold
    const newItems = [...(character.inventory?.items || []), { ...item, quantity: 1 }];
    const newGold = currentGold - finalPrice;
    
    dispatch({
      type: 'UPDATE_PLAYER_CHARACTER',
      payload: {
        characterId: character.id,
        updates: {
          inventory: {
            ...character.inventory,
            items: newItems,
            gold: newGold
          },
          gold: newGold // Also update top-level gold if it exists
        }
      }
    });
    
    // Log the purchase
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `purchased ${item.name} for ${finalPrice} gp`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };
  
  // Handle merchant sell
  const handleSellItem = (item, sellPrice) => {
    if (!character) return;
    
    // Remove item from inventory and add gold
    const updatedItems = (character.inventory?.items || []).filter(i => i.id !== item.id);
    const currentGold = character.inventory?.gold || character.gold || 0;
    const newGold = currentGold + sellPrice;
    
    dispatch({
      type: 'UPDATE_PLAYER_CHARACTER',
      payload: {
        characterId: character.id,
        updates: {
          inventory: {
            ...character.inventory,
            items: updatedItems,
            gold: newGold
          },
          gold: newGold
        }
      }
    });
    
    // Log the sale
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `sold ${item.name} for ${sellPrice} gp`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };
  
  return (
    <>
      {/* Spell Casting Info - Shows next to HUD during spell targeting */}
      <SpellCastingInfo corner={corner} isRotated={isRotated} />
      
      {/* Settings Slide-out - OUTSIDE HUD */}
      {showSettings && (
        <SlideOutPanel
          title="HUD Settings"
          direction={getSlideDirection(corner)}
          corner={corner}
          isRotated={isRotated}
          hudRef={hudRef}
          onClose={() => setShowSettings(false)}
        >
          <SettingsPanel
            settings={hudSettings}
            onUpdate={updateSettings}
            characters={Array.from(state.playerCharacters?.values() || [])}
            onClose={() => setShowSettings(false)}
          />
        </SlideOutPanel>
      )}
      
      <div ref={hudRef} className={hudClasses} style={hudStyle} data-theme={hudTheme}>
        {/* Header */}
        <div className="hud-header">
          <div className="hud-header-controls">
            <div className="hud-control-buttons">
              <button 
                className="hud-control-btn" 
                onMouseDown={handleDragStart}
                title="Hold to move HUD"
              >
                ⋮≡
              </button>
              <button 
                className="hud-control-btn"
                onClick={handleFlipScreen}
                title="Flip screen"
              >
                ↔
              </button>
              <button 
                className="hud-control-btn"
                onClick={() => setIsMinimized(!isMinimized)}
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                {isMinimized ? '□' : '—'}
              </button>
            </div>
            <div className="hud-menu-controls">
              {/* Level Up Indicator */}
              {pendingLevelUp && (
                <button 
                  className="hud-control-btn level-up-indicator"
                  onClick={() => setShowLevelUp(true)}
                  title={`Level Up Available! (Level ${pendingLevelUp})`}
                >
                  ⬆️
                </button>
              )}
              {/* Rest Activities Indicator - During rest phase */}
              {isRestPhase && (
                <button 
                  className="hud-control-btn rest-activities-indicator"
                  onClick={() => setShowRestActivities(!showRestActivities)}
                  title={showRestActivities ? "Hide Activities" : "Show Activities"}
                >
                  {showRestActivities ? '📋' : '📋'}
                </button>
              )}
              {/* Settings Button - Always Last */}
              <button 
                className="hud-control-btn hud-settings-btn"
                onClick={() => setShowSettings(true)}
                title="HUD Settings"
              >
                ⚙
              </button>
            </div>
          </div>
          
          <div className="hud-character-info">
            <div className={`hud-character-token ${isCurrentTurn ? 'active-turn' : ''}`}>
              <img 
                src={character?.images?.token || character?.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'} 
                alt={character?.name || 'Character'} 
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                }}
              />
            </div>
            <div className="hud-character-details">
              <div className="hud-character-name">
                {character?.name || 'No Character Assigned'}
              </div>
              {character && (
                <>
                  <div className="hud-character-class">
                    {character.race} {character.class}
                  </div>
                  <div className="hud-character-stats">
                    <div className="hud-hp-section">
                      <div className="hud-hp-bar-container">
                        <div 
                          className="hud-hp-bar-fill"
                          style={{ 
                            width: `${Math.max(0, Math.min(100, (character.hitPoints?.current / character.hitPoints?.max) * 100))}%` 
                          }}
                        />
                        <span className="hud-hp-text">
                          {character.hitPoints?.current || 0}/{character.hitPoints?.max || 0} HP
                        </span>
                      </div>
                    </div>
                    <div className="hud-ac-badge">
                      <span className="hud-ac-icon">🛡️</span>
                      <span className="hud-ac-value">{calculateAC(character)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Tab Bar */}
        <div className="hud-tab-bar">
          {Object.entries(TabIcons).map(([tab, icon]) => (
            <button
              key={tab}
              className={`hud-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
              title={tab.charAt(0).toUpperCase() + tab.slice(1)}
            >
              <span>{icon}</span>
              <span className="hud-tab-label">{tab.slice(0, 4)}</span>
            </button>
          ))}
        </div>
        
        {/* Content Area */}
        <div className="hud-content-area">
          {/* Gauntlet Widgets - Secret Goal only (Crowd Favor moved to Equipment tab) */}
          {state.gauntletModeActive && secretGoal && (
            <div className="gauntlet-widgets">
              <div className="secret-goal-widget">
                <div className="secret-goal-title">🎯 Secret Goal</div>
                <div className="secret-goal-text">{secretGoal.text}</div>
                <div className={`secret-goal-status ${secretGoal.completed ? 'completed' : ''}`}>
                  {secretGoal.completed ? '✓ Completed!' : 'In Progress'}
                </div>
              </div>
            </div>
          )}
          
          {/* Tab Content */}
          {activeTab === 'chat' && (
            <ChatTab 
              character={character}
              state={state}
              dispatch={dispatch}
              subTab={chatSubTab}
              setSubTab={setChatSubTab}
              onOpenKeyboard={() => setShowKeyboard(true)}
              corner={corner}
              isRotated={isRotated}
            />
          )}
          
          {activeTab === 'initiative' && (
            <InitiativeTab 
              state={state} 
              currentCharacter={character} 
              onHighlightEntity={(entityId) => {
                // Use dispatch to highlight entity on the map
                dispatch({ type: 'HIGHLIGHT_ENTITY', payload: entityId });
                // Auto-clear after animation completes
                setTimeout(() => {
                  dispatch({ type: 'HIGHLIGHT_ENTITY', payload: null });
                }, 1600);
              }}
            />
          )}
          
          {activeTab === 'skills' && (
            <SkillsTab character={character} onRoll={handleSkillRoll} dispatch={dispatch} hudSettings={hudSettings} corner={corner} />
          )}
          
          {activeTab === 'inventory' && (
            <InventoryTab character={character} />
          )}
          
          {activeTab === 'equipment' && (
            <EquipmentTab 
              character={character} 
              onOpenManagement={() => setShowEquipment(true)} 
              crowdFavor={crowdFavor}
              gauntletMode={state.gauntletModeActive}
            />
          )}
          
          {activeTab === 'spells' && (
            <SpellsTab 
              character={character} 
              onOpenSpellPrep={() => setShowSpellPrep(true)}
              isRestPhase={isRestPhase}
              corner={corner}
              isRotated={isRotated}
            />
          )}
          
          {activeTab === 'actions' && (
            <ActionsTab 
              character={character}
              isCurrentTurn={isCurrentTurn}
              onAction={handleAction}
              gauntletMode={state.gauntletModeActive}
              itemsAtPosition={itemsAtPosition}
              dispatch={dispatch}
              corner={corner}
              isRotated={isRotated}
            />
          )}
        </div>
        
        {/* Level Up Slide-out */}
        {showLevelUp && pendingLevelUp && (
          <SlideOutPanel
            title="Level Up!"
            direction={getSlideDirection(corner)}
            onClose={() => setShowLevelUp(false)}
            className="level-up-slideout"
          >
            <LevelUpPanel
              character={character}
              newLevel={pendingLevelUp}
              onConfirmLevelUp={handleConfirmLevelUp}
              onClose={() => setShowLevelUp(false)}
            />
          </SlideOutPanel>
        )}
        
        {/* Equipment Management Slide-out */}
        {showEquipment && (
          <SlideOutPanel
            title="Equipment"
            direction={getSlideDirection(corner)}
            onClose={() => setShowEquipment(false)}
            className="equipment-slideout"
          >
            <EquipmentManagementPanel
              character={character}
              onEquip={handleEquip}
              onUnequip={handleUnequip}
              onClose={() => setShowEquipment(false)}
            />
          </SlideOutPanel>
        )}
        
        {/* Spell Preparation Slide-out */}
        {showSpellPrep && (
          <SlideOutPanel
            title="Spell Preparation"
            direction={getSlideDirection(corner)}
            onClose={() => setShowSpellPrep(false)}
            className="spell-prep-slideout"
          >
            <SpellPreparationPanel
              character={character}
              onPrepareSpells={handlePrepareSpells}
              onClose={() => setShowSpellPrep(false)}
              isRestPhase={isRestPhase}
            />
          </SlideOutPanel>
        )}
        
        {/* Merchant Slide-out */}
        {showMerchant && (
          <SlideOutPanel
            title="Merchant"
            direction={getSlideDirection(corner)}
            onClose={() => setShowMerchant(false)}
            className="merchant-slideout"
          >
            <MerchantPanel
              character={character}
              onBuyItem={handleBuyItem}
              onSellItem={handleSellItem}
              onClose={() => setShowMerchant(false)}
            />
          </SlideOutPanel>
        )}
        
        {/* Showboat Slide-out */}
        {showShowboat && (
          <SlideOutPanel
            title="Showboat"
            direction={getSlideDirection(corner)}
            corner={corner}
            isRotated={isRotated}
            hudRef={hudRef}
            onClose={() => setShowShowboat(false)}
            className="showboat-slideout"
          >
            <ShowboatPanel
              character={character}
              onClose={() => setShowShowboat(false)}
              onShowboat={(option, roll) => {
                // Log the showboat attempt
                dispatch({
                  type: 'ADD_CHAT_MESSAGE',
                  payload: {
                    sender: character?.name || 'Player',
                    content: `performs "${option.name}" for the crowd!`,
                    type: 'combat',
                    timestamp: Date.now()
                  }
                });
              }}
            />
          </SlideOutPanel>
        )}
        
        {/* Movement Confirmation Panel */}
        {hasPendingMovement && isManualConfirm && (
          <div className={`movement-confirm-panel ${isRotated ? 'rotated' : ''}`}>
            <div className="movement-confirm-content">
              <div className="movement-confirm-info">
                <span className="movement-confirm-icon">🏃</span>
                <span className="movement-confirm-distance">
                  Moved {getMovementDistance()} ft
                </span>
                <span className="movement-confirm-timer">
                  {Math.ceil(movementTimeRemaining / 1000)}s
                </span>
              </div>
              {/* Timeout Progress Bar */}
              <div className="movement-timeout-bar">
                <div 
                  className="movement-timeout-fill"
                  style={{ width: `${getTimeoutProgress()}%` }}
                />
              </div>
              <div className="movement-confirm-buttons">
                <button
                  className="movement-confirm-btn confirm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleConfirmMovement();
                  }}
                  title="Confirm Movement"
                >
                  ✓ Confirm
                </button>
                <button
                  className="movement-confirm-btn cancel"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCancelMovement();
                  }}
                  title="Cancel Movement"
                >
                  ✕ Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Touch Keyboard */}
      {showKeyboard && (
        <TouchKeyboard
          value={keyboardValue}
          onChange={setKeyboardValue}
          onSubmit={(val) => {
            // Send chat message
            if (val.trim()) {
              dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                  sender: character?.name || 'Player',
                  content: val,
                  type: 'chat',
                  timestamp: Date.now()
                }
              });
            }
            setShowKeyboard(false);
            setKeyboardValue('');
          }}
          onClose={() => setShowKeyboard(false)}
          position={(corner === 'topLeft' || corner === 'topRight') ? 'top' : 'bottom'}
          placeholder="Type a message..."
          keyboardId={`hud-${corner}`}
        />
      )}
      
      {/* Manual Roll Prompt */}
      {manualRoll && (
        <ManualRollPrompt
          type={manualRoll.type}
          dice={manualRoll.dice}
          bonus={manualRoll.bonus}
          mode={manualRoll.mode}
          onConfirm={confirmManualRoll}
          onCancel={() => setManualRoll(null)}
        />
      )}
      
      {/* Rest Activities Panel - Shows during rest phase next to HUD */}
      {isRestPhase && showRestActivities && character && (
        <RestActivitiesPanel
          corner={corner}
          character={character}
          onClose={() => setShowRestActivities(false)}
          onOpenMerchant={() => setShowMerchant(true)}
          onOpenTavern={() => setShowTavern(true)}
          onOpenWalkGrounds={() => setShowWalkGrounds(true)}
          onOpenSponsors={() => setShowSponsors(true)}
          onOpenStorage={() => setShowStorage(true)}
        />
      )}
      
      {/* Tavern Panel */}
      {showTavern && character && (
        <TavernPanel
          corner={corner}
          character={character}
          onClose={() => setShowTavern(false)}
        />
      )}
      
      {/* Walk the Grounds Panel */}
      {showWalkGrounds && character && (
        <WalkTheGroundsPanel
          corner={corner}
          character={character}
          onClose={() => setShowWalkGrounds(false)}
        />
      )}
      
      {/* Sponsors Panel */}
      {showSponsors && character && (
        <SponsorDialoguePanel
          corner={corner}
          character={character}
          onClose={() => setShowSponsors(false)}
        />
      )}
      
      {/* Storage Panel */}
      {showStorage && character && (
        <StoragePanel
          corner={corner}
          character={character}
          onClose={() => setShowStorage(false)}
        />
      )}
    </>
  );
};

// Combat Message Component - displays combat messages with roll data
const CombatMessage = ({ message }) => {
  const { sender, content, rollData, timestamp } = message;
  
  // Format timestamp
  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  return (
    <div className="combat-message">
      <div className="combat-message-header">
        <span className="combat-sender">{sender}</span>
        <span className="combat-timestamp">{formatTime(timestamp)}</span>
      </div>
      <div className="combat-action">{content}</div>
      {rollData && (
        <div className="combat-roll">
          <span className="roll-dice">{rollData.dice}</span>
          <span className="roll-result">
            <span className="roll-values">[{Array.isArray(rollData.rolls) ? rollData.rolls.join(', ') : rollData.rolls}]</span>
            {rollData.modifier !== 0 && rollData.modifier !== undefined && (
              <span className="roll-modifier">
                {rollData.modifier > 0 ? ` + ${rollData.modifier}` : ` - ${Math.abs(rollData.modifier)}`}
              </span>
            )}
            <span className="roll-equals"> = </span>
            <strong className={`roll-total ${rollData.isCrit ? 'crit' : ''} ${rollData.isFumble ? 'fumble' : ''}`}>
              {rollData.total}
            </strong>
            {rollData.isCrit && <span className="roll-crit-label">CRIT!</span>}
            {rollData.isFumble && <span className="roll-fumble-label">FUMBLE!</span>}
          </span>
          {rollData.damage && (
            <div className="roll-damage">
              <span className="damage-label">Damage:</span>
              <span className="damage-value">{rollData.damage}</span>
              {rollData.damageType && <span className="damage-type">{rollData.damageType}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Chat Tab Component
const ChatTab = ({ character, state, dispatch, subTab, setSubTab, onOpenKeyboard, corner, isRotated }) => {
  const allMessages = state.rightPanel?.chatLogs || [];
  const diceRolls = state.rightPanel?.diceRolls || [];
  const messagesRef = useRef(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null); // 'chat', 'dice', or 'combat'
  
  // Apply drag scroll to messages container
  useDragScroll({
    containerRef: messagesRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });
  
  // Filter messages based on sub-tab
  const filteredMessages = useMemo(() => {
    switch (subTab) {
      case 'chat':
        // Show general chat messages (not combat or roll types)
        return allMessages.filter(msg => 
          msg.type !== 'combat' && msg.type !== 'roll' && msg.type !== 'dice'
        );
      case 'dice':
        // Show dice rolls and roll-type messages
        const rollMessages = allMessages.filter(msg => 
          msg.type === 'roll' || msg.type === 'dice'
        );
        // Also include dice rolls from the separate diceRolls array
        const formattedDiceRolls = diceRolls.map((roll, idx) => ({
          id: `dice-${idx}`,
          type: 'dice',
          sender: roll.roller || 'System',
          content: `${roll.type || 'Roll'}: ${roll.result}`,
          rollData: roll.rollData,
          timestamp: roll.timestamp
        }));
        return [...rollMessages, ...formattedDiceRolls].sort((a, b) => 
          (a.timestamp || 0) - (b.timestamp || 0)
        );
      case 'combat':
        // Show combat messages only
        return allMessages.filter(msg => msg.type === 'combat');
      default:
        return allMessages;
    }
  }, [allMessages, diceRolls, subTab]);
  
  // Get message counts for badges
  const combatCount = allMessages.filter(msg => msg.type === 'combat').length;
  const diceCount = allMessages.filter(msg => msg.type === 'roll' || msg.type === 'dice').length + diceRolls.length;
  
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [filteredMessages]);
  
  // Get empty state message based on sub-tab
  const getEmptyMessage = () => {
    switch (subTab) {
      case 'chat':
        return 'Welcome to The Gauntlet!';
      case 'dice':
        return 'No dice rolls yet. Roll some dice!';
      case 'combat':
        return 'No combat actions yet. Start fighting!';
      default:
        return 'No messages';
    }
  };
  
  // Handle clearing logs for specific sub-tab
  const handleClearLogs = (type) => {
    if (dispatch) {
      dispatch({
        type: 'CLEAR_HUD_LOGS',
        payload: {
          logType: type,
          characterId: character?.id
        }
      });
    }
    setShowDeleteConfirm(null);
  };
  
  // Get trash icon style - rotated 180° for top HUDs
  const getTrashIconStyle = () => {
    return isRotated ? { transform: 'rotate(180deg)' } : {};
  };
  
  return (
    <div className="chat-tab-content">
      <div className="chat-sub-tabs">
        <button 
          className={`chat-sub-tab ${subTab === 'chat' ? 'active' : ''}`}
          onClick={() => setSubTab('chat')}
        >
          Chat
        </button>
        <button 
          className="chat-sub-tab-trash"
          onClick={() => setShowDeleteConfirm('chat')}
          title="Clear chat log"
          style={getTrashIconStyle()}
        >
          🗑️
        </button>
        
        <button 
          className={`chat-sub-tab ${subTab === 'dice' ? 'active' : ''}`}
          onClick={() => setSubTab('dice')}
        >
          Dice
          {diceCount > 0 && <span className="chat-sub-tab-badge">{diceCount}</span>}
        </button>
        <button 
          className="chat-sub-tab-trash"
          onClick={() => setShowDeleteConfirm('dice')}
          title="Clear dice log"
          style={getTrashIconStyle()}
        >
          🗑️
        </button>
        
        <button 
          className={`chat-sub-tab ${subTab === 'combat' ? 'active' : ''}`}
          onClick={() => setSubTab('combat')}
        >
          Combat
          {combatCount > 0 && <span className="chat-sub-tab-badge combat">{combatCount}</span>}
        </button>
        <button 
          className="chat-sub-tab-trash"
          onClick={() => setShowDeleteConfirm('combat')}
          title="Clear combat log"
          style={getTrashIconStyle()}
        >
          🗑️
        </button>
      </div>
      
      {/* Delete Confirmation Prompt */}
      {showDeleteConfirm && (
        <div className="chat-delete-confirm">
          <span>Clear {showDeleteConfirm} log?</span>
          <button 
            className="chat-delete-yes"
            onClick={() => handleClearLogs(showDeleteConfirm)}
          >
            Yes
          </button>
          <button 
            className="chat-delete-no"
            onClick={() => setShowDeleteConfirm(null)}
          >
            No
          </button>
        </div>
      )}
      
      <div className="chat-messages" ref={messagesRef}>
        {filteredMessages.length === 0 && (
          <div className="chat-message system">{getEmptyMessage()}</div>
        )}
        {filteredMessages.map((msg, i) => {
          // Use CombatMessage component for combat messages
          if (msg.type === 'combat') {
            return <CombatMessage key={msg.id || i} message={msg} />;
          }
          
          // Use special rendering for dice/roll messages
          if (msg.type === 'dice' || msg.type === 'roll') {
            return (
              <div key={msg.id || i} className="chat-message dice-roll">
                <span className="chat-message-sender">{msg.sender}:</span>
                <span className="dice-roll-content">{msg.content || msg.text}</span>
                {msg.rollData && (
                  <div className="dice-roll-details">
                    {msg.rollData.dice && <span className="roll-notation">{msg.rollData.dice}</span>}
                    {msg.rollData.rolls && (
                      <span className="roll-values">[{Array.isArray(msg.rollData.rolls) ? msg.rollData.rolls.join(', ') : msg.rollData.rolls}]</span>
                    )}
                    {msg.rollData.total !== undefined && (
                      <span className="roll-total">= {msg.rollData.total}</span>
                    )}
                  </div>
                )}
              </div>
            );
          }
          
          // Default message rendering
          return (
            <div key={msg.id || i} className={`chat-message ${msg.type || ''}`}>
              {msg.sender && <span className="chat-message-sender">{msg.sender}:</span>}
              {msg.content || msg.text}
            </div>
          );
        })}
      </div>
      
      <div className="chat-input-area">
        <input 
          type="text"
          className="chat-input"
          placeholder="Type a message..."
          onFocus={onOpenKeyboard}
          readOnly
        />
        <button className="chat-send-btn">Send</button>
      </div>
    </div>
  );
};

// Initiative Tab Component
const InitiativeTab = ({ state, currentCharacter, onHighlightEntity }) => {
  const turnOrder = state.turnOrder || [];
  const animationTimerRef = useRef(null);
  const initiativeRef = useRef(null);
  
  // Add drag scroll to initiative list
  useDragScroll({
    containerRef: initiativeRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });
  
  // Handle entity click to highlight on map
  const handleEntityClick = useCallback((entity) => {
    if (!onHighlightEntity) return;
    
    // Clear any existing animation timer
    if (animationTimerRef.current) {
      clearTimeout(animationTimerRef.current);
      animationTimerRef.current = null;
    }
    
    // Trigger highlight
    onHighlightEntity(entity.id);
  }, [onHighlightEntity]);
  
  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current);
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
  
  return (
    <div className="initiative-tab-content" ref={initiativeRef}>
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
          
          return (
            <div 
              key={entity.id || idx}
              className={`initiative-row ${isCurrent ? 'current' : ''} ${isPlayer ? 'player' : 'enemy'} ${isHighlighted ? 'highlighted' : ''}`}
              onClick={() => handleEntityClick(entity)}
              title={`Click to locate ${entity.name} on map`}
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
                          style={{ width: `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%` }}
                        />
                      </div>
                      <div className="initiative-hp-text">{hp}/{maxHp}</div>
                    </>
                  ) : (
                    <div className="initiative-status">{getHealthStatus(hp, maxHp)}</div>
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

// Skills Tab Component
const SkillsTab = ({ character, onRoll, dispatch, hudSettings, corner }) => {
  const skillsRef = useRef(null);
  
  // Add drag scroll to skills tab
  useDragScroll({
    containerRef: skillsRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });
  
  if (!character) {
    return <div className="chat-message system">Assign a character to view skills.</div>;
  }
  
  const getSkillBonus = (skillKey) => {
    // calculateSkillModifier returns a number directly, not an object
    return calculateSkillModifier(character, skillKey) || 0;
  };
  
  const getProfIndicator = (skillKey) => {
    const skill = character.skills?.[skillKey];
    if (!skill) return { symbol: '○', className: '' };
    if (skill.expertise) return { symbol: '◆', className: 'expertise' };
    if (skill.proficient) return { symbol: '●', className: 'proficient' };
    return { symbol: '○', className: '' };
  };
  
  // Get ability modifier
  const getAbilityMod = (abilityKey) => {
    const score = character.abilityScores?.[abilityKey]?.base || 
                  character.abilityScores?.[abilityKey] || 10;
    return Math.floor((score - 10) / 2);
  };
  
  // Get saving throw modifier
  const getSaveMod = (abilityKey) => {
    const baseMod = getAbilityMod(abilityKey);
    const profBonus = character.proficiencyBonus || Math.ceil(1 + (character.level || 1) / 4);
    const isProficient = character.savingThrows?.[abilityKey]?.proficient || false;
    return isProficient ? baseMod + profBonus : baseMod;
  };
  
  // Check if proficient in saving throw
  const isSaveProficient = (abilityKey) => {
    return character.savingThrows?.[abilityKey]?.proficient || false;
  };
  
  // Handle ability check roll
  const handleAbilityCheck = (abilityLabel, modifier) => {
    onRoll(`${abilityLabel} Check`, modifier);
  };
  
  // Handle saving throw roll
  const handleSavingThrow = (abilityLabel, modifier) => {
    onRoll(`${abilityLabel} Save`, modifier);
  };
  
  return (
    <div className="skills-tab-content">
      {/* Ability Scores Grid */}
      <div className="ability-scores-section">
        <div className="ability-scores-grid">
          {ABILITY_SCORES.map(({ key, abbrev, label }) => {
            const score = character.abilityScores?.[key]?.base || 
                          character.abilityScores?.[key] || 10;
            const mod = getAbilityMod(key);
            const saveMod = getSaveMod(key);
            const saveProf = isSaveProficient(key);
            const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
            const saveModStr = saveMod >= 0 ? `+${saveMod}` : `${saveMod}`;
            
            return (
              <div key={key} className="ability-score-card">
                <div className="ability-abbrev">{abbrev}</div>
                <div className="ability-score-value">{score}</div>
                <div className="ability-mod">{modStr}</div>
                <div className="ability-roll-buttons">
                  <button 
                    className="ability-roll-btn check"
                    onClick={() => handleAbilityCheck(label, mod)}
                    title={`${label} Check`}
                  >
                    🎲
                  </button>
                  <button 
                    className={`ability-roll-btn save ${saveProf ? 'proficient' : ''}`}
                    onClick={() => handleSavingThrow(label, saveMod)}
                    title={`${label} Save (${saveModStr})`}
                  >
                    🛡️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="skills-list">
        {SKILLS_CONFIG.map(({ key, label, ability }) => {
          const bonus = getSkillBonus(key);
          const prof = getProfIndicator(key);
          
          return (
            <div key={key} className="skill-row">
              <span className={`skill-prof ${prof.className}`}>{prof.symbol}</span>
              <span className="skill-name">{label}</span>
              <span className="skill-ability">{ability}</span>
              <span className="skill-bonus">{bonus >= 0 ? `+${bonus}` : bonus}</span>
              <button 
                className="skill-roll-btn"
                onClick={() => onRoll(label, bonus)}
              >
                🎲
              </button>
            </div>
          );
        })}
      </div>
      
      <div className="passive-scores">
        <div className="passive-score">
          <div className="passive-value">{10 + getSkillBonus('perception')}</div>
          <div className="passive-label">Perception</div>
        </div>
        <div className="passive-score">
          <div className="passive-value">{10 + getSkillBonus('insight')}</div>
          <div className="passive-label">Insight</div>
        </div>
        <div className="passive-score">
          <div className="passive-value">{10 + getSkillBonus('investigation')}</div>
          <div className="passive-label">Investigation</div>
        </div>
      </div>
    </div>
  );
};

// Inventory Tab Component
const InventoryTab = ({ character }) => {
  const inventoryRef = useRef(null);
  
  // Add drag scroll to inventory list
  useDragScroll({
    containerRef: inventoryRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });
  
  if (!character) {
    return <div className="chat-message system">Assign a character to view inventory.</div>;
  }
  
  const items = character.inventory?.items || [];
  const gold = character.inventory?.gold || character.gold || 0;
  
  return (
    <div className="inventory-tab-content" ref={inventoryRef}>
      <div className="inventory-header">
        <span>Inventory</span>
        <span className="inventory-gold">💰 {gold} gp</span>
      </div>
      
      <div className="inventory-list">
        {items.length === 0 ? (
          <div className="chat-message system">Inventory is empty.</div>
        ) : (
          items.map((item, i) => (
            <div key={i} className={`inventory-item ${item.rarity || ''}`}>
              <div className="inventory-item-icon">{item.icon || '📦'}</div>
              <div className="inventory-item-details">
                <div className="inventory-item-name">{item.name}</div>
                <div className="inventory-item-desc">{item.description || item.type}</div>
              </div>
              {item.quantity > 1 && (
                <div className="inventory-item-qty">x{item.quantity}</div>
              )}
              <div className="inventory-item-actions">
                <button className="inv-action-btn">Use</button>
                <button className="inv-action-btn">Trade</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Equipment Tab Component
const EquipmentTab = ({ character, onOpenManagement, crowdFavor = 0, gauntletMode = false }) => {
  if (!character) {
    return <div className="chat-message system">Assign a character to view equipment.</div>;
  }
  
  const equipped = character.equipment || character.inventory?.equipped || {};
  
  return (
    <div className="equipment-tab-content">
      {/* Compact Crowd Favor Widget - Gauntlet Mode Only */}
      {gauntletMode && (
        <div className="crowd-favor-compact">
          <span className="crowd-favor-icon">🏟️</span>
          <div className="crowd-favor-bar-compact">
            <div 
              className="crowd-favor-fill-compact"
              style={{ width: `${Math.min(100, crowdFavor)}%` }}
            />
          </div>
          <span className="crowd-favor-value-compact">{crowdFavor}</span>
        </div>
      )}
      
      {/* Manage Equipment Button */}
      <div className="equipment-tab-header">
        <span className="equipment-tab-title">Equipped Items</span>
        <button 
          className="manage-equipment-btn"
          onClick={onOpenManagement}
          title="Open full equipment management"
        >
          ⚙️ Manage
        </button>
      </div>
      
      <div className="equipment-grid">
        {EQUIPMENT_SLOTS.map(({ key, label, icon }) => {
          const item = equipped[key];
          const isEmpty = !item;
          
          return (
            <div 
              key={key}
              className={`equipment-slot ${isEmpty ? 'empty' : ''} ${key === 'body' ? 'full-width' : ''}`}
            >
              <div className="equipment-slot-label">{label}</div>
              <div className="equipment-slot-content">
                <div className="equipment-slot-icon">{item?.icon || icon}</div>
                {item ? (
                  <span className="equipment-slot-name">{item.name}</span>
                ) : (
                  <span className="equipment-slot-empty">Empty</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Get spell school icon (emoji fallback)
const getSchoolIcon = (school) => {
  const schools = {
    'Abjuration': '🛡️',
    'Conjuration': '🌀',
    'Divination': '👁️',
    'Enchantment': '💫',
    'Evocation': '💥',
    'Illusion': '🌫️',
    'Necromancy': '💀',
    'Transmutation': '🔄'
  };
  return schools[school] || '✨';
};

// Calculate cantrip damage scaling based on character level
const getCantripDamageScaling = (characterLevel) => {
  if (characterLevel >= 17) return { dice: 4, label: '4d' };
  if (characterLevel >= 11) return { dice: 3, label: '3d' };
  if (characterLevel >= 5) return { dice: 2, label: '2d' };
  return { dice: 1, label: '1d' };
};

// Spell Info Popup Component - Opens as a floating popup, not dimming the HUD
// Uses portal to render outside HUD for proper positioning
const SpellInfoPopup = ({ spell, character, corner, isRotated, onClose, onCast }) => {
  const [selectedSlotLevel, setSelectedSlotLevel] = useState(spell.level || 1);
  const popupRef = useRef(null);
  const spellcasting = character?.spellcasting || {};
  const slots = spellcasting.spellSlots || {};
  const usedSlots = spellcasting.usedSlots || {};
  
  // Determine popup position based on HUD corner
  const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
  
  // Get available slots at each level
  const availableSlots = useMemo(() => {
    const result = {};
    for (let level = spell.level || 1; level <= 9; level++) {
      const total = slots[level] || 0;
      const used = usedSlots[level] || 0;
      if (total > 0) {
        result[level] = { total, used, remaining: total - used };
      }
    }
    return result;
  }, [slots, usedSlots, spell.level]);
  
  // Check if it's a cantrip
  const isCantrip = (spell.level || 0) === 0;
  const characterLevel = character?.level || 1;
  const cantripScaling = getCantripDamageScaling(characterLevel);
  
  // Get spell icon
  const iconPath = getSpellIcon(spell);
  
  // Format spell duration
  const formatDuration = () => {
    const dur = spell.duration?.[0];
    if (!dur) return 'Instantaneous';
    if (dur.concentration) {
      const amount = dur.duration?.amount || 1;
      const type = dur.duration?.type || 'minute';
      return `Concentration, up to ${amount} ${type}${amount > 1 ? 's' : ''}`;
    }
    if (dur.type === 'instant') return 'Instantaneous';
    if (dur.duration?.amount) {
      return `${dur.duration.amount} ${dur.duration.type}${dur.duration.amount > 1 ? 's' : ''}`;
    }
    return dur.type || 'Instantaneous';
  };
  
  // Format spell range
  const formatRange = () => {
    const range = spell.range;
    if (!range) return 'Touch';
    if (range.distance?.type === 'self') return 'Self';
    if (range.distance?.amount) {
      return `${range.distance.amount} ${range.distance.type || 'feet'}`;
    }
    return range.type || 'Touch';
  };
  
  // Format components
  const formatComponents = () => {
    const comps = [];
    if (spell.components?.v) comps.push('V');
    if (spell.components?.s) comps.push('S');
    if (spell.components?.m) {
      const mat = typeof spell.components.m === 'string' ? spell.components.m : 'material';
      comps.push(`M (${mat})`);
    }
    return comps.join(', ') || 'None';
  };
  
  // Handle cast
  const handleCast = () => {
    onCast(spell, isCantrip ? 0 : selectedSlotLevel);
    onClose();
  };
  
  // Check if can cast
  const canCast = isCantrip || (availableSlots[selectedSlotLevel]?.remaining > 0);
  
  // Handle click outside to close - but don't dim
  const handleBackdropClick = (e) => {
    if (popupRef.current && !popupRef.current.contains(e.target)) {
      onClose();
    }
  };
  
  // Prevent propagation to avoid closing when clicking inside popup
  const handlePopupClick = (e) => {
    e.stopPropagation();
  };
  
  const positionClasses = [
    'spell-info-popup', corner,
    isRotated ? 'rotated' : '',
    isLeftHud ? 'position-right' : 'position-left'
  ].filter(Boolean).join(' ');
  
  // Use portal to render outside the HUD's overflow container
  // Transparent backdrop allows HUD to remain visible and usable
  return createPortal(
    <div 
      className="spell-info-backdrop"
      onClick={handleBackdropClick}
      onTouchEnd={handleBackdropClick}
    >
      <div 
        ref={popupRef}
        className={positionClasses}
        onClick={handlePopupClick}
        onTouchEnd={handlePopupClick}
      >
        {/* Header */}
        <div className="spell-info-header">
          <div className="spell-info-title">
            <img 
              src={iconPath} 
              alt={spell.name}
              className="spell-info-icon"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
            <span className="spell-info-icon-fallback" style={{display: 'none'}}>
              {getSchoolIcon(spell.school)}
            </span>
            <span className="spell-info-name">{spell.name}</span>
          </div>
          <button className="spell-info-close" onClick={onClose}>✕</button>
        </div>
        
        {/* Spell Details */}
        <div className="spell-info-content">
          <div className="spell-info-row">
            <span className="spell-info-label">Level:</span>
            <span className="spell-info-value">
              {isCantrip ? 'Cantrip' : `${spell.level}${spell.level === 1 ? 'st' : spell.level === 2 ? 'nd' : spell.level === 3 ? 'rd' : 'th'} Level`}
            </span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">School:</span>
            <span className="spell-info-value">{spell.school}</span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Casting Time:</span>
            <span className="spell-info-value">
              {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
            </span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Range:</span>
            <span className="spell-info-value">{formatRange()}</span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Components:</span>
            <span className="spell-info-value">{formatComponents()}</span>
          </div>
          
          <div className="spell-info-row">
            <span className="spell-info-label">Duration:</span>
            <span className="spell-info-value">{formatDuration()}</span>
          </div>
          
          {/* Tags */}
          <div className="spell-info-tags">
            {spell.concentration && (
              <span className="spell-info-tag concentration">🎯 Concentration</span>
            )}
            {spell.ritual && (
              <span className="spell-info-tag ritual">📖 Ritual</span>
            )}
            {isCantrip && (
              <span className="spell-info-tag cantrip-scaling">
                ⚡ Scales: {cantripScaling.label} at level {characterLevel}
              </span>
            )}
          </div>
          
          {/* Description */}
          <div className="spell-info-description">
            {spell.entries?.map((entry, i) => (
              <p key={i}>
                {typeof entry === 'string' ? entry : 
                 entry.entries?.join(' ') || 
                 JSON.stringify(entry)}
              </p>
            ))}
          </div>
          
          {/* Higher Level */}
          {spell.entriesHigherLevel && (
            <div className="spell-info-higher-level">
              <strong>At Higher Levels:</strong>
              {spell.entriesHigherLevel.map((entry, i) => (
                <p key={i}>
                  {typeof entry === 'string' ? entry :
                   entry.entries?.join(' ') || ''}
                </p>
              ))}
            </div>
          )}
        </div>
        
        {/* Slot Selection & Cast Button */}
        <div className="spell-info-actions">
          {!isCantrip && Object.keys(availableSlots).length > 0 && (
            <div className="slot-selection">
              <span className="slot-selection-label">Cast at level:</span>
              <div className="slot-buttons">
                {Object.entries(availableSlots).map(([level, data]) => (
                  <button
                    key={level}
                    className={`slot-btn ${parseInt(level) === selectedSlotLevel ? 'selected' : ''} ${data.remaining === 0 ? 'empty' : ''}`}
                    onClick={() => setSelectedSlotLevel(parseInt(level))}
                    disabled={data.remaining === 0}
                    title={`Level ${level}: ${data.remaining}/${data.total} slots remaining`}
                  >
                    {level}
                    <span className="slot-remaining">({data.remaining})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          
          <button 
            className={`cast-spell-btn ${!canCast ? 'disabled' : ''}`}
            onClick={handleCast}
            disabled={!canCast}
          >
            {isCantrip ? '✨ Cast Cantrip' : `✨ Cast at Level ${selectedSlotLevel}`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

// Spell Compendium Popup Component - Full compendium view for long-press
// Uses portal to render outside HUD for proper positioning
// Does NOT dim the HUD - uses transparent backdrop for click-outside-to-close
const SpellCompendiumPopup = ({ spell, corner, isRotated, onClose }) => {
  const popupRef = useRef(null);
  
  // Determine popup position based on HUD corner
  const isLeftHud = corner === 'bottomLeft' || corner === 'topLeft';
  const isTopHud = corner === 'topLeft' || corner === 'topRight';
  
  // Get school display name
  const getSchoolDisplay = (school) => {
    const schoolMap = {
      'A': 'Abjuration', 'C': 'Conjuration', 'D': 'Divination',
      'E': 'Enchantment', 'I': 'Illusion', 'N': 'Necromancy',
      'T': 'Transmutation', 'V': 'Evocation'
    };
    return schoolMap[school] || school;
  };
  
  const getLevelDisplay = (level) => {
    if (level === 0) return 'Cantrip';
    const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
    return `${level}${suffix} Level`;
  };
  
  const formatDuration = () => {
    const dur = spell.duration?.[0];
    if (!dur) return 'Instantaneous';
    if (dur.concentration) {
      const amount = dur.duration?.amount || 1;
      const type = dur.duration?.type || 'minute';
      return `Concentration, up to ${amount} ${type}${amount > 1 ? 's' : ''}`;
    }
    if (dur.type === 'instant') return 'Instantaneous';
    if (dur.duration?.amount) {
      return `${dur.duration.amount} ${dur.duration.type}${dur.duration.amount > 1 ? 's' : ''}`;
    }
    return dur.type || 'Instantaneous';
  };
  
  const formatRange = () => {
    const range = spell.range;
    if (!range) return 'Touch';
    if (range.distance?.type === 'self') return 'Self';
    if (range.distance?.amount) return `${range.distance.amount} ${range.distance.type || 'feet'}`;
    return range.type || 'Touch';
  };
  
  const formatComponents = () => {
    const comps = [];
    if (spell.components?.v) comps.push('V');
    if (spell.components?.s) comps.push('S');
    if (spell.components?.m) {
      const mat = typeof spell.components.m === 'string' ? spell.components.m : 'material';
      comps.push(`M (${mat})`);
    }
    return comps.join(', ') || 'None';
  };
  
  // Handle click outside to close - but don't dim
  const handleBackdropClick = (e) => {
    if (popupRef.current && !popupRef.current.contains(e.target)) {
      onClose();
    }
  };
  
  // Prevent propagation to avoid closing when clicking inside popup
  const handlePopupClick = (e) => {
    e.stopPropagation();
  };
  
  const positionClasses = [
    'spell-compendium-popup', corner,
    isRotated ? 'rotated' : '',
    isLeftHud ? 'position-right' : 'position-left'
  ].filter(Boolean).join(' ');
  
  // Use portal to render outside the HUD's overflow container
  // Transparent backdrop allows HUD to remain visible and usable
  return createPortal(
    <div 
      className="spell-compendium-backdrop"
      onClick={handleBackdropClick}
      onTouchEnd={handleBackdropClick}
    >
      <div 
        ref={popupRef}
        className={positionClasses}
        onClick={handlePopupClick}
        onTouchEnd={handlePopupClick}
      >
        <div className="spell-compendium-header">
          <div className="spell-compendium-title">
            <img src={getSpellIcon(spell)} alt={spell.name} className="spell-compendium-icon" onError={(e) => { e.target.style.display = 'none'; }} />
            <span className="spell-compendium-name">{spell.name}</span>
          </div>
          <button className="spell-compendium-close" onClick={onClose}>✕</button>
        </div>
        <div className="spell-compendium-content fablecraft-scrollbar">
          <div className="spell-compendium-subtitle">{getLevelDisplay(spell.level)} {getSchoolDisplay(spell.school)}</div>
          <div className="spell-compendium-stats">
            <div className="spell-stat-row"><span className="spell-stat-label">⏱ Casting Time:</span><span className="spell-stat-value">{spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}</span></div>
            <div className="spell-stat-row"><span className="spell-stat-label">📍 Range:</span><span className="spell-stat-value">{formatRange()}</span></div>
            <div className="spell-stat-row"><span className="spell-stat-label">🔮 Components:</span><span className="spell-stat-value">{formatComponents()}</span></div>
            <div className="spell-stat-row"><span className="spell-stat-label">⏳ Duration:</span><span className="spell-stat-value">{formatDuration()}</span></div>
          </div>
          <div className="spell-compendium-tags">
            {spell.concentration && <span className="spell-compendium-tag concentration">🎯 Concentration</span>}
            {spell.ritual && <span className="spell-compendium-tag ritual">📖 Ritual</span>}
          </div>
          <div className="spell-compendium-section">
            <h3>Description</h3>
            <div className="spell-compendium-text">
              {spell.entries?.map((entry, i) => <p key={i}>{typeof entry === 'string' ? entry : entry.entries?.join(' ') || JSON.stringify(entry)}</p>)}
            </div>
          </div>
          {spell.entriesHigherLevel && (
            <div className="spell-compendium-section higher-level">
              <h3>At Higher Levels</h3>
              <div className="spell-compendium-text">
                {spell.entriesHigherLevel.map((entry, i) => <p key={i}>{typeof entry === 'string' ? entry : entry.entries?.join(' ') || ''}</p>)}
              </div>
            </div>
          )}
          {spell.classes?.fromClassList && (
            <div className="spell-compendium-section">
              <h3>Classes</h3>
              <div className="spell-compendium-classes">{spell.classes.fromClassList.map((cls, idx) => <span key={idx} className="spell-class-tag">{cls.name}</span>)}</div>
            </div>
          )}
          <div className="spell-compendium-footer"><span className="spell-compendium-source">Source: {spell.source}{spell.page && ` • Page ${spell.page}`}</span></div>
        </div>
      </div>
    </div>,
    document.body
  );
};

// Spells Tab Component
const SpellsTab = ({ character, onOpenSpellPrep, isRestPhase, corner, isRotated }) => {
  const { dispatch } = useGame();
  const [showSpellInfo, setShowSpellInfo] = useState(null);
  const [showCompendiumPopup, setShowCompendiumPopup] = useState(null);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);
  
  if (!character) {
    return <div className="chat-message system">Assign a character to view spells.</div>;
  }
  
  const spellcasting = character.spellcasting;
  if (!spellcasting?.knownSpells?.length && !spellcasting?.ability) {
    return <div className="chat-message system">No spells available.</div>;
  }
  
  const slots = spellcasting.spellSlots || {};
  const usedSlots = spellcasting.usedSlots || {};
  
  // Check if character is a prepared caster
  const characterClass = character?.characterClass || character?.class || '';
  const isPreparedCaster = ['Cleric', 'Druid', 'Paladin', 'Wizard'].some(c => 
    characterClass.toLowerCase().includes(c.toLowerCase())
  );
  
  // Get character level for cantrip scaling
  const characterLevel = character?.level || 1;
  const cantripScaling = getCantripDamageScaling(characterLevel);
  
  // Group spells by level
  const spellsByLevel = {};
  (spellcasting.knownSpells || []).forEach(spell => {
    const level = spell.level || 0;
    if (!spellsByLevel[level]) spellsByLevel[level] = [];
    spellsByLevel[level].push(spell);
  });
  
  // Handle spell cast
  const handleCastSpell = (spell, slotLevel) => {
    // Dispatch spell casting action
    dispatch({
      type: 'START_SPELL_TARGETING',
      payload: {
        spell,
        slotLevel,
        casterId: character.id,
        casterName: character.name
      }
    });
    
    // Log the casting initiation
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name,
        content: `is casting ${spell.name}${slotLevel > 0 ? ` at level ${slotLevel}` : ''}...`,
        type: 'system',
        timestamp: Date.now()
      }
    });
  };
  
  // Quick cast without opening modal (for cantrips)
  const handleQuickCast = (spell) => {
    if ((spell.level || 0) === 0) {
      handleCastSpell(spell, 0);
    } else {
      setShowSpellInfo(spell);
    }
  };
  
  // Long-press handlers for Info button
  const handleInfoMouseDown = (spell, e) => {
    e.preventDefault();
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowCompendiumPopup(spell);
    }, 500);
  };
  
  const handleInfoMouseUp = (spell, e) => {
    e.preventDefault();
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (!isLongPressRef.current) {
      setShowSpellInfo(spell);
    }
    isLongPressRef.current = false;
  };
  
  const handleInfoMouseLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };
  
  const handleInfoTouchStart = (spell) => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setShowCompendiumPopup(spell);
    }, 500);
  };
  
  const handleInfoTouchEnd = (spell, e) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (!isLongPressRef.current) {
      e.preventDefault();
      setShowSpellInfo(spell);
    }
    isLongPressRef.current = false;
  };
  
  // Check if spell can be cast
  const canCastSpellCheck = (spell) => {
    const level = spell.level || 0;
    if (level === 0) return true; // Cantrips always available
    
    // Check if there's an available slot at this level or higher
    for (let l = level; l <= 9; l++) {
      const total = slots[l] || 0;
      const used = usedSlots[l] || 0;
      if (total - used > 0) return true;
    }
    return false;
  };
  
  return (
    <div className="spells-tab-content">
      {/* Spell Preparation Header */}
      <div className="spells-tab-header">
        <span className="spells-tab-title">Spells</span>
        {isPreparedCaster && (
          <button 
            className={`prepare-spells-btn ${isRestPhase ? 'available' : 'disabled'}`}
            onClick={onOpenSpellPrep}
            disabled={!isRestPhase}
            title={isRestPhase ? "Prepare your spells" : "Can only prepare spells during rest"}
          >
            📚 {isRestPhase ? 'Prepare' : 'Prep (Rest)'}
          </button>
        )}
      </div>
      
      {/* Spell Slots */}
      {Object.keys(slots).length > 0 && (
        <div className="spell-slots-section">
          <div className="spell-slots-title">Spell Slots</div>
          <div className="spell-slots-row">
            {Object.entries(slots).map(([level, total]) => {
              const used = usedSlots[level] || 0;
              const remaining = total - used;
              
              return (
                <div key={level} className="spell-slot-level">
                  <span className="spell-slot-label">{level}:</span>
                  <div className="spell-slot-dots">
                    {Array.from({ length: total }, (_, i) => (
                      <div 
                        key={i}
                        className={`spell-slot-dot ${i >= remaining ? 'used' : ''}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {/* Spells List */}
      <div className="spells-list-section">
        {Object.entries(spellsByLevel)
          .sort(([a], [b]) => parseInt(a) - parseInt(b))
          .map(([level, spells]) => {
            const isCantrip = level === '0';
            
            return (
              <div key={level} className="spell-level-group">
                <div className="spell-level-header">
                  {isCantrip ? `Cantrips (${cantripScaling.label})` : `Level ${level}`}
                </div>
                {spells.map((spell, i) => {
                  const iconPath = getSpellIcon(spell);
                  const canCast = canCastSpellCheck(spell);
                  
                  return (
                    <div 
                      key={spell.id || i} 
                      className={`spell-row ${!canCast ? 'no-slots' : ''}`}
                    >
                      <div className="spell-icon-container">
                        <img 
                          src={iconPath}
                          alt={spell.name}
                          className="spell-icon-img"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.nextSibling) {
                              e.target.nextSibling.style.display = 'flex';
                            }
                          }}
                        />
                        <span className="spell-icon-fallback" style={{display: 'none'}}>
                          {getSchoolIcon(spell.school)}
                        </span>
                      </div>
                      <div className="spell-details">
                        <div className="spell-name">
                          {spell.name}
                          {spell.concentration && <span className="spell-conc-indicator">🎯</span>}
                          {spell.ritual && <span className="spell-ritual-indicator">📖</span>}
                        </div>
                        <div className="spell-meta">
                          {spell.school} • {spell.time?.[0]?.number || 1} {spell.time?.[0]?.unit || 'action'}
                        </div>
                      </div>
                      <div className="spell-actions">
                        <button 
                          className={`spell-action-btn cast ${!canCast ? 'disabled' : ''}`}
                          onClick={() => handleQuickCast(spell)}
                          disabled={!canCast}
                          title={canCast ? (isCantrip ? 'Cast cantrip' : 'Select slot and cast') : 'No spell slots available'}
                        >
                          Cast
                        </button>
                        <button 
                          className="spell-action-btn info"
                          onMouseDown={(e) => handleInfoMouseDown(spell, e)}
                          onMouseUp={(e) => handleInfoMouseUp(spell, e)}
                          onMouseLeave={handleInfoMouseLeave}
                          onTouchStart={() => handleInfoTouchStart(spell)}
                          onTouchEnd={(e) => handleInfoTouchEnd(spell, e)}
                          title="Tap for quick info, hold for full compendium"
                        >
                          ℹ️
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
      </div>
      
      {/* Spell Info Popup - Opens as floating popup outside HUD */}
      {showSpellInfo && (
        <SpellInfoPopup
          spell={showSpellInfo}
          character={character}
          corner={corner}
          isRotated={isRotated}
          onClose={() => setShowSpellInfo(null)}
          onCast={handleCastSpell}
        />
      )}
      
      {/* Spell Compendium Window (long-press) - Uses existing compendium component */}
      {showCompendiumPopup && (
        <CompendiumItemWindow
          item={showCompendiumPopup}
          category="spells"
          onClose={() => setShowCompendiumPopup(null)}
          compact={true}
          hudCorner={corner}
          rotated={isRotated}
        />
      )}
    </div>
  );
};

// Actions Tab Component - Dynamic actions based on character equipment, spells, and features
const ActionsTab = ({ character, isCurrentTurn, onAction, gauntletMode, itemsAtPosition = [], dispatch, corner, isRotated }) => {
  // Get all character actions dynamically
  const actions = useMemo(() => {
    return getCharacterActions(character);
  }, [character]);
  
  // Quick action slots state (6 slots)
  const [quickSlots, setQuickSlots] = useState([null, null, null, null, null, null]);
  const [showQuickbarPopout, setShowQuickbarPopout] = useState(false);
  const [showActionSelection, setShowActionSelection] = useState(null);
  
  // Load quick slots from character data or localStorage
  useEffect(() => {
    if (character?.id) {
      const savedSlots = localStorage.getItem(`quickSlots_${character.id}`);
      if (savedSlots) {
        try {
          const parsed = JSON.parse(savedSlots);
          // Validate and restore slots by matching action IDs
          const restoredSlots = parsed.map(savedAction => {
            if (!savedAction) return null;
            // Find matching action in current actions
            const allActions = [
              ...actions.attacks,
              ...actions.cantrips,
              ...actions.spells,
              ...actions.features,
              ...actions.standard,
              ...actions.bonus,
              ...actions.reactions
            ];
            return allActions.find(a => a.id === savedAction.id) || savedAction;
          });
          setQuickSlots(restoredSlots);
        } catch (e) {
          console.warn('Failed to parse quick slots:', e);
        }
      }
    }
  }, [character?.id, actions]);
  
  // Save quick slots when changed
  useEffect(() => {
    if (character?.id && quickSlots.some(s => s !== null)) {
      localStorage.setItem(`quickSlots_${character.id}`, JSON.stringify(quickSlots));
    }
  }, [quickSlots, character?.id]);
  
  // Handle quick slot assignment
  const handleSlotAssign = (index, action) => {
    setQuickSlots(prev => {
      const newSlots = [...prev];
      newSlots[index] = action;
      return newSlots;
    });
    setShowActionSelection(null);
  };
  
  // Handle using a quick slot action
  const handleQuickSlotUse = (action) => {
    if (!isCurrentTurn || !action) return;
    onAction(action.type, action);
  };
  
  // Handle slot long-press for assignment
  const handleSlotLongPress = (index) => {
    setShowActionSelection(index);
  };
  
  // Handle pickup action (FREE action - doesn't consume action economy)
  const handlePickup = (item) => {
    if (!character?.id || !dispatch) return;
    
    // Use reducer action for floor items
    dispatch({
      type: 'PICKUP_FLOOR_ITEM',
      payload: {
        itemId: item.id,
        characterId: character.id
      }
    });
    
    // Log the pickup
    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character.name || 'Character',
        content: `picked up ${item.name}!`,
        type: 'system',
        timestamp: Date.now()
      }
    });
    
    // Also call legacy gauntlet pickup if available
    if (window.gauntletPickupItem) {
      window.gauntletPickupItem(item.id, character.id);
    }
  };
  
  // Helper to get spell slot display
  const getSpellSlotDisplay = (spellLevel) => {
    if (!character?.spellcasting?.spellSlots) return null;
    
    // Find lowest available slot at this level or higher
    for (let level = spellLevel; level <= 9; level++) {
      const slot = character.spellcasting.spellSlots[level];
      if (slot) {
        const current = slot.current !== undefined ? slot.current : slot;
        const max = slot.max !== undefined ? slot.max : slot;
        return { level, current, max };
      }
    }
    return null;
  };
  
  // Gauntlet-specific bonus actions
  const gauntletBonusActions = gauntletMode ? [
    { id: 'showboat', icon: '�', name: 'Showboat', type: 'SHOWBOAT', description: 'Perform for the crowd to gain favor!' }
  ] : [];
  
  // Render an action button
  const renderActionButton = (action, canUse = true, extraInfo = null) => {
    const isDisabled = !isCurrentTurn || !canUse;
    
    return (
      <button
        key={action.id}
        className={`action-btn ${isDisabled ? 'disabled' : ''} ${!canUse ? 'unavailable' : ''}`}
        onClick={() => onAction(action.type, action)}
        disabled={isDisabled}
        title={action.description || action.name}
      >
        <span className="action-icon">{action.icon}</span>
        <span className="action-name">{action.name}</span>
        {extraInfo && <span className="action-extra">{extraInfo}</span>}
      </button>
    );
  };
  
  // Render attack button with bonus info
  const renderAttackButton = (attack) => {
    const bonusStr = attack.attackBonus >= 0 ? `+${attack.attackBonus}` : attack.attackBonus;
    return (
      <button
        key={attack.id}
        className={`action-btn attack-btn ${!isCurrentTurn ? 'disabled' : ''}`}
        onClick={() => onAction(attack.type, attack)}
        disabled={!isCurrentTurn}
        title={attack.description}
      >
        <span className="action-icon">{attack.icon}</span>
        <div className="action-details">
          <span className="action-name">{attack.name}</span>
          <span className="action-stats">{bonusStr} • {attack.damageDice}</span>
        </div>
      </button>
    );
  };
  
  // Render spell button with slot info and proper icons
  const renderSpellButton = (spell, isCantrip = false) => {
    const canCast = spell.spellLevel === 0 || canCastSpell(character, spell.spellLevel);
    const slotInfo = spell.spellLevel > 0 ? getSpellSlotDisplay(spell.spellLevel) : null;
    const iconPath = spell.spell ? getSpellIcon(spell.spell) : null;
    
    return (
      <button
        key={spell.id}
        className={`action-btn ${isCantrip ? 'cantrip-btn' : 'spell-btn'} ${!isCurrentTurn ? 'disabled' : ''} ${!canCast ? 'unavailable' : ''}`}
        onClick={() => onAction(spell.type, spell)}
        disabled={!isCurrentTurn || !canCast}
        title={spell.description}
      >
        <div className="action-spell-icon-container">
          {iconPath ? (
            <>
              <img 
                src={iconPath}
                alt={spell.name}
                className="action-spell-icon-img"
                onError={(e) => {
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) {
                    e.target.nextSibling.style.display = 'flex';
                  }
                }}
              />
              <span className="action-spell-icon-fallback" style={{display: 'none'}}>
                {spell.icon}
              </span>
            </>
          ) : (
            <span className="action-spell-icon-fallback">{spell.icon}</span>
          )}
        </div>
        <div className="action-details">
          <span className="action-name">{spell.name}</span>
          <span className="action-meta">
            {spell.spellLevel > 0 && slotInfo && (
              <span className="spell-slots">L{spell.spellLevel} ({slotInfo.current}/{slotInfo.max})</span>
            )}
            {spell.concentration && <span className="spell-tag conc">C</span>}
          </span>
        </div>
      </button>
    );
  };
  
  // Render feature button with uses
  const renderFeatureButton = (feature) => {
    const canUse = canUseFeature(feature.feature || feature);
    const usesInfo = feature.uses ? `${feature.uses.current}/${feature.uses.max}` : null;
    
    return (
      <button
        key={feature.id}
        className={`action-btn feature-btn ${!isCurrentTurn ? 'disabled' : ''} ${!canUse ? 'unavailable' : ''}`}
        onClick={() => onAction(feature.type, feature)}
        disabled={!isCurrentTurn || !canUse}
        title={feature.description}
      >
        <span className="action-icon">{feature.icon}</span>
        <div className="action-details">
          <span className="action-name">{feature.name}</span>
          {usesInfo && <span className="action-uses">{usesInfo}</span>}
        </div>
      </button>
    );
  };
  
  return (
    <div className="actions-tab-content">
      {/* Movement Button - Always at top */}
      <div className="actions-section movement-section">
        <button
          className={`action-btn move-btn ${!isCurrentTurn ? 'disabled' : ''}`}
          onClick={() => onAction('MOVE')}
          disabled={!isCurrentTurn}
          title="Click to enable movement mode, then click a destination on the map"
        >
          <span className="action-icon">🏃</span>
          <div className="action-details">
            <span className="action-name">Move</span>
            <span className="action-stats">Speed: {typeof character?.speed === 'object' ? (character.speed.walk || 30) : (character?.speed || 30)} ft</span>
          </div>
        </button>
      </div>
      
      {/* Ground Items / Pickup Section - Shows when standing on items */}
      {itemsAtPosition.length > 0 && (
        <div className="actions-section pickup-section">
          <div className="actions-section-title">
            <span className="section-icon">📦</span> Pick Up Items
          </div>
          <div className="actions-list pickup-list">
            {itemsAtPosition.map(item => (
              <button
                key={item.id}
                className="action-btn pickup-btn"
                onClick={() => handlePickup(item)}
                title={`Pick up ${item.name}`}
              >
                <span className="action-icon">{item.icon || getItemTypeIcon(item.type)}</span>
                <div className="action-details">
                  <span className="action-name">{item.name}</span>
                  <span className="action-meta">
                    {item.damage && <span className="item-stat">Dmg: {item.damage}</span>}
                    {item.acBonus && <span className="item-stat">AC +{item.acBonus}</span>}
                    {item.healing && <span className="item-stat">Heal: {item.healing}</span>}
                    {!item.damage && !item.acBonus && !item.healing && (
                      <span className="item-type">{item.type || 'Item'}</span>
                    )}
                  </span>
                </div>
                <span className="pickup-action-label">Pick Up</span>
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Quick Actions Bar - Enhanced with functionality */}
      <div className="quick-actions-bar-container">
        <div className="quick-actions-header">
          <span className="quick-actions-title">⚡ Quick Actions</span>
          <button 
            className="quick-actions-popout-btn"
            onClick={() => setShowQuickbarPopout(true)}
            title="Pop out quickbar"
          >
            📤 Pop Out
          </button>
        </div>
        <div className="quick-actions-bar">
          {quickSlots.map((action, idx) => (
            <QuickActionSlot
              key={idx}
              index={idx}
              action={action}
              onUse={handleQuickSlotUse}
              onLongPress={handleSlotLongPress}
              isCurrentTurn={isCurrentTurn}
            />
          ))}
        </div>
      </div>
      
      {/* Action Selection Modal */}
      <ActionSelectionModal
        isOpen={showActionSelection !== null}
        onClose={() => setShowActionSelection(null)}
        onSelect={(action) => handleSlotAssign(showActionSelection, action)}
        actions={actions}
        slotIndex={showActionSelection}
        isRotated={isRotated}
        currentAction={showActionSelection !== null ? quickSlots[showActionSelection] : null}
      />
      
      {/* Floating Quickbar (Pop-out) */}
      <FloatingQuickbar
        isOpen={showQuickbarPopout}
        onClose={() => setShowQuickbarPopout(false)}
        quickSlots={quickSlots}
        onSlotUse={handleQuickSlotUse}
        onSlotAssign={handleSlotAssign}
        actions={actions}
        isCurrentTurn={isCurrentTurn}
        isRotated={isRotated}
        corner={corner}
        characterName={character?.name}
      />
      
      {/* Attacks Section */}
      {actions.attacks.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">⚔️</span> Attacks
          </div>
          <div className="actions-list">
            {actions.attacks.map(attack => renderAttackButton(attack))}
          </div>
        </div>
      )}
      
      {/* Cantrips Section */}
      {actions.cantrips.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">✨</span> Cantrips
          </div>
          <div className="actions-list">
            {actions.cantrips.map(cantrip => renderSpellButton(cantrip, true))}
          </div>
        </div>
      )}
      
      {/* Spells Section */}
      {actions.spells.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">📖</span> Spells
            {character?.spellcasting?.spellSlots && (
              <span className="spell-slots-summary">
                {Object.entries(character.spellcasting.spellSlots).map(([level, slot]) => {
                  const current = slot.current !== undefined ? slot.current : slot;
                  const max = slot.max !== undefined ? slot.max : slot;
                  if (max === 0) return null;
                  return (
                    <span key={level} className={`slot-indicator ${current === 0 ? 'empty' : ''}`}>
                      {level}:{current}
                    </span>
                  );
                })}
              </span>
            )}
          </div>
          <div className="actions-list">
            {actions.spells.map(spell => renderSpellButton(spell, false))}
          </div>
        </div>
      )}
      
      {/* Class Features Section */}
      {actions.features.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">⭐</span> Features
          </div>
          <div className="actions-list">
            {actions.features.map(feature => renderFeatureButton(feature))}
          </div>
        </div>
      )}
      
      {/* Bonus Actions Section */}
      {(actions.bonus.length > 0 || gauntletBonusActions.length > 0) && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">⚡</span> Bonus Actions
          </div>
          <div className="actions-grid">
            {actions.bonus.map(action => {
              if (action.type === 'CAST_SPELL') return renderSpellButton(action);
              if (action.type === 'USE_FEATURE') return renderFeatureButton(action);
              return renderActionButton(action);
            })}
            {gauntletBonusActions.map(action => renderActionButton(action))}
          </div>
        </div>
      )}
      
      {/* Reactions Section */}
      {actions.reactions.length > 0 && (
        <div className="actions-section">
          <div className="actions-section-title">
            <span className="section-icon">↩️</span> Reactions
          </div>
          <div className="actions-grid">
            {actions.reactions.map(action => {
              if (action.type === 'CAST_SPELL') return renderSpellButton(action);
              if (action.type === 'USE_FEATURE') return renderFeatureButton(action);
              return renderActionButton(action);
            })}
          </div>
        </div>
      )}
      
      {/* Standard Actions Section - Collapsible */}
      <div className="actions-section standard-actions">
        <div className="actions-section-title">
          <span className="section-icon">▶️</span> Standard Actions
        </div>
        <div className="actions-grid compact">
          {actions.standard.map(action => (
            <button
              key={action.id}
              className={`action-btn standard-btn ${!isCurrentTurn ? 'disabled' : ''}`}
              onClick={() => onAction(action.type, action)}
              disabled={!isCurrentTurn}
              title={action.description}
            >
              <span className="action-icon">{action.icon}</span>
              <span className="action-name">{action.name}</span>
            </button>
          ))}
        </div>
      </div>
      
      {/* End Turn */}
      <button
        className="end-turn-btn"
        onClick={() => onAction('END_TURN')}
      >
        ⏹️ End Turn
      </button>
    </div>
  );
};

// Manual Roll Prompt Component
const ManualRollPrompt = ({ type, dice, bonus, mode, onConfirm, onCancel }) => {
  const [value, setValue] = useState(10);
  
  const total = mode === 'manual-raw' ? value + bonus : value;
  
  return (
    <div className="manual-roll-overlay" onClick={onCancel}>
      <div className="manual-roll-prompt" onClick={e => e.stopPropagation()}>
        <div className="manual-roll-title">Manual Roll Required</div>
        <div className="manual-roll-info">
          <div className="manual-roll-type">{type}</div>
          <div className="manual-roll-dice">{dice}</div>
          {mode === 'manual-raw' && (
            <div className="manual-roll-bonus">
              Your Bonus: {bonus >= 0 ? '+' : ''}{bonus}
            </div>
          )}
        </div>
        
        <div className="manual-roll-input-area">
          <button 
            className="manual-roll-adjust-btn"
            onClick={() => setValue(v => Math.max(1, v - 1))}
          >
            −
          </button>
          <input
            type="number"
            className="manual-roll-value"
            value={value}
            onChange={e => setValue(parseInt(e.target.value) || 0)}
            min={1}
            max={20}
          />
          <button 
            className="manual-roll-adjust-btn"
            onClick={() => setValue(v => Math.min(20, v + 1))}
          >
            +
          </button>
        </div>
        
        <div className="manual-roll-total">
          Total: <strong>{total}</strong>
        </div>
        
        <div className="manual-roll-actions">
          <button className="manual-roll-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button className="manual-roll-confirm" onClick={() => onConfirm(value)}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

export default GauntletPlayerHUD;
