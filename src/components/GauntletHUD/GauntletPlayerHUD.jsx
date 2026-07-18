/**
 * GauntletPlayerHUD.jsx
 * Main Player HUD component for Gauntlet mode
 * Supports 4-corner positioning with 180° rotation for shared table play
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import { useGauntletOptional } from '../../context/GauntletContext';
import { calculateAC, calculateSkillModifier } from '../../models/PlayerCharacter';
import { enableInvertedTouchScroll } from '../../utils/invertedTouchScroll';
import { rollHudEventD20 } from '../../utils/hudEventDice';
import TouchKeyboard from './components/TouchKeyboard';
import SlideOutPanel from './components/SlideOutPanel';
import FocusPointsDisplay from './components/FocusPointsDisplay';
import FighterResourceDisplay from './components/FighterResourceDisplay';
import ClericResourceDisplay from './components/ClericResourceDisplay';
import BarbarianResourceDisplay from './components/BarbarianResourceDisplay';
import PaladinResourceDisplay from './components/PaladinResourceDisplay';
import RogueResourceDisplay from './components/RogueResourceDisplay';
import WarlockResourceDisplay from './components/WarlockResourceDisplay';
import SorcererResourceDisplay from './components/SorcererResourceDisplay';
import BardResourceDisplay from './components/BardResourceDisplay';
import DruidResourceDisplay from './components/DruidResourceDisplay';
import WizardResourceDisplay from './components/WizardResourceDisplay';
import RangerResourceDisplay from './components/RangerResourceDisplay';
import SettingsPanel from './panels/SettingsPanel';
import LevelUpPanel from './panels/LevelUpPanel';
import EquipmentManagementPanel from './panels/EquipmentManagementPanel';
import SpellPreparationPanel from './panels/SpellPreparationPanel';
import MerchantPanel from './panels/MerchantPanel';
import ShowboatPanel from './panels/ShowboatPanel';
import RestActivitiesPanel from '../Gauntlet/RestPhase/RestActivitiesPanel';
import TavernPanel from '../Gauntlet/RestPhase/tavern/TavernPanel';
import WalkTheGroundsPanel from '../Gauntlet/RestPhase/encounters/WalkTheGroundsPanel';
import SponsorHubPanel from '../Gauntlet/RestPhase/sponsors/SponsorHubPanel';
import SponsorDialoguePanel from '../Gauntlet/RestPhase/sponsors/SponsorDialoguePanel';
import FactionInquiryPanel from '../Gauntlet/RestPhase/sponsors/FactionInquiryPanel';
import StoragePanel from '../Gauntlet/RestPhase/storage/StoragePanel';
import HudPopup from '../Gauntlet/RestPhase/HudPopup';
import ContributionPopup from '../Gauntlet/Stronghold/ContributionPopup';
import PotionOfferPopup from './components/PotionOfferPopup';
import GroupMissionVotePopup from './components/GroupMissionVotePopup';
import PersonalMissionProgressPopup from './components/PersonalMissionProgressPopup';
import HudTutorialPrompt from './components/HudTutorialPrompt';
import { getHudTutorialStepsForCharacter } from '../Gauntlet/TutorialFight/HudTutorialSteps';

// Import tab components from separate files
import ChatTab from './tabs/ChatTab';
import InitiativeTab from './tabs/InitiativeTab';
import SkillsTab from './tabs/SkillsTab';
import InventoryTab from './tabs/InventoryTab';
import SpellsTab, { EquipmentTab } from './tabs/SpellsTab';
import ActionsTab, { ManualRollPrompt } from './tabs/ActionsTab';

// Import shared constants
import { TabIcons, TabLabels, getSlideDirection } from './hudConstants';

import './GauntletPlayerHUD.css';

const HUD_BASE_WIDTH = 340;
const HUD_DEFAULT_HEIGHT = 500;
const HUD_MINIMIZED_HEIGHT = 128;
const HUD_SAFE_MARGIN = 8;
const HUD_ACTIVITY_COMBAT_TYPES = ['combat', 'system', 'narrative', 'warning', 'damage', 'effect_expired', 'condition_save', 'regeneration', 'feature_use', 'network'];
const HUD_ACTIVITY_DICE_TYPES = ['roll', 'dice'];

const clampValue = (value, min, max) => Math.max(min, Math.min(max, value));

const legacyHudFontSizeToScale = (fontSize) => {
  if (fontSize === 'small') return 0.92;
  if (fontSize === 'large') return 1.12;
  return 1;
};

const normalizeHudFontScale = (value, fontSize) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return legacyHudFontSizeToScale(fontSize);
  return clampValue(numericValue, 0.85, 1.25);
};

const getScaleOffsets = (scale, hudHeight) => ({
  x: HUD_BASE_WIDTH * (1 - scale) / 2,
  y: hudHeight * (1 - scale) / 2
});

const visualToCssPosition = ({ left, top }, scale, hudHeight) => {
  const scaleOffset = getScaleOffsets(scale, hudHeight);
  return {
    x: left - scaleOffset.x,
    y: top - scaleOffset.y
  };
};

const clampHudCssPosition = (position, scale, hudHeight = HUD_DEFAULT_HEIGHT) => {
  if (typeof window === 'undefined') return position;

  const safeScale = Math.max(scale || 0.7, 0.2);
  const scaleOffset = getScaleOffsets(safeScale, hudHeight);
  const visualWidth = HUD_BASE_WIDTH * safeScale;
  const visualHeight = hudHeight * safeScale;
  const minX = HUD_SAFE_MARGIN - scaleOffset.x;
  const minY = HUD_SAFE_MARGIN - scaleOffset.y;
  const maxX = Math.max(minX, window.innerWidth - visualWidth - HUD_SAFE_MARGIN - scaleOffset.x);
  const maxY = Math.max(minY, window.innerHeight - visualHeight - HUD_SAFE_MARGIN - scaleOffset.y);

  return {
    x: clampValue(Number.isFinite(position.x) ? position.x : minX, minX, maxX),
    y: clampValue(Number.isFinite(position.y) ? position.y : minY, minY, maxY)
  };
};

const getCornerAnchoredHudPosition = (corner, scale, hudHeight, rightVisualMargin = HUD_SAFE_MARGIN) => {
  const offset = getScaleOffsets(scale, hudHeight);
  const horizontalAnchor = HUD_SAFE_MARGIN - offset.x;
  const verticalAnchor = HUD_SAFE_MARGIN - offset.y;

  const position = {};
  if (corner === 'topLeft' || corner === 'bottomLeft') {
    position.left = `${horizontalAnchor}px`;
    position.right = 'auto';
  } else {
    position.right = `${rightVisualMargin - offset.x}px`;
    position.left = 'auto';
  }

  if (corner === 'topLeft' || corner === 'topRight') {
    position.top = `${verticalAnchor}px`;
    position.bottom = 'auto';
  } else {
    position.bottom = `${verticalAnchor}px`;
    position.top = 'auto';
  }

  return position;
};

const cleanHudActivityText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

const formatHudActivityKey = (value) => {
  const cleaned = cleanHudActivityText(value).replace(/[_-]+/g, ' ');
  if (!cleaned) return '';
  return cleaned.replace(/\b\w/g, (match) => match.toUpperCase());
};

const getHudActivityTimestamp = (value) => {
  const numericValue = Number(value);
  if (Number.isFinite(numericValue) && numericValue > 0) return numericValue;

  const parsedValue = Date.parse(value);
  return Number.isFinite(parsedValue) ? parsedValue : 0;
};

const withHudActivitySender = (sender, text) => {
  const senderText = cleanHudActivityText(sender);
  const activityText = cleanHudActivityText(text);
  if (!senderText) return activityText;
  if (!activityText) return senderText;
  return `${senderText}: ${activityText}`;
};

const formatHudRollText = (entry) => {
  const rollData = entry?.rollData || entry?.result || {};
  const content = cleanHudActivityText(entry?.content || entry?.purpose || entry?.rollType || 'Roll');
  const total = entry?.total ?? rollData?.total ?? (typeof entry?.result === 'number' ? entry.result : undefined);
  const damage = rollData?.damage;

  if (total !== undefined && damage !== undefined) {
    return `${content}: ${total}, ${damage} damage`;
  }
  if (total !== undefined) {
    return `${content}: ${total}`;
  }
  return content;
};

const formatHudDiceLogEntry = (roll) => {
  const rollSource = roll?.result || roll?.rollData || {};
  const sender = roll?.user || roll?.roller || roll?.character?.name || roll?.sender || 'Dice';
  const purpose = roll?.purpose || roll?.rollType || rollSource?.rollType || roll?.content || 'Roll';
  const targetName = roll?.target || rollSource?.target || roll?.rollData?.target || '';
  const content = targetName ? `${purpose} vs ${targetName}` : purpose;
  const total = roll?.total ?? rollSource?.total ?? (typeof roll?.result === 'number' ? roll.result : undefined);
  const rollData = {
    ...rollSource,
    total
  };

  return {
    sender,
    content,
    rollData,
    timestamp: roll?.timestamp || roll?.id
  };
};

const formatHudCombatLogText = (entry) => {
  const content = cleanHudActivityText(
    entry?.description ||
    entry?.result ||
    entry?.actionName ||
    entry?.message ||
    entry?.content ||
    formatHudActivityKey(entry?.eventType || entry?.type) ||
    'Combat update'
  );
  const sender = entry?.characterName || entry?.actorName || entry?.sourceName || entry?.name;
  return withHudActivitySender(sender, content);
};

const getHudMessageKind = (message) => {
  if (message?.rollData || HUD_ACTIVITY_DICE_TYPES.includes(message?.type)) {
    return { label: 'Roll', tone: 'roll' };
  }
  if (HUD_ACTIVITY_COMBAT_TYPES.includes(message?.type)) {
    return { label: 'Combat', tone: 'combat' };
  }
  if (message?.type === 'chat' || !message?.type) {
    return { label: 'Chat', tone: 'chat' };
  }
  return { label: 'Log', tone: 'log' };
};

const getLatestHudActivity = (state) => {
  const candidates = [];

  const addCandidate = ({ label, tone, text, timestamp, order }) => {
    const cleanText = cleanHudActivityText(text);
    if (!cleanText) return;
    candidates.push({
      label,
      tone,
      text: cleanText,
      title: `${label}: ${cleanText}`,
      timestamp: getHudActivityTimestamp(timestamp),
      order
    });
  };

  (state.rightPanel?.chatLogs || []).forEach((message, index) => {
    const kind = getHudMessageKind(message);
    const text = kind.tone === 'roll'
      ? withHudActivitySender(message?.sender, formatHudRollText(message))
      : withHudActivitySender(message?.sender, message?.content || message?.message || message?.text);

    addCandidate({
      ...kind,
      text,
      timestamp: message?.timestamp || message?.id,
      order: index
    });
  });

  (state.rightPanel?.diceRolls || []).forEach((roll, index) => {
    const formattedRoll = formatHudDiceLogEntry(roll);
    addCandidate({
      label: 'Roll',
      tone: 'roll',
      text: withHudActivitySender(formattedRoll.sender, formatHudRollText(formattedRoll)),
      timestamp: formattedRoll.timestamp,
      order: 10000 + index
    });
  });

  (state.combatLog || []).forEach((entry, index) => {
    addCandidate({
      label: 'Combat',
      tone: 'combat',
      text: formatHudCombatLogText(entry),
      timestamp: entry?.timestamp,
      order: 20000 + index
    });
  });

  return candidates.sort((a, b) => {
    const timestampDelta = (b.timestamp || 0) - (a.timestamp || 0);
    if (timestampDelta !== 0) return timestampDelta;
    return (b.order || 0) - (a.order || 0);
  })[0] || null;
};

const GauntletPlayerHUD = ({ corner, characterId }) => {
  const { state, dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  const hudRef = useRef(null);
  const hudContentRef = useRef(null);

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
  const [selectedSponsorFaction, setSelectedSponsorFaction] = useState(null);
  const [showFactionInquiry, setShowFactionInquiry] = useState(null);
  const [showStorage, setShowStorage] = useState(false);
  const [showPersonalMissionProgress, setShowPersonalMissionProgress] = useState(false);
  const previousPersonalMissionStatusRef = useRef(null);
  const [chatSubTab, setChatSubTab] = useState('chat');
  const [manualRoll, setManualRoll] = useState(null);
  const [showFavorTutorialGoal, setShowFavorTutorialGoal] = useState(false);

  useEffect(() => {
    const handleFavorTutorialStep = (event) => {
      const { stepId, showMission = false } = event.detail || {};
      if (
        stepId === 'player-favor-highlight' ||
        stepId === 'heat-starting-score' ||
        stepId === 'arena-remembers' ||
        stepId === 'player-goals-highlight'
      ) {
        setActiveTab('equipment');
        setIsMinimized(false);
        setShowRestActivities(false);
      }
      setShowFavorTutorialGoal(showMission);
    };

    window.addEventListener('gauntlet-favor-tutorial-step', handleFavorTutorialStep);
    return () => window.removeEventListener('gauntlet-favor-tutorial-step', handleFavorTutorialStep);
  }, []);

  // Long-press state for settings button
  const [settingsLongPressTimer, setSettingsLongPressTimer] = useState(null);
  const [isSettingsLongPress, setIsSettingsLongPress] = useState(false);

  // Get HUD settings from state - use appropriate settings based on game mode
  const defaultHudSettings = {
    fontSize: 'medium',
    fontScale: 1,
    colorTint: state.adventureModeActive ? 'gold' : 'purple',
    diceMode: 'digital',
    diceColor: '#9b59b6',
    diceTextColor: '#ffffff',
    diceScale: 6,
    diceRollLocation: 'inward',
    tokenRingSync: true,
    requireMoveConfirmation: true,
    assignedCharacterId: characterId
  };
  const storedHudSettings = state.gauntletModeActive || state.adventureModeActive
    ? state.gauntletHudSettings?.[corner]
    : state.hudSettings?.[corner];
  const hudSettings = {
    ...defaultHudSettings,
    ...(storedHudSettings || {})
  };
  // Get character - try multiple sources for character ID
  const assignedId = hudSettings.assignedCharacterId || characterId;

  // Try to find character by ID or by corner mapping
  let character = null;

  // PRIORITY 1: Check playerCharacters Map FIRST (has full character data including inventory)
  if (assignedId && state.playerCharacters?.has(assignedId)) {
    const pcChar = state.playerCharacters.get(assignedId);
    // Merge with any token data from state.characters if available, prioritize PC inventory/gold
    const tokenData = state.characters?.find(c => c.id === assignedId);
    if (tokenData) {
      character = {
        ...pcChar,
        ...tokenData,
        inventory: pcChar.inventory, // Prioritize PC inventory for gold sync
        gold: pcChar.gold // Top-level gold too
      };
    } else {
      character = pcChar;
    }
  }

  // PRIORITY 2: Fall back to state.characters array if not in playerCharacters
  if (!character && assignedId) {
    character = state.characters?.find(c => c.id === assignedId);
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

  // Handle dragging character token to gameboard
  const handleCharacterDragStart = useCallback((e) => {
    if (!character) return;

    // Helper to get class color (matching CharacterListItem.jsx)
    const getClassColor = (className) => {
      if (!className) return 'rgba(255, 255, 255, 0.6)';
      const classColors = {
        'Fighter': '#E53935',
        'Wizard': '#1E88E5',
        'Cleric': '#43A047',
        'Rogue': '#8E24AA',
        'Ranger': '#FB8C00',
        'Paladin': '#FFD600',
        'Barbarian': '#D32F2F',
        'Druid': '#00796B',
        'Monk': '#5D4037',
        'Bard': '#F57C00',
        'Sorcerer': '#7B1FA2',
        'Warlock': '#4A148C'
      };
      return classColors[className] || 'rgba(255, 255, 255, 0.6)';
    };

    const dragData = {
      type: 'character',
      character: {
        id: character.id,
        name: character.name,
        hp: character.hitPoints?.current || character.hp || 10,
        maxHp: character.hitPoints?.max || character.maxHp || 10,
        ac: character.armorClass?.total || character.armorClass?.value || character.ac || 10,
        stats: character.abilityScores || character.stats,
        level: character.level || 1,
        race: character.race,
        class: character.class,
        tokenImage: character?.images?.token || character?.tokenPath || '/assets/characterportraits/default_character_token.webp',
        portraitPath: character?.images?.portrait || character?.portraitPath || character?.tokenPath || '/assets/characterportraits/default_character_token.webp',
        framePath: '/assets/frame/token-frame-blue.png',
        themeColor: getClassColor(character.class)
      }
    };

    e.dataTransfer.setData('application/json', JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = 'copy';

    // Set drag image if possible
    const img = new Image();
    img.src = dragData.character.tokenImage;
    if (img.complete) {
      e.dataTransfer.setDragImage(img, 25, 25);
    }

    console.log('[Gauntlet HUD] Started dragging character:', character.name);
  }, [character]);


  // Check if combat is active
  const inCombat = state.combatState === 'active' || state.combatState === 'rolling_initiative';
  const deployment = state.gauntletState?.deployment;
  const deploymentActive = Boolean(deployment?.active);
  const hasUsedDeploymentMove = Boolean(character?.id && deployment?.moved?.[character.id]);
  const isAdventureExploration = state.adventureModeActive && state.adventureState?.step === 'active' && !inCombat;
  const adventureExploration = state.adventureState?.exploration || {};
  const adventureCurrentCharacterId = adventureExploration.currentCharacterId;

  // Check if it's this character's turn
  const isCurrentTurn = character &&
    (inCombat
      ? state.turnOrder?.[state.currentTurnIndex]?.id === character.id
      : isAdventureExploration && (!adventureCurrentCharacterId || adventureCurrentCharacterId === character.id));

  // Can act: normal VTT outside combat, active explorer in Adventure, or own turn in combat.
  const canAct = character && (
    isAdventureExploration
      ? isCurrentTurn
      : (!inCombat || isCurrentTurn)
  );

  // Check if HUD should be rotated (top corners)
  const isRotated = corner === 'topLeft' || corner === 'topRight';

  useEffect(() => {
    if (!isRotated || !hudRef.current) return undefined;
    return enableInvertedTouchScroll(hudRef.current);
  }, [isRotated]);

  // Get custom position if set
  const customPosition = character ? state.hudPositions?.[character.id] : null;

  // Handle HUD dragging - supports both mouse and touch
  // Note: We need to account for CSS transform scaling when converting between
  // visual coordinates (getBoundingClientRect) and CSS position values
  const handleDragStart = useCallback((e) => {
    e.preventDefault();

    if (hudRef.current) {
      const rect = hudRef.current.getBoundingClientRect();
      // Calculate scale here since hudScale is defined later in component
      const hudScaleSetting = state.settings?.hudScale || 1;
      const scale = hudScaleSetting * 0.7;

      // For scaled elements with transform-origin: center,
      // visual position differs from CSS position
      // visualLeft = cssLeft + width * (1 - scale) / 2
      const hudHeight = hudRef.current.offsetHeight || 420;
      const cssPosition = clampHudCssPosition(
        visualToCssPosition({ left: rect.left, top: rect.top }, scale, hudHeight),
        scale,
        hudHeight
      );

      // Immediately switch to left/top positioning to avoid jump
      hudRef.current.style.left = `${cssPosition.x}px`;
      hudRef.current.style.top = `${cssPosition.y}px`;
      hudRef.current.style.right = 'auto';
      hudRef.current.style.bottom = 'auto';

      // Get client coordinates (handle both mouse and touch)
      const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
      const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;

      // Store offset from pointer to visual rect (in visual space)
      setDragOffset({
        x: clientX - rect.left,
        y: clientY - rect.top
      });
      setIsDragging(true);
    }
  }, [state.settings?.hudScale]);

  useEffect(() => {
    if (!isDragging) return;

    // Calculate scale here since hudScale is defined later in component
    const hudScaleSetting = state.settings?.hudScale || 1;
    const scale = hudScaleSetting * 0.7;
    const handleMouseMove = (e) => {
      if (hudRef.current) {
        const hudHeight = hudRef.current.offsetHeight || 420;

        // Calculate new visual position
        const newVisualLeft = e.clientX - dragOffset.x;
        const newVisualTop = e.clientY - dragOffset.y;
        const cssPosition = clampHudCssPosition(
          visualToCssPosition({ left: newVisualLeft, top: newVisualTop }, scale, hudHeight),
          scale,
          hudHeight
        );

        // Convert to CSS position (accounting for center scaling)
        hudRef.current.style.left = `${cssPosition.x}px`;
        hudRef.current.style.top = `${cssPosition.y}px`;
        hudRef.current.style.right = 'auto';
        hudRef.current.style.bottom = 'auto';
      }
    };

    const handleTouchMove = (e) => {
      if (hudRef.current && e.touches[0]) {
        const touch = e.touches[0];
        const hudHeight = hudRef.current.offsetHeight || 420;

        // Calculate new visual position
        const newVisualLeft = touch.clientX - dragOffset.x;
        const newVisualTop = touch.clientY - dragOffset.y;
        const cssPosition = clampHudCssPosition(
          visualToCssPosition({ left: newVisualLeft, top: newVisualTop }, scale, hudHeight),
          scale,
          hudHeight
        );

        // Convert to CSS position (accounting for center scaling)
        hudRef.current.style.left = `${cssPosition.x}px`;
        hudRef.current.style.top = `${cssPosition.y}px`;
        hudRef.current.style.right = 'auto';
        hudRef.current.style.bottom = 'auto';
      }
    };

    const handleMouseUp = (e) => {
      if (hudRef.current && character) {
        const hudHeight = hudRef.current.offsetHeight || 420;
        const cssPosition = clampHudCssPosition({
          x: parseFloat(hudRef.current.style.left),
          y: parseFloat(hudRef.current.style.top)
        }, scale, hudHeight);
        dispatch({
          type: 'UPDATE_HUD_POSITION',
          payload: { charId: character.id, characterId: character.id, x: cssPosition.x, y: cssPosition.y }
        });
      }
      setIsDragging(false);
    };

    const handleTouchEnd = (e) => {
      if (hudRef.current && character) {
        const hudHeight = hudRef.current.offsetHeight || 420;
        const cssPosition = clampHudCssPosition({
          x: parseFloat(hudRef.current.style.left),
          y: parseFloat(hudRef.current.style.top)
        }, scale, hudHeight);
        dispatch({
          type: 'UPDATE_HUD_POSITION',
          payload: { charId: character.id, characterId: character.id, x: cssPosition.x, y: cssPosition.y }
        });
      }
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, dragOffset, character, dispatch]);

  // Handle flip screen (TAB functionality)
  const handleFlipScreen = () => {
    dispatch({ type: 'TOGGLE_BATTLEMAP_ROTATION' });
  };

  // Update HUD settings - use appropriate action based on game mode
  const updateSettings = (newSettings) => {
    if (state.gauntletModeActive || state.adventureModeActive) {
      dispatch({
        type: 'UPDATE_GAUNTLET_HUD_SETTINGS',
        payload: { corner, settings: { ...hudSettings, ...newSettings } }
      });
    } else {
      dispatch({
        type: 'UPDATE_HUD_SETTINGS',
        payload: { corner, settings: { ...hudSettings, ...newSettings } }
      });
    }
  };

  // Handle long-press on settings button to open M menu with proper orientation
  const handleSettingsMouseDown = (e) => {
    e.preventDefault();

    // Clear any existing timer
    if (settingsLongPressTimer) {
      clearTimeout(settingsLongPressTimer);
      setSettingsLongPressTimer(null);
    }

    // Set long-press timer (500ms for long-press)
    const timer = setTimeout(() => {
      setIsSettingsLongPress(true);
      openMMenuWithOrientation();
    }, 500);

    setSettingsLongPressTimer(timer);
  };

  const handleSettingsMouseUp = (e) => {
    e.preventDefault();

    // Clear the timer
    if (settingsLongPressTimer) {
      clearTimeout(settingsLongPressTimer);
      setSettingsLongPressTimer(null);
    }

    // If it was a short click (not long press), open settings panel
    if (!isSettingsLongPress) {
      setShowSettings(true);
    }

    // Reset long-press state
    setIsSettingsLongPress(false);
  };

  const handleSettingsTouchStart = (e) => {
    e.preventDefault();

    // Clear any existing timer
    if (settingsLongPressTimer) {
      clearTimeout(settingsLongPressTimer);
      setSettingsLongPressTimer(null);
    }

    // Set long-press timer (500ms for long-press)
    const timer = setTimeout(() => {
      setIsSettingsLongPress(true);
      openMMenuWithOrientation();
    }, 500);

    setSettingsLongPressTimer(timer);
  };

  const handleSettingsTouchEnd = (e) => {
    e.preventDefault();

    // Clear the timer
    if (settingsLongPressTimer) {
      clearTimeout(settingsLongPressTimer);
      setSettingsLongPressTimer(null);
    }

    // If it was a short tap (not long press), open settings panel
    if (!isSettingsLongPress) {
      setShowSettings(true);
    }

    // Reset long-press state
    setIsSettingsLongPress(false);
  };

  // Open M menu with proper orientation based on HUD position
  const openMMenuWithOrientation = () => {
    // Determine orientation based on corner
    // Top corners (topLeft, topRight) should rotate 180° to face the user
    // Bottom corners (bottomLeft, bottomRight) should stay normal
    const isTopCorner = corner === 'topLeft' || corner === 'topRight';
    const menuOrientation = isTopCorner ? 180 : 0;

    // Update menu orientation in state
    dispatch({
      type: 'UPDATE_SETTINGS',
      payload: { menuOrientation }
    });

    // Open the menu
    dispatch({ type: 'TOGGLE_MENU', payload: true });
  };

  // Handle skill roll
  const handleSkillRoll = (skillKey, bonus) => {
    const rollLabel = /\b(Check|Save)$/i.test(skillKey) ? skillKey : `${skillKey} Check`;

    if (hudSettings.diceMode === 'manual-raw' || hudSettings.diceMode === 'manual-total') {
      setManualRoll({
        type: rollLabel,
        dice: hudSettings.diceMode === 'manual-total' ? 'Final Total' : '1d20',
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
          rollLabel,
          modifier: bonus,
          diceColor: hudSettings.diceColor || '#9b59b6',
          diceTextColor: hudSettings.diceTextColor || null,
          diceScale: hudSettings.diceScale || 6,
          diceRollLocation: hudSettings.diceRollLocation || 'inward',
          showPopup: true,
          popupDuration: 8000,
          onComplete: (result) => {
            // Log to chat after dice animation completes
            const total = result.total + bonus;
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: character?.name || 'Unknown',
                content: `${rollLabel}: [${result.rolls.join(', ')}] + ${bonus} = ${total}`,
                type: 'roll',
                rollData: {
                  dice: '1d20',
                  rolls: result.rolls,
                  modifier: bonus,
                  total
                },
                timestamp: Date.now()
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
          content: `${rollLabel}: [${roll}] + ${bonus} = ${total}`,
          type: 'roll',
          rollData: {
            dice: '1d20',
            rolls: [roll],
            modifier: bonus,
            total
          },
          timestamp: Date.now()
        }
      });
    }
  };

  // Confirm manual roll
  const confirmManualRoll = (value) => {
    const bonus = manualRoll.bonus || 0;
    const total = manualRoll.mode === 'manual-raw' ? value + bonus : value;
    const bonusText = bonus >= 0 ? `+ ${bonus}` : `- ${Math.abs(bonus)}`;
    const resultText = manualRoll.mode === 'manual-raw'
      ? ` (${value} ${bonusText})`
      : ' (manual total)';

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: {
        sender: character?.name || 'Unknown',
        content: `${manualRoll.type}: ${total}${resultText}`,
        type: 'roll',
        rollData: {
          dice: manualRoll.mode === 'manual-raw' ? '1d20' : 'Manual Total',
          rolls: manualRoll.mode === 'manual-raw' ? [value] : [],
          modifier: manualRoll.mode === 'manual-raw' ? bonus : 0,
          total
        },
        timestamp: Date.now()
      }
    });

    setManualRoll(null);
  };

  // Handle movement confirmation
  const handleConfirmMovement = () => {
    // Calculate the distance moved for action economy tracking
    const movementDistance = state.pendingMovement ?
      Math.max(
        Math.abs(state.pendingMovement.toX - state.pendingMovement.fromX),
        Math.abs(state.pendingMovement.toY - state.pendingMovement.fromY)
      ) * 5 : 0;

    dispatch({ type: 'CONFIRM_MOVEMENT', payload: { movementDistance } });
    dispatch({ type: 'CANCEL_ALL_MODES' });

    if (deploymentActive && movementDistance > 0 && character?.id) {
      dispatch({
        type: 'UPDATE_GAUNTLET_STATE',
        payload: {
          deployment: {
            ...deployment,
            moved: {
              ...(deployment.moved || {}),
              [character.id]: true
            }
          }
        }
      });
    }

    // Track movement-related stats and missions after the reducer spends turn movement.
    if (movementDistance > 0 && !deploymentActive) {
      if (character) {
        dispatch({
          type: 'RECORD_COMBAT_MOVEMENT',
          payload: {
            characterId: character.id,
            distance: movementDistance
          }
        });

        dispatch({
          type: 'PROCESS_PERSONAL_MISSION_EVENT',
          payload: {
            characterId: character.id,
            event: {
              type: 'MOVEMENT',
              distance: movementDistance
            }
          }
        });
      }
    }
  };

  // Handle movement cancellation
  const handleCancelMovement = () => {
    dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
    dispatch({ type: 'CANCEL_ALL_MODES' });
  };

  // Handle action - dispatches actual game actions
  const handleAction = (actionType, actionData = null) => {
    // Block ALL actions during pending movement confirmation (except confirming/cancelling movement)
    if (hasPendingMovement && actionType !== 'CONFIRM_MOVEMENT' && actionType !== 'CANCEL_MOVEMENT') {
      console.log('[HUD] Blocking action during pending movement:', actionType);
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `Confirm or cancel your pending movement first!`,
          type: 'system',
          timestamp: Date.now()
        }
      });
      return;
    }

    if (deploymentActive && actionType !== 'MOVE') {
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'War Table',
          content: 'Only deployment movement is available before initiative.',
          type: 'system',
          timestamp: Date.now()
        }
      });
      return;
    }

    // END_TURN special handling - only allow if it's this character's turn in combat
    if (actionType === 'END_TURN') {
      if (isAdventureExploration) {
        if (adventureCurrentCharacterId && character?.id !== adventureCurrentCharacterId) {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `It's not ${character?.name || 'your'}'s exploration turn.`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return;
        }

        const partyOrder = adventureExploration.partyOrder?.length
          ? adventureExploration.partyOrder
          : (state.characters || []).filter(entity => entity?.isPlayer).map(entity => entity.id);
        const currentIndex = Math.max(0, partyOrder.indexOf(character?.id));
        const nextIndex = partyOrder.length ? (currentIndex + 1) % partyOrder.length : 0;
        const nextCharacterId = partyOrder[nextIndex] || character?.id;
        const nextCharacter = (state.characters || []).find(entity => entity.id === nextCharacterId);
        const wrappedRound = partyOrder.length > 0 && nextIndex === 0;

        dispatch({
          type: 'UPDATE_ADVENTURE_STATE',
          payload: {
            exploration: {
              ...adventureExploration,
              partyOrder,
              currentCharacterId: nextCharacterId,
              turnCount: (adventureExploration.turnCount || 1) + 1,
              round: (adventureExploration.round || 1) + (wrappedRound ? 1 : 0),
              orderSource: adventureExploration.orderSource || 'table-choice'
            }
          }
        });
        if (nextCharacter) {
          dispatch({ type: 'SELECT_CHARACTER', payload: nextCharacter });
          dispatch({ type: 'RESET_TURN_STATE', payload: { characterId: nextCharacter.id } });
        }
        return;
      }

      if (inCombat && !isCurrentTurn) {
        console.log('Cannot end turn - not this character\'s turn!');
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            sender: 'System',
            content: `It's not ${character?.name || 'your'}'s turn! You can only end your own turn.`,
            type: 'system',
            timestamp: Date.now()
          }
        });
        return;
      }
      dispatch({ type: 'ADVANCE_TURN' });
      return;
    }

    // Allow actions outside of combat, or during your turn in combat
    if (!canAct) {
      console.log('Not your turn!');
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: inCombat
            ? `It's not ${character?.name || 'your'}'s turn!`
            : `No character assigned to this HUD.`,
          type: 'system',
          timestamp: Date.now()
        }
      });
      return;
    }

    // Check if conscious (unless ending turn)
    const currentHp = typeof character.hp === 'number' ? character.hp : (character.hitPoints?.current ?? 0);
    if (currentHp <= 0 && actionType !== 'END_TURN') {
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          sender: 'System',
          content: `${character.name} is unconscious and cannot act!`,
          type: 'system',
          timestamp: Date.now()
        }
      });
      return;
    }

    switch (actionType) {

      case 'SHOWBOAT':
        setShowShowboat(true);
        dispatch({ type: 'USE_BONUS_ACTION' });
        break;

      // Movement
      case 'MOVE':
        if (!character) {
          return;
        }

        if (deploymentActive && hasUsedDeploymentMove) {
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'War Table',
              content: `${character.name} has already completed their deployment move.`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return;
        }

        // Verify character has grid position before entering movement mode
        if (character?.gridX === undefined || character?.gridY === undefined) {
          console.error('[HUD] Character missing gridX/gridY - cannot enter movement mode:', character?.id, character);
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
              sender: 'System',
              content: `Error: ${character?.name || 'Character'} has no position on the map. Please place a token first.`,
              type: 'system',
              timestamp: Date.now()
            }
          });
          return;
        }

        // In gauntlet/adventure turn modes, check if character has used all movement this turn
        if ((state.gauntletModeActive || isAdventureExploration) && !deploymentActive) {
          const charSpeed = typeof character.speed === 'object' ? (character.speed?.walk || 30) : (character.speed || 30);
          const currentMovementMax = state.turnState?.movementMax || charSpeed;
          const movementUsed = state.turnState?.movementUsed || 0;
          const movementRemaining = currentMovementMax - movementUsed;

          if (movementRemaining <= 0) {
            console.log('[Gauntlet] Character has used all movement this turn. Use Dash for extra movement.');
            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: 'System',
                content: `${character.name || 'Character'} has used all their movement (${movementUsed}/${currentMovementMax} ft)! Use Dash for extra movement.`,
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
            characterId: character.id,
            // Include character grid position so movement mode has it
            characterGridX: character.gridX,
            characterGridY: character.gridY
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
          // Try to get grid position from multiple sources (like spell casting does)
          // Don't block the action - let useGameBoardInput.js handle finding the position
          let charGridX = character?.gridX;
          let charGridY = character?.gridY;

          // If character doesn't have grid position, try to find from state.characters token data
          if (charGridX === undefined || charGridY === undefined) {
            const tokenData = state.characters?.find(c => c.id === character?.id);
            if (tokenData && tokenData.gridX !== undefined) {
              charGridX = tokenData.gridX;
              charGridY = tokenData.gridY;
            }
          }

          // Try turnOrder as another source
          if (charGridX === undefined || charGridY === undefined) {
            const turnOrderEntity = state.turnOrder?.find(t => t.id === character?.id);
            if (turnOrderEntity && turnOrderEntity.gridX !== undefined) {
              charGridX = turnOrderEntity.gridX;
              charGridY = turnOrderEntity.gridY;
            }
          }

          // Show immediate popup feedback next to the initiating HUD
          dispatch({
            type: 'SHOW_ACTION_RESULT_POPUP',
            payload: {
              actorName: character?.name || 'Character',
              actorToken: character?.images?.token || character?.tokenPath,
              actionName: actionData.name,
              actionIcon: actionData.icon || '👊',
              effectDescription: '🎯 Select a target on the map!',
              success: true,
              timestamp: Date.now(),
              hudCorner: corner
            }
          });

          dispatch({
            type: 'SET_TARGETING_MODE',
            payload: {
              active: true,
              attackType: 'melee',
              characterId: character?.id,
              // Include character grid position so targeting mode has it (found from multiple sources above)
              characterGridX: charGridX,
              characterGridY: charGridY,
              range: actionData.range === '5 ft' ? 1 : 6,
              attackData: actionData,
              // Enhanced action data for confirmation popup
              actionType: actionType,
              actionName: actionData.name,
              actionIcon: actionData.icon || '👊',
              damageDice: actionData.damageDice,
              damageType: actionData.damageType,
              attackBonus: actionData.attackBonus,
              // Include HUD corner for proper popup positioning
              hudCorner: corner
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
              casterName: character?.name,
              hudCorner: corner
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
        // Show action result popup next to the initiating HUD
        dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: character?.name || 'Character',
            actorToken: character?.images?.token || character?.tokenPath,
            actionName: 'Dash',
            actionIcon: '🏃',
            effectDescription: 'Movement doubled!',
            success: true,
            hudCorner: corner
          }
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
        // Show action result popup next to the initiating HUD
        dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: character?.name || 'Character',
            actorToken: character?.images?.token || character?.tokenPath,
            actionName: 'Dodge',
            actionIcon: '🛡️',
            effectDescription: 'Attacks have disadvantage!',
            success: true,
            hudCorner: corner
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
        // Show action result popup next to the initiating HUD
        dispatch({
          type: 'SHOW_ACTION_RESULT_POPUP',
          payload: {
            actorName: character?.name || 'Character',
            actorToken: character?.images?.token || character?.tokenPath,
            actionName: 'Disengage',
            actionIcon: '🚫',
            effectDescription: 'No opportunity attacks!',
            success: true,
            hudCorner: corner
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

          // Show result popup next to the initiating HUD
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
              },
              hudCorner: corner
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
  const hudTokenRingColors = {
    dark: '#666666',
    red: '#ff4a4a',
    green: '#4aff7a',
    blue: '#4a9eff',
    gold: '#ffd700',
    purple: '#9b59b6'
  };
  const standardTokenRingColor = '#9b59b6';
  const syncedTokenRingColor = hudSettings.tokenRingSync !== false
    ? (hudTokenRingColors[hudTheme] || standardTokenRingColor)
    : standardTokenRingColor;

  // Build HUD style - apply global HUD scale via CSS variable
  // The CSS handles rotation and scaling via .rotated class with var(--hud-scale)
  // Base scale is 0.7 so 100% slider gives a good readable size
  const hudScaleSetting = state.settings?.hudScale || 1;
  const hudScale = hudScaleSetting * 0.7; // 100% slider = 0.7 scale (was 0.5)

  // Apply HUD transparency from settings
  const hudTransparency = state.settings?.hudTransparency || 0;

  // Get gauntlet state (only relevant in gauntlet mode)
  const gauntletState = state.gauntletState || {};
  const isGauntletMode = state.gauntletModeActive || false;
  const isStrongholdTestMode = import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('strongholdTest') === '1';
  const hudTutorial = gauntletState.hudTutorial;

  // Check if right panel is open to adjust positioning
  const rightPanelOpen = state.rightPanel?.isOpen || false;
  const sidebarWidth = 400; // Width of the right sidebar
  const sidebarOffset = 16; // 8px + 8px gap

  const hudStyle = {
    '--hud-scale': hudScale,
    '--hud-font-scale': normalizeHudFontScale(hudSettings.fontScale, hudSettings.fontSize),
    '--hud-tint-ring': syncedTokenRingColor,
    '--hud-tint-glow': `${syncedTokenRingColor}80`,
    opacity: 1 - hudTransparency
  };

  if (isMinimized) {
    Object.assign(
      hudStyle,
      getCornerAnchoredHudPosition(corner, hudScale, HUD_MINIMIZED_HEIGHT)
    );
  } else if (customPosition) {
    const hudHeight = hudRef.current?.offsetHeight || HUD_DEFAULT_HEIGHT;
    const clampedPosition = clampHudCssPosition(customPosition, hudScale, hudHeight);
    hudStyle.left = `${clampedPosition.x}px`;
    hudStyle.top = `${clampedPosition.y}px`;
    hudStyle.right = 'auto';
    hudStyle.bottom = 'auto';
  } else {
    const rightVisualMargin = rightPanelOpen ? sidebarWidth + sidebarOffset : HUD_SAFE_MARGIN;
    Object.assign(
      hudStyle,
      getCornerAnchoredHudPosition(corner, hudScale, HUD_DEFAULT_HEIGHT, rightVisualMargin)
    );
  }

  const hudTutorialPlayer = character?.id ? hudTutorial?.players?.[character.id] : null;
  const hudTutorialSteps = useMemo(
    () => getHudTutorialStepsForCharacter(character),
    [character?.id, character?.class, character?.spellcasting?.knownSpells?.length, character?.spellcasting?.ability]
  );
  const hudTutorialStepIndex = Math.min(
    hudTutorialPlayer?.stepIndex || 0,
    Math.max(0, hudTutorialSteps.length - 1)
  );
  const hudTutorialStep = hudTutorial?.active && hudTutorialPlayer && !hudTutorialPlayer.completed
    ? hudTutorialSteps[hudTutorialStepIndex]
    : null;
  const hudTutorialPendingCount = hudTutorial?.active
    ? (hudTutorial.playerIds || []).filter((id) => !hudTutorial.players?.[id]?.completed).length
    : 0;

  useEffect(() => {
    if (!hudTutorialStep) return;
    if (hudTutorialStep.tab && activeTab !== hudTutorialStep.tab) {
      setActiveTab(hudTutorialStep.tab);
    }
    if (isMinimized) {
      setIsMinimized(false);
    }
    if (showSettings) {
      setShowSettings(false);
    }
  }, [hudTutorialStep?.id, hudTutorialStep?.tab, activeTab, isMinimized, showSettings]);

  useEffect(() => {
    if (!hudTutorialStep || !hudRef.current) return;
    if (hudTutorialStep.tab && activeTab !== hudTutorialStep.tab) return;

    const timer = window.setTimeout(() => {
      const target = hudRef.current?.querySelector(`[data-tutorial-id="${hudTutorialStep.target}"]`);
      const scroller = hudContentRef.current;

      if (!target || !scroller) return;

      if (!scroller.contains(target)) {
        if (hudTutorialStep.target === 'hud-root' || hudTutorialStep.target === 'character-info' || hudTutorialStep.target === 'header-controls') {
          scroller.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      const targetRect = target.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      const targetCenter = targetRect.top + (targetRect.height / 2);
      const scrollerCenter = scrollerRect.top + (scrollerRect.height / 2);
      const nextScrollTop = scroller.scrollTop + targetCenter - scrollerCenter;

      scroller.scrollTo({
        top: Math.max(0, nextScrollTop),
        behavior: 'smooth'
      });
    }, 120);

    return () => window.clearTimeout(timer);
  }, [hudTutorialStep?.id, hudTutorialStep?.target, hudTutorialStep?.tab, activeTab]);

  const updateHudTutorialProgress = useCallback((patch) => {
    if (!character?.id || !hudTutorial || !hudTutorialPlayer) return;

    dispatch({
      type: 'UPDATE_GAUNTLET_STATE',
      payload: {
        hudTutorial: {
          ...hudTutorial,
          players: {
            ...hudTutorial.players,
            [character.id]: {
              ...hudTutorialPlayer,
              ...patch
            }
          }
        }
      }
    });
  }, [character?.id, dispatch, hudTutorial, hudTutorialPlayer]);

  const handleHudTutorialNext = useCallback(() => {
    if (!hudTutorialStep) return;
    const nextIndex = hudTutorialStepIndex + 1;

    if (nextIndex >= hudTutorialSteps.length) {
      updateHudTutorialProgress({
        completed: true,
        completedAt: Date.now(),
        stepIndex: hudTutorialStepIndex
      });
      return;
    }

    updateHudTutorialProgress({ stepIndex: nextIndex });
  }, [hudTutorialStep, hudTutorialStepIndex, hudTutorialSteps.length, updateHudTutorialProgress]);

  const handleHudTutorialBack = useCallback(() => {
    updateHudTutorialProgress({ stepIndex: Math.max(0, hudTutorialStepIndex - 1) });
  }, [hudTutorialStepIndex, updateHudTutorialProgress]);

  // Get character's individual crowd favor from state.crowdFavor[characterId]
  const characterCrowdFavor = character?.id ? state.crowdFavor?.[character.id]?.current : 0;
  const crowdFavor = characterCrowdFavor || 0;
  const crowdFavorState = character?.id ? state.crowdFavor?.[character.id] : null;
  const nextFightHeatBonuses = character?.id
    ? gauntletState.nextFightHeatBonuses?.[character.id] || []
    : [];
  const secretGoal = character && (state.combatState === 'active' || showFavorTutorialGoal)
    ? gauntletState.goals?.[character.id]
    : null;

  // Get personal mission for this character
  const personalMission = character?.id
    ? gauntletState.missionState?.personalMissions?.[character.id]
    : null;
  const hasActiveMission = personalMission && personalMission.status === 'active';

  useEffect(() => {
    const previousStatus = previousPersonalMissionStatusRef.current;
    const nextStatus = personalMission?.status || null;
    if (previousStatus === 'active' && (nextStatus === 'completed' || nextStatus === 'failed')) {
      setShowPersonalMissionProgress(true);
    }
    previousPersonalMissionStatusRef.current = nextStatus;
  }, [personalMission?.status]);

  // Custom Level 4 Level Up Rule (after 5 combats)
  const completedEncountersCount = gauntletState.completedEncounters?.length || 0;
  const isLevelUpAvailable = isGauntletMode && completedEncountersCount >= 5 && (character?.level || 3) < 4;

  const pendingLevelUp = gauntletState.pendingLevelUp || (isLevelUpAvailable ? 4 : null);
  // Check for rest phase - can be indicated by phase, isRestPhase, or step === 'hub' (gauntlet mode only)
  const isRestPhase = isGauntletMode && (gauntletState.phase === 'rest' || gauntletState.isRestPhase || gauntletState.step === 'hub' || false);
  const merchantAvailable = gauntletState.merchantAvailable || isRestPhase;

  // Get merchant inventories from GauntletContext for random merchant inventory each rest phase
  const merchantInventories = gauntlet?.state?.merchantInventories || null;

  // Track which merchant is selected for display
  // Valid merchant IDs: 'zyraxis' (alchemy), 'velindra' (magic), 'brom' (general)
  const [selectedMerchantId, setSelectedMerchantId] = useState('brom');

  // Stronghold contribution state - Use GameContext's activeProposal since GauntletContext may not be available to HUDs
  const activeProposal = state.activeProposal || gauntlet?.state?.activeProposal || null;
  const [showContribution, setShowContribution] = useState(false);
  const [localContribution, setLocalContribution] = useState({ gold: 0, green: 0, blue: 0, red: 0 });

  // Auto-show contribution popup when there's an active proposal for this character
  useEffect(() => {
    if (activeProposal && character && !activeProposal.confirmedPlayers?.includes(character.id)) {
      setShowContribution(true);
      // Reset local contribution when proposal changes
      setLocalContribution({ gold: 0, green: 0, blue: 0, red: 0 });
    } else if (!activeProposal) {
      setShowContribution(false);
    }
  }, [activeProposal, character?.id]);

  // Handle contribution changes
  const handleContribute = useCallback((resourceType, amount) => {
    setLocalContribution(prev => ({
      ...prev,
      [resourceType]: amount
    }));

    // Also update in context using the correct function name
    if (gauntlet?.updateActiveProposalContribution && character) {
      gauntlet.updateActiveProposalContribution(character.id, resourceType, amount);
    }
  }, [gauntlet, character]);

  // Handle confirming contribution
  const handleConfirmContribution = useCallback(() => {
    if (gauntlet?.confirmPlayerContribution && character) {
      gauntlet.confirmPlayerContribution(character.id);
      setShowContribution(false);
    }
  }, [gauntlet, character]);

  // Handle closing contribution popup
  const handleCloseContribution = useCallback(() => {
    setShowContribution(false);
  }, []);

  // Check for pending death save for this character
  const pendingDeathSave = state.pendingDeathSave;
  const showDeathSavePopup = pendingDeathSave?.characterId === character?.id;

  // Check for pending potion offer for this character
  const pendingPotionOffer = state.pendingPotionOffer;
  const showPotionOfferPopup = pendingPotionOffer?.targetId === character?.id;

  // Check for pending movement (movement confirmation)
  // Must have both a character AND a pending movement with matching ID
  const hasPendingMovement = character?.id && state.pendingMovement && state.pendingMovement.characterId === character.id;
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
  // IMPORTANT: Don't show items during pending movement - player must confirm move first!
  const itemsAtPosition = useMemo(() => {
    if (!character) return [];

    // Use current position, but if movement is pending, use the target destination
    // This allows the user to see "Pick Up" options in the HUD while the 8s timer is running
    const charX = hasPendingMovement && state.pendingMovement ? state.pendingMovement.toX : character.gridX;
    const charY = hasPendingMovement && state.pendingMovement ? state.pendingMovement.toY : character.gridY;

    // Get floor items at the relevant position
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
  }, [character, state.floorItems, gauntletState.itemsAtPlayerPositions, hasPendingMovement, state.pendingMovement]);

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
        levelUpData.asiChoice.abilities.forEach(abilityKey => {
          const currentScore = character.abilityScores?.[abilityKey];
          if (currentScore) {
            const newBase = Math.min(20, (currentScore.base || 10) + 1);
            dispatch({
              type: 'UPDATE_PC_FIELD',
              payload: {
                characterId: character.id,
                path: `abilityScores.${abilityKey}.base`,
                value: newBase
              }
            });
          }
        });
      } else if (levelUpData.asiChoice.type === 'feat' && levelUpData.asiChoice.feat) {
        // Add feat to character's features
        const feat = levelUpData.asiChoice.feat;
        const existingFeats = character.feats || [];
        const newFeats = [...existingFeats, {
          id: feat.id,
          name: feat.name,
          description: feat.description,
          source: 'Level Up'
        }];

        dispatch({
          type: 'UPDATE_PC_FIELD',
          payload: {
            characterId: character.id,
            path: 'feats',
            value: newFeats
          }
        });

        // Apply feat-specific effects
        if (feat.id === 'tough') {
          // Tough: +2 HP per level (including current level)
          const toughBonus = levelUpData.newLevel * 2;
          const newMax = (character.hitPoints?.max || 0) + toughBonus;
          const newCurrent = (character.hitPoints?.current || 0) + toughBonus;

          dispatch({
            type: 'UPDATE_PC_FIELD',
            payload: {
              characterId: character.id,
              path: 'hitPoints',
              value: {
                ...character.hitPoints,
                max: newMax,
                current: newCurrent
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

    // Update equipment using UPDATE_PC_FIELD
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: `equipment.${slotKey}`,
        value: item
      }
    });

    // Build updated inventory - remove equipped item, add previous if exists
    let updatedItems = (character.inventory?.items || []).filter(i => i.id !== item.id);
    if (previousItem) {
      updatedItems = [...updatedItems, previousItem];
    }

    // Update inventory items
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'inventory.items',
        value: updatedItems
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

    // Remove from equipment using UPDATE_PC_FIELD
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: `equipment.${slotKey}`,
        value: null
      }
    });

    // Add item back to inventory
    const updatedItems = [...(character.inventory?.items || []), item];

    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'inventory.items',
        value: updatedItems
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
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'spellcasting.preparedSpells',
        value: preparedSpellsList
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

    // Check for gold in multiple possible locations (gold or gp property)
    const currentGold = character.inventory?.gold || character.inventory?.gp || character.gold || 0;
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

    // Update inventory items using UPDATE_PC_FIELD
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'inventory.items',
        value: newItems
      }
    });

    // Update gold using UPDATE_PC_FIELD
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'inventory.gold',
        value: newGold
      }
    });

    // Also update top-level gold for compatibility
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'gold',
        value: newGold
      }
    });

    // Track limited item purchases to prevent reappearing across waves
    if (item.limited && gauntlet?.dispatch) {
      gauntlet.dispatch({
        type: 'TRACK_MERCHANT_PURCHASE',
        payload: item.id
      });
    }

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
    // Check for gold in multiple possible locations (gold or gp property)
    const currentGold = character.inventory?.gold || character.inventory?.gp || character.gold || 0;
    const newGold = currentGold + sellPrice;

    // Update inventory items using UPDATE_PC_FIELD
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'inventory.items',
        value: updatedItems
      }
    });

    // Update gold using UPDATE_PC_FIELD
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'inventory.gold',
        value: newGold
      }
    });

    // Also update top-level gold for compatibility
    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: character.id,
        path: 'gold',
        value: newGold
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

  const adventurePrompts = character?.id
    ? (state.adventureState?.privatePrompts?.[character.id] || [])
    : [];
  const adventurePrompt = adventurePrompts[0] || null;
  const latestHudActivity = useMemo(
    () => getLatestHudActivity(state),
    [state.rightPanel?.chatLogs, state.rightPanel?.diceRolls, state.combatLog]
  );
  const canClaimAdventureTurn = isAdventureExploration &&
    character?.id &&
    adventureCurrentCharacterId !== character.id;

  const handleDismissAdventurePrompt = () => {
    if (!character?.id) return;

    dispatch({
      type: 'UPDATE_ADVENTURE_STATE',
      payload: {
        privatePrompts: {
          ...(state.adventureState?.privatePrompts || {}),
          [character.id]: adventurePrompts.slice(1)
        }
      }
    });
  };

  const handleClaimAdventureTurn = () => {
    if (!character?.id) return;

    const partyOrder = adventureExploration.partyOrder?.length
      ? adventureExploration.partyOrder
      : (state.characters || []).filter(entity => entity?.isPlayer).map(entity => entity.id);
    const nextPartyOrder = partyOrder.includes(character.id)
      ? partyOrder
      : [...partyOrder, character.id];

    dispatch({
      type: 'UPDATE_ADVENTURE_STATE',
      payload: {
        exploration: {
          ...adventureExploration,
          partyOrder: nextPartyOrder,
          currentCharacterId: character.id,
          orderSource: 'table-choice'
        }
      }
    });
    dispatch({ type: 'SELECT_CHARACTER', payload: character });
    dispatch({ type: 'RESET_TURN_STATE', payload: { characterId: character.id } });
  };

  return (
    <>
      {/* Settings Slide-out - OUTSIDE HUD */}
      {showSettings && (
        <HudPopup
          title="⚙ HUD Settings"
          corner={corner}
          onClose={() => setShowSettings(false)}
          uiScale={1}
          followHudScale={false}
          anchorRef={hudRef}
          matchAnchorSize
          className="settings-hud-popup rest-activities-popup rest-activity-hud-popup"
          popupId={`hud-settings-${character?.id || corner}`}
        >
          <SettingsPanel
            settings={hudSettings}
            onUpdate={updateSettings}
            characters={Array.from(state.playerCharacters?.values() || [])}
            corner={corner}
            character={character}
            onClose={() => setShowSettings(false)}
          />
        </HudPopup>
      )}

      <div
        ref={hudRef}
        className={`${hudClasses} ${hudTutorial?.active ? 'hud-tutorial-active' : ''} ${hudTutorialStep ? 'hud-tutorial-current' : ''}`}
        style={hudStyle}
        data-theme={hudTheme}
        data-character-id={character?.id || undefined}
        data-tutorial-id="hud-root"
        data-active-tutorial-target={hudTutorialStep?.target || undefined}
      >
        {/* Header */}
        <div className="hud-header">
          <div className="hud-header-controls" data-tutorial-id="header-controls">
            <div className="hud-control-buttons">
              <button
                className="hud-control-btn"
                onMouseDown={handleDragStart}
                onTouchStart={handleDragStart}
                title="Hold to move HUD"
              >
                ⋮≡
              </button>
              <button
                className="hud-control-btn"
                onClick={handleFlipScreen}
                title="Flip screen (TAB)"
              >
                🔄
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
                  className={`hud-control-btn level-up-indicator ${isLevelUpAvailable ? 'glowing-lvl-up' : ''}`}
                  onClick={() => setShowLevelUp(true)}
                  title={`Level Up Available! (Level ${pendingLevelUp})`}
                >
                  {isLevelUpAvailable ? 'LVL UP' : '⬆️'}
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
                onMouseDown={handleSettingsMouseDown}
                onMouseUp={handleSettingsMouseUp}
                onTouchStart={handleSettingsTouchStart}
                onTouchEnd={handleSettingsTouchEnd}
                title="HUD Settings (Hold for M Menu)"
                data-tutorial-id="settings-button"
              >
                ⚙
              </button>
            </div>
          </div>

          <div className="hud-character-info" data-tutorial-id="character-info">
            <div className={`hud-character-token ${isCurrentTurn ? 'active-turn' : ''}`}
              title="Drag character to the game board"
            >
              <img
                src={character?.images?.token || character?.tokenPath || '/assets/characterportraits/default_character_token.webp'}
                alt={character?.name || 'Character'}
                draggable="true"
                onDragStart={handleCharacterDragStart}
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/default_character_token.webp';
                }}
                style={{ cursor: 'grab' }}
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
                  {latestHudActivity && (
                    <div
                      className={`hud-latest-activity ${latestHudActivity.tone}`}
                      title={latestHudActivity.title}
                      aria-label={latestHudActivity.title}
                    >
                      <span className="hud-latest-activity-label">{latestHudActivity.label}</span>
                      <span className="hud-latest-activity-text">{latestHudActivity.text}</span>
                    </div>
                  )}
                  {/* Focus Points Display for Monks */}
                  <FocusPointsDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onSpendPoint={() => {
                      dispatch({
                        type: 'SPEND_FOCUS_POINTS',
                        payload: { characterId: character.id, amount: 1, featureName: 'Manual' }
                      });
                    }}
                    onRestorePoint={() => {
                      dispatch({
                        type: 'RESTORE_FOCUS_POINTS',
                        payload: { characterId: character.id, amount: 1 }
                      });
                    }}
                    onFlurryOfBlows={() => {
                      dispatch({
                        type: 'FLURRY_OF_BLOWS',
                        payload: { characterId: character.id }
                      });
                    }}
                    onPatientDefense={() => {
                      dispatch({
                        type: 'PATIENT_DEFENSE',
                        payload: { characterId: character.id }
                      });
                    }}
                    onStepOfTheWind={() => {
                      dispatch({
                        type: 'STEP_OF_THE_WIND',
                        payload: { characterId: character.id }
                      });
                    }}
                    onStunningStrike={() => {
                      dispatch({
                        type: 'STUNNING_STRIKE',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Fighter Resource Display (Second Wind, Action Surge, Superiority Dice) */}
                  <FighterResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onSecondWind={() => {
                      dispatch({
                        type: 'SECOND_WIND',
                        payload: { characterId: character.id }
                      });
                    }}
                    onActionSurge={() => {
                      dispatch({
                        type: 'ACTION_SURGE',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Cleric Resource Display (Channel Divinity, Divine Intervention) */}
                  <ClericResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onDivineSpark={() => {
                      // Divine Spark needs choice popup - heal or damage
                      dispatch({
                        type: 'SHOW_DIVINE_SPARK_CHOICE',
                        payload: { characterId: character.id }
                      });
                    }}
                    onTurnUndead={() => {
                      dispatch({
                        type: 'TURN_UNDEAD',
                        payload: {
                          characterId: character.id,
                          targetIds: [], // Will be populated by targeting system
                          targetNames: []
                        }
                      });
                    }}
                    onDivineIntervention={() => {
                      // Divine Intervention needs spell selection popup
                      dispatch({
                        type: 'SHOW_DIVINE_INTERVENTION_SPELL_SELECT',
                        payload: { characterId: character.id }
                      });
                    }}
                    onWarPriest={() => {
                      dispatch({
                        type: 'WAR_PRIEST',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Barbarian Resource Display (Rage, Reckless Attack) */}
                  <BarbarianResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onRage={() => {
                      dispatch({
                        type: 'RAGE',
                        payload: { characterId: character.id }
                      });
                    }}
                    onEndRage={() => {
                      dispatch({
                        type: 'END_RAGE',
                        payload: { characterId: character.id }
                      });
                    }}
                    onRecklessAttack={() => {
                      dispatch({
                        type: 'RECKLESS_ATTACK',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Paladin Resource Display (Lay on Hands, Channel Divinity, Auras) */}
                  <PaladinResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onLayOnHands={() => {
                      dispatch({
                        type: 'SHOW_LAY_ON_HANDS_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onDivineSense={() => {
                      dispatch({
                        type: 'DIVINE_SENSE',
                        payload: { characterId: character.id }
                      });
                    }}
                    onAbjureFoes={() => {
                      dispatch({
                        type: 'ABJURE_FOES',
                        payload: { characterId: character.id }
                      });
                    }}
                    onSacredWeapon={() => {
                      dispatch({
                        type: 'SACRED_WEAPON',
                        payload: { characterId: character.id }
                      });
                    }}
                    onVowOfEnmity={() => {
                      dispatch({
                        type: 'VOW_OF_ENMITY',
                        payload: { characterId: character.id }
                      });
                    }}
                    onTurnUnholy={() => {
                      dispatch({
                        type: 'TURN_THE_UNHOLY',
                        payload: { characterId: character.id }
                      });
                    }}
                    onNaturesWrath={() => {
                      dispatch({
                        type: 'NATURES_WRATH',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Rogue Resource Display (Sneak Attack, Cunning Action, Steady Aim) */}
                  <RogueResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onCunningAction={(actionType) => {
                      dispatch({
                        type: 'CUNNING_ACTION',
                        payload: { characterId: character.id, actionType }
                      });
                    }}
                    onSteadyAim={() => {
                      dispatch({
                        type: 'STEADY_AIM',
                        payload: { characterId: character.id }
                      });
                    }}
                    onStrokeOfLuck={() => {
                      dispatch({
                        type: 'STROKE_OF_LUCK',
                        payload: { characterId: character.id, originalRoll: 1, rollType: 'attack' }
                      });
                    }}
                  />
                  {/* Warlock Resource Display (Pact Magic, Eldritch Blast, Hex, Patron abilities) */}
                  <WarlockResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onCastEldritchBlast={() => {
                      // Enter targeting mode for Eldritch Blast
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'eldritch-blast',
                          characterId: character.id,
                          range: 24, // 120ft = 24 squares
                          actionName: 'Eldritch Blast',
                          actionIcon: '💀'
                        }
                      });
                    }}
                    onCastHex={() => {
                      dispatch({
                        type: 'SHOW_HEX_TARGET_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMoveHex={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'move-hex',
                          characterId: character.id,
                          range: 18, // 90ft
                          actionName: 'Move Hex',
                          actionIcon: '🎯'
                        }
                      });
                    }}
                    onMagicalCunning={() => {
                      dispatch({
                        type: 'MAGICAL_CUNNING',
                        payload: { characterId: character.id }
                      });
                    }}
                    onCastMysticArcanum={(spellLevel) => {
                      dispatch({
                        type: 'SHOW_MYSTIC_ARCANUM_CAST',
                        payload: { characterId: character.id, spellLevel }
                      });
                    }}
                    onHealingLight={() => {
                      dispatch({
                        type: 'SHOW_HEALING_LIGHT_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onFeyPresence={() => {
                      dispatch({
                        type: 'FEY_PRESENCE',
                        payload: { characterId: character.id, effectType: 'charm' }
                      });
                    }}
                    onEntropicWard={() => {
                      dispatch({
                        type: 'ENTROPIC_WARD',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Sorcerer Resource Display (Sorcery Points, Metamagic, Innate Sorcery, Subclass) */}
                  <SorcererResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onInnateSorcery={() => {
                      dispatch({
                        type: 'INNATE_SORCERY',
                        payload: { characterId: character.id }
                      });
                    }}
                    onConvertSlotToSP={(slotLevel) => {
                      dispatch({
                        type: 'CONVERT_SLOT_TO_SP',
                        payload: { characterId: character.id, slotLevel }
                      });
                    }}
                    onCreateSlotFromSP={(slotLevel) => {
                      dispatch({
                        type: 'CREATE_SLOT_FROM_SP',
                        payload: { characterId: character.id, slotLevel }
                      });
                    }}
                    onApplyMetamagic={(metamagicType) => {
                      dispatch({
                        type: 'APPLY_METAMAGIC',
                        payload: {
                          characterId: character.id,
                          metamagicType,
                          spellLevel: 1 // Will be updated when spell is selected
                        }
                      });
                    }}
                    onSorcerousRestoration={() => {
                      dispatch({
                        type: 'SORCEROUS_RESTORATION',
                        payload: { characterId: character.id }
                      });
                    }}
                    onBendLuck={() => {
                      dispatch({
                        type: 'SHOW_BEND_LUCK_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onDragonWings={(activate) => {
                      dispatch({
                        type: 'DRAGON_WINGS',
                        payload: { characterId: character.id, activate }
                      });
                    }}
                    onTranceOfOrder={() => {
                      dispatch({
                        type: 'TRANCE_OF_ORDER',
                        payload: { characterId: character.id }
                      });
                    }}
                    onTidesOfChaos={() => {
                      dispatch({
                        type: 'TIDES_OF_CHAOS',
                        payload: { characterId: character.id, rollType: 'attack' }
                      });
                    }}
                  />
                  {/* Bard Resource Display (Bardic Inspiration, Subclass abilities) */}
                  <BardResourceDisplay
                    character={character}
                    allCharacters={state.playerCharacters}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onGiveInspiration={() => {
                      dispatch({
                        type: 'SHOW_ALLY_TARGET_POPUP',
                        payload: {
                          characterId: character.id,
                          actionType: 'BARDIC_INSPIRATION',
                          actionName: 'Bardic Inspiration',
                          range: 60
                        }
                      });
                    }}
                    onFontOfInspiration={(slotLevel) => {
                      dispatch({
                        type: 'FONT_OF_INSPIRATION',
                        payload: { characterId: character.id, slotLevel }
                      });
                    }}
                    onCountercharm={() => {
                      dispatch({
                        type: 'COUNTERCHARM',
                        payload: { characterId: character.id }
                      });
                    }}
                    onCuttingWords={() => {
                      dispatch({
                        type: 'SHOW_CUTTING_WORDS_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMantleOfInspiration={() => {
                      dispatch({
                        type: 'SHOW_ALLY_MULTI_TARGET_POPUP',
                        payload: {
                          characterId: character.id,
                          actionType: 'MANTLE_OF_INSPIRATION',
                          actionName: 'Mantle of Inspiration'
                        }
                      });
                    }}
                    onMantleOfMajesty={() => {
                      dispatch({
                        type: 'MANTLE_OF_MAJESTY',
                        payload: { characterId: character.id }
                      });
                    }}
                    onDancingSteps={() => {
                      dispatch({
                        type: 'SHOW_ALLY_TARGET_POPUP',
                        payload: {
                          characterId: character.id,
                          actionType: 'DANCING_STEPS',
                          actionName: 'Dancing Steps',
                          range: 30
                        }
                      });
                    }}
                    onLeadingEvasion={() => {
                      dispatch({
                        type: 'SHOW_ALLY_TARGET_POPUP',
                        payload: {
                          characterId: character.id,
                          actionType: 'LEADING_EVASION',
                          actionName: 'Leading Evasion',
                          range: 5
                        }
                      });
                    }}
                    onBattleMagic={() => {
                      dispatch({
                        type: 'BATTLE_MAGIC',
                        payload: { characterId: character.id }
                      });
                    }}
                    onPeerlessSkill={() => {
                      dispatch({
                        type: 'SHOW_PEERLESS_SKILL_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onUnbreakableMajesty={() => {
                      dispatch({
                        type: 'UNBREAKABLE_MAJESTY',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Druid Resource Display (Wild Shape, Starry Form, Circle abilities) */}
                  <DruidResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onWildShape={() => {
                      dispatch({
                        type: 'SHOW_WILD_SHAPE_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onRevertWildShape={() => {
                      dispatch({
                        type: 'EXIT_WILD_SHAPE',
                        payload: { characterId: character.id }
                      });
                    }}
                    onStarryForm={() => {
                      dispatch({
                        type: 'SHOW_STARRY_FORM_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onChangeConstellation={() => {
                      dispatch({
                        type: 'SHOW_CONSTELLATION_CHANGE_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onEndStarryForm={() => {
                      dispatch({
                        type: 'END_STARRY_FORM',
                        payload: { characterId: character.id }
                      });
                    }}
                    onArcherAttack={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'archer-attack',
                          characterId: character.id,
                          range: 12, // 60ft
                          actionName: 'Archer Attack',
                          actionIcon: '🏹'
                        }
                      });
                    }}
                    onCosmicOmen={() => {
                      dispatch({
                        type: 'SHOW_COSMIC_OMEN_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onFullOfStarsNova={() => {
                      dispatch({
                        type: 'FULL_OF_STARS_NOVA',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMoonHeal={() => {
                      dispatch({
                        type: 'SHOW_MOON_HEAL_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMoonlightStep={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'moonlight-step',
                          characterId: character.id,
                          range: 6, // 30ft
                          actionName: 'Moonlight Step',
                          actionIcon: '🌕',
                          teleport: true
                        }
                      });
                    }}
                    onNaturalRecovery={() => {
                      dispatch({
                        type: 'SHOW_NATURAL_RECOVERY_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onWildResurgence={() => {
                      dispatch({
                        type: 'SHOW_WILD_RESURGENCE_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onWrathOfSea={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'wrath-of-sea',
                          characterId: character.id,
                          range: 6, // 30ft
                          actionName: 'Wrath of the Sea',
                          actionIcon: '🌊'
                        }
                      });
                    }}
                  />
                  {/* Wizard Resource Display (Arcane Recovery, Portent, Ward, etc.) */}
                  <WizardResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onArcaneRecovery={() => {
                      dispatch({
                        type: 'SHOW_ARCANE_RECOVERY_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMemorizeSpell={() => {
                      dispatch({
                        type: 'SHOW_MEMORIZE_SPELL_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onProjectedWard={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'projected-ward',
                          characterId: character.id,
                          range: 6, // 30ft
                          actionName: 'Projected Ward',
                          actionIcon: '🔰',
                          targetAllies: true
                        }
                      });
                    }}
                    onUsePortent={(portentIndex, portentValue) => {
                      dispatch({
                        type: 'USE_PORTENT',
                        payload: {
                          characterId: character.id,
                          portentIndex,
                          portentValue
                        }
                      });
                    }}
                    onThirdEye={(eyeType) => {
                      dispatch({
                        type: 'ACTIVATE_THIRD_EYE',
                        payload: { characterId: character.id, eyeType }
                      });
                    }}
                    onSculptSpells={() => {
                      dispatch({
                        type: 'SHOW_SCULPT_SPELLS_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onOverchannel={() => {
                      dispatch({
                        type: 'OVERCHANNEL',
                        payload: { characterId: character.id }
                      });
                    }}
                    onIllusorySelf={() => {
                      dispatch({
                        type: 'ILLUSORY_SELF',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMalleableIllusions={() => {
                      dispatch({
                        type: 'SHOW_MALLEABLE_ILLUSIONS_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onIllusoryReality={() => {
                      dispatch({
                        type: 'SHOW_ILLUSORY_REALITY_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                  />
                  {/* Ranger Resource Display (Hunter's Mark, Tireless, Nature's Veil, Subclass) */}
                  <RangerResourceDisplay
                    character={character}
                    compact={true}
                    isTurn={isCurrentTurn}
                    turnState={state.turnState || {}}
                    onCastHuntersMark={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'hunters-mark',
                          characterId: character.id,
                          range: 18, // 90ft
                          actionName: "Hunter's Mark",
                          actionIcon: '🎯'
                        }
                      });
                    }}
                    onMoveHuntersMark={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'move-hunters-mark',
                          characterId: character.id,
                          range: 18, // 90ft
                          actionName: "Move Hunter's Mark",
                          actionIcon: '🔄🎯'
                        }
                      });
                    }}
                    onEndHuntersMark={() => {
                      dispatch({
                        type: 'END_HUNTERS_MARK',
                        payload: { characterId: character.id }
                      });
                    }}
                    onUseTireless={() => {
                      dispatch({
                        type: 'USE_TIRELESS',
                        payload: { characterId: character.id }
                      });
                    }}
                    onNaturesVeil={() => {
                      dispatch({
                        type: 'NATURES_VEIL',
                        payload: { characterId: character.id }
                      });
                    }}
                    onSummonCompanion={() => {
                      dispatch({
                        type: 'SHOW_BEAST_COMPANION_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onCommandCompanion={() => {
                      dispatch({
                        type: 'SHOW_COMMAND_COMPANION_POPUP',
                        payload: { characterId: character.id }
                      });
                    }}
                    onDismissCompanion={() => {
                      dispatch({
                        type: 'DISMISS_COMPANION',
                        payload: { characterId: character.id }
                      });
                    }}
                    onMistyWanderer={() => {
                      dispatch({
                        type: 'SET_TARGETING_MODE',
                        payload: {
                          active: true,
                          attackType: 'misty-wanderer',
                          characterId: character.id,
                          range: 6, // 30ft
                          actionName: 'Misty Wanderer',
                          actionIcon: '🌫️',
                          teleport: true
                        }
                      });
                    }}
                  />
                </>
              )}
            </div>
          </div>
        </div>

        {isAdventureExploration && character && (
          <div className={`adventure-exploration-chip ${isCurrentTurn ? 'active' : 'waiting'}`}>
            <div className="adventure-exploration-copy">
              <span className="adventure-exploration-label">Exploration Turn</span>
              <strong>{isCurrentTurn ? 'Your move' : 'Waiting'}</strong>
            </div>
            {canClaimAdventureTurn && (
              <button
                type="button"
                className="adventure-take-turn-btn"
                onClick={handleClaimAdventureTurn}
                title="Take the next exploration turn"
              >
                Take Turn
              </button>
            )}
          </div>
        )}

        {adventurePrompt && (
          <div className="adventure-private-prompt">
            <div className="adventure-private-header">
              <img
                src={adventurePrompt.portraitPath || character?.images?.portrait || character?.portraitPath || '/assets/characterportraits/default_character_token.webp'}
                alt={adventurePrompt.speakerName || character?.name || 'Character'}
                onError={(e) => {
                  e.target.src = '/assets/characterportraits/default_character_token.webp';
                }}
              />
              <div>
                <span>Private Thought</span>
                <strong>{adventurePrompt.speakerName || character?.name}</strong>
                {adventurePrompt.speakerRole && <small>{adventurePrompt.speakerRole}</small>}
              </div>
            </div>
            <div className="adventure-private-title">{adventurePrompt.title}</div>
            <p>{adventurePrompt.text}</p>
            <button type="button" onClick={handleDismissAdventurePrompt}>
              Got it
            </button>
          </div>
        )}

        {/* Tab Bar */}
        <div className="hud-tab-bar">
          {Object.entries(TabIcons).map(([tab, icon]) => (
            <button
              key={tab}
              className={`hud-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
              title={TabLabels[tab] || tab.charAt(0).toUpperCase() + tab.slice(1)}
              data-tab={tab}
              data-tutorial-id={`tab-${tab}`}
            >
              <span>{icon}</span>
              <span className="hud-tab-label">{(TabLabels[tab] || tab).slice(0, 4)}</span>
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div
          className={`hud-content-area ${activeTab === 'chat' ? 'chat-content-active' : ''}`}
          ref={hudContentRef}
        >
          {/* Personal missions remain visible across the player HUD. */}
          {state.gauntletModeActive && personalMission && (
            <div className="gauntlet-widgets">
              {/* Personal Mission Widget */}
              {personalMission && (
                <div
                  className={`personal-mission-widget ${personalMission.status || ''}`}
                  onClick={() => setShowPersonalMissionProgress(true)}
                  title="Click for mission details"
                >
                  <div className="personal-mission-header">
                    <span className="personal-mission-icon">{personalMission.missionData?.icon || '📋'}</span>
                    <span className="personal-mission-name">{personalMission.missionData?.name || 'Mission'}</span>
                    <span className={`personal-mission-difficulty ${personalMission.missionData?.difficulty?.toLowerCase()}`}>
                      {personalMission.missionData?.difficulty}
                    </span>
                  </div>
                  <div className="personal-mission-progress-bar">
                    <div
                      className="personal-mission-progress-fill"
                      style={{
                        width: `${Math.min(100, ((personalMission.progress?.current || 0) / (personalMission.progress?.target || 1)) * 100)}%`
                      }}
                    />
                    <span className="personal-mission-progress-text">
                      {personalMission.status === 'completed'
                        ? 'Complete'
                        : personalMission.status === 'failed'
                          ? 'Failed'
                          : `${personalMission.progress?.current || 0}/${personalMission.progress?.target || '?'}`}
                    </span>
                  </div>
                </div>
              )}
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
              corner={corner}
              isRotated={isRotated}
            />
          )}

          {activeTab === 'initiative' && (
            <InitiativeTab
              state={state}
              currentCharacter={character}
              dispatch={dispatch}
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
            <InventoryTab
              character={character}
              partyMembers={Array.from(state.playerCharacters?.values() || [])}
              dispatch={dispatch}
              corner={corner}
              isRotated={isRotated}
              hudRef={hudRef}
            />
          )}

          {activeTab === 'equipment' && (
            <EquipmentTab
              character={character}
              onOpenManagement={() => setShowEquipment(true)}
              crowdFavor={crowdFavor}
              crowdFavorState={crowdFavorState}
              nextFightHeatBonuses={nextFightHeatBonuses}
              gauntletMode={state.gauntletModeActive}
              secretGoal={secretGoal}
              corner={corner}
              isRotated={isRotated}
            />
          )}

          {activeTab === 'spells' && (
            <SpellsTab
              character={character}
              onOpenSpellPrep={() => setShowSpellPrep(true)}
              isRestPhase={isRestPhase}
              corner={corner}
              isRotated={isRotated}
              hudRef={hudRef}
            />
          )}

          {activeTab === 'actions' && (
            <ActionsTab
              character={character}
              isCurrentTurn={isCurrentTurn}
              canAct={canAct}
              onAction={handleAction}
              gauntletMode={state.gauntletModeActive}
              itemsAtPosition={itemsAtPosition}
              dispatch={dispatch}
              corner={corner}
              isRotated={isRotated}
              turnState={deploymentActive ? {
                characterId: character?.id,
                movementMax: deployment?.maxFeet || 30,
                movementUsed: hasUsedDeploymentMove ? (deployment?.maxFeet || 30) : 0
              } : state.turnState}
              hudRef={hudRef}
              strongholdBattleUsage={gauntlet?.state?.strongholdBattleUsage || {}}
              strongholdActivities={gauntlet?.state?.strongholdActivities || {}}
              gauntletDispatch={gauntlet?.dispatch}
            />
          )}
        </div>

        {hudTutorialStep && !isStrongholdTestMode && (
          <HudTutorialPrompt
            step={hudTutorialStep}
            stepIndex={hudTutorialStepIndex}
            totalSteps={hudTutorialSteps.length}
            playerName={character?.name}
            pendingCount={Math.max(0, hudTutorialPendingCount - 1)}
            onBack={handleHudTutorialBack}
            onNext={handleHudTutorialNext}
          />
        )}

        {/* Level Up Slide-out */}
        {showLevelUp && pendingLevelUp && (
          <SlideOutPanel
            title="Level Up!"
            direction={getSlideDirection(corner)}
            corner={corner === 'topLeft' ? 'topRight' : corner === 'topRight' ? 'topLeft' : corner}
            ownerCorner={corner}
            isRotated={isRotated}
            onClose={() => setShowLevelUp(false)}
            className="level-up-slideout"
            draggable={false}
            swipeToClose={false}
            rightPanelOpen={rightPanelOpen}
          >
            <LevelUpPanel
              character={character}
              newLevel={pendingLevelUp}
              onConfirmLevelUp={handleConfirmLevelUp}
              onClose={() => setShowLevelUp(false)}
            />
          </SlideOutPanel>
        )}

        {/* Equipment Management Popup */}
        {showEquipment && (
          <HudPopup
            title="Equipment"
            corner={corner}
            isRotated={isRotated}
            onClose={() => setShowEquipment(false)}
            uiScale={state?.settings?.uiScale ?? 1}
            anchorRef={hudRef}
            popupId="equipment-management"
          >
            <EquipmentManagementPanel
              character={character}
              onEquip={handleEquip}
              onUnequip={handleUnequip}
              onClose={() => setShowEquipment(false)}
            />
          </HudPopup>
        )}

        {/* Spell Preparation Slide-out */}
        {showSpellPrep && (
          <SlideOutPanel
            title="Spell Preparation"
            direction={getSlideDirection(corner)}
            corner={corner === 'topLeft' ? 'topRight' : corner === 'topRight' ? 'topLeft' : corner}
            ownerCorner={corner}
            isRotated={isRotated}
            onClose={() => setShowSpellPrep(false)}
            className="spell-prep-slideout"
            draggable={false}
            swipeToClose={false}
            rightPanelOpen={rightPanelOpen}
          >
            <SpellPreparationPanel
              character={character}
              onPrepareSpells={handlePrepareSpells}
              onClose={() => setShowSpellPrep(false)}
              isRestPhase={isRestPhase}
            />
          </SlideOutPanel>
        )}

        {/* Merchant HudPopup */}
        {showMerchant && (
          <HudPopup
            title="Visit Merchant"
            corner={corner}
            isRotated={isRotated}
            onClose={() => setShowMerchant(false)}
            className="merchant-hud-popup rest-activity-hud-popup"
            popupId={`merchant-${character?.id || corner}`}
            uiScale={1}
            followHudScale={false}
            anchorRef={hudRef}
            matchAnchorSize
          >
            <MerchantPanel
              character={character}
              characterId={character?.id}
              merchantId={selectedMerchantId}
              merchantData={merchantInventories?.[selectedMerchantId] || null}
              hudSettings={hudSettings}
              corner={corner}
              isRotated={isRotated}
              anchorRef={hudRef}
              onBuyItem={handleBuyItem}
              onSellItem={handleSellItem}
              onClose={() => setShowMerchant(false)}
            />
          </HudPopup>
        )}

        {/* Showboat Slide-out */}
        {showShowboat && (
          <SlideOutPanel
            title="Showboat"
            direction={getSlideDirection(corner)}
            corner={corner === 'topLeft' ? 'topRight' : corner === 'topRight' ? 'topLeft' : corner}
            ownerCorner={corner}
            isRotated={isRotated}
            hudRef={hudRef}
            onClose={() => setShowShowboat(false)}
            className="showboat-slideout"
            draggable={false}
            swipeToClose={false}
            rightPanelOpen={rightPanelOpen}
          >
            <ShowboatPanel
              character={character}
              hudSettings={hudSettings}
              corner={corner}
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
      {isRestPhase && showRestActivities && character && !isStrongholdTestMode && (
        <RestActivitiesPanel
          corner={corner}
          character={character}
          onClose={() => setShowRestActivities(false)}
          onOpenMerchant={() => setShowMerchant(true)}
          onOpenTavern={() => setShowTavern(true)}
          onOpenWalkGrounds={() => setShowWalkGrounds(true)}
          onOpenSponsors={() => setShowSponsors(true)}
          onOpenStorage={() => setShowStorage(true)}
          hudRef={hudRef}
        />
      )}

      {/* Tavern Panel */}
      {showTavern && character && (
        <TavernPanel
          corner={corner}
          character={character}
          hudSettings={hudSettings}
          onClose={() => setShowTavern(false)}
          hudRef={hudRef}
        />
      )}

      {/* Walk the Grounds Panel */}
      {showWalkGrounds && character && (
        <WalkTheGroundsPanel
          corner={corner}
          character={character}
          onClose={() => setShowWalkGrounds(false)}
          hudRef={hudRef}
        />
      )}

      {/* Sponsors Hub Panel - Shows faction selection grid with integrated faction detail */}
      {showSponsors && character && !selectedSponsorFaction && (
        <HudPopup
          title="🏛️ Meet Sponsors"
          corner={corner}
          isRotated={isRotated}
          onClose={() => setShowSponsors(false)}
          uiScale={1}
          followHudScale={false}
          anchorRef={hudRef}
          matchAnchorSize
          className="rest-activity-hud-popup"
          popupId={`sponsor-hub-${character?.id || corner}`}
        >
          <SponsorHubPanel
            factionStandings={gauntletState.groupFactionStandings || state.gauntletState?.groupFactionStandings || {}}
            playerMissions={gauntletState.playerMissions || state.gauntletState?.missionState?.personalMissions || {}}
            characterId={character.id}
            playerGold={character.inventory?.gold || character.inventory?.gp || character.gold || 0}
            availableTime={gauntlet?.state?.restTime?.[character.id]?.available ?? 4}
            onSelectSponsor={(factionId) => setSelectedSponsorFaction(factionId)}
            onAttemptEvent={async (event, factionId) => {
              // Handle sponsor activity event (offering, challenge, research, contacts)
              console.log('[HUD] Attempting sponsor event:', event.name, 'for faction:', factionId);

              // Check gold requirement
              const goldCost = event.cost?.gold || 0;
              const currentGold = character.inventory?.gold || character.inventory?.gp || character.gold || 0;

              if (goldCost > 0 && currentGold < goldCost) {
                dispatch({
                  type: 'ADD_CHAT_MESSAGE',
                  payload: {
                    sender: 'System',
                    content: `Not enough gold! You need ${goldCost} gp for "${event.name}".`,
                    type: 'system',
                    timestamp: Date.now()
                  }
                });
                return { blocked: true };
              }

              if (!gauntlet?.spendRestTime?.(character.id, 1, event.name)) {
                return { blocked: true };
              }

              // Resolve any listed skill check before applying the reward.
              const modifier = event.skillCheck
                ? calculateSkillModifier(character, event.skillCheck.skill)
                : 0;
              const roll = event.skillCheck
                ? await rollHudEventD20({
                    dispatch,
                    hudSettings,
                    corner,
                    character,
                    modifier,
                    label: `${event.skillCheck.skill.replace(/_/g, ' ')} ${event.skillCheck.savingThrow ? 'save' : 'check'} (DC ${event.skillCheck.dc})`,
                    rollType: event.skillCheck.savingThrow ? 'save' : 'skill'
                  })
                : null;
              const total = roll === null ? null : roll + modifier;
              const success = !event.skillCheck || total >= event.skillCheck.dc;

              // Deduct gold cost if any - the cost is paid for the attempt.
              if (goldCost > 0) {
                dispatch({
                  type: 'UPDATE_PC_CURRENCY',
                  payload: {
                    characterId: character.id,
                    currencyType: 'gold',
                    value: currentGold - goldCost
                  }
                });
                console.log('[HUD] Deducted gold:', goldCost, 'New balance:', currentGold - goldCost);
              }

              // Update faction standing using DUAL STANDING SYSTEM
              // Individual gets full standing gain, group gets a fraction (INDIVIDUAL_TO_GROUP_RATIO)
              let personalStandingGain = 0;
              let groupStandingGain = 0;
              if (success && event.standingGain > 0 && gauntlet?.updateDualStanding) {
                gauntlet.updateDualStanding(character.id, factionId, event.standingGain);
                personalStandingGain = event.standingGain;
                groupStandingGain = Math.floor(event.standingGain * 0.5);
                console.log('[HUD] Updated dual faction standing via GauntletContext:', factionId,
                  'Individual +', event.standingGain, 'Group +', Math.floor(event.standingGain * 0.5));
              } else if (success && event.standingGain > 0 && gauntlet?.updateFactionStanding) {
                // Fallback to legacy method if updateDualStanding not available
                gauntlet.updateFactionStanding(factionId, event.standingGain);
                personalStandingGain = event.standingGain;
                groupStandingGain = event.standingGain;
                console.log('[HUD] Updated faction standing via GauntletContext (legacy):', factionId, '+', event.standingGain);
              }

              // Log the activity
              dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                  sender: character.name,
                  content: success
                    ? `completed "${event.name}" for personal faction Favor (+${personalStandingGain})${groupStandingGain > 0 ? ` and party Favor (+${groupStandingGain})` : ''}${goldCost > 0 ? ` (-${goldCost} gp)` : ''}`
                    : `failed the ${event.skillCheck.skill} check for "${event.name}" (${roll} ${modifier >= 0 ? '+' : '-'} ${Math.abs(modifier)} = ${total} vs DC ${event.skillCheck.dc})${goldCost > 0 ? ` (-${goldCost} gp)` : ''}`,
                  type: 'system',
                  timestamp: Date.now()
                }
              });

              return {
                success,
                goldSpent: goldCost,
                personalStandingGain,
                groupStandingGain,
                rollResult: event.skillCheck ? {
                  skill: event.skillCheck.skill.charAt(0).toUpperCase() + event.skillCheck.skill.slice(1),
                  roll,
                  modifier,
                  total,
                  dc: event.skillCheck.dc
                } : null
              };
            }}
            onClose={() => setShowSponsors(false)}
            isRotated={isRotated}
            compact={true}
          />
        </HudPopup>
      )}

      {/* Sponsor Dialogue Panel - Shows when a faction is selected */}
      {showSponsors && character && selectedSponsorFaction && (
        <HudPopup
          title="🏛️ Sponsor Dialogue"
          corner={corner}
          isRotated={isRotated}
          onClose={() => setSelectedSponsorFaction(null)}
          uiScale={1}
          followHudScale={false}
          anchorRef={hudRef}
          matchAnchorSize
          className="rest-activity-hud-popup"
          popupId={`sponsor-dialogue-${character?.id || corner}`}
        >
          <SponsorDialoguePanel
            factionId={selectedSponsorFaction}
            standing={(gauntletState.groupFactionStandings || state.gauntletState?.groupFactionStandings || {})[selectedSponsorFaction] || 0}
            onClose={() => setSelectedSponsorFaction(null)}
            onAction={(action, option) => {
              // Handle sponsor actions like show_missions, open_gift_interface
              if (action === 'show_missions') {
                console.log('Show missions for faction:', selectedSponsorFaction);
              }
            }}
            onStandingChange={(factionId, amount) => {
              dispatch({
                type: 'UPDATE_FACTION_STANDING',
                payload: { factionId, amount }
              });
            }}
            isRotated={isRotated}
            uiScale={state?.settings?.uiScale ?? 1}
            compact={true}
          />
        </HudPopup>
      )}

      {/* FactionInquiryPanel removed - now integrated into SponsorHubPanel's CompactFactionDetail view */}

      {/* Storage Panel */}
      {showStorage && character && (
        <HudPopup
          title="📦 Personal Storage"
          corner={corner}
          isRotated={isRotated}
          onClose={() => setShowStorage(false)}
          uiScale={1}
          followHudScale={false}
          anchorRef={hudRef}
          matchAnchorSize
          className="rest-activity-hud-popup"
          popupId={`personal-storage-${character?.id || corner}`}
        >
          <StoragePanel
            characterId={character.id}
            character={character}
            onClose={() => setShowStorage(false)}
            corner={corner}
            isRotated={isRotated}
            anchorRef={hudRef}
          />
        </HudPopup>
      )}

      {/* Potion Offer Popup - shown when another character offers this character a potion */}
      {showPotionOfferPopup && (
        <PotionOfferPopup
          offer={pendingPotionOffer}
          onAccept={() => {
            // Accept the potion - execute the give action
            dispatch({
              type: 'GIVE_POTION_TO_ALLY',
              payload: {
                giverId: pendingPotionOffer.giverId,
                targetId: pendingPotionOffer.targetId,
                item: pendingPotionOffer.item,
                healing: pendingPotionOffer.potionHealing
              }
            });

            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: character?.name || 'Character',
                content: `accepted ${pendingPotionOffer.potionName} from ${pendingPotionOffer.giverName}`,
                type: 'action',
                timestamp: Date.now()
              }
            });
          }}
          onDecline={() => {
            // Decline the potion - no action consumed
            dispatch({ type: 'CANCEL_POTION_OFFER' });

            dispatch({
              type: 'ADD_CHAT_MESSAGE',
              payload: {
                sender: character?.name || 'Character',
                content: `declined ${pendingPotionOffer.potionName} from ${pendingPotionOffer.giverName}`,
                type: 'action',
                timestamp: Date.now()
              }
            });
          }}
          isRotated={isRotated}
          corner={corner}
        />
      )}

      {/* Group Mission Vote Popup - Shows when there's a pending group mission vote */}
      <GroupMissionVotePopup
        characterId={character?.id}
        characterName={character?.name}
        allPlayers={Array.from(state.playerCharacters?.values() || [])}
      />

      {/* Personal Mission Progress Popup - Shows when clicking mission badge */}
      {showPersonalMissionProgress && personalMission && (
        <PersonalMissionProgressPopup
          characterId={character?.id}
          characterName={character?.name}
          missionData={personalMission.missionData}
          progress={personalMission.progress}
          status={personalMission.status}
          lockedIn={personalMission.lockedIn || inCombat}
          onClose={() => setShowPersonalMissionProgress(false)}
          onCancel={() => {
            dispatch({
              type: 'CANCEL_PERSONAL_MISSION_DURING_COMBAT',
              payload: { characterId: character?.id }
            });
            setShowPersonalMissionProgress(false);
          }}
          corner={corner}
          isRotated={isRotated}
        />
      )}

      {/* Stronghold Contribution Popup - Shows when there's an active building proposal */}
      {showContribution && activeProposal && character && (() => {
        // Get individual character tokens from inventory or sponsorTokens property
        const charTokensFromInventory = character.inventory?.sponsorTokens || character.sponsorTokens || {};
        const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
        const pcTokensFromMap = pcFromMap?.inventory?.sponsorTokens || pcFromMap?.sponsorTokens || {};
        const characterTokens = {
          green: Math.max(charTokensFromInventory.green || 0, pcTokensFromMap.green || 0),
          blue: Math.max(charTokensFromInventory.blue || 0, pcTokensFromMap.blue || 0),
          red: Math.max(charTokensFromInventory.red || 0, pcTokensFromMap.red || 0)
        };

        return (
          <ContributionPopup
            corner={corner}
            isRotated={isRotated}
            buildingId={activeProposal.buildingId}
            character={character}
            characterGold={character.inventory?.gold || character.inventory?.gp || character.gold || character.gp || 0}
            characterTokens={characterTokens}
            allContributions={{
              ...(activeProposal.contributions || {}),
              [character.id]: localContribution
            }}
            onContribute={handleContribute}
            onConfirm={handleConfirmContribution}
            onClose={handleCloseContribution}
          />
        );
      })()}
    </>
  );
};

export default GauntletPlayerHUD;
