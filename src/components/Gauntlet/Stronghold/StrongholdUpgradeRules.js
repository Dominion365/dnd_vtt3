export const TOKEN_TYPES = ['green', 'blue', 'red'];

export const STRONGHOLD_UPGRADE_RULES = {
  shady_broker: {
    1: { name: 'Token Liquidation', summary: 'Sell any sponsor token for 10 gold.', mechanics: { tokenSellGold: 10 } },
    2: { name: 'Two-Way Market', summary: 'Buy any token for 40 gold or sell one for 15 gold.', mechanics: { tokenBuyGold: 40, tokenSellGold: 15 } },
    3: { name: 'Black Exchange', summary: 'Buy any token for 30 gold or sell one for 20 gold.', mechanics: { tokenBuyGold: 30, tokenSellGold: 20 } }
  },
  shrine_unbroken_oath: {
    1: { name: 'Inspiration', summary: 'The party can reroll one attack each battle.', mechanics: { sharedRerolls: 1 } },
    2: { name: "Oathkeeper's Vigil", summary: 'The party can reroll two attacks each battle.', mechanics: { sharedRerolls: 2 } },
    3: { name: 'The Last Oath', summary: 'Two rerolls, advantage on death saves, and the first hero reduced to 0 HP remains at 1 HP.', mechanics: { sharedRerolls: 2, rerollFailedSave: true, deathSaveAdvantage: true, lastOathUses: 1 } }
  },
  arcanum_library: {
    1: { name: 'Recovered Folios', summary: 'Each spellcaster gains one temporary Level 1 spell slot each battle.', mechanics: { bonusLevelOneSlots: 1 } },
    2: { name: 'Scriptorium', summary: 'Prepare one party-owned scroll for one free cast next battle without consuming it.', mechanics: { bonusLevelOneSlots: 1, temporaryScrollStudy: true, scriptoriumFreeCasts: 1 } },
    3: { name: 'Forbidden Archive', summary: 'Retain the Scriptorium and let each spellcaster empower one spell per battle.', mechanics: { bonusLevelOneSlots: 1, temporaryScrollStudy: true, scriptoriumFreeCasts: 1, empowerSpellUses: 1 } }
  },
  apothecary_black_vial: {
    1: { name: 'Potent Draughts', summary: 'Healing potions restore one additional healing die.', mechanics: { potionBonusDice: 1 } },
    2: { name: 'Distillation Lab', summary: 'Brew two temporary consumables during each rest and improve antitoxins.', mechanics: { potionBonusDice: 1, brewsPerRest: 2, antitoxinAdvantage: true } },
    3: { name: 'Master Elixirs', summary: 'Brew two consumables and select one party-wide battle elixir.', mechanics: { potionBonusDice: 1, brewsPerRest: 2, antitoxinAdvantage: true, masterElixir: true } }
  },
  training_ring: {
    1: { name: 'Practiced Strike', summary: 'The party gains one shared attack with Advantage each battle.', mechanics: { sharedAdvantageAttacks: 1 } },
    2: { name: 'Specialized Drills', summary: 'Each hero chooses Offense, Defense, or Mobility training before battle.', mechanics: { personalTrainingUses: 1, trainingChoices: ['offense', 'defense', 'mobility'] } },
    3: { name: "Champion's Regimen", summary: 'Each hero receives two training uses and one damage-die reroll.', mechanics: { personalTrainingUses: 2, damageRerolls: 1, trainingChoices: ['offense', 'defense', 'mobility'] } }
  },
  arena_war_table: {
    1: {
      name: 'Deployment Doctrine',
      summary: 'Choose corner, clustered, or centered starting positions before each battle.',
      mechanics: { placementChoices: ['corners', 'cluster-random', 'center'] }
    },
    2: {
      name: 'Scouted Approaches',
      summary: 'Adds top, bottom, flank, and split formations and reveals enemy deployment zones.',
      mechanics: {
        placementChoices: ['corners', 'cluster-random', 'center', 'cluster-top', 'cluster-bottom', 'west', 'east', 'split'],
        revealEnemySpawns: true
      }
    },
    3: {
      name: 'Master of the Field',
      summary: 'Retains full scouting and lets every hero move once, up to 30 feet, before initiative.',
      mechanics: {
        placementChoices: ['corners', 'cluster-random', 'center', 'cluster-top', 'cluster-bottom', 'west', 'east', 'split'],
        revealEnemySpawns: true,
        preCombatMoveFeet: 30
      }
    }
  },
  pactstone: {
    1: { name: 'Unstable Blessing', summary: 'Begin battle with a random three-round blessing.', mechanics: { randomBlessing: true, blessingRounds: 3 } },
    2: { name: 'Attuned Pact', summary: 'Choose the party blessing; it lasts five rounds.', mechanics: { chooseBlessing: true, blessingRounds: 5 } },
    3: { name: 'Bound Covenant', summary: 'Choose the blessing and bind one hero to a personal attack reroll.', mechanics: { chooseBlessing: true, blessingRounds: 5, boundHeroRerolls: 1 } }
  },
  quartermasters_vault: {
    1: { name: 'Emergency Supply', summary: 'Receive one temporary random healing potion each battle.', mechanics: { randomSupplies: 1 } },
    2: { name: 'Prepared Supply Crates', summary: 'Choose two temporary party supplies before battle.', mechanics: { chosenSupplies: 2 } },
    3: { name: 'Master Requisition', summary: 'Choose two supplies, borrow one uncommon item, and gain 50 bonus gold per hero on victory.', mechanics: { chosenSupplies: 2, uncommonRequisition: 1, victoryGoldPerHero: 50 } }
  },
  travelling_bard: {
    1: { name: 'Bardic Inspiration', summary: 'The party gains one shared d4 Inspiration each battle.', mechanics: { bardicInspirationUses: 1, bardicInspirationDie: '1d4' } },
    2: { name: 'Renowned Troupe', summary: 'The shared battle Inspiration becomes a d6.', mechanics: { bardicInspirationUses: 1, bardicInspirationDie: '1d6' } },
    3: { name: 'Legendary Performance', summary: 'Gain two d8 Inspirations and perform during rest for Crowd Favor.', mechanics: { bardicInspirationUses: 2, bardicInspirationDie: '1d8', restPerformance: true } }
  },
  sanctum_shared_fate: {
    1: { name: 'Shared Resurrection', summary: 'The first fallen hero returns next round with half HP.', mechanics: { revives: 1, reviveHpPercent: 0.5, reviveDelayRounds: 1 } },
    2: { name: 'Strengthened Bond', summary: 'The first fallen hero returns next round with 75% HP.', mechanics: { revives: 1, reviveHpPercent: 0.75, reviveDelayRounds: 1 } },
    3: { name: 'Destiny Unbroken', summary: 'Revive two different heroes at 75% then 50% HP and prevent one instant death.', mechanics: { revives: 2, reviveHpPercent: 0.75, secondReviveHpPercent: 0.5, reviveDelayRounds: 1, preventInstantDeath: true } }
  },
  hall_of_triumph: {
    1: { name: 'Celebrated Champions', summary: 'Crowd Favor decays half as quickly and difficult victories grant 50 gold and 2 tokens.', mechanics: { favorDecayMultiplier: 0.5, victoryGoldPerHero: 50, victoryTokens: 2 } },
    2: { name: 'Gallery of Champions', summary: 'Victories prevent Favor decay and difficult fights grant a selected reward package.', mechanics: { favorDecayMultiplier: 0, victoryGoldPerHero: 100, victoryTokens: 4, rewardChoice: true } },
    3: { name: 'Living Legends', summary: 'Favor never decays; difficult victories grant premium rewards and a chance for rare loot.', mechanics: { favorDecayMultiplier: 0, victoryGoldPerHero: 200, victoryTokens: 8, rewardChoice: true, rareLootChance: 0.25 } }
  },
  gong_of_cyrelei: {
    1: { name: 'Arena Offering', summary: 'Each turn has a 10% chance to produce a temporary arena supply.', mechanics: { dropChancePerTurn: 0.1, dropQuality: 'random' } },
    2: { name: 'Resonant Summons', summary: 'Drop chance becomes 15%; once per battle the party may request an immediate drop.', mechanics: { dropChancePerTurn: 0.15, dropQuality: 'uncommon', summonDropUses: 1 } },
    3: { name: 'Voice of the Arena', summary: 'Choose War, Mercy, or Wonder drops; chance becomes 20% with a 50% chance for two items.', mechanics: { dropChancePerTurn: 0.2, dropQuality: 'rare', summonDropUses: 1, chooseResonance: true, doubleDropChance: 0.5 } }
  }
};

export const getStrongholdTierRule = (buildingId, tier = 1) => (
  STRONGHOLD_UPGRADE_RULES[buildingId]?.[Math.max(1, Math.min(3, tier))] || null
);

export const getStrongholdMechanics = (builtBuildings = {}) => {
  const resolved = {};
  Object.entries(builtBuildings).forEach(([buildingId, built]) => {
    const rule = getStrongholdTierRule(buildingId, built?.tier || 1);
    if (rule) resolved[buildingId] = { tier: built?.tier || 1, ...rule };
  });
  return resolved;
};
