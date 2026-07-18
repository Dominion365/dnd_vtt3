/**
 * WalkTheGroundsPanel.jsx - Walk the Arena Grounds UI Component
 * 
 * Players can explore different areas of the arena complex between fights,
 * encountering NPCs, finding items, facing skill challenges, and uncovering secrets.
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useGame } from '../../../../context/GameContext';
import { useGauntletOptional } from '../../../../context/GauntletContext';
import HudPopup from '../HudPopup';
import RestTimeConfirmation from '../RestTimeConfirmation';
import {
  ARENA_LOCATIONS,
  WALK_CONFIG,
  ENCOUNTER_TYPES,
  selectEncounter,
  resolveSkillCheck,
  rollDice,
  getSkillModifier,
  getCharacterClass,
  getClassBonus,
  formatEncounterEffectDuration,
  getEncounterEffectDescription
} from './RandomEncounterData';
import './WalkTheGroundsPanel.css';

/**
 * Location Selection Card
 */
const LocationCard = ({ location, onSelect, disabled }) => {
  return (
    <div 
      className={`location-card ${disabled ? 'disabled' : ''}`}
      onClick={() => !disabled && onSelect(location)}
    >
      <div className="location-icon">{location.icon}</div>
      <div className="location-info">
        <h4 className="location-name">{location.name}</h4>
        <p className="location-description">{location.description}</p>
        <p className="location-atmosphere">{location.atmosphere}</p>
      </div>
    </div>
  );
};

/**
 * Skill Selection Component
 */
const SkillSelector = ({ skills, skillCheck, character, onSelect }) => {
  const checkConditions = getClassBonus(character, skillCheck || {});
  const rollReason = checkConditions.hasAdvantage && !checkConditions.hasDisadvantage
    ? checkConditions.advantageReason
    : checkConditions.hasDisadvantage && !checkConditions.hasAdvantage
      ? checkConditions.disadvantageReason
      : null;

  return (
    <div className="skill-selector">
      <h4>Choose your approach:</h4>
      {rollReason && (
        <div className={`grounds-roll-rule ${checkConditions.hasAdvantage ? 'advantage' : 'disadvantage'}`}>
          <strong>{checkConditions.hasAdvantage ? 'Roll 2d20, keep highest' : 'Roll 2d20, keep lowest'}</strong>
          <span>{rollReason}</span>
        </div>
      )}
      {checkConditions.classBonusReason && (
        <div className="grounds-class-bonus">
          +{checkConditions.bonus} — {checkConditions.classBonusReason}
        </div>
      )}
      <div className="skill-options">
        {skills.map(skill => {
          const modifier = getSkillModifier(character, skill);
          const modifierStr = modifier >= 0 ? `+${modifier}` : `${modifier}`;
          const skillName = skill.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
          
          return (
            <button 
              key={skill}
              className="skill-option"
              onClick={() => onSelect(skill)}
            >
              <span className="skill-name">{skillName}</span>
              <span className="skill-modifier">{modifierStr}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Encounter Display Component
 */
const EncounterDisplay = ({ 
  encounter, 
  character, 
  onSkillSelect, 
  onChoice, 
  onContinue,
  gold,
  isRolling
}) => {
  const [showSkillSelector, setShowSkillSelector] = useState(false);
  
  if (!encounter) return null;
  
  const handleSkillCheck = (skill) => {
    setShowSkillSelector(false);
    onSkillSelect(skill);
  };
  
  // Check if encounter requires skill check or has choices
  const hasSkillCheck = encounter.skillCheck && !encounter.choices;
  const hasChoices = encounter.choices && encounter.choices.length > 0;
  
  return (
    <div className={`encounter-display encounter-${encounter.type}`}>
      {/* Encounter Header */}
      <div className="encounter-header">
        <span className="encounter-type-icon">
          {encounter.type === ENCOUNTER_TYPES.npc_meeting && '👤'}
          {encounter.type === ENCOUNTER_TYPES.skill_challenge && '🎯'}
          {encounter.type === ENCOUNTER_TYPES.discovery && '🔍'}
          {encounter.type === ENCOUNTER_TYPES.danger && '⚠️'}
          {encounter.type === ENCOUNTER_TYPES.opportunity && '✨'}
          {encounter.type === ENCOUNTER_TYPES.class_specific && '⭐'}
        </span>
        <h3 className="encounter-name">{encounter.name}</h3>
      </div>
      
      {/* NPC Info */}
      {encounter.npc && (
        <div className="encounter-npc">
          <span className="npc-name">{encounter.npc.name}</span>
          <span className="npc-info">{encounter.npc.race} • {encounter.npc.role}</span>
        </div>
      )}
      
      {/* Description */}
      <p className="encounter-description">{encounter.description}</p>
      
      {/* Flavor Text */}
      {encounter.flavorText && (
        <blockquote className="encounter-flavor">
          "{encounter.flavorText}"
        </blockquote>
      )}
      
      {/* Skill Check Button */}
      {hasSkillCheck && !showSkillSelector && !isRolling && (
        <button 
          className="encounter-action-btn"
          onClick={() => setShowSkillSelector(true)}
        >
          Face the Challenge
        </button>
      )}
      
      {/* Skill Selector */}
      {showSkillSelector && encounter.skillCheck && (
        <SkillSelector 
          skills={encounter.skillCheck.skills}
          skillCheck={encounter.skillCheck}
          character={character}
          onSelect={handleSkillCheck}
        />
      )}

      {isRolling && (
        <div className="grounds-rolling-status" role="status">
          <span className="grounds-rolling-dice">🎲</span>
          <strong>Rolling the check…</strong>
          <span>The result will appear after the dice settle.</span>
        </div>
      )}
      
      {/* Choices */}
      {hasChoices && !isRolling && (
        <div className="encounter-choices">
          {encounter.choices.map((choice, index) => {
            // Check if choice has cost requirement
            const canAfford = !choice.cost?.gold || gold >= choice.cost.gold;
            
            return (
              <button 
                key={index}
                className={`encounter-choice-btn ${!canAfford ? 'disabled' : ''}`}
                onClick={() => canAfford && onChoice(choice)}
                disabled={!canAfford}
              >
                {choice.text}
                {choice.cost?.gold && (
                  <span className="choice-cost">({choice.cost.gold} gp)</span>
                )}
              </button>
            );
          })}
        </div>
      )}
      
      {/* Continue button if no interaction needed */}
      {!hasSkillCheck && !hasChoices && (
        <button className="encounter-continue-btn" onClick={onContinue}>
          Continue
        </button>
      )}
    </div>
  );
};

/**
 * Encounter Result Display
 */
const EncounterResult = ({ result, onClose }) => {
  const [inspectedEffect, setInspectedEffect] = useState(null);
  if (!result) return null;
  const totalModifier = (result.modifier || 0) + (result.classBonus || 0);
  const inspectedDescription = inspectedEffect
    ? getEncounterEffectDescription(inspectedEffect)
    : '';
  const inspectedName = inspectedEffect?.name
    || inspectedEffect?.item?.name
    || inspectedEffect?.hint
    || 'Reward details';
  const inspectedTarget = inspectedEffect?.to?.replace?.(/_/g, ' ');
  const canInspectEffect = (effect) => (
    ['buff', 'debuff', 'item', 'knowledge', 'reputation'].includes(effect?.type)
  );
  
  const getOutcomeClass = () => {
    switch (result.outcome) {
      case 'criticalSuccess': return 'critical-success';
      case 'success': return 'success';
      case 'failure': return 'failure';
      case 'criticalFailure': return 'critical-failure';
      default: return '';
    }
  };
  
  const getOutcomeIcon = () => {
    switch (result.outcome) {
      case 'criticalSuccess': return '⭐';
      case 'success': return '✅';
      case 'failure': return '❌';
      case 'criticalFailure': return '💀';
      default: return '📜';
    }
  };
  
  return (
    <div className={`encounter-result ${getOutcomeClass()}`}>
      {/* Roll Display */}
      {result.roll !== undefined && (
        <div className="result-roll-display">
          <div className="grounds-kept-roll">
            <span className="grounds-die-icon">🎲</span>
            <span className={`grounds-roll-value ${result.finalRoll === 20 ? 'nat-20' : result.finalRoll === 1 ? 'nat-1' : ''}`}>
              {result.finalRoll ?? result.roll}
            </span>
            <span className="grounds-kept-label">kept d20</span>
          </div>

          {result.secondRoll !== null && result.secondRoll !== undefined && (
            <div className="grounds-roll-selection">
              <strong>{result.hasAdvantage ? 'Advantage' : 'Disadvantage'}</strong>
              <span>Rolled {result.roll} and {result.secondRoll}</span>
            </div>
          )}

          {(result.advantageReason || result.disadvantageReason) && (
            <div className={`grounds-roll-reason ${result.hasAdvantage ? 'advantage' : 'disadvantage'}`}>
              {result.advantageReason || result.disadvantageReason}
            </div>
          )}

          <div className="grounds-roll-equation" aria-label={`Roll ${result.finalRoll ?? result.roll}, modifier ${totalModifier}, total ${result.total}, difficulty ${result.dc}`}>
            <span className="grounds-equation-value">
              <strong>{result.finalRoll ?? result.roll}</strong>
              <small>d20</small>
            </span>
            <span className="grounds-equation-operator">{totalModifier >= 0 ? '+' : '−'}</span>
            <span className="grounds-equation-value">
              <strong>{Math.abs(totalModifier)}</strong>
              <small>{result.classBonus ? 'skill + class' : 'skill'}</small>
            </span>
            <span className="grounds-equation-operator">=</span>
            <span className="grounds-equation-value total">
              <strong>{result.total}</strong>
              <small>total</small>
            </span>
            <span className="grounds-equation-dc">DC {result.dc}</span>
          </div>
          {result.classBonusReason && (
            <div className="grounds-class-bonus result-bonus">
              Includes +{result.classBonus} — {result.classBonusReason}
            </div>
          )}
        </div>
      )}
      
      {/* Outcome Header */}
      <div className="result-header">
        <span className="result-icon">{getOutcomeIcon()}</span>
        <h4 className="result-title">
          {result.outcome === 'criticalSuccess' && 'Critical Success!'}
          {result.outcome === 'success' && 'Success!'}
          {result.outcome === 'failure' && 'Failure'}
          {result.outcome === 'criticalFailure' && 'Critical Failure!'}
          {!result.outcome && 'Result'}
        </h4>
      </div>
      
      {/* Message */}
      <p className="result-message">{result.message}</p>
      
      {/* Effects */}
      {result.effects && result.effects.length > 0 && (
        <div className="result-effects">
          {result.effects.map((effect, index) => (
            <div key={index} className={`result-effect effect-${effect.type}`}>
              {effect.type === 'gold' && (
                <span className={effect.actualAmount >= 0 ? 'gain' : 'loss'}>
                  💰 {effect.actualAmount >= 0 ? '+' : ''}{effect.actualAmount} gp
                </span>
              )}
              {effect.type === 'crowdFavor' && (
                <span className={effect.amount >= 0 ? 'gain' : 'loss'}>
                  👥 {effect.amount >= 0 ? '+' : ''}{effect.amount} Crowd Favor
                </span>
              )}
              {effect.type === 'healing' && (
                <span className="gain">
                  💚 +{effect.actualAmount || effect.amount} HP
                </span>
              )}
              {effect.type === 'damage' && (
                <span className="loss">
                  💔 -{effect.actualAmount || effect.amount} HP
                </span>
              )}
              {effect.type === 'buff' && (
                <span className="gain">
                  ✨ {effect.name} ({formatEncounterEffectDuration(effect.duration)})
                </span>
              )}
              {effect.type === 'debuff' && (
                <span className="loss">
                  ⚡ {effect.name} ({formatEncounterEffectDuration(effect.duration)})
                </span>
              )}
              {effect.type === 'item' && (
                <span className="gain">
                  🎒 Acquired: {effect.item?.name || 'Item'}
                </span>
              )}
              {effect.type === 'knowledge' && (
                <span className="info">
                  📖 {effect.hint}
                </span>
              )}
              {effect.type === 'reputation' && (
                <span className="gain">
                  🏛️ +{effect.amount} Reputation ({effect.faction})
                </span>
              )}
              {effect.type === 'restTime' && (
                <span className={effect.amount > 0 ? 'positive' : 'negative'}>
                  ⌛ {effect.amount > 0 ? '+' : ''}{effect.amount} time
                </span>
              )}
              {canInspectEffect(effect) && (
                <button
                  type="button"
                  className="grounds-effect-scroll"
                  onClick={() => setInspectedEffect(effect)}
                  aria-label={`Read details for ${effect.name || effect.item?.name || 'this reward'}`}
                  title="Read effect details"
                >
                  📜
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {inspectedEffect && (
        <div className="grounds-effect-detail" role="dialog" aria-label={`${inspectedName} details`}>
          <div className="grounds-effect-detail-header">
            <span className="grounds-effect-detail-icon">📜</span>
            <strong>{inspectedName}</strong>
            <button
              type="button"
              className="grounds-effect-detail-close"
              onClick={() => setInspectedEffect(null)}
              aria-label="Close reward details"
            >
              ×
            </button>
          </div>
          <p>{inspectedDescription}</p>
          <div className="grounds-effect-stats">
            {inspectedEffect.type && (
              <div><span>Type</span><strong>{inspectedEffect.type.replace(/_/g, ' ')}</strong></div>
            )}
            {inspectedEffect.item?.type && (
              <div><span>Item type</span><strong>{inspectedEffect.item.type.replace(/_/g, ' ')}</strong></div>
            )}
            {inspectedEffect.duration !== undefined && (
              <div><span>Duration</span><strong>{formatEncounterEffectDuration(inspectedEffect.duration)}</strong></div>
            )}
            {inspectedEffect.bonus !== undefined && (
              <div><span>Bonus</span><strong>+{inspectedEffect.bonus}</strong></div>
            )}
            {inspectedEffect.penalty !== undefined && (
              <div><span>Penalty</span><strong>{inspectedEffect.penalty}</strong></div>
            )}
            {inspectedTarget && (
              <div><span>Applies to</span><strong>{inspectedTarget}</strong></div>
            )}
          </div>
        </div>
      )}
      
      {/* Close Button */}
      <button className="result-close-btn" onClick={onClose}>
        Return
      </button>
    </div>
  );
};

/**
 * Main WalkTheGroundsPanel Component
 */
const WalkTheGroundsPanel = ({ 
  corner, 
  character, 
  onClose,
  hudRef
}) => {
  const { state, dispatch } = useGame();
  const gauntlet = useGauntletOptional();
  
  // State
  const [phase, setPhase] = useState('location'); // 'location' | 'encounter' | 'result'
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [currentEncounter, setCurrentEncounter] = useState(null);
  const [encounterResult, setEncounterResult] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [pendingLocation, setPendingLocation] = useState(null);
  const availableTime = gauntlet?.state?.restTime?.[character?.id]?.available ?? 4;
  
  // Get activities used this rest phase
  const activitiesUsed = state.gauntletState?.restActivitiesUsed?.[character?.id] || {};
  const hasWalked = activitiesUsed.walk || false;
  
  // Get character's gold - check both token data and playerCharacters Map
  // This fixes the discrepancy with InventoryTab
  const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
  
  // Also check playerCharacters Map directly (this is where UPDATE_PC_CURRENCY updates gold)
  const pcFromMap = character?.id ? state.playerCharacters?.get?.(character.id) : null;
  const pcMapGold = pcFromMap?.inventory?.gold || pcFromMap?.inventory?.gp || pcFromMap?.gold || 0;
  
  // Use the higher value (in case one source is outdated)
  const gold = Math.max(tokenGold, pcMapGold);
  
  // Get current wave
  const currentWave = state.gauntletState?.currentWave || gauntlet?.currentWave || 1;
  
  // Location list
  const locations = useMemo(() => Object.values(ARENA_LOCATIONS), []);
  const hudSettings = state.gauntletHudSettings?.[corner] || {};
  const use3DDice = hudSettings.diceMode === 'digital';
  
  // Handle location selection
  const handleSelectLocation = useCallback((location) => {
    if (hasWalked) return;
    
    setSelectedLocation(location);
    
    // Check if encounter occurs
    if (Math.random() < WALK_CONFIG.encounterChance) {
      const encounter = selectEncounter(location.id, character, currentWave);
      if (encounter) {
        setCurrentEncounter(encounter);
        setPhase('encounter');
        return;
      }
    }
    
    // No encounter - peaceful walk
    setEncounterResult({
      message: `You walk through ${location.name}. A peaceful exploration with no incidents.`,
      effects: []
    });
    setPhase('result');
    
    // Mark walk as used
    dispatch?.({ 
      type: 'USE_REST_ACTIVITY', 
      payload: { characterId: character?.id, activity: 'walk' } 
    });
  }, [hasWalked, character, currentWave, dispatch]);
  
  // Process effects and apply them
  const applyEffects = useCallback((effects) => {
    const processedEffects = [];
    
    effects.forEach(effect => {
      const processed = { ...effect };
      
      switch (effect.type) {
        case 'gold':
          const goldAmount = rollDice(effect.amount);
          processed.actualAmount = goldAmount;
          dispatch?.({ 
            type: 'ADD_GOLD', 
            payload: { characterId: character?.id, amount: goldAmount } 
          });
          break;
          
        case 'crowdFavor':
          dispatch?.({ 
            type: 'UPDATE_CROWD_FAVOR', 
            payload: {
              characterId: character?.id,
              change: effect.amount,
              reason: currentEncounter?.name || 'Walk the Grounds',
              source: 'walk_the_grounds'
            }
          });
          break;
          
        case 'healing':
          const healAmount = rollDice(effect.amount);
          processed.actualAmount = healAmount;
          dispatch?.({ 
            type: 'HEAL_CHARACTER', 
            payload: { characterId: character?.id, amount: healAmount } 
          });
          break;
          
        case 'damage':
          const damageAmount = rollDice(effect.amount);
          processed.actualAmount = damageAmount;
          dispatch?.({ 
            type: 'DAMAGE_CHARACTER', 
            payload: { characterId: character?.id, damage: damageAmount } 
          });
          break;
          
        case 'buff':
          dispatch?.({ 
            type: 'ADD_CHARACTER_BUFF', 
            payload: { characterId: character?.id, buff: effect } 
          });
          break;
          
        case 'debuff':
          dispatch?.({ 
            type: 'ADD_CHARACTER_DEBUFF', 
            payload: { characterId: character?.id, debuff: effect } 
          });
          break;
          
        case 'item':
          dispatch?.({ 
            type: 'ADD_ITEM_TO_INVENTORY', 
            payload: { characterId: character?.id, item: effect.item } 
          });
          break;
          
        case 'reputation':
          dispatch?.({ 
            type: 'UPDATE_FACTION_REPUTATION', 
            payload: { faction: effect.faction, amount: effect.amount } 
          });
          break;

        case 'restTime':
          gauntlet?.adjustRestTime?.(
            character?.id,
            Number(effect.amount) || 0,
            effect.reason || currentEncounter?.name || 'Walk the Grounds event'
          );
          break;
          
        default:
          break;
      }
      
      processedEffects.push(processed);
    });
    
    return processedEffects;
  }, [character, currentEncounter?.name, dispatch, gauntlet]);

  const confirmLocation = useCallback(() => {
    if (!pendingLocation) return;
    if (gauntlet?.spendRestTime?.(character?.id, 1, `Explore ${pendingLocation.name}`)) {
      const location = pendingLocation;
      setPendingLocation(null);
      handleSelectLocation(location);
    }
  }, [pendingLocation, gauntlet, character?.id, handleSelectLocation]);
  
  const rollEncounterCheck = useCallback((skillCheck, skill, onResolved) => {
    const conditions = getClassBonus(character, skillCheck);
    const usesTwoDice = conditions.hasAdvantage !== conditions.hasDisadvantage;

    if (!use3DDice) {
      onResolved(resolveSkillCheck(character, skillCheck, skill));
      return;
    }

    setIsRolling(true);
    const modifier = getSkillModifier(character, skill) + conditions.bonus;
    dispatch?.({
      type: 'SHOW_3D_DICE',
      payload: {
        notation: usesTwoDice ? '2d20' : '1d20',
        selectionMode: conditions.hasAdvantage && !conditions.hasDisadvantage
          ? 'highest'
          : conditions.hasDisadvantage && !conditions.hasAdvantage
            ? 'lowest'
            : null,
        autoRoll: true,
        position: corner,
        rollerId: character?.id || null,
        rollerName: character?.name || 'Unknown',
        rollerToken: character?.images?.token || character?.tokenPath || character?.portraitPath || null,
        rollType: 'skill',
        rollLabel: `${skill.replace(/_/g, ' ')} check (DC ${skillCheck.dc})`,
        modifier,
        diceColor: hudSettings.diceColor || '#9b59b6',
        diceTextColor: hudSettings.diceTextColor || null,
        diceScale: hudSettings.diceScale || 6,
        showPopup: true,
        popupDuration: 3000,
        onComplete: (diceResult) => {
          const result = resolveSkillCheck(character, skillCheck, skill, diceResult?.rolls || []);
          setIsRolling(false);
          onResolved(result);
        }
      }
    });
  }, [character, corner, dispatch, hudSettings.diceColor, hudSettings.diceScale, hudSettings.diceTextColor, use3DDice]);

  // Handle skill check for encounter
  const handleSkillCheck = useCallback((skill) => {
    if (!currentEncounter?.skillCheck || isRolling) return;

    rollEncounterCheck(currentEncounter.skillCheck, skill, (checkResult) => {
      const outcomeData = currentEncounter.outcomes?.[checkResult.outcome] ||
                          currentEncounter.outcomes?.failure ||
                          { message: 'The challenge is resolved.', effects: [] };

      // Apply effects only after the dice animation has resolved.
      const processedEffects = applyEffects(outcomeData.effects || []);

      setEncounterResult({
        ...checkResult,
        message: outcomeData.message,
        effects: processedEffects
      });
      setPhase('result');

      dispatch?.({
        type: 'USE_REST_ACTIVITY',
        payload: { characterId: character?.id, activity: 'walk' }
      });
    });
  }, [currentEncounter, isRolling, rollEncounterCheck, applyEffects, dispatch, character]);
  
  // Handle choice selection
  const handleChoice = useCallback((choice) => {
    // Check cost
    if (choice.cost?.gold) {
      dispatch?.({ 
        type: 'ADD_GOLD', 
        payload: { characterId: character?.id, amount: -choice.cost.gold } 
      });
    }
    
    // Handle choice with skill check
    if (choice.skillCheck) {
      const normalizedCheck = {
        ...choice.skillCheck,
        skills: choice.skillCheck.skills || [choice.skillCheck.skill]
      };
      const skill = choice.skillCheck.skill || normalizedCheck.skills[0];
      rollEncounterCheck(normalizedCheck, skill, (checkResult) => {
        const success = checkResult.outcome === 'success' || checkResult.outcome === 'criticalSuccess';
        const effectData = success ? choice.successEffect : choice.failureEffect;
        const processedEffects = effectData ? applyEffects([effectData]) : [];
        setEncounterResult({
          ...checkResult,
          message: effectData?.description || (success ? 'Success!' : 'Failed...'),
          effects: processedEffects
        });
        setPhase('result');
        dispatch?.({
          type: 'USE_REST_ACTIVITY',
          payload: { characterId: character?.id, activity: 'walk' }
        });
      });
      return;
    } else {
      // Direct effect
      let effectsToApply = [];
      
      if (choice.effect) {
        // Check for risk
        if (choice.effect.risk && Math.random() < choice.effect.risk.chance) {
          effectsToApply.push({
            type: choice.effect.risk.consequence,
            amount: choice.effect.risk.amount,
            id: choice.effect.risk.id,
            name: choice.effect.risk.name,
            duration: choice.effect.risk.duration,
            penalty: choice.effect.risk.penalty,
            to: choice.effect.risk.to
          });
        }
        
        if (choice.effect.type !== 'nothing') {
          effectsToApply.push(choice.effect);
        }
      }
      
      const processedEffects = applyEffects(effectsToApply);
      
      setEncounterResult({
        message: choice.effect?.description || 'You made your choice.',
        effects: processedEffects
      });
    }
    
    setPhase('result');
    
    // Mark walk as used
    dispatch?.({ 
      type: 'USE_REST_ACTIVITY', 
      payload: { characterId: character?.id, activity: 'walk' } 
    });
  }, [character, applyEffects, dispatch, rollEncounterCheck]);
  
  // Handle continue (for encounters without interaction)
  const handleContinue = useCallback(() => {
    if (!currentEncounter) return;
    
    // Apply any automatic effects
    const effects = currentEncounter.effects || [];
    const processedEffects = applyEffects(effects);
    
    setEncounterResult({
      message: 'You continue on your way.',
      effects: processedEffects
    });
    setPhase('result');
    
    // Mark walk as used
    dispatch?.({ 
      type: 'USE_REST_ACTIVITY', 
      payload: { characterId: character?.id, activity: 'walk' } 
    });
  }, [currentEncounter, applyEffects, dispatch]);
  
  // Handle closing result and returning
  const handleCloseResult = useCallback(() => {
    setPhase('location');
    setCurrentEncounter(null);
    setEncounterResult(null);
    setSelectedLocation(null);
    
    // If walk was used, close the panel
    if (activitiesUsed.walk || encounterResult) {
      onClose?.();
    }
  }, [activitiesUsed.walk, encounterResult, onClose]);
  
  // Get character class for display
  const charClass = getCharacterClass(character);
  
  return (
    <HudPopup
      title="🚶 Walk the Grounds"
      corner={corner}
      onClose={onClose}
      uiScale={1}
      followHudScale={false}
      anchorRef={hudRef}
      matchAnchorSize
      className="rest-activity-hud-popup"
      popupId={`walk-grounds-${character?.id || corner}`}
    >
      <div className="walk-grounds-panel">
        {pendingLocation && (
          <RestTimeConfirmation
            activity={`Explore ${pendingLocation.name}`}
            cost={1}
            available={availableTime}
            onConfirm={confirmLocation}
            onCancel={() => setPendingLocation(null)}
          />
        )}
        {/* Already Walked Message */}
        {hasWalked && phase === 'location' && (
          <div className="already-walked">
            <p>You've already explored the arena grounds this rest phase.</p>
            <p className="subtext">Come back after the next fight.</p>
          </div>
        )}
        
        {/* Location Selection Phase */}
        {phase === 'location' && !hasWalked && (
          <>
            <div className="walk-header">
              <p className="walk-intro">
                Browse the locations freely. Choosing one to explore costs ● 1 time and may
                reveal helpful NPCs, opportunities, or dangerous challenges.
              </p>
              <div className="walk-info">
                <span className="character-class">
                  🎭 {charClass} - Class bonuses may apply
                </span>
              </div>
            </div>
            
            <div className="locations-grid">
              {locations.map(location => (
                <LocationCard
                  key={location.id}
                  location={location}
                  onSelect={setPendingLocation}
                  disabled={hasWalked}
                />
              ))}
            </div>
          </>
        )}
        
        {/* Encounter Phase */}
        {phase === 'encounter' && currentEncounter && (
          <div className="encounter-phase">
            {selectedLocation && (
              <div className="encounter-location">
                <span className="location-icon">{selectedLocation.icon}</span>
                <span className="location-name">{selectedLocation.name}</span>
              </div>
            )}
            
            <EncounterDisplay
              encounter={currentEncounter}
              character={character}
              gold={gold}
              onSkillSelect={handleSkillCheck}
              onChoice={handleChoice}
              onContinue={handleContinue}
              isRolling={isRolling}
            />
          </div>
        )}
        
        {/* Result Phase */}
        {phase === 'result' && (
          <div className="result-phase">
            <EncounterResult
              result={encounterResult}
              onClose={handleCloseResult}
            />
          </div>
        )}
      </div>
    </HudPopup>
  );
};

export default WalkTheGroundsPanel;
