import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { SpellCastingSystem } from '../../systems/SpellCastingSystem';
import AoETemplate from './AoETemplate';
import { getSuggestedTargets, determineSpellIntent } from '../../utils/targetSelection';
import { useDragScroll } from '../../hooks/useDragScroll';
import './SpellCastingOverlay.css';

/**
 * SpellCastingOverlay Component
 * Phase 7: Spell Casting Automation
 * 
 * Modal overlay for spell casting workflow:
 * - Target selection (single/multi)
 * - AoE placement
 * - Resolution display (rolls, damage, saves)
 */
const SpellCastingOverlay = () => {
  const { state, dispatch } = useGame();
  const [spellCastingSystem] = useState(() => new SpellCastingSystem(state, dispatch));
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [aoePosition, setAoePosition] = useState(null);
  const [aoeTemplate, setAoeTemplate] = useState(null);
  const [suggestedTargets, setSuggestedTargets] = useState([]);
  const [resolution, setResolution] = useState(null);
  const [phase, setPhase] = useState('targeting'); // 'targeting' | 'aoe' | 'resolution'

  const spellCastState = state.spellCastingState;

  // Initialize when spell casting starts
  useEffect(() => {
    if (!spellCastState || !spellCastState.active) return;

    const { spell, caster, targetingMode } = spellCastState;

    // Reset state
    setSelectedTargets([]);
    setResolution(null);
    setPhase('targeting');

    // Generate suggested targets
    const suggestions = getSuggestedTargets(spell, caster, state);
    setSuggestedTargets(suggestions);

    // If AoE spell, prepare template
    if (targetingMode.type === 'aoe') {
      const template = spellCastingSystem.createAoETemplate(
        spell,
        { gridX: caster.gridX, gridY: caster.gridY },
        state
      );
      setAoeTemplate(template);
      setAoePosition({ gridX: caster.gridX, gridY: caster.gridY });
      setPhase('aoe');
    }
  }, [spellCastState, state, spellCastingSystem]);

  if (!spellCastState || !spellCastState.active) {
    return null;
  }

  const { spell, caster, spellLevel, casterStats, targetingMode } = spellCastState;
  
  // Early return if critical data is missing
  if (!spell || !caster) {
    console.error('[SpellCastingOverlay] Missing critical spell casting data:', { spell, caster });
    return null;
  }
  
  // Provide safe defaults for casterStats if not provided
  const safeCasterStats = casterStats || {
    spellSaveDC: 8 + (caster.proficiencyBonus || 2) + (caster.spellcastingMod || 0),
    spellAttackBonus: (caster.proficiencyBonus || 2) + (caster.spellcastingMod || 0)
  };
  
  const spellIntent = determineSpellIntent(spell);

  /**
   * Handle target selection
   */
  const handleTargetClick = (target) => {
    if (targetingMode.type === 'single') {
      setSelectedTargets([target]);
    } else if (targetingMode.type === 'multi') {
      const isSelected = selectedTargets.find(t => t.id === target.id);
      if (isSelected) {
        setSelectedTargets(selectedTargets.filter(t => t.id !== target.id));
      } else {
        if (selectedTargets.length < targetingMode.count) {
          setSelectedTargets([...selectedTargets, target]);
        }
      }
    }
  };

  /**
   * Handle spell execution
   */
  const handleCastSpell = () => {
    const targets = phase === 'aoe' 
      ? aoeTemplate.affectedEntities 
      : selectedTargets;

    if (targets.length === 0) {
      console.warn('[SpellCastingOverlay] No targets selected');
      return;
    }

    // Execute spell
    const results = spellCastingSystem.executeSpell(spell, caster, targets, spellLevel);
    
    // Show resolution
    setResolution(results);
    setPhase('resolution');

    // Consume spell slot
    if (spell.level > 0 && caster.spellcasting) {
      dispatch({
        type: 'SPEND_SPELL_SLOT',
        payload: {
          characterId: caster.id,
          level: spellLevel
        }
      });
    }

    // Combat log
    dispatch({
      type: 'COMBAT_LOG',
      payload: {
        entity: caster.name || caster.role,
        action: 'cast_spell',
        spell: spell.name,
        level: spellLevel,
        targets: targets.map(t => t.name || t.role)
      }
    });
  };

  /**
   * Handle AoE confirmation
   */
  const handleAoEConfirm = (position, affectedEntities) => {
    setAoeTemplate({ ...aoeTemplate, affectedEntities });
    handleCastSpell();
  };

  /**
   * Handle cancel
   */
  const handleCancel = () => {
    dispatch({ type: 'CANCEL_SPELL_CAST' });
  };

  /**
   * Handle completion (close overlay)
   */
  const handleComplete = () => {
    dispatch({ type: 'COMPLETE_SPELL_CAST' });
  };

  // Add touch scrolling to target list
  const targetListRef = useRef(null);
  useDragScroll({
    containerRef: targetListRef,
    enabled: true,
    direction: 'vertical'
  });

  // Add touch scrolling to resolution content
  const resolutionRef = useRef(null);
  useDragScroll({
    containerRef: resolutionRef,
    enabled: true,
    direction: 'vertical'
  });

  /**
   * Render target list
   */
  const renderTargetList = () => {
    if (suggestedTargets.length === 0) {
      return (
        <div className="spell-no-targets">
          <p>No valid targets in range</p>
        </div>
      );
    }

    return (
      <div ref={targetListRef} className="spell-target-list">
        <h4>Select Target{targetingMode.type === 'multi' ? 's' : ''}</h4>
        {targetingMode.type === 'multi' && (
          <p className="spell-target-count">
            {selectedTargets.length} / {targetingMode.count} selected
          </p>
        )}
        <ul>
          {suggestedTargets.map(target => {
            const isSelected = selectedTargets.find(t => t.id === target.id);
            const isAlly = target.isPlayer === caster.isPlayer;

            return (
              <li
                key={target.id}
                className={`
                  spell-target-item
                  ${isSelected ? 'selected' : ''}
                  ${isAlly ? 'ally' : 'enemy'}
                `}
                onClick={() => handleTargetClick(target)}
                onTouchEnd={(e) => { e.preventDefault(); handleTargetClick(target); }}
              >
                <span className="target-name">{target.name || target.role}</span>
                <span className="target-distance">{target.distanceInFeet} ft</span>
                <span className="target-hp">HP: {target.hp}/{target.maxHp || target.hp}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  /**
   * Render resolution results
   */
  const renderResolution = () => {
    if (!resolution) return null;

    return (
      <div className="spell-resolution">
        <h3>Spell Results</h3>
        <div ref={resolutionRef} className="spell-resolution-content">
          {resolution.targets.map((targetResult, index) => {
            const target = targetResult.target;

            return (
              <div key={target.id || index} className="spell-target-result">
                <h4>{target.name || target.role}</h4>

                {/* Attack roll */}
                {targetResult.attackRoll && (
                  <div className="spell-attack-roll">
                    <span className={targetResult.hit ? 'hit' : 'miss'}>
                      Attack: {targetResult.attackRoll.total}
                      {targetResult.attackRoll.crit && ' (CRIT!)'}
                      {targetResult.attackRoll.critFail && ' (MISS!)'}
                    </span>
                    <span className="vs">vs AC {target.ac || 10}</span>
                  </div>
                )}

                {/* Saving throw */}
                {targetResult.saveResult && (
                  <div className="spell-save-roll">
                    <span className={targetResult.saveResult.success ? 'success' : 'fail'}>
                      {targetResult.saveResult.saveType.toUpperCase()} Save: {targetResult.saveResult.total}
                      {targetResult.saveResult.success ? ' (SUCCESS)' : ' (FAIL)'}
                    </span>
                    <span className="vs">vs DC {targetResult.saveResult.dc}</span>
                  </div>
                )}

                {/* Damage */}
                {targetResult.damage && targetResult.damage.total > 0 && (
                  <div className="spell-damage">
                    <span className="damage-amount">
                      {targetResult.damage.total} {targetResult.damage.damageType} damage
                    </span>
                    <span className="damage-rolls">
                      ({targetResult.damage.rolls.join(', ')})
                    </span>
                  </div>
                )}

                {/* Auto-hit indicator */}
                {targetResult.autoHit && (
                  <div className="spell-auto-hit">
                    <span>Automatic effect</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="spell-resolution-actions">
          <button
            className="spell-complete-button"
            onClick={handleComplete}
            onTouchEnd={(e) => { e.preventDefault(); handleComplete(); }}
          >
            Done
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="spell-casting-overlay">
      <div className="spell-casting-backdrop" onClick={handleCancel} />
      
      <div className="spell-casting-modal">
        {/* Header */}
        <div className="spell-casting-header">
          <div className="spell-info">
            <h2>{spell.name}</h2>
            <p className="spell-meta">
              Level {spellLevel} • {spell.school} • {spell.range}
            </p>
          </div>
          <div className="caster-info">
            <p>Cast by: {caster.name || caster.role}</p>
            <p>Spell DC: {safeCasterStats.spellSaveDC} | Attack: +{safeCasterStats.spellAttackBonus}</p>
          </div>
        </div>

        {/* Content based on phase */}
        <div className="spell-casting-content">
          {phase === 'targeting' && (
            <>
              {renderTargetList()}

              <div className="spell-casting-actions">
                <button
                  className="spell-cast-button"
                  onClick={handleCastSpell}
                  onTouchEnd={(e) => { e.preventDefault(); handleCastSpell(); }}
                  disabled={selectedTargets.length === 0}
                >
                  Cast Spell
                </button>
                <button
                  className="spell-cancel-button"
                  onClick={handleCancel}
                  onTouchEnd={(e) => { e.preventDefault(); handleCancel(); }}
                >
                  Cancel
                </button>
              </div>
            </>
          )}

          {phase === 'aoe' && (
            <AoETemplate
              spell={spell}
              caster={caster}
              template={aoeTemplate}
              position={aoePosition}
              onPositionChange={setAoePosition}
              onConfirm={handleAoEConfirm}
              onCancel={handleCancel}
            />
          )}

          {phase === 'resolution' && renderResolution()}
        </div>
      </div>
    </div>
  );
};

export default SpellCastingOverlay;
