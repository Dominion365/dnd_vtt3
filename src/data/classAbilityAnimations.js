const defineAbility = (className, motif, description, options = {}) => ({
  className,
  motif,
  description,
  primary: options.primary || '#f8fafc',
  secondary: options.secondary || '#ffffff',
  duration: options.duration || 1100,
  persistent: options.persistent || false,
  targetMode: options.targetMode || 'self',
  symbol: options.symbol || motif,
  radius: options.radius || 1.25,
  actionTypes: options.actionTypes || []
});

export const CLASS_ABILITY_ANIMATIONS = {
  rage: defineAbility('Barbarian', 'rage', 'A violent red shock pulse erupts before a persistent ring of heat and weapon sparks settles around the Barbarian.', { primary: '#dc2626', secondary: '#f97316', persistent: true, symbol: 'rage', radius: 1.35, actionTypes: ['ENTER_RAGE'] }),
  'reckless-attack': defineAbility('Barbarian', 'reckless', 'Forward-driving crimson attack lines expose the Barbarian while emphasizing their committed assault.', { primary: '#ef4444', secondary: '#facc15', symbol: 'swords', actionTypes: ['RECKLESS_ATTACK'] }),

  'bardic-inspiration': defineAbility('Bard', 'inspiration', 'Musical light travels to one ally and remains as a small inspiration die orbit.', { primary: '#ec4899', secondary: '#facc15', targetMode: 'target', symbol: 'note', actionTypes: ['BARDIC_INSPIRATION'] }),
  'cutting-words': defineAbility('Bard', 'cutting', 'Sharp magenta sound fragments interrupt an enemy’s action.', { primary: '#db2777', secondary: '#ffffff', targetMode: 'target', symbol: 'voice', actionTypes: ['CUTTING_WORDS'] }),
  countercharm: defineAbility('Bard', 'countercharm', 'Protective performance waves spread around the Bard and steady nearby allies.', { primary: '#8b5cf6', secondary: '#f0abfc', persistent: true, symbol: 'note', radius: 6, actionTypes: ['COUNTERCHARM'] }),

  'channel-divinity': defineAbility('Cleric', 'channel', 'A concentrated divine pillar and expanding holy sigils announce Channel Divinity.', { primary: '#facc15', secondary: '#ffffff', symbol: 'sun', radius: 2, actionTypes: ['USE_CHANNEL_DIVINITY', 'DIVINE_SPARK'] }),
  'turn-undead': defineAbility('Cleric', 'turn', 'Radiant repulsion waves surge outward and drive undead presences from the Cleric.', { primary: '#facc15', secondary: '#ffffff', symbol: 'cross', radius: 6, actionTypes: ['TURN_UNDEAD'] }),

  'wild-shape': defineAbility('Druid', 'wild-shape', 'Leaves, fur-like motes, and a bestial silhouette spiral into the transforming Druid.', { primary: '#16a34a', secondary: '#bef264', persistent: true, symbol: 'paw', actionTypes: ['ENTER_WILD_SHAPE'] }),
  'natural-recovery': defineAbility('Druid', 'recovery', 'Nature motes return inward and restore magical reserves.', { primary: '#22c55e', secondary: '#fde68a', symbol: 'sprout', actionTypes: ['NATURAL_RECOVERY', 'WILD_RESURGENCE'] }),

  'second-wind': defineAbility('Fighter', 'recovery', 'A compact breath ring and rising vitality motes restore the Fighter.', { primary: '#38bdf8', secondary: '#ffffff', symbol: 'wind', actionTypes: ['SECOND_WIND'] }),
  'action-surge': defineAbility('Fighter', 'surge', 'A fast double shock ring and forward action streaks signal an immediate extra action.', { primary: '#f59e0b', secondary: '#ffffff', symbol: 'bolt', actionTypes: ['ACTION_SURGE'] }),
  indomitable: defineAbility('Fighter', 'resolve', 'A broken failure ring reforms into a hard defensive seal.', { primary: '#64748b', secondary: '#ffffff', symbol: 'shield', actionTypes: ['USE_INDOMITABLE'] }),

  'flurry-of-blows': defineAbility('Monk', 'flurry', 'Several rapid ki-charged fist trails converge on the target in sequence.', { primary: '#f59e0b', secondary: '#ffffff', targetMode: 'target', symbol: 'fist', actionTypes: ['FLURRY_OF_BLOWS'] }),
  'patient-defense': defineAbility('Monk', 'defense', 'Balanced ki rings close around the Monk in a compact defensive stance.', { primary: '#38bdf8', secondary: '#ffffff', persistent: true, symbol: 'shield', actionTypes: ['PATIENT_DEFENSE'] }),
  'step-of-the-wind': defineAbility('Monk', 'movement', 'Wind streaks and brief afterimages launch the Monk into enhanced movement.', { primary: '#67e8f9', secondary: '#ffffff', symbol: 'wind', actionTypes: ['STEP_OF_THE_WIND'] }),
  'stunning-strike': defineAbility('Monk', 'stun', 'A focused ki impact locks the target inside a sharp golden seal.', { primary: '#facc15', secondary: '#ffffff', targetMode: 'target', symbol: 'stun', actionTypes: ['STUNNING_STRIKE'] }),
  'deflect-missiles': defineAbility('Monk', 'deflect', 'A curved ki wake catches and redirects the incoming projectile.', { primary: '#38bdf8', secondary: '#f8fafc', symbol: 'arc', actionTypes: ['DEFLECT_ATTACKS'] }),

  'lay-on-hands': defineAbility('Paladin', 'healing', 'Golden restorative particles transfer from the Paladin into the touched creature.', { primary: '#facc15', secondary: '#ffffff', targetMode: 'target', symbol: 'hand', actionTypes: ['LAY_ON_HANDS'] }),
  'divine-sense': defineAbility('Paladin', 'sense', 'A divine scan sweeps outward for celestials, fiends, undead, and consecrated ground.', { primary: '#facc15', secondary: '#a78bfa', symbol: 'eye', radius: 6, actionTypes: ['DIVINE_SENSE'] }),
  'divine-smite': defineAbility('Paladin', 'smite', 'A weapon impact detonates into a concentrated radiant burst on the target.', { primary: '#facc15', secondary: '#ffffff', targetMode: 'target', symbol: 'sword', actionTypes: ['DIVINE_SMITE'] }),

  'hunters-mark-ability': defineAbility('Ranger', 'mark', 'A tracking reticle and amber quarry motes settle over the chosen target.', { primary: '#b45309', secondary: '#fef3c7', targetMode: 'target', persistent: true, symbol: 'reticle', actionTypes: ['CAST_HUNTERS_MARK'] }),
  'dread-ambusher': defineAbility('Ranger', 'ambush', 'Shadowed movement streaks accelerate into a first-round weapon flare.', { primary: '#166534', secondary: '#94a3b8', symbol: 'arrow', actionTypes: ['DREAD_AMBUSHER'] }),

  'sneak-attack': defineAbility('Rogue', 'sneak', 'A narrow shadow trail terminates in a precise high-energy strike on the target.', { primary: '#475569', secondary: '#ef4444', targetMode: 'target', symbol: 'dagger', actionTypes: ['APPLY_SNEAK_ATTACK'] }),
  'cunning-action': defineAbility('Rogue', 'movement', 'A brief smoke afterimage splits behind the Rogue during rapid repositioning.', { primary: '#64748b', secondary: '#e2e8f0', symbol: 'boot', actionTypes: ['CUNNING_ACTION', 'STEADY_AIM'] }),
  'uncanny-dodge': defineAbility('Rogue', 'deflect', 'The Rogue’s outline snaps sideways as the incoming impact is cut in half.', { primary: '#38bdf8', secondary: '#ffffff', symbol: 'arc', actionTypes: ['UNCANNY_DODGE'] }),

  metamagic: defineAbility('Sorcerer', 'metamagic', 'Raw spell structure bends into a second rotating geometry before release.', { primary: '#ec4899', secondary: '#67e8f9', symbol: 'spiral', actionTypes: ['CAREFUL_SPELL', 'QUICKENED_SPELL', 'TWINNED_SPELL', 'EMPOWERED_SPELL', 'SEEKING_SPELL', 'TRANSMUTED_SPELL', 'SUBTLE_SPELL', 'EXTENDED_SPELL', 'DISTANT_SPELL', 'HEIGHTENED_SPELL'] }),
  'tides-of-chaos': defineAbility('Sorcerer', 'chaos', 'Unstable multicolor probability motes reverse direction around the Sorcerer.', { primary: '#a855f7', secondary: '#f59e0b', symbol: 'spiral', actionTypes: ['TIDES_OF_CHAOS', 'INNATE_SORCERY'] }),

  'fey-presence': defineAbility('Warlock', 'presence', 'A fey glamour pulse blooms outward in alternating charm and fear colors.', { primary: '#ec4899', secondary: '#22c55e', symbol: 'mask', radius: 2, actionTypes: ['FEY_PRESENCE'] }),
  'dark-ones-blessing': defineAbility('Warlock', 'dark-blessing', 'Dark crimson temporary vitality rises from a defeated foe into the Warlock.', { primary: '#7f1d1d', secondary: '#f97316', symbol: 'flame', actionTypes: ['DARK_ONES_BLESSING', 'DARK_ONES_OWN_LUCK'] }),

  'arcane-recovery': defineAbility('Wizard', 'recovery', 'Spent arcane runes reverse their orbit and refill the Wizard’s reserves.', { primary: '#3b82f6', secondary: '#c4b5fd', symbol: 'runes', actionTypes: ['ARCANE_RECOVERY'] }),
  portent: defineAbility('Wizard', 'portent', 'A foreseen die-like omen replaces the present with a sharp temporal ripple.', { primary: '#38bdf8', secondary: '#facc15', targetMode: 'target', symbol: 'eye', actionTypes: ['USE_PORTENT'] }),
  'arcane-ward': defineAbility('Wizard', 'arcane-ward', 'Layered blue force geometry forms or projects an abjuration ward.', { primary: '#2563eb', secondary: '#ffffff', persistent: true, targetMode: 'target', symbol: 'shield', actionTypes: ['RECHARGE_ARCANE_WARD', 'PROJECTED_WARD'] })
};

export const CLASS_ABILITY_BY_ACTION = Object.fromEntries(
  Object.entries(CLASS_ABILITY_ANIMATIONS).flatMap(([abilityId, config]) => (
    config.actionTypes.map((actionType) => [actionType, abilityId])
  ))
);

export const getClassAbilityAnimation = (abilityId) => CLASS_ABILITY_ANIMATIONS[abilityId] || null;

