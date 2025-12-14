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
import ActionConfirmationPopup from './components/GauntletHUD/components/ActionConfirmationPopup';
import ActionResultPopup from './components/GauntletHUD/components/ActionResultPopup';
import useChoiceDialog from './hooks/useChoiceDialog.jsx';
import useGlobalTouchKeyboard from './hooks/useGlobalTouchKeyboard.jsx';
import TouchKeyboard from './components/GauntletHUD/components/TouchKeyboard.jsx';
import './App.css';
import './styles/touch-optimizations.css';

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
      {/* Fully unmount GameBoard during gauntlet hub/intro phases to prevent memory leaks */}
      {(!state.gauntletModeActive ||
        !['intro', 'selection', 'story_intro', 'hub'].includes(state.gauntletState?.step)) && (
        <GameBoard />
      )}
      <HUDContainer />
      <InitiativeTracker />
      <Menu />
      {state.showMusicWidget && <MiniMusicPlayer />}
      <GlobalMusicPlayer />
      <RightSidePanel />
      <CharacterSheetViewer />
      <PCSheetManager />
      {!state.gauntletModeActive && <SpellCastingOverlay />}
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
          currentCrowdFavor={state.crowdFavor[state.crowdFavorPopup.characterId]?.current || 0}
          onComplete={() => dispatch({ type: 'CLEAR_CROWD_FAVOR_POPUP' })}
        />
      )}
      
      {/* Action Confirmation Popup - Shows when a target is selected for attack/spell */}
      {state.pendingAction && (
        <ActionConfirmationPopup
          pendingAction={state.pendingAction}
          uiScale={state.settings.uiScale || 1}
          onConfirm={() => {
            // Execute the action
            const { pendingAction } = state;
            if (!pendingAction) return;
            
            // Get attacker and target from state
            const attacker = state.characters.find(c => c.id === pendingAction.actorId) ||
                            state.enemies.find(e => e.id === pendingAction.actorId);
            const target = state.characters.find(c => c.id === pendingAction.targetId) ||
                          state.enemies.find(e => e.id === pendingAction.targetId);
            
            if (!attacker || !target) {
              console.error('[Action] Could not find attacker or target');
              dispatch({ type: 'CANCEL_PENDING_ACTION' });
              return;
            }
            
            // ========== CONTEST ACTIONS (GRAPPLE/SHOVE) ==========
            if (pendingAction.type === 'GRAPPLE' || pendingAction.type === 'SHOVE') {
              // Dispatch contest resolution
              dispatch({
                type: 'RESOLVE_CONTEST',
                payload: {
                  contestType: pendingAction.type.toLowerCase(),
                  initiatorId: attacker.id,
                  targetId: target.id,
                  shoveType: pendingAction.actionData?.shoveType || 'prone' // For shove: 'prone' or 'push'
                }
              });
              
              // Clear targeting mode and pending action
              dispatch({ type: 'CONFIRM_PENDING_ACTION' });
              dispatch({ type: 'CANCEL_ALL_MODES' });
              dispatch({ type: 'USE_ACTION' });
              return;
            }
            
            // ========== SPELL CASTING ==========
            if (pendingAction.type === 'CAST_SPELL' || pendingAction.type === 'CAST_CANTRIP') {
              console.log('[Spell Confirm] Processing spell cast:', pendingAction);
              const spell = pendingAction.actionData;
              if (!spell) {
                console.error('[Spell] No spell data in pending action');
                dispatch({ type: 'CANCEL_PENDING_ACTION' });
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
              const targetAC = target.ac || target.stats?.ac || 10;
              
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
              
              // Roll damage if hit
              if (isHit) {
                let damageDice = pendingAction.damage || spell.damage?.dice || '1d8';
                
                // Handle damage object format
                if (typeof spell.damage === 'object' && spell.damage?.dice) {
                  damageDice = spell.damage.dice;
                }
                
                // Parse and roll damage
                const diceMatch = damageDice.match(/(\d+)?d(\d+)(?:\s*\+\s*(\d+))?/i);
                if (diceMatch) {
                  const numDice = parseInt(diceMatch[1] || 1);
                  const dieSize = parseInt(diceMatch[2]);
                  const damageBonus = parseInt(diceMatch[3] || 0);
                  
                  const rollCount = isCrit ? numDice * 2 : numDice;
                  for (let i = 0; i < rollCount; i++) {
                    const roll = Math.floor(Math.random() * dieSize) + 1;
                    damageRolls.push(roll);
                    damage += roll;
                  }
                  damage += damageBonus;
                }
              }
              
              // Apply damage
              if (isHit && damage > 0) {
                const newHp = Math.max(0, (target.hp || target.hitPoints?.current || 0) - damage);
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
              }
              
              // Get animation config and trigger spell animation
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
              
              // Dispatch spell animation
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
                  animationConfig: {
                    type: 'projectile', // Default to projectile for single-target spells
                    color: animationColor,
                    projectile: true
                  },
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
              
              // Show result popup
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
                  saveDC: isSavingThrowSpell ? spellSaveDC : undefined
                }
              });
              
              // Clear modes and use action
              dispatch({ type: 'CONFIRM_PENDING_ACTION' });
              dispatch({ type: 'CANCEL_ALL_MODES' });
              dispatch({ type: 'CANCEL_SPELL_TARGETING' });
              dispatch({ type: 'USE_ACTION' });
              return;
            }
            
            // ========== WEAPON ATTACKS ==========
            // Roll attack (d20 + attack bonus)
            const attackBonus = pendingAction.attackBonus || pendingAction.actionData?.attackBonus || 0;
            const attackRoll = Math.floor(Math.random() * 20) + 1;
            const isCrit = attackRoll === 20;
            const isFumble = attackRoll === 1;
            const attackTotal = attackRoll + attackBonus;
            
            // Get target AC
            const targetAC = target.ac || target.stats?.ac || 10;
            
            // Determine hit/miss
            const isHit = isCrit || (!isFumble && attackTotal >= targetAC);
            
            let damage = 0;
            let damageRolls = [];
            
            if (isHit) {
              // Roll damage
              const damageDice = pendingAction.damage || pendingAction.actionData?.damageDice || '1d6';
              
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
          isRotated={false}
          corner="bottomLeft"
        />
      )}
      
      {/* Action Result Popup - Shows attack/spell results on both top and bottom */}
      {state.actionResultPopup && (
        <ActionResultPopup
          result={state.actionResultPopup}
          onDismiss={() => dispatch({ type: 'HIDE_ACTION_RESULT_POPUP' })}
          duration={3000}
          uiScale={state.settings.uiScale || 1}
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
