# Gauntlet Sponsor Mode - Complete Design Document

## Overview

The sponsor system allows players to build relationships with arena factions. Initially, players cannot meet sponsors face-to-face and must "ask around" to learn about them and build initial standing.

## Standing System

### Range and Thresholds

| Range | Level | Description |
|-------|-------|-------------|
| -50 to -25 | Hostile | Faction actively works against you |
| -24 to -10 | Disdainful | Cold, dismissive treatment |
| -9 to 0 | Indifferent | Starting position, no interest |
| 1 to 14 | Noticed | They've heard of you |
| **15 to 24** | **Accessible** | **Face-to-face meetings unlocked** |
| 25 to 39 | Friendly | Faction-specific missions available |
| 40 to 59 | Trusted | Bonus mission choice (+1) |
| 60 to 74 | Favored | Elite missions available |
| 75 to 100 | Champion | Champion blessings available |

### Key Thresholds
- **0**: Starting value for all factions
- **15**: Face-to-face access unlocked
- **25**: Faction-specific missions
- **40**: +1 bonus mission choice
- **60**: Elite tier missions
- **75**: Champion status with blessings

## Pre-Access Phase (0-14 Standing)

When players first complete the tutorial, they have 0 standing with all factions. They cannot meet faction leaders face-to-face yet.

### Skill Check Inquiries

Players can "ask around" about factions using skill checks. Each faction has preferred skills that are more likely to impress them.

#### Available Skills
| Skill | Icon | Stat | Description |
|-------|------|------|-------------|
| Investigation | 🔍 | INT | Search for informants |
| Persuasion | 💬 | CHA | Charm locals for gossip |
| History | 📜 | INT | Recall faction lore |
| Arcana | ✨ | INT | Sense magical affiliations |
| Insight | 👁️ | WIS | Observe and understand motivations |
| Religion | 🙏 | INT | Study beliefs and rituals |
| Nature | 🌿 | WIS | Understand natural connections |
| Perception | 👂 | WIS | Overhear conversations |

#### Risk Levels
- **Low Risk**: DC 10-12, no negative on failure
- **Medium Risk**: DC 12-15, -1 on critical failure
- **High Risk**: DC 14-17, -2 on critical failure

#### Rewards
- **Success**: +1 to +3 standing, intel revealed
- **Critical Success**: Maximum standing, guaranteed intel
- **Failure**: 0 standing, possibly partial intel
- **Critical Failure**: -1 to -2 standing (for risky checks)

#### Faction Preferred Skills
| Faction | Preferred Skills |
|---------|-----------------|
| Xil'raen | Investigation, Arcana, Insight |
| Zauvirr | Persuasion, History, Insight |
| Emberbrand | History, Persuasion, Insight |
| Gloomforged | Investigation, Persuasion, Insight |
| Deep Bloom | Nature, Religion, Arcana |
| Obsidian Choir | Religion, Arcana, History |
| Crystal Court | Arcana, Insight, History |
| Veins of Stone | Nature, History, Insight |

### Limitation
- **One inquiry per faction per rest phase**
- Intel gathered is saved and displayed
- Progress bar shows advancement toward face-to-face access

## Ways to Gain Standing

### 1. Skill Check Inquiries (Pre-Access)
- +1 to +3 per successful check
- One per faction per rest phase

### 2. Gifts (Any Standing Level)
**Minimum value: 100 GP**

| Gift Value | Base Standing |
|------------|---------------|
| 100-150 GP | +1 (Modest) |
| 151-250 GP | +2 (Adequate) |
| 251-500 GP | +3 (Generous) |
| 501-1000 GP | +4 (Impressive) |
| 1001+ GP | +5 (Magnificent) |

**Relevance Multipliers:**
- Preferred item type: 1.5x
- Disliked item type: 0.5x
- Neutral: 1x

#### Faction Gift Preferences
| Faction | Preferred | Disliked |
|---------|-----------|----------|
| Xil'raen | Poison, shadow, spider, stealth | Holy, light, fire |
| Zauvirr | Masterwork, elegant, fine, jewelry | Crude, rusty, cheap |
| Emberbrand | Weapons, fire, battle trophies | Poison, stealth |
| Gloomforged | Gold, gems, ores, trade goods | Sentimental, ceremonial |
| Deep Bloom | Plants, potions, organic, herbs | Necrotic, fire |
| Obsidian Choir | Necrotic, bones, death-themed | Life, healing, radiant |
| Crystal Court | Crystals, gems, psionic, books | Crude, brutal, simple |
| Veins of Stone | Stone, minerals, earth, armor | Fire, acid, fragile |

### 3. Personal Combat Challenges (Per Character)
Each character can select personal challenges in their HUD before battles.

**Examples:**
- Deal the first damage (+5)
- Land a critical hit (+5)
- Kill the strongest enemy (+8)
- Take 50%+ damage and survive (+6)
- Use showboat 3 times (+7)
- Never miss an attack (+10)

### 4. Group Missions
Faction-assigned missions completed during combat.

| Mission Type | Standing Reward |
|--------------|-----------------|
| Standard | +8 to +12 |
| Faction-Specific | +12 to +18 |
| Elite (60+ standing) | +15 to +25 |

**Maximum +25 from any single mission**

### 5. Crowd Favor
High crowd favor during battles grants standing bonuses.

| Crowd Favor | Bonus |
|-------------|-------|
| 75-84% | +2 with spectating factions |
| 85-94% | +3 with spectating factions |
| 95-100% | +5 with spectating factions |

### 6. Random Rest Phase Events
Events during tavern visits, walking the grounds, etc.
- Typically +1 to +5 standing
- Can also result in standing loss if handled poorly

## Faction Interaction States

### Hostile (-50 to -25)
- Faction refuses to meet
- May send agents against you
- Must complete atonement missions

### Disdainful (-24 to -10)
- Cold, dismissive dialogue
- No missions available
- Gifts accepted grudgingly

### Indifferent/Noticed (0-14)
- Cannot meet face-to-face
- Can ask around about faction
- Gifts accepted via intermediary

### Accessible (15-24)
- Face-to-face meetings available
- Basic missions offered
- Standard shop access

### Friendly (25-39)
- Faction-specific missions
- 10% shop discount
- Rival faction intel available

### Trusted (40-59)
- +1 bonus mission choice
- Better mission rewards
- Faction may defend you from rivals

### Favored (60-74)
- Elite missions available
- 15% shop discount
- Exclusive shop items

### Champion (75-100)
- Champion blessings (once per rest)
- Unique equipment
- Faction actively supports you
- May request you act against their rivals

## Champion Blessings

| Faction | Blessing | Effect |
|---------|----------|--------|
| Xil'raen | Lolth's Shadow | Advantage on Stealth (1 combat) |
| Zauvirr | Perfect Form | +2 to attack rolls (1 combat) |
| Emberbrand | Flame Fury | +1d6 fire damage on first hit |
| Gloomforged | Forge Deal | 25% shop discount (1 rest) |
| Deep Bloom | Sporemother's Gift | Regenerate 1d4 HP per turn |
| Obsidian Choir | Death's Requiem | Temp HP equal to CR on kills |
| Crystal Court | Psionic Insight | Advantage on INT saves |
| Veins of Stone | Mountain's Endurance | Resistance to physical damage |

## Faction Rivalry Effects

Each faction has a rival. Actions for one faction may impact the rival.

| Faction | Rival |
|---------|-------|
| Xil'raen | Zauvirr |
| Zauvirr | Xil'raen |
| Emberbrand | Gloomforged |
| Gloomforged | Emberbrand |
| Deep Bloom | Obsidian Choir |
| Obsidian Choir | Deep Bloom |
| Crystal Court | Veins of Stone |
| Veins of Stone | Crystal Court |

**Impact Examples:**
- Complete a mission specifically against rival: -3 to -5 with rival
- Reach Champion with one faction: -10 with rival
- Some missions require harming rival standing

## Reward Types

### Equipment
- Faction-specific items
- Exclusive enchantments
- Unique weapons/armor

### Gold
- Mission rewards
- Bounties
- Gifts from grateful factions

### Spell Scrolls
- Single-use spells
- Faction-themed magic

### Storage Space
- +5 storage slots per unlock tier
- Faction-branded containers

### Vendor Restocking
- x1 or x2 restock tokens
- Usable at any merchant
- Refreshes merchant inventory

### Bonuses
- Combat buffs
- Skill bonuses
- Resistances

## Implementation Files

### Created
- `FactionIntelData.js` - Skill check data for all factions
- `GiftEvaluator.js` - Gift value and relevance calculations
- `FactionInquiryPanel.jsx` - Skill check UI
- `FactionInquiryPanel.css` - Styling for inquiry panel

### Updated
- `SponsorDialogueData.js` - New standing thresholds

### To Be Implemented
- `FactionGiftPanel.jsx` - Gift giving UI
- `CharacterChallengeSystem.js` - Personal combat challenges
- Update `SponsorVisitScreen.jsx` for pre-access state
- Update `SponsorHubPanel.jsx` for progress display
- Update `GauntletContext.jsx` for inquiry tracking

## UI Flow

### Pre-Access (0-14 Standing)
1. Player clicks faction in Sponsor Hub
2. Shows locked status with progress bar
3. Options: "Ask Around" or "Offer Gift"
4. "Ask Around" opens FactionInquiryPanel
5. After roll, shows result and updates standing

### With Access (15+ Standing)
1. Player clicks faction in Sponsor Hub
2. Shows faction leader portrait
3. Full dialogue tree available
4. Mission selection
5. Shop access
6. Gift offering

## Balance Considerations

- Maximum +25 from single source prevents rapid advancement
- Skill check limits (1/rest/faction) pace early progression
- Gift minimum (100 GP) prevents trivial offerings
- Rival penalties create meaningful faction choices
- Champion blessings cost standing (-5) to prevent hoarding
