/**
 * Spell Reducer - All spell-related actions
 * Handles: spell targeting, casting, animations, concentration, buffs/debuffs/healing
 */

import { getSpellTargetingProfile } from '../../../../utils/targetSelection';
import { getEffectiveArmorClass } from '../../../../utils/combatStats';

const removeConcentrationEffectsForCaster = (activeEffects = {}, casterId, spellName = null) => {
  if (!casterId) return activeEffects;

  const updatedEffects = {};
  Object.entries(activeEffects).forEach(([entityId, effects]) => {
    const remainingEffects = (effects || []).filter(effect => {
      const sameCaster = String(effect.casterId) === String(casterId);
      const sameSpell = !spellName || effect.spellName === spellName;
      return !(effect.concentration && sameCaster && sameSpell);
    });

    if (remainingEffects.length > 0) {
      updatedEffects[entityId] = remainingEffects;
    }
  });

  return updatedEffects;
};

export const spellReducer = (state, action) => {
  switch (action.type) {
    // ========================================================================
    // SPELL TARGETING MODE (Phase 4)
    // ========================================================================

    case 'START_SPELL_TARGETING': {
      // Set up targeting mode for spell casting
      const { spell, slotLevel, spellLevel, casterId, casterName, caster: providedCaster, hudCorner } = action.payload;
      const actualSlotLevel = slotLevel ?? spellLevel ?? spell.level ?? 0;

      // Find the caster to get position for range calculations
      // Check multiple sources: provided caster, characters array, turn order, and playerCharacters Map
      let spellCaster = providedCaster ||
        state.characters.find(c => c.id === casterId) ||
        state.turnOrder.find(t => t.id === casterId) ||
        (state.playerCharacters?.get?.(casterId)) ||
        null;

      if (!spellCaster) {
        console.error('[START_SPELL_TARGETING] Could not find caster with ID:', casterId);
        return state;
      }

      // Ensure caster has grid position - enrich from authoritative sources if missing
      if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
        const spellCasterName = spellCaster.name || casterName;

        // Try to get grid position from playerCharacters Map (most authoritative for PCs)
        const pcFromMap = state.playerCharacters?.get?.(casterId);
        if (pcFromMap && pcFromMap.gridX !== undefined && pcFromMap.gridY !== undefined) {
          spellCaster = { ...spellCaster, gridX: pcFromMap.gridX, gridY: pcFromMap.gridY };
        }

        // Try characters array by ID
        if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
          const charFromArray = state.characters.find(c => c.id === casterId);
          if (charFromArray && charFromArray.gridX !== undefined && charFromArray.gridY !== undefined) {
            spellCaster = { ...spellCaster, gridX: charFromArray.gridX, gridY: charFromArray.gridY };
          }
        }

        // Try characters array by NAME (fallback for ID mismatches in Gauntlet mode)
        if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
          const charByName = state.characters.find(c => c.name === spellCasterName);
          if (charByName && charByName.gridX !== undefined && charByName.gridY !== undefined) {
            spellCaster = { ...spellCaster, gridX: charByName.gridX, gridY: charByName.gridY, isPlayer: charByName.isPlayer };
          }
        }

        // Try turn order by ID
        if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
          const turnOrderEntity = state.turnOrder.find(t => t.id === casterId);
          if (turnOrderEntity && turnOrderEntity.gridX !== undefined && turnOrderEntity.gridY !== undefined) {
            spellCaster = { ...spellCaster, gridX: turnOrderEntity.gridX, gridY: turnOrderEntity.gridY };
          }
        }

        // Try turn order by NAME (fallback for ID mismatches)
        if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
          const turnOrderByName = state.turnOrder.find(t => t.name === spellCasterName);
          if (turnOrderByName && turnOrderByName.gridX !== undefined && turnOrderByName.gridY !== undefined) {
            spellCaster = { ...spellCaster, gridX: turnOrderByName.gridX, gridY: turnOrderByName.gridY, isPlayer: turnOrderByName.isPlayer };
          }
        }

        // Try selectedChar as fallback (by ID or name)
        if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
          if (state.selectedChar?.id === casterId || state.selectedChar?.name === spellCasterName) {
            if (state.selectedChar.gridX !== undefined && state.selectedChar.gridY !== undefined) {
              spellCaster = { ...spellCaster, gridX: state.selectedChar.gridX, gridY: state.selectedChar.gridY, isPlayer: state.selectedChar.isPlayer };
            }
          }
        }

        // Log warning if still no position
        if (spellCaster.gridX === undefined || spellCaster.gridY === undefined) {
          console.warn('[START_SPELL_TARGETING] Caster has no grid position - spell targeting may be limited:', casterId, spellCasterName);
        }
      }

      // Determine spell intent for target highlighting colors
      // (red rings for enemies on damage, blue rings for allies on healing/buff)
      let spellIntent = 'damage'; // default
      const spellNameLower = (spell.name || '').toLowerCase();
      const spellEntries = JSON.stringify(spell.entries || []).toLowerCase();

      // Check healing
      if (spell.healing || spell.healInflict ||
        spellNameLower.includes('cure') || spellNameLower.includes('heal') ||
        spellNameLower.includes('restoration') || spellNameLower.includes('revivify') ||
        spellEntries.includes('regain hit points')) {
        spellIntent = 'healing';
      }
      // Check buff (before damage, since some buffs have saves)
      else if (spellNameLower.includes('bless') || spellNameLower.includes('shield of faith') ||
        spellNameLower.includes('heroism') || spellNameLower.includes('aid') ||
        spellNameLower.includes('haste') || spellNameLower.includes('mage armor') ||
        spellNameLower.includes('barkskin') || spellNameLower.includes('invisibility') ||
        spellNameLower.includes('guidance') || spellNameLower.includes('resistance') ||
        spellNameLower.includes('enhance ability') || spellNameLower.includes('death ward') ||
        spellNameLower.includes('stoneskin') || spellNameLower.includes('fly') ||
        spellEntries.includes('willing creature') || spellEntries.includes('bonus to')) {
        spellIntent = 'buff';
      }
      // Check debuff (has conditions but no damage)
      else if ((spell.conditionInflict && !spell.damageInflict) ||
        spellNameLower.includes('bane') || spellNameLower.includes('hold person') ||
        spellNameLower.includes('hold monster') || spellNameLower.includes('blindness') ||
        spellNameLower.includes('slow') || spellNameLower.includes('hex') ||
        spellNameLower.includes('bestow curse') || spellNameLower.includes('faerie fire')) {
        spellIntent = 'debuff';
      }
      // Check damage
      else if (spell.damageInflict || spell.damage || spell.spellAttack ||
        (spell.savingThrow && (spell.damageInflict || spell.damage))) {
        spellIntent = 'damage';
      }
      // Utility fallback for non-combat spells
      else if (!spell.damageInflict && !spell.damage && !spell.spellAttack) {
        spellIntent = 'utility';
      }

      const targetingProfile = getSpellTargetingProfile(spell, actualSlotLevel, spellCaster.level || 1);
      spellIntent = targetingProfile.intent;

      return {
        ...state,
        targetingMode: {
          active: true,
          attackType: targetingProfile.type === 'aoe' ? 'spell_aoe' : 'spell',
          characterId: casterId,
          range: Number.isFinite(targetingProfile.range) ? targetingProfile.range / 5 : 9999,
          aoeSize: targetingProfile.size,
          aoeShape: targetingProfile.shape,
          // Enhanced action data for confirmation popup
          actionData: spell,
          actionType: actualSlotLevel === 0 ? 'CAST_CANTRIP' : 'CAST_SPELL',
          actionName: spell.name,
          actionIcon: '✨',
          damageDice: null, // Will be calculated when targeting completes
          damageType: null,
          attackBonus: null,
          spellLevel: actualSlotLevel,
          hudCorner: hudCorner || spellCaster.hudCorner || null,
          hoveredTargetId: null,
          validTargets: [],
          // Spell-specific data
          requiresConcentration: spell.concentration || spell.duration?.[0]?.concentration || false,
          isRitual: spell.ritual || false
        },
        spellCastingState: {
          active: true,
          startedAt: Date.now(),
          casterId: casterId,
          caster: spellCaster,
          spell: spell,
          spellLevel: actualSlotLevel,
          spellIntent: spellIntent,
          hudCorner: hudCorner || spellCaster.hudCorner || null,
          casterStats: null,
          targetingMode: targetingProfile,
          selectedTargets: []
        }
      };
    }

    case 'UPDATE_SPELL_SELECTED_TARGETS':
      // Update the selected targets for multi-target spells
      return {
        ...state,
        spellCastingState: {
          ...state.spellCastingState,
          selectedTargets: action.payload.selectedTargets || []
        }
      };

    case 'CANCEL_SPELL_TARGETING':
      return {
        ...state,
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        spellCastingState: {
          active: false,
          casterId: null,
          caster: null,
          spell: null,
          spellLevel: null,
          casterStats: null,
          targetingMode: null,
          selectedTargets: [],
          aoePreviewPosition: null,
          aoePreviewLocked: false,
          aoeAffectedTargets: []
        }
      };

    case 'SET_AOE_PREVIEW_POSITION':
      return {
        ...state,
        spellCastingState: {
          ...state.spellCastingState,
          aoePreviewPosition: action.payload.position,
          aoePreviewLocked: action.payload.locked || false,
          aoeAffectedTargets: action.payload.affectedTargets || []
        }
      };

    case 'CONFIRM_AOE_PLACEMENT':
      return {
        ...state,
        spellCastingState: {
          ...state.spellCastingState,
          aoeConfirmed: true
        }
      };

    case 'CLEAR_AOE_PREVIEW':
      return {
        ...state,
        spellCastingState: {
          ...state.spellCastingState,
          aoePreviewPosition: null,
          aoePreviewLocked: false,
          aoeAffectedTargets: [],
          aoeConfirmed: false
        }
      };

    case 'TRIGGER_SPELL_ANIMATION':
      // Connect spell animation dispatch to lastSpellCast state for GameBoard to render
      return {
        ...state,
        lastSpellCast: {
          spellName: action.payload.spellName,
          animationConfig: action.payload.animationConfig,
          caster: action.payload.caster,
          targets: action.payload.targets,
          timestamp: Date.now()
        }
      };

    case 'TRIGGER_SPELL_CHARGE':
      // Trigger spell charge animation before the actual spell cast
      return {
        ...state,
        spellCharge: {
          casterPosition: action.payload.casterPosition,
          chargeEffectType: action.payload.chargeEffectType,
          colorConfig: action.payload.colorConfig,
          spellName: action.payload.spellName,
          timestamp: Date.now()
        }
      };

    case 'CLEAR_SPELL_CHARGE':
      return {
        ...state,
        spellCharge: null
      };

    case 'CLEAR_SPELL_ANIMATION':
      return {
        ...state,
        lastSpellCast: null
      };

    // ========================================================================
    // SPELL CASTING EXECUTION (Phase 7)
    // ========================================================================

    case 'CAST_SPELL': {
      // Execute spell cast on target(s)
      const { characterId, spell, spellLevel, targets, targetLocation } = action.payload;
      const resourceSpell = spell.spell || spell;
      const isScriptoriumSpell = resourceSpell._castFromScriptorium === true;
      const isScriptoriumCast = isScriptoriumSpell &&
        (resourceSpell._scriptoriumUsesRemaining || 0) > 0;

      // A Scriptorium spell is a one-use combat preparation, not a temporary
      // addition to the caster's normal spell list.
      if (isScriptoriumSpell && !isScriptoriumCast) return state;

      // Find caster from multiple sources (characters array, playerCharacters Map, turnOrder, enemies)
      let spellCaster = state.characters.find(c => c.id === characterId) ||
        state.turnOrder.find(t => t.id === characterId) ||
        state.enemies.find(e => e.id === characterId);

      // Check playerCharacters Map (used in main game mode)
      if (!spellCaster && state.playerCharacters instanceof Map) {
        spellCaster = state.playerCharacters.get(characterId);
      }

      // Check entityInstances Map
      if (!spellCaster && state.entityInstances instanceof Map) {
        spellCaster = state.entityInstances.get(characterId);
      }

      if (!spellCaster) {
        console.error('[CAST_SPELL] Caster not found:', characterId);
        return state;
      }

      // Calculate spell attack bonus and save DC
      const spellcasting = spellCaster.spellcasting || {};
      const spellAbility = spellcasting.ability || 'intelligence';
      const abilityScore = spellCaster.abilityScores?.[spellAbility]?.base ||
        spellCaster.abilityScores?.[spellAbility] || 10;
      const abilityMod = Math.floor((abilityScore - 10) / 2);
      const profBonus = spellCaster.proficiencyBonus || Math.ceil(1 + (spellCaster.level || 1) / 4);
      const strongholdEmpower = spellCaster.strongholdCombat?.spellEmpowerQueued;
      const spellCasterSheet = state.playerCharacters?.get?.(characterId) || spellCaster;
      const statusSpellAttackBonus = (spellCasterSheet.statusEffects || [])
        .reduce((total, effect) => total + (Number(effect?.modifiers?.spellAttackBonus) || 0), 0);
      const statusSpellSaveBonus = (spellCasterSheet.statusEffects || [])
        .reduce((total, effect) => total + (Number(effect?.modifiers?.spellSaveDCBonus) || 0), 0);
      const spellAttackBonus = abilityMod + profBonus + statusSpellAttackBonus + (strongholdEmpower === 'spell-attack' ? 1 : 0);
      const spellSaveDC = 8 + abilityMod + profBonus + statusSpellSaveBonus + (strongholdEmpower === 'save-dc' ? 1 : 0);

      // Determine spell properties
      const isSpellAttack = spell.spellAttack || spell.attackRoll ||
        spell.entries?.some(e => typeof e === 'string' && e.toLowerCase().includes('spell attack'));
      const isSavingThrowSpell = !!spell.savingThrow;
      const saveType = Array.isArray(spell.savingThrow) ? spell.savingThrow[0] : spell.savingThrow;

      // Get damage info
      const damageType = spell.damageInflict?.[0] || spell.damage?.type || 'force';
      let damageDice = spell.damage?.dice || '1d8';
      if (typeof spell.damage === 'object' && spell.damage?.dice) {
        damageDice = spell.damage.dice;
      }
      if (strongholdEmpower === 'upcast' && typeof damageDice === 'string') {
        damageDice = damageDice.replace(/(\d+)d(\d+)/, (_, count, sides) => `${Number(count) + 1}d${sides}`);
      }

      // Process each target
      let updatedCharacters = [...state.characters];
      let updatedEnemies = [...state.enemies];
      let updatedTurnOrder = [...state.turnOrder];
      let spellResults = [];

      const processTarget = (target) => {
        if (!target) return null;

        const rollStatusBonus = (entity, modifierKey) => {
          const notation = (entity?.statusEffects || [])
            .map(effect => effect?.modifiers?.[modifierKey])
            .find(Boolean);
          const match = notation?.match?.(/1d(\d+)/i);
          return match ? Math.floor(Math.random() * Number(match[1])) + 1 : 0;
        };

        let isHit = false;
        let isCrit = false;
        let isFumble = false;
        let attackRoll = 0;
        let attackTotal = 0;
        let saveRoll = 0;
        let saveMod = 0;
        let saveTotal = 0;
        let savePassed = false;
        let damage = 0;
        let damageRolls = [];

        const targetAC = getEffectiveArmorClass(target, state);

        if (isSpellAttack) {
          // Roll spell attack
          attackRoll = Math.floor(Math.random() * 20) + 1;
          isCrit = attackRoll === 20;
          isFumble = attackRoll === 1;
          attackTotal = attackRoll + spellAttackBonus + rollStatusBonus(spellCasterSheet, 'attackRollBonus');
          isHit = isCrit || (!isFumble && attackTotal >= targetAC);
        } else if (isSavingThrowSpell) {
          // Target rolls save
          saveMod = target.savingThrows?.[saveType]?.modifier || 0;
          saveRoll = Math.floor(Math.random() * 20) + 1;
          const targetSheet = state.playerCharacters?.get?.(target.id) || target;
          saveTotal = saveRoll + saveMod + rollStatusBonus(targetSheet, 'savingThrowBonus');
          savePassed = saveTotal >= spellSaveDC;
          isHit = !savePassed; // Failed save = hit
        } else {
          // Auto-hit spell (like Magic Missile)
          isHit = true;
        }

        // Roll damage if hit
        if (isHit) {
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

            // Half damage on successful save for some spells
            if (isSavingThrowSpell && savePassed && spell.saveHalfDamage) {
              damage = Math.floor(damage / 2);
            }
          }
        }

        return {
          targetId: target.id,
          targetName: target.name || target.role,
          isHit,
          isCrit,
          isFumble,
          attackRoll,
          attackTotal,
          saveRoll,
          saveMod,
          saveTotal,
          savePassed,
          damage,
          damageRolls,
          damageType
        };
      };

      // Process all targets
      (targets || []).forEach(target => {
        const result = processTarget(target);
        if (result) {
          spellResults.push(result);

          // Apply damage
          if (result.isHit && result.damage > 0) {
            const updateHP = (entity) => {
              if (entity.id !== target.id) return entity;
              const currentHp = entity.hp ?? entity.hitPoints?.current ?? 0;
              const maxHp = entity.maxHp ?? entity.hitPoints?.max ?? currentHp;
              const newHp = Math.max(0, currentHp - result.damage);
              return {
                ...entity,
                hp: newHp,
                hitPoints: entity.hitPoints ? {
                  ...entity.hitPoints,
                  current: newHp
                } : undefined
              };
            };

            updatedCharacters = updatedCharacters.map(updateHP);
            updatedEnemies = updatedEnemies.map(updateHP);
            updatedTurnOrder = updatedTurnOrder.map(updateHP);
          }
        }
      });

      // Consume spell slot if not cantrip
      if (spellLevel > 0 && !isScriptoriumCast) {
        const updateSpellSlots = (entity) => {
          if (entity.id !== characterId) return entity;
          if (!entity.spellcasting?.spellSlots) return entity;

          const slots = entity.spellcasting.spellSlots[spellLevel];
          if (!slots) return entity;

          let newSlots;
          if (typeof slots === 'number') {
            newSlots = Math.max(0, slots - 1);
          } else if (slots.current !== undefined) {
            newSlots = { ...slots, current: Math.max(0, slots.current - 1) };
          } else if (slots.remaining !== undefined) {
            newSlots = { ...slots, remaining: Math.max(0, slots.remaining - 1) };
          } else if (slots.used !== undefined) {
            newSlots = { ...slots, used: (slots.used || 0) + 1 };
          } else {
            newSlots = slots;
          }

          return {
            ...entity,
            spellcasting: {
              ...entity.spellcasting,
              spellSlots: {
                ...entity.spellcasting.spellSlots,
                [spellLevel]: newSlots
              }
            }
          };
        };

        updatedCharacters = updatedCharacters.map(updateSpellSlots);
      }

      const clearStrongholdEmpower = entity => {
        if (entity.id !== characterId || !entity.strongholdCombat?.spellEmpowerQueued) return entity;
        return {
          ...entity,
          strongholdCombat: { ...entity.strongholdCombat, spellEmpowerQueued: null }
        };
      };
      const consumeScriptoriumCast = entity => {
        if (!isScriptoriumCast || entity.id !== characterId) return entity;
        const knownSpells = entity.spellcasting?.knownSpells || [];
        const spellId = resourceSpell._scriptoriumSpellId || resourceSpell.id;
        return {
          ...entity,
          spellcasting: {
            ...entity.spellcasting,
            knownSpells: knownSpells.map(knownSpell => knownSpell.id === spellId
              ? { ...knownSpell, _scriptoriumUsesRemaining: 0 }
              : knownSpell)
          }
        };
      };
      updatedCharacters = updatedCharacters.map(clearStrongholdEmpower);
      updatedCharacters = updatedCharacters.map(consumeScriptoriumCast);
      updatedTurnOrder = updatedTurnOrder.map(clearStrongholdEmpower);
      updatedTurnOrder = updatedTurnOrder.map(consumeScriptoriumCast);
      const updatedPlayerCharacters = new Map(state.playerCharacters);
      const playerCaster = updatedPlayerCharacters.get(characterId);
      if (playerCaster) {
        updatedPlayerCharacters.set(
          characterId,
          consumeScriptoriumCast(clearStrongholdEmpower(playerCaster))
        );
      }

      // Build result for popup
      const firstResult = spellResults[0] || {};

      return {
        ...state,
        characters: updatedCharacters,
        playerCharacters: updatedPlayerCharacters,
        enemies: updatedEnemies,
        turnOrder: updatedTurnOrder,
        // Trigger action result popup
        actionResultPopup: {
          actorName: spellCaster.name || spellCaster.role,
          actorToken: spellCaster.portraitPath,
          actionName: spell.name,
          actionIcon: '✨',
          targetName: firstResult.targetName || 'Target',
          targetToken: targets?.[0]?.portraitPath,
          roll: isSpellAttack ? firstResult.attackRoll : undefined,
          modifier: isSpellAttack ? spellAttackBonus : undefined,
          total: isSpellAttack ? firstResult.attackTotal : undefined,
          damage: firstResult.isHit ? firstResult.damage : undefined,
          damageType: damageType,
          success: firstResult.isHit,
          isCrit: firstResult.isCrit,
          isFumble: firstResult.isFumble,
          isSavingThrowSpell,
          saveType,
          saveRoll: firstResult.saveRoll,
          saveMod: firstResult.saveMod,
          saveTotal: firstResult.saveTotal,
          savePassed: firstResult.savePassed,
          saveDC: isSavingThrowSpell ? spellSaveDC : undefined,
          timestamp: Date.now()
        },
        // Add to combat log
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'spell_cast',
            casterName: spellCaster.name,
            spellName: spell.name,
            spellLevel,
            targets: spellResults,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }

    case 'COMPLETE_SPELL_CAST':
      // Clear spell targeting state after cast completes
      return {
        ...state,
        targetingMode: { active: false, attackType: null, characterId: null, range: 0, aoeSize: 0 },
        spellCastingState: {
          active: false,
          casterId: null,
          caster: null,
          spell: null,
          spellLevel: null,
          casterStats: null,
          targetingMode: null
        }
      };

    // ========================================================================
    // CONCENTRATION TRACKING (Phase 4)
    // ========================================================================

    case 'START_CONCENTRATION': {
      const { characterId, spellName, spellId, duration } = action.payload;

      // If character is already concentrating, end the previous concentration
      const existingConcentration = state.concentratingCharacters?.[characterId];
      const activeEffects = existingConcentration
        ? removeConcentrationEffectsForCaster(state.activeEffects, characterId, existingConcentration.spellName)
        : state.activeEffects;

      return {
        ...state,
        activeEffects,
        concentratingCharacters: {
          ...state.concentratingCharacters,
          [characterId]: {
            spellName,
            spellId,
            duration: duration || 'until broken',
            startedRound: state.rightPanel?.round || 1,
            startedTurn: state.currentTurnIndex
          }
        }
      };
    }

    case 'END_CONCENTRATION': {
      const { characterId, reason } = action.payload;
      const concentratingCharacters = { ...state.concentratingCharacters };
      const endedSpell = concentratingCharacters[characterId];
      delete concentratingCharacters[characterId];

      return {
        ...state,
        activeEffects: endedSpell
          ? removeConcentrationEffectsForCaster(state.activeEffects, characterId, endedSpell.spellName)
          : state.activeEffects,
        concentratingCharacters,
        combatLog: endedSpell ? [
          ...state.combatLog,
          {
            type: 'concentration_ended',
            characterId,
            spellName: endedSpell.spellName,
            reason: reason || 'ended',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ] : state.combatLog
      };
    }

    case 'CHECK_CONCENTRATION': {
      // Called when character takes damage - they must make a CON save
      const { characterId, damage, dc } = action.payload;
      const concentration = state.concentratingCharacters?.[characterId];

      if (!concentration) return state;

      // DC is higher of 10 or half damage taken
      const concentrationDC = dc || Math.max(10, Math.floor(damage / 2));

      return {
        ...state,
        pendingConcentrationCheck: {
          characterId,
          spellName: concentration.spellName,
          damage,
          dc: concentrationDC,
          timestamp: Date.now()
        }
      };
    }

    case 'RESOLVE_CONCENTRATION_CHECK': {
      const { characterId, success } = action.payload;

      if (success) {
        // Concentration maintained
        return {
          ...state,
          pendingConcentrationCheck: null
        };
      }

      // Concentration broken
      const concentratingCharacters = { ...state.concentratingCharacters };
      const brokenSpell = concentratingCharacters[characterId];
      delete concentratingCharacters[characterId];

      return {
        ...state,
        activeEffects: brokenSpell
          ? removeConcentrationEffectsForCaster(state.activeEffects, characterId, brokenSpell.spellName)
          : state.activeEffects,
        concentratingCharacters,
        pendingConcentrationCheck: null,
        combatLog: brokenSpell ? [
          ...state.combatLog,
          {
            type: 'concentration_broken',
            characterId,
            spellName: brokenSpell.spellName,
            reason: 'failed save',
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ] : state.combatLog
      };
    }

    // ========================================================================
    // SPELL EFFECT ACTIONS (Phase 7 - Buff/Debuff/Healing System)
    // ========================================================================

    case 'APPLY_BUFF': {
      const { effect, targets, caster } = action.payload;
      const newActiveEffects = Object.fromEntries(
        Object.entries(state.activeEffects || {}).map(([entityId, effects]) => [entityId, [...(effects || [])]])
      );
      let updatedConcentrating = { ...state.concentratingCharacters };

      if (effect.concentration && updatedConcentrating[caster.id]) {
        Object.keys(newActiveEffects).forEach(entityId => {
          newActiveEffects[entityId] = newActiveEffects[entityId].filter(
            existingEffect => !(String(existingEffect.casterId) === String(caster.id) && existingEffect.concentration)
          );
        });
      }

      for (const target of targets) {
        const targetId = target.id || target;
        if (!newActiveEffects[targetId]) {
          newActiveEffects[targetId] = [];
        }
        newActiveEffects[targetId] = [...newActiveEffects[targetId], { ...effect, targetId, appliedAt: Date.now() }];
      }

      if (effect.concentration) {
        updatedConcentrating[caster.id] = {
          spellName: effect.spellName,
          spellId: effect.id,
          casterName: caster.name,
          targetIds: effect.targetIds || targets.map(target => target.id || target),
          durationLabel: effect.durationLabel,
          cancellable: true,
          startedRound: state.rightPanel?.round || 1,
          startedTurn: state.currentTurnIndex
        };
      }

      return {
        ...state,
        activeEffects: newActiveEffects,
        concentratingCharacters: updatedConcentrating,
        actionResultPopup: {
          actorName: caster.name,
          actionName: effect.spellName,
          actionIcon: '✨',
          result: `Applied ${effect.spellName} to ${targets.length} target(s)`,
          isSuccess: true,
          isBuff: true,
          timestamp: Date.now()
        }
      };
    }

    case 'APPLY_DEBUFF': {
      const { effect, targets, caster, saveResults } = action.payload;
      const newActiveEffects = Object.fromEntries(
        Object.entries(state.activeEffects || {}).map(([entityId, effects]) => [entityId, [...(effects || [])]])
      );
      const affectedTargets = [];
      let updatedConcentrating = { ...state.concentratingCharacters };

      if (effect.concentration && updatedConcentrating[caster.id]) {
        Object.keys(newActiveEffects).forEach(entityId => {
          newActiveEffects[entityId] = newActiveEffects[entityId].filter(
            existingEffect => !(String(existingEffect.casterId) === String(caster.id) && existingEffect.concentration)
          );
        });
      }

      for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        const saveResult = saveResults?.[i];
        if (saveResult && saveResult.success) continue;

        const targetId = target.id || target;
        if (!newActiveEffects[targetId]) {
          newActiveEffects[targetId] = [];
        }
        newActiveEffects[targetId] = [...newActiveEffects[targetId], { ...effect, targetId, appliedAt: Date.now() }];
        affectedTargets.push(target);
      }

      if (effect.concentration && affectedTargets.length > 0) {
        updatedConcentrating[caster.id] = {
          spellName: effect.spellName,
          spellId: effect.id,
          casterName: caster.name,
          targetIds: affectedTargets.map(target => target.id || target),
          durationLabel: effect.durationLabel,
          cancellable: true,
          startedRound: state.rightPanel?.round || 1,
          startedTurn: state.currentTurnIndex
        };
      }

      return {
        ...state,
        activeEffects: newActiveEffects,
        concentratingCharacters: updatedConcentrating,
        actionResultPopup: {
          actorName: caster.name,
          actionName: effect.spellName,
          actionIcon: '🔮',
          result: affectedTargets.length > 0 ? `${effect.spellName} affects ${affectedTargets.length} target(s)` : 'All targets saved!',
          isSuccess: affectedTargets.length > 0,
          isDebuff: true,
          timestamp: Date.now()
        }
      };
    }

    case 'APPLY_PERSISTENT_EFFECT': {
      const { effect, targets = [], caster } = action.payload;
      const newActiveEffects = Object.fromEntries(
        Object.entries(state.activeEffects || {}).map(([entityId, effects]) => [entityId, [...(effects || [])]])
      );
      const updatedConcentrating = { ...state.concentratingCharacters };

      if (effect.concentration && updatedConcentrating[caster.id]) {
        Object.keys(newActiveEffects).forEach(entityId => {
          newActiveEffects[entityId] = newActiveEffects[entityId].filter(
            existingEffect => !(String(existingEffect.casterId) === String(caster.id) && existingEffect.concentration)
          );
        });
      }

      targets.forEach(target => {
        const targetId = target.id || target;
        newActiveEffects[targetId] = [
          ...(newActiveEffects[targetId] || []),
          {
            ...effect,
            targetId,
            targetPosition: target.isAreaTarget ? { gridX: target.gridX, gridY: target.gridY } : effect.targetPosition,
            appliedAt: Date.now()
          }
        ];
      });

      if (effect.concentration) {
        updatedConcentrating[caster.id] = {
          spellName: effect.spellName,
          spellId: effect.id,
          casterName: caster.name,
          targetIds: effect.targetIds || targets.map(target => target.id || target),
          durationLabel: effect.durationLabel,
          cancellable: true,
          startedRound: state.rightPanel?.round || 1,
          startedTurn: state.currentTurnIndex
        };
      }

      return { ...state, activeEffects: newActiveEffects, concentratingCharacters: updatedConcentrating };
    }

    case 'CANCEL_ACTIVE_EFFECT': {
      const { effectId, casterId, spellName, reason = 'dismissed' } = action.payload;
      let cancelledEffect = null;
      const nextActiveEffects = {};

      Object.entries(state.activeEffects || {}).forEach(([entityId, effects]) => {
        const remaining = (effects || []).filter(effect => {
          const matchesId = effectId && String(effect.id) === String(effectId);
          const matchesSpell = !effectId && String(effect.casterId) === String(casterId) && effect.spellName === spellName;
          if (matchesId || matchesSpell) cancelledEffect ||= effect;
          return !(matchesId || matchesSpell);
        });
        if (remaining.length > 0) nextActiveEffects[entityId] = remaining;
      });

      if (!cancelledEffect) return state;

      const nextConcentrating = { ...state.concentratingCharacters };
      const concentrationOwner = casterId || cancelledEffect.casterId;
      const concentration = nextConcentrating[concentrationOwner];
      if (concentration && (
        String(concentration.spellId) === String(cancelledEffect.id) ||
        concentration.spellName === cancelledEffect.spellName
      )) {
        delete nextConcentrating[concentrationOwner];
      }

      return {
        ...state,
        activeEffects: nextActiveEffects,
        concentratingCharacters: nextConcentrating,
        combatLog: [
          ...(state.combatLog || []),
          {
            type: 'effect_ended',
            characterId: concentrationOwner,
            spellName: cancelledEffect.spellName,
            reason,
            timestamp: Date.now(),
            round: state.rightPanel?.round || 1
          }
        ]
      };
    }

    case 'EXPIRE_ACTIVE_EFFECTS': {
      const currentRound = action.payload?.currentRound ?? state.rightPanel?.round ?? 1;
      let changed = false;
      const nextActiveEffects = {};
      const expiredConcentrationIds = new Set();

      Object.entries(state.activeEffects || {}).forEach(([entityId, effects]) => {
        const remaining = (effects || []).filter(effect => {
          const expired = effect.expiresRound != null && currentRound > effect.expiresRound;
          if (expired) {
            changed = true;
            if (effect.concentration) expiredConcentrationIds.add(String(effect.id));
          }
          return !expired;
        });
        if (remaining.length > 0) nextActiveEffects[entityId] = remaining;
      });

      if (!changed) return state;
      const nextConcentrating = Object.fromEntries(
        Object.entries(state.concentratingCharacters || {}).filter(([, concentration]) => (
          !expiredConcentrationIds.has(String(concentration.spellId))
        ))
      );
      return { ...state, activeEffects: nextActiveEffects, concentratingCharacters: nextConcentrating };
    }

    case 'APPLY_HEALING': {
      const { caster, targets, spellName, healingRolls } = action.payload;
      let updatedCharacters = [...state.characters];
      let updatedEnemies = [...state.enemies];
      let updatedTurnOrder = [...state.turnOrder];
      let totalHealing = 0;
      let revivedCharacterIds = []; // Track characters healed from 0 HP
      let healingByTarget = {}; // Track healing per target for combat stats

      const healEntity = (entity, healing) => {
        const currentHp = entity.hp ?? entity.hitPoints?.current ?? 0;
        const maxHp = entity.maxHp ?? entity.hitPoints?.max ?? currentHp;
        const newHp = Math.min(maxHp, currentHp + healing);
        totalHealing += (newHp - currentHp);

        // Track if this character was at 0 HP and is being revived
        const wasAtZeroHP = currentHp <= 0;
        if (wasAtZeroHP && newHp > 0) {
          revivedCharacterIds.push(entity.id);
        }

        // Track healing per target for combat stats
        const actualHealing = newHp - currentHp;
        if (actualHealing > 0) {
          healingByTarget[entity.id] = (healingByTarget[entity.id] || 0) + actualHealing;
        }

        // Reset death saves if character was at 0 HP
        const updatedEntity = {
          ...entity,
          hp: newHp,
          hitPoints: entity.hitPoints ? { ...entity.hitPoints, current: newHp } : undefined
        };

        // Reset death saves for revived characters
        if (wasAtZeroHP && newHp > 0) {
          updatedEntity.deathSaves = { successes: 0, failures: 0 };
        }

        return updatedEntity;
      };

      for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        const healing = healingRolls[i] || healingRolls[0] || 0;
        const targetId = target.id || target;

        updatedCharacters = updatedCharacters.map(c => c.id === targetId ? healEntity(c, healing) : c);
        updatedEnemies = updatedEnemies.map(e => e.id === targetId ? healEntity(e, healing) : e);
        updatedTurnOrder = updatedTurnOrder.map(e => e.id === targetId ? healEntity(e, healing) : e);
      }

      // Update playerCharacters Map if any targets are player characters
      let updatedPlayerCharacters = state.playerCharacters;
      if (state.playerCharacters instanceof Map) {
        const pcsToUpdate = new Map(state.playerCharacters);
        let pcUpdated = false;

        for (let i = 0; i < targets.length; i++) {
          const target = targets[i];
          const healing = healingRolls[i] || healingRolls[0] || 0;
          const targetId = target.id || target;

          const existingPC = pcsToUpdate.get(targetId);
          if (existingPC) {
            const currentHp = existingPC.hitPoints?.current ?? existingPC.hp ?? 0;
            const maxHp = existingPC.hitPoints?.max ?? existingPC.maxHp ?? 1;
            const newHp = Math.min(maxHp, currentHp + healing);
            const wasAtZeroHP = currentHp <= 0;

            const updatedPC = {
              ...existingPC,
              hitPoints: {
                ...existingPC.hitPoints,
                current: newHp
              },
              currentHp: newHp,
              updatedAt: Date.now()
            };

            // Reset death saves if was at 0 HP
            if (wasAtZeroHP && newHp > 0) {
              updatedPC.deathSaves = { successes: 0, failures: 0 };
            }

            pcsToUpdate.set(targetId, updatedPC);
            pcUpdated = true;
          }
        }

        if (pcUpdated) {
          updatedPlayerCharacters = pcsToUpdate;
        }
      }

      // Clear pendingDeathSave if any revived character had one pending
      let newPendingDeathSave = state.pendingDeathSave;
      if (newPendingDeathSave && revivedCharacterIds.includes(newPendingDeathSave.characterId)) {
        newPendingDeathSave = null;
      }

      // Update gauntlet combat stats for victory screen
      let updatedGauntletState = state.gauntletState;
      if (state.gauntletState?.combatStats?.characters) {
        const combatStats = state.gauntletState.combatStats;
        const updatedCharStats = { ...combatStats.characters };

        // Track healing done by caster
        const casterId = caster?.id;
        if (casterId && updatedCharStats[casterId]) {
          updatedCharStats[casterId] = {
            ...updatedCharStats[casterId],
            healingDone: (updatedCharStats[casterId].healingDone || 0) + totalHealing,
            alliesRevived: (updatedCharStats[casterId].alliesRevived || 0) + revivedCharacterIds.length
          };
        }

        // Track healing received by each target
        for (const [targetId, healing] of Object.entries(healingByTarget)) {
          if (updatedCharStats[targetId]) {
            updatedCharStats[targetId] = {
              ...updatedCharStats[targetId],
              healingReceived: (updatedCharStats[targetId].healingReceived || 0) + healing
            };
          }
        }

        updatedGauntletState = {
          ...state.gauntletState,
          combatStats: {
            ...combatStats,
            characters: updatedCharStats
          }
        };
      }

      return {
        ...state,
        gauntletState: updatedGauntletState,
        characters: updatedCharacters,
        enemies: updatedEnemies,
        turnOrder: updatedTurnOrder,
        playerCharacters: updatedPlayerCharacters,
        pendingDeathSave: newPendingDeathSave,
        actionResultPopup: {
          actorName: caster.name,
          actionName: spellName,
          actionIcon: '💚',
          result: `Healed for ${totalHealing} HP`,
          healing: totalHealing,
          isSuccess: true,
          isHealing: true,
          timestamp: Date.now()
        }
      };
    }

    case 'REMOVE_EFFECT': {
      const { entityId, effectId } = action.payload;
      const newActiveEffects = { ...state.activeEffects };

      if (newActiveEffects[entityId]) {
        const removedEffect = newActiveEffects[entityId].find(e => e.id === effectId);
        newActiveEffects[entityId] = newActiveEffects[entityId].filter(e => e.id !== effectId);

        let updatedConcentrating = { ...state.concentratingCharacters };
        if (removedEffect?.concentration && removedEffect?.casterId) {
          delete updatedConcentrating[removedEffect.casterId];
        }

        return { ...state, activeEffects: newActiveEffects, concentratingCharacters: updatedConcentrating };
      }
      return state;
    }

    case 'CAST_UTILITY_SPELL': {
      const { caster, spell } = action.payload;
      return {
        ...state,
        actionResultPopup: {
          actorName: caster.name,
          actionName: spell.name,
          actionIcon: '✨',
          result: `Cast ${spell.name}`,
          isSuccess: true,
          isUtility: true,
          timestamp: Date.now()
        }
      };
    }

    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
