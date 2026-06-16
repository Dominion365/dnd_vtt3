# Opportunity Attack System Implementation Plan

## Overview
Fix the Opportunity Attack (OA) system to properly handle:
1. Queue-based processing of multiple potential attackers
2. Actual attack execution when accepted
3. Disengage condition checking
4. Reaction tracking per entity
5. Prevention of repeated prompts for the same creature

## D&D 5e Rules Reference

### Opportunity Attack
- Triggered when a hostile creature **leaves your reach** using its movement
- Uses your **Reaction** (one per round, refreshes at start of your turn)
- Only one OA per triggering creature's movement

### Disengage Action
- Uses your **Action**
- Your movement doesn't provoke opportunity attacks for the rest of the turn
- Applies to ALL enemies

## State Structure

```javascript
// Game State additions
opportunityAttackQueue: {
  pendingAttackers: [],      // Array of { attackerId, attackerData }
  currentAttacker: null,     // Current OA being resolved
  resolvedAttackers: [],     // Attacker IDs that have resolved/declined
  movingEntityId: null,      // Who is trying to move
  movingEntityData: null,    // Full entity data
  targetDestination: null,   // { gridX, gridY }
  originalPath: []           // Full movement path
}

// Track reactions used this round per entity
reactionsUsedThisRound: {}   // { [entityId]: boolean }
```

## Implementation Files

1. **gameState.js** - Add OA queue state structure
2. **combatCoreReducer.js** - Add queue processing actions
3. **OpportunityAttackPopup.jsx** - Fix attack execution
4. **Movement handler** - Detect OAs before movement

## Action Types

- `QUEUE_OPPORTUNITY_ATTACKS` - Initialize queue with all potential attackers
- `PROCESS_NEXT_OA` - Pop next attacker from queue, show popup
- `PERFORM_OA_ATTACK` - Execute the attack, use reaction
- `DECLINE_OA` - Skip attack, mark resolved
- `COMPLETE_OA_MOVEMENT` - All OAs resolved, complete movement
- `USE_REACTION` - Mark entity's reaction as used

## Flow

1. Entity starts movement out of hostile reach
2. Check if entity has 'disengaged' condition → skip all OAs
3. Find all hostiles whose reach the entity is leaving
4. Filter: hostile has reaction available AND not already resolved
5. Queue all eligible attackers
6. For each attacker:
   - If player: show REACTION popup
   - If monster: AI auto-decides (usually attack)
7. After attack/decline: mark resolved, use reaction if attacked
8. Process next in queue
9. When queue empty: complete movement

## Status

- [ ] Add state structure to gameState.js
- [ ] Add queue processing to combatCoreReducer.js  
- [ ] Fix OpportunityAttackPopup.jsx attack execution
- [ ] Add disengage condition check
- [ ] Add reaction tracking
- [ ] Test the system
