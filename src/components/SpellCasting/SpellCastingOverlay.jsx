import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { areEntitiesAllied, determineSpellIntent, getSuggestedTargets, getSpellTargetingProfile, isAutoSuggestedSpellTarget, isFriendlyFireSpellTarget, isValidSpellTarget } from '../../utils/targetSelection';
import { getHealthState } from '../../utils/healthDisplay';
import './SpellCastingOverlay.css';

/**
 * SpellCastingOverlay Component
 * Phase 7: Spell Casting Automation
 * 
 * Small overlay panel for spell casting with target selection:
 * - Shows spell info at bottom/top of screen
 * - Displays available targets with smart suggestions
 * - Does NOT dim the game board - player can see and click targets
 * - Target selection happens by clicking on the map OR clicking in the list
 * - Supports multi-target spells with auto-selection
 * - Color-coded targeting based on spell intent (red for attack, blue for buff/heal)
 */
const SpellCastingOverlay = () => {
  const { state, dispatch } = useGame();
  const [suggestedTargets, setSuggestedTargets] = useState([]);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const initializedCastRef = useRef(null);

  const spellCastState = state.spellCastingState;
  const targetingProfile = useMemo(() => (
    spellCastState?.targetingMode || (spellCastState?.spell
      ? getSpellTargetingProfile(spellCastState.spell, spellCastState.spellLevel, spellCastState.caster?.level || 1)
      : null
    )
  ), [spellCastState?.spell, spellCastState?.spellLevel, spellCastState?.targetingMode, spellCastState?.caster?.level]);
  const selectedTargets = useMemo(() => (
    (spellCastState?.selectedTargets || []).map(target => typeof target === 'string' ? target : target.id)
  ), [spellCastState?.selectedTargets]);
  const selectedTargetId = selectedTargets[0] || null;

  // Get max targets for multi-target spells
  const maxTargets = useMemo(() => {
    if (!spellCastState?.spell) return 1;
    return targetingProfile?.maxTargets || 1;
  }, [spellCastState?.spell, targetingProfile]);

  const isMultiTarget = maxTargets > 1;

  // Calculate suggested targets when spell casting is active
  useEffect(() => {
    if (!spellCastState?.active || !spellCastState.spell || !spellCastState.caster) {
      setSuggestedTargets([]);
      initializedCastRef.current = null;
      return;
    }

    const targets = getSuggestedTargets(spellCastState.spell, spellCastState.caster, state);
    setSuggestedTargets(targets);
    const autoSuggestedTargets = targets.filter(target => (
      isAutoSuggestedSpellTarget(targetingProfile, spellCastState.caster, target)
    ));
    const castKey = spellCastState.startedAt || `${spellCastState.casterId}:${spellCastState.spell.name}`;
    if (initializedCastRef.current === castKey) return;
    initializedCastRef.current = castKey;

    if (spellCastState.targetingMode?.type === 'self') {
      dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: [spellCastState.caster.id] } });
    } else if (autoSuggestedTargets.length > 0) {
      if (isMultiTarget) {
        // For multi-target spells, auto-select up to maxTargets
        const autoSelected = autoSuggestedTargets.slice(0, maxTargets).map(t => t.id);
        dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: autoSelected } });
      } else {
        // Select first suggested target (already sorted by distance and filtered by intent)
        dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: [autoSuggestedTargets[0].id] } });
      }
    } else {
      dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: [] } });
    }
  }, [spellCastState?.active, spellCastState?.startedAt, spellCastState?.spell, spellCastState?.caster, state.characters, state.enemies, state.playerCharacters, state.entityInstances, state.tokens, state.dummyTokens, state.visibleCells, state.settings?.fogOfWarEnabled, targetingProfile, isMultiTarget, maxTargets, dispatch]);

  if (!spellCastState || !spellCastState.active) {
    return null;
  }

  const { spell, caster, spellLevel, targetingMode } = spellCastState;

  // Early return if critical data is missing
  if (!spell || !caster) {
    console.error('[SpellCastingOverlay] Missing critical spell casting data:', { spell, caster });
    return null;
  }

  const spellIntent = targetingProfile?.intent || determineSpellIntent(spell);
  const hudCorner = spellCastState.hudCorner || caster.hudCorner || null;
  const isTopHud = hudCorner === 'topLeft' || hudCorner === 'topRight';
  const isHudPositioned = Boolean(hudCorner);
  const isLeftHud = hudCorner === 'bottomLeft' || hudCorner === 'topLeft';
  const hudElement = hudCorner
    ? document.querySelector(`.gauntlet-player-hud.${hudCorner}`)
    : null;
  const hudRect = hudElement?.getBoundingClientRect();
  const promptStyle = hudRect ? {
    width: `${hudRect.width}px`,
    height: `${hudRect.height}px`,
    minWidth: `${hudRect.width}px`,
    maxWidth: `${hudRect.width}px`,
    maxHeight: `${hudRect.height}px`,
    ...(isLeftHud
      ? { left: `${hudRect.right + 10}px`, right: 'auto' }
      : { right: `${window.innerWidth - hudRect.left + 10}px`, left: 'auto' }),
    ...(isTopHud
      ? { top: `${hudRect.top}px`, bottom: 'auto' }
      : { bottom: `${window.innerHeight - hudRect.bottom}px`, top: 'auto' })
  } : undefined;

  const networkRole = state.networkState?.role;
  const isExplicitGm = networkRole === 'gamemaster';
  const isLocalVttGm = !state.networkState?.connected &&
    !state.gauntletModeActive &&
    !state.adventureModeActive &&
    !state.demoModeActive &&
    !state.factionWarsModeActive;
  const showExactEnemyHp = Boolean(
    state.settings?.showExactHpToPlayers || isExplicitGm || isLocalVttGm
  );

  // Calculate spell DC
  const getSpellDC = () => {
    if (!caster) return 10;

    const spellcastingAbility = caster.spellcasting?.ability || 'intelligence';
    const abilityScore = caster.abilityScores?.[spellcastingAbility]?.base ||
      caster.abilityScores?.[spellcastingAbility] || 10;
    const abilityMod = Math.floor((abilityScore - 10) / 2);
    const profBonus = caster.proficiencyBonus || Math.ceil(1 + (caster.level || 1) / 4);

    return 8 + abilityMod + profBonus;
  };

  const spellDC = getSpellDC();

  // Format targeting rules
  const formatTargetingRules = () => {
    const rules = [];

    if (targetingProfile?.type === 'self') rules.push('Self');
    else if (targetingProfile?.range === Infinity) rules.push('Unlimited range');
    else rules.push(`Range: ${targetingProfile?.range || 0} ft`);

    if (targetingProfile?.type === 'aoe') {
      rules.push(`${targetingProfile.size} ft ${targetingProfile.shape}`);
      if (targetingProfile.width) rules.push(`${targetingProfile.width} ft wide`);
    } else {
      rules.push(`${maxTargets} target${maxTargets > 1 ? 's' : ''}`);
    }

    return rules.length > 0 ? rules.join(' • ') : 'See spell description';
  };

  const targetingRules = formatTargetingRules();

  // Get spell school icon
  const getSchoolIcon = () => {
    const school = spell.school;
    const icons = {
      'Abjuration': '🛡️',
      'Conjuration': '🌀',
      'Divination': '👁️',
      'Enchantment': '💫',
      'Evocation': '💥',
      'Illusion': '🌫️',
      'Necromancy': '💀',
      'Transmutation': '🔄'
    };
    return icons[school] || '✨';
  };

  /**
   * Handle cancel
   */
  const handleCancel = () => {
    setShowConfirmDialog(false);
    dispatch({ type: 'CANCEL_SPELL_TARGETING' });
  };

  /**
   * Toggle target selection for multi-target spells
   */
  const toggleTargetSelection = (targetId) => {
    if (isMultiTarget) {
      const nextTargets = selectedTargets.includes(targetId)
        ? selectedTargets.filter(id => id !== targetId)
        : selectedTargets.length < maxTargets
          ? [...selectedTargets, targetId]
          : selectedTargets;
      dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: nextTargets } });
    } else {
      dispatch({ type: 'UPDATE_SPELL_SELECTED_TARGETS', payload: { selectedTargets: [targetId] } });
    }
  };

  /**
   * Check if a target is a "wrong" target based on spell intent
   */
  const isWrongTarget = (target) => (
    !isValidSpellTarget(targetingProfile, caster, target) ||
    isFriendlyFireSpellTarget(targetingProfile, caster, target)
  );

  const autoSuggestedTargetIds = new Set(
    suggestedTargets
      .filter(target => isAutoSuggestedSpellTarget(targetingProfile, caster, target))
      .slice(0, maxTargets)
      .map(target => String(target.id))
  );

  const getTargetTokenPath = (target, isPlayer) => {
    const directPath = target.images?.token ||
      target.tokenPath ||
      target.tokenImage ||
      target.portraitPath ||
      target.token ||
      target.portrait ||
      target.image;
    if (directPath) return directPath;

    if (!isPlayer && target.name) {
      const source = typeof target.source === 'string' ? target.source : 'MM';
      return `/assets/monsters/images/${source}/tokens/${target.name}.webp`;
    }

    return null;
  };

  /**
   * Handle cast spell button click
   */
  const handleCastSpell = () => {
    if (selectedTargets.length === 0) return;

    // Check if fewer than max targets selected
    if (isMultiTarget && selectedTargets.length < maxTargets) {
      setShowConfirmDialog(true);
      return;
    }

    executeCast();
  };

  /**
   * Execute the spell cast
   */
  const executeCast = () => {
    setShowConfirmDialog(false);

    // Get full target objects
    const targetObjects = selectedTargets.map(id =>
      suggestedTargets.find(t => t.id === id) ||
      { id, name: 'Unknown' }
    );

    // Set pending action for each target or batch
    if (targetObjects.length === 1) {
      const target = targetObjects[0];
      dispatch({
        type: 'SET_PENDING_ACTION',
        payload: {
          type: spellLevel === 0 ? 'CAST_CANTRIP' : 'CAST_SPELL',
          actorId: caster.id,
          actorName: caster.name || caster.role,
          actorToken: caster.portraitPath || caster.images?.token,
          targetId: target.id,
          targetName: target.name || target.role,
          targetToken: target.portraitPath || target.images?.token,
          actionName: spell.name,
          actionIcon: '✨',
          actionData: spell,
          spellLevel: spellLevel,
          damage: spell.damage?.dice,
          damageType: spell.damageInflict?.[0] || spell.damage?.type || 'force',
          isFriendlyFire: isWrongTarget(target),
          hudCorner
        }
      });
    } else {
      // Multi-target spell
      dispatch({
        type: 'SET_PENDING_ACTION',
        payload: {
          type: 'CAST_SPELL_MULTI',
          actorId: caster.id,
          actorName: caster.name || caster.role,
          actorToken: caster.portraitPath || caster.images?.token,
          targets: targetObjects.map(t => ({
            id: t.id,
            name: t.name || t.role,
            token: t.portraitPath || t.images?.token,
            isFriendlyFire: isWrongTarget(t)
          })),
          actionName: spell.name,
          actionIcon: '✨',
          actionData: spell,
          spellLevel: spellLevel,
          damage: spell.damage?.dice,
          damageType: spell.damageInflict?.[0] || spell.damage?.type || 'force',
          hudCorner
        }
      });
    }
  };

  // Determine if AoE
  const isAoE = targetingProfile?.type === 'aoe';

  // Check if any wrong targets are selected
  const hasWrongTargets = selectedTargets.some(id => {
    const target = suggestedTargets.find(t => t.id === id);
    return target && isWrongTarget(target);
  });

  const promptClasses = [
    'spell-targeting-prompt',
    isHudPositioned ? 'hud-positioned' : '',
    hudCorner || '',
    isTopHud ? 'rotated' : ''
  ].filter(Boolean).join(' ');

  return (
    <div className={promptClasses} style={promptStyle}>
      <div className="spell-targeting-header">
        <span className="spell-school-icon">{getSchoolIcon()}</span>
        <div className="spell-targeting-title">
          <div className="spell-name">{spell.name}</div>
          <div className="spell-level">
            {spellLevel === 0 ? 'Cantrip' : `Level ${spellLevel}`} {spell.school}
          </div>
        </div>
        <button
          className="spell-cancel-btn"
          onClick={handleCancel}
          title="Cancel spell casting"
        >
          ✕
        </button>
      </div>

      <div className="spell-targeting-content">
        <div className="spell-info-row">
          <span className="spell-info-label">DC:</span>
          <span className="spell-info-value">{spellDC}</span>
        </div>

        <div className="spell-info-row targeting-rules">
          <span className="spell-info-label">Targeting:</span>
          <span className="spell-info-value">{targetingRules}</span>
        </div>

        {/* Attack or Save info */}
        {spell.savingThrow && (
          <div className="spell-info-row">
            <span className="spell-info-label">Save:</span>
            <span className="spell-info-value">
              {Array.isArray(spell.savingThrow)
                ? String(spell.savingThrow[0]).toUpperCase()
                : typeof spell.savingThrow === 'object'
                  ? String(spell.savingThrow.type || spell.savingThrow).toUpperCase()
                  : String(spell.savingThrow).toUpperCase()}
            </span>
          </div>
        )}

        {(spell.attackRoll || spell.spellAttack) && (
          <div className="spell-info-row">
            <span className="spell-info-label">Attack:</span>
            <span className="spell-info-value">Spell Attack Roll</span>
          </div>
        )}

        {/* Concentration indicator */}
        {spell.concentration && (
          <div className="spell-tag concentration">
            🎯 Concentration
          </div>
        )}
      </div>

      {/* Multi-target counter */}
      {isMultiTarget && !isAoE && (
        <div className="multi-target-counter">
          <span className="counter-label">Targets Selected:</span>
          <span className={`counter-value ${selectedTargets.length === maxTargets ? 'full' : ''}`}>
            {selectedTargets.length} / {maxTargets}
          </span>
        </div>
      )}

      {/* Target Selection List */}
      {suggestedTargets.length > 0 && !isAoE && (
        <div className="target-selection-list">
          <div className="target-list-header">
            <span className="target-list-title">
              {isMultiTarget ? 'Select Targets' : 'Available Targets'}
            </span>
            <span className="spell-intent-badge" data-intent={spellIntent}>
              {spellIntent === 'healing' && '💚 Healing'}
              {spellIntent === 'damage' && '⚔️ Damage'}
              {spellIntent === 'buff' && '✨ Buff'}
              {spellIntent === 'debuff' && '🔮 Debuff'}
              {spellIntent === 'utility' && '🔧 Utility'}
            </span>
          </div>
          <div className="target-list-items">
            {suggestedTargets.map((target) => {
              const isSelected = isMultiTarget
                ? selectedTargets.includes(target.id)
                : selectedTargetId === target.id;
              const isSuggested = autoSuggestedTargetIds.has(String(target.id));
              const isPlayer = target.isPlayer || target.type === 'PC';
              const isAllied = areEntitiesAllied(caster, target);
              const isWrong = isWrongTarget(target, spellIntent);
              const tokenPath = getTargetTokenPath(target, isPlayer);

              // Determine target type class based on spell intent
              let targetTypeClass = '';
              if (spellIntent === 'healing' || spellIntent === 'buff') {
                targetTypeClass = isAllied ? 'valid-target' : 'wrong-target';
              } else if (spellIntent === 'damage' || spellIntent === 'debuff') {
                targetTypeClass = isAllied ? 'wrong-target' : 'valid-target';
              }

              return (
                <div
                  key={target.id}
                  className={`target-item ${isSelected ? 'selected' : ''} ${isSuggested ? 'suggested' : ''} ${targetTypeClass} ${isWrong ? 'warning' : ''}`}
                  data-spell-intent={spellIntent}
                  onClick={() => toggleTargetSelection(target.id)}
                >
                  <div className="target-info">
                    {isMultiTarget && (
                      <span className={`target-checkbox ${isSelected ? 'checked' : ''}`}>
                        {isSelected ? '☑' : '☐'}
                      </span>
                    )}
                    <span className={`target-type-icon ${isPlayer ? 'player' : 'enemy'}`}>
                      {tokenPath ? (
                        <>
                          <img
                            src={tokenPath}
                            alt=""
                            className="target-token-image"
                            onError={(event) => {
                              event.currentTarget.style.display = 'none';
                              const fallback = event.currentTarget.nextElementSibling;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                          />
                          <span className="target-token-fallback" style={{ display: 'none' }}>
                            {isPlayer ? '👤' : '👹'}
                          </span>
                        </>
                      ) : (
                        <span className="target-token-fallback">
                          {isPlayer ? '👤' : '👹'}
                        </span>
                      )}
                    </span>
                    <span className="target-name">{target.name || target.role}</span>
                    {isSuggested && !isMultiTarget && <span className="suggested-badge">★</span>}
                    {isWrong && <span className="wrong-target-badge" title="Friendly-fire target">!</span>}
                  </div>
                  <div className="target-stats">
                    <span className="target-hp">
                      ❤️ {isPlayer || showExactEnemyHp
                        ? `${target.hp}/${target.maxHp}`
                        : getHealthState(target.hp, target.maxHp)}
                    </span>
                    <span className="target-distance">
                      📏 {target.distanceInFeet || 0}ft
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Wrong target warning */}
      {hasWrongTargets && (
        <div className="wrong-target-warning">
          Friendly-fire target selected
        </div>
      )}

      {suggestedTargets.length === 0 && !isAoE && (
        <div className="no-targets-message">
          ⚠️ No valid targets in range
        </div>
      )}

      <div className="spell-targeting-footer">
        <div className="spell-instruction">
          {isAoE
            ? 'Click to place area effect on map'
            : isMultiTarget
              ? `Select up to ${maxTargets} targets, then click Cast`
              : suggestedTargets.length > 0
                ? 'Click a target above or on the map'
                : 'Move closer to targets or cancel'}
        </div>
        <div className="spell-footer-buttons">
          <button className="spell-cancel-btn-footer" onClick={handleCancel}>
            Cancel
          </button>
          {!isAoE && selectedTargets.length > 0 && (
            <button
              className={`spell-cast-btn ${hasWrongTargets ? 'has-warning' : ''}`}
              onClick={handleCastSpell}
            >
              Cast Spell
            </button>
          )}
        </div>
      </div>

      {/* Confirmation dialog for fewer than max targets */}
      {showConfirmDialog && (
        <div className="confirm-dialog-overlay">
          <div className="confirm-dialog">
            <div className="confirm-dialog-title">Fewer Targets Selected</div>
            <div className="confirm-dialog-message">
              You have selected {selectedTargets.length} of {maxTargets} possible targets.
              Are you sure you want to cast the spell?
            </div>
            <div className="confirm-dialog-buttons">
              <button
                className="confirm-dialog-cancel"
                onClick={() => setShowConfirmDialog(false)}
              >
                Select More
              </button>
              <button
                className="confirm-dialog-confirm"
                onClick={executeCast}
              >
                Cast Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpellCastingOverlay;
