import { TabIcons, TabLabels } from '../../GauntletHUD/hudConstants';

const hasSpells = (character) => {
  const spellcasting = character?.spellcasting;
  return Boolean(spellcasting?.knownSpells?.length || spellcasting?.ability);
};

export const HUD_TUTORIAL_STEPS = [
  {
    id: 'hud-root',
    tab: 'actions',
    target: 'hud-root',
    title: 'Your Command Panel',
    body: 'This panel is yours. Every player has their own copy, pointed toward their seat, and you can move through this tutorial at your own pace.'
  },
  {
    id: 'character-info',
    tab: 'actions',
    target: 'character-info',
    title: 'Health and Defense',
    body: 'Your portrait, hit points, armor class, class resources, and active-turn glow live here. If this area lights up during combat, the table is looking at you.'
  },
  {
    id: 'header-controls',
    tab: 'actions',
    target: 'header-controls',
    title: 'Panel Controls',
    body: 'The top buttons move the panel, flip the shared view, minimize the panel, and open settings. The settings button can also be held for the main menu.'
  },
  {
    id: 'tabs',
    tab: 'actions',
    target: 'tab-actions',
    title: `${TabIcons.actions} ${TabLabels.actions}`,
    body: 'Actions is your combat page. It holds movement, attacks, class features, quick actions, bonus actions, reactions, and End Turn.'
  },
  {
    id: 'action-economy',
    tab: 'actions',
    target: 'action-economy',
    title: 'Action Economy',
    body: 'These badges show what you still have this turn: one action, one bonus action, one reaction, and remaining movement.'
  },
  {
    id: 'movement',
    tab: 'actions',
    target: 'movement-button',
    title: 'Movement',
    body: 'Use Move to show legal tiles on the battlefield. After choosing a tile, confirm the move from your panel before the timer runs out.'
  },
  {
    id: 'quick-actions',
    tab: 'actions',
    target: 'quick-actions',
    title: 'Quick Actions',
    body: 'Quick slots are shortcuts. Tap a filled slot to use it, or hold an empty slot to assign a favorite attack, spell, or feature.'
  },
  {
    id: 'attacks',
    tab: 'actions',
    target: 'standard-actions',
    title: 'Attacks and Features',
    body: 'When it is your turn, target an enemy on the map and choose an attack or feature here. Buttons dim when that part of your turn has already been spent.'
  },
  {
    id: 'inventory',
    tab: 'inventory',
    target: 'inventory-list',
    title: `${TabIcons.inventory} ${TabLabels.inventory}`,
    body: 'Inventory holds found weapons, potions, gold, tokens, and mission items. Equip useful gear, use consumables, or trade with another player.'
  },
  {
    id: 'equipment',
    tab: 'equipment',
    target: 'equipment-grid',
    title: `${TabIcons.equipment} ${TabLabels.equipment}`,
    body: 'Equipment shows what you are wearing or holding. Use the manage button when you need the full equipment panel.'
  },
  {
    id: 'spells',
    tab: 'spells',
    target: 'spells-list',
    title: `${TabIcons.spells} ${TabLabels.spells}`,
    body: 'Spellcasters can cast cantrips, spend spell slots, inspect spell details, and prepare spells during rest. Cantrips are always available.',
    onlyIf: hasSpells
  },
  {
    id: 'skills',
    tab: 'skills',
    target: 'skills-list',
    title: `${TabIcons.skills} ${TabLabels.skills}`,
    body: 'Skills and saves live here. Tap the dice buttons when the fight or story asks for a check.'
  },
  {
    id: 'initiative',
    tab: 'initiative',
    target: 'initiative-list',
    title: `${TabIcons.initiative} ${TabLabels.initiative}`,
    body: 'Initiative shows turn order once combat starts. Tap a row to focus the map on that creature, or hold for more details.'
  },
  {
    id: 'end-turn',
    tab: 'actions',
    target: 'end-turn',
    title: 'End Turn',
    body: 'When you are done moving and acting, end your turn so the next combatant can go. The button becomes more obvious when you have spent everything.'
  },
  {
    id: 'ready',
    tab: 'actions',
    target: 'hud-root',
    title: 'Ready for the Culling',
    body: 'That is the control tour. Click Ready when you are set. The fight begins only after every player has finished.'
  }
];

export const getHudTutorialStepsForCharacter = (character) => (
  HUD_TUTORIAL_STEPS.filter((step) => !step.onlyIf || step.onlyIf(character))
);
