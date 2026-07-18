/**
 * TavernPanel.jsx - Main Tavern UI Component
 * 
 * The Bloodied Flagon tavern interface where players can:
 * - Perform for tips
 * - Gamble
 * - Gather rumors
 * - Start bar fights
 */

import React, { useState, useCallback, useRef } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useGauntletOptional } from '../../../../context/GauntletContext';
import HudPopup from '../HudPopup';
import PerformanceMinigame from './PerformanceMinigame';
import GamblingMinigame from './GamblingMinigame';
import BarFightMinigame from './BarFightMinigame';
import LiarsDiceMinigame from './LiarsDiceMinigame';
import {
  TAVERN_INFO,
  PERFORMANCE_OPTIONS,
  GAMBLING_CONFIG,
  RUMOR_CONFIG,
  getSkillModifier,
  selectRumor,
  selectRandomEvent,
  TAVERN_EVENTS,
  rollDice
} from './TavernData';
import { useDragScroll } from '../../../../hooks/useDragScroll';
import { rollHudEventD20 } from '../../../../utils/hudEventDice';
import RestTimeConfirmation from '../RestTimeConfirmation';
import './TavernPanel.css';

/**
 * Activity Result Display
 */
const ActivityResult = ({ result, onClose }) => {
  if (!result) return null;
  
  const getResultClass = () => {
    if (result.critical && result.success) return 'critical-success';
    if (result.critical && !result.success) return 'critical-failure';
    if (result.success) return 'success';
    return 'failure';
  };
  
  return (
    <div className={`activity-result ${getResultClass()}`}>
      <div className="result-header">
        {result.critical && <span className="critical-badge">
          {result.success ? '⭐ CRITICAL!' : '💀 CRITICAL FAIL!'}
        </span>}
        <h4>{result.title || (result.success ? 'Success!' : 'Failed...')}</h4>
      </div>
      
      {result.roll !== undefined && (
        <div className="result-roll">
          <span className="dice">🎲</span>
          <span className="roll-value">[{result.roll}]</span>
          {result.bonus !== undefined && (
            <span className="roll-bonus">+ {result.bonus}</span>
          )}
          {result.total !== undefined && (
            <span className="roll-total">= {result.total}</span>
          )}
          {result.dc !== undefined && (
            <span className="roll-dc">vs DC {result.dc}</span>
          )}
        </div>
      )}
      
      <p className="result-message">{result.message}</p>
      
      {result.rewards && (
        <div className="result-rewards">
          {result.rewards.gold !== undefined && result.rewards.gold !== 0 && (
            <span className={`reward gold ${result.rewards.gold > 0 ? 'gain' : 'loss'}`}>
              💰 {result.rewards.gold > 0 ? '+' : ''}{result.rewards.gold} gp
            </span>
          )}
          {result.rewards.crowdFavor !== undefined && result.rewards.crowdFavor !== 0 && (
            <span className={`reward favor ${result.rewards.crowdFavor > 0 ? 'gain' : 'loss'}`}>
              👥 {result.rewards.crowdFavor > 0 ? '+' : ''}{result.rewards.crowdFavor} Crowd Favor
            </span>
          )}
          {result.rewards.damage !== undefined && (
            <span className="reward damage">
              💔 -{result.rewards.damage} HP
            </span>
          )}
          {result.rewards.healing !== undefined && (
            <span className="reward healing">
              💚 +{result.rewards.healing} HP
            </span>
          )}
          {result.rewards.bonus && (
            <span className="reward bonus">
              ✨ {result.rewards.bonus}
            </span>
          )}
        </div>
      )}
      
      <button className="result-close-btn" onClick={onClose}>
        Continue
      </button>
    </div>
  );
};

/**
 * Rumor Display Component
 */
const RumorDisplay = ({ rumorResult, onClose }) => {
  if (!rumorResult) return null;
  
  const getTypeIcon = () => {
    switch (rumorResult.type) {
      case 'secret': return '🔮';
      case 'major': return '📜';
      case 'minor': return '💬';
      case 'misleading': return '❓';
      default: return '🗣️';
    }
  };
  
  const getTypeLabel = () => {
    switch (rumorResult.type) {
      case 'secret': return 'Secret Information!';
      case 'major': return 'Important Rumor';
      case 'minor': return 'Tavern Gossip';
      case 'misleading': return 'Questionable Intel';
      case 'nothing': return 'Nothing Useful';
      default: return 'Rumor';
    }
  };
  
  return (
    <div className={`rumor-display ${rumorResult.type}`}>
      <div className="rumor-header">
        <span className="rumor-icon">{getTypeIcon()}</span>
        <h4>{getTypeLabel()}</h4>
        {rumorResult.critical && <span className="critical-badge">⭐ CRITICAL!</span>}
      </div>
      
      {rumorResult.roll !== undefined && (
        <div className="rumor-roll">
          🎲 [{rumorResult.roll}] + {rumorResult.bonus} = {rumorResult.total}
        </div>
      )}
      
      {rumorResult.rumor ? (
        <blockquote className="rumor-text">
          "{rumorResult.rumor.text}"
        </blockquote>
      ) : (
        <p className="rumor-message">{rumorResult.message}</p>
      )}
      
      {rumorResult.bonus?.initiativeAdvantage && (
        <div className="rumor-bonus">
          ✨ Advantage on next initiative roll!
        </div>
      )}
      
      <button className="rumor-close-btn" onClick={onClose}>
        Got it
      </button>
    </div>
  );
};

/**
 * Random Event Display
 */
const RandomEventDisplay = ({ event, onChoice, onClose, isRolling = false, availableTime = 0 }) => {
  if (!event) return null;
  
  return (
    <div className="random-event-display">
      <div className="event-header">
        <span className="event-icon">🎭</span>
        <h4>{event.name}</h4>
      </div>
      
      <p className="event-description">{event.description}</p>
      
      {event.choices ? (
        <div className="event-choices">
          {event.choices.map((choice, index) => {
            const directTimeCost = choice.effect?.type === 'restTime' && choice.effect.amount < 0
              ? Math.abs(choice.effect.amount)
              : 0;
            const lacksTime = directTimeCost > availableTime;
            return (
            <button 
              key={index}
              className="event-choice-btn"
              onClick={() => onChoice(choice)}
              disabled={isRolling || lacksTime}
            >
              <span>{isRolling ? 'Rolling…' : choice.text}</span>
              {!isRolling && choice.effect?.type === 'restTime' && choice.effect.amount < 0 && (
                <small>{lacksTime ? 'Not enough time' : `Costs ● ${Math.abs(choice.effect.amount)} time`}</small>
              )}
              {!isRolling && choice.effect?.type === 'skill_check' && choice.effect.failure?.restTime < 0 && (
                <small>Risk: lose ● {Math.abs(choice.effect.failure.restTime)} time</small>
              )}
            </button>
          )})}
        </div>
      ) : (
        <div className="event-effects">
          {event.effects?.map((effect, index) => (
            <div key={index} className="event-effect">
              {effect.type === 'crowdFavor' && `+${effect.amount} Crowd Favor`}
              {effect.type === 'gold' && `+${effect.gold} Gold`}
              {effect.type === 'healing' && `+${effect.amount} HP`}
              {effect.type === 'story' && effect.flavor}
            </div>
          ))}
          <button className="event-continue-btn" onClick={onClose}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Main TavernPanel Component
 */
const TavernPanel = ({ 
  corner, 
  character, 
  hudSettings = {},
  onClose,
  hudRef
}) => {
  const { state, dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  
  // Active mini-game state
  const [activeMinigame, setActiveMinigame] = useState(null);
  
  // Track Liar's Dice lobby we joined
  const [joinedLobbyId, setJoinedLobbyId] = useState(null);
  
  // Result display state
  const [activityResult, setActivityResult] = useState(null);
  const [rumorResult, setRumorResult] = useState(null);
  const [randomEvent, setRandomEvent] = useState(null);
  const [isRollingEvent, setIsRollingEvent] = useState(false);
  const [timePrompt, setTimePrompt] = useState(null);
  const restTimeEntry = gauntlet?.state?.restTime?.[character?.id];
  const availableTime = restTimeEntry?.available ?? 4;

  const requestTimedActivity = useCallback((activity, action, cost = 1) => {
    setTimePrompt({ activity, action, cost });
  }, []);

  const confirmTimedActivity = useCallback(() => {
    if (!timePrompt) return;
    if (gauntlet?.spendRestTime?.(character?.id, timePrompt.cost, timePrompt.activity)) {
      const action = timePrompt.action;
      setTimePrompt(null);
      action?.();
    }
  }, [timePrompt, gauntlet, character?.id]);
  
  // Get activities used this rest phase
  const activitiesUsed = state.gauntletState?.restActivitiesUsed?.[character?.id] || {};
  
  // Get character's gold - check both token data and playerCharacters Map
  // This fixes the discrepancy with InventoryTab
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
  
  // Use the higher value (in case one source is outdated)
  const gold = Math.max(tokenGold, pcMapGold);
  
  // Check for random event on first visit (10% chance)
  React.useEffect(() => {
    if (!activitiesUsed.tavernVisited) {
      const eventRoll = Math.random();
      if (eventRoll < 0.1) {
        const event = selectRandomEvent(TAVERN_EVENTS, character, { gold });
        if (event) {
          setRandomEvent(event);
        }
      }
      // Mark tavern as visited
      dispatch?.({ 
        type: 'USE_REST_ACTIVITY', 
        payload: { characterId: character?.id, activity: 'tavernVisited' } 
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  
  // Handle gathering rumors
  const handleGatherRumors = useCallback(async () => {
    if (activitiesUsed.rumors || isRollingEvent) return;
    const skill = 'persuasion'; // Could let player choose
    const bonus = getSkillModifier(character, skill);
    setIsRollingEvent(true);
    const roll = await rollHudEventD20({ dispatch, hudSettings, corner, character, modifier: bonus, label: 'Gather Rumors — Persuasion Check' });
    setIsRollingEvent(false);
    const total = roll + bonus;
    
    const result = selectRumor(roll, total);
    result.roll = roll;
    result.bonus = bonus;
    result.total = total;
    
    // Apply rumor effects if any
    if (result.bonus?.initiativeAdvantage) {
      dispatch?.({ 
        type: 'ADD_CHARACTER_BUFF', 
        payload: { 
          characterId: character?.id, 
          buff: { type: 'initiativeAdvantage', duration: 1 } 
        } 
      });
    }
    
    // Mark rumors as used
    dispatch?.({ 
      type: 'USE_REST_ACTIVITY', 
      payload: { characterId: character?.id, activity: 'rumors' } 
    });
    
    setRumorResult(result);
  }, [character, activitiesUsed.rumors, dispatch, hudSettings, corner, isRollingEvent]);
  
  // Handle random event choice
  const handleEventChoice = useCallback(async (choice) => {
    if (!choice || !choice.effect) {
      setRandomEvent(null);
      return;
    }
    
    const effect = choice.effect;
    
    switch (effect.type) {
      case 'crowdFavor':
        dispatch?.({ 
          type: 'UPDATE_CROWD_FAVOR', 
          payload: { amount: effect.amount } 
        });
        break;
      case 'gold':
        const goldAmount = rollDice(effect.gold || '1d10');
        dispatch?.({ 
          type: 'ADD_GOLD', 
          payload: { characterId: character?.id, amount: goldAmount } 
        });
        break;
      case 'restTime':
        gauntlet?.adjustRestTime?.(character?.id, effect.amount, effect.reason || randomEvent?.name || 'Tavern event');
        break;
      case 'trigger':
        if (effect.action === 'bar_fight') {
          setRandomEvent(null);
          setActiveMinigame('barfight');
          return;
        }
        break;
      case 'skill_check':
        const skillBonus = getSkillModifier(character, effect.skill);
        setIsRollingEvent(true);
        const skillRoll = await rollHudEventD20({
          dispatch,
          hudSettings,
          corner,
          character,
          modifier: skillBonus,
          label: `${effect.skill.replace(/_/g, ' ')} check (DC ${effect.dc})`
        });
        setIsRollingEvent(false);
        const skillTotal = skillRoll + skillBonus;
        const success = skillTotal >= effect.dc;
        
        if (success && effect.success) {
          if (effect.success.crowdFavor) {
            dispatch?.({ type: 'UPDATE_CROWD_FAVOR', payload: { amount: effect.success.crowdFavor } });
          }
          if (effect.success.gold) {
            dispatch?.({ type: 'ADD_GOLD', payload: { characterId: character?.id, amount: effect.success.gold } });
          }
          if (effect.success.restTime) {
            gauntlet?.adjustRestTime?.(character?.id, effect.success.restTime, effect.success.reason || randomEvent?.name || 'Tavern event');
          }
        } else if (!success && effect.failure) {
          if (effect.failure.damage) {
            const damage = rollDice(effect.failure.damage);
            dispatch?.({ type: 'DAMAGE_CHARACTER', payload: { characterId: character?.id, damage } });
          }
          if (effect.failure.crowdFavor) {
            dispatch?.({ type: 'UPDATE_CROWD_FAVOR', payload: { amount: effect.failure.crowdFavor } });
          }
          if (effect.failure.restTime) {
            gauntlet?.adjustRestTime?.(character?.id, effect.failure.restTime, effect.failure.reason || randomEvent?.name || 'Tavern delay');
          }
        }
        break;
      case 'item':
        dispatch?.({ 
          type: 'ADD_ITEM_TO_INVENTORY', 
          payload: { characterId: character?.id, item: { id: effect.item, name: 'Unknown Potion', type: 'consumable' } } 
        });
        break;
      default:
        break;
    }
    
    setRandomEvent(null);
  }, [character, dispatch, hudSettings, corner, gauntlet, randomEvent]);
  
  // Handle minigame completion
  const handleMinigameComplete = useCallback((result) => {
    setActiveMinigame(null);
    setActivityResult(result);
  }, []);
  
  // Close result and return to activities
  const handleCloseResult = useCallback(() => {
    setActivityResult(null);
    setRumorResult(null);
  }, []);
  
  // Get gambling attempts remaining
  const gamblingAttempts = GAMBLING_CONFIG.maxBetsPerRest - (activitiesUsed.gambling || 0);

  // Add touch scrolling to activities grid
  const activitiesRef = useRef(null);
  useDragScroll({
    containerRef: activitiesRef,
    enabled: true,
    direction: 'vertical',
    friction: 0.92
  });

  return (
    <HudPopup
      title={`🍺 ${TAVERN_INFO.name}`}
      corner={corner}
      onClose={onClose}
      uiScale={1}
      followHudScale={false}
      anchorRef={hudRef}
      matchAnchorSize
      className="rest-activity-hud-popup"
      popupId={`tavern-${character?.id || corner}`}
    >
      <div className="tavern-panel">
        {timePrompt && (
          <RestTimeConfirmation
            activity={timePrompt.activity}
            cost={timePrompt.cost}
            available={availableTime}
            onConfirm={confirmTimedActivity}
            onCancel={() => setTimePrompt(null)}
          />
        )}
        {/* Random Event Overlay */}
        {randomEvent && (
          <div className="tavern-overlay">
            <RandomEventDisplay 
              event={randomEvent}
              onChoice={handleEventChoice}
              onClose={() => setRandomEvent(null)}
              isRolling={isRollingEvent}
              availableTime={availableTime}
            />
          </div>
        )}
        
        {/* Activity Result Overlay */}
        {activityResult && (
          <div className="tavern-overlay">
            <ActivityResult 
              result={activityResult}
              onClose={handleCloseResult}
            />
          </div>
        )}
        
        {/* Rumor Result Overlay */}
        {rumorResult && (
          <div className="tavern-overlay">
            <RumorDisplay 
              rumorResult={rumorResult}
              onClose={handleCloseResult}
            />
          </div>
        )}
        
        {/* Active Minigame */}
        {activeMinigame === 'performance' && (
          <PerformanceMinigame
            character={character}
            corner={corner}
            hudSettings={hudSettings}
            onComplete={handleMinigameComplete}
            onCancel={() => setActiveMinigame(null)}
          />
        )}
        
        {activeMinigame === 'gambling' && (
          <GamblingMinigame
            character={character}
            gold={gold}
            attemptsRemaining={gamblingAttempts}
            onComplete={handleMinigameComplete}
            onCancel={() => setActiveMinigame(null)}
          />
        )}
        
        {activeMinigame === 'barfight' && (
          <BarFightMinigame
            character={character}
            corner={corner}
            hudSettings={hudSettings}
            onComplete={handleMinigameComplete}
            onCancel={() => setActiveMinigame(null)}
          />
        )}
        
        {activeMinigame === 'liarsdice' && (
          <LiarsDiceMinigame
            character={character}
            onComplete={handleMinigameComplete}
            onCancel={() => {
              // Leave lobby if we joined one
              if (joinedLobbyId && gauntlet) {
                gauntlet.dispatch({ 
                  type: 'LEAVE_LIARS_DICE_LOBBY', 
                  payload: { lobbyId: joinedLobbyId, playerId: character?.id } 
                });
                setJoinedLobbyId(null);
              }
              setActiveMinigame(null);
            }}
            lobbyId={joinedLobbyId}
            isHost={!joinedLobbyId}
          />
        )}
        
        {/* Main Tavern Content */}
        {!activeMinigame && !activityResult && !rumorResult && !randomEvent && (
          <>
            {/* Tavern Header */}
            <div className="tavern-header">
              <p className="tavern-quote">"{TAVERN_INFO.quote}"</p>
              <span className="tavern-owner">— {TAVERN_INFO.owner}</span>
            </div>
            
            {/* Character Gold */}
            <div className="tavern-gold">
              <span className="gold-icon">💰</span>
              <span className="gold-amount">{gold} gp</span>
            </div>
            
            {/* Activities Grid */}
            <div className="tavern-activities" ref={activitiesRef}>
              {/* Perform for Tips */}
              <div 
                className={`tavern-activity ${activitiesUsed.performance ? 'used' : ''}`}
                onClick={() => !activitiesUsed.performance && requestTimedActivity('Perform for Tips', () => setActiveMinigame('performance'))}
              >
                <div className="activity-icon">🎭</div>
                <div className="activity-content">
                  <h4>Perform for Tips</h4>
                  <p>Entertain the crowd for gold and favor · ● 1 time</p>
                </div>
                {activitiesUsed.performance ? (
                  <span className="activity-status used">Done</span>
                ) : (
                  <span className="activity-status available">1x</span>
                )}
              </div>
              
              {/* Gamble */}
              <div 
                className={`tavern-activity ${gamblingAttempts <= 0 ? 'used' : ''}`}
                onClick={() => gamblingAttempts > 0 && requestTimedActivity('Gamble', () => setActiveMinigame('gambling'))}
              >
                <div className="activity-icon">🎲</div>
                <div className="activity-content">
                  <h4>Gamble</h4>
                  <p>Try your luck at games of chance · ● 1 time</p>
                </div>
                {gamblingAttempts <= 0 ? (
                  <span className="activity-status used">Done</span>
                ) : (
                  <span className="activity-status available">{gamblingAttempts}x</span>
                )}
              </div>
              
              {/* Gather Rumors */}
              <div 
                className={`tavern-activity ${activitiesUsed.rumors ? 'used' : ''}`}
                onClick={() => !activitiesUsed.rumors && requestTimedActivity('Gather Rumors', handleGatherRumors)}
              >
                <div className="activity-icon">🗣️</div>
                <div className="activity-content">
                  <h4>Gather Rumors</h4>
                  <p>Listen for useful information · ● 1 time</p>
                </div>
                {activitiesUsed.rumors ? (
                  <span className="activity-status used">Done</span>
                ) : (
                  <span className="activity-status available">1x</span>
                )}
              </div>
              
              {/* Bar Fight */}
              <div 
                className={`tavern-activity risky ${activitiesUsed.barFight ? 'used' : ''}`}
                onClick={() => !activitiesUsed.barFight && requestTimedActivity('Start a Fight', () => setActiveMinigame('barfight'))}
              >
                <div className="activity-icon">👊</div>
                <div className="activity-content">
                  <h4>Start a Fight</h4>
                  <p>Risky, but the crowd loves it! · ● 1 time</p>
                </div>
                {activitiesUsed.barFight ? (
                  <span className="activity-status used">Done</span>
                ) : (
                  <span className="activity-status risky">⚠️</span>
                )}
              </div>
              
              {/* Liar's Dice */}
              <div 
                className="tavern-activity multiplayer"
                onClick={() => {
                  requestTimedActivity("Play Liar's Dice", () => {
                  // Check for existing lobbies to automatically join
                  const existingLobbies = gauntlet?.state?.liarsDiceLobbies || {};
                  console.log('[TavernPanel] Liar\'s Dice clicked. Character:', character?.id, 'Existing lobbies:', existingLobbies);
                  
                  const openLobby = Object.entries(existingLobbies).find(([id, lobby]) => {
                    const isOpen = lobby.phase === 'lobby';
                    const notHost = lobby.hostId !== character?.id;
                    const hasSpace = lobby.players.length < 4;
                    const notJoined = !lobby.players.some(p => p.id === character?.id);
                    console.log('[TavernPanel] Checking lobby:', id, { isOpen, notHost, hasSpace, notJoined, hostId: lobby.hostId, players: lobby.players });
                    return isOpen && notHost && hasSpace && notJoined;
                  });
                  
                  if (openLobby) {
                    // Automatically join the existing lobby
                    const [lobbyId, lobby] = openLobby;
                    console.log('[TavernPanel] Joining existing lobby:', lobbyId);
                    gauntlet?.dispatch({
                      type: 'JOIN_LIARS_DICE_LOBBY',
                      payload: {
                        lobbyId,
                        playerId: character?.id,
                        playerName: character?.name,
                        playerAvatar: '⚔️'
                      }
                    });
                    setJoinedLobbyId(lobbyId);
                  } else {
                    console.log('[TavernPanel] No open lobby found, will create new one as host');
                  }
                  // Always open the minigame - if we joined a lobby, isHost will be false
                  // If no lobby was found, the minigame will create a new lobby
                  setActiveMinigame('liarsdice');
                  });
                }}
              >
                <div className="activity-icon">🎲🎭</div>
                <div className="activity-content">
                  <h4>Liar's Dice</h4>
                  <p>Bluff your way to victory! · ● 1 time</p>
                </div>
                <span className="activity-status multiplayer">👥</span>
              </div>
            </div>
            
            {/* Tavern Footer */}
            <div className="tavern-footer">
              <button className="tavern-leave-btn" onClick={onClose}>
                Leave Tavern
              </button>
            </div>
          </>
        )}
      </div>
    </HudPopup>
  );
};

export default TavernPanel;
