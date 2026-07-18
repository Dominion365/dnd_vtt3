/**
 * Combat Core Reducer - Basic combat flow and entity management
 * Handles: character selection, movement, combat start/end, turn management, health updates
 */

import { checkGauntletGoal } from '../../../../components/Gauntlet/GauntletLogic';
import { applyDamageModifiers, isConditionImmune } from '../../../../systems/WeaponSystem';
import { calculateEffectiveSpeed } from '../../../../utils/encumbranceUtils';

/**
 * Helper: Check if a token position is within a building entry zone
 * @param {number} gridX - Token grid X position
 * @param {number} gridY - Token grid Y position
 * @param {Object} zone - Building entry zone with shape and bounds
 * @returns {boolean} True if token is in zone
 */
const checkTokenInZone = (gridX, gridY, zone) => {
  if (!zone || !zone.shape) return false;

  if (zone.shape === 'rectangle') {
    const minX = Math.min(zone.startX, zone.endX);
    const maxX = Math.max(zone.startX, zone.endX);
    const minY = Math.min(zone.startY, zone.endY);
    const maxY = Math.max(zone.startY, zone.endY);

    return gridX >= minX && gridX <= maxX && gridY >= minY && gridY <= maxY;
  }

  // TODO: Add polygon support
  return false;
};

export const combatCoreReducer = (state, action) => {
  switch (action.type) {
    case 'SELECT_CHARACTER':
      return { ...state, selectedChar: action.payload };

    case 'HIGHLIGHT_ENTITY':
      return { ...state, highlightedEntity: action.payload };

    case 'MOVE_CHARACTER': {
      // Support both payload.characterId (direct) and selectedChar (fallback)
      const moveTargetId = action.payload.characterId || state.selectedChar?.id;

      // Find the character to move from characters, enemies, or selectedChar
      let charToMove = state.characters.find(c => c.id === moveTargetId) ||
        state.enemies.find(e => e.id === moveTargetId) ||
        state.selectedChar;

      if (!charToMove) {
        return state;
      }

      // Calculate squares moved (Manhattan distance or use payload if provided)
      const oldX = charToMove.gridX ?? 0;
      const oldY = charToMove.gridY ?? 0;
      const newX = action.payload.gridX;
      const newY = action.payload.gridY;
      const squaresMoved = action.payload.squaresMoved ??
        (Math.abs(newX - oldX) + Math.abs(newY - oldY));

      const movedChar = {
        ...charToMove,
        gridX: newX,
        gridY: newY
      };

      const isAnimating = state.settings?.npcAnimationStyle && !charToMove.isPlayer && (oldX !== newX || oldY !== newY);
      const animationStyle = state.settings?.npcAnimationStyle || 'slide';

      if (isAnimating) {
        movedChar.movementAnimation = {
          fromX: oldX,
          fromY: oldY,
          toX: newX,
          toY: newY,
          startTime: Date.now(),
          duration: animationStyle === 'teleport' ? 600 : 500, // Ms
          style: animationStyle
        };
      }

      // Update gauntlet combat stats for victory screen (if player character)
      let updatedGauntletState = state.gauntletState;
      if (squaresMoved > 0 && state.gauntletState?.combatStats?.characters?.[moveTargetId]) {
        const combatStats = state.gauntletState.combatStats;
        const charStats = combatStats.characters[moveTargetId];
        updatedGauntletState = {
          ...state.gauntletState,
          combatStats: {
            ...combatStats,
            characters: {
              ...combatStats.characters,
              [moveTargetId]: {
                ...charStats,
                squaresMoved: (charStats.squaresMoved || 0) + squaresMoved
              }
            }
          }
        };
      }

      // ========== BUILDING ENTRY ZONE DETECTION ==========
      // Detect if character entered or exited building entry zones
      const buildingEntryZones = state.mapZones?.buildingEntryZones || [];
      let updatedActiveMorphedRegions = { ...state.activeMorphedRegions };
      let zoneChanged = false;

      if (buildingEntryZones.length > 0 && movedChar.isPlayer) {
        // Import detection utilities (already available in buildingEntryDetection.js)
        // For each zone, check if token is now inside
        buildingEntryZones.forEach(zone => {
          const isInZone = checkTokenInZone(newX, newY, zone);
          const wasInZone = checkTokenInZone(oldX, oldY, zone);
          const zoneId = zone._id;

          // Token entered zone
          if (isInZone && !wasInZone) {
            console.log(`[Building Entry] ${movedChar.name} entered ${zone.name || 'building'}`);

            // Activate morph region for this zone
            updatedActiveMorphedRegions[zoneId] = {
              mapUrl: zone.targetMap,
              regionBounds: zone.morphRegion,
              activeTokenIds: [movedChar.id],
              opacity: 0.0, // Start fade at 0
              isTransitioning: true
            };
            zoneChanged = true;
          }
          // Token exited zone
          else if (!isInZone && wasInZone) {
            console.log(`[Building Entry] ${movedChar.name} exited ${zone.name || 'building'}`);

            // Remove token from active zone
            if (updatedActiveMorphedRegions[zoneId]) {
              const otherTokens = updatedActiveMorphedRegions[zoneId].activeTokenIds.filter(
                id => id !== movedChar.id
              );

              if (otherTokens.length === 0) {
                // No more tokens in zone - start fade out
                updatedActiveMorphedRegions[zoneId] = {
                  ...updatedActiveMorphedRegions[zoneId],
                  activeTokenIds: [],
                  isTransitioning: true,
                  isFadingOut: true
                };
              } else {
                // Other tokens still in zone
                updatedActiveMorphedRegions[zoneId] = {
                  ...updatedActiveMorphedRegions[zoneId],
                  activeTokenIds: otherTokens
                };
              }
              zoneChanged = true;
            }
          }
          // Token still in zone (update token list if needed)
          else if (isInZone && wasInZone) {
            if (updatedActiveMorphedRegions[zoneId]) {
              const tokenIds = updatedActiveMorphedRegions[zoneId].activeTokenIds;
              if (!tokenIds.includes(movedChar.id)) {
                updatedActiveMorphedRegions[zoneId] = {
                  ...updatedActiveMorphedRegions[zoneId],
                  activeTokenIds: [...tokenIds, movedChar.id]
                };
                zoneChanged = true;
              }
            }
          }
        });
      }
      // ========== END BUILDING ENTRY ZONE DETECTION ==========

      // Update the character in whichever array it belongs to (compare by ID)
      return {
        ...state,
        gauntletState: updatedGauntletState,
        characters: state.characters.map(char =>
          char.id === charToMove.id
            ? movedChar
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === charToMove.id
            ? movedChar
            : enemy
        ),
        selectedChar: state.selectedChar?.id === charToMove.id ? movedChar : state.selectedChar,
        // Update morphed regions if zones changed
        activeMorphedRegions: zoneChanged ? updatedActiveMorphedRegions : state.activeMorphedRegions
      };
    }

    case 'SET_TOKEN_ROTATION': {
      const { entityId, rotation } = action.payload;
      const updateRotation = (entity) =>
        entity.id === entityId ? { ...entity, rotation } : entity;

      return {
        ...state,
        characters: state.characters.map(updateRotation),
        enemies: state.enemies.map(updateRotation),
        // Update selectedChar if it's the target
        selectedChar: state.selectedChar?.id === entityId
          ? { ...state.selectedChar, rotation }
          : state.selectedChar,
        // Update turnOrder if entity is there
        turnOrder: state.turnOrder.map(updateRotation)
      };
    }

    case 'START_COMBAT':
      const initialTurnOrder = action.payload?.turnOrder || [];
      return {
        ...state,
        combatState: initialTurnOrder.length > 0 ? 'active' : 'rolling_initiative',
        turnOrder: initialTurnOrder,
        currentTurnIndex: 0,
        // Sync right panel state
        rightPanel: {
          ...state.rightPanel,
          combatActive: true,
          round: 1,
          currentTurn: 0,
          combatants: initialTurnOrder
        }
      };

    case 'END_COMBAT':
      return {
        ...state,
        combatState: 'inactive',
        turnOrder: [],
        currentTurnIndex: -1,
        // Sync right panel state
        rightPanel: {
          ...state.rightPanel,
          combatActive: false,
          currentTurn: 0,
          round: 1,
          combatants: [] // Clear combatants when combat ends
        }
      };

    case 'SET_TURN_ORDER': {
      // Set initiative order from initiative rolls
      const firstEntity = action.payload[0];
      // Use effective speed accounting for encumbrance
      const firstSpeedEntity = state.playerCharacters?.get?.(firstEntity?.id) || firstEntity;
      const firstSpeedBonus = (firstSpeedEntity?.statusEffects || [])
        .reduce((total, effect) => total + (Number(effect?.modifiers?.speedBonus) || 0), 0);
      const firstMovementMax = (calculateEffectiveSpeed(firstEntity) || 30) + firstSpeedBonus;

      return {
        ...state,
        turnOrder: action.payload,
        combatState: 'active',
        currentTurnIndex: 0,
        // Initialize turn state for the first combatant
        turnState: {
          characterId: firstEntity?.id,
          actionUsed: false,
          bonusActionUsed: false,
          reactionUsed: false,
          movementUsed: 0,
          movementMax: firstMovementMax,
          freeObjectInteraction: false,
          leveledSpellCastThisTurn: false
        }
      };
    }

    case 'REORDER_TURN_ORDER':
      // Reorder turn order via touch drag-and-drop
      return {
        ...state,
        turnOrder: action.payload.newTurnOrder,
        currentTurnIndex: action.payload.newCurrentTurnIndex
      };

    case 'SET_CURRENT_TURN': {
      // Set the current turn to a specific combatant
      const { characterId, turnIndex } = action.payload;
      const targetIndex = turnIndex !== undefined
        ? turnIndex
        : state.turnOrder.findIndex(t => t.id === characterId);

      // Find and auto-select the character if it's a player
      const targetEntity = state.turnOrder[targetIndex];
      const autoSelectChar = targetEntity?.isPlayer ? targetEntity : state.selectedChar;
      // Use effective speed accounting for encumbrance
      const targetSpeedEntity = state.playerCharacters?.get?.(targetEntity?.id) || targetEntity;
      const targetSpeedBonus = (targetSpeedEntity?.statusEffects || [])
        .reduce((total, effect) => total + (Number(effect?.modifiers?.speedBonus) || 0), 0);
      const targetMovementMax = (calculateEffectiveSpeed(targetEntity) || 30) + targetSpeedBonus;

      return {
        ...state,
        currentTurnIndex: targetIndex >= 0 ? targetIndex : 0,
        actionsTakenThisTurn: 0,
        bonusMovementSquares: 0,
        bonusMovementSquaresUsedThisTurn: 0,
        selectedChar: autoSelectChar,
        // Reset turn state for this combatant
        turnState: {
          characterId: targetEntity?.id,
          actionUsed: false,
          bonusActionUsed: false,
          reactionUsed: false,
          movementUsed: 0,
          movementMax: targetMovementMax,
          freeObjectInteraction: false,
          leveledSpellCastThisTurn: false
        }
      };
    }

    case 'SHOW_TURN_NOTIFICATION':
      // Show a turn notification popup
      return {
        ...state,
        turnNotification: {
          visible: true,
          characterId: action.payload.characterId,
          characterName: action.payload.characterName,
          isPlayer: action.payload.isPlayer,
          timestamp: Date.now()
        }
      };

    case 'HIDE_TURN_NOTIFICATION':
      return {
        ...state,
        turnNotification: {
          ...state.turnNotification,
          visible: false
        }
      };

    case 'ADVANCE_TURN': {
      const currentEntity = state.turnOrder[state.currentTurnIndex];
      const nextIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
      let nextEntity = state.turnOrder[nextIndex];
      const pendingStrongholdRevive = nextEntity?.pendingStrongholdRevive;
      if (pendingStrongholdRevive) {
        const maxHp = nextEntity.maxHp ?? nextEntity.hitPoints?.max ?? 1;
        const revivedHp = Math.max(1, Math.ceil(maxHp * pendingStrongholdRevive.hpPercent));
        nextEntity = {
          ...nextEntity,
          hp: revivedHp,
          hitPoints: nextEntity.hitPoints ? { ...nextEntity.hitPoints, current: revivedHp } : undefined,
          deathSaves: { successes: 0, failures: 0 },
          pendingStrongholdRevive: null
        };
      }

      // Auto-select player characters when their turn starts
      const selectedChar = nextEntity?.isPlayer ? nextEntity : state.selectedChar;

      // Calculate movement max for the next entity, accounting for encumbrance
      const nextSpeedEntity = state.playerCharacters?.get?.(nextEntity?.id) || nextEntity;
      const nextSpeedBonus = (nextSpeedEntity?.statusEffects || [])
        .reduce((total, effect) => total + (Number(effect?.modifiers?.speedBonus) || 0), 0);
      const movementMax = (calculateEffectiveSpeed(nextEntity) || 30) + nextSpeedBonus;

      // Check if the next entity is a dying player character who needs to make a death save
      // Death saves are made at the START of the dying creature's turn
      let pendingDeathSave = pendingStrongholdRevive ? null : state.pendingDeathSave;
      if (nextEntity?.isPlayer) {
        const entityHp = nextEntity.hp ?? nextEntity.hitPoints?.current ?? 1;
        const deathSaves = nextEntity.deathSaves || { successes: 0, failures: 0 };
        const isDying = entityHp <= 0 && deathSaves.failures < 3 && deathSaves.successes < 3;

        if (isDying) {
          pendingDeathSave = {
            characterId: nextEntity.id,
            timestamp: Date.now()
          };
        }
      }

      // Check if we've completed a full round (back to first combatant)
      const isNewRound = nextIndex === 0;
      const currentRound = state.rightPanel?.round || 1;
      const newRound = isNewRound ? currentRound + 1 : currentRound;

      // === START-OF-TURN REGENERATION ===
      // Process regeneration for the NEXT entity (whose turn is starting)
      let regenerationHealing = null;
      if (nextEntity && !nextEntity.isPlayer) {
        // Check for Regeneration trait
        const traits = nextEntity.template?.trait || nextEntity.traits || nextEntity.trait || [];
        const regenerationTrait = traits.find(t => {
          const name = (t.name || t).toString().toLowerCase();
          return name.includes('regeneration');
        });

        if (regenerationTrait) {
          // Parse regeneration amount from trait description
          // Common formats: "Regeneration 10" or "The troll regains 10 hit points at the start of its turn"
          const traitText = (regenerationTrait.entries || []).join(' ') || (regenerationTrait.name || '');
          const regenMatch = traitText.match(/regains?\s+(\d+)\s+hit\s*points?/i) ||
            traitText.match(/regeneration\s+(\d+)/i);
          const regenAmount = regenMatch ? parseInt(regenMatch[1]) : 10;

          // Check if regeneration is blocked (e.g., by fire or acid damage)
          // For now, check if creature took fire/acid damage this round
          const blockingDamage = state.lastDamageModification?.damageType?.toLowerCase();
          const isBlocked = blockingDamage === 'fire' || blockingDamage === 'acid';

          // Check current HP - regeneration doesn't work at 0 HP for most creatures
          const currentHp = nextEntity.hp ?? nextEntity.hitPoints?.current ?? 0;
          const maxHp = nextEntity.maxHp ?? nextEntity.hitPoints?.max ?? 1;

          if (currentHp > 0 && currentHp < maxHp && !isBlocked) {
            const newHp = Math.min(maxHp, currentHp + regenAmount);
            const actualHealing = newHp - currentHp;

            regenerationHealing = {
              entityId: nextEntity.id,
              entityName: nextEntity.name,
              amount: actualHealing,
              newHp: newHp
            };

            console.log(`[Regeneration] ${nextEntity.name} regenerates ${actualHealing} HP (${currentHp} -> ${newHp})`);
          } else if (isBlocked) {
            console.log(`[Regeneration] ${nextEntity.name}'s regeneration is blocked by ${blockingDamage} damage!`);
          }
        }
      }

      // === END-OF-TURN CONDITION SAVES ===
      // Process end-of-turn saving throws for conditions on the CURRENT entity (whose turn is ending)
      // Conditions like paralyzed (from Chilling Gaze), frightened (from Frightful Presence), etc.
      let endOfTurnSaves = [];
      let updatedCharacters = [...state.characters];
      let updatedEnemies = [...state.enemies];
      let updatedTurnOrder = [...state.turnOrder];

      if (pendingStrongholdRevive) {
        const applyRevive = entity => entity.id === nextEntity.id ? nextEntity : entity;
        updatedCharacters = updatedCharacters.map(applyRevive);
        updatedTurnOrder = updatedTurnOrder.map(applyRevive);
      }

      if (currentEntity) {
        const entityConditions = currentEntity.conditions || [];
        const activeConditions = state.activeConditions?.[currentEntity.id] || [];

        // Check each active condition for end-of-turn save opportunity
        for (const conditionData of activeConditions) {
          // Conditions that allow end-of-turn saves: paralyzed, frightened, charmed, restrained
          const savableConditions = ['paralyzed', 'frightened', 'charmed', 'restrained', 'stunned'];

          if (savableConditions.includes(conditionData.condition) && conditionData.saveDC && conditionData.saveAbility) {
            // Roll the save
            const saveRoll = Math.floor(Math.random() * 20) + 1; // 1d20

            // Get save modifier (simplified - just use ability score)
            let saveMod = 0;
            const abilities = currentEntity.abilityScores || currentEntity.abilities || {};
            const abilityMap = { str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intelligence', wis: 'wisdom', cha: 'charisma' };
            const fullAbility = abilityMap[conditionData.saveAbility] || conditionData.saveAbility;

            let abilityScore = abilities[conditionData.saveAbility] || abilities[fullAbility] || 10;
            if (typeof abilityScore === 'object') abilityScore = abilityScore.score || abilityScore.value || 10;
            saveMod = Math.floor((abilityScore - 10) / 2);

            // Check for save proficiency
            if (currentEntity.savingThrows?.[conditionData.saveAbility]?.modifier !== undefined) {
              saveMod = currentEntity.savingThrows[conditionData.saveAbility].modifier;
            }

            const saveTotal = saveRoll + saveMod;
            const saved = saveTotal >= conditionData.saveDC;

            endOfTurnSaves.push({
              entityId: currentEntity.id,
              entityName: currentEntity.name,
              condition: conditionData.condition,
              saveRoll,
              saveMod,
              saveTotal,
              saveDC: conditionData.saveDC,
              saved,
              source: conditionData.source
            });
          }
        }

        // Remove conditions that were saved against
        const savedConditions = endOfTurnSaves.filter(s => s.saved).map(s => s.condition);
        if (savedConditions.length > 0) {
          const updateEntityConditions = (entity) => {
            if (entity.id !== currentEntity.id) return entity;
            const newConditions = (entity.conditions || []).filter(c => !savedConditions.includes(c));
            return { ...entity, conditions: newConditions };
          };

          updatedCharacters = updatedCharacters.map(updateEntityConditions);
          updatedEnemies = updatedEnemies.map(updateEntityConditions);
          updatedTurnOrder = updatedTurnOrder.map(updateEntityConditions);
        }
      }

      // Process effect duration expirations
      let updatedActiveEffects = { ...state.activeEffects };
      let expiredEffects = [];
      let updatedConcentrating = { ...state.concentratingCharacters };

      // Check each entity's effects for expiration
      Object.keys(updatedActiveEffects).forEach(entityId => {
        const entityEffects = updatedActiveEffects[entityId] || [];
        const remainingEffects = [];

        entityEffects.forEach(effect => {
          // Check if effect has expired based on duration
          let expired = false;

          if (effect.expiresAtRound !== undefined && effect.expiresAtTurn !== undefined) {
            // Precise turn-based expiration
            if (newRound > effect.expiresAtRound ||
              (newRound === effect.expiresAtRound && nextIndex >= effect.expiresAtTurn)) {
              expired = true;
            }
          } else if (effect.durationRounds !== undefined) {
            // Round-based duration
            const roundsElapsed = newRound - (effect.appliedRound || currentRound);
            if (roundsElapsed >= effect.durationRounds) {
              expired = true;
            }
          }

          if (expired) {
            expiredEffects.push({ entityId, effect });

            // Clear concentration if this was a concentration effect
            if (effect.concentration && effect.casterId) {
              delete updatedConcentrating[effect.casterId];
            }
          } else {
            remainingEffects.push(effect);
          }
        });

        if (remainingEffects.length > 0) {
          updatedActiveEffects[entityId] = remainingEffects;
        } else {
          delete updatedActiveEffects[entityId];
        }
      });

      // Log expired effects to combat log
      const effectExpirationLogs = expiredEffects.map(({ entityId, effect }) => ({
        type: 'effect_expired',
        entityId,
        effectName: effect.spellName,
        timestamp: Date.now(),
        round: newRound
      }));

      // Update activeConditions - remove saved conditions
      let updatedActiveConditions = { ...state.activeConditions };
      if (currentEntity && endOfTurnSaves.length > 0) {
        const savedConditions = endOfTurnSaves.filter(s => s.saved).map(s => s.condition);
        const currentConditions = updatedActiveConditions[currentEntity.id] || [];
        updatedActiveConditions[currentEntity.id] = currentConditions.filter(
          c => !savedConditions.includes(c.condition)
        );
      }

      // Apply regeneration healing
      if (regenerationHealing) {
        const updateRegenHp = (entity) => {
          if (entity.id !== regenerationHealing.entityId) return entity;
          return {
            ...entity,
            hp: regenerationHealing.newHp,
            hitPoints: entity.hitPoints ? {
              ...entity.hitPoints,
              current: regenerationHealing.newHp
            } : undefined
          };
        };

        updatedCharacters = updatedCharacters.map(updateRegenHp);
        updatedEnemies = updatedEnemies.map(updateRegenHp);
        updatedTurnOrder = updatedTurnOrder.map(updateRegenHp);
      }

      // Create end-of-turn save logs
      const endOfTurnSaveLogs = endOfTurnSaves.map(save => ({
        type: 'condition_save',
        entityId: save.entityId,
        entityName: save.entityName,
        condition: save.condition,
        saveRoll: save.saveRoll,
        saveMod: save.saveMod,
        saveTotal: save.saveTotal,
        saveDC: save.saveDC,
        saved: save.saved,
        source: save.source,
        timestamp: Date.now(),
        round: newRound
      }));

      // Create regeneration log
      const regenerationLogs = regenerationHealing ? [{
        type: 'regeneration',
        entityId: regenerationHealing.entityId,
        entityName: regenerationHealing.entityName,
        amount: regenerationHealing.amount,
        newHp: regenerationHealing.newHp,
        timestamp: Date.now(),
        round: newRound
      }] : [];

      // Reset legendary action points for the entity whose turn is STARTING
      // (D&D 5e: legendary point pool resets at the start of the legendary monster's own turn)
      const updatedEnemiesWithLegendary = updatedEnemies.map(e => {
        if (e.id === nextEntity?.id && e.legendaryActions?.length > 0) {
          return { ...e, legendaryActionPointsRemaining: 3 };
        }
        return e;
      });
      const updatedTurnOrderWithLegendary = updatedTurnOrder.map(e => {
        if (e.id === nextEntity?.id && e.legendaryActions?.length > 0) {
          return { ...e, legendaryActionPointsRemaining: 3 };
        }
        return e;
      });

      return {
        ...state,
        combatState: 'active', // Ensure combat is active when advancing turns
        currentTurnIndex: nextIndex,
        actionsTakenThisTurn: 0,
        bonusMovementSquares: 0,
        bonusMovementSquaresUsedThisTurn: 0,
        selectedChar,
        characters: updatedCharacters,
        enemies: updatedEnemiesWithLegendary,
        turnOrder: updatedTurnOrderWithLegendary,
        activeEffects: updatedActiveEffects,
        activeConditions: updatedActiveConditions,
        concentratingCharacters: updatedConcentrating,
        pendingDeathSave, // Trigger death save popup if dying character's turn
        // Clear any pending reaction check when a new turn starts
        pendingReactionCheck: null,
        // Reset all reactions at the start of a new round
        usedReactionsThisRound: isNewRound ? {} : state.usedReactionsThisRound,
        rightPanel: {
          ...state.rightPanel,
          combatActive: true,
          currentTurn: nextIndex,
          round: newRound
        },
        combatLog: [
          ...(state.combatLog || []),
          ...effectExpirationLogs,
          ...endOfTurnSaveLogs,
          ...regenerationLogs
        ],
        // Reset turn state for the new turn (action economy)
        turnState: {
          characterId: nextEntity?.id,
          actionUsed: false,
          bonusActionUsed: false,
          reactionUsed: false,
          movementUsed: 0,
          movementMax: movementMax,
          freeObjectInteraction: false,
          leveledSpellCastThisTurn: false
        }
      };
    }

    case 'END_AI_TURN':
      // Handle end of AI turn - the turn advancement is handled by the calling code
      // This action is dispatched by NewAIController after completing AI actions
      return {
        ...state,
        // Mark that AI has finished its turn - can be used by TutorialFightManager to trigger ADVANCE_TURN
        lastAITurnEnded: {
          enemyId: action.payload?.enemyId,
          timestamp: Date.now()
        }
      };

    case 'INCREMENT_ACTIONS':
      return {
        ...state,
        actionsTakenThisTurn: state.actionsTakenThisTurn + 1
      };

    case 'UPDATE_HEALTH':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.charId
            ? { ...char, hp: Math.max(0, Math.min(char.maxHp, action.payload.hp)) }
            : char
        ),
        enemies: state.enemies.map(enemy =>
          enemy.id === action.payload.charId
            ? { ...enemy, hp: Math.max(0, Math.min(enemy.maxHp, action.payload.hp)) }
            : enemy
        )
      };

    case 'SET_PENDING_DEATH_SAVE': {
      // Trigger death save popup for a character at 0 HP
      const { characterId } = action.payload;
      return {
        ...state,
        pendingDeathSave: {
          characterId,
          timestamp: Date.now()
        }
      };
    }

    case 'CLEAR_PENDING_DEATH_SAVE':
      return {
        ...state,
        pendingDeathSave: null
      };

    case 'UPDATE_HP': {
      // Apply damage resistances/immunities if damage type is provided
      let effectiveDamage = action.payload.damage || 0;
      let damageModified = false;
      let damageModType = null;

      // Find the target to check for resistances and get current HP
      const targetForResist = state.characters.find(c => c.id === action.payload.entityId) ||
        state.enemies.find(e => e.id === action.payload.entityId) ||
        state.turnOrder.find(t => t.id === action.payload.entityId);

      if (targetForResist && action.payload.damageType && effectiveDamage > 0) {
        const damageResult = applyDamageModifiers(targetForResist, effectiveDamage, action.payload.damageType);
        if (damageResult.isImmune) {
          effectiveDamage = 0;
          damageModified = true;
          damageModType = 'immune';
        } else if (damageResult.isVulnerable) {
          effectiveDamage = damageResult.finalDamage;
          damageModified = true;
          damageModType = 'vulnerable';
        } else if (damageResult.isResisted) {
          effectiveDamage = damageResult.finalDamage;
          damageModified = true;
          damageModType = 'resisted';
        }
      }

      // ALWAYS recalculate newHp from the CURRENT state HP when damage is provided
      // This prevents stale HP values from causing overflow bugs
      let newHpValue = action.payload.newHp;
      if (targetForResist && effectiveDamage > 0) {
        // Get the most up-to-date HP from state
        const currentHp = targetForResist.hp ?? targetForResist.hitPoints?.current ?? 0;
        // Ensure we don't go below 0 or apply damage to already dead targets incorrectly
        newHpValue = Math.max(0, currentHp - effectiveDamage);
      } else if (damageModified && targetForResist) {
        // Damage was modified (immune/resist/vulnerable) - recalculate
        const currentHp = targetForResist.hp ?? targetForResist.hitPoints?.current ?? 0;
        newHpValue = Math.max(0, currentHp - effectiveDamage);
      }

      // Safety check: if newHpValue is NaN or undefined, don't update
      if (newHpValue === undefined || isNaN(newHpValue)) {
        console.warn(`[UPDATE_HP] Invalid newHp value for ${action.payload.entityId}:`, newHpValue);
        return state;
      }

      const targetIsPlayer = Boolean(
        targetForResist?.isPlayer ||
        targetForResist?.type === 'PC' ||
        state.playerCharacters?.has?.(action.payload.entityId)
      );
      const lastOathTriggers = Boolean(
        targetIsPlayer &&
        targetForResist?.strongholdCombat?.lastOathEligible &&
        !state.gauntletState?.strongholdLastOathUsed &&
        (targetForResist.hp ?? targetForResist.hitPoints?.current ?? 0) > 0 &&
        newHpValue <= 0
      );
      if (lastOathTriggers) newHpValue = 1;

      const sanctum = targetForResist?.strongholdCombat?.sanctum;
      const sanctumUses = state.gauntletState?.strongholdSanctumRevivesUsed || 0;
      const sanctumRevivedIds = state.gauntletState?.strongholdSanctumRevivedIds || [];
      const scheduleSanctumRevive = Boolean(
        !lastOathTriggers &&
        targetIsPlayer &&
        sanctum?.revives > sanctumUses &&
        !sanctumRevivedIds.includes(action.payload.entityId) &&
        (targetForResist.hp ?? targetForResist.hitPoints?.current ?? 0) > 0 &&
        newHpValue <= 0
      );
      const reviveHpPercent = sanctumUses === 0
        ? sanctum?.reviveHpPercent
        : (sanctum?.secondReviveHpPercent || sanctum?.reviveHpPercent);

      // Goal Check: Damage Ally
      let gauntletStateUpdateHP = lastOathTriggers
        ? { ...state.gauntletState, strongholdLastOathUsed: true }
        : state.gauntletState;
      if (scheduleSanctumRevive) {
        gauntletStateUpdateHP = {
          ...gauntletStateUpdateHP,
          strongholdSanctumRevivesUsed: sanctumUses + 1,
          strongholdSanctumRevivedIds: [...sanctumRevivedIds, action.payload.entityId]
        };
      }
      if (state.gauntletModeActive && newHpValue <= 0) {
        const killer = state.turnOrder[state.currentTurnIndex];
        if (killer && killer.isPlayer) {
          const goal = state.gauntletState.goals[killer.id];
          if (goal && !goal.completed) {
            const check = checkGauntletGoal(goal, { type: 'kill' }, goal.progress);
            if (check.completed || check.progress !== goal.progress) {
              gauntletStateUpdateHP = {
                ...gauntletStateUpdateHP,
                goals: {
                  ...gauntletStateUpdateHP.goals,
                  [killer.id]: { ...goal, progress: check.progress, completed: check.completed }
                }
              };
            }
          }
        }
      }

      // Helper to update HP on entity (handles both hp and hitPoints formats)
      const updateEntityHp = (entity, newHp) => {
        if (entity.id !== action.payload.entityId) return entity;
        const maxHp = entity.maxHp ?? entity.hitPoints?.max ?? 100;
        const clampedHp = Math.max(0, Math.min(maxHp, newHp));
        return {
          ...entity,
          hp: clampedHp,
          pendingStrongholdRevive: scheduleSanctumRevive
            ? { hpPercent: reviveHpPercent, source: 'Sanctum of Shared Fate' }
            : entity.pendingStrongholdRevive,
          hitPoints: entity.hitPoints ? {
            ...entity.hitPoints,
            current: clampedHp
          } : undefined
        };
      };

      // Check if this is a player character dropping to 0 HP (triggers death save)
      const targetEntity = state.characters.find(c => c.id === action.payload.entityId) ||
        state.turnOrder.find(t => t.id === action.payload.entityId);
      const isPlayerDroppingTo0 = targetIsPlayer && newHpValue <= 0;
      const currentHp = targetEntity?.hp ?? targetEntity?.hitPoints?.current ?? 1;
      const wasAbove0 = currentHp > 0;

      // Check if a concentrating character is taking damage (triggers concentration check)
      const concentrationData = state.concentratingCharacters?.[action.payload.entityId];
      const damageTaken = currentHp - Math.max(0, action.payload.newHp);
      let pendingConcentrationCheck = state.pendingConcentrationCheck;

      if (concentrationData && damageTaken > 0) {
        const concentrationDC = Math.max(10, Math.floor(damageTaken / 2));
        pendingConcentrationCheck = {
          characterId: action.payload.entityId,
          spellName: concentrationData.spellName,
          damage: damageTaken,
          dc: concentrationDC,
          timestamp: Date.now()
        };
      }

      return {
        ...state,
        characters: state.characters.map(char => updateEntityHp(char, newHpValue)),
        enemies: state.enemies.map(enemy => updateEntityHp(enemy, newHpValue)),
        // Also update turnOrder if entity is there (gauntlet mode keeps entities in turnOrder)
        turnOrder: state.turnOrder.map(entity => updateEntityHp(entity, newHpValue)),
        gauntletState: gauntletStateUpdateHP,
        // Sync rightPanel combatants to ensure UI updates immediately
        rightPanel: {
          ...state.rightPanel,
          combatants: state.rightPanel?.combatants?.map(c =>
            c.id === action.payload.entityId ? { ...c, hp: Math.max(0, newHpValue) } : c
          ) || []
        },
        // Set pending death save if player drops to 0 HP from above 0
        pendingDeathSave: (isPlayerDroppingTo0 && wasAbove0) ? {
          characterId: action.payload.entityId,
          timestamp: Date.now()
        } : state.pendingDeathSave,
        // Set pending concentration check if concentrating character took damage
        pendingConcentrationCheck,
        // Store damage modification info for UI feedback
        lastDamageModification: damageModified ? {
          entityId: action.payload.entityId,
          originalDamage: action.payload.damage,
          effectiveDamage: effectiveDamage,
          type: damageModType,
          damageType: action.payload.damageType,
          timestamp: Date.now()
        } : state.lastDamageModification,
        // Trigger monster reaction check when damage is dealt by a player with attacker info
        // Monsters may react with Parry, Counterspell, Hellish Rebuke, etc.
        pendingReactionCheck: (effectiveDamage > 0 && action.payload.attackerId)
          ? {
              attackerId: action.payload.attackerId,
              targetId: action.payload.entityId,
              damageDealt: effectiveDamage,
              damageType: action.payload.damageType || 'unknown',
              isSpellAttack: action.payload.isSpellAttack || false,
              spellName: action.payload.spellName || null,
              timestamp: Date.now()
            }
          : state.pendingReactionCheck
      };
    }

    case 'COMBAT_LOG':
      return state;

    case 'ENTITY_DEFEATED':
      return state;

    case 'UPDATE_STAMINA':
      return {
        ...state,
        characters: state.characters.map(char =>
          char.id === action.payload.charId
            ? { ...char, sp: Math.max(0, Math.min(char.maxSp, action.payload.sp)) }
            : char
        )
      };

    case 'UPDATE_INITIATIVE': {
      // Update initiative for a combatant and re-sort turn order
      const { entityId, initiative } = action.payload;

      // Update in turnOrder and re-sort
      const updatedTurnOrder = state.turnOrder.map(entity =>
        entity.id === entityId ? { ...entity, initiative } : entity
      ).sort((a, b) => b.initiative - a.initiative);

      // Find where the current turn entity moved to in the new order
      const currentEntity = state.turnOrder[state.currentTurnIndex];
      const newCurrentTurnIndex = currentEntity
        ? updatedTurnOrder.findIndex(e => e.id === currentEntity.id)
        : 0;

      // Update in rightPanel combatants
      const updatedCombatants = (state.rightPanel?.combatants || []).map(c =>
        c.id === entityId ? { ...c, initiative } : c
      ).sort((a, b) => b.initiative - a.initiative);

      return {
        ...state,
        turnOrder: updatedTurnOrder,
        currentTurnIndex: newCurrentTurnIndex >= 0 ? newCurrentTurnIndex : 0,
        rightPanel: {
          ...state.rightPanel,
          combatants: updatedCombatants,
          currentTurn: newCurrentTurnIndex >= 0 ? newCurrentTurnIndex : 0
        }
      };
    }

    case 'DM_KILL': {
      // DM Kill Switch - instantly set HP to 0 for any token (player, enemy, or other)
      const targetId = action.payload.entityId;
      console.log('[DM Kill Switch] Killing entity:', targetId);

      // Helper to set HP to 0 on entity
      const killEntity = (entity) => {
        if (entity.id !== targetId) return entity;
        return {
          ...entity,
          hp: 0,
          hitPoints: entity.hitPoints ? {
            ...entity.hitPoints,
            current: 0
          } : undefined
        };
      };

      return {
        ...state,
        characters: state.characters.map(killEntity),
        enemies: state.enemies.map(killEntity),
        // Also update turnOrder if entity is there
        turnOrder: state.turnOrder.map(killEntity),
        // Update selectedChar if it's the killed entity
        selectedChar: state.selectedChar?.id === targetId
          ? { ...state.selectedChar, hp: 0, hitPoints: state.selectedChar.hitPoints ? { ...state.selectedChar.hitPoints, current: 0 } : undefined }
          : state.selectedChar
      };
    }

    case 'TRIGGER_OPPORTUNITY_ATTACK': {
      console.log('[CombatReducer] Triggering Opportunity Attack:', action.payload);
      return {
        ...state,
        pendingOpportunityAttack: action.payload
      };
    }

    case 'USE_REACTION_FOR_OA': {
      // Mark an entity as having used their reaction this round (for opportunity attacks)
      const entityId = action.payload.entityId;
      console.log('[CombatReducer] Marking reaction used for OA:', entityId);
      return {
        ...state,
        usedReactionsThisRound: {
          ...(state.usedReactionsThisRound || {}),
          [entityId]: true
        }
      };
    }

    case 'USE_MONSTER_REACTION': {
      // Mark a monster as having used its reaction this round (Parry, Counterspell, Hellish Rebuke, etc.)
      const { entityId: reactionEntityId } = action.payload;
      return {
        ...state,
        usedReactionsThisRound: {
          ...(state.usedReactionsThisRound || {}),
          [reactionEntityId]: true
        }
      };
    }

    case 'USE_LEGENDARY_ACTION_POINTS': {
      // Decrement a monster's legendary action point pool
      const { monsterId, pointsSpent } = action.payload;
      const updateLegendaryPoints = (entity) => {
        if (entity.id !== monsterId) return entity;
        const current = entity.legendaryActionPointsRemaining ?? 3;
        return { ...entity, legendaryActionPointsRemaining: Math.max(0, current - pointsSpent) };
      };
      return {
        ...state,
        enemies: state.enemies.map(updateLegendaryPoints),
        turnOrder: state.turnOrder.map(updateLegendaryPoints)
      };
    }

    case 'SET_PENDING_REACTION_CHECK': {
      // Fired after an attack lands so monsters can react (Parry, Counterspell, Hellish Rebuke)
      return {
        ...state,
        pendingReactionCheck: action.payload
      };
    }

    case 'CLEAR_REACTION_CHECK': {
      return {
        ...state,
        pendingReactionCheck: null
      };
    }

    case 'RESOLVE_OPPORTUNITY_ATTACK': {
      // Clear the pending OA
      return {
        ...state,
        pendingOpportunityAttack: null
      };
    }

    case 'CONFIRM_MOVEMENT_WITH_OA': {
      const oaData = action.payload; // pendingOpportunityAttack data

      // Guard: If no payload or malformed data, return current state
      if (!oaData || typeof oaData !== 'object') {
        console.warn('[CombatReducer] CONFIRM_MOVEMENT_WITH_OA called without valid payload');
        return {
          ...state,
          pendingOpportunityAttack: null
        };
      }

      const { moveActor, path } = oaData;

      // Guard: If no path data, return current state
      if (!path || !Array.isArray(path) || path.length === 0) {
        console.warn('[CombatReducer] CONFIRM_MOVEMENT_WITH_OA called without valid path');
        return {
          ...state,
          pendingOpportunityAttack: null
        };
      }

      // Guard: If no moveActor, return current state
      if (!moveActor || !moveActor.id) {
        console.warn('[CombatReducer] CONFIRM_MOVEMENT_WITH_OA called without valid moveActor');
        return {
          ...state,
          pendingOpportunityAttack: null
        };
      }

      // Determine destination from the path (last element)
      // path is array of {gridX, gridY} (or x,y normalized)
      const destination = path[path.length - 1];

      // 1. Move the character (Reuse logic sort of, or just update)
      // We need to update characters, enemies, selectedChar

      const newX = destination.gridX ?? destination.x;
      const newY = destination.gridY ?? destination.y;

      // TODO: Log the attack here
      console.log(`[OA Resolved] ${moveActor.name} moves to (${newX}, ${newY}) provoking attack!`);

      const updatePos = (entity) => {
        if (entity.id !== moveActor.id) return entity;
        return { ...entity, gridX: newX, gridY: newY };
      };

      return {
        ...state,
        characters: state.characters.map(updatePos),
        enemies: state.enemies.map(updatePos),
        turnOrder: state.turnOrder.map(updatePos),
        selectedChar: state.selectedChar?.id === moveActor.id
          ? { ...state.selectedChar, gridX: newX, gridY: newY }
          : state.selectedChar,
        pendingOpportunityAttack: null,

        // Add log
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [
            ...(state.rightPanel?.chatLogs || []),
            {
              sender: 'System',
              content: `⚔️ Opportunity Attack! ${oaData.interrupter.name} attacks ${moveActor.name}!`,
              type: 'combat',
              timestamp: Date.now()
            }
          ]
        }
      };
    }

    case 'PERFORM_OPPORTUNITY_ATTACK': {
      const oaData = action.payload;
      const { moveActor, path } = oaData;

      // Determine destination
      const destination = path ? path[path.length - 1] : { gridX: moveActor.gridX, gridY: moveActor.gridY };
      const newX = destination.gridX ?? destination.x;
      const newY = destination.gridY ?? destination.y;

      // Apply movement to the actor
      const updatePos = (entity) => {
        if (entity.id !== moveActor.id) return entity;
        return { ...entity, gridX: newX, gridY: newY };
      };

      return {
        ...state,
        characters: state.characters.map(updatePos),
        enemies: state.enemies.map(updatePos),
        turnOrder: state.turnOrder.map(updatePos),
        selectedChar: state.selectedChar?.id === moveActor.id
          ? { ...state.selectedChar, gridX: newX, gridY: newY }
          : state.selectedChar,
        pendingOpportunityAttack: null,
        rightPanel: {
          ...state.rightPanel,
          chatLogs: [
            ...(state.rightPanel?.chatLogs || []),
            {
              sender: oaData.interrupter.name,
              content: `takes an Opportunity Attack against ${oaData.moveActor.name}!`,
              type: 'combat',
              timestamp: Date.now()
            }
          ]
        }
      };
    }

    case 'DECLINE_OPPORTUNITY_ATTACK': {
      const oaData = action.payload;
      const { moveActor, path } = oaData;

      // Determine destination
      const destination = path ? path[path.length - 1] : { gridX: moveActor.gridX, gridY: moveActor.gridY };
      const newX = destination.gridX ?? destination.x;
      const newY = destination.gridY ?? destination.y;

      const updatePos = (entity) => {
        if (entity.id !== moveActor.id) return entity;
        return { ...entity, gridX: newX, gridY: newY };
      };

      return {
        ...state,
        characters: state.characters.map(updatePos),
        enemies: state.enemies.map(updatePos),
        turnOrder: state.turnOrder.map(updatePos),
        selectedChar: state.selectedChar?.id === moveActor.id
          ? { ...state.selectedChar, gridX: newX, gridY: newY }
          : state.selectedChar,
        pendingOpportunityAttack: null
      };
    }

    // ========================================================================
    // MONSTER SPELL SLOT TRACKING (Phase 4)
    // ========================================================================

    case 'USE_MONSTER_SPELL_SLOT': {
      // Decrement a monster's spell slot when they cast a spell
      const { monsterId, level } = action.payload;

      // Helper to update monster's spell slots
      const updateMonsterSpellSlots = (entity) => {
        if (entity.id !== monsterId) return entity;

        // Initialize currentSpellSlots from template if not present
        let currentSlots = entity.currentSpellSlots;
        if (!currentSlots) {
          currentSlots = {};
          // Parse spell slots from spellcasting property
          const spellcasting = entity.template?.spellcasting || entity.spellcasting;
          if (spellcasting && Array.isArray(spellcasting)) {
            for (const entry of spellcasting) {
              if (entry.spells) {
                for (const [lvl, data] of Object.entries(entry.spells)) {
                  const slotLevel = parseInt(lvl);
                  if (slotLevel > 0 && data.slots) {
                    currentSlots[slotLevel] = data.slots;
                  }
                }
              }
            }
          }
        }

        // Decrement the slot for this level
        const newSlots = { ...currentSlots };
        if (newSlots[level] !== undefined && newSlots[level] > 0) {
          newSlots[level] = newSlots[level] - 1;
        }

        return {
          ...entity,
          currentSpellSlots: newSlots
        };
      };

      return {
        ...state,
        enemies: state.enemies.map(updateMonsterSpellSlots),
        turnOrder: state.turnOrder.map(updateMonsterSpellSlots)
      };
    }

    case 'INIT_MONSTER_SPELL_SLOTS': {
      // Initialize spell slots for a monster when combat starts or monster spawns
      const { monsterId, spellSlots } = action.payload;

      const initMonsterSlots = (entity) => {
        if (entity.id !== monsterId) return entity;
        return {
          ...entity,
          currentSpellSlots: { ...spellSlots }
        };
      };

      return {
        ...state,
        enemies: state.enemies.map(initMonsterSlots),
        turnOrder: state.turnOrder.map(initMonsterSlots)
      };
    }

    case 'RESTORE_MONSTER_SPELL_SLOTS': {
      // Restore all spell slots for a monster (e.g., after long rest)
      const { monsterId } = action.payload;

      const restoreMonsterSlots = (entity) => {
        if (entity.id !== monsterId) return entity;

        // Recalculate from template
        const spellSlots = {};
        const spellcasting = entity.template?.spellcasting || entity.spellcasting;
        if (spellcasting && Array.isArray(spellcasting)) {
          for (const entry of spellcasting) {
            if (entry.spells) {
              for (const [lvl, data] of Object.entries(entry.spells)) {
                const slotLevel = parseInt(lvl);
                if (slotLevel > 0 && data.slots) {
                  spellSlots[slotLevel] = data.slots;
                }
              }
            }
          }
        }

        return {
          ...entity,
          currentSpellSlots: spellSlots
        };
      };

      return {
        ...state,
        enemies: state.enemies.map(restoreMonsterSlots),
        turnOrder: state.turnOrder.map(restoreMonsterSlots)
      };
    }

    default:
      return null; // Return null to indicate this reducer didn't handle the action
  }
};
