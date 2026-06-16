# XPHB Gauntlet Mode Implementation Master Plan

## Scope
- **Gauntlet start**: Level 3 characters with subclass
- **Rules**: All 20 levels documented per class MD
- **No coding yet**: Pure documentation phase complete
- **Next Phase**: Code implementation (Act Mode confirmed)

## Common Implementation Requirements

### Popup System (All Classes)
**ClassFeatureChoicePopup.jsx** (moveable, resizable, top HUD 180° rotate):
- **Level 1 choices**: Divine Order (Cleric), Primal Order (Druid), etc.
- **Level 3**: Subclass selection (4 options/class)
- **ASI/Feat levels**: Feat selection from compendium
- **Combat choices**: Brutal Strike, Cunning Strike, Metamagic, etc.
- **Resource spends**: Confirm FP/Rage/Lay on Hands targets

**UI Specs**:
- Drag header to move
- Resize via HUD scaling setting
- Top player HUDs: `transform: rotate(180deg)`
- Searchable lists for beasts/spells/feats

### Data Structures (PlayerCharacter.js)
```js
class: 'Monk',
level: 3,
subclass: 'Warrior of Mercy',
features: [{
  name: 'Focus Points',
  uses: { max: getFocusPoints(level), current: max, reset: 'shortRest' }
}, ...],
```

### Combat Integration
- **Action Economy**: Update `ActionsTab.jsx`, `turnStateReducer.js`
- **Feature Buttons**: `characterActions.js` KNOWN_FEATURES expanded
- **AI**: `NewAIController.js` class-specific logic (Flurry low HP, Rage multi-enemy)
- **Reducers**: `specialActionsReducer.js` new cases (FLURRY_BLOWS, STUNNING_STRIKE)

### HUD Updates (GauntletPlayerHUD.jsx)
- Resource bars: FP, Rage uses, Sorcery Points, Lay on Hands pool
- Toggle buttons: Rage active, Wild Shape form
- Quick slots for subclass features

### Level Progression
- **Gauntlet leveling**: Level up popups add features/ASI
- **Templates**: `coopHeroes.js` level 3 w/ subclass, Divine Order, etc.
- **Unarmored Defense**: Fix AC calc all classes

## Per-Class Summary
See individual MDs:
- [Monk](XPHB_MONK_IMPLEMENTATION.md): Focus Points → Flurry/Patient/Step
- [Barbarian](XPHB_BARBARIAN_IMPLEMENTATION.md): Rage/Reckless/Brutal Strike
- [Cleric](XPHB_CLERIC_IMPLEMENTATION.md): Channel Divinity/Divine Order
- [Druid](XPHB_DRUID_IMPLEMENTATION.md): Wild Shape beasts + Primal Order
- [Fighter](XPHB_FIGHTER_IMPLEMENTATION.md): Action Surge/Second Wind
- [Paladin](XPHB_PALADIN_IMPLEMENTATION.md): Lay on Hands/Channel Divinity
- [Ranger](XPHB_RANGER_IMPLEMENTATION.md): Hunter's Mark uses
- [Rogue](XPHB_ROGUE_IMPLEMENTATION.md): Cunning Strike choices
- [Sorcerer](XPHB_SORCERER_IMPLEMENTATION.md): Sorcery Points/Metamagic
- [Wizard](XPHB_WIZARD_IMPLEMENTATION.md): Spellbook/Ritual Adept
- [Warlock](XPHB_WARLOCK_IMPLEMENTATION.md): Pact Magic/Invocations
- [Bard](XPHB_BARD_IMPLEMENTATION.md): Bardic Inspiration

## Testing Checklist
- [ ] Level 3 Gauntlet heroes load w/ subclass
- [ ] Combat: All features appear/use correctly
- [ ] AI uses class features appropriately
- [ ] Popups: All choices work, UI responsive
- [ ] Level up: Features added correctly

## Phase 2: Code Implementation Order
1. Update `coopHeroes.js` templates
2. Expand `characterActions.js` KNOWN_FEATURES
3. Create popup components
4. Update reducers/combat logic
5. HUD resource displays
6. AI updates
7. Testing/QA

**Documentation complete. Ready for code phase.**
