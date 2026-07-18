import { getStrongholdMechanics } from '../components/Gauntlet/Stronghold/StrongholdUpgradeRules';

const TEMPORARY_ITEM_DATA = {
  'healing-potion': { name: 'Potion of Healing', type: 'consumable', healing: '2d4+2', icon: 'potion' },
  antitoxin: { name: 'Antitoxin', type: 'consumable', effect: 'antitoxin', duration: 3600, icon: 'vial' },
  'fire-vial': { name: 'Fire Vial', type: 'consumable', damage: '1d6', damageType: 'fire', range: 20, icon: 'flask' },
  'alchemists-fire': { name: "Alchemist's Fire", type: 'consumable', damage: '1d4', damageType: 'fire', range: 20, icon: 'flask' },
  'smoke-vial': { name: 'Smoke Vial', type: 'consumable', effect: 'smoke-cloud', radius: 10, duration: 3, icon: 'cloud' },
  'smoke-bomb': { name: 'Smoke Bomb', type: 'consumable', effect: 'smoke-cloud', radius: 10, duration: 3, icon: 'cloud' },
  'condition-remedy': { name: 'Condition Remedy', type: 'consumable', effect: 'remove-poisoned-or-frightened', icon: 'vial' },
  'utility-potion': { name: 'Utility Potion', type: 'consumable', effect: 'gain-advantage-on-next-ability-check', icon: 'potion' },
  ammunition: { name: 'Supply Ammunition', type: 'ammunition', ammunitionType: 'any', quantity: 10, icon: 'arrows' },
  caltrops: { name: 'Caltrops', type: 'consumable', effect: 'caltrops', area: 5, icon: 'spikes' },
  'uncommon-weapon': { name: 'Requisitioned +1 Weapon', type: 'weapon', attackBonus: 1, damageBonus: 1, icon: 'sword' },
  'reinforced-shield': { name: 'Requisitioned Reinforced Shield', type: 'shield', acBonus: 2, icon: 'shield' },
  'arcane-focus': { name: 'Requisitioned Arcane Focus', type: 'focus', spellAttackBonus: 1, icon: 'focus' }
};

const makeTemporaryItem = (itemType, source) => {
  const data = TEMPORARY_ITEM_DATA[itemType] || {};
  return {
    id: `stronghold-${itemType}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: data.name || itemType.replaceAll('-', ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
    type: data.type || 'gear',
    quantity: data.quantity || 1,
    ...data,
    temporary: true,
    expiresAfterCombat: true,
    strongholdSource: source,
    description: `Temporary supply prepared by ${source}; it is returned or expires after the battle.`
  };
};

export const createStrongholdBattleUsage = (builtBuildings, characterIds = []) => {
  const rules = getStrongholdMechanics(builtBuildings);
  const usage = {};
  const add = (key, value) => { if (value) usage[key] = value; };

  add('sharedRerolls', rules.shrine_unbroken_oath?.mechanics.sharedRerolls);
  add('lastOath', rules.shrine_unbroken_oath?.mechanics.lastOathUses);
  add('sharedAdvantageAttacks', rules.training_ring?.mechanics.sharedAdvantageAttacks);
  add('bardicInspiration', rules.travelling_bard?.mechanics.bardicInspirationUses);
  add('sanctumRevives', rules.sanctum_shared_fate?.mechanics.revives);
  add('gongSummons', rules.gong_of_cyrelei?.mechanics.summonDropUses);

  characterIds.forEach(characterId => {
    add(`training:${characterId}`, rules.training_ring?.mechanics.personalTrainingUses);
    add(`damageReroll:${characterId}`, rules.training_ring?.mechanics.damageRerolls);
    add(`empowerSpell:${characterId}`, rules.arcanum_library?.mechanics.empowerSpellUses);
  });
  const boundId = rules.pactstone?.mechanics.boundHeroRerolls;
  if (boundId) add('boundHeroReroll', boundId);
  return usage;
};

export const getCharacterStrongholdCombat = (characterId, builtBuildings, activities = {}) => {
  const rules = getStrongholdMechanics(builtBuildings);
  return {
    training: activities.training?.[characterId] || null,
    trainingUses: rules.training_ring?.mechanics.personalTrainingUses || 0,
    potionBonusDice: rules.apothecary_black_vial?.mechanics.potionBonusDice || 0,
    antitoxinAdvantage: Boolean(rules.apothecary_black_vial?.mechanics.antitoxinAdvantage),
    deathSaveAdvantage: Boolean(rules.shrine_unbroken_oath?.mechanics.deathSaveAdvantage),
    lastOathEligible: Boolean(rules.shrine_unbroken_oath?.mechanics.lastOathUses),
    empowerSpellUses: rules.arcanum_library?.mechanics.empowerSpellUses || 0,
    damageRerolls: rules.training_ring?.mechanics.damageRerolls || 0,
    bardicInspirationDie: rules.travelling_bard?.mechanics.bardicInspirationDie || null,
    boundToPactstone: activities.boundHeroId === characterId,
    boundHeroRerolls: activities.boundHeroId === characterId
      ? (rules.pactstone?.mechanics.boundHeroRerolls || 0)
      : 0,
    sanctum: rules.sanctum_shared_fate?.mechanics || null
  };
};

export const getStrongholdCombatStartEffects = (builtBuildings, activities = {}) => {
  const rules = getStrongholdMechanics(builtBuildings);
  const effects = [];
  const pact = rules.pactstone;
  if (pact) {
    const possible = ['bless', 'protection', 'shield-of-faith'];
    const blessing = pact.mechanics.chooseBlessing
      ? (activities.pactBlessing || 'bless')
      : possible[Math.floor(Math.random() * possible.length)];
    effects.push({
      id: `stronghold-pact-${Date.now()}`,
      name: `Pactstone: ${blessing.replaceAll('-', ' ')}`,
      description: `${pact.mechanics.blessingRounds} rounds`,
      duration: pact.mechanics.blessingRounds,
      modifiers: blessing === 'bless'
        ? { attackRollBonus: '1d4', savingThrowBonus: '1d4' }
        : blessing === 'shield-of-faith'
          ? { ac: 2 }
          : { protectionFromEvilAndGood: true }
    });
  }

  const elixir = rules.apothecary_black_vial?.mechanics.masterElixir && activities.masterElixir;
  if (elixir) {
    const modifiers = {
      fortitude: { ac: 1 },
      speed: { speedBonus: 10 },
      resistance: { savingThrowBonus: '1d4' },
      'arcane-focus': { spellAttackBonus: 1, spellSaveDCBonus: 1 }
    }[elixir];
    effects.push({
      id: `stronghold-elixir-${Date.now()}`,
      name: `Master Elixir: ${elixir.replaceAll('-', ' ')}`,
      description: 'Prepared by the Black Vial for this battle.',
      duration: 99,
      modifiers
    });
  }
  return effects;
};

export const getStrongholdTemporarySupplies = (builtBuildings, activities = {}) => {
  const rules = getStrongholdMechanics(builtBuildings);
  const supplies = [];

  if (rules.quartermasters_vault) {
    if (rules.quartermasters_vault.mechanics.chosenSupplies) {
      (activities.quartermasterSupplies || []).slice(0, 2).forEach(item => {
        supplies.push(makeTemporaryItem(item.type, "Quartermaster's Vault"));
      });
    } else {
      supplies.push(makeTemporaryItem('healing-potion', "Quartermaster's Vault"));
    }
    if (rules.quartermasters_vault.mechanics.uncommonRequisition && activities.requisition) {
      supplies.push({
        ...makeTemporaryItem(activities.requisition, "Quartermaster's Vault"),
        rarity: 'uncommon',
        temporaryRequisition: true
      });
    }
  }

  (activities.brewedConsumables || []).slice(0, rules.apothecary_black_vial?.mechanics.brewsPerRest || 0).forEach(item => {
    supplies.push(makeTemporaryItem(item.type, 'Black Vial Apothecary'));
  });
  return supplies;
};

export const getStrongholdVictoryRewards = (builtBuildings, activities = {}) => {
  const rules = getStrongholdMechanics(builtBuildings);
  const hall = rules.hall_of_triumph?.mechanics;
  const choice = activities.hallRewardChoice || 'gold';
  const hallGold = !hall ? 0 : (!hall.rewardChoice || choice === 'gold' ? hall.victoryGoldPerHero : 0);
  const hallTokens = !hall ? 0 : (!hall.rewardChoice || choice === 'tokens' ? hall.victoryTokens : 0);
  return {
    goldPerHero: hallGold +
      (rules.quartermasters_vault?.mechanics.victoryGoldPerHero || 0),
    tokens: hallTokens,
    crowdFavor: hall?.rewardChoice && choice === 'favor' ? (rules.hall_of_triumph.tier >= 3 ? 20 : 10) : 0,
    bonusSupplies: hall?.rewardChoice && choice === 'supplies' ? (rules.hall_of_triumph.tier >= 3 ? 2 : 1) : 0,
    rareLootChance: hall?.rareLootChance || 0
  };
};

export const removeExpiredStrongholdItems = items => (
  (items || []).filter(item => !item?.expiresAfterCombat)
);
