# Gauntlet Rest Phase - Sponsor Mission System

## Overview

The Sponsor Mission System allows players to interact with 8 different factions during the rest phase, taking on missions that provide standing gains/losses and rewards based on combat performance.

## Components Created

### 1. SponsorMissionData.js
Core data and utilities for the mission system:
- **Mission Tiers**: Tier 1 (standard) and Tier 2 (elite at 60+ standing)
- **Mission Pools**: kill, survival, style, tactical categories
- **Faction-Specific Missions**: Unlock at 25+ standing
- **Group Missions**: Party-wide missions with voting
- **Seeded Random Selection**: Each player gets unique random missions per wave

### 2. MissionPreviewCard.jsx/css
Displays individual mission cards with:
- Mission name and description
- Difficulty badge with color coding
- Standing gain on success (+X)
- Standing loss on failure (-X)
- Reward preview (gold, items, crowd favor)
- Tier indicator (Elite/Party badges)
- Selection state

### 3. SponsorHubPanel.jsx/css
Main navigation hub showing all 8 factions:
- Faction cards with icons and themes
- Current standing with each faction
- Standing progress bar with thresholds (30, 60, Champion)
- Unlock badges (+1 Mission, Elite)
- Active mission indicator
- Hostile faction state (at -50 standing)

### 4. SponsorVisitScreen.jsx/css
Full-screen sponsor visit experience:
- Large faction leader portrait
- Faction background imagery
- Standing display with progress bar
- Quick action buttons (Speak, Gift, Group Mission)
- Mission selection by category (Elite, Standard, Faction Exclusive)
- Accept mission button
- Faction quote/description

### 5. GroupMissionPanel.jsx/css
Party mission voting system:
- All 4 players can vote yes/no
- Character portraits with vote status
- Vote count display
- Tie-breaker rule (highest standing decides)
- Mission details and party rewards
- Outcome confirmation

### 6. MissionConfirmationPopup.jsx/css
Pre-combat mission review:
- All active individual missions displayed
- Active group mission (if any)
- Cancel mission option
- Proceed to combat button
- Character portraits with mission summary

## Standing Thresholds

| Standing | Unlock |
|----------|--------|
| 10 | Starting standing |
| 25+ | Faction-specific missions |
| 30+ | +1 bonus mission choice |
| 60+ | Elite (Tier 2) missions |
| 75+ | Champion status |
| -50 or less | Hostile (cannot interact) |

## Mission Flow

1. **Rest Phase Start**: Players can visit sponsors via the Sponsor Hub
2. **Sponsor Visit**: Full-screen sponsor experience with dialogue/gifts/missions
3. **Mission Selection**: Each player sees 2-3 random missions per faction
4. **Accept Mission**: Player accepts ONE mission (can change before combat)
5. **Group Missions**: Party votes on accepting group missions
6. **Pre-Combat Review**: MissionConfirmationPopup shows all active missions
7. **Combat**: Missions are tracked during combat
8. **Post-Combat**: Missions are evaluated, standing/rewards updated

## Mission Categories

### Tier 1 Missions
- **Kill**: marked_target, first_blood, executioner, monster_slayer, double_kill
- **Survival**: blood_offering, untouchable, last_standing, death_defied, iron_will
- **Style**: showman, critical_moment, flawless_form, crowd_pleaser, finishing_blow
- **Tactical**: long_battle, quick_victory, protector, spell_master, opportunity_seeker

### Tier 2 Elite Missions
Higher stakes with better rewards:
- perfect_warrior, crowd_champion, one_shot_wonder
- solo_warrior, mercy_killer, immortal_guardian

### Faction-Specific Missions
Each faction has unique themed missions:
- Xilra'en: Shadow-based, poison damage
- Zauvirr: Dueling, no consumables
- Emberbrand: Fire damage, honorable combat
- Gloomforged: Resource efficiency, looting
- Deepbloom: Nature damage, pacification
- Obsidian Circle: Death, necrotic damage
- Crystal Cabal: Psychic effects, tactical perfection
- Veins of Stone: Endurance, immobility

## Group Mission Voting

1. One player proposes group mission from sponsor visit
2. All 4 players vote Yes/No
3. Majority wins
4. Ties: Player with highest faction standing decides
5. Affects ALL party members' standing

## Integration Points

### GauntletContext
Needs to track:
```javascript
{
  playerMissions: {
    [characterId]: {
      selectedFaction: string,
      missionId: string,
      mission: object,
      missionStatus: 'pending' | 'completed' | 'failed'
    }
  },
  groupMission: {
    factionId: string,
    missionId: string,
    mission: object,
    votes: { [characterId]: 'yes' | 'no' },
    status: 'voting' | 'accepted' | 'declined' | 'pending' | 'completed' | 'failed'
  },
  factionStandings: {
    [factionId]: number // -100 to 100
  }
}
```

### Combat Stats Tracker
Needs to track mission triggers:
- kill_highest_cr, first_damage, kill_count_3
- damage_taken_50_percent, no_damage_taken
- showboat_count_3, critical_hit
- combat_rounds_10, spells_cast_5
- etc.

### Post-Combat Evaluation
After combat ends:
1. Check all active missions against tracked stats
2. Update standings based on success/failure
3. Award rewards for successful missions
4. Show results overlay

## File Structure

```
src/components/Gauntlet/RestPhase/sponsors/
├── SponsorMissionData.js          # Mission data and utilities
├── MissionPreviewCard.jsx         # Mission card component
├── MissionPreviewCard.css
├── SponsorHubPanel.jsx            # Faction navigation hub
├── SponsorHubPanel.css
├── SponsorVisitScreen.jsx         # Full-screen sponsor visit
├── SponsorVisitScreen.css
├── GroupMissionPanel.jsx          # Party voting system
├── GroupMissionPanel.css
├── MissionConfirmationPopup.jsx   # Pre-combat review
├── MissionConfirmationPopup.css
└── SponsorDialogueData.js         # (existing) Faction data
```

## Next Steps

1. **Combat Integration**: Connect mission triggers to combatStatsTracker
2. **Post-Combat Evaluation**: Create mission evaluation system
3. **State Management**: Add mission state to GauntletContext
4. **UI Integration**: Connect components to RestPhaseScreen
5. **Testing**: Test all mission triggers and standing calculations
