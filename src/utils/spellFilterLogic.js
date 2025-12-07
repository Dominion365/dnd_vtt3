/**
 * Spell Filter Logic
 * Handles spell-specific filtering operations
 */

/**
 * Get default spell filters
 * @returns {Object} Default filter state
 */
export const getDefaultSpellFilters = () => ({
  search: '',
  sources: [],
  schools: [],
  levels: [],
  castingTimes: [],
  ranges: [],
  components: {
    v: false,
    s: false,
    m: false,
    concentration: false
  },
  durations: [],
  classes: [],
  ritual: null, // null = any, true = only ritual, false = non-ritual
  concentration: null // null = any, true = only concentration, false = non-concentration
});

/**
 * School of magic code to display name mapping
 */
export const SCHOOL_NAMES = {
  'A': 'Abjuration',
  'C': 'Conjuration',
  'D': 'Divination',
  'E': 'Enchantment',
  'V': 'Evocation',
  'I': 'Illusion',
  'N': 'Necromancy',
  'T': 'Transmutation'
};

/**
 * Spell level display formatting
 */
export const formatSpellLevel = (level) => {
  if (level === 0) return 'Cantrip';
  const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
  return `${level}${suffix} Level`;
};

/**
 * Extract unique casting times from spells
 * @param {Array} spells - Array of spell objects
 * @returns {Array} Array of unique casting time strings
 */
export const extractCastingTimes = (spells) => {
  const times = new Set();
  spells.forEach(spell => {
    if (spell.time && Array.isArray(spell.time) && spell.time.length > 0) {
      const timeObj = spell.time[0];
      const timeStr = `${timeObj.number || 1} ${timeObj.unit || 'action'}`;
      times.add(timeStr);
    }
  });
  return Array.from(times).sort();
};

/**
 * Extract unique ranges from spells
 * @param {Array} spells - Array of spell objects
 * @returns {Array} Array of unique range strings
 */
export const extractRanges = (spells) => {
  const ranges = new Set();
  spells.forEach(spell => {
    if (spell.range && spell.range.distance) {
      const { type, amount } = spell.range.distance;
      if (type === 'self') {
        ranges.add('Self');
      } else if (type === 'touch') {
        ranges.add('Touch');
      } else if (type === 'sight') {
        ranges.add('Sight');
      } else if (type === 'unlimited') {
        ranges.add('Unlimited');
      } else if (type === 'special') {
        ranges.add('Special');
      } else if (amount && type === 'feet') {
        ranges.add(`${amount} feet`);
      } else if (amount && type === 'miles') {
        ranges.add(`${amount} miles`);
      }
    }
  });
  return Array.from(ranges).sort((a, b) => {
    // Custom sorting: Self, Touch, numeric distances, then special
    const order = ['Self', 'Touch', 'Sight', 'Unlimited', 'Special'];
    const aIdx = order.indexOf(a);
    const bIdx = order.indexOf(b);
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    // Parse numeric values for sorting
    const aNum = parseInt(a);
    const bNum = parseInt(b);
    if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
    return a.localeCompare(b);
  });
};

/**
 * Extract unique durations from spells
 * @param {Array} spells - Array of spell objects
 * @returns {Array} Array of unique duration strings
 */
export const extractDurations = (spells) => {
  const durations = new Set();
  spells.forEach(spell => {
    if (spell.duration && Array.isArray(spell.duration) && spell.duration.length > 0) {
      const durObj = spell.duration[0];
      if (durObj.type === 'instant') {
        durations.add('Instantaneous');
      } else if (durObj.type === 'timed') {
        const duration = durObj.duration;
        if (duration) {
          const durationStr = `${duration.amount || 1} ${duration.type || 'round'}${(duration.amount || 1) > 1 ? 's' : ''}`;
          durations.add(durationStr);
        }
      } else if (durObj.type === 'permanent') {
        durations.add('Until Dispelled');
      } else if (durObj.type === 'special') {
        durations.add('Special');
      }
    }
  });
  return Array.from(durations).sort();
};

/**
 * Extract unique class names from spells
 * @param {Array} spells - Array of spell objects
 * @returns {Array} Array of unique class names
 */
export const extractClasses = (spells) => {
  const classes = new Set();
  spells.forEach(spell => {
    if (spell.classes && spell.classes.fromClassList) {
      spell.classes.fromClassList.forEach(cls => {
        if (cls.name) classes.add(cls.name);
      });
    }
  });
  return Array.from(classes).sort();
};

/**
 * Apply spell filters to a list of spells
 * @param {Array} spells - Array of spell objects
 * @param {Object} filters - Filter state
 * @returns {Array} Filtered spell array
 */
export const applySpellFilters = (spells, filters) => {
  return spells.filter(spell => {
    // Search filter
    if (filters.search && !spell.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }

    // Source filter
    if (filters.sources.length > 0 && !filters.sources.includes(spell.source)) {
      return false;
    }

    // School filter
    if (filters.schools.length > 0 && !filters.schools.includes(spell.school)) {
      return false;
    }

    // Level filter
    if (filters.levels.length > 0 && !filters.levels.includes(spell.level)) {
      return false;
    }

    // Casting time filter
    if (filters.castingTimes.length > 0) {
      if (!spell.time || spell.time.length === 0) return false;
      const timeObj = spell.time[0];
      const timeStr = `${timeObj.number || 1} ${timeObj.unit || 'action'}`;
      if (!filters.castingTimes.includes(timeStr)) return false;
    }

    // Range filter
    if (filters.ranges.length > 0) {
      if (!spell.range || !spell.range.distance) return false;
      const { type, amount } = spell.range.distance;
      let rangeStr;
      if (type === 'self') rangeStr = 'Self';
      else if (type === 'touch') rangeStr = 'Touch';
      else if (type === 'sight') rangeStr = 'Sight';
      else if (type === 'unlimited') rangeStr = 'Unlimited';
      else if (type === 'special') rangeStr = 'Special';
      else if (amount && type === 'feet') rangeStr = `${amount} feet`;
      else if (amount && type === 'miles') rangeStr = `${amount} miles`;
      
      if (!rangeStr || !filters.ranges.includes(rangeStr)) return false;
    }

    // Component filters
    if (filters.components.v && !spell.components?.v) return false;
    if (filters.components.s && !spell.components?.s) return false;
    if (filters.components.m && !spell.components?.m) return false;

    // Duration filter
    if (filters.durations.length > 0) {
      if (!spell.duration || spell.duration.length === 0) return false;
      const durObj = spell.duration[0];
      let durationStr;
      if (durObj.type === 'instant') {
        durationStr = 'Instantaneous';
      } else if (durObj.type === 'timed') {
        const duration = durObj.duration;
        if (duration) {
          durationStr = `${duration.amount || 1} ${duration.type || 'round'}${(duration.amount || 1) > 1 ? 's' : ''}`;
        }
      } else if (durObj.type === 'permanent') {
        durationStr = 'Until Dispelled';
      } else if (durObj.type === 'special') {
        durationStr = 'Special';
      }
      
      if (!durationStr || !filters.durations.includes(durationStr)) return false;
    }

    // Class availability filter
    if (filters.classes.length > 0) {
      if (!spell.classes || !spell.classes.fromClassList) return false;
      const spellClasses = spell.classes.fromClassList.map(cls => cls.name);
      const hasMatchingClass = filters.classes.some(filterClass => 
        spellClasses.includes(filterClass)
      );
      if (!hasMatchingClass) return false;
    }

    // Ritual filter
    if (filters.ritual !== null) {
      const isRitual = spell.ritual === true || spell.meta?.ritual === true;
      if (isRitual !== filters.ritual) return false;
    }

    // Concentration filter
    if (filters.concentration !== null) {
      const hasConcentration = spell.duration?.[0]?.concentration === true;
      if (hasConcentration !== filters.concentration) return false;
    }

    // Concentration component filter
    if (filters.components.concentration) {
      const hasConcentration = spell.duration?.[0]?.concentration === true;
      if (!hasConcentration) return false;
    }

    return true;
  });
};

/**
 * Get filter options with counts from spell data
 * @param {Array} spells - Array of spell objects
 * @returns {Object} Filter options with counts
 */
export const getSpellFilterOptions = (spells) => {
  const options = {
    schools: [],
    levels: [],
    castingTimes: [],
    ranges: [],
    durations: [],
    classes: [],
    sources: []
  };

  // Count occurrences
  const schoolCounts = {};
  const levelCounts = {};
  const sourceCounts = {};

  spells.forEach(spell => {
    // School counts
    if (spell.school) {
      schoolCounts[spell.school] = (schoolCounts[spell.school] || 0) + 1;
    }

    // Level counts
    if (spell.level !== undefined) {
      levelCounts[spell.level] = (levelCounts[spell.level] || 0) + 1;
    }

    // Source counts
    if (spell.source) {
      sourceCounts[spell.source] = (sourceCounts[spell.source] || 0) + 1;
    }
  });

  // Build school options
  options.schools = Object.entries(SCHOOL_NAMES).map(([code, name]) => ({
    value: code,
    label: name,
    count: schoolCounts[code] || 0
  })).filter(opt => opt.count > 0);

  // Build level options
  options.levels = Array.from({ length: 10 }, (_, i) => ({
    value: i,
    label: formatSpellLevel(i),
    count: levelCounts[i] || 0
  })).filter(opt => opt.count > 0);

  // Extract other options
  options.castingTimes = extractCastingTimes(spells);
  options.ranges = extractRanges(spells);
  options.durations = extractDurations(spells);
  options.classes = extractClasses(spells);

  // Build source options
  options.sources = Object.entries(sourceCounts).map(([code, count]) => ({
    value: code,
    label: code,
    count
  })).sort((a, b) => a.label.localeCompare(b.label));

  return options;
};