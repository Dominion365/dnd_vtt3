import React, { useState, useEffect, useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import { determineSpellIntent, getSuggestedTargets, parseRange } from '../../utils/targetSelection';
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
  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [selectedTargets, setSelectedTargets] = useState([]); // For multi-target spells
  const [suggestedTargets, setSuggestedTargets] = useState([]);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const spellCastState = state.spellCastingState;

  // Get max targets for multi-target spells
  const maxTargets = useMemo(() => {
    if (!spellCastState?.spell) return 1;
    return spellCastState.spell.targets ||
      spellCastState.targetingMode?.count ||
      1;
  }, [spellCastState?.spell, spellCastState?.targetingMode]);

  const isMultiTarget = maxTargets > 1;

  // Calculate suggested targets when spell casting is active
  useEffect(() => {
    if (!spellCastState?.active || !spellCastState.spell || !spellCastState.caster) {
      setSuggestedTargets([]);
      setSelectedTargetId(null);
      setSelectedTargets([]);
      return;
    }

    const targets = getSuggestedTargets(spellCastState.spell, spellCastState.caster, state);
    setSuggestedTargets(targets);

    // Auto-select suggested targets based on spell intent
    if (targets.length > 0) {
      const spellIntent = determineSpellIntent(spellCastState.spell);

      // For self spells, auto-select caster
      if (spellCastState.targetingMode?.type === 'self') {
        setSelectedTargetId(spellCastState.caster.id);
        setSelectedTargets([spellCastState.caster.id]);
      } else if (isMultiTarget) {
        // For multi-target spells, auto-select up to maxTargets
        const autoSelected = targets.slice(0, maxTargets).map(t => t.id);
        setSelectedTargets(autoSelected);
        setSelectedTargetId(autoSelected[0] || null);
      } else {
        // Select first suggested target (already sorted by distance and filtered by intent)
        setSelectedTargetId(targets[0].id);
        setSelectedTargets([targets[0].id]);
      }
    }
  }, [spellCastState?.active, spellCastState?.spell, spellCastState?.caster, state, isMultiTarget, maxTargets]);

  // Update game state with selected targets for rendering
  useEffect(() => {
    if (spellCastState?.active) {
      dispatch({
        type: 'UPDATE_SPELL_SELECTED_TARGETS',
        payload: { selectedTargets }
      });
    }
  }, [selectedTargets, spellCastState?.active, dispatch]);

  if (!spellCastState || !spellCastState.active) {
    return null;
  }

  const { spell, caster, spellLevel, targetingMode } = spellCastState;

  // Early return if critical data is missing
  if (!spell || !caster) {
    console.error('[SpellCastingOverlay] Missing critical spell casting data:', { spell, caster });
    return null;
  }

  const spellIntent = determineSpellIntent(spell);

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

    // Range
    if (spell.range) {
      if (typeof spell.range === 'object') {
        if (spell.range.type === 'self') {
          rules.push('Self');
        } else if (spell.range.distance?.type === 'touch') {
          rules.push('Touch (5 ft)');
        } else if (spell.range.distance?.amount) {
          rules.push(`Range: ${spell.range.distance.amount} ft`);
        }
      } else if (typeof spell.range === 'string') {
        if (spell.range.toLowerCase().includes('self')) {
          rules.push('Self');
        } else if (spell.range.toLowerCase().includes('touch')) {
          rules.push('Touch (5 ft)');
        } else {
          const match = spell.range.match(/(\d+)/);
          if (match) {
            rules.push(`Range: ${match[1]} ft`);
          }
        }
      }
    }

    // Area of effect
    if (spell.range?.type && ['sphere', 'cone', 'line', 'radius', 'cube'].includes(spell.range.type)) {
      const aoeType = spell.range.type;
      const aoeSize = spell.range.distance?.amount || 10;
      rules.push(`${aoeSize} ft ${aoeType}`);
    } else if (spell.aoe) {
      const aoeType = spell.aoe.type;
      const aoeSize = spell.aoe.size || 10;
      rules.push(`${aoeSize} ft ${aoeType}`);
    }

    // Targets
    if (spell.targets) {
      rules.push(`${spell.targets} target${spell.targets > 1 ? 's' : ''}`);
    } else if (!spell.aoe && !spell.range?.type?.match(/sphere|cone|line|radius|cube/)) {
      rules.push('1 target');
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
    setSelectedTargets([]);
    setSelectedTargetId(null);
    setShowConfirmDialog(false);
    dispatch({ type: 'CANCEL_SPELL_TARGETING' });
  };

  /**
   * Toggle target selection for multi-target spells
   */
  const toggleTargetSelection = (targetId) => {
    if (isMultiTarget) {
      setSelectedTargets(prev => {
        if (prev.includes(targetId)) {
          // Deselect
          return prev.filter(id => id !== targetId);
        } else if (prev.length < maxTargets) {
          // Select if under max
          return [...prev, targetId];
        }
        return prev;
      });
    } else {
      setSelectedTargetId(targetId);
      setSelectedTargets([targetId]);
    }
  };

  /**
   * Check if a target is a "wrong" target based on spell intent
   */
  const isWrongTarget = (target, spellIntent) => {
    const casterIsPlayer = caster?.isPlayer === true ||
      caster?.type === 'PC' ||
      caster?.characterClass !== undefined ||
      caster?.class !== undefined;
    const targetIsPlayer = target?.isPlayer === true ||
      target?.type === 'PC' ||
      target?.characterClass !== undefined ||
      target?.class !== undefined;
    const isAlly = targetIsPlayer === casterIsPlayer;

    if (spellIntent === 'healing' || spellIntent === 'buff') {
      return !isAlly; // Wrong if targeting enemy with heal/buff
    } else if (spellIntent === 'damage' || spellIntent === 'debuff') {
      return isAlly; // Wrong if targeting ally with damage/debuff
    }
    return false;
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
          isFriendlyFire: isWrongTarget(target, spellIntent)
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
            isFriendlyFire: isWrongTarget(t, spellIntent)
          })),
          actionName: spell.name,
          actionIcon: '✨',
          actionData: spell,
          spellLevel: spellLevel,
          damage: spell.damage?.dice,
          damageType: spell.damageInflict?.[0] || spell.damage?.type || 'force'
        }
      });
    }
  };

  // Determine if AoE
  const isAoE = spell.aoe || spell.range?.type?.match(/sphere|cone|line|radius|cube/);

  // Check if any wrong targets are selected
  const hasWrongTargets = selectedTargets.some(id => {
    const target = suggestedTargets.find(t => t.id === id);
    return target && isWrongTarget(target, spellIntent);
  });

  return (
    <div className="spell-targeting-prompt">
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
            {suggestedTargets.map((target, index) => {
              const isSelected = isMultiTarget
                ? selectedTargets.includes(target.id)
                : selectedTargetId === target.id;
              const isSuggested = index < maxTargets;
              const isPlayer = target.isPlayer || target.type === 'PC';
              const isWrong = isWrongTarget(target, spellIntent);

              // Determine target type class based on spell intent
              let targetTypeClass = '';
              if (spellIntent === 'healing' || spellIntent === 'buff') {
                targetTypeClass = isPlayer ? 'valid-target' : 'wrong-target';
              } else if (spellIntent === 'damage' || spellIntent === 'debuff') {
                targetTypeClass = isPlayer ? 'wrong-target' : 'valid-target';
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
                      {isPlayer ? '👤' : '👹'}
                    </span>
                    <span className="target-name">{target.name || target.role}</span>
                    {isSuggested && !isMultiTarget && <span className="suggested-badge">★</span>}
                    {isWrong && <span className="wrong-target-badge" title="Wrong target type">⚠️</span>}
                  </div>
                  <div className="target-stats">
                    <span className="target-hp">
                      ❤️ {target.hp}/{target.maxHp}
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
          ⚠️ Warning: You have selected targets that don't match the spell type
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
