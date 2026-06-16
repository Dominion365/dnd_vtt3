/**
 * Network Privileges Utility
 * Defines what actions each role can perform
 */

export const ROLES = {
  OBSERVER: 'observer',
  PLAYER: 'player',
  GAMEMASTER: 'gamemaster'
};

export const PERMISSIONS = {
  // Observer: View only
  observer: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canViewExactHP: false, // Shows status only (e.g., "Injured", "Bloodied")
    canMoveTokens: false,
    canSpawnMonsters: false,
    canControlCombat: false,
    canOverrideFog: false,
    canChat: true,
    canRollDice: true
  },
  
  // Player: Can control their own tokens, basic actions
  player: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canViewExactHP: true, // Can see exact HP for their own tokens
    canMoveTokens: true, // But only their own
    canSpawnMonsters: false,
    canControlCombat: false,
    canOverrideFog: false,
    canChat: true,
    canRollDice: true
  },
  
  // Gamemaster: Full control
  gamemaster: {
    canViewMap: true,
    canViewTokens: true,
    canViewHealth: true,
    canViewExactHP: true, // Can see exact HP for all tokens
    canMoveTokens: true, // All tokens
    canSpawnMonsters: true,
    canControlCombat: true,
    canOverrideFog: true, // Can see through fog
    canChat: true,
    canRollDice: true
  }
};

/**
 * Get permissions for a specific role
 */
export function getPermissions(role) {
  return PERMISSIONS[role] || PERMISSIONS.observer;
}

/**
 * Check if current user can perform an action
 */
export function canPerformAction(role, action, entity = null) {
  const perms = getPermissions(role);
  
  switch (action) {
    case 'move_token':
      if (!perms.canMoveTokens) return false;
      // Players can only move their own tokens
      if (role === ROLES.PLAYER && entity) {
        return entity.isPlayer === true || entity.controllerId === entity.id;
      }
      return true;
      
    case 'spawn_monster':
      return perms.canSpawnMonsters;
      
    case 'control_combat':
      return perms.canControlCombat;
      
    case 'override_fog':
      return perms.canOverrideFog;
      
    case 'view_exact_hp':
      return perms.canViewExactHP;
      
    case 'chat':
      return perms.canChat;
      
    case 'roll_dice':
      return perms.canRollDice;
      
    default:
      return false;
  }
}

/**
 * Get HP display for an entity based on role
 */
export function getEntityHPDisplay(entity, role) {
  if (!entity) return null;
  
  const currentHp = entity.hp ?? entity.hitPoints?.current ?? 0;
  const maxHp = entity.maxHp ?? entity.hitPoints?.max ?? 10;
  
  // Gamemaster sees everything
  if (role === ROLES.GAMEMASTER) {
    return `${currentHp}/${maxHp}`;
  }
  
  // Player sees exact HP for their own characters
  if (role === ROLES.PLAYER && entity.isPlayer) {
    return `${currentHp}/${maxHp}`;
  }
  
  // Observer and players viewing other entities get status only
  const percentage = (currentHp / maxHp) * 100;
  
  if (percentage > 75) return 'Healthy';
  if (percentage > 50) return 'Injured';
  if (percentage > 25) return 'Bloodied';
  if (percentage > 0) return 'Critical';
  return 'Down';
}

/**
 * Filter entities based on visibility permissions
 */
export function filterVisibleEntities(entities, role) {
  const perms = getPermissions(role);
  
  if (!perms.canViewTokens) return [];
  
  return entities;
}

/**
 * Check if user can see map (for fog of war)
 */
export function canViewMap(role) {
  return getPermissions(role).canViewMap;
}

/**
 * Check if user can see through fog of war
 */
export function canSeeThroughFog(role) {
  return getPermissions(role).canOverrideFog;
}

/**
 * Get role color for UI display
 */
export function getRoleColor(role) {
  switch (role) {
    case ROLES.GAMEMASTER:
      return '#4CAF50'; // Green
    case ROLES.PLAYER:
      return '#2196F3'; // Blue
    case ROLES.OBSERVER:
      return '#9E9E9E'; // Gray
    default:
      return '#666666';
  }
}

/**
 * Get role display name
 */
export function getRoleDisplayName(role) {
  switch (role) {
    case ROLES.GAMEMASTER:
      return 'Gamemaster';
    case ROLES.PLAYER:
      return 'Player';
    case ROLES.OBSERVER:
      return 'Observer';
    default:
      return 'Unknown';
  }
}
