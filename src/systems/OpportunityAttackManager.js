/**
 * OpportunityAttackManager.js
 * Handles detection of Opportunity Attacks (Attacks of Opportunity)
 * Triggered when a combatant moves OUT of a hostile creature's reach.
 */

export class OpportunityAttackManager {
    /**
     * Check if a movement path provokes opportunity attacks
     * @param {Object} movingActor - The entity moving
     * @param {Array} path - Array of {gridX, gridY} steps (including start, excluding end sometimes?) 
     *                       Usually path includes start at index 0 and destination at index length-1
     * @param {Array} allCombatants - All characters and enemies in the game
     * @param {Object} usedReactionsThisRound - Object mapping entity IDs to true if they've used their reaction
     * @returns {Object|null} - Null if no OA, or object with details: { interrupter, stepIndex, interruptPosition }
     */
    static checkForOpportunityAttacks(movingActor, path, allCombatants, usedReactionsThisRound = {}) {
        if (!path || path.length < 2) return null;

        // Filter potential attackers (hostile)
        // If movingActor is Player, attackers are Enemies.
        // If movingActor is Enemy, attackers are Players.
        const potentialAttackers = allCombatants.filter(c => {
            // Must be alive
            const hp = c.hp ?? c.hitPoints?.current ?? 0;
            if (hp <= 0) return false;

            // Must be hostile (opposite faction)
            if (movingActor.isPlayer === c.isPlayer) return false;

            // Must have a reaction available (Optional: add reaction tracking later)
            // For now, assume yes.

            // Must not be incapacitated (stunned, paralyzed, etc - check conditions)
            if (c.conditions?.some(cond => ['stunned', 'paralyzed', 'unconscious', 'incapacitated'].includes(cond))) {
                return false;
            }

            // Must not have position locked (grappled creatures can still make OAs, but can't move)
            // This is for the ATTACKER making the OA, not the mover

            // Must not have already used their reaction this round
            if (usedReactionsThisRound[c.id]) {
                console.log(`[OA Check] ${c.name} has already used their reaction this round`);
                return false;
            }

            return true;
        });

        // Iterate through the path to find the FIRST point where OA is provoked
        // We check from step i to i+1
        // OA occurs when LEAVING reach.
        // So if dist(path[i], attacker) <= Reach AND dist(path[i+1], attacker) > Reach

        // DEBUG: Log path and attackers
        // console.log('[OA Check] Checking path:', path);
        // console.log('[OA Check] Against attackers:', potentialAttackers.map(a => `${a.name} (${a.gridX},${a.gridY})`));

        // === CHECK IF MOVING ACTOR HAS FLYBY TRAIT ===
        // Flyby: The creature doesn't provoke opportunity attacks when it flies out of an enemy's reach.
        const hasFlyby = OpportunityAttackManager.hasTrait(movingActor, 'flyby');
        if (hasFlyby) {
            // console.log(`[OA Check] ${movingActor.name} has Flyby trait - no opportunity attacks provoked`);
            return null;
        }

        for (let i = 0; i < path.length - 1; i++) {
            const currentPos = path[i];
            const nextPos = path[i + 1];

            // Normalize coordinates (handle both .x/.y and .gridX/.gridY)
            const cx = currentPos.x ?? currentPos.gridX;
            const cy = currentPos.y ?? currentPos.gridY;
            const nx = nextPos.x ?? nextPos.gridX;
            const ny = nextPos.y ?? nextPos.gridY;

            for (const attacker of potentialAttackers) {
                // Determine Attacker Reach (default 1 square / 5ft)
                // TODO: check weapon reach or creature size
                const reach = 1; // 5 ft

                // Distance at current step (before moving)
                const distCurrent = Math.max(
                    Math.abs(cx - attacker.gridX),
                    Math.abs(cy - attacker.gridY)
                );

                // Distance at next step (after moving)
                const distNext = Math.max(
                    Math.abs(nx - attacker.gridX),
                    Math.abs(ny - attacker.gridY)
                );

                // DEBUG details
                console.log(`[OA Step ${i}] vs ${attacker.name}:
                  Pos: (${cx},${cy}) -> (${nx},${ny})
                  Attacker: (${attacker.gridX},${attacker.gridY})
                  Dist: ${distCurrent} -> ${distNext} (Reach: ${reach})
                `);

                // Condition: 
                // 1. Currently within reach (Threatened)
                // 2. Moving out of reach (Not Threatened anymore, or just further?)
                //    Rule: "You provoke ... when you move out of your reach."
                //    So if I am at distance 1, and move to distance 2 -> PROVOKE.
                //    If I move from dist 1 to dist 1 (orbiting) -> NO PROVOKE.
                if (distCurrent <= reach && distNext > reach) {
                    console.log(`[OA Manager] PROVOKED by ${attacker.name}! Dist ${distCurrent} -> ${distNext}`);
                    return {
                        detected: true,
                        interrupter: attacker,
                        moveActor: movingActor,
                        stepIndex: i, // The index of the square being LEFT
                        cellLeaving: currentPos,
                        cellEntering: nextPos,
                        path: path // Include the full path for movement continuation
                    };
                }
            }
        }

        return null;
    }

    /**
     * Check if an entity has a specific trait
     * @param {Object} entity - The entity to check
     * @param {string} traitName - The trait name to look for (case-insensitive)
     * @returns {boolean} - True if the entity has the trait
     */
    static hasTrait(entity, traitName) {
        const traitNameLower = traitName.toLowerCase();

        // Check traits array (5etools format)
        const traits = entity.template?.trait || entity.traits || entity.trait || [];
        if (Array.isArray(traits)) {
            for (const trait of traits) {
                const name = (trait.name || trait).toString().toLowerCase();
                if (name.includes(traitNameLower)) {
                    return true;
                }
            }
        }

        // Check special traits/features
        const features = entity.features || entity.specialTraits || [];
        if (Array.isArray(features)) {
            for (const feature of features) {
                const name = (feature.name || feature).toString().toLowerCase();
                if (name.includes(traitNameLower)) {
                    return true;
                }
            }
        }

        return false;
    }
}
