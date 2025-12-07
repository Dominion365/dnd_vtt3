import React from 'react';
import { GameProvider, useGame } from './context/GameContext/index.js';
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
import Charactermancer from './components/Charactermancer/Charactermancer';
import DiceBoxComponent from './components/Dice/DiceBox';
import DiceRollPopup from './components/Dice/DiceRollPopup';
import DemoAdventureManager from './components/DemoAdventure/DemoAdventureManager';
import GauntletManager from './components/Gauntlet/GauntletManager';
import WallDrawingPanel from './components/WallDrawing/WallDrawingPanel';
import WallDetectionPanel from './components/WallDrawing/WallDetectionPanel';
import { ContestResultOverlay, CrowdFavorPopup } from './components/Combat';
import useChoiceDialog from './hooks/useChoiceDialog.jsx';
import useGlobalTouchKeyboard from './hooks/useGlobalTouchKeyboard.jsx';
import TouchKeyboard from './components/GauntletHUD/components/TouchKeyboard.jsx';
import './App.css';

function AppContent() {
  const { state, dispatch, updateSettings, advanceTurn, toggleRightPanel, resetZoom } = useGame();
  const { ChoiceDialog } = useChoiceDialog();
  const [fps, setFps] = React.useState(0);
  const [showSkipTurnButton, setShowSkipTurnButton] = React.useState(false);
  const frameCountRef = React.useRef(0);
  const lastTimeRef = React.useRef(performance.now());
  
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
          // Check if any added nodes contain inputs
          for (let node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const inputs = node.querySelectorAll?.('input, textarea, [contenteditable="true"]');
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

  return (
    <div className="app-container">
      <GameBoard />
      <HUDContainer />
      <InitiativeTracker />
      <Menu />
      {state.showMusicWidget && <MiniMusicPlayer />}
      <GlobalMusicPlayer />
      <RightSidePanel />
      <CharacterSheetViewer />
      <PCSheetManager />
      <SpellCastingOverlay />
      <DemoAdventureManager />
      <GauntletManager />
      {state.wallDrawingMode?.active && <WallDrawingPanel />}
      {state.wallDetectionState?.active && <WallDetectionPanel />}
      
      {/* Global 3D Dice Box - Mounted at all times when 3D dice enabled */}
      {state.settings.use3DDice && (
        <DiceBoxComponent
          notation={state.diceState.notation}
          autoRoll={state.diceState.autoRoll}
          centered={state.diceState.position === 'center'}
          position={state.diceState.position || 'center'}
          diceColor={state.diceState.diceColor}
          diceScale={state.diceState.diceScale} // Per-player dice scale
          visible={state.diceState.active}
          onRollComplete={(result) => {
            dispatch({ type: 'SET_DICE_RESULT', payload: result });
            
            // Show popup with result (for Gauntlet mode)
            if (state.diceState.showPopup) {
              dispatch({ 
                type: 'SET_DICE_POPUP', 
                payload: { show: true, result } 
              });
            }
            
            // Call the onComplete callback if provided
            if (state.diceState.onComplete) {
              state.diceState.onComplete(result);
            }
            
            // Auto-hide dice after popup duration for Gauntlet mode
            // Uses shorter timeout so dice clear before popup closes
            const hideDelay = state.diceState.showPopup 
              ? (state.diceState.popupDuration || 3000) - 500 
              : 2000;
            setTimeout(() => {
              dispatch({ type: 'HIDE_3D_DICE' });
            }, hideDelay);
          }}
        />
      )}
      
      {/* Global Touch Keyboard - Rendered when focused input exists */}
      {isTouchKeyboardEnabled && getFocusedInput() && (
        <TouchKeyboard
          value={getFocusedInput().value || ''}
          onChange={getFocusedInput().onChange}
          onSubmit={getFocusedInput().onSubmit}
          onClose={() => clearFocusedInput()}
          placeholder={getFocusedInput().placeholder || 'Type here...'}
          maxLength={getFocusedInput().maxLength || 50}
          position={getFocusedInput().position || 'bottom'}
          keyboardId={getFocusedInput().keyboardId}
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
          onComplete={() => dispatch({ type: 'CLEAR_CROWD_FAVOR_POPUP' })}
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
    </div>
  );
}

function App() {
  return (
    <GameProvider>
      <CharactermancerProvider>
        <NotificationProvider>
          <AppContent />
          <ToastContainer />
          <Charactermancer />
        </NotificationProvider>
      </CharactermancerProvider>
    </GameProvider>
  );
}

export default App;