export const GAUNTLET_MODIFIERS = [
    { id: 'mod_extra_enemy', name: 'Extra Monster', description: 'Adds one random monster.', rewardMult: 0.2, type: 'enemy' },
    { id: 'mod_elite', name: 'Elite Enemies', description: 'Enemies have +20% HP and +1 AC.', rewardMult: 0.3, type: 'enemy' },
    { id: 'mod_poison', name: 'Poisoned Start', description: 'Players start poisoned (1d4 dmg/turn).', rewardMult: 0.4, type: 'player' },
    { id: 'mod_darkness', name: 'Darkness', description: 'Arena is unlit (Fog of War enabled).', rewardMult: 0.2, type: 'environment' }
];
