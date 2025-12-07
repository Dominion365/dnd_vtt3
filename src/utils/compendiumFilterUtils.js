/**
 * Compendium Filter Utilities
 * Shared utility functions for managing filter state across all compendium views
 */

/**
 * Count active filters by comparing current filters to defaults
 * @param {Object} filters - Current filter state
 * @param {Object} defaultFilters - Default filter state
 * @returns {number} Count of active (non-default) filters
 */
export const getActiveFilterCount = (filters, defaultFilters) => {
  let count = 0;

  Object.keys(filters).forEach(key => {
    const currentValue = filters[key];
    const defaultValue = defaultFilters[key];

    // Skip search field in active count
    if (key === 'search') return;

    // Handle array filters (e.g., sourcebooks, types, sizes)
    if (Array.isArray(currentValue)) {
      const defaultArray = Array.isArray(defaultValue) ? defaultValue : [];
      // Count as active if lengths differ or contents differ
      if (currentValue.length !== defaultArray.length) {
        count++;
      } else if (currentValue.length > 0) {
        const sorted1 = [...currentValue].sort();
        const sorted2 = [...defaultArray].sort();
        if (JSON.stringify(sorted1) !== JSON.stringify(sorted2)) {
          count++;
        }
      }
      return;
    }

    // Handle range objects (e.g., { min: null, max: null })
    if (typeof currentValue === 'object' && currentValue !== null && 'min' in currentValue && 'max' in currentValue) {
      const defaultRange = defaultValue || { min: null, max: null };
      if (currentValue.min !== defaultRange.min || currentValue.max !== defaultRange.max) {
        if (currentValue.min !== null || currentValue.max !== null) {
          count++;
        }
      }
      return;
    }

    // Handle nested objects (e.g., tags: { flying: false, legendary: false })
    if (typeof currentValue === 'object' && currentValue !== null) {
      const defaultObj = defaultValue || {};
      const hasActiveTag = Object.keys(currentValue).some(
        subKey => currentValue[subKey] !== (defaultObj[subKey] || false)
      );
      if (hasActiveTag) count++;
      return;
    }

    // Handle primitive values (string, number, boolean)
    if (currentValue !== defaultValue) {
      count++;
    }
  });

  return count;
};

/**
 * Reset filters to default values
 * @param {Object} defaultFilters - Default filter state
 * @returns {Object} Copy of default filters
 */
export const resetFilters = (defaultFilters) => {
  return JSON.parse(JSON.stringify(defaultFilters));
};

/**
 * Save filters to localStorage
 * @param {string} key - Storage key (e.g., 'spellFilters', 'itemFilters')
 * @param {Object} filters - Filter state to save
 */
export const saveFiltersToStorage = (key, filters) => {
  try {
    localStorage.setItem(key, JSON.stringify(filters));
  } catch (error) {
    console.error(`Failed to save filters to localStorage (${key}):`, error);
  }
};

/**
 * Load filters from localStorage
 * @param {string} key - Storage key (e.g., 'spellFilters', 'itemFilters')
 * @param {Object} defaultFilters - Default filter state to use if loading fails
 * @returns {Object} Loaded filters or defaults
 */
export const loadFiltersFromStorage = (key, defaultFilters) => {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Merge with defaults to ensure all properties exist
      return { ...defaultFilters, ...parsed };
    }
  } catch (error) {
    console.error(`Failed to load filters from localStorage (${key}):`, error);
  }
  return defaultFilters;
};

/**
 * Merge filter changes into current filter state
 * @param {Object} currentFilters - Current filter state
 * @param {Object} changes - Partial filter changes
 * @returns {Object} New filter state with changes applied
 */
export const mergeFilterChanges = (currentFilters, changes) => {
  return { ...currentFilters, ...changes };
};

/**
 * Check if any filters are active (different from defaults)
 * @param {Object} filters - Current filter state
 * @param {Object} defaultFilters - Default filter state
 * @returns {boolean} True if any filters are active
 */
export const hasActiveFilters = (filters, defaultFilters) => {
  return getActiveFilterCount(filters, defaultFilters) > 0;
};

/**
 * Validate filter values against constraints
 * @param {Object} filters - Filter state to validate
 * @param {Object} constraints - Validation constraints
 * @returns {Object} Validated and corrected filter state
 */
export const validateFilters = (filters, constraints = {}) => {
  const validated = { ...filters };

  // Validate range filters
  Object.keys(validated).forEach(key => {
    const value = validated[key];
    if (typeof value === 'object' && value !== null && 'min' in value && 'max' in value) {
      const constraint = constraints[key] || {};
      const absoluteMin = constraint.min ?? -Infinity;
      const absoluteMax = constraint.max ?? Infinity;

      // Ensure min/max are within absolute bounds
      if (value.min !== null) {
        validated[key].min = Math.max(absoluteMin, Math.min(value.min, absoluteMax));
      }
      if (value.max !== null) {
        validated[key].max = Math.max(absoluteMin, Math.min(value.max, absoluteMax));
      }

      // Ensure min <= max
      if (value.min !== null && value.max !== null && value.min > value.max) {
        validated[key].max = value.min;
      }
    }
  });

  return validated;
};

/**
 * Extract unique values from array of objects for filter options
 * @param {Array} items - Array of data items
 * @param {string} property - Property path to extract (supports nested with dot notation)
 * @param {boolean} flatten - Whether to flatten arrays
 * @returns {Array} Sorted array of unique values
 */
export const extractUniqueValues = (items, property, flatten = false) => {
  const values = new Set();

  items.forEach(item => {
    // Support nested properties with dot notation (e.g., 'type.name')
    const parts = property.split('.');
    let value = item;
    for (const part of parts) {
      if (value && typeof value === 'object') {
        value = value[part];
      } else {
        value = undefined;
        break;
      }
    }

    if (value !== undefined && value !== null) {
      if (flatten && Array.isArray(value)) {
        value.forEach(v => values.add(v));
      } else if (Array.isArray(value)) {
        values.add(JSON.stringify(value));
      } else {
        values.add(value);
      }
    }
  });

  return Array.from(values).sort();
};

/**
 * Build filter options with counts
 * @param {Array} items - Array of data items
 * @param {string} property - Property to count
 * @param {function} labelFormatter - Optional function to format labels
 * @returns {Array} Array of {value, label, count} objects
 */
export const buildFilterOptionsWithCounts = (items, property, labelFormatter = null) => {
  const counts = {};

  items.forEach(item => {
    const value = item[property];
    if (value !== undefined && value !== null) {
      const key = typeof value === 'object' ? JSON.stringify(value) : value;
      counts[key] = (counts[key] || 0) + 1;
    }
  });

  return Object.entries(counts).map(([value, count]) => ({
    value,
    label: labelFormatter ? labelFormatter(value) : value,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));
};