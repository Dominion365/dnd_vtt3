# Shared Filter Components

Reusable filter UI components for the D&D 5e compendium filtering system.

## Components

### FilterSection

Collapsible filter group with header and content.

```jsx
import { FilterSection } from './components/shared/filters';

<FilterSection
  title="Creature Type"
  isExpanded={expandedSections.types}
  onToggle={() => toggleSection('types')}
  count={filters.types.length}
>
  {/* Filter content */}
</FilterSection>
```

**Props:**
- `title` (string, required): Section title
- `isExpanded` (boolean, required): Whether section is expanded
- `onToggle` (function, required): Callback when section is toggled
- `children` (ReactNode, required): Section content
- `count` (number|string, optional): Badge count for active filters

### FilterCheckboxGroup

Multi-select checkbox group with optional search functionality.

```jsx
import { FilterCheckboxGroup } from './components/shared/filters';

<FilterCheckboxGroup
  options={[
    { value: 'aberration', label: 'Aberration', count: 45 },
    { value: 'beast', label: 'Beast', count: 123 }
  ]}
  selectedValues={filters.types}
  onChange={(newTypes) => setFilters({ ...filters, types: newTypes })}
  searchable={true}
  label="Creature Types"
  showCheckAll={true}
/>
```

**Props:**
- `options` (Array, required): Array of `{ value, label, count? }` objects
- `selectedValues` (Array, required): Array of selected values
- `onChange` (function, required): Callback `(newSelectedValues) => void`
- `searchable` (boolean, optional): Show search input (default: false)
- `label` (string, required): Accessible label for the group
- `showCheckAll` (boolean, optional): Show Check All/Uncheck All buttons (default: false)

### FilterRangeInput

Min/max range input for numeric values.

```jsx
import { FilterRangeInput } from './components/shared/filters';

<FilterRangeInput
  min={0}
  max={30}
  value={filters.cr}
  onChange={(newCR) => setFilters({ ...filters, cr: newCR })}
  label="CR"
  step={0.125}
/>
```

**Props:**
- `min` (number, optional): Minimum allowed value (default: 0)
- `max` (number, optional): Maximum allowed value (default: 100)
- `value` (object, required): Current value `{ min: number|null, max: number|null }`
- `onChange` (function, required): Callback `(newValue) => void`
- `label` (string, required): Label for the range input
- `step` (number, optional): Step increment (default: 1)

### FilterRadioGroup

Single-select radio button group.

```jsx
import { FilterRadioGroup } from './components/shared/filters';

<FilterRadioGroup
  options={[
    { value: 'include', label: 'Include All' },
    { value: 'only', label: 'Show Only Homebrew' },
    { value: 'hide', label: 'Hide Homebrew' }
  ]}
  selectedValue={filters.homebrew}
  onChange={(newValue) => setFilters({ ...filters, homebrew: newValue })}
  label="Homebrew"
/>
```

**Props:**
- `options` (Array, required): Array of `{ value, label }` objects
- `selectedValue` (string, required): Currently selected value
- `onChange` (function, required): Callback `(newValue) => void`
- `label` (string, required): Accessible label for the group
- `name` (string, optional): Name attribute for radio group

## Utility Functions

Import from `src/utils/compendiumFilterUtils.js`:

```jsx
import {
  getActiveFilterCount,
  resetFilters,
  saveFiltersToStorage,
  loadFiltersFromStorage,
  mergeFilterChanges,
  hasActiveFilters,
  validateFilters,
  extractUniqueValues,
  buildFilterOptionsWithCounts
} from '../utils/compendiumFilterUtils';
```

### getActiveFilterCount(filters, defaultFilters)

Count active filters by comparing current filters to defaults.

```jsx
const activeCount = getActiveFilterCount(currentFilters, defaultFilters);
// Returns: number
```

### resetFilters(defaultFilters)

Reset filters to default values.

```jsx
const resetFilters = resetFilters(defaultFilters);
// Returns: deep copy of defaultFilters
```

### saveFiltersToStorage(key, filters)

Save filters to localStorage.

```jsx
saveFiltersToStorage('spellFilters', currentFilters);
```

### loadFiltersFromStorage(key, defaultFilters)

Load filters from localStorage with fallback to defaults.

```jsx
const filters = loadFiltersFromStorage('spellFilters', defaultFilters);
```

### mergeFilterChanges(currentFilters, changes)

Merge filter changes into current filter state.

```jsx
const updated = mergeFilterChanges(filters, { types: ['aberration', 'beast'] });
```

### hasActiveFilters(filters, defaultFilters)

Check if any filters are active (different from defaults).

```jsx
if (hasActiveFilters(filters, defaults)) {
  // Show reset button
}
```

### validateFilters(filters, constraints)

Validate filter values against constraints.

```jsx
const validated = validateFilters(filters, {
  cr: { min: 0, max: 30 },
  level: { min: 0, max: 20 }
});
```

### extractUniqueValues(items, property, flatten)

Extract unique values from array of objects.

```jsx
const schools = extractUniqueValues(spells, 'school');
// Returns: sorted array of unique values
```

### buildFilterOptionsWithCounts(items, property, labelFormatter)

Build filter options with counts.

```jsx
const options = buildFilterOptionsWithCounts(
  monsters,
  'source',
  (code) => sourceNames[code] || code
);
// Returns: [{ value: 'MM', label: 'Monster Manual', count: 350 }, ...]
```

## Example Usage

Complete filter panel example:

```jsx
import React, { useState } from 'react';
import {
  FilterSection,
  FilterCheckboxGroup,
  FilterRangeInput,
  FilterRadioGroup
} from './components/shared/filters';
import FloatingFilterWindow from './components/shared/FloatingFilterWindow';
import { getActiveFilterCount, resetFilters } from '../utils/compendiumFilterUtils';

const MyFilterPanel = ({ filters, setFilters, items, onClose, isOpen }) => {
  const [tempFilters, setTempFilters] = useState(filters);
  const [expandedSections, setExpandedSections] = useState({
    types: true,
    level: false
  });

  const defaultFilters = {
    search: '',
    types: [],
    level: { min: null, max: null },
    homebrew: 'include'
  };

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleReset = () => {
    setTempFilters(resetFilters(defaultFilters));
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Items"
      category="items"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredItems.length}
      totalCount={items.length}
      storageKey="itemFilter"
    >
      <FilterSection
        title="Type"
        isExpanded={expandedSections.types}
        onToggle={() => toggleSection('types')}
        count={tempFilters.types.length}
      >
        <FilterCheckboxGroup
          options={typeOptions}
          selectedValues={tempFilters.types}
          onChange={(types) => setTempFilters({ ...tempFilters, types })}
          searchable={true}
          label="Item Types"
        />
      </FilterSection>

      <FilterSection
        title="Level"
        isExpanded={expandedSections.level}
        onToggle={() => toggleSection('level')}
        count={tempFilters.level.min || tempFilters.level.max ? 1 : 0}
      >
        <FilterRangeInput
          min={0}
          max={20}
          value={tempFilters.level}
          onChange={(level) => setTempFilters({ ...tempFilters, level })}
          label="Level"
        />
      </FilterSection>
    </FloatingFilterWindow>
  );
};
```

## Accessibility Features

All components include:
- Keyboard navigation support
- ARIA attributes for screen readers
- Focus management
- Proper labeling
- High contrast styling
- Focus indicators

## Styling

Components use the existing FableCraft UI styling patterns:
- Glass morphism effects
- Gold accent colors (rgba(218, 165, 32))
- Dark backgrounds with transparency
- Smooth transitions
- Consistent spacing and typography