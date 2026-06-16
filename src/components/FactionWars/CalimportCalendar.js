/**
 * CalimportCalendar.js — Forgotten Realms Calendar Utility
 * 
 * The Harptos Calendar: 12 months × 30 days (3 tendays each) + 5 holidays = 365 days
 * Default start: 22nd of Ches (3rd month), 1492 DR
 */

// ═══════════════════════════════════════════════════════════════════════════════
// MONTHS
// ═══════════════════════════════════════════════════════════════════════════════

export const FR_MONTHS = [
    { index: 0, name: 'Hammer', aka: 'Deepwinter', season: 'Winter' },
    { index: 1, name: 'Alturiak', aka: 'The Claw of Winter', season: 'Winter' },
    { index: 2, name: 'Ches', aka: 'The Claw of Sunsets', season: 'Spring' },
    { index: 3, name: 'Tarsakh', aka: 'The Claw of Storms', season: 'Spring' },
    { index: 4, name: 'Mirtul', aka: 'The Melting', season: 'Spring' },
    { index: 5, name: 'Kythorn', aka: 'The Time of Flowers', season: 'Summer' },
    { index: 6, name: 'Flamerule', aka: 'Summertide', season: 'Summer' },
    { index: 7, name: 'Eleasis', aka: 'Highsun', season: 'Summer' },
    { index: 8, name: 'Eleint', aka: 'The Fading', season: 'Autumn' },
    { index: 9, name: 'Marpenoth', aka: 'Leaffall', season: 'Autumn' },
    { index: 10, name: 'Uktar', aka: 'The Rotting', season: 'Autumn' },
    { index: 11, name: 'Nightal', aka: 'The Drawing Down', season: 'Winter' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// HOLIDAYS (intercalary days between months)
// ═══════════════════════════════════════════════════════════════════════════════

export const FR_HOLIDAYS = [
    { name: 'Midwinter', afterMonth: 0, dayOfYear: 31, description: 'A time of feasts and celebration between Hammer and Alturiak.' },
    { name: 'Greengrass', afterMonth: 3, dayOfYear: 122, description: 'The official start of spring, celebrated with flower-decked parades.' },
    { name: 'Midsummer', afterMonth: 6, dayOfYear: 213, description: 'The longest day of the year, a time of music, love, and feasting.' },
    { name: 'Highharvesttide', afterMonth: 8, dayOfYear: 274, description: 'A harvest festival of feasting and thanksgiving.' },
    { name: 'Feast of the Moon', afterMonth: 10, dayOfYear: 335, description: 'Honoring the dead and celebrating ancestors.' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// DAY-OF-YEAR CONVERSION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Convert a dayOfYear (1–365) into a readable date object.
 * Accounts for intercalary holidays between months.
 * 
 * Layout: Hammer(30) + Midwinter(1) + Alturiak(30) + Ches(30) + Tarsakh(30)
 *        + Greengrass(1) + Mirtul(30) + Kythorn(30) + Flamerule(30) + Midsummer(1)
 *        + Eleasis(30) + Eleint(30) + Highharvesttide(1) + Marpenoth(30) + Uktar(30)
 *        + FeastOfMoon(1) + Nightal(30) = 365
 */
const CALENDAR_SEGMENTS = [
    { type: 'month', monthIndex: 0, days: 30 },   // Hammer: 1–30
    { type: 'holiday', holidayIndex: 0, days: 1 }, // Midwinter: 31
    { type: 'month', monthIndex: 1, days: 30 },    // Alturiak: 32–61
    { type: 'month', monthIndex: 2, days: 30 },    // Ches: 62–91
    { type: 'month', monthIndex: 3, days: 30 },    // Tarsakh: 92–121
    { type: 'holiday', holidayIndex: 1, days: 1 }, // Greengrass: 122
    { type: 'month', monthIndex: 4, days: 30 },    // Mirtul: 123–152
    { type: 'month', monthIndex: 5, days: 30 },    // Kythorn: 153–182
    { type: 'month', monthIndex: 6, days: 30 },    // Flamerule: 183–212
    { type: 'holiday', holidayIndex: 2, days: 1 }, // Midsummer: 213
    { type: 'month', monthIndex: 7, days: 30 },    // Eleasis: 214–243
    { type: 'month', monthIndex: 8, days: 30 },    // Eleint: 244–273
    { type: 'holiday', holidayIndex: 3, days: 1 }, // Highharvesttide: 274
    { type: 'month', monthIndex: 9, days: 30 },    // Marpenoth: 275–304
    { type: 'month', monthIndex: 10, days: 30 },   // Uktar: 305–334
    { type: 'holiday', holidayIndex: 4, days: 1 }, // Feast of the Moon: 335
    { type: 'month', monthIndex: 11, days: 30 },   // Nightal: 336–365
];

/**
 * Parse a dayOfYear (1-based) into a structured date.
 * @param {number} dayOfYear - Day of year (1–365)
 * @returns {{ isHoliday: boolean, holiday?: object, month?: object, dayOfMonth?: number, tenday?: number, dayOfYear: number }}
 */
export function parseDayOfYear(dayOfYear) {
    let remaining = dayOfYear;

    for (const segment of CALENDAR_SEGMENTS) {
        if (remaining <= segment.days) {
            if (segment.type === 'holiday') {
                return {
                    isHoliday: true,
                    holiday: FR_HOLIDAYS[segment.holidayIndex],
                    dayOfYear,
                };
            } else {
                const month = FR_MONTHS[segment.monthIndex];
                const dayOfMonth = remaining;
                const tenday = Math.ceil(dayOfMonth / 10); // 1, 2, or 3
                return {
                    isHoliday: false,
                    month,
                    dayOfMonth,
                    tenday,
                    dayOfYear,
                };
            }
        }
        remaining -= segment.days;
    }

    // Fallback (shouldn't happen for 1–365)
    return { isHoliday: false, month: FR_MONTHS[11], dayOfMonth: 30, tenday: 3, dayOfYear };
}

/**
 * Convert month index + day of month to dayOfYear.
 * @param {number} monthIndex - 0-based month index (0 = Hammer, 11 = Nightal)
 * @param {number} dayOfMonth - 1-based day within month (1–30)
 * @returns {number} dayOfYear (1–365)
 */
export function toDayOfYear(monthIndex, dayOfMonth) {
    let total = 0;
    for (const segment of CALENDAR_SEGMENTS) {
        if (segment.type === 'month' && segment.monthIndex === monthIndex) {
            return total + dayOfMonth;
        }
        total += segment.days;
    }
    return total; // fallback
}

// ═══════════════════════════════════════════════════════════════════════════════
// DEFAULT START DATE
// ═══════════════════════════════════════════════════════════════════════════════

/** Default start: 22nd of Ches (month index 2), 1492 DR */
export const DEFAULT_START_DAY = toDayOfYear(2, 22); // = 83
export const DEFAULT_START_YEAR = 1492;

// ═══════════════════════════════════════════════════════════════════════════════
// DISPLAY HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get a human-readable date string.
 * @param {number} dayOfYear 
 * @param {number} year 
 * @returns {string} e.g. "22nd of Ches, 1492 DR" or "Midwinter, 1492 DR"
 */
export function getDateString(dayOfYear, year) {
    const parsed = parseDayOfYear(dayOfYear);
    if (parsed.isHoliday) {
        return `${parsed.holiday.name}, ${year} DR`;
    }
    return `${getOrdinal(parsed.dayOfMonth)} of ${parsed.month.name}, ${year} DR`;
}

/**
 * Get short date string for compact display.
 * @returns {string} e.g. "22 Ches" or "Midwinter"
 */
export function getShortDateString(dayOfYear) {
    const parsed = parseDayOfYear(dayOfYear);
    if (parsed.isHoliday) {
        return parsed.holiday.name;
    }
    return `${parsed.dayOfMonth} ${parsed.month.name}`;
}

/**
 * Get the season for a given day.
 * @param {number} dayOfYear 
 * @returns {string} 'Winter', 'Spring', 'Summer', or 'Autumn'
 */
export function getSeason(dayOfYear) {
    const parsed = parseDayOfYear(dayOfYear);
    if (parsed.isHoliday) {
        // Holidays inherit season from the month before them
        const prevMonth = FR_MONTHS[parsed.holiday.afterMonth];
        return prevMonth?.season || 'Summer';
    }
    return parsed.month.season;
}

/**
 * Advance dayOfYear by N days, handling year rollover.
 * @param {number} dayOfYear 
 * @param {number} year 
 * @param {number} days - Number of days to advance (can be negative)
 * @returns {{ dayOfYear: number, year: number }}
 */
export function advanceDate(dayOfYear, year, days) {
    let newDay = dayOfYear + days;
    let newYear = year;

    while (newDay > 365) {
        newDay -= 365;
        newYear++;
    }
    while (newDay < 1) {
        newDay += 365;
        newYear--;
    }

    return { dayOfYear: newDay, year: newYear };
}

/**
 * Get ordinal suffix for a number (1st, 2nd, 3rd, etc.)
 */
function getOrdinal(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/**
 * Get all days in a month as an array for calendar grid display.
 * @param {number} monthIndex 
 * @returns {Array<{ dayOfMonth: number, dayOfYear: number }>}
 */
export function getMonthDays(monthIndex) {
    const days = [];
    const startDay = toDayOfYear(monthIndex, 1);
    for (let d = 0; d < 30; d++) {
        days.push({
            dayOfMonth: d + 1,
            dayOfYear: startDay + d,
        });
    }
    return days;
}

/**
 * Calculate elapsed days between a start and current dayOfYear + year.
 */
export function getElapsedDays(startDay, startYear, currentDay, currentYear) {
    return (currentYear - startYear) * 365 + (currentDay - startDay);
}
