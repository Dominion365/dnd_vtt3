# Gauntlet Mode - Implementation & Roadmap

## 1. Current Implementation Status

As of the latest update (November 2025), the **Drow Gauntlet Mode** has been implemented with core gameplay loops and a rich narrative introduction. The following features are live:

*   **Mode Entry:** Accessible via the main menu ("Drow Gauntlet Mode" button).
*   **Intro Sequence:** A stylized slideshow intro establishing the narrative (Zaul-V'lyn, Pits of Azure Silk).
*   **Character Selection:**
    *   Reuses the demo character selection UI.
    *   **Gauntlet Specifics:** Characters start with **50 GP** and **no equipment**, stripping their default loadouts.
*   **Story Introduction System (NEW):**
    *   5-slide narrative sequence with atmospheric images (`gauntlet_intro_1-5.webp`)
    *   **Dual-orientation text bubbles** for shared table play (bottom normal, top rotated 180°)
    *   **Personal backstory panels** in each HUD corner during intro
    *   Character-specific capture stories based on race, class, and background
    *   Gold-highlighted character names in backstory text
    *   Title screen reveal (`gauntlet_title_1.webp`) before hub
*   **The Gauntlet Hub:**
    *   Central management screen between waves.
    *   **Shop:** Functional store to buy basic weapons, armor, and potions using starting gold.
    *   **Modifiers:** UI to toggle difficulty modifiers (e.g., Extra Monsters, Poisoned Start) which affect rewards.
    *   **Rest:** Option to heal the party for a gold cost.
*   **Combat Loop:**
    *   Basic wave system (Wave 1, 2, etc.).
    *   Spawns enemies (currently simple placeholders or scaling beasts).
    *   Tracks enemy death to trigger "Wave Complete" and return to Hub.
*   **Mechanics:**
    *   **Crowd Favor:** A bar tracks audience favor. Logic exists to reward high favor (e.g., healing party).
    *   **Secret Goals:** Players are assigned secret goals (e.g., "Get a Killing Blow"). Logic tracks completion and notifies the player.
    *   **Showboat Action:** A new Bonus Action added to the HUD allows players to roll Performance to gain Crowd Favor.

## 2. Files Created & Modified

### New Files
*   `src/components/Gauntlet/GauntletManager.jsx` - Main controller for the mode's state machine.
*   `src/components/Gauntlet/GauntletIntro.jsx` - Intro slideshow component.
*   `src/components/Gauntlet/GauntletHub.jsx` - The "Preparation Hall" UI.
*   `src/components/Gauntlet/GauntletShop.jsx` - Shop overlay component.
*   `src/components/Gauntlet/GauntletLogic.js` - Helper functions for goals, favor thresholds, and data.
*   `src/components/Gauntlet/GauntletModifiers.js` - Data file for difficulty modifiers.
*   `src/components/Gauntlet/CrowdFavorBar.jsx` - UI widget for the favor meter.
*   `src/components/Gauntlet/Gauntlet.css` - Styling for all Gauntlet components (Glassmorphism + Inter font).
*   `src/components/Gauntlet/BattleGenerator.js` - Logic for generating dynamic enemy waves based on CR/XP and themes.
*   `src/components/Gauntlet/GauntletStoryIntro.jsx` - 5-slide story intro with dual-orientation support.
*   `src/components/Gauntlet/GauntletStoryIntro.css` - Styling for story intro (Glassmorphism theme).
*   `src/components/Gauntlet/GauntletBackstories.js` - Character-specific capture stories and intro slide data.
*   `src/components/Gauntlet/FactionData.js` - All 8 faction definitions, images, missions, rivalries.
*   `src/components/Gauntlet/FactionMissions.js` - Mission tracking and reward system.
*   `src/components/Gauntlet/FactionMissionWidget.jsx` - Per-player mission selection UI.
*   `src/context/GauntletContext.jsx` - Dedicated context for Gauntlet state management.

### Modified Files
*   `src/components/Gauntlet/GauntletManager.jsx` - Integrated `BattleGenerator` for dynamic wave spawning and next-wave previews.
*   `src/components/Gauntlet/GauntletHub.jsx` - Added alert for "Next Encounter Theme".
*   `src/App.jsx` - Added `GauntletManager` to the render tree.
*   `src/context/GameContext.jsx` - Added `gauntletModeActive` flag, `gauntletState`, and reducers for handling goals, favor, and mode switching.
*   `src/components/Menu/Menu.jsx` - Added the entry button.
*   `src/components/HUD/FantasyCharacterHUD.jsx` - Added the "Showboat" action and Secret Goal widget.

## 3. Original Requirements Summary

The original request envisioned a repeatable, difficulty-scalable combat arena for 4 players (Co-op Heroes). Key pillars included:

1.  **Narrative Setup:** Captured by Drow, fighting for freedom in Zaul-V’lyn.
2.  **Progression:** Start with nothing (50gp), buy gear, earn favor, upgrade between waves.
3.  **Dynamic Combat:**
    *   Wave-based survival.
    *   **Crowd Favor:** Mechanics to impress the audience for boons.
    *   **Sponsors:** Drow Houses offering power for a price.
    *   **Secret Goals:** Individual objectives (benign or chaotic) for extra rewards.
4.  **Flavor:** Character banter, announcer voice-lines, distinct visual theme (Dark/Purple/Obsidian).

## 4. Future Roadmap & Expansion Plan

To fully realize the potential of Gauntlet Mode, the following multi-step expansion plan is proposed.

### Phase 1: Enhanced Battle Generation (The "Infinite" Update) - *Complete*
*   **Goal:** Move beyond static enemy spawning to a robust, endless system.
*   **Implementation:**
    1.  **CR-Based Generator:** (Complete) Created `BattleGenerator.js`.
        *   Calculates XP Budget based on party level and wave number.
        *   Filters monsters by CR and Theme.
        *   Dynamically builds encounters with a Leader + Minions structure.
    2.  **Themed Waves:** (Complete)
        *   Defined themes: Spiders, Drow, Underdark, Undead, Demons.
        *   Implemented "Next Wave Preview" in the Gauntlet Hub so players know what is coming.
    3.  **Curated Encounters System:** (Complete - November 2025)
        *   Created `GauntletEncounters.js` with 10 hand-crafted encounters for CR 3-5.
        *   Created `GauntletArenas.js` with 2 arena configurations.
        *   Added `generateCuratedWave()` function to `BattleGenerator.js`.
        *   Waves 1-10 use curated encounters; waves 11+ fall back to random generation.
    4.  **Arena Map Variance:** (Complete)
        *   **Fighting Arena Night** (`Fighting_Arena_Night-UHD_gridless.webm`) - Dark underdark theme
        *   **Infernal Arena** (`Infernal_Arena_gridless_muted.webm`) - Fiery/demonic theme
        *   Arenas are automatically selected based on encounter theme.

### Phase 2: Deep Economy & Loot (The "Merchant" Update) - *Complete*
*   **Goal:** Make the shopping phase exciting and strategic.
*   **Implementation:**
    1.  **Loot Generator:** (Complete) Created `LootGenerator.js`.
        *   Generates curated lists of Weapons, Armor, Potions, and Magic Items.
        *   Tiers items based on Wave number (1-4).
        *   Ensures basic gear is available in Wave 1.
    2.  **Sponsor Boons System:** (Complete)
        *   Defined 4 Houses in `GauntletLogic.js` with unique buffs/debuffs (e.g., Poison dmg, Speed vs AC).
        *   Added "Pledge" UI to `GauntletHub`.
        *   Logic applies status effects at combat start and removes them at wave end.
    3.  **Economy Balance:** (Complete)
        *   Implemented gold scaling: `(50 * Wave) + Crowd Favor Bonus`.
        *   Updated `GauntletShop.jsx` to support "Sell" mode (50% value).
        *   Inventory persists per session but shop refreshes every wave.

### Phase 3: Social Chaos (The "Drama" Update) - *Complete*
*   **Goal:** Lean into the "Secret Goals" and "Banter" aspects.
*   **Implementation:**
    1.  **Expanded Goal System:** (Complete)
        *   Added new goals to `GauntletLogic.js` including benign (Heal, Dodge) and chaotic (Kill Steal, Cowardice).
        *   Implemented "Sponsor Token" rewards in `GameContext.jsx` upon goal completion.
    2.  **Dynamic Banter System:** (Complete)
        *   Created `BanterSystem.js` database with lines for different classes and events (Crit, Miss, Kill, Friendly Fire).
        *   Implemented `SpeechBubble.jsx` for visual display.
        *   `GauntletManager` monitors chat logs to trigger context-aware banter.
    3.  **The Announcer:** (Complete)
        *   Created `AnnouncerOverlay.jsx` for high-impact messaging (Wave Start, Victory, Sponsorship).
        *   Integrated overlay events into the game loop.

### Phase 4: Polish & Visuals
*   **Goal:** High-end production value.
*   **Implementation:**
    1.  **Arena Visuals:** Animated lava shaders, dynamic lighting for the "Darkness" modifier.
    2.  **Victory/Defeat Sequences:**
        *   **Defeat:** Slideshow of the party being dragged away or thrown into the pit.
        *   **Victory:** Only after Wave 10 (or similar boss wave), a "Freedom" slideshow.
    3.  **Save/Resume:** Allow saving a Gauntlet run state to continue later (currently resets on reload).

### Phase 5: Technical Improvements
*   **Performance:** Optimize `CombatSystem` for larger enemy counts (hordes).
*   **AI:** Improve enemy AI to handle complex arena terrain (avoiding lava, flanking).

---

## 5. Faction Dossier — "The Gauntlet in The Dark" Sponsors

### Faction Rivalry Pairs
Each faction has a direct rival. Success with one faction decreases standing with its rival:
- **House Xil'raen** ↔ **House Zauvirr** (Drow noble houses competing for prestige)
- **Gloomforged Syndicate** ↔ **Emberbrand Legion** (Pragmatic criminals vs Honor-bound warriors)
- **Consortium of the Deep Bloom** ↔ **Obsidian Choir** (Life/growth vs Death/necrotic)
- **Crystal Court of Daz'Kuur** ↔ **Veins of Stone** (Speed/precision vs Endurance/patience)

### 1. House Xil'raen
**Theme:** Shadows, forbidden magic, precision cruelty

**Visual Style:** Black-lacquer armor, sapphire fire, spider motifs, spell-etched skin sigils

**Personality:** Elegant, aloof, speaks with venomous calm. Every victory is leverage.

**Leader:** Matron Nalyth Xil'raen — A brilliant, cold matriarch whose mastery of shadow sorcery is legendary.

**Image:** `gauntlet_xilraen_1.webp`

**Rival:** House Zauvirr

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Shadow's Grace | Win without taking a single opportunity attack | `no_opportunity_attacks` |
| The Silenced | Prevent a specific enemy from casting a spell | `interrupt_spell` |
| Matron's Favor | Use stealth or misdirection in the arena | `use_stealth` |
| A Cut in the Dark | Deliver the killing blow to a marked enemy | `kill_marked_target` |

---

### 2. The Gloomforged Syndicate
**Theme:** Deep-forged weapons, brutal pragmatism, criminal enterprise

**Visual Style:** Molten-edge blacksteel, glowing cracks like cooling magma, heavy chains

**Personality:** Gruff, businesslike, completely transactional. Win = value. Lose = liability.

**Leader:** Forge-Boss Dranvek Malgrath — A duergar crime lord with a beard of ember-ash who treats champions like living investments.

**Image:** `gauntlet_gloomforged_syndicate_1.webp`

**Rival:** Emberbrand Legion

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Break Them | Shatter an enemy's weapon or shield | `destroy_equipment` |
| Iron Tribute | Take heavy damage (50%+ HP) but remain standing | `survive_heavy_damage` |
| Right Tool, Right Job | Defeat an enemy with their weakness (fire vs cold, etc) | `exploit_vulnerability` |
| Collection Run | Retrieve a marked piece of gear dropped during battle | `collect_item` |

---

### 3. The Consortium of the Deep Bloom
**Theme:** Myconid mysticism, fungal growth, spore-based prophecy

**Visual Style:** Bioluminescent mushrooms, drifting spores, pale green and violet architecture

**Personality:** Gentle, otherworldly, curious. Everything is "an experiment in growth."

**Leader:** Sporemother Lyu'thaea — A titanic myconid sovereign with a soothing telepathic voice that echoes as spores drift.

**Image:** `gauntlet_deep_bloom_1.webp`

**Rival:** Obsidian Choir

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Observe the Bloom | Use an unusual tactic to win | `unconventional_tactic` |
| Sporebound | Enter battle carrying a symbiotic fungal buff/debuff | `fungal_symbiosis` |
| Growth Through Adversity | Win after being afflicted with poison or exhaustion | `win_while_afflicted` |
| The Cycle Turns | Allow at least one enemy to revive before defeating them again | `defeat_revived_enemy` |

---

### 4. The Crystal Court of Daz'Kuur
**Theme:** Crystalline sorcery, refracted light, psionic nobility

**Visual Style:** Prismatic armor, fractured crystal growths, shimmering holographic sigils

**Personality:** Detached, regal, mathematically precise. Aesthetic perfection is everything.

**Leader:** Arch-Crystallier Thaelynn Daz'Kuur — A psion-noble whose skin is veined with luminous quartz; speaks in measured, melodic statements.

**Image:** `gauntlet_crystalcourt_1.webp`

**Rival:** Veins of Stone

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Refracted Victory | Strike three different enemies in one turn | `hit_three_enemies_one_turn` |
| Prism Dance | Avoid being hit for an entire round | `dodge_all_attacks_round` |
| Fault Line | Target the strongest enemy first | `attack_strongest_first` |
| Crystal of Choice | Take a risky but beautiful gambit (high style score reward) | `stylish_gambit` |

---

### 5. The Obsidian Choir
**Theme:** Necrotic liturgy, resonant magic, doom-chant rituals

**Visual Style:** Black glass armor, floating obsidian shards, harmonic runes, deep violet glow

**Personality:** Eerie, fanatical, speaks in choir-like plural pronouns.

**Leader:** Cantor-Prime Arruvien — A death-touched elf whose voice splits into multiple harmonics; believed to be partly undead.

**Image:** `gauntlet_obsidian_choir_1.webp`

**Rival:** Consortium of the Deep Bloom

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Harmonic Strike | Score a kill exactly three rounds into the battle | `kill_on_round_three` |
| Choir's Toll | Suffer a condition (frightened, blinded) and still win | `win_with_condition` |
| Dirge Echo | Finish the last foe using necrotic or thunder damage | `kill_with_necrotic_thunder` |
| A Voice for the Choir | Perform (skill check) for the crowd mid-battle | `performance_check` |

---

### 6. House Zauvirr
**Theme:** Prestige, perfection of form, aristocratic cruelty

**Visual Style:** Silver filigree, violet silks, spider-lace patterns, immaculate armor

**Personality:** Domineering, proud, flirtatious but deadly. Appearance matters as much as victory.

**Leader:** Lord Valas Zauvirr — A charismatic duelist who treats the arena as theater; equal parts gentleman and executioner.

**Image:** `gauntlet_Zauvirr_1.webp`

**Rival:** House Xil'raen

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Fang of Zauvirr | Defeat an enemy with a critical hit | `kill_with_crit` |
| Flawless Form | Win without a single missed attack | `no_missed_attacks` |
| House Pride | Taunt or humiliate the final surviving enemy | `taunt_last_enemy` |
| Silken Favor | End the fight standing adjacent to another chosen ally | `end_adjacent_to_ally` |

---

### 7. The Emberbrand Legion
**Theme:** Flame, dominion, oath-bound power (Efreeti/Arabian flavor)

**Visual Style:** Molten brass, burning sigils, red-gold desert silks, smoke-like embers

**Personality:** Proud, formal, intense. Treats warfare as honor and contract.

**Leader:** Ignivar Emberbrand — A massive efreeti commander whose presence radiates waves of heat and regal command.

**Image:** `gauntlet_emberbrand_legion_1.webp`

**Rival:** Gloomforged Syndicate

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Blazing Oath | Ignite an enemy (or battlefield effect) during the fight | `deal_fire_damage` |
| Heat of the Moment | Deal damage every round without fail | `damage_every_round` |
| Burn the Weakness | Exploit an enemy's elemental vulnerability | `exploit_fire_vulnerability` |
| Trial by Fire | Enter battle already wounded (below 75% HP) | `start_wounded` |

---

### 8. The Veins of Stone
**Theme:** Mineral spirits, subterranean guardians, slow eternal power

**Visual Style:** Stone-flesh humanoids, glowing mineral veins, rune-carved monoliths

**Personality:** Patient, impartial, ancient. They judge endurance over spectacle.

**Leader:** Boulder-Sage Haruum — A stoic stone giant mystic who speaks rarely, but when he does, he shakes the cavern.

**Image:** `gauntlet_veins_of_stone_1.webp`

**Rival:** Crystal Court of Daz'Kuur

**Combat Missions:**
| Mission | Description | Trigger |
|---------|-------------|---------|
| Stone's Endurance | Survive three rounds focused by enemy attacks | `survive_focused_attacks` |
| Crushing Weight | Grapple and pin a foe | `grapple_enemy` |
| Break the Fault | Shove or prone an enemy into a hazard | `shove_into_hazard` |
| The Long Watch | Stretch the battle to 10 rounds or longer | `battle_10_rounds` |

---

## 6. Faction Mission System Design

### Per-Player Selection
- Each player selects their faction/mission privately via their individual HUD
- Mission selection occurs before combat starts
- Players can choose to reveal or hide their choice from teammates
- One faction + one mission per player per combat

### Standing System
- **+10 Standing** with chosen faction on mission completion
- **-5 Standing** with rival faction on mission completion
- **Standing Thresholds:**
  - 50+: Favored (better shop prices, boon access)
  - 25-49: Friendly (standard interactions)
  - 0-24: Neutral (default starting point at 10)
  - -25 to -1: Unfriendly (worse prices)
  - -50 or below: Hostile (faction sends champions to fight party)

### Mission Rewards (Balanced ~50-100 GP equivalent)
- **Gold:** 25-50 GP
- **Items:** Common consumables or faction-themed trinkets
- **Boons:** Temporary buffs for next combat
- **Sponsor Tokens:** 1-3 tokens for faction-specific shop items

### Conflict Potential
Missions may be counterproductive to other players:
- "The Long Watch" conflicts with fast-kill strategies
- "Flawless Form" makes players avoid risky attacks
- "Iron Tribute" requires taking damage others might want to prevent
- "A Cut in the Dark" creates competition for specific kills
