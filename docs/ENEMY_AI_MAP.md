# Enemy AI Map

## Active Turn Path

Enemy turns currently run through the newer AI stack:

1. `src/hooks/useAIOrchestrator.js` notices that the current combatant is an enemy and calls `NewAIController`.
2. `src/systems/AIController.js` is a compatibility wrapper that delegates to `executeNewAITurn`.
3. `src/systems/ai/NewAIController.js` drives the turn:
   - loads or finds the monster AI profile,
   - refreshes recharge abilities,
   - builds perception and picks a target,
   - runs a behavior tree,
   - scores available monster actions,
   - executes attacks, saves, spells, multiattacks, bonus actions, start-of-turn traits, and some reactions.

`src/systems/EnemyAI.js` still exists, but it is the older grid-behavior implementation. It maps simple roles to behaviors like aggressive melee, cautious ranged, flanker, berserker, pack hunter, and defensive. The active combat path does not primarily use it anymore.

## Data Sources

Monster AI pulls behavior from several places:

- `src/data/ai_profiles/**/*.json`: per-monster generated profile data, including role, weights, behavior tree, target priorities, retreat threshold, preferred distance, and flags like `avoid_oas`, `hit_and_run`, `relentless`, `aoe_focus`, and `seek_flanking`.
- `src/data/monster_playbooks/mm_playbooks.json`: exact-name tactical playbooks for all 450 original Monster Manual (`MM`) monsters. These are used only for MM monsters, or for name-only tokens that lost source metadata. Other sourcebooks and custom monsters fall back to profile/archetype behavior.
- `src/data/monster_playbooks/mm_action_text.json`: readable Monster Manual action text split away from the tactical playbooks so the AI bundle does not need to import descriptive text during combat decisions.
- `src/data/monster_playbooks/mmActionTextLoader.js`: lazy helper for UI/tooltips or future narration code that needs MM action `rulesText` without statically importing it into combat AI.
- `src/models/AIProfile.js`: hardcoded fallback profiles and profile-loading helpers.
- `src/utils/AIProfileLoader.js`: lazy-loads JSON profiles by monster name, ID, or generic type.
- Monster stat blocks on the token/template: traits, actions, bonus actions, reactions, spellcasting, senses, type, speed, hit points, and conditions.
- `src/utils/ActionParser.js`: turns 5etools-style action text into executable runtime actions with range, reach, attack bonus, damage, saves, conditions, recharge limits, and bonus-action tags.

## Decision Layers

The active AI now works in these layers:

1. Perception: collect visible, living, non-hidden player targets inside monster senses and line of sight.
2. Exact MM playbook: if the monster is from `MM`, load its individual playbook by name.
3. Target scoring: choose the best target for this monster instead of always choosing nearest after resistance sorting.
4. Playbook action rules: exact MM monsters bias their real named actions using per-action intent, target priorities, opening actions, and spend rules.
5. Behavior tree: choose the high-level turn branch, such as retreat, attack, approach, caster logic, or idle.
6. Action scoring: score legal in-range actions by damage, hit chance, save chance, conditions, range, monster type, tactics, and action tags.
7. Movement: approach only as far as the monster needs, including ranged/caster preferred distance and multiattack component range.
8. Execution: run attacks, save actions, multiattacks, bonus actions, recharge tracking, and popups/chat messages.

## Monster Individuality

`NewAIController` now infers a combat profile from the explicit AI profile plus the monster stat block:

- Beasts: prefer isolated or wounded prey, melee attacks, and pack/flanking setups.
- Dragons: value clustered targets, breath/line/cone actions, frightening/control openers, and caster threats.
- Fiends: prefer wounded, isolated, or spellcasting targets and favor poison/fire/necrotic pressure and hit-and-run tools.
- Undead: lean into relentless closest-target pressure, with extra value for life drain, energy drain, and necrotic attacks.
- Constructs: favor direct, reliable attacks and closest/high-pressure targets.
- Oozes: favor closest or clustered targets, engulf-style actions, and acid damage.
- Humanoids: behave more tactically, with extra interest in casters, healers, and wounded targets.
- Giants: prefer close-range pressure and wounded/nearby enemies.
- Aberrations: prefer spellcasters, isolated targets, psychic damage, and control effects.
- Casters/controllers from any type: prefer spell-like, save-based, and condition-inflicting actions.

These biases are layered on top of legality checks, range checks, damage estimates, save DCs, recharge availability, and target vulnerability/resistance.

## Monster Manual Skill Intent

The action scorer also recognizes common original Monster Manual/XMM ability families by name and action text:

- Breath weapons, cones, and lines: prefer clustered targets and spend recharge attacks more readily when multiple creatures can be hit.
- Frightful Presence and fear auras: prefer opening against several valid, not-yet-frightened targets.
- Web, restraining, and ensnaring actions: prefer spellcasters, isolated targets, low-save targets, and targets near monster allies.
- Petrifying Gaze: avoids already petrified or immune targets and prioritizes high-value targets that are likely to fail.
- Mind Blast: prefers clustered targets, spellcasters, and low-Int-save targets.
- Eye Rays: treated as high-value control/offense and prefers high-value or weakened targets.
- Engulf and Swallow: prefer adjacent, grappled, restrained, or wounded targets.
- Life Drain and Energy Drain: prefer wounded or high-value living targets.
- Paralysis, poison, grapple, tentacle, and constrict effects: avoid already affected or immune targets and prefer targets that the condition meaningfully disrupts.

These skill intents are generic enough to cover the classic Monster Manual roster without requiring a bespoke script per monster. Per-monster JSON profiles can still override the broad behavior when a specific creature needs a sharper personality.

## Exact Monster Manual Playbooks

`mm_playbooks.json` gives each original MM monster a data-driven bespoke script:

- `personality`: exact behavioral tags such as `web_then_bite`, `hovering_controller`, `life_drain_commander`, or generated trait tags.
- `targetPriorities`: exact priorities for that monster, such as `low_int_save`, `not_restrained`, `grappled_or_restrained`, `humanoid`, `living`, or `clustered`.
- `preferredDistance`: how far the monster prefers to fight before fallback archetype movement kicks in.
- `openingActions`: named actions the monster is more likely to use early if the tactical situation fits.
- `actionRules`: one rule per real MM action, with intent, target priorities, range style, save/recharge spending, score bonus, and score multiplier.
- `mm_action_text.json`: companion lookup for the action's readable `rulesText`, keyed by monster and action name.

The controller applies these playbooks before archetype behavior. If the monster is not from `MM`, or no exact playbook exists, the Dragon/Aberration/Giant/Undead/etc. archetype logic remains the main behavior source.

Examples:

- Goblin: skirmishes at range with Shortbow and avoids melee.
- Kobold: looks for flanking and Pack Tactics-style focus.
- Ghoul: favors Claws to paralyze first, then Bite into controlled or weak prey.
- Wight: favors Life Drain against living, wounded, or high-value targets.
- Troll: acts as a regenerating brute with nearly no retreat instinct.
- Medusa/Basilisk: prioritize petrification pressure against non-petrified, low-Con-save targets.
- Beholder: stays at range, strongly favors Eye Rays, and avoids wasting turns on Bite unless forced.
- Mind Flayer: prioritizes Mind Blast clusters and Tentacles/Extract Brain when the target state allows.
- Gelatinous Cube/Mimic: prioritize engulf/grapple setup, then consume controlled targets.
- Vampire: uses Charm or grapple setup before Bite.

## Main Tuning Points

- Per-monster personality: edit `src/data/ai_profiles/<type>/<monster>.json`.
- Generic type behavior: edit `getMonsterCombatProfile()` in `src/systems/ai/NewAIController.js`.
- Target choice: edit `scoreTargetForMonster()` in `src/systems/ai/NewAIController.js`.
- Action preference: edit `applyMonsterActionBias()` in `src/systems/ai/NewAIController.js`.
- Parsed action capabilities: edit `src/utils/ActionParser.js`.
- Legacy behavior mapping: edit `src/systems/EnemyAI.js` only if a legacy caller still uses it.
