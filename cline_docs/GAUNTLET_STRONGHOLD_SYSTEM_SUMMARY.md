# Player Stronghold/Base System - Implementation Summary

## Overview
A complete player stronghold/base system for the Gauntlet mode, accessible from the main rest phase screen. Players can collectively build and upgrade buildings/NPCs that provide party-wide bonuses and effects.

## Features Implemented

### 1. Building Configuration (`StrongholdBuildings.js`)
- **14 unique buildings** with detailed stats, costs, and effects
- **4 building types**: NPC, Building, Shrine
- **3 tiers** for most buildings with progressive bonuses
- **Mutually exclusive buildings** system (e.g., training buildings)
- **Dynamic unlocking** based on:
  - Wave requirements
  - Faction standing
  - Rest encounter successes
  - Battle victories
  - Secret objectives

### 2. Building List

#### Basic (Free to Unlock)
1. **The Shady Broker** (NPC) - Trade tokens for gold
2. **Shrine of the Unbroken Oath** (Shrine) - Free inspiration per battle
3. **The Arcanum Library** (Building) - Extra spell slot for casters
4. **Apothecary of the Black Vial** (NPC) - Enhanced healing potions

#### Advanced (Unlock Requirements)
5. **The Training Ring** - Advantage on attacks (Win 3 battles without fleeing)
6. **The Pactstone** - Random battle buffs (Arcane faction standing)
7. **The Quartermaster's Vault** - Free healing potions (Rest encounter success)
8. **The Travelling Bard** - Performance bonuses (Secret objective)
9. **The Sanctum of Shared Fate** - Auto-resurrection (High faction reputation)
10. **The Hall of Triumph** - Slower crowd favor decay (Crowd reputation)
11. **The Gong of Cyrelei** - Random items from stands (Free unlock)

### 3. State Management (GauntletContext)
- Built buildings tracking with tiers
- Maximum building limit (configurable)
- Proposal and voting system
- Save/load integration

### 4. Contribution & Voting System (`BuildProposalModal.jsx`)
**Two-Phase Build Process:**

**Phase 1: Contribution**
- Each party member contributes gold, green, blue, and red tokens
- Individual resource validation
- Real-time cost progress tracking
- Characters show their available resources

**Phase 2: Voting**
- All party members must vote (Yes/No)
- **Unanimous Yes** → Build proceeds
- **Split vote** → Deciding voter selected based on primary resource contribution
- **Tie** → Revote discussion
- **Persistent tie** → Build delayed

### 5. UI Components

#### `StrongholdHubPanel.jsx`
Main interface featuring:
- Resource display (gold, green, blue, red tokens)
- Building count and active effects summary
- Filter tabs: All, Available, Built, Locked
- Buildings grid with cards
- Active effects display
- Build limit warnings

#### `BuildingCard.jsx`
Individual building display with:
- Building icon, name, type, tier
- Description and effects list
- Cost breakdown
- Unlock requirements
- Mutually exclusive building warnings
- Build/Upgrade buttons
- Locked state indicator

#### `BuildProposalModal.jsx`
Interactive modal for:
- Contribution phase with per-character inputs
- Voting phase with yes/no buttons
- Deciding voter highlighting
- Cost progress tracking
- Vote summary display

### 6. Integration Points

#### Rest Phase Screen
- New "🏰 Stronghold" tab
- Quick access button in action row
- Full-height content panel
- Consistent styling with other tabs

#### Combat System (Planned Integration)
Building effects can be applied during combat:
- Bonus inspiration rolls
- Extra spell slots
- Enhanced healing potions
- Battle buffs and advantages
- Crowd favor modifications
- Random item drops

## Technical Architecture

### File Structure
```
src/components/Gauntlet/Stronghold/
├── StrongholdBuildings.js       # Building data and logic
├── StrongholdHubPanel.jsx       # Main interface
├── StrongholdHubPanel.css       # Panel styles
├── BuildingCard.jsx             # Building display component
├── BuildingCard.css             # Card styles
├── BuildProposalModal.jsx       # Contribution & voting modal
└── BuildProposalModal.css       # Modal styles
```

### Key Functions

#### Building Data Functions
- `getAllBuildings()` - Get all buildings
- `getBuilding(id)` - Get specific building
- `getBuildingCost(id, tier)` - Get cost for tier
- `getBuildingEffects(id, tier)` - Get effects for tier
- `isBuildingUnlocked(id, state)` - Check if building can be built
- `getAvailableBuildings(state, built)` - Get unlocked buildings
- `getLockedBuildings(state)` - Get locked buildings
- `canUpgradeBuilding(id, state)` - Check if upgrade possible
- `getMutuallyExclusiveBuildings(id)` - Get conflicting buildings

#### State Management
- `builtBuildings` - Object tracking building tiers
- `maxBuildings` - Building limit
- `partyGold` - Party gold pool
- `sponsorTokens` - Token pool (green, blue, red)

### Reducer Actions
```javascript
{
  type: 'PROPOSE_BUILD',
  payload: { proposalId, buildingId }
}
{
  type: 'CONTRIBUTE_TO_BUILD',
  payload: { proposalId, characterId, contribution }
}
{
  type: 'VOTE_ON_BUILD',
  payload: { proposalId, characterId, vote }
}
{
  type: 'COMPLETE_BUILD',
  payload: { proposalId, tier }
}
{
  type: 'UPGRADE_BUILDING',
  payload: { buildingId, newTier }
}
```

## Styling

### Design Principles
- Dark theme with glassmorphism effects
- Color-coded resources (gold=yellow, green=forest, blue=cyan, red=crimson)
- Clear visual hierarchy
- Responsive grid layouts
- Animated transitions and hover effects
- Distinct states (built, available, locked)

### Color Palette
- Background: `#0d1117` to `#161b22` gradient
- Borders: `#3a3a4a` with opacity variations
- Gold: `#ffd700`
- Green: `#4caf50`
- Blue: `#2196f3`
- Red: `#f44336`
- Highlights: `#64b5f6` (light blue)

## Future Enhancements

### Combat Integration
1. Apply building effects at battle start
2. Track building effects during combat
3. Apply building bonuses to dice rolls
4. Handle building-triggered events (e.g., random item from Gong)

### Additional Buildings
1. More mutually exclusive options
2. Higher tier buildings
3. Secret unlockable buildings
4. Temporary/seasonal buildings

### Economy Balancing
1. Fine-tune building costs
2. Adjust building limits
3. Balance token generation rates
4. Scale costs with wave progression

### Visual Improvements
1. Building 3D models or illustrations
2. Construction animations
3. Stronghold visual representation
4. Building preview effects

## Usage

### For Players
1. Access Stronghold from Rest Phase screen
2. Review available buildings and their effects
3. Contribute resources to propose a build
4. Vote on building proposals
5. Upgrade existing buildings
6. Enjoy bonuses during combat!

### For Developers
1. Add new buildings in `StrongholdBuildings.js`
2. Define new unlock conditions
3. Create new effect types
4. Integrate with combat systems
5. Balance costs and rewards

## Testing Checklist

- [x] Building data structure
- [x] State management integration
- [x] UI components rendering
- [x] Contribution phase
- [x] Voting phase
- [x] Building completion
- [x] Building upgrades
- [x] Unlock conditions
- [x] Mutually exclusive buildings
- [x] Save/load persistence
- [ ] Combat effect application
- [ ] Resource deduction from characters
- [ ] Multiplayer testing
- [ ] Performance optimization

## Hall of Fame & Betting System

### Overview
The Stronghold system includes a competitive betting/contribution mechanic that rewards players for investing heavily in buildings. This creates friendly competition and additional progression rewards.

### Blind Bidding Mechanics
- Players set contribution amounts **without seeing** others' bids
- Contributions are "locked" until all players confirm
- Only when everyone confirms are bids revealed
- **ALL wagered resources are consumed** (even overbids)

### Resource Valuation
| Resource | Gold Value |
|----------|------------|
| Gold | 1 point |
| Green Token | 4 points |
| Blue Token | 4 points |
| Red Token | 4 points |

### Contribution Rankings
After each building is completed, the top 3 contributors are ranked:
- **🥇 Gold (1st place)** - 4 Hall of Fame points
- **🥈 Silver (2nd place)** - 2 Hall of Fame points
- **🥉 Bronze (3rd place)** - 1 Hall of Fame point

### Immediate Rewards
**Top 3 Contributors → +2 Skill Points Each**
- Popup appears immediately after build completes
- Player selects 2 skills to upgrade (+1 max per skill per building)
- Skills are standard D&D skills (Athletics, Perception, etc.)

**Signing Ceremony (100+ Gold Overbid)**
- If `total_contributed - building_cost >= 100 gold value`
- #1 contributor gets to "sign" the building
- Canvas signature field (mouse/touch support)
- Signature saved with building record

### Milestone Rewards
| Buildings Built | 1st Place | 2nd Place | 3rd Place |
|-----------------|-----------|-----------|-----------|
| 5 Buildings | +2 Ability Points | +1 Ability Point | +1 Ability Point |
| 10 Buildings | +3 Ability Points | +2 Ability Points | +2 Ability Points |

Rankings determined by accumulated Hall of Fame points.

### State Structure (GauntletContext)
```javascript
// Building contribution records
buildingRecords: {
  [buildingId]: {
    contributors: [{ charId, contribution, rank }],
    signature: dataUrl | null,
    overbid: number,
    totalContribution: number,
    builtAt: timestamp
  }
}

// Accumulated Hall of Fame points
hallOfFamePoints: { [charId]: totalPoints }

// Milestone tracking
milestonesAwarded: { five: false, ten: false }

// Pending rewards
pendingSkillPoints: { [charId]: { points, source, buildingId } }
pendingAbilityPoints: { [charId]: { points, source } }

// Active signing ceremony
activeSigningCeremony: { buildingId, winnerId, signature }
```

### New Components

#### `MedallionPortrait.jsx`
Displays character portraits inside gold/silver/bronze medallion frames.
- Supports all three ranks
- Shows contribution amounts
- Animated entry effects
- Podium-style row layout

#### `SkillPointPopup.jsx`
Popup for assigning skill points after building contribution.
- Shows all 18 D&D skills grouped by ability
- +/- buttons for allocation
- Max +1 per skill per building
- Must assign all points to confirm

#### `SigningCeremonyPopup.jsx`
Canvas-based signature collection for major contributors.
- Touch and mouse support
- Parchment-style canvas
- Clear and confirm buttons
- Signature saved as PNG data URL

### New Context Actions
```javascript
// Record building contribution and calculate rankings
recordBuildingContribution(buildingId, contributions, buildingCost)

// Complete signing ceremony with signature
completeSigningCeremony(buildingId, signatureDataUrl)

// Cancel signing ceremony (skip)
cancelSigningCeremony()

// Consume skill points after assignment
consumeSkillPoints(characterId)

// Consume ability points after assignment
consumeAbilityPoints(characterId)

// Check for milestone rewards (auto-called)
checkMilestoneRewards()
```

### Medallion Assets
Located at: `/public/assets/campaign/gauntlet/overlays/medallion_tokens/`
- `gold_medallion.webp`
- `silver_medallion.webp`
- `bronze_medallion.webp`

## Updated File Structure
```
src/components/Gauntlet/Stronghold/
├── StrongholdBuildings.js       # Building data and logic
├── StrongholdHubPanel.jsx       # Main interface
├── StrongholdHubPanel.css       # Panel styles
├── BuildingCard.jsx             # Building display component
├── BuildingCard.css             # Card styles
├── BuildProposalModal.jsx       # Contribution & voting modal
├── BuildProposalModal.css       # Modal styles
├── ContributionPopup.jsx        # Per-player contribution UI
├── ContributionPopup.css        # Contribution popup styles
├── MedallionPortrait.jsx        # Medallion portrait component
├── MedallionPortrait.css        # Medallion styles
├── SkillPointPopup.jsx          # Skill point assignment
├── SkillPointPopup.css          # Skill popup styles
├── SigningCeremonyPopup.jsx     # Signature canvas popup
├── SigningCeremonyPopup.css     # Signing ceremony styles
└── index.js                     # Exports all components
```

## Conclusion

The Player Stronghold/Base system provides a robust, extensible foundation for cooperative building mechanics in Gauntlet mode. The contribution and voting system encourages teamwork and resource management, while the diverse building options offer strategic depth and replayability.

The **Hall of Fame betting system** adds a competitive layer that rewards investment, creates memorable moments with signing ceremonies, and provides meaningful character progression through skill and ability point rewards.

The modular architecture allows for easy expansion of buildings, effects, and unlock conditions, making the system adaptable to future gameplay needs.
