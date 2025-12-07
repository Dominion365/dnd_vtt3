# Charactermancer "Your Hero Awaits" Summary Section - Architectural Plan

## Overview

The "Your Hero Awaits" section (Step 8: ReviewStep) serves as the final review screen in the Charactermancer wizard. This document outlines a comprehensive plan to transform the current placeholder implementation into a fully-featured character summary that displays all choices made during character creation.

---

## 1. Data Requirements

### 1.1 Data Sources by Step

The summary section must aggregate and display data from all previous wizard steps:

#### Step 1: Welcome/Method (`step1_method`)
- `creationMethod`: 'guided' | 'quick' | 'manual'
- `selectedTemplate`: template name if applicable

#### Step 2: Ability Scores (`step2_abilityScores`)
- `generationMethod`: 'standard' | 'pointBuy' | 'roll' | 'manual'
- `rollMethod`: '4d6drop1' | '3d6' | '2d6plus6' (if rolling)
- `abilityScores`: Object with base/bonus for each ability
  - strength, dexterity, constitution, intelligence, wisdom, charisma
- `assignedScoreIndexes`: Score assignment tracking

#### Step 3: Species/Race (`step3_species`)
- `species`: Full race data object
  - name, source, size, speed, creatureTypes
  - ability score increases
  - racial traits (entries)
  - language proficiencies
  - tool proficiencies
  - skill proficiencies
- `subrace`: Selected lineage/subrace name
- `choices`: User selections for race options
  - Languages, cantrips, feats, skills, tools

#### Step 4: Background (`step4_background`)
- `background`: Full background data object
  - name, source
  - skill proficiencies
  - tool proficiencies
  - language proficiencies
  - starting equipment
  - feature (name and description)
- `choices`: User selections for background options
  - Languages, tools
- `personalityTraits`: Optional personality selections
  - personalityTrait, ideal, bond, flaw, specialty

#### Step 5: Class (`step5_class`)
- `characterClass`: Full class data object
  - name, source, hit dice
  - saving throw proficiencies
  - armor/weapon proficiencies
  - spellcasting ability (if applicable)
  - class features at level 1
- `skills`: Array of selected skill proficiencies
- `equipment`: Selected equipment choices by index
- `subEquipment`: Sub-equipment choices (e.g., specific martial weapon)
- `lineage`: Selected subclass (if chosen at level 1)
- `features`: Class features
- `choices`: Additional class choices (fighting style, etc.)
- `spellcasting`: Cantrips and spells if applicable

#### Step 6: Equipment (`step6_equipment`)
- `method`: 'standard' | 'gold'
- `classChoices`: Equipment selections from class
- `startingGold`: Starting gold amount (if using gold method)

#### Step 7: Personalization (`step7_personalization`)
- `identity`:
  - name, alignment, deity, age, height, weight, eyes, skin, hair
- `personality`:
  - traits (array), ideals, bonds, flaws, backstory
- `images`:
  - portrait, token

### 1.2 Calculated/Derived Values

The summary should also display calculated values using functions from [`characterCalculations.js`](../src/utils/characterCalculations.js):

- **Final Ability Scores**: Base + racial bonuses
- **Ability Modifiers**: Calculated from final scores
- **Hit Points**: Max HP at level 1 (hit die max + CON modifier)
- **Armor Class**: Base 10 + DEX modifier (equipment not yet equipped)
- **Initiative**: DEX modifier
- **Proficiency Bonus**: +2 at level 1
- **Speed**: From race (walk, fly, swim, climb)
- **Passive Perception**: 10 + WIS modifier + proficiency (if proficient)

---

## 2. UI/UX Design

### 2.1 Layout Structure

The summary section should use a card-based layout organized into logical sections:

```
┌─────────────────────────────────────────────────────┐
│  CHARACTER HEADER                                    │
│  [Portrait] Name • Race • Class • Level 1           │
│  Alignment • Background                              │
└─────────────────────────────────────────────────────┘

┌───────────────────┐ ┌───────────────────┐
│ ABILITY SCORES    │ │ COMBAT STATS      │
│ ┌───┬───┬───┐     │ │ HP: XX            │
│ │STR│DEX│CON│     │ │ AC: XX            │
│ │ 16│ 14│ 15│     │ │ Initiative: +X    │
│ │+3 │+2 │+2 │     │ │ Speed: 30 ft.     │
│ ├───┼───┼───┤     │ │ Prof Bonus: +2    │
│ │INT│WIS│CHA│     │ └───────────────────┘
│ │ 10│ 12│ 8 │     │
│ │+0 │+1 │-1 │     │
│ └───┴───┴───┘     │
└───────────────────┘

┌─────────────────────────────────────────────────────┐
│ RACIAL TRAITS                                        │
│ • Darkvision (60 ft.)                               │
│ • Fey Ancestry                                       │
│ • Trance                                             │
│ Choices: High Elf Cantrip → Fire Bolt               │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ CLASS FEATURES                                       │
│ • Fighting Style: Defense                           │
│ • Second Wind                                        │
│ Skills: Athletics, Intimidation                     │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ BACKGROUND                                           │
│ Soldier                                              │
│ Feature: Military Rank                              │
│ Skills: Athletics, Intimidation                     │
│ Tools: Dice Set, Vehicles (land)                    │
│ Languages: Common, Dwarvish                         │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ PROFICIENCIES                                        │
│ Armor: Light, Medium, Heavy, Shields                │
│ Weapons: Simple, Martial                            │
│ Tools: Smith's Tools                                │
│ Saves: Strength, Constitution                       │
│ Languages: Common, Elvish, Dwarvish                 │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ EQUIPMENT                                            │
│ • Chain Mail                                         │
│ • Longsword                                          │
│ • Shield                                             │
│ • Light Crossbow + 20 bolts                         │
│ • Dungeoneer's Pack                                 │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ SPELLCASTING (if applicable)                        │
│ Spellcasting Ability: Intelligence                  │
│ Spell Save DC: 13 | Spell Attack: +5                │
│ Cantrips: Fire Bolt, Mage Hand, Prestidigitation    │
│ Prepared Spells: Magic Missile, Shield, Sleep       │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ PERSONALITY                                          │
│ Traits: I can stare down a hellhound...             │
│ Ideals: Greater Good                                 │
│ Bonds: Those who fight beside me...                 │
│ Flaws: I have trouble trusting...                   │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ APPEARANCE                                           │
│ Age: 30 | Height: 6'2" | Weight: 200 lbs            │
│ Eyes: Blue | Skin: Fair | Hair: Brown               │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                 [CREATE CHARACTER ✓]                 │
└─────────────────────────────────────────────────────┘
```

### 2.2 Visual Hierarchy

1. **Primary Focus**: Character name and core identity
2. **Secondary**: Ability scores and combat stats
3. **Tertiary**: Features, proficiencies, and equipment
4. **Supporting**: Personality and appearance details

### 2.3 Interactive Elements

- **Edit Buttons**: Each section should have a pencil icon to jump back to that step
- **Collapsible Sections**: For verbose content (traits, features)
- **Tooltips**: Hover over items for full descriptions
- **Print/Export Button**: Optional print-friendly view

### 2.4 Section Color Coding

Use subtle background tinting to distinguish sections:
- **Combat Stats**: Light red/orange tint
- **Racial Traits**: Light green tint
- **Class Features**: Light blue tint
- **Background**: Light purple tint
- **Equipment**: Light brown/tan tint

---

## 3. Component Architecture

### 3.1 Component Breakdown

```
ReviewStep/
├── ReviewStep.jsx                 # Main container component
├── ReviewStep.css                 # Component-specific styles
└── sections/
    ├── CharacterHeader.jsx        # Name, race, class, portrait
    ├── AbilityScoresPanel.jsx     # 6 ability scores with modifiers
    ├── CombatStatsPanel.jsx       # HP, AC, Initiative, Speed
    ├── RacialTraitsSection.jsx    # Race features and choices
    ├── ClassFeaturesSection.jsx   # Class features and choices
    ├── BackgroundSection.jsx      # Background info and feature
    ├── ProficienciesSection.jsx   # All proficiencies combined
    ├── EquipmentSection.jsx       # Starting equipment
    ├── SpellcastingSection.jsx    # Spells (conditional)
    ├── PersonalitySection.jsx     # Traits, ideals, bonds, flaws
    └── AppearanceSection.jsx      # Physical description
```

### 3.2 Main Component Interface

```jsx
// ReviewStep.jsx
function ReviewStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  const { dispatch } = useGame();
  
  // Calculated values using characterCalculations.js
  const calculatedData = useMemo(() => {
    return calculateCharacterSummary(state);
  }, [state]);
  
  const handleCreateCharacter = () => {
    const character = transformWizardStateToCharacter(state);
    dispatch({ type: 'CREATE_PLAYER_CHARACTER', payload: character });
    actions.resetState();
    actions.closeCharactermancer();
  };
  
  const handleEditSection = (stepNumber) => {
    actions.setStep(stepNumber);
  };
  
  return (
    <div className="review-step-container">
      <CharacterHeader 
        state={state}
        calculatedData={calculatedData}
        onEdit={() => handleEditSection(7)}
      />
      
      <div className="review-grid">
        <AbilityScoresPanel 
          abilityScores={calculatedData.finalAbilityScores}
          modifiers={calculatedData.modifiers}
          onEdit={() => handleEditSection(2)}
        />
        
        <CombatStatsPanel
          hitPoints={calculatedData.hitPoints}
          armorClass={calculatedData.armorClass}
          initiative={calculatedData.initiative}
          speed={calculatedData.speed}
          proficiencyBonus={calculatedData.proficiencyBonus}
        />
      </div>
      
      <RacialTraitsSection
        species={state.step3_species.species}
        subrace={state.step3_species.subrace}
        choices={state.step3_species.choices}
        onEdit={() => handleEditSection(3)}
      />
      
      {/* ... additional sections ... */}
      
      <CreateCharacterButton
        onConfirm={handleCreateCharacter}
        disabled={!isReadyToCreate(state)}
      />
    </div>
  );
}
```

### 3.3 Section Component Props Interface

```typescript
// TypeScript-style interface definitions

interface CharacterHeaderProps {
  state: CharactermancerState;
  calculatedData: CalculatedCharacterData;
  onEdit: () => void;
}

interface AbilityScoresPanelProps {
  abilityScores: {
    [ability: string]: { base: number; bonus: number };
  };
  modifiers: {
    [ability: string]: number;
  };
  onEdit: () => void;
}

interface CombatStatsPanelProps {
  hitPoints: { max: number; current: number };
  armorClass: { base: number; total: number };
  initiative: { bonus: number };
  speed: { walk: number; fly?: number; swim?: number };
  proficiencyBonus: number;
}

interface RacialTraitsSectionProps {
  species: RaceData | null;
  subrace: string | null;
  choices: { [choiceId: string]: UserChoice };
  onEdit: () => void;
}

interface ClassFeaturesSectionProps {
  characterClass: ClassData | null;
  skills: string[];
  features: Feature[];
  choices: { [choiceId: string]: any };
  lineage: string | null;
  onEdit: () => void;
}

interface BackgroundSectionProps {
  background: BackgroundData | null;
  choices: { [choiceId: string]: UserChoice };
  personalityTraits: PersonalityTraits;
  onEdit: () => void;
}

interface ProficienciesSectionProps {
  proficiencies: {
    armor: string[];
    weapons: string[];
    tools: string[];
    languages: string[];
    saves: string[];
    skills: string[];
  };
}

interface EquipmentSectionProps {
  equipment: { [choiceIndex: number]: string };
  subEquipment: { [key: string]: string };
  classData: ClassData | null;
  backgroundEquipment: any[];
  onEdit: () => void;
}

interface SpellcastingSectionProps {
  spellcasting: SpellcastingData | null;
  spellcastingAbility: string;
  spellSaveDC: number;
  spellAttackBonus: number;
  onEdit: () => void;
}

interface PersonalitySectionProps {
  personality: {
    traits: string[];
    ideals: string;
    bonds: string;
    flaws: string;
    backstory: string;
  };
  onEdit: () => void;
}

interface AppearanceSectionProps {
  appearance: {
    age: string;
    height: string;
    weight: string;
    eyes: string;
    skin: string;
    hair: string;
  };
  onEdit: () => void;
}
```

### 3.4 State Management

The ReviewStep uses the existing CharactermancerContext for state management. No additional state stores are needed, but the component should:

1. **Memoize Calculations**: Use `useMemo` for expensive calculations
2. **Derive Display Values**: Transform raw data into display-friendly formats
3. **Track Scroll Position**: Remember scroll position when navigating back

---

## 4. Integration Points

### 4.1 Navigation

#### Back to Edit
```jsx
const handleEditSection = (stepNumber) => {
  // Save current scroll position
  sessionStorage.setItem('review_scroll', window.scrollY);
  
  // Navigate to step
  actions.setStep(stepNumber);
};
```

#### Return to Review
When returning from editing, the Charactermancer should scroll back to the appropriate section.

### 4.2 Character Creation Flow

```jsx
const handleCreateCharacter = async () => {
  try {
    // 1. Transform wizard state to character
    const character = transformWizardStateToCharacter(state);
    
    // 2. Dispatch to GameContext
    dispatch({
      type: 'CREATE_PLAYER_CHARACTER',
      payload: character
    });
    
    // 3. Clear draft from localStorage
    localStorage.removeItem('charactermancer_draft');
    
    // 4. Reset wizard state
    actions.resetState();
    
    // 5. Close charactermancer
    actions.closeCharactermancer();
    
    // 6. Show success notification (using toast system)
    showToast({
      type: 'success',
      message: `${character.name} has been created successfully!`,
      duration: 5000
    });
    
    // 7. Optional: Open character sheet
    dispatch({
      type: 'OPEN_CHARACTER_SHEET',
      payload: character.id
    });
    
  } catch (error) {
    console.error('Failed to create character:', error);
    showToast({
      type: 'error',
      message: 'Failed to create character. Please check console for details.',
      duration: 8000
    });
  }
};
```

### 4.3 Validation Before Creation

```jsx
const isReadyToCreate = (state) => {
  // Check all required fields
  const checks = [
    state.step7_personalization.identity.name?.length >= 2,
    state.step7_personalization.identity.alignment,
    state.step3_species.species !== null,
    state.step4_background.background !== null,
    state.step5_class.characterClass !== null,
    Object.values(state.step2_abilityScores.abilityScores).every(
      ability => ability.base > 0
    )
  ];
  
  return checks.every(check => check === true);
};
```

### 4.4 Footer Button Integration

The Charactermancer footer shows "Create Character ✓" on step 8. The click handler should be delegated to ReviewStep's internal handler:

```jsx
// In Charactermancer.jsx footer
{state.currentStep === 8 && (
  <button
    className="nav-button create-button"
    onClick={() => {
      // Trigger ReviewStep's create handler via ref or callback
      reviewStepRef.current?.handleCreateCharacter();
    }}
    disabled={!isReadyToCreate(state)}
  >
    Create Character ✓
  </button>
)}
```

---

## 5. Edge Cases

### 5.1 Optional Features Not Selected

Some choices are optional and may not be selected:

- **Deity**: May be empty
- **Personality Traits**: From background, may be skipped
- **Backstory**: May be empty
- **Portrait/Token**: May not be uploaded

**Handling Strategy**: Use conditional rendering with fallback text:
```jsx
{deity ? deity : <span className="not-specified">Not specified</span>}
```

### 5.2 Multiclass Considerations

While not currently implemented, the architecture should support future multiclassing:

- Display multiple class entries with levels
- Combine hit dice from multiple classes
- Show features per class
- Calculate proper spell slots for multiclass spellcasters

### 5.3 Variant Rules

#### Custom Lineage
Some races allow flexible ability score assignment. Display the user's choices.

#### Customizing Your Origin (Tasha's)
If implemented, show reassigned proficiencies clearly marked.

#### Feat Selection
Races like Variant Human or those with feat choices should display:
- Feat name
- Feat benefits
- Any feat-granted proficiencies or abilities

### 5.4 Spellcasting Variants

- **Known Spells**: Bards, Rangers, Sorcerers, Warlocks
- **Prepared Spells**: Clerics, Druids, Paladins, Wizards
- **Cantrip-Only**: Some races grant cantrips
- **Ritual Casting**: Show ritual caster indicator

### 5.5 Equipment Type Choices

When equipment choices include types (e.g., "any martial weapon"), display:
- The specific item selected
- Any sub-choices made

Example:
```
Equipment Choice 1: (a) Chain mail
Equipment Choice 2: (a) Martial weapon → Longsword
```

### 5.6 Missing or Incomplete Data

If the user navigates directly to ReviewStep without completing prior steps:
- Show warning for each incomplete section
- Disable the Create Character button
- Provide edit links to incomplete steps

---

## 6. Styling Approach

### 6.1 Consistency with Existing Patterns

The summary section must maintain visual consistency with the existing Charactermancer styling defined in:
- [`Charactermancer.css`](../src/components/Charactermancer/Charactermancer.css)
- [`StepStyles.css`](../src/components/Charactermancer/steps/StepStyles.css)

Key styling patterns to follow:
- **Color Palette**: Browns (#654321, #8b7355), golds (#d4af37), parchment backgrounds
- **Border Styles**: 2-3px solid borders with border-radius: 6-8px
- **Typography**: 'Cinzel' for headers, system fonts for body
- **Transitions**: 0.2-0.3s ease for hover effects

### 6.2 Section Card Styling

```css
.review-section {
  background: rgba(255, 255, 255, 0.5);
  border: 2px solid #8b7355;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  position: relative;
}

.review-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 2px solid #8b7355;
}

.review-section-title {
  font-family: 'Cinzel', 'Georgia', serif;
  font-size: 20px;
  font-weight: bold;
  color: #654321;
  margin: 0;
}

.review-section-edit {
  background: none;
  border: none;
  color: #8b7355;
  cursor: pointer;
  font-size: 18px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.review-section-edit:hover {
  background: rgba(212, 175, 55, 0.2);
  color: #d4af37;
}
```

### 6.3 Print-Friendly Styles

```css
@media print {
  .charactermancer-overlay {
    position: static;
    background: none;
  }
  
  .charactermancer-modal {
    box-shadow: none;
    border: none;
    max-height: none;
    overflow: visible;
  }
  
  .charactermancer-header,
  .charactermancer-footer,
  .review-section-edit {
    display: none !important;
  }
  
  .review-section {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  
  .review-step-container {
    padding: 0;
  }
}
```

### 6.4 Responsive Design

```css
/* Two-column layout for larger screens */
.review-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

/* Stack on mobile */
@media (max-width: 768px) {
  .review-grid {
    grid-template-columns: 1fr;
  }
  
  .review-section {
    padding: 15px;
  }
  
  .ability-scores-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 480px) {
  .ability-scores-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
```

### 6.5 Ability Score Display

```css
.ability-scores-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

.ability-score-box {
  background: rgba(255, 255, 255, 0.7);
  border: 2px solid #8b7355;
  border-radius: 6px;
  padding: 10px;
  text-align: center;
}

.ability-score-label {
  font-size: 12px;
  font-weight: 600;
  color: #8b7355;
  text-transform: uppercase;
  margin-bottom: 5px;
}

.ability-score-value {
  font-size: 24px;
  font-weight: bold;
  color: #654321;
}

.ability-score-modifier {
  font-size: 14px;
  font-weight: 600;
  color: #4a7c59;
  margin-top: 2px;
}
```

### 6.6 Combat Stats Display

```css
.combat-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}

.combat-stat-item {
  background: rgba(212, 175, 55, 0.1);
  border: 2px solid #d4af37;
  border-radius: 6px;
  padding: 12px;
  text-align: center;
}

.combat-stat-label {
  font-size: 12px;
  font-weight: 600;
  color: #8b7355;
  text-transform: uppercase;
}

.combat-stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #654321;
}
```

---

## 7. Implementation Plan

### Phase 1: Core Structure
1. Create section sub-components folder structure
2. Implement CharacterHeader component
3. Implement AbilityScoresPanel component
4. Implement CombatStatsPanel component

### Phase 2: Feature Sections
5. Implement RacialTraitsSection with choice display
6. Implement ClassFeaturesSection with skills display
7. Implement BackgroundSection with feature display
8. Implement ProficienciesSection (aggregated view)

### Phase 3: Equipment and Spells
9. Implement EquipmentSection with equipment parsing
10. Implement SpellcastingSection (conditional)
11. Add equipment tooltips and item info

### Phase 4: Personalization
12. Implement PersonalitySection
13. Implement AppearanceSection
14. Add portrait display (if uploaded)

### Phase 5: Polish and Integration
15. Add edit buttons and navigation
16. Implement print-friendly styles
17. Add loading states and error handling
18. Test all edge cases
19. Performance optimization (memoization)

---

## 8. Helper Functions Needed

### 8.1 Summary Calculation Function

```javascript
// src/utils/characterSummaryCalculations.js

export function calculateCharacterSummary(wizardState) {
  const {
    step2_abilityScores,
    step3_species,
    step4_background,
    step5_class,
    step6_equipment,
    step7_personalization
  } = wizardState;
  
  // Get racial ability bonuses
  const racialBonuses = extractRacialAbilityBonuses(
    step3_species.species,
    step3_species.subrace,
    step3_species.choices
  );
  
  // Calculate final scores
  const finalAbilityScores = calculateFinalAbilityScores(
    step2_abilityScores.abilityScores,
    racialBonuses
  );
  
  // Calculate modifiers
  const modifiers = calculateAllModifiers(finalAbilityScores);
  
  // Calculate derived stats
  const hitPoints = calculateInitialHP(
    step5_class.characterClass,
    modifiers.constitution
  );
  
  const speed = calculateSpeed(step3_species.species);
  const proficiencyBonus = 2; // Level 1
  
  // Compile proficiencies
  const proficiencies = compileAllProficiencies(
    step3_species,
    step4_background,
    step5_class
  );
  
  // Parse equipment choices
  const equipment = parseEquipmentChoices(
    step5_class,
    step6_equipment,
    step4_background
  );
  
  return {
    finalAbilityScores,
    modifiers,
    hitPoints,
    armorClass: { base: 10, total: 10 + modifiers.dexterity },
    initiative: { bonus: modifiers.dexterity },
    speed,
    proficiencyBonus,
    proficiencies,
    equipment,
    passivePerception: 10 + modifiers.wisdom + 
      (proficiencies.skills.includes('Perception') ? proficiencyBonus : 0)
  };
}
```

### 8.2 Equipment Parsing Function

```javascript
export function parseEquipmentChoices(step5_class, step6_equipment, step4_background) {
  const items = [];
  
  // Parse class equipment choices
  if (step5_class.characterClass?.startingEquipment?.defaultData) {
    const choices = extractClassChoices(step5_class.characterClass);
    const equipmentChoices = choices.filter(c => c.type === 'equipment');
    
    equipmentChoices.forEach((choice, index) => {
      const selectedKey = step5_class.equipment?.[index];
      if (selectedKey) {
        const selectedOption = choice.optionDetails.find(
          opt => opt.id === selectedKey
        );
        if (selectedOption) {
          items.push({
            choiceIndex: index + 1,
            optionKey: selectedKey,
            items: selectedOption.items || [],
            label: selectedOption.label
          });
        }
      }
    });
  }
  
  // Add background equipment
  if (step4_background.background?.startingEquipment) {
    items.push({
      source: 'background',
      items: step4_background.background.startingEquipment
    });
  }
  
  return items;
}
```

### 8.3 Proficiency Compilation Function

```javascript
export function compileAllProficiencies(step3_species, step4_background, step5_class) {
  const proficiencies = {
    armor: [],
    weapons: [],
    tools: [],
    languages: ['Common'],
    saves: [],
    skills: []
  };
  
  // Class proficiencies
  const classData = step5_class.characterClass;
  if (classData?.startingProficiencies) {
    const profs = classData.startingProficiencies;
    proficiencies.armor = profs.armor || [];
    proficiencies.weapons = profs.weapons || [];
    proficiencies.tools = [...(profs.tools || [])];
  }
  
  // Class saving throws
  proficiencies.saves = classData?.proficiency || [];
  
  // Class skills
  proficiencies.skills = [...(step5_class.skills || [])];
  
  // Background skills
  const bgData = step4_background.background;
  if (bgData?.skillProficiencies) {
    bgData.skillProficiencies.forEach(skillProf => {
      Object.keys(skillProf).forEach(skill => {
        if (skillProf[skill] === true && !proficiencies.skills.includes(skill)) {
          proficiencies.skills.push(capitalizeFirst(skill));
        }
      });
    });
  }
  
  // Background tools and languages
  if (bgData?.toolProficiencies) {
    // Parse tool proficiencies
  }
  if (bgData?.languageProficiencies) {
    // Parse language proficiencies
  }
  
  // Race languages and proficiencies
  const raceData = step3_species.species;
  if (raceData?.languageProficiencies) {
    // Parse racial languages
  }
  
  // Choices from race/background
  const addChoices = (choices, type) => {
    Object.values(choices).forEach(choice => {
      if (choice.type === type && choice.selections) {
        choice.selections.forEach(sel => {
          if (!proficiencies[type + 's'].includes(sel)) {
            proficiencies[type + 's'].push(sel);
          }
        });
      }
    });
  };
  
  addChoices(step3_species.choices || {}, 'language');
  addChoices(step3_species.choices || {}, 'tool');
  addChoices(step4_background.choices || {}, 'language');
  addChoices(step4_background.choices || {}, 'tool');
  
  // Remove duplicates and sort
  Object.keys(proficiencies).forEach(key => {
    proficiencies[key] = [...new Set(proficiencies[key])].sort();
  });
  
  return proficiencies;
}
```

---

## 9. Accessibility Considerations

### 9.1 Keyboard Navigation
- All edit buttons should be focusable
- Create Character button should be the natural tab target
- Section headers should have appropriate heading levels (h2, h3)

### 9.2 Screen Reader Support
- Use semantic HTML (sections, articles, lists)
- Add aria-labels for icon buttons
- Provide text alternatives for visual indicators

### 9.3 Color Contrast
- Ensure text meets WCAG AA standards
- Don't rely solely on color to convey information
- Provide icons alongside colored indicators

---

## 10. Future Enhancements

### 10.1 Export Options
- PDF export with formatted character sheet
- JSON export for backup/transfer
- Print optimization

### 10.2 Sharing
- Generate shareable link
- Copy to clipboard
- Social media preview

### 10.3 Comparison View
- Compare with other characters
- Show differences from previous edits

### 10.4 Quick Edit Mode
- Inline editing without leaving review
- Immediate recalculation on change

---

## 11. Testing Strategy

### 11.1 Unit Tests
- Test all calculation functions
- Test edge cases for missing data
- Test proficiency compilation

### 11.2 Integration Tests
- Test navigation flow
- Test character creation
- Test state persistence

### 11.3 Visual Tests
- Screenshot comparison
- Responsive breakpoints
- Print preview

### 11.4 Accessibility Tests
- Keyboard navigation
- Screen reader compatibility
- Color contrast

---

## Conclusion

This architectural plan provides a comprehensive roadmap for implementing the "Your Hero Awaits" summary section. The design prioritizes:

1. **Completeness**: Displaying all character choices in an organized manner
2. **Usability**: Easy navigation back to edit previous choices
3. **Consistency**: Following existing Charactermancer design patterns
4. **Maintainability**: Clean component architecture with clear interfaces
5. **Extensibility**: Supporting future features like multiclassing

The implementation should follow the phased approach, starting with core structure and progressively adding detail sections. Each component should be thoroughly tested before moving to the next phase.