import { useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext';

/**
 * Hook to orchestrate AI turns in normal combat mode
 * Monitors the combat state and triggers AI execution when it's an enemy's turn
 */
export const useAIOrchestrator = () => {
    const { state, dispatch } = useGame();

    // Track execution state to prevent double-firing
    const isExecutingRef = useRef(false);
    const executingEnemyIdRef = useRef(null);
    const stateRef = useRef(state);
    // Prevent concurrent legendary-action/reaction handling
    const isHandlingLegendaryRef = useRef(false);
    const isHandlingReactionRef = useRef(false);

    // Keep state ref updated
    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    useEffect(() => {
        // 1. Basic checks: Combat must be active, AI enabled, and turn order valid
        if (state.combatState !== 'active') return;
        if (state.settings.enableEnemyAI === false) return;
        if (!state.turnOrder || state.turnOrder.length === 0) return;
        if (state.currentTurnIndex === undefined || state.currentTurnIndex === -1) return;

        // 2. Identify current combatant
        const currentCombatant = state.turnOrder[state.currentTurnIndex];
        if (!currentCombatant) return;

        // 3. Check if it is an Enemy (not a Player)
        // In normal mode, enemies might be in state.enemies or just loose in turnOrder
        // We check isPlayer flag primarily
        if (currentCombatant.isPlayer) {
            // It's a player turn, ensure locks are cleared
            isExecutingRef.current = false;
            executingEnemyIdRef.current = null;
            return;
        }

        // 4. Execution Lock Check
        // If we are already executing for THIS enemy, do nothing
        // UNLESS we are responding to a GM choice from the suggestion popup
        const isRespondingToPopup =
            state.pendingMonsterAction?.enemyId === currentCombatant.id ||
            state.resumeAITurnFlag?.enemyId === currentCombatant.id;

        if (isExecutingRef.current && executingEnemyIdRef.current === currentCombatant.id && !isRespondingToPopup) {
            return;
        }

        // 5. Start Execution
        const executeTurn = async () => {
            // Find the full enemy object to ensure we have latest data (HP, etc)
            const enemy = state.enemies.find(e => e.id === currentCombatant.id) || currentCombatant;

            // Check if enemy is alive/valid
            const hp = enemy.hp ?? enemy.currentHP ?? enemy.hitPoints?.current ?? 0;
            if (hp <= 0) {
                setTimeout(() => dispatch({ type: 'ADVANCE_TURN' }), 1000);
                return;
            }

            // Check if we should suggest actions instead of executing
            const isGm = state.networkState?.role === 'gamemaster' || !state.networkState;
            const suggestActions = state.settings?.suggestMonsterActions;

            if (suggestActions && isGm && !isRespondingToPopup && !state.monsterSuggestionState?.active) {
                // Set lock so we don't spam generation
                isExecutingRef.current = true;
                executingEnemyIdRef.current = enemy.id;

                try {
                    const { default: NewAIController } = await import('../systems/ai/NewAIController');
                    const aiController = new NewAIController({}); // Empty context is fine, it uses state inside
                    const suggestions = await aiController.generateActionSuggestions(enemy, stateRef.current);

                    dispatch({
                        type: 'SHOW_MONSTER_SUGGESTION',
                        payload: { enemyId: enemy.id, suggestions }
                    });
                } catch (err) {
                    console.error("[AI Orchestrator] Error generating suggestions:", err);
                    // Fallback to normal execution if generation fails
                    isExecutingRef.current = false;
                }
                return; // PAUSE execution here! The popup will dispatch further actions.
            }

            // Set locks (if not already set by suggestion flow)
            isExecutingRef.current = true;
            executingEnemyIdRef.current = enemy.id;

            try {
                // Dynamic import to avoid circular dependencies
                const { executeNewAITurn, NewAIController } = await import('../systems/ai/NewAIController');

                // Execute the turn (pass suggested action if the GM clicked Execute)
                await executeNewAITurn(enemy, stateRef.current, dispatch, state.pendingMonsterAction?.suggestion);

                // After an AI (or any) turn ends, give legendary monsters a chance to act.
                // We check immediately (before ADVANCE_TURN) so the action fires between turns.
                if (!isHandlingLegendaryRef.current) {
                    isHandlingLegendaryRef.current = true;
                    try {
                        const currentState = stateRef.current;
                        const legendaryMonsters = (currentState.enemies || []).filter(e =>
                            e.id !== enemy.id &&                          // not the entity that just acted
                            (e.legendaryActions?.length > 0 || e.template?.legendaryActions?.length > 0) &&
                            (e.legendaryActionPointsRemaining ?? 0) > 0 &&
                            (e.hp ?? e.hitPoints?.current ?? 0) > 0
                        );
                        for (const legendaryMonster of legendaryMonsters) {
                            const controller = new NewAIController(stateRef.current, dispatch);
                            await controller.executeLegendaryAction(legendaryMonster, stateRef.current);
                        }
                    } catch (legendaryErr) {
                        console.warn('[AI Orchestrator] Legendary action error (non-fatal):', legendaryErr);
                    } finally {
                        isHandlingLegendaryRef.current = false;
                    }
                }

                // Wait a moment for final animations/popups then advance
                setTimeout(() => {
                    // Clear interaction state before advancing
                    if (isRespondingToPopup) {
                        dispatch({ type: 'CLEAR_PENDING_MONSTER_ACTION' });
                    }
                    dispatch({ type: 'ADVANCE_TURN' });
                    // We don't clear locks here locally because the state change (currentTurnIndex)
                    // will trigger the effect again, and the "isPlayer" or "different enemy" check will clear them.
                    // But to be safe against re-renders on the SAME turn index before advance completes:
                    // We keep the lock ON until the turn index actually changes.
                }, 1000);

            } catch (error) {
                console.error('[AI Orchestrator] Error executing AI turn:', error);
                // Fallback: advance turn so game doesn't hang
                setTimeout(() => {
                    dispatch({ type: 'ADVANCE_TURN' });
                }, 2000);
            }
        };

        // Delay slightly to allow UI to settle/previous turn to fully end
        const timer = setTimeout(executeTurn, 500);

        return () => clearTimeout(timer);

    }, [
        state.combatState,
        state.currentTurnIndex,
        // We intentionally exclude state.turnOrder deep changes to avoid re-triggering mid-turn
        // but we need it if the ORDER array itself is replaced
        state.turnOrder,
        state.settings.enableEnemyAI,
        state.settings.suggestMonsterActions,
        state.pendingMonsterAction,
        state.resumeAITurnFlag,
        dispatch
    ]);

    // ── Reaction handler ──────────────────────────────────────────────────────
    // Fires whenever a player attack deals damage and provides attacker info.
    // Gives monsters a chance to respond with Parry, Hellish Rebuke, Counterspell, etc.
    useEffect(() => {
        if (!state.pendingReactionCheck) return;
        if (state.combatState !== 'active') return;
        if (isHandlingReactionRef.current) return;

        const handleReactions = async () => {
            isHandlingReactionRef.current = true;
            try {
                const { NewAIController } = await import('../systems/ai/NewAIController');
                const controller = new NewAIController(stateRef.current, dispatch);
                await controller.checkAndExecuteMonsterReactions(
                    stateRef.current.pendingReactionCheck,
                    stateRef.current
                );
            } catch (err) {
                console.warn('[AI Orchestrator] Reaction check error (non-fatal):', err);
            } finally {
                dispatch({ type: 'CLEAR_REACTION_CHECK' });
                isHandlingReactionRef.current = false;
            }
        };

        handleReactions();
    }, [state.pendingReactionCheck, state.combatState, dispatch]);

    // ── Monster concentration auto-resolve ───────────────────────────────────
    // When a monster caster takes damage while concentrating, auto-roll their CON save
    // instead of surfacing a player UI dialog.
    useEffect(() => {
        if (!state.pendingConcentrationCheck) return;
        if (state.combatState !== 'active') return;

        const { characterId, spellName, dc } = state.pendingConcentrationCheck;

        // Only auto-handle monsters; players get the normal UI flow
        const isMonster = !!(stateRef.current.enemies?.find(e => e.id === characterId));
        if (!isMonster) return;

        const monster = stateRef.current.enemies.find(e => e.id === characterId);
        if (!monster) return;

        // Roll CON save
        const conScore = monster.abilities?.con || monster.abilityScores?.con?.score || 10;
        const conMod = Math.floor((conScore - 10) / 2);
        const profBonus = monster.proficiencyBonus ?? 2;
        // Check if monster has CON save proficiency (common for spellcasters)
        const hasSaveProf = monster.savingThrows?.con !== undefined || monster.saves?.con !== undefined;
        const totalBonus = conMod + (hasSaveProf ? profBonus : 0);
        const roll = Math.floor(Math.random() * 20) + 1;
        const total = roll + totalBonus;
        const success = total >= dc;

        console.log(`[AI Concentration] ${monster.name} CON save: ${roll}+${totalBonus}=${total} vs DC ${dc} → ${success ? 'MAINTAINED' : 'BROKEN'}`);

        dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: {
                sender: 'System',
                content: success
                    ? `🔮 **${monster.name}** maintains concentration on **${spellName}** (CON save: ${total} vs DC ${dc})`
                    : `💥 **${monster.name}** loses concentration on **${spellName}**! (CON save: ${total} vs DC ${dc})`,
                type: 'combat',
                timestamp: Date.now()
            }
        });

        if (!success) {
            dispatch({
                type: 'SHOW_ACTION_RESULT_POPUP',
                payload: {
                    text: `${monster.name} loses concentration on ${spellName}!`,
                    position: monster.position,
                    type: 'concentration_break'
                }
            });
        }

        dispatch({
            type: 'RESOLVE_CONCENTRATION_CHECK',
            payload: { characterId, success }
        });

    }, [state.pendingConcentrationCheck, state.combatState, dispatch]);
};
