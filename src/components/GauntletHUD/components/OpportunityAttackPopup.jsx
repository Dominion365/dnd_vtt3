import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../../context/GameContext';
import { WeaponSystem } from '../../../systems/WeaponSystem';
import './OpportunityAttackPopup.css';

const OpportunityAttackPopup = () => {
    const { state, dispatch } = useGame();
    const pendingOA = state.pendingOpportunityAttack;

    // Instantiate WeaponSystem
    const weaponSystem = useMemo(() => new WeaponSystem(state, dispatch), [state, dispatch]);

    // Helper to find HUD corner for a character
    const getHudCorner = (characterId) => {
        if (!characterId) return null;

        // Check gauntletHudSettings first (most direct mapping)
        if (state.gauntletHudSettings) {
            for (const [corner, settings] of Object.entries(state.gauntletHudSettings)) {
                if (settings.assignedCharacterId === characterId) return corner;
            }
        }

        // Check playerCharacters map
        if (state.playerCharacters instanceof Map && state.playerCharacters.has(characterId)) {
            const pc = state.playerCharacters.get(characterId);
            if (pc.hudCorner) return pc.hudCorner;
        }

        // Fallback: Default to bottomLeft for testing if not found (or return null)
        return 'bottomLeft';
    };

    const context = useMemo(() => {
        if (!pendingOA) return null;

        const { interrupter, moveActor } = pendingOA;

        // Determine mode: Warning (Player moving) vs Reaction (Player attacking)
        // Check if moveActor is a player
        const moveActorIsPlayer = moveActor.isPlayer || (state.playerCharacters instanceof Map && state.playerCharacters.has(moveActor.id));
        const interrupterIsPlayer = interrupter.isPlayer || (state.playerCharacters instanceof Map && state.playerCharacters.has(interrupter.id));

        if (moveActorIsPlayer) {
            return {
                mode: 'WARNING',
                player: moveActor,
                opponent: interrupter,
                corner: getHudCorner(moveActor.id),
                title: '⚠️ Leaving Reach!',
                description: 'Movement will provoke an attack!',
                confirmLabel: 'Confirm Move',
                confirmClass: 'warning',
                cancelLabel: 'Cancel'
            };
        } else if (interrupterIsPlayer) {
            return {
                mode: 'REACTION',
                player: interrupter,
                opponent: moveActor,
                corner: getHudCorner(interrupter.id),
                title: '⚔️ Opportunity!',
                description: `${moveActor.name} is leaving your reach!`,
                confirmLabel: 'Attack!',
                confirmClass: 'confirm',
                cancelLabel: 'Pass'
            };
        }

        // Fallback (AI vs AI? Should not show popup)
        return null;

    }, [pendingOA, state.playerCharacters, state.gauntletHudSettings]);

    useEffect(() => {
        if (!pendingOA || context?.mode !== 'WARNING') return;
        const movingCharacter = state.playerCharacters?.get?.(context.player.id) || context.player;
        if (!movingCharacter?.strongholdCombat?.ignoreOpportunityAttacks) return;

        dispatch({ type: 'CONFIRM_MOVEMENT_WITH_OA', payload: pendingOA });
        dispatch({
            type: 'CLEAR_STRONGHOLD_COMBAT_FLAG',
            payload: { characterId: movingCharacter.id, flag: 'ignoreOpportunityAttacks' }
        });
        dispatch({ type: 'RESOLVE_OPPORTUNITY_ATTACK' });
    }, [pendingOA, context, state.playerCharacters, dispatch]);

    if (!pendingOA || !context) return null;

    const { mode, player, opponent, corner, title, description, confirmLabel, confirmClass, cancelLabel } = context;

    const handleConfirm = async () => {
        if (mode === 'WARNING') {
            // Player confirms the move despite the attack
            // The monster (opponent) gets to make an opportunity attack against the player
            
            // 1. Find a melee weapon/action for the monster (opponent)
            const actions = opponent.actions || opponent.action || [];
            // Prefer melee weapon attacks
            let attackAction = actions.find(a =>
                (a.type === 'melee' || a.actionType === 'melee' || a.name?.toLowerCase().includes('claw') || 
                 a.name?.toLowerCase().includes('bite') || a.name?.toLowerCase().includes('slam') ||
                 a.name?.toLowerCase().includes('sword') || a.name?.toLowerCase().includes('attack')) &&
                !a.name?.toLowerCase().includes('multiattack')
            );

            // Fallback: just use first action or create unarmed strike
            if (!attackAction) {
                // Calculate STR modifier for unarmed strike
                const strScore = opponent.abilities?.str ?? opponent.abilityScores?.strength?.score ?? 
                                 opponent.stats?.strength?.score ?? opponent.str ?? 10;
                const strMod = Math.floor((strScore - 10) / 2);
                const profBonus = opponent.proficiencyBonus ?? 2;
                
                attackAction = actions[0] || { 
                    name: 'Unarmed Strike', 
                    type: 'melee', 
                    damage: `1d4+${strMod}`,
                    toHit: strMod + profBonus,
                    damageType: 'bludgeoning',
                    entries: [
                        `{@atk mw} {@hit ${strMod + profBonus}} to hit, reach 5 ft., one target. {@h}${1 + strMod} bludgeoning damage.`
                    ]
                };
            }

            console.log('[OpportunityAttack] Monster executing attack with:', attackAction);

            // 2. Mark the monster's reaction as used for this round
            dispatch({ type: 'USE_REACTION_FOR_OA', payload: { entityId: opponent.id } });

            // 3. Execute the monster's attack via WeaponSystem
            if (weaponSystem && attackAction) {
                // Ensure state is updated in system
                weaponSystem.updateGameState(state);
                await weaponSystem.executeAttack(opponent, attackAction, player, {
                    isOpportunityAttack: true
                });
            }

            // 4. Move the player to their destination
            dispatch({ type: 'CONFIRM_MOVEMENT_WITH_OA', payload: pendingOA });
        } else {
            // Player chooses to React -> Execute Attack Logic

            // 1. Find a melee weapon/action
            const actions = player.actions || [];
            // Prefer melee weapon attacks
            let attackAction = actions.find(a =>
                (a.type === 'melee' || a.actionType === 'melee') &&
                !a.name?.toLowerCase().includes('multiattack')
            );

            // Fallback: look for "Attack" action or just first action
            if (!attackAction) {
                // Calculate STR modifier for unarmed strike
                const strScore = player.abilities?.str ?? player.abilityScores?.strength?.score ?? 
                                 player.stats?.strength?.score ?? player.str ?? 10;
                const strMod = Math.floor((strScore - 10) / 2);
                const profBonus = player.proficiencyBonus ?? 2;
                
                attackAction = actions[0] || { 
                    name: 'Unarmed Strike', 
                    type: 'melee', 
                    damage: `1+${strMod}`,  // Calculate actual modifier
                    toHit: strMod + profBonus,
                    damageType: 'bludgeoning',
                    entries: [
                        `{@atk mw} {@hit ${strMod + profBonus}} to hit, reach 5 ft., one target. {@h}${1 + strMod} bludgeoning damage.`
                    ]
                };
            }

            console.log('[OpportunityAttack] Executing attack with:', attackAction);

            // 2. Mark the player's reaction as used for this round
            dispatch({ type: 'USE_REACTION_FOR_OA', payload: { entityId: player.id } });

            // 3. Execute the attack via WeaponSystem
            if (weaponSystem && attackAction) {
                // Ensure state is updated in system
                weaponSystem.updateGameState(state);
                await weaponSystem.executeAttack(player, attackAction, opponent, {
                    isOpportunityAttack: true
                });
            }

            // 4. Resolve the OA state (resume movement)
            dispatch({ type: 'PERFORM_OPPORTUNITY_ATTACK', payload: pendingOA });
        }
    };

    const handleCancel = () => {
        if (mode === 'WARNING') {
            // Player cancels the move
            dispatch({ type: 'CANCEL_PENDING_MOVEMENT' });
            dispatch({ type: 'RESOLVE_OPPORTUNITY_ATTACK' }); // Clear popup
        } else {
            // Player declines reaction
            dispatch({ type: 'DECLINE_OPPORTUNITY_ATTACK', payload: pendingOA });
        }
    };

    // Style Calculation
    const isRotated = corner === 'topLeft' || corner === 'topRight';
    const positionClass = corner.includes('top') ? 'position-bottom' : 'position-top'; // Note: Inverted logic? 
    // ActionConfirmationPopup: "position-top = HUD is at bottom, popup appears above it"
    // So if corner is 'bottomLeft', we want 'position-top'. Correct.
    // If corner is 'topLeft', we want 'position-bottom'.

    // Actually, check logic:
    // corner.includes('top') -> 'topLeft' -> 'position-bottom'
    // corner.includes('bottom') -> 'bottomLeft' -> 'position-top'
    const verticalClass = corner.includes('top') ? 'position-bottom' : 'position-top';
    const horizontalClass = corner.includes('Left') ? 'align-left' : 'align-right';

    const popupClasses = [
        'opportunity-attack-popup',
        verticalClass,
        horizontalClass,
        isRotated ? 'rotated' : '',
        mode === 'WARNING' ? 'warning-mode' : 'reaction-mode'
    ].filter(Boolean).join(' ');

    return createPortal(
        <div className={popupClasses}>
            <div className="oa-content-wrapper">
                <div className="oa-header-row">
                    <img
                        src={opponent.identifier?.tokenImage || opponent.tokenPath || '/assets/tokens/default.png'}
                        alt={opponent.name}
                        className="oa-opponent-token"
                    />
                    <div className="oa-title-block">
                        <span className="oa-title-text">{title}</span>
                        <span className="oa-subtitle-text">vs {opponent.name}</span>
                    </div>
                </div>

                <div className="oa-body">
                    {description}
                </div>

                <div className="oa-buttons-row">
                    <button className={`oa-btn ${confirmClass}`} onClick={handleConfirm}>
                        {confirmLabel}
                    </button>
                    <button className="oa-btn cancel" onClick={handleCancel}>
                        {cancelLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default OpportunityAttackPopup;
