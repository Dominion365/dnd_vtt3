/**
 * Health display utilities for role-based monster HP visibility
 */

/**
 * Determines the health state description based on HP percentage
 * @param {number} currentHp - Current hit points
 * @param {number} maxHp - Maximum hit points
 * @returns {string} - Health state description
 */
export function getHealthState(currentHp, maxHp) {
  if (currentHp <= 0) return 'Dead';
  if (currentHp === maxHp) return 'Full Health';

  const percentage = (currentHp / maxHp) * 100;

  if (percentage > 75) return 'Healthy';
  if (percentage > 50) return 'Wounded';
  if (percentage > 25) return 'Heavily Wounded';
  if (percentage > 0) return 'Near Death';

  return 'Critical';
}

/**
 * Formats monster HP display based on user role
 * @param {number} currentHp - Current hit points
 * @param {number} maxHp - Maximum hit points
 * @param {string} userRole - User's role (gamemaster, player, etc.)
 * @param {boolean} showExactHpToPlayers - Whether to bypass role restrictions
 * @returns {object} - Formatted display data
 */
export function formatMonsterHp(currentHp, maxHp, userRole, showExactHpToPlayers = false) {
  // Gamemasters see exact numbers
  // null role = single-player mode = full GM privileges
  if (showExactHpToPlayers || userRole === 'gamemaster' || userRole === null || userRole === undefined) {
    return {
      display: `${currentHp}/${maxHp}`,
      percentage: (currentHp / maxHp) * 100,
      state: getHealthState(currentHp, maxHp),
      showExact: true
    };
  }

  // Other roles see only state
  return {
    display: getHealthState(currentHp, maxHp),
    percentage: (currentHp / maxHp) * 100,
    state: getHealthState(currentHp, maxHp),
    showExact: false
  };
}

/**
 * Gets color coding for health states
 * @param {string} healthState - The health state
 * @returns {string} - CSS color value
 */
export function getHealthColor(healthState) {
  const colorMap = {
    'Dead': '#666666',
    'Full Health': '#00ff00',
    'Healthy': '#44ff44',
    'Wounded': '#ffff00',
    'Heavily Wounded': '#ff8800',
    'Near Death': '#ff4400',
    'Critical': '#ff0000'
  };

  return colorMap[healthState] || '#ffffff';
}

/**
 * Checks if user can see exact monster HP
 * @param {string} userRole - User's role
 * @param {boolean} showExactHpToPlayers - GM override setting
 * @returns {boolean} - Whether to show exact HP
 */
export function canSeeExactMonsterHp(userRole, showExactHpToPlayers = false) {
  // null role = single-player mode = full GM privileges
  return showExactHpToPlayers || userRole === 'gamemaster' || userRole === null || userRole === undefined;
}
