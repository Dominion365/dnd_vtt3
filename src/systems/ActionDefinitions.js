/**
 * ActionDefinitions.js
 * Data-driven action definitions for D&D 5e combat actions
 * Each action is fully configurable with resolution steps, UI requirements, and effects
 */

/**
 * Action resolution step types
 */
export const RESOLUTION_STEPS = {
  IMMEDIATE: 'immediate',           // No rolls needed, instant effect
  SKILL_CHECK: 'skill_check',       // Single skill check
  CONTESTED_CHECK: 'contested_check', // Actor vs target skill contest
  ATTACK_ROLL: 'attack_roll',       // d20 + attack bonus vs AC
  SAVING_THROW: 'saving_throw',     // Target makes save
  DAMAGE_ROLL: 'damage_roll',       // Roll damage dice
  TARGET_SELECTION: 'target_selection', // Requires selecting a target
  CONFIGURATION: 'configuration'    // Requires additional user input
};

/**
 * Target types for actions
 */
export const TARGET_TYPES = {
  NONE: 'none',           // Self-only, no target needed
  SELF: 'self',           // Explicitly targets self
  SINGLE: 'single',       // One creature
  ALLY: 'ally',           // One allied creature
  ENEMY: 'enemy',         // One enemy creature
  ANY: 'any',             // Any creature (ally or enemy)
  AREA: 'area',           // Area of effect
  POINT: 'point'          // A point in space
};

/**
 * Action economy types
 */
export const ACTION_COSTS = {
  ACTION: 'action',
  BONUS: 'bonus',
  REACTION: 'reaction',
  FREE: 'free',
  MOVEMENT: 'movement'
};

/**
 * Ready action trigger presets
 */
export const READY_TRIGGERS = [
  { id: 'enemy_approaches', label: 'An enemy comes within 5 feet', condition: 'enemy_within_5ft' },
  { id: 'enemy_moves', label: 'A specific enemy moves', condition: 'target_moves', requiresTarget: true },
  { id: 'enemy_attacks', label: 'An enemy attacks an ally', condition: 'enemy_attacks_ally' },
  { id: 'ally_attacked', label: 'An ally is attacked', condition: 'ally_attacked' },
  { id: 'enemy_casts', label: 'An enemy begins casting a spell', condition: 'enemy_casts' },
  { id: 'door_opens', label: 'A door opens', condition: 'door_opens' },
  { id: 'custom', label: 'Custom trigger...', condition: 'custom', requiresInput: true }
];

/**
 * Standard D&D 5e Action Definitions
 * Each action includes full resolution configuration
 */
export const ACTION_DEFINITIONS = {
  // ============ MOVEMENT ACTIONS ============
  dash: {
    id: 'dash',
    name: 'Dash',
    icon: '🏃',
    type: 'DASH',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You gain extra movement equal to your speed for the current turn.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.IMMEDIATE],
      targetType: TARGET_TYPES.SELF
    },
    
    effects: {
      movementBonus: 'speed', // Adds character's speed to movement this turn
      duration: 0 // Current turn only
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 2000
    }
  },
  
  disengage: {
    id: 'disengage',
    name: 'Disengage',
    icon: '🚫',
    type: 'DISENGAGE',
    actionCost: ACTION_COSTS.ACTION,
    description: 'Your movement doesn\'t provoke opportunity attacks for the rest of the turn.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.IMMEDIATE],
      targetType: TARGET_TYPES.SELF
    },
    
    effects: {
      condition: 'disengaged',
      duration: 0 // Current turn only
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 2000
    }
  },
  
  // ============ DEFENSIVE ACTIONS ============
  dodge: {
    id: 'dodge',
    name: 'Dodge',
    icon: '🛡️',
    type: 'DODGE',
    actionCost: ACTION_COSTS.ACTION,
    description: 'Until the start of your next turn, any attack roll made against you has disadvantage if you can see the attacker, and you make Dexterity saving throws with advantage.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.IMMEDIATE],
      targetType: TARGET_TYPES.SELF
    },
    
    effects: {
      condition: 'dodging',
      duration: 1, // Until start of next turn
      grantDisadvantageToAttackers: true,
      grantAdvantageOnDexSaves: true
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 2000
    }
  },
  
  // ============ UTILITY ACTIONS ============
  help: {
    id: 'help',
    name: 'Help',
    icon: '🤝',
    type: 'HELP',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You lend your aid to another creature in the completion of a task, or you can aid a friendly creature in attacking a creature within 5 feet of you.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.CONFIGURATION, RESOLUTION_STEPS.TARGET_SELECTION],
      targetType: TARGET_TYPES.ANY,
      range: 5 // feet
    },
    
    configuration: {
      options: [
        { id: 'attack', label: 'Help Attack', description: 'Give an ally advantage on their next attack against a target within 5 feet of you' },
        { id: 'ability', label: 'Help Ability Check', description: 'Give an ally advantage on their next ability check' },
        { id: 'stabilize', label: 'Stabilize', description: 'Help stabilize a dying creature (DC 10 Medicine check)' }
      ]
    },
    
    effects: {
      grantAdvantage: true,
      duration: 1, // Until used or start of next turn
      conditionOnTarget: 'helped' // Target gets advantage on next relevant roll
    },
    
    ui: {
      requiresConfirmation: true,
      showResultPopup: true,
      popupDuration: 3000
    }
  },
  
  hide: {
    id: 'hide',
    name: 'Hide',
    icon: '👁️',
    type: 'HIDE',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You make a Dexterity (Stealth) check in an attempt to hide. DC 15 to become invisible. Enemies will make Perception checks when you enter their line of sight.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.SKILL_CHECK],
      targetType: TARGET_TYPES.SELF,
      skillCheck: {
        skill: 'stealth',
        ability: 'dexterity',
        dc: 15
      }
    },
    
    effects: {
      onSuccess: {
        condition: 'invisible',
        duration: -1, // Until broken
        storeResult: true, // Store stealth result for contested checks
        grantAdvantageOnInitiative: true,
        grantAdvantageOnAttacks: true,
        grantsDisadvantageToAttackers: true,
        untargetableByLineOfSight: true
      },
      onFailure: {
        // No effect, action wasted
      },
      breakConditions: [
        'attack', // Making an attack
        'cast_spell', // Casting a spell
        'detected', // Failed stealth vs perception check
        'loud_action' // Taking an obviously loud action
      ]
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 4000,
      showRollAnimation: true
    }
  },
  
  ready: {
    id: 'ready',
    name: 'Ready',
    icon: '⏸️',
    type: 'READY',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You prepare to take an action in response to a trigger you specify. When the trigger occurs, you can take your reaction to execute the readied action.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.CONFIGURATION],
      targetType: TARGET_TYPES.NONE
    },
    
    configuration: {
      requiresTrigger: true,
      triggerPresets: READY_TRIGGERS,
      requiresActionSelection: true // Player must select what action to ready
    },
    
    effects: {
      condition: 'readied',
      duration: 1, // Until start of next turn
      storeAction: true,
      usesReaction: true // When triggered, uses reaction
    },
    
    ui: {
      requiresConfirmation: true,
      showConfigurationPopup: true,
      showResultPopup: true,
      popupDuration: 3000,
      showReadyIndicator: true // Special indicator in action bar when readied
    }
  },
  
  use_object: {
    id: 'use_object',
    name: 'Use Object',
    icon: '📦',
    type: 'USE_OBJECT',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You interact with an object or use a special item that requires your action.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.TARGET_SELECTION],
      targetType: TARGET_TYPES.POINT
    },
    
    effects: {
      // Effects depend on the object used
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 2000
    }
  },
  
  // ============ ATTACK ACTIONS ============
  grapple: {
    id: 'grapple',
    name: 'Grapple',
    icon: '🤼',
    type: 'GRAPPLE',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You try to seize a creature by making a grapple check instead of an attack. Athletics check contested by target\'s Athletics or Acrobatics (target\'s choice).',
    
    resolution: {
      steps: [RESOLUTION_STEPS.TARGET_SELECTION, RESOLUTION_STEPS.CONTESTED_CHECK],
      targetType: TARGET_TYPES.ENEMY,
      range: 5,
      contestedCheck: {
        actorSkill: 'athletics',
        actorAbility: 'strength',
        targetSkills: ['athletics', 'acrobatics'], // Target chooses
        targetAbilities: ['strength', 'dexterity']
      }
    },
    
    requirements: {
      freeHand: true,
      targetSizeMax: 1 // Can grapple creatures up to one size larger
    },
    
    effects: {
      onSuccess: {
        conditionOnTarget: 'grappled',
        conditionOnActor: 'grappling',
        targetSpeedZero: true,
        duration: -1 // Until broken
      },
      breakConditions: [
        'incapacitated', // Actor becomes incapacitated
        'target_escapes', // Target uses action to escape
        'forced_apart', // Effect forces creatures apart
        'actor_released' // Actor chooses to release
      ]
    },
    
    ui: {
      requiresConfirmation: true,
      showResultPopup: true,
      popupDuration: 4000,
      showContestAnimation: true
    }
  },
  
  shove: {
    id: 'shove',
    name: 'Shove',
    icon: '💪',
    type: 'SHOVE',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You try to shove a creature, either to knock it prone or push it away from you.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.TARGET_SELECTION, RESOLUTION_STEPS.CONFIGURATION, RESOLUTION_STEPS.CONTESTED_CHECK],
      targetType: TARGET_TYPES.ENEMY,
      range: 5,
      contestedCheck: {
        actorSkill: 'athletics',
        actorAbility: 'strength',
        targetSkills: ['athletics', 'acrobatics'],
        targetAbilities: ['strength', 'dexterity']
      }
    },
    
    configuration: {
      options: [
        { id: 'prone', label: 'Knock Prone', description: 'Target falls prone', effect: 'prone' },
        { id: 'push', label: 'Push Away', description: 'Push target 5 feet away from you', effect: 'push_5ft' }
      ]
    },
    
    requirements: {
      targetSizeMax: 1
    },
    
    effects: {
      onSuccess: {
        prone: {
          conditionOnTarget: 'prone'
        },
        push_5ft: {
          forcedMovement: 5,
          direction: 'away'
        }
      }
    },
    
    ui: {
      requiresConfirmation: true,
      showResultPopup: true,
      popupDuration: 4000,
      showContestAnimation: true
    }
  },
  
  unarmed_strike: {
    id: 'unarmed_strike',
    name: 'Unarmed Strike',
    icon: '👊',
    type: 'UNARMED_STRIKE',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You make a melee attack with your fist, foot, head, or other body part. On hit, deals 1 + Strength modifier bludgeoning damage.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.TARGET_SELECTION, RESOLUTION_STEPS.ATTACK_ROLL, RESOLUTION_STEPS.DAMAGE_ROLL],
      targetType: TARGET_TYPES.ENEMY,
      range: 5,
      attackRoll: {
        ability: 'strength',
        proficient: true
      },
      damageRoll: {
        dice: '1d1', // 1 + STR mod (dice parser handles this)
        damageType: 'bludgeoning',
        abilityMod: 'strength'
      }
    },
    
    effects: {
      onHit: {
        applyDamage: true
      },
      onCrit: {
        doubleDice: true
      }
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 4000,
      showAttackAnimation: true
    }
  },
  
  weapon_attack: {
    id: 'weapon_attack',
    name: 'Weapon Attack',
    icon: '⚔️',
    type: 'WEAPON_ATTACK',
    actionCost: ACTION_COSTS.ACTION,
    description: 'You make an attack with your equipped weapon.',
    
    resolution: {
      steps: [RESOLUTION_STEPS.TARGET_SELECTION, RESOLUTION_STEPS.ATTACK_ROLL, RESOLUTION_STEPS.DAMAGE_ROLL],
      targetType: TARGET_TYPES.ENEMY,
      range: 'weapon', // Determined by weapon
      attackRoll: {
        ability: 'weapon', // STR for melee, DEX for ranged/finesse
        proficient: 'weapon' // Check weapon proficiency
      },
      damageRoll: {
        dice: 'weapon', // From weapon data
        damageType: 'weapon',
        abilityMod: 'weapon'
      }
    },
    
    effects: {
      onHit: {
        applyDamage: true
      },
      onCrit: {
        doubleDice: true
      }
    },
    
    ui: {
      requiresConfirmation: false,
      showResultPopup: true,
      popupDuration: 4000,
      showAttackAnimation: true
    }
  }
};

/**
 * Get action definition by ID
 * @param {string} actionId - Action ID
 * @returns {Object|null} Action definition or null
 */
export function getActionDefinition(actionId) {
  return ACTION_DEFINITIONS[actionId] || null;
}

/**
 * Get all actions for a specific action cost type
 * @param {string} costType - Action cost type (action, bonus, reaction, free)
 * @returns {Array} Array of action definitions
 */
export function getActionsByCost(costType) {
  return Object.values(ACTION_DEFINITIONS).filter(action => action.actionCost === costType);
}

/**
 * Check if an action requires target selection
 * @param {Object} action - Action definition
 * @returns {boolean}
 */
export function actionRequiresTarget(action) {
  return action.resolution.steps.includes(RESOLUTION_STEPS.TARGET_SELECTION) ||
         [TARGET_TYPES.SINGLE, TARGET_TYPES.ALLY, TARGET_TYPES.ENEMY, TARGET_TYPES.ANY].includes(action.resolution.targetType);
}

/**
 * Check if an action requires configuration
 * @param {Object} action - Action definition
 * @returns {boolean}
 */
export function actionRequiresConfiguration(action) {
  return action.resolution.steps.includes(RESOLUTION_STEPS.CONFIGURATION) ||
         action.configuration !== undefined;
}

/**
 * Check if an action involves rolls
 * @param {Object} action - Action definition
 * @returns {boolean}
 */
export function actionInvolvesRolls(action) {
  const rollSteps = [
    RESOLUTION_STEPS.SKILL_CHECK,
    RESOLUTION_STEPS.CONTESTED_CHECK,
    RESOLUTION_STEPS.ATTACK_ROLL,
    RESOLUTION_STEPS.SAVING_THROW,
    RESOLUTION_STEPS.DAMAGE_ROLL
  ];
  return action.resolution.steps.some(step => rollSteps.includes(step));
}

export default ACTION_DEFINITIONS;
