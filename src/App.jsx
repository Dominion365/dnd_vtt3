import React from 'react';
import { GameProvider, useGame } from './context/GameContext/index.js';
import { GauntletProvider } from './context/GauntletContext';
import { FactionWarsProvider } from './context/FactionWarsContext';
import { CharactermancerProvider } from './components/Charactermancer/CharactermancerContext';
import NotificationProvider from './context/NotificationContext';
import ToastContainer from './components/shared/ToastContainer';
import GameBoard from './components/GameBoard';
import HUDContainer from './components/HUD/HUDContainer';
import Menu from './components/Menu/Menu';
import InitiativeTracker from './components/Initiative/InitiativeTracker';
import FPSCounter from './components/FPSCounter/FPSCounter';
import RightSidePanel from './components/RightSidePanel/RightSidePanel';
import CharacterSheetViewer from './components/CharacterSheet/CharacterSheetViewer';
import PCSheetManager from './components/PlayerCharacterSheet/PCSheetManager';
import SpellCastingOverlay from './components/SpellCasting/SpellCastingOverlay';
import MiniMusicPlayer from './components/MusicPlayer/MiniMusicPlayer';
import GlobalMusicPlayer from './components/MusicPlayer/GlobalMusicPlayer';
import ImportMapDialog from './components/Menu/ImportMapDialog';
import Charactermancer from './components/Charactermancer/Charactermancer';
import DiceRollPopup from './components/Dice/DiceRollPopup';
import DemoAdventureManager from './components/DemoAdventure/DemoAdventureManager';
import GauntletManager from './components/Gauntlet/GauntletManager';
import AdventureManager from './components/Gauntlet/AdventureManager';
import FactionWarsManager from './components/FactionWars/FactionWarsManager';
import WallDrawingPanel from './components/WallDrawing/WallDrawingPanel';
import LevelsPanel from './components/WallDrawing/LevelsPanel';
import WallDetectionPanel from './components/WallDrawing/WallDetectionPanel';
import { ContestResultOverlay, CrowdFavorPopup } from './components/Combat';
import ActionConfirmationPopup from './components/GauntletHUD/components/ActionConfirmationPopup';
import ActionResultPopup from './components/GauntletHUD/components/ActionResultPopup';
import ConcentrationCheckPopup from './components/GauntletHUD/components/ConcentrationCheckPopup';
import DeathSavePopup from './components/GauntletHUD/components/DeathSavePopup';
import DominatedCreaturePopup from './components/HUD/DominatedCreaturePopup';
import useChoiceDialog from './hooks/useChoiceDialog.jsx';
import useGlobalTouchKeyboard from './hooks/useGlobalTouchKeyboard.jsx';
import TouchKeyboard from './components/GauntletHUD/components/TouchKeyboard.jsx';
import OpportunityAttackPopup from './components/GauntletHUD/components/OpportunityAttackPopup.jsx';
import MonsterSuggestionPopup from './components/GauntletHUD/components/MonsterSuggestionPopup.jsx';
import WeatherMenu from './components/WeatherMenu/WeatherMenu.jsx';
import SharedImageOverlay from './components/shared/SharedImageOverlay.jsx';
import HandoutChoiceDialog from './components/shared/HandoutChoiceDialog.jsx';
import MerchantConfigPanel from './components/Merchant/MerchantConfigPanel.jsx';
import BarterPanel from './components/Merchant/BarterPanel.jsx';
import TitleScreen from './components/TitleScreen/TitleScreen';
import './App.css';
import './styles/touch-optimizations.css';
import { useAIOrchestrator } from './hooks/useAIOrchestrator';
import SpellCastingSystem from './systems/SpellCastingSystem';
import { getSpellEffectType, EFFECT_TYPES } from './systems/SpellEffectManager';
import { getSpellAnimationConfig } from './utils/spellEffects';
import { getEffectiveArmorClass } from './utils/combatStats';
import { rollDice } from './utils/dice';

const DiceBoxComponent = React.lazy(() => import('./components/Dice/DiceBox'));

// Global flag to easily check if this instance is a second-screen player window
const urlParams = new URLSearchParams(window.location.search);
window.isPlayerWindow = urlParams.get('mode') === 'player';

function AppContent() {
  const {
    state,
    dispatch,
    updateSettings,
    advanceTurn,
    toggleRightPanel,
    resetZoom,
    setWeatherEffect,
    clearWeather,
    toggleWeatherMenu,
    toggleWeatherEffect,
    setEffectIntensity,
    setEffectScale,
    setEffectPerspective,
    setTimeOfDay,
    setCustomDarkness
  } = useGame();

  // Track whether browser player has dismissed the lobby screen
  const [lobbyDismissed, setLobbyDismissed] = React.useState(false);

  // Enable AI Orchestration for normal combat
  useAIOrchestrator();

  const { ChoiceDialog } = useChoiceDialog();
  const [fps, setFps] = React.useState(0);
  const [showSkipTurnButton, setShowSkipTurnButton] = React.useState(false);
  const frameCountRef = React.useRef(0);
  const lastTimeRef = React.useRef(performance.now());

  // Store diceState in a ref to avoid stale closures during async dice completion.
  const diceStateRef = React.useRef(state.diceState);
  diceStateRef.current = state.diceState;

  // Store diceState.onComplete in a ref to avoid stale closures
  const diceOnCompleteRef = React.useRef(null);
  diceOnCompleteRef.current = state.diceState.onComplete;

  // Memoize the onRollComplete callback to prevent constant re-renders
  const handleDiceRollComplete = React.useCallback((result) => {
    // Remember which request produced this result. Initiative can queue a new
    // character's roll from the completion callback below, so an unconditional
    // delayed hide would otherwise tear down that newer roll mid-animation.
    const completedRollTrigger = diceStateRef.current?.rollTrigger;
    const selectionMode = diceStateRef.current?.selectionMode;
    const resultDisplayDuration = diceStateRef.current?.showPopup
      ? (diceStateRef.current?.popupDuration || 3000)
      : 2000;
    const displayResult = selectionMode && result?.rolls?.length
      ? {
          ...result,
          total: selectionMode === 'highest'
            ? Math.max(...result.rolls)
            : Math.min(...result.rolls),
          selectionMode
        }
      : result;
    // 3D dice have their own popup path. Keep their results out of the
    // legacy board dice result slot, which renders the old two-position cards.
    dispatch({ type: 'CLEAR_DICE_RESULT' });

    if (diceStateRef.current?.showPopup) {
      dispatch({
        type: 'SET_DICE_POPUP',
        payload: { show: true, result: displayResult }
      });
    }

    // Call the onComplete callback if provided (using ref to get latest)
    if (diceOnCompleteRef.current) {
      diceOnCompleteRef.current(displayResult);
    }

    // Keep the settled die visible for the same duration as its result card.
    // Both begin their 300ms exit transition together when the countdown ends.
    setTimeout(() => {
      if (diceStateRef.current?.rollTrigger === completedRollTrigger) {
        dispatch({ type: 'HIDE_3D_DICE' });
      }
    }, resultDisplayDuration);
  }, [dispatch]);

  // Global Touch Keyboard Integration
  const {
    isTouchKeyboardEnabled,
    getFocusedInput,
    clearFocusedInput,
    autoAttachToInputs,
    hasActiveKeyboards
  } = useGlobalTouchKeyboard();

  // Auto-attach touch keyboard to all input fields
  React.useEffect(() => {
    if (!isTouchKeyboardEnabled) return;

    // Auto-attach to common input patterns
    const cleanup = autoAttachToInputs();

    // Set up MutationObserver for dynamic content
    const observer = new MutationObserver((mutations) => {
      let shouldReattach = false;

      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if any added nodes are inputs or contain inputs
          for (let node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // 1. Check if the node itself is an input/textarea
              const isMatch = (el) => {
                const tagName = el.tagName.toUpperCase();
                if (tagName === 'TEXTAREA') return true;
                if (el.contentEditable === 'true' || el.getAttribute('contenteditable') === 'true') return true;
                if (tagName === 'INPUT') {
                  const type = el.getAttribute('type')?.toLowerCase() || el.type?.toLowerCase() || 'text';
                  const textTypes = ['text', 'number', 'email', 'password', 'search', 'tel', 'url'];
                  return textTypes.includes(type) && !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color'].includes(type);
                }
                return false;
              };

              if (isMatch(node)) {
                shouldReattach = true;
                break;
              }

              // 2. Check if the node contains any inputs
              const inputs = node.querySelectorAll?.('input[type="text"], input[type="number"], input[type="email"], input[type="password"], input[type="search"], input[type="tel"], input:not([type]), textarea, [contenteditable="true"]');
              if (inputs && inputs.length > 0) {
                shouldReattach = true;
                break;
              }
            }
          }
        }
      });

      // Re-attach if new inputs were added
      if (shouldReattach) {
        setTimeout(() => {
          autoAttachToInputs();
        }, 100);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      cleanup?.();
      observer.disconnect();
    };
  }, [isTouchKeyboardEnabled, autoAttachToInputs]);

  React.useEffect(() => {
    const handleKeyPress = (e) => {
      // Check if the focused element is an input, textarea, or contenteditable element
      const activeElement = document.activeElement;
      const isInputElement = activeElement?.tagName === 'INPUT' ||
        activeElement?.tagName === 'TEXTAREA' ||
        activeElement?.contentEditable === 'true';

      if (e.key === 'f' || e.key === 'F') {
        updateSettings({ showFPS: !state.settings.showFPS });
      }
      if (e.key === 't' || e.key === 'T') {
        setShowSkipTurnButton(prev => !prev);
      }
      if (e.key === 'p' || e.key === 'P') {
        // Only toggle the right panel if not focused on an input element
        if (!isInputElement) {
          toggleRightPanel();
        }
      }
      if (e.key === 'r' || e.key === 'R') {
        // Reset zoom and pan when zoom gets stuck
        resetZoom();
      }
      if (e.key === 'v' || e.key === 'V') {
        // Toggle weather menu - only if not focused on an input element
        if (!isInputElement) {
          toggleWeatherMenu();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [state.settings.showFPS, updateSettings, toggleRightPanel, resetZoom]);

  React.useEffect(() => {
    const updateFPS = () => {
      const currentTime = performance.now();
      frameCountRef.current++;

      if (currentTime >= lastTimeRef.current + 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / (currentTime - lastTimeRef.current)));
        frameCountRef.current = 0;
        lastTimeRef.current = currentTime;
      }

      requestAnimationFrame(updateFPS);
    };

    const animationId = requestAnimationFrame(updateFPS);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Aggressive touch filtering for Player Window to try and prevent OS cursor stealing/synthetic mouse clicks
  React.useEffect(() => {
    if (!window.isPlayerWindow) return;

    // We intercept touchstart at the capturing phase.
    // By calling preventDefault() on touch events, we stop the browser from emitting
    // synthetic mousedown, mousemove, and mouseup events.
    // Note: This might break drag-and-drop if it relies on synthetic mouse events instead of pure touch events!
    const handleTouchStart = (e) => {
      // If we're interacting with an input, let it through
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
      }

      // We don't indiscriminately call preventDefault() here because it breaks pure touch scrolling 
      // and valid touch-based drag/drop. But if we wanted to be incredibly aggressive to stop mouse emulation:
      // e.preventDefault();

      // A safer approach: we simply stop mouse events directly instead.
    };

    const blockSyntheticMouse = (e) => {
      // If a mouse event is fired, check if we want to block it.
      // Easiest heuristic: if it's the player window, and it's a "mouse" event, 
      // block it unless it's genuinely needed. 
      // Since it's a touch screen intended device, we can try blocking mouse down/up/move 
      // entirely to prevent the browser from thinking the mouse is there, though the OS still moves the cursor.
    };

    // document.addEventListener('touchstart', handleTouchStart, { passive: false, capture: true });
    // document.addEventListener('mousedown', blockSyntheticMouse, { capture: true });

    // Actually, the most reliable way to prevent default synthetic mouse events in React/Web 
    // is to just preventDefault on the touchstart, but only if it's not a scrollable area.
    // Since the OS cursor jump happens *before* the browser event, JavaScript cannot stop the cursor from warping.

    return () => {
      // cleanup
    };
  }, []);

  // Determine if we should show the title/lobby screen
  // Show for browser players (loaded from game server or tunnel URL, not Electron/dev) who haven't joined a room
  const isBrowserPlayer = React.useMemo(() => {
    if (window.electronAPI || window.isPlayerWindow) return false;
    const port = window.location.port;
    // Dev servers use 5173 or 3000 - those are NOT browser players
    if (port === '5173' || port === '3000') return false;
    // Everything else (port 8080, tunnel URLs with no port, etc.) IS a browser player
    return true;
  }, []);
  // Show the title/lobby screen until the player explicitly dismisses it
  // This ensures the lobby is always visible during connection + waiting phase
  const showTitleScreen = isBrowserPlayer && !lobbyDismissed;

  return (
    <div className="app-container">
      {/* Title/Lobby Screen for browser players */}
      {showTitleScreen && (
        <TitleScreen onDismiss={() => setLobbyDismissed(true)} />
      )}

      {/* Fully unmount GameBoard during gauntlet/adventure hub/intro phases to prevent memory leaks */}
      {(!state.gauntletModeActive ||
        !['intro', 'selection', 'story_intro', 'hub'].includes(state.gauntletState?.step)) &&
        (!state.adventureModeActive ||
          !['intro', 'selection'].includes(state.adventureState?.step)) && (
          <GameBoard />
        )}
      <HUDContainer />
      <InitiativeTracker />
      {!window.isPlayerWindow && <Menu />}
      {state.showMusicWidget && <MiniMusicPlayer />}
      <GlobalMusicPlayer />
      {!state.adventureModeActive && !window.isPlayerWindow && <RightSidePanel />}
      <CharacterSheetViewer />
      <PCSheetManager />
      <SpellCastingOverlay />

      {/* Merchant Barter System */}
      {state.merchantConfigTarget && (
        <MerchantConfigPanel
          entityId={state.merchantConfigTarget}
          onClose={() => dispatch({ type: 'CLOSE_MERCHANT_CONFIG' })}
        />
      )}
      {state.activeBarter && <BarterPanel />}

      <DemoAdventureManager />
      <GauntletManager />
      <AdventureManager />
      <FactionWarsManager />
      {state.wallDrawingMode?.active && !window.isPlayerWindow && <WallDrawingPanel />}
      {state.levelsPanel?.active && !window.isPlayerWindow && <LevelsPanel />}
      {state.wallDetectionState?.active && !window.isPlayerWindow && <WallDetectionPanel />}
      {state.showImportDialog && !window.isPlayerWindow && (
        <ImportMapDialog
          isOpen={state.showImportDialog}
          onClose={() => dispatch({ type: 'TOGGLE_IMPORT_DIALOG', payload: false })}
          onImport={(newMap) => {
            dispatch({ type: 'SET_MAP', payload: newMap.value || newMap.path });
            if (newMap.gridConfig) {
              dispatch({ type: 'UPDATE_GRID_CONFIGURATION', payload: newMap.gridConfig });
            }
            dispatch({ type: 'TOGGLE_IMPORT_DIALOG', payload: false });
          }}
        />
      )}

      {/* Global 3D Dice Box - Mounted when 3D dice enabled OR when a dice roll is triggered 
          (e.g., initiative rolls with 'digital' dice mode dispatch SHOW_3D_DICE even if global setting is off) */}
      {(state.settings.use3DDice || state.diceState.active) && (
        <React.Suspense fallback={null}>
          <DiceBoxComponent
            notation={state.diceState.notation}
            autoRoll={state.diceState.autoRoll}
            centered={state.diceState.position === 'center'}
            position={state.diceState.position || 'center'}
            diceColor={state.diceState.diceColor}
            diceTextColor={state.diceState.diceTextColor}
            diceScale={state.diceState.diceScale}
            diceRollLocation={state.diceState.diceRollLocation}
            visible={state.diceState.active}
            rollTrigger={state.diceState.rollTrigger}
            onRollComplete={handleDiceRollComplete}
          />
        </React.Suspense>
      )}

      {/* Global Touch Keyboard - Rendered when focused input exists */}
      {isTouchKeyboardEnabled && getFocusedInput() && (
        <TouchKeyboard
          {...getFocusedInput()}
        />
      )}

      {/* Dice Roll Popup - Shows result with character info */}
      {state.diceState.showPopup && state.diceState.result && (
        <DiceRollPopup
          result={state.diceState.result}
          rollerName={state.diceState.rollerName}
          rollerToken={state.diceState.rollerToken}
          rollLabel={state.diceState.rollLabel}
          modifier={state.diceState.modifier}
          position={state.diceState.position || 'center'}
          hudColor={state.diceState.diceColor}
          duration={state.diceState.popupDuration || 3000}
          onClose={() => dispatch({ type: 'CLEAR_DICE_POPUP' })}
        />
      )}

      {/* Choice Dialog for pending bonus applications */}
      <ChoiceDialog />

      {/* Weather Effects Menu */}
      {state.showWeatherMenu && (
        <WeatherMenu
          isOpen={state.showWeatherMenu}
          onClose={() => toggleWeatherMenu(false)}
          weatherEffects={state.weatherEffects}
          timeOfDay={state.timeOfDay}
          onToggleEffect={toggleWeatherEffect}
          onSetEffectIntensity={setEffectIntensity}
          onSetEffectScale={setEffectScale}
          onSetEffectPerspective={setEffectPerspective}
          onSetTimeOfDay={setTimeOfDay}
          onSetCustomDarkness={setCustomDarkness}
          onClearWeather={clearWeather}
        />
      )}

      {/* Contest Result Overlay - Shows when a contested check occurs */}
      {state.contestResult && (
        <ContestResultOverlay
          contestResult={state.contestResult}
          onDismiss={() => dispatch({ type: 'CLEAR_CONTEST_RESULT' })}
        />
      )}

      {/* Crowd Favor Popup - Shows floating +/- favor changes (Gauntlet Mode) */}
      {state.crowdFavorPopup && (
        <CrowdFavorPopup
          favorChange={state.crowdFavorPopup}
          currentCrowdFavor={state.crowdFavor[state.crowdFavorPopup.characterId]?.current || 0}
          onComplete={() => dispatch({ type: 'CLEAR_CROWD_FAVOR_POPUP' })}
        />
      )}

      {/* Opportunity Attack Popup */}
      <OpportunityAttackPopup />

      {/* Monster Suggestion Popup */}
      <MonsterSuggestionPopup />



      {/* Action Confirmation Popup - Shows when a target is selected for attack/spell */}
      {state.pendingAction && (() => {
        // Use hudCorner from pendingAction if available (passed from GauntletPlayerHUD)
        // Fall back to looking up from gauntletHudSettings by actorId
        let foundCorner = state.pendingAction?.hudCorner || 'bottomLeft';
        let foundRotated = foundCorner === 'topLeft' || foundCorner === 'topRight';

        // Fallback: If no hudCorner in pendingAction, try to find from gauntletHudSettings
        if (!state.pendingAction?.hudCorner) {
          const actorId = state.pendingAction?.actorId;
          if (actorId && state.gauntletHudSettings) {
            for (const [corner, settings] of Object.entries(state.gauntletHudSettings)) {
              if (settings?.assignedCharacterId === actorId) {
                foundCorner = corner;
                foundRotated = corner === 'topLeft' || corner === 'topRight';
                break;
              }
            }
          }
        }

        return (
          <ActionConfirmationPopup
            pendingAction={state.pendingAction}
            uiScale={state.settings.uiScale || 1}
            corner={foundCorner}
            isRotated={foundRotated}
            onConfirm={() => {
              // Execute the action
              const { pendingAction } = state;
              if (!pendingAction) return;

              // Get attacker and target from state (check multiple sources)
              let attacker = state.characters.find(c => c.id === pendingAction.actorId) ||
                state.enemies.find(e => e.id === pendingAction.actorId) ||
                state.turnOrder.find(t => t.id === pendingAction.actorId);

              // Also check playerCharacters Map for PC spellcasters
              if (!attacker && state.playerCharacters instanceof Map) {
                attacker = state.playerCharacters.get(pendingAction.actorId);
              }

              // Ensure attacker has grid position (PC from playerCharacters might not have it)
              if (attacker && (attacker.gridX === undefined || attacker.gridY === undefined)) {
                // First check spellCastingState (most reliable for spell casting)
                if (state.spellCastingState?.caster?.gridX !== undefined) {
                  attacker = { ...attacker, gridX: state.spellCastingState.caster.gridX, gridY: state.spellCastingState.caster.gridY };
                } else {
                  // Fallback to characters/turnOrder
                  const attackerWithPos = state.characters.find(c => c.id === pendingAction.actorId) ||
                    state.turnOrder.find(t => t.id === pendingAction.actorId);
                  if (attackerWithPos) {
                    attacker = { ...attacker, gridX: attackerWithPos.gridX, gridY: attackerWithPos.gridY };
                  }
                }
              }

              let target = state.characters.find(c => c.id === pendingAction.targetId) ||
                state.enemies.find(e => e.id === pendingAction.targetId) ||
                state.turnOrder.find(t => t.id === pendingAction.targetId);

              // Also check playerCharacters Map for target
              if (!target && state.playerCharacters instanceof Map) {
                target = state.playerCharacters.get(pendingAction.targetId);
              }

              // Ensure target has grid position
              if (target && (target.gridX === undefined || target.gridY === undefined)) {
                const targetWithPos = state.characters.find(c => c.id === pendingAction.targetId) ||
                  state.enemies.find(e => e.id === pendingAction.targetId) ||
                  state.turnOrder.find(t => t.id === pendingAction.targetId);
                if (targetWithPos) {
                  target = { ...target, gridX: targetWithPos.gridX, gridY: targetWithPos.gridY };
                }
              }

              const isBatchSpell = pendingAction.type === 'CAST_SPELL_MULTI';
              const areaTarget = pendingAction.targetLocation ? {
                id: `area:${pendingAction.targetLocation.gridX}:${pendingAction.targetLocation.gridY}`,
                name: pendingAction.targetName || 'Spell area',
                gridX: pendingAction.targetLocation.gridX,
                gridY: pendingAction.targetLocation.gridY,
                isAreaTarget: true
              } : null;

              if (!target && isBatchSpell) {
                const firstBatchTarget = pendingAction.targets?.[0];
                target = firstBatchTarget
                  ? state.characters.find(c => c.id === firstBatchTarget.id) ||
                    state.enemies.find(e => e.id === firstBatchTarget.id) ||
                    state.turnOrder.find(t => t.id === firstBatchTarget.id) ||
                    (state.playerCharacters instanceof Map ? state.playerCharacters.get(firstBatchTarget.id) : null)
                  : areaTarget;
              }

              if (!attacker || (!target && !isBatchSpell)) {
                console.error('[Action] Could not find attacker or target');
                dispatch({ type: 'CANCEL_PENDING_ACTION' });
                return;
              }

              // ========== CONTEST ACTIONS (GRAPPLE/SHOVE) ==========
              if (pendingAction.type === 'GRAPPLE' || pendingAction.type === 'SHOVE') {
                // Check if 3D dice should be used for the initiator
                const playerHudCorner = pendingAction.hudCorner || foundCorner;
                const playerHudSettings = state.gauntletHudSettings?.[playerHudCorner] || {};
                const use3DDiceForContest = playerHudSettings.diceMode === 'digital' || state.settings.use3DDice;

                const hudThemeColors = {
                  topLeft: '#FF6B6B',
                  topRight: '#4ECDC4',
                  bottomLeft: '#45B7D1',
                  bottomRight: '#96CEB4'
                };
                const contestDiceColor = hudThemeColors[playerHudCorner] || '#9b59b6';

                if (use3DDiceForContest) {
                  // ========== 3D DICE PATH FOR CONTESTS ==========
                  const contestType = pendingAction.type.toLowerCase();
                  const contestLabel = pendingAction.type === 'GRAPPLE' ? 'Grapple' : 'Shove';

                  // Roll for initiator first
                  dispatch({
                    type: 'SHOW_3D_DICE',
                    payload: {
                      notation: '1d20',
                      autoRoll: true,
                      position: 'center',
                      rollerId: attacker.id,
                      rollerName: attacker.name || attacker.role,
                      rollerToken: attacker.portraitPath || attacker.images?.token,
                      rollType: 'contest',
                      rollLabel: `${contestLabel}: Athletics`,
                      diceColor: contestDiceColor,
                      showPopup: false,
                      popupDuration: 3000,
                      onComplete: (initiatorDiceResult) => {
                        const initiatorRoll = initiatorDiceResult.rolls?.[0] || initiatorDiceResult.value || Math.floor(Math.random() * 20) + 1;

                        // Small delay, then roll for defender
                        setTimeout(() => {
                          dispatch({
                            type: 'SHOW_3D_DICE',
                            payload: {
                              notation: '1d20',
                              autoRoll: true,
                              position: 'center',
                              rollerId: target.id,
                              rollerName: target.name || target.role,
                              rollerToken: target.portraitPath || target.images?.token,
                              rollType: 'contest',
                              rollLabel: `${contestLabel}: Athletics/Acrobatics`,
                              diceColor: '#e74c3c', // Red for defender
                              showPopup: false,
                              popupDuration: 3000,
                              onComplete: (defenderDiceResult) => {
                                const defenderRoll = defenderDiceResult.rolls?.[0] || defenderDiceResult.value || Math.floor(Math.random() * 20) + 1;

                                // Dispatch contest resolution with pre-rolled values
                                dispatch({
                                  type: 'RESOLVE_CONTEST',
                                  payload: {
                                    contestType,
                                    initiatorId: attacker.id,
                                    targetId: target.id,
                                    shoveType: pendingAction.actionData?.shoveType || 'prone',
                                    prerolledInitiator: initiatorRoll,
                                    prerolledDefender: defenderRoll
                                  }
                                });
                              }
                            }
                          });
                        }, 500); // Small delay between rolls
                      }
                    }
                  });

                  // Clear targeting mode and pending action immediately
                  dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                  dispatch({ type: 'CANCEL_ALL_MODES' });
                  dispatch({ type: 'USE_ACTION' });
                  return;
                }

                // Fallback: No 3D dice - use synchronous contest resolution
                dispatch({
                  type: 'RESOLVE_CONTEST',
                  payload: {
                    contestType: pendingAction.type.toLowerCase(),
                    initiatorId: attacker.id,
                    targetId: target.id,
                    shoveType: pendingAction.actionData?.shoveType || 'prone'
                  }
                });

                // Clear targeting mode and pending action
                dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                dispatch({ type: 'CANCEL_ALL_MODES' });
                dispatch({ type: 'USE_ACTION' });
                return;
              }

              // ========== SPELL CASTING ==========
              if (pendingAction.type === 'CAST_SPELL' || pendingAction.type === 'CAST_CANTRIP' || pendingAction.type === 'CAST_SPELL_MULTI') {
                console.log('[Spell Confirm] Processing spell cast:', pendingAction);
                const spell = pendingAction.actionData;
                if (!spell) {
                  console.error('[Spell] No spell data in pending action');
                  dispatch({ type: 'CANCEL_PENDING_ACTION' });
                  return;
                }

                const resourceSpell = spell.spell || spell;
                const isScriptoriumCast = resourceSpell._castFromScriptorium === true &&
                  (resourceSpell._scriptoriumUsesRemaining || 0) > 0;
                const isSpellScrollCast = resourceSpell._castFromScroll === true && Boolean(resourceSpell._scrollItemId);
                const consumeSpellResource = (spellLevel) => {
                  if (isScriptoriumCast) {
                    dispatch({
                      type: 'CONSUME_SCRIPTORIUM_CAST',
                      payload: {
                        characterId: attacker.id,
                        spellId: resourceSpell._scriptoriumSpellId || resourceSpell.id
                      }
                    });
                    dispatch({
                      type: 'ADD_CHAT_MESSAGE',
                      payload: {
                        sender: attacker.name,
                        content: `uses the Scriptorium casting of ${resourceSpell.name}; the scroll is preserved.`,
                        type: 'system',
                        timestamp: Date.now()
                      }
                    });
                    return;
                  }
                  if (isSpellScrollCast) {
                    dispatch({
                      type: 'CONSUME_INVENTORY_ITEM',
                      payload: { characterId: attacker.id, itemId: resourceSpell._scrollItemId }
                    });
                    return;
                  }
                  if (spellLevel > 0) {
                    dispatch({
                      type: 'USE_SPELL_SLOT',
                      payload: { characterId: attacker.id, slotLevel: spellLevel }
                    });
                  }
                };

                const playerHudCorner = pendingAction.hudCorner || foundCorner;
                const playerHudSettings = state.gauntletHudSettings?.[playerHudCorner] || {};
                const use3DDiceForSpell = playerHudSettings.diceMode === 'digital' || state.settings.use3DDice;
                const spellDiceColor = playerHudSettings.diceColor || '#9b59b6';
                const spellDiceScale = playerHudSettings.diceScale || 6;

                const dispatchSpellDamageFeedback = ({
                  targetEntity,
                  notation,
                  rolls,
                  modifier = 0,
                  total,
                  damageType = 'force',
                  delay = 0
                }) => {
                  const targetName = targetEntity.name || targetEntity.role || 'Target';
                  const rollData = {
                    dice: notation,
                    rolls,
                    modifier,
                    total,
                    damage: total,
                    damageType,
                    rollType: 'damage',
                    target: targetName
                  };

                  dispatch({
                    type: 'ADD_DICE_ROLL_LOG',
                    payload: {
                      id: `spell-damage-${Date.now()}-${targetEntity.id}`,
                      user: attacker.name || attacker.role || pendingAction.actorName,
                      purpose: `${spell.name} Damage`,
                      rollType: 'damage',
                      notation,
                      modifier,
                      total,
                      target: targetName,
                      damageType,
                      result: rollData,
                      timestamp: Date.now()
                    }
                  });

                  dispatch({
                    type: 'ADD_CHAT_MESSAGE',
                    payload: {
                      sender: attacker.name || attacker.role || pendingAction.actorName,
                      content: `${spell.name} hits ${targetName} for ${total} ${damageType} damage.`,
                      type: 'combat',
                      timestamp: Date.now()
                    }
                  });

                  setTimeout(() => {
                    dispatch({
                      type: 'PLAY_HIT_ANIMATION',
                      payload: {
                        targetId: targetEntity.id,
                        targetPosition: { gridX: targetEntity.gridX, gridY: targetEntity.gridY },
                        hitType: 'damage',
                        damage: total,
                        damageType
                      }
                    });
                    dispatch({
                      type: 'TRIGGER_HIT_EFFECT',
                      payload: {
                        targetX: targetEntity.gridX,
                        targetY: targetEntity.gridY,
                        attackerX: attacker.gridX,
                        attackerY: attacker.gridY,
                        hitEffect: state.settings.hitEffect || 'pushback'
                      }
                    });
                  }, delay);
                };

                // ========== NON-DAMAGE SPELL ROUTING ==========
                // Route healing, buff, debuff, and utility spells through SpellCastingSystem
                // which properly handles effect application instead of treating them as damage
                const spellEffectType = getSpellEffectType(spell);
                const isNonDamageSpell = [EFFECT_TYPES.HEALING, EFFECT_TYPES.BUFF, EFFECT_TYPES.DEBUFF, EFFECT_TYPES.UTILITY, EFFECT_TYPES.MOVEMENT, EFFECT_TYPES.SUMMONING].includes(spellEffectType);

                if (isNonDamageSpell) {
                  console.log('[Spell Confirm] Non-damage spell detected, routing through SpellCastingSystem:', spellEffectType);
                  const spellSystem = new SpellCastingSystem(state, dispatch);

                  // Collect targets for non-damage spells
                  let targetList = [];
                  if (pendingAction.type === 'CAST_SPELL_MULTI' && pendingAction.targets) {
                    // Multi-target: resolve each target from state
                    targetList = pendingAction.targets.map(t => {
                      return state.characters.find(c => c.id === t.id) ||
                        state.enemies.find(e => e.id === t.id) ||
                        state.turnOrder.find(to => to.id === t.id) ||
                        (state.playerCharacters instanceof Map ? state.playerCharacters.get(t.id) : null) ||
                        t;
                    }).filter(Boolean);
                    if (targetList.length === 0 && areaTarget) targetList = [areaTarget];
                  } else if (target) {
                    targetList = [target];
                  }

                  if (targetList.length > 0) {
                    const spellLevel = pendingAction.spellLevel || spell.level || 0;
                    const currentRound = state.rightPanel?.round || 1;
                    spellSystem.executeSpellByEffectType(spell, attacker, targetList, spellLevel, currentRound);

                    consumeSpellResource(spellLevel);
                  }

                  // Clear modes and use action
                  dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                  dispatch({ type: 'CANCEL_ALL_MODES' });
                  dispatch({ type: 'CANCEL_SPELL_TARGETING' });
                  dispatch({ type: 'USE_ACTION' });
                  return;
                }

                // ========== MULTI-TARGET DAMAGE SPELLS ==========
                // Handle CAST_SPELL_MULTI for damage spells (Magic Missile, Scorching Ray, etc.)
                if (pendingAction.type === 'CAST_SPELL_MULTI' && pendingAction.targets) {
                  console.log('[Spell Confirm] Multi-target damage spell:', spell.name);
                  const spellSystem = new SpellCastingSystem(state, dispatch);
                  const spellLevel = pendingAction.spellLevel || spell.level || 0;

                  // Resolve all targets from state
                  const multiTargets = pendingAction.targets.map(t => {
                    let resolved = state.characters.find(c => c.id === t.id) ||
                      state.enemies.find(e => e.id === t.id) ||
                      state.turnOrder.find(to => to.id === t.id) ||
                      (state.playerCharacters instanceof Map ? state.playerCharacters.get(t.id) : null);
                    // Ensure grid position
                    if (resolved && (resolved.gridX === undefined || resolved.gridY === undefined)) {
                      const withPos = state.characters.find(c => c.id === t.id) ||
                        state.enemies.find(e => e.id === t.id) ||
                        state.turnOrder.find(to => to.id === t.id);
                      if (withPos) resolved = { ...resolved, gridX: withPos.gridX, gridY: withPos.gridY };
                    }
                    return resolved || (t.isAreaTarget ? t : null);
                  }).filter(Boolean);
                  if (multiTargets.length === 0 && areaTarget) multiTargets.push(areaTarget);

                  if (multiTargets.length > 0) {
                    const currentRound = state.rightPanel?.round || 1;
                    const isAutomaticHit = !spell.spellAttack && !spell.attackRoll && !spell.savingThrow;
                    let damageNotation = pendingAction.damage || spell.damage?.dice ||
                      (typeof spell.damage === 'string' ? spell.damage : '');

                    if (!/\d+d\d+/i.test(damageNotation)) {
                      const entriesText = JSON.stringify(spell.entries || []);
                      damageNotation = entriesText.match(/\{@damage\s+(\d+d\d+(?:\s*[+-]\s*\d+)?)\}/i)?.[1] ||
                        entriesText.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)/i)?.[1] ||
                        ({ 'Magic Missile': '1d4+1' }[spell.name] || '');
                    }
                    if (spell.name === 'Magic Missile' && /^1d4$/i.test(String(damageNotation).trim())) {
                      damageNotation = '1d4+1';
                    }

                    const damageMatch = String(damageNotation).replace(/\s+/g, '').match(/^(\d+)d(\d+)(?:([+-])(\d+))?$/i);

                    if (isAutomaticHit && damageMatch) {
                      const dicePerTarget = Number(damageMatch[1]);
                      const dieSize = Number(damageMatch[2]);
                      const modifier = damageMatch[4]
                        ? Number(damageMatch[4]) * (damageMatch[3] === '-' ? -1 : 1)
                        : 0;
                      const combinedNotation = `${dicePerTarget * multiTargets.length}d${dieSize}`;
                      const damageType = spell.damageInflict?.[0] || spell.damage?.type || pendingAction.damageType || 'force';

                      const resolveAutomaticHitRoll = (diceResult) => {
                        const rolledFaces = Array.isArray(diceResult?.rolls) ? diceResult.rolls : [];
                        const results = {
                          spell,
                          caster: attacker,
                          spellLevel,
                          targets: multiTargets.map((targetEntity, index) => {
                            const start = index * dicePerTarget;
                            const rolls = rolledFaces.slice(start, start + dicePerTarget);
                            const total = rolls.reduce((sum, value) => sum + value, 0) + modifier;
                            return {
                              target: targetEntity,
                              autoHit: true,
                              damage: {
                                notation: damageNotation,
                                rolls,
                                modifier,
                                total,
                                damageType
                              }
                            };
                          })
                        };

                        spellSystem.applySpellEffects(results);
                        spellSystem.triggerVisualEffects(results);

                        results.targets.forEach((targetResult, index) => {
                          const impactDelay = spell.name === 'Magic Missile'
                            ? 500 + index * 150
                            : index * 140;
                          dispatchSpellDamageFeedback({
                            targetEntity: targetResult.target,
                            notation: damageNotation,
                            rolls: targetResult.damage.rolls,
                            modifier,
                            total: targetResult.damage.total,
                            damageType,
                            delay: impactDelay
                          });
                        });

                        dispatch({
                          type: 'SHOW_ACTION_RESULT_POPUP',
                          payload: {
                            actorName: pendingAction.actorName,
                            actorToken: pendingAction.actorToken,
                            actionName: spell.name,
                            actionIcon: pendingAction.actionIcon || '✨',
                            targetName: `${multiTargets.length} targets`,
                            damage: results.targets.reduce((sum, item) => sum + item.damage.total, 0),
                            damageType,
                            success: true,
                            isFriendlyFire: pendingAction.targets.some(item => item.isFriendlyFire),
                            actorHudCorner: playerHudCorner,
                            displayBothSides: true,
                            duration: 8000,
                            targetResults: results.targets.map((item) => {
                              const pendingTarget = pendingAction.targets.find(targetItem => String(targetItem.id) === String(item.target.id));
                              return {
                                targetId: item.target.id,
                                targetName: item.target.name || item.target.role,
                                targetToken: item.target.portraitPath || item.target.images?.token || pendingTarget?.token,
                                success: true,
                                autoHit: true,
                                damageRolls: item.damage.rolls,
                                damageModifier: item.damage.modifier,
                                damage: item.damage.total,
                                damageType: item.damage.damageType,
                                isFriendlyFire: pendingTarget?.isFriendlyFire === true
                              };
                            })
                          }
                        });
                      };

                      if (use3DDiceForSpell) {
                        dispatch({
                          type: 'SHOW_3D_DICE',
                          payload: {
                            notation: combinedNotation,
                            autoRoll: true,
                            position: playerHudCorner,
                            rollerId: attacker.id,
                            rollerName: attacker.name || attacker.role,
                            rollerToken: attacker.portraitPath || attacker.images?.token,
                            rollType: 'damage',
                            rollLabel: `${spell.name} Damage`,
                            diceColor: spellDiceColor,
                            diceScale: spellDiceScale,
                            showPopup: false,
                            popupDuration: 3000,
                            onComplete: resolveAutomaticHitRoll
                          }
                        });
                      } else {
                        resolveAutomaticHitRoll(rollDice(combinedNotation));
                      }
                    } else {
                      const results = spellSystem.executeSpell(spell, attacker, multiTargets, spellLevel, currentRound);
                      results?.targets?.forEach((targetResult, index) => {
                        if (!targetResult.damage?.total) return;
                        dispatchSpellDamageFeedback({
                          targetEntity: targetResult.target,
                          notation: targetResult.damage.notation || damageNotation || 'damage',
                          rolls: targetResult.damage.rolls || [],
                          modifier: targetResult.damage.modifier || 0,
                          total: targetResult.damage.total,
                          damageType: targetResult.damage.damageType,
                          delay: index * 140
                        });
                      });

                      if (results?.targets?.length) {
                        dispatch({
                          type: 'SHOW_ACTION_RESULT_POPUP',
                          payload: {
                            actorName: pendingAction.actorName,
                            actorToken: pendingAction.actorToken,
                            actionName: spell.name,
                            actionIcon: pendingAction.actionIcon || '✨',
                            actorHudCorner: playerHudCorner,
                            displayBothSides: true,
                            duration: 8000,
                            targetResults: results.targets.map((item) => {
                              const pendingTarget = pendingAction.targets.find(targetItem => String(targetItem.id) === String(item.target.id));
                              return {
                                targetId: item.target.id,
                                targetName: item.target.name || item.target.role,
                                targetToken: item.target.portraitPath || item.target.images?.token || pendingTarget?.token,
                                success: item.hit !== false && item.saveResult?.success !== true,
                                autoHit: item.autoHit === true,
                                roll: item.attackRoll?.rolls?.[0],
                                modifier: item.attackRoll?.bonus,
                                total: item.attackRoll?.total,
                                savePassed: item.saveResult?.success,
                                damageRolls: item.damage?.rolls || [],
                                damageModifier: item.damage?.modifier || 0,
                                damage: item.damage?.total,
                                damageType: item.damage?.damageType,
                                isFriendlyFire: pendingTarget?.isFriendlyFire === true
                              };
                            })
                          }
                        });
                      }
                    }

                    consumeSpellResource(spellLevel);
                  }

                  // Clear modes and use action
                  dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                  dispatch({ type: 'CANCEL_ALL_MODES' });
                  dispatch({ type: 'CANCEL_SPELL_TARGETING' });
                  dispatch({ type: 'USE_ACTION' });
                  return;
                }

                // Get caster stats for spell attack/save DC
                const spellcasting = attacker.spellcasting || {};
                const spellAbility = spellcasting.ability || 'intelligence';
                const abilityScore = attacker.abilityScores?.[spellAbility]?.base || 10;
                const abilityMod = Math.floor((abilityScore - 10) / 2);
                const profBonus = attacker.proficiencyBonus || 2;
                const spellAttackBonus = abilityMod + profBonus;
                const spellSaveDC = 8 + abilityMod + profBonus;

                // Determine if spell uses attack roll
                const isSpellAttack = spell.spellAttack || spell.attackRoll ||
                  spell.entries?.some(e => typeof e === 'string' && e.toLowerCase().includes('spell attack'));

                let isHit = false;
                let isCrit = false;
                let isFumble = false;
                let attackRoll = 0;
                let attackTotal = 0;
                let damage = 0;
                let damageRolls = [];
                let damageNotationForFeedback = '';
                let damageModifierForFeedback = 0;
                const targetAC = getEffectiveArmorClass(target, state);

                // Saving throw tracking
                let isSavingThrowSpell = false;
                let saveType = null;
                let saveRoll = 0;
                let saveMod = 0;
                let saveTotal = 0;
                let savePassed = false;

                if (isSpellAttack) {
                  // Roll spell attack
                  attackRoll = Math.floor(Math.random() * 20) + 1;
                  isCrit = attackRoll === 20;
                  isFumble = attackRoll === 1;
                  attackTotal = attackRoll + spellAttackBonus;
                  isHit = isCrit || (!isFumble && attackTotal >= targetAC);
                } else if (spell.savingThrow) {
                  // Saving throw spell - target rolls save
                  isSavingThrowSpell = true;
                  saveType = Array.isArray(spell.savingThrow) ? spell.savingThrow[0] : spell.savingThrow;
                  saveMod = target.savingThrows?.[saveType]?.modifier || 0;
                  saveRoll = Math.floor(Math.random() * 20) + 1;
                  saveTotal = saveRoll + saveMod;
                  savePassed = saveTotal >= spellSaveDC;
                  isHit = !savePassed; // Failed save = hit
                } else {
                  // Auto-hit spell (like Magic Missile)
                  isHit = true;
                }

                // Get animation config early (needed for dice color)
                const damageType = spell.damageInflict?.[0] || spell.damage?.type || 'force';
                const animationColor = {
                  fire: { primary: '#FF4500', secondary: '#FFD700' },
                  cold: { primary: '#87CEEB', secondary: '#FFFFFF' },
                  lightning: { primary: '#FFD700', secondary: '#FFFFFF' },
                  thunder: { primary: '#9370DB', secondary: '#E6E6FA' },
                  acid: { primary: '#32CD32', secondary: '#ADFF2F' },
                  poison: { primary: '#9ACD32', secondary: '#006400' },
                  necrotic: { primary: '#4B0082', secondary: '#8B008B' },
                  radiant: { primary: '#FFD700', secondary: '#FFFACD' },
                  force: { primary: '#9370DB', secondary: '#DDA0DD' },
                  psychic: { primary: '#FF69B4', secondary: '#FFB6C1' }
                }[damageType] || { primary: '#9370DB', secondary: '#DDA0DD' };
                const baseSpellAnimationConfig = getSpellAnimationConfig(spell);
                const spellAnimationConfig = {
                  ...baseSpellAnimationConfig,
                  color: baseSpellAnimationConfig.color || animationColor
                };

                // Roll damage if hit
                if (isHit) {
                  let damageDice = pendingAction.damage || spell.damage?.dice || '1d8';

                  // Handle damage object format
                  if (typeof spell.damage === 'object' && spell.damage?.dice) {
                    damageDice = spell.damage.dice;
                  }

                  // Extract damage from 5e-tools format entries if not found or if it's "varies"
                  // Look for patterns like "{@damage 4d6}" in entries
                  if ((damageDice === '1d8' || damageDice === 'varies' || !damageDice.match(/\d+d\d+/i)) && spell.entries) {
                    const entriesText = JSON.stringify(spell.entries);
                    const damageMatch = entriesText.match(/\{@damage (\d+d\d+(?:\s*\+\s*\d+)?)\}/i);
                    if (damageMatch) {
                      damageDice = damageMatch[1];
                    } else {
                      // Fallback: look for just dice notation in entries
                      const diceMatch = entriesText.match(/(\d+d\d+)/i);
                      if (diceMatch) {
                        damageDice = diceMatch[1];
                      }
                    }
                  }

                  // Final fallback based on spell name (common spells)
                  if (!damageDice.match(/\d+d\d+/i)) {
                    const spellDamageDefaults = {
                      'Guiding Bolt': '4d6',
                      'Sacred Flame': '1d8',
                      'Fire Bolt': '1d10',
                      'Eldritch Blast': '1d10',
                      'Fireball': '8d6',
                      'Lightning Bolt': '8d6',
                      'Magic Missile': '1d4+1',
                      'Cure Wounds': '1d8',
                      'Healing Word': '1d4'
                    };
                    damageDice = spellDamageDefaults[spell.name] || '1d8';
                  }

                  // Also check scalingLevelDice for cantrips that scale
                  if (spell.scalingLevelDice && spell.level === 0) {
                    const characterLevel = attacker.level || 1;
                    const scalingTiers = Object.keys(spell.scalingLevelDice).map(Number).sort((a, b) => b - a);
                    for (const tier of scalingTiers) {
                      if (characterLevel >= tier) {
                        damageDice = spell.scalingLevelDice[tier];
                        break;
                      }
                    }
                  }

                  console.log('[Spell Damage] Extracted damage dice:', damageDice, 'from spell:', spell.name);

                  // Parse damage dice for notation
                  const diceMatch = damageDice.match(/(\d+)?d(\d+)(?:\s*\+\s*(\d+))?/i);
                  const damageBonus = diceMatch ? parseInt(diceMatch[3] || 0) : 0;
                  damageNotationForFeedback = damageDice;
                  damageModifierForFeedback = damageBonus;

                  // Determine dice notation for 3D dice
                  const diceNotation = isCrit ? damageDice.replace(/(\d+)d/, (match, num) => `${parseInt(num) * 2}d`) : damageDice;

                  // Use 3D dice if enabled - wait for result before applying damage
                  if (use3DDiceForSpell && damageDice) {
                    // Trigger spell charge animation around caster (2 second charge with growing intensity)
                    dispatch({
                      type: 'TRIGGER_SPELL_CHARGE',
                      payload: {
                        casterPosition: { gridX: attacker.gridX, gridY: attacker.gridY },
                        chargeEffectType: 'SPELL_CHARGE_AURA', // Orbiting particle effect
                        colorConfig: animationColor,
                        duration: 2000 // 2 seconds charge time
                      }
                    });

                    // Trigger spell animation after 2 seconds when charge completes
                    setTimeout(() => {
                      console.log('[Spell Animation] Dispatching TRIGGER_SPELL_ANIMATION:', {
                        spellName: spell.name,
                        caster: { gridX: attacker.gridX, gridY: attacker.gridY },
                        target: { gridX: target.gridX, gridY: target.gridY },
                        isHit,
                        damageType,
                        animationColor
                      });

                      dispatch({
                        type: 'TRIGGER_SPELL_ANIMATION',
                        payload: {
                          spellName: spell.name,
                          animationConfig: spellAnimationConfig,
                          caster: {
                            id: attacker.id,
                            gridX: attacker.gridX,
                            gridY: attacker.gridY
                          },
                          targets: [{
                            id: target.id,
                            gridX: target.gridX,
                            gridY: target.gridY,
                            hit: isHit,
                            missed: !isHit
                          }]
                        }
                      });
                    }, 2000); // 2 second delay - matches charge animation duration

                    // Show 3D dice and wait for result via onComplete callback
                    dispatch({
                      type: 'SHOW_3D_DICE',
                      payload: {
                        notation: diceNotation,
                        autoRoll: true,
                        position: playerHudCorner,
                        rollerId: attacker.id,
                        rollerName: attacker.name || attacker.role,
                        rollerToken: attacker.portraitPath,
                        rollType: 'damage',
                        rollLabel: `${spell.name} Damage`,
                        diceColor: spellDiceColor || animationColor.primary,
                        diceScale: spellDiceScale,
                        showPopup: false, // We'll show our own popup after
                        popupDuration: 3000,
                        onComplete: (diceResult) => {
                          // Calculate final damage from dice result
                          // diceResult structure: { rolls: Array, total: number, results: Array }
                          const diceTotal = diceResult.total || diceResult.value || 0;
                          const finalDamage = diceTotal + damageBonus;

                          console.log('[Spell Damage] 3D Dice result:', diceResult, 'Dice total:', diceTotal, 'Final damage:', finalDamage);

                          // Apply damage - handle various HP formats
                          const targetCurrentHp = typeof target.hp === 'number'
                            ? target.hp
                            : (target.hitPoints?.current ?? target.hp?.current ?? target.currentHp ?? 0);
                          const newHp = Math.max(0, targetCurrentHp - finalDamage);
                          dispatch({
                            type: 'UPDATE_HP',
                            payload: { entityId: target.id, newHp }
                          });

                          dispatchSpellDamageFeedback({
                            targetEntity: target,
                            notation: damageDice,
                            rolls: diceResult.rolls || [],
                            modifier: damageBonus,
                            total: finalDamage,
                            damageType
                          });

                          // Show result popup with actual dice result
                          dispatch({
                            type: 'SHOW_ACTION_RESULT_POPUP',
                            payload: {
                              actorName: pendingAction.actorName,
                              actorToken: pendingAction.actorToken,
                              actionName: spell.name,
                              actionIcon: pendingAction.actionIcon || '✨',
                              targetName: pendingAction.targetName,
                              targetToken: pendingAction.targetToken,
                              roll: isSpellAttack ? attackRoll : undefined,
                              modifier: isSpellAttack ? spellAttackBonus : undefined,
                              total: isSpellAttack ? attackTotal : undefined,
                              damage: finalDamage,
                              damageRolls: diceResult.rolls,
                              damageType: damageType,
                              success: isHit,
                              isCrit,
                              isFumble,
                              isFriendlyFire: pendingAction.isFriendlyFire,
                              isSavingThrowSpell,
                              saveType,
                              saveRoll,
                              saveMod,
                              saveTotal,
                              savePassed,
                              saveDC: isSavingThrowSpell ? spellSaveDC : undefined,
                              actorHudCorner: playerHudCorner,
                              displayBothSides: true,
                              duration: 8000
                            }
                          });
                        }
                      }
                    });

                    consumeSpellResource(pendingAction.spellLevel || spell.level || 0);

                    // Clear modes and use action (don't wait for dice)
                    dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                    dispatch({ type: 'CANCEL_ALL_MODES' });
                    dispatch({ type: 'CANCEL_SPELL_TARGETING' });
                    dispatch({ type: 'USE_ACTION' });
                    return;
                  }

                  // Fallback: No 3D dice - roll damage synchronously
                  if (diceMatch) {
                    const numDice = parseInt(diceMatch[1] || 1);
                    const dieSize = parseInt(diceMatch[2]);

                    const rollCount = isCrit ? numDice * 2 : numDice;
                    for (let i = 0; i < rollCount; i++) {
                      const roll = Math.floor(Math.random() * dieSize) + 1;
                      damageRolls.push(roll);
                      damage += roll;
                    }
                    damage += damageBonus;
                  }
                }

                // Apply damage (for non-3D dice path)
                if (isHit && damage > 0) {
                  const newHp = Math.max(0, (target.hp || target.hitPoints?.current || 0) - damage);
                  dispatch({
                    type: 'UPDATE_HP',
                    payload: { entityId: target.id, newHp }
                  });

                  dispatchSpellDamageFeedback({
                    targetEntity: target,
                    notation: damageNotationForFeedback,
                    rolls: damageRolls,
                    modifier: damageModifierForFeedback,
                    total: damage,
                    damageType
                  });
                }

                // Dispatch spell animation (for non-3D dice path)
                console.log('[Spell Animation] Dispatching TRIGGER_SPELL_ANIMATION:', {
                  spellName: spell.name,
                  caster: { gridX: attacker.gridX, gridY: attacker.gridY },
                  target: { gridX: target.gridX, gridY: target.gridY },
                  isHit,
                  damageType,
                  animationColor
                });

                dispatch({
                  type: 'TRIGGER_SPELL_ANIMATION',
                  payload: {
                    spellName: spell.name,
                    animationConfig: spellAnimationConfig,
                    caster: {
                      id: attacker.id,
                      gridX: attacker.gridX,
                      gridY: attacker.gridY
                    },
                    targets: [{
                      id: target.id,
                      gridX: target.gridX,
                      gridY: target.gridY,
                      hit: isHit,
                      missed: !isHit
                    }]
                  }
                });

                // Show result popup (for non-3D dice path)
                dispatch({
                  type: 'SHOW_ACTION_RESULT_POPUP',
                  payload: {
                    actorName: pendingAction.actorName,
                    actorToken: pendingAction.actorToken,
                    actionName: spell.name,
                    actionIcon: pendingAction.actionIcon || '✨',
                    targetName: pendingAction.targetName,
                    targetToken: pendingAction.targetToken,
                    roll: isSpellAttack ? attackRoll : undefined,
                    modifier: isSpellAttack ? spellAttackBonus : undefined,
                    total: isSpellAttack ? attackTotal : undefined,
                    damage: isHit ? damage : undefined,
                    damageType: damageType,
                    success: isHit,
                    isCrit,
                    isFumble,
                    isFriendlyFire: pendingAction.isFriendlyFire,
                    // Saving throw data for spells like Sacred Flame
                    isSavingThrowSpell,
                    saveType,
                    saveRoll,
                    saveMod,
                    saveTotal,
                    savePassed,
                    saveDC: isSavingThrowSpell ? spellSaveDC : undefined,
                    actorHudCorner: playerHudCorner,
                    displayBothSides: true,
                    duration: 8000
                  }
                });

                consumeSpellResource(pendingAction.spellLevel || spell.level || 0);

                // Clear modes and use action
                dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                dispatch({ type: 'CANCEL_ALL_MODES' });
                dispatch({ type: 'CANCEL_SPELL_TARGETING' });
                dispatch({ type: 'USE_ACTION' });
                return;
              }

              // ========== WEAPON ATTACKS ==========
              const attackBonus = pendingAction.attackBonus || pendingAction.actionData?.attackBonus || 0;
              const targetAC = getEffectiveArmorClass(target, state);
              const damageDice = pendingAction.damage || pendingAction.actionData?.damageDice || '1d6';

              // Check if player has 3D dice enabled in their HUD settings
              // Use the hudCorner from pendingAction to look up the correct HUD's dice mode
              const playerHudCorner = pendingAction.hudCorner || foundCorner;
              const playerHudSettings = state.gauntletHudSettings?.[playerHudCorner] || {};
              const use3DDiceForAttack = playerHudSettings.diceMode === 'digital' || state.settings.use3DDice;

              // Get dice color based on HUD theme
              const hudThemeColors = {
                topLeft: '#FF6B6B',
                topRight: '#4ECDC4',
                bottomLeft: '#45B7D1',
                bottomRight: '#96CEB4'
              };
              const attackDiceColor = hudThemeColors[playerHudCorner] || '#dc3545';

              if (use3DDiceForAttack) {
                // ========== 3D DICE PATH FOR ATTACKS ==========
                // Show 3D dice for attack roll, then damage roll in sequence
                dispatch({
                  type: 'SHOW_3D_DICE',
                  payload: {
                    notation: `1d20+${attackBonus}`,
                    autoRoll: true,
                    position: 'center',
                    rollerId: attacker.id,
                    rollerName: attacker.name || attacker.role,
                    rollerToken: attacker.portraitPath,
                    rollType: 'attack',
                    rollLabel: `${pendingAction.actionName} Attack`,
                    diceColor: attackDiceColor,
                    showPopup: false,
                    popupDuration: 3000,
                    onComplete: (attackDiceResult) => {
                      // Get the d20 result from the dice roll
                      const attackRoll = attackDiceResult.rolls?.[0] || attackDiceResult.value || Math.floor(Math.random() * 20) + 1;
                      const attackTotal = attackRoll + attackBonus;
                      const isCrit = attackRoll === 20;
                      const isFumble = attackRoll === 1;
                      const isHit = isCrit || (!isFumble && attackTotal >= targetAC);

                      console.log('[3D Attack] Attack roll result:', attackRoll, 'Total:', attackTotal, 'vs AC:', targetAC, 'Hit:', isHit);

                      if (isHit) {
                        // Parse damage dice for crit doubling
                        const diceMatch = damageDice.match(/(\d+)?d(\d+)(?:\s*\+\s*(\d+))?/i);
                        const damageBonus = diceMatch ? parseInt(diceMatch[3] || 0) : 0;
                        const damageNotation = isCrit
                          ? damageDice.replace(/(\d+)d/, (match, num) => `${parseInt(num) * 2}d`)
                          : damageDice;

                        // Roll damage with 3D dice
                        setTimeout(() => {
                          dispatch({
                            type: 'SHOW_3D_DICE',
                            payload: {
                              notation: damageNotation,
                              autoRoll: true,
                              position: 'center',
                              rollerId: attacker.id,
                              rollerName: attacker.name || attacker.role,
                              rollerToken: attacker.portraitPath,
                              rollType: 'damage',
                              rollLabel: `${pendingAction.actionName} Damage`,
                              diceColor: attackDiceColor,
                              showPopup: false,
                              popupDuration: 3000,
                              onComplete: (damageDiceResult) => {
                                const diceTotal = damageDiceResult.total || damageDiceResult.value || 0;
                                const finalDamage = Math.max(1, diceTotal);

                                console.log('[3D Attack] Damage roll result:', diceTotal, 'Final damage:', finalDamage);

                                // Apply damage to target
                                const targetCurrentHp = typeof target.hp === 'number'
                                  ? target.hp
                                  : (target.hitPoints?.current ?? target.hp?.current ?? target.currentHp ?? 0);
                                const newHp = Math.max(0, targetCurrentHp - finalDamage);
                                dispatch({
                                  type: 'UPDATE_HP',
                                  payload: { entityId: target.id, newHp }
                                });

                                // Trigger hit effect on target token
                                dispatch({
                                  type: 'TRIGGER_HIT_EFFECT',
                                  payload: {
                                    targetX: target.gridX,
                                    targetY: target.gridY,
                                    attackerX: attacker.gridX,
                                    attackerY: attacker.gridY,
                                    hitEffect: state.settings.hitEffect || 'pushback'
                                  }
                                });

                                // Log the attack
                                dispatch({
                                  type: 'ADD_CHAT_MESSAGE',
                                  payload: {
                                    sender: pendingAction.actorName,
                                    content: `hits ${pendingAction.targetName} with ${pendingAction.actionName} for ${finalDamage} ${pendingAction.damageType || 'damage'}!${isCrit ? ' CRITICAL HIT!' : ''}`,
                                    type: 'combat',
                                    timestamp: Date.now(),
                                    rollData: {
                                      dice: '1d20',
                                      rolls: [attackRoll],
                                      modifier: attackBonus,
                                      total: attackTotal,
                                      isCrit,
                                      isFumble: false,
                                      damage: finalDamage,
                                      damageType: pendingAction.damageType || 'damage'
                                    }
                                  }
                                });

                                // Show action result popup
                                dispatch({
                                  type: 'SHOW_ACTION_RESULT_POPUP',
                                  payload: {
                                    actorName: pendingAction.actorName,
                                    actorToken: pendingAction.actorToken,
                                    actionName: pendingAction.actionName,
                                    actionIcon: pendingAction.actionIcon || '⚔️',
                                    targetName: pendingAction.targetName,
                                    targetToken: pendingAction.targetToken,
                                    roll: attackRoll,
                                    modifier: attackBonus,
                                    total: attackTotal,
                                    damage: finalDamage,
                                    damageRolls: damageDiceResult.rolls,
                                    damageType: pendingAction.damageType,
                                    success: true,
                                    isCrit,
                                    isFumble: false,
                                    isFriendlyFire: pendingAction.isFriendlyFire
                                  }
                                });
                              }
                            }
                          });
                        }, 500); // Small delay between attack and damage rolls
                      } else {
                        // Miss - log and show result
                        dispatch({
                          type: 'ADD_CHAT_MESSAGE',
                          payload: {
                            sender: pendingAction.actorName,
                            content: `misses ${pendingAction.targetName} with ${pendingAction.actionName}!${isFumble ? ' Critical Miss!' : ''}`,
                            type: 'combat',
                            timestamp: Date.now(),
                            rollData: {
                              dice: '1d20',
                              rolls: [attackRoll],
                              modifier: attackBonus,
                              total: attackTotal,
                              isCrit: false,
                              isFumble
                            }
                          }
                        });

                        // Show miss result popup
                        dispatch({
                          type: 'SHOW_ACTION_RESULT_POPUP',
                          payload: {
                            actorName: pendingAction.actorName,
                            actorToken: pendingAction.actorToken,
                            actionName: pendingAction.actionName,
                            actionIcon: pendingAction.actionIcon || '⚔️',
                            targetName: pendingAction.targetName,
                            targetToken: pendingAction.targetToken,
                            roll: attackRoll,
                            modifier: attackBonus,
                            total: attackTotal,
                            success: false,
                            isCrit: false,
                            isFumble,
                            isFriendlyFire: pendingAction.isFriendlyFire
                          }
                        });
                      }
                    }
                  }
                });

                // Clear targeting mode and pending action immediately (don't wait for dice)
                dispatch({ type: 'CONFIRM_PENDING_ACTION' });
                dispatch({ type: 'CANCEL_ALL_MODES' });
                dispatch({ type: 'USE_ACTION' });
                return;
              }

              // ========== FALLBACK: NO 3D DICE - SYNCHRONOUS ROLLS ==========
              // Roll attack (d20 + attack bonus)
              const attackRoll = Math.floor(Math.random() * 20) + 1;
              const isCrit = attackRoll === 20;
              const isFumble = attackRoll === 1;
              const attackTotal = attackRoll + attackBonus;

              // Determine hit/miss
              const isHit = isCrit || (!isFumble && attackTotal >= targetAC);

              let damage = 0;
              let damageRolls = [];

              if (isHit) {
                // Roll damage
                // Parse damage dice (e.g., "1d8+3" or "2d6")
                const diceMatch = damageDice.match(/(\d+)?d(\d+)(?:\s*\+\s*(\d+))?/i);
                if (diceMatch) {
                  const numDice = parseInt(diceMatch[1] || 1);
                  const dieSize = parseInt(diceMatch[2]);
                  const damageBonus = parseInt(diceMatch[3] || 0);

                  // Roll dice (double on crit)
                  const rollCount = isCrit ? numDice * 2 : numDice;
                  for (let i = 0; i < rollCount; i++) {
                    const roll = Math.floor(Math.random() * dieSize) + 1;
                    damageRolls.push(roll);
                    damage += roll;
                  }
                  damage += damageBonus;
                } else {
                  // Fallback: simple number
                  damage = parseInt(damageDice) || 5;
                }
              }

              // Apply damage to target
              if (isHit && damage > 0) {
                const newHp = Math.max(0, (target.hp || target.hitPoints?.current || 0) - damage);
                dispatch({
                  type: 'UPDATE_HP',
                  payload: {
                    entityId: target.id,
                    newHp
                  }
                });

                // Trigger hit effect on target token
                dispatch({
                  type: 'TRIGGER_HIT_EFFECT',
                  payload: {
                    targetX: target.gridX,
                    targetY: target.gridY,
                    attackerX: attacker.gridX,
                    attackerY: attacker.gridY,
                    hitEffect: state.settings.hitEffect || 'pushback'
                  }
                });
              }

              // Log the attack
              dispatch({
                type: 'ADD_CHAT_MESSAGE',
                payload: {
                  sender: pendingAction.actorName,
                  content: isHit
                    ? `hits ${pendingAction.targetName} with ${pendingAction.actionName} for ${damage} ${pendingAction.damageType || 'damage'}!${isCrit ? ' CRITICAL HIT!' : ''}`
                    : `misses ${pendingAction.targetName} with ${pendingAction.actionName}!${isFumble ? ' Critical Miss!' : ''}`,
                  type: 'combat',
                  timestamp: Date.now(),
                  rollData: {
                    dice: '1d20',
                    rolls: [attackRoll],
                    modifier: attackBonus,
                    total: attackTotal,
                    isCrit,
                    isFumble,
                    damage: isHit ? damage : undefined,
                    damageType: isHit ? (pendingAction.damageType || 'damage') : undefined
                  }
                }
              });

              // Show action result popup
              dispatch({
                type: 'SHOW_ACTION_RESULT_POPUP',
                payload: {
                  actorName: pendingAction.actorName,
                  actorToken: pendingAction.actorToken,
                  actionName: pendingAction.actionName,
                  actionIcon: pendingAction.actionIcon || '⚔️',
                  targetName: pendingAction.targetName,
                  targetToken: pendingAction.targetToken,
                  roll: attackRoll,
                  modifier: attackBonus,
                  total: attackTotal,
                  damage: isHit ? damage : undefined,
                  damageType: pendingAction.damageType,
                  success: isHit,
                  isCrit,
                  isFumble,
                  isFriendlyFire: pendingAction.isFriendlyFire
                }
              });

              // Clear targeting mode and pending action
              dispatch({ type: 'CONFIRM_PENDING_ACTION' });
              dispatch({ type: 'CANCEL_ALL_MODES' });
              dispatch({ type: 'USE_ACTION' });
            }}
            onCancel={() => {
              dispatch({ type: 'CANCEL_PENDING_ACTION' });
            }}
          />
        );
      })()}

      {/* Action Result Popup - Shows attack/spell results on both top and bottom */}
      {state.actionResultPopup && (
        <ActionResultPopup
          result={state.actionResultPopup}
          onDismiss={() => dispatch({ type: 'HIDE_ACTION_RESULT_POPUP' })}
          duration={8000}
          uiScale={state.settings.uiScale || 1}
          popupTransparency={state.settings.popupTransparency || 0}
        />
      )}

      {/* Dominated Creature Popup - Shows when a charmed/dominated creature's turn starts */}
      {state.dominatedCreatureState?.active && (
        <DominatedCreaturePopup
          creature={
            state.enemies?.find(e => e.id === state.dominatedCreatureState.creatureId) ||
            state.characters?.find(c => c.id === state.dominatedCreatureState.creatureId)
          }
          controllerName={state.dominatedCreatureState.controllerName}
          dominatedState={state.dominatedCreatureState}
          dominationInfo={state.dominatedCreatures?.[state.dominatedCreatureState.creatureId]}
          allEnemies={[...(state.enemies || []), ...(state.characters?.filter(c => !c.isPlayer) || [])]}
          allPlayers={state.characters?.filter(c => c.isPlayer) || []}
          onSelectAction={(action) => dispatch({
            type: 'SET_DOMINATED_CREATURE_ACTION',
            payload: { action, target: null }
          })}
          onSelectTarget={(target) => dispatch({
            type: 'SET_DOMINATED_CREATURE_ACTION',
            payload: { action: state.dominatedCreatureState.selectedAction, target }
          })}
          onConfirmAttack={() => {
            // Execute the attack using the dominated creature
            const creature = state.enemies?.find(e => e.id === state.dominatedCreatureState.creatureId) ||
              state.characters?.find(c => c.id === state.dominatedCreatureState.creatureId);
            const action = state.dominatedCreatureState.selectedAction;
            const target = state.dominatedCreatureState.selectedTarget;

            if (creature && action && target) {
              // Dispatch attack action (will be handled by WeaponSystem or similar)
              dispatch({
                type: 'DOMINATED_CREATURE_ATTACK',
                payload: { creatureId: creature.id, action, targetId: target.id }
              });

              // Show action result (simplified damage roll)
              const attackBonus = action.toHit || 3;
              const attackRoll = Math.floor(Math.random() * 20) + 1;
              const isCrit = attackRoll === 20;
              const isFumble = attackRoll === 1;
              const attackTotal = attackRoll + attackBonus;
              const targetAC = getEffectiveArmorClass(target, state);
              const isHit = isCrit || (!isFumble && attackTotal >= targetAC);

              let damage = 0;
              if (isHit && action.damageDice) {
                const diceMatch = action.damageDice.match(/(\d+)?d(\d+)(?:\s*\+\s*(\d+))?/i);
                if (diceMatch) {
                  const numDice = parseInt(diceMatch[1] || 1);
                  const dieSize = parseInt(diceMatch[2]);
                  const damageBonus = parseInt(diceMatch[3] || 0);
                  const rollCount = isCrit ? numDice * 2 : numDice;
                  for (let i = 0; i < rollCount; i++) {
                    damage += Math.floor(Math.random() * dieSize) + 1;
                  }
                  damage += damageBonus;
                }
              }

              if (isHit && damage > 0) {
                const newHp = Math.max(0, (target.hp || target.hitPoints?.current || 0) - damage);
                dispatch({ type: 'UPDATE_HP', payload: { entityId: target.id, newHp } });
              }

              dispatch({
                type: 'SHOW_ACTION_RESULT_POPUP',
                payload: {
                  actorName: creature.name,
                  actorToken: creature.portraitPath,
                  actionName: action.name,
                  actionIcon: '💜',
                  targetName: target.name,
                  targetToken: target.portraitPath,
                  roll: attackRoll,
                  modifier: attackBonus,
                  total: attackTotal,
                  damage: isHit ? damage : undefined,
                  damageType: action.damageType || 'damage',
                  success: isHit,
                  isCrit,
                  isFumble,
                  isDominatedAttack: true
                }
              });
            }
          }}
          onMoveCreature={(gridX, gridY, movementUsed) => dispatch({
            type: 'DOMINATED_CREATURE_MOVE',
            payload: {
              creatureId: state.dominatedCreatureState.creatureId,
              gridX,
              gridY,
              movementUsed
            }
          })}
          onEndTurn={() => {
            dispatch({ type: 'END_DOMINATED_CREATURE_TURN' });
            // Advance to next turn after dominated creature's turn ends
            advanceTurn();
          }}
          onReleaseControl={() => {
            dispatch({
              type: 'RELEASE_DOMINATED_CREATURE',
              payload: {
                creatureId: state.dominatedCreatureState.creatureId,
                reason: 'voluntarily released'
              }
            });
            dispatch({ type: 'END_DOMINATED_CREATURE_TURN' });
            advanceTurn();
          }}
          onClose={() => dispatch({ type: 'HIDE_DOMINATED_CREATURE_POPUP' })}
        />
      )}

      {/* Concentration Check Popup - Shows when a concentrating PLAYER takes damage */}
      {state.pendingConcentrationCheck &&
        !state.enemies?.find(e => e.id === state.pendingConcentrationCheck.characterId) && (
        <ConcentrationCheckPopup
          check={state.pendingConcentrationCheck}
          onResult={(result) => {
            console.log('[Concentration Check] Result:', result);
          }}
        />
      )}

      {/* Death Save Popup - Shows when a player character drops to 0 HP */}
      {state.pendingDeathSave && (
        <DeathSavePopup
          characterId={state.pendingDeathSave.characterId}
          onResult={(result) => {
            console.log('[Death Save] Result:', result);
          }}
        />
      )}

      {state.settings.showFPS && <FPSCounter fps={fps} />}
      {showSkipTurnButton && (
        <button
          className="skip-turn-button"
          onClick={() => advanceTurn()}
          title="Skip Current Turn (T)"
        >
          <span className="skip-turn-icon">⏭</span>
          Skip Turn
        </button>
      )}

      {/* Shared Visualization Overlay */}
      <SharedImageOverlay />
      <HandoutChoiceDialog />
    </div>
  );
}

function App() {
  return (
    <GameProvider>
      <GauntletProvider>
        <FactionWarsProvider>
          <CharactermancerProvider>
            <NotificationProvider>
              <AppContent />
              <ToastContainer />
              <Charactermancer />
            </NotificationProvider>
          </CharactermancerProvider>
        </FactionWarsProvider>
      </GauntletProvider>
    </GameProvider>
  );
}

export default App;
