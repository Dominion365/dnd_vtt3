/**
 * D&D Item to Icon Mappings
 * Maps specific D&D items to their corresponding icon paths
 * Uses ACTUAL file names from public/assets/icons/
 */

// Base paths
const WEAPONS = '/assets/icons/weapons';
const EQUIPMENT = '/assets/icons/equipment';
const CONSUMABLES = '/assets/icons/consumables';
const COMMODITIES = '/assets/icons/commodities';
const SUNDRIES = '/assets/icons/sundries';
const CONTAINERS = '/assets/icons/containers';
const TOOLS = '/assets/icons/tools';

/**
 * WEAPONS - Common and Magical Variants
 */
export const DND_WEAPON_ICONS = {
  // === SWORDS ===
  // Common swords - plain/worn versions
  'Longsword': `${WEAPONS}/swords/sword-guard.webp`,
  'Shortsword': `${WEAPONS}/swords/shortsword-guard.webp`,
  'Greatsword': `${WEAPONS}/swords/greatsword-guard.webp`,
  'Rapier': `${WEAPONS}/swords/sword-hooked.webp`,
  'Scimitar': `${WEAPONS}/swords/scimitar-guard.webp`,
  'Broadsword': `${WEAPONS}/swords/sword-broad-worn.webp`,

  // Magical swords - ornate/colored/glowing versions
  'Flame Tongue': `${WEAPONS}/swords/greatsword-crossguard-flanged-red.webp`,
  'Frost Brand': `${WEAPONS}/swords/greatsword-blue.webp`,
  'Sun Blade': `${WEAPONS}/swords/sword-gold-holy.webp`,
  'Vorpal Sword': `${WEAPONS}/swords/greatsword-crossguard-flanged-purple.webp`,
  'Luck Blade': `${WEAPONS}/swords/greatsword-guard-gold.webp`,
  'Nine Lives Stealer': `${WEAPONS}/swords/sword-katana-purple.webp`,
  'Sword of Life Stealing': `${WEAPONS}/swords/greatsword-evil-green.webp`,
  'Sword of Sharpness': `${WEAPONS}/swords/sword-guard-serrated.webp`,
  'Holy Avenger': `${WEAPONS}/swords/sword-gold-holy.webp`,
  'Defender': `${WEAPONS}/swords/sword-guard-blue.webp`,
  'Dancing Sword': `${WEAPONS}/swords/sword-runed-glowing.webp`,
  '+1 Longsword': `${WEAPONS}/swords/sword-guard-bronze.webp`,
  '+2 Longsword': `${WEAPONS}/swords/greatsword-guard-gold.webp`,
  '+3 Longsword': `${WEAPONS}/swords/greatsword-crossguard-embossed-gold.webp`,
  'Moonblade': `${WEAPONS}/swords/sword-guard-purple.webp`,
  'Dragon Slayer': `${WEAPONS}/swords/greatsword-guard-jewel-green.webp`,
  'Giant Slayer': `${WEAPONS}/swords/greatsword-crossguard-steel.webp`,

  // === DAGGERS ===
  // Common daggers
  'Dagger': `${WEAPONS}/daggers/dagger-simple-black.webp`,
  'Dirk': `${WEAPONS}/daggers/dagger-curved-guard.webp`,
  'Stiletto': `${WEAPONS}/daggers/dagger-straight-thin-black.webp`,
  'Sickle': `${WEAPONS}/daggers/dagger-crooked-black.webp`,

  // Magical daggers
  'Dagger of Venom': `${WEAPONS}/daggers/dagger-poisoned-curved-green.webp`,
  '+1 Dagger': `${WEAPONS}/daggers/dagger-curved-gold.webp`,
  '+2 Dagger': `${WEAPONS}/daggers/dagger-jeweled-blue.webp`,
  '+3 Dagger': `${WEAPONS}/daggers/dagger-jeweled-purple.webp`,
  'Assassin\'s Dagger': `${WEAPONS}/daggers/dagger-ritual-black.webp`,
  'Shadow Dagger': `${WEAPONS}/daggers/dagger-bone-purple.webp`,
  'Dagger of Blindsight': `${WEAPONS}/daggers/dagger-magical-glowing-blue.webp`,
  'Poisoner\'s Dagger': `${WEAPONS}/daggers/dagger-poisoned.webp`,

  // === AXES ===
  'Handaxe': `${WEAPONS}/axes/axe-hand-worn.webp`,
  'Battleaxe': `${WEAPONS}/axes/axe-battle-brown.webp`,
  'Greataxe': `${WEAPONS}/axes/axe-great-brown.webp`,
  'War Pick': `${WEAPONS}/axes/axe-pick-grey.webp`,
  '+1 Battleaxe': `${WEAPONS}/axes/axe-battle-steel.webp`,
  '+2 Battleaxe': `${WEAPONS}/axes/axe-great-gold.webp`,
  'Berserker Axe': `${WEAPONS}/axes/axe-great-red.webp`,

  // === BOWS ===
  'Shortbow': `${WEAPONS}/bows/bow-short.webp`,
  'Longbow': `${WEAPONS}/bows/bow-long.webp`,
  '+1 Longbow': `${WEAPONS}/bows/bow-ornate-gold.webp`,
  '+2 Longbow': `${WEAPONS}/bows/bow-ornate-purple.webp`,
  'Oathbow': `${WEAPONS}/bows/bow-ornate-blue.webp`,

  // === CROSSBOWS ===
  'Light Crossbow': `${WEAPONS}/crossbows/crossbow-light.webp`,
  'Heavy Crossbow': `${WEAPONS}/crossbows/crossbow-heavy.webp`,
  'Hand Crossbow': `${WEAPONS}/crossbows/crossbow-hand.webp`,
  '+1 Crossbow': `${WEAPONS}/crossbows/crossbow-ornate.webp`,

  // === MACES & HAMMERS ===
  'Mace': `${WEAPONS}/maces/mace-flanged.webp`,
  'Morningstar': `${WEAPONS}/maces/morning-star.webp`,
  'Flail': `${WEAPONS}/maces/flail-spiked.webp`,
  'Warhammer': `${WEAPONS}/hammers/hammer-war.webp`,
  'Light Hammer': `${WEAPONS}/hammers/hammer-throwing.webp`,
  'Maul': `${WEAPONS}/hammers/hammer-maul.webp`,
  'Mace of Disruption': `${WEAPONS}/maces/mace-holy-gold.webp`,
  'Mace of Smiting': `${WEAPONS}/maces/mace-ornate.webp`,
  'Mace of Terror': `${WEAPONS}/maces/mace-skull.webp`,
  '+1 Warhammer': `${WEAPONS}/hammers/hammer-war-gold.webp`,
  'Hammer of Thunderbolts': `${WEAPONS}/hammers/hammer-ornate-blue.webp`,

  // === POLEARMS ===
  'Spear': `${WEAPONS}/polearms/spear-simple.webp`,
  'Pike': `${WEAPONS}/polearms/pike-simple.webp`,
  'Halberd': `${WEAPONS}/polearms/halberd-simple.webp`,
  'Glaive': `${WEAPONS}/polearms/glaive-simple.webp`,
  'Javelin': `${WEAPONS}/polearms/javelin-simple.webp`,
  'Trident': `${WEAPONS}/polearms/trident-simple.webp`,
  'Lance': `${WEAPONS}/polearms/lance-simple.webp`,
  '+1 Spear': `${WEAPONS}/polearms/spear-ornate.webp`,
  'Trident of Fish Command': `${WEAPONS}/polearms/trident-ornate-blue.webp`,

  // === STAVES ===
  'Quarterstaff': `${WEAPONS}/staves/staff-simple.webp`,
  'Staff of Fire': `${WEAPONS}/staves/staff-fire.webp`,
  'Staff of Frost': `${WEAPONS}/staves/staff-crystal-blue.webp`,
  'Staff of Thunder and Lightning': `${WEAPONS}/staves/staff-lightning.webp`,
  'Staff of the Magi': `${WEAPONS}/staves/staff-ornate-purple.webp`,
  'Staff of Power': `${WEAPONS}/staves/staff-jeweled.webp`,
  'Staff of Healing': `${WEAPONS}/staves/staff-nature.webp`,
  'Staff of the Woodlands': `${WEAPONS}/staves/staff-leafy.webp`,
  'Staff of Withering': `${WEAPONS}/staves/staff-bone.webp`,

  // === WANDS ===
  'Wand': `${WEAPONS}/wands/wand-simple.webp`,
  'Wand of Fireballs': `${WEAPONS}/wands/wand-red.webp`,
  'Wand of Lightning Bolts': `${WEAPONS}/wands/wand-blue.webp`,
  'Wand of Magic Missiles': `${WEAPONS}/wands/wand-purple.webp`,
  'Wand of Polymorph': `${WEAPONS}/wands/wand-green.webp`,
  'Wand of Fear': `${WEAPONS}/wands/wand-skull.webp`,

  // === CLUBS ===
  'Club': `${WEAPONS}/clubs/club-simple.webp`,
  'Greatclub': `${WEAPONS}/clubs/club-great.webp`,

  // === AMMUNITION ===
  'Arrow': `${WEAPONS}/ammunition/arrow-simple.webp`,
  'Arrows (20)': `${WEAPONS}/ammunition/arrows-bundle.webp`,
  'Crossbow Bolt': `${WEAPONS}/ammunition/bolt-simple.webp`,
  '+1 Arrow': `${WEAPONS}/ammunition/arrow-ornate.webp`,
  'Arrow of Slaying': `${WEAPONS}/ammunition/arrow-poison.webp`,
};

/**
 * ARMOR & EQUIPMENT - Common and Magical Variants
 */
export const DND_ARMOR_ICONS = {
  // === BODY ARMOR ===
  'Padded Armor': `${EQUIPMENT}/chest/breastplate-cloth.webp`,
  'Leather Armor': `${EQUIPMENT}/chest/breastplate-leather.webp`,
  'Studded Leather': `${EQUIPMENT}/chest/breastplate-studded.webp`,
  'Hide Armor': `${EQUIPMENT}/chest/breastplate-fur.webp`,
  'Chain Shirt': `${EQUIPMENT}/chest/breastplate-chain.webp`,
  'Scale Mail': `${EQUIPMENT}/chest/breastplate-scale.webp`,
  'Breastplate': `${EQUIPMENT}/chest/breastplate-steel.webp`,
  'Half Plate': `${EQUIPMENT}/chest/breastplate-banded.webp`,
  'Ring Mail': `${EQUIPMENT}/chest/breastplate-ring.webp`,
  'Chain Mail': `${EQUIPMENT}/chest/chainmail.webp`,
  'Splint Armor': `${EQUIPMENT}/chest/breastplate-splint.webp`,
  'Plate Armor': `${EQUIPMENT}/chest/breastplate-plate.webp`,
  '+1 Leather Armor': `${EQUIPMENT}/chest/breastplate-leather-ornate.webp`,
  '+1 Chain Mail': `${EQUIPMENT}/chest/breastplate-chain-gold.webp`,
  '+1 Plate Armor': `${EQUIPMENT}/chest/breastplate-plate-gold.webp`,
  'Dragon Scale Mail': `${EQUIPMENT}/chest/breastplate-scale-green.webp`,
  'Mithral Armor': `${EQUIPMENT}/chest/breastplate-silver.webp`,
  'Adamantine Armor': `${EQUIPMENT}/chest/breastplate-dark.webp`,

  // === SHIELDS ===
  'Shield': `${EQUIPMENT}/shield/shield-round.webp`,
  'Wooden Shield': `${EQUIPMENT}/shield/shield-wood.webp`,
  '+1 Shield': `${EQUIPMENT}/shield/shield-ornate.webp`,
  '+2 Shield': `${EQUIPMENT}/shield/shield-gold.webp`,
  'Sentinel Shield': `${EQUIPMENT}/shield/shield-eye.webp`,
  'Spellguard Shield': `${EQUIPMENT}/shield/shield-rune.webp`,

  // === CLOAKS ===
  'Cloak': `${EQUIPMENT}/back/cloak-simple.webp`,
  'Cloak of Elvenkind': `${EQUIPMENT}/back/cloak-hooded-green.webp`,
  'Cloak of Protection': `${EQUIPMENT}/back/cloak-blue.webp`,
  'Cloak of the Bat': `${EQUIPMENT}/back/cloak-black.webp`,
  'Cloak of Displacement': `${EQUIPMENT}/back/cloak-purple.webp`,
  'Cape of the Mountebank': `${EQUIPMENT}/back/cape-red.webp`,
  'Wings of Flying': `${EQUIPMENT}/back/cape-feathered.webp`,

  // === BOOTS ===
  'Boots': `${EQUIPMENT}/feet/boots-leather.webp`,
  'Boots of Elvenkind': `${EQUIPMENT}/feet/boots-green.webp`,
  'Boots of Speed': `${EQUIPMENT}/feet/boots-winged.webp`,
  'Boots of Striding and Springing': `${EQUIPMENT}/feet/boots-blue.webp`,
  'Boots of the Winterlands': `${EQUIPMENT}/feet/boots-furred.webp`,
  'Winged Boots': `${EQUIPMENT}/feet/boots-winged-white.webp`,

  // === GLOVES & GAUNTLETS ===
  'Gloves': `${EQUIPMENT}/hand/gloves-leather.webp`,
  'Gauntlets': `${EQUIPMENT}/hand/gauntlets-steel.webp`,
  'Gauntlets of Ogre Power': `${EQUIPMENT}/hand/gauntlets-spiked.webp`,
  'Gloves of Missile Snaring': `${EQUIPMENT}/hand/gloves-ornate.webp`,
  'Gloves of Thievery': `${EQUIPMENT}/hand/gloves-black.webp`,

  // === HELMETS ===
  'Helmet': `${EQUIPMENT}/head/helmet-steel.webp`,
  'Helm of Brilliance': `${EQUIPMENT}/head/helmet-jeweled.webp`,
  'Helm of Comprehending Languages': `${EQUIPMENT}/head/helmet-rune.webp`,
  'Helm of Telepathy': `${EQUIPMENT}/head/helmet-crystal.webp`,
  'Circlet of Blasting': `${EQUIPMENT}/head/circlet-red.webp`,
  'Headband of Intellect': `${EQUIPMENT}/head/headband-gold.webp`,

  // === RINGS (using actual file names) ===
  'Ring': `${EQUIPMENT}/finger/ring-band-gold.webp`,
  'Ring of Protection': `${EQUIPMENT}/finger/ring-band-engraved-silver.webp`,
  'Ring of Spell Storing': `${EQUIPMENT}/finger/ring-cabochon-gold-blue.webp`,
  'Ring of Invisibility': `${EQUIPMENT}/finger/ring-band-thin-silver-teal.webp`,
  'Ring of Fire Resistance': `${EQUIPMENT}/finger/ring-cabochon-gold-red.webp`,
  'Ring of Cold Resistance': `${EQUIPMENT}/finger/ring-cabochon-silver-teal.webp`,
  'Ring of Lightning Resistance': `${EQUIPMENT}/finger/ring-faceted-gold-teal.webp`,
  'Ring of Telekinesis': `${EQUIPMENT}/finger/ring-cabochon-gold-purple.webp`,
  'Ring of Regeneration': `${EQUIPMENT}/finger/ring-cabochon-gold-green.webp`,
  'Ring of Three Wishes': `${EQUIPMENT}/finger/ring-crown-gold-red.webp`,
  'Ring of the Ram': `${EQUIPMENT}/finger/ring-horned-gold-red.webp`,
  'Ring of X-ray Vision': `${EQUIPMENT}/finger/ring-eye-gold-red.webp`,
  'Ring of Feather Falling': `${EQUIPMENT}/finger/ring-winged-gold-blue.webp`,
  'Ring of Water Walking': `${EQUIPMENT}/finger/ring-shell-white-blue.webp`,
  'Ring of Mind Shielding': `${EQUIPMENT}/finger/ring-band-skull-purple.webp`,
  'Ring of Evasion': `${EQUIPMENT}/finger/ring-faceted-silver-green.webp`,
  'Ring of Free Action': `${EQUIPMENT}/finger/ring-band-engraved-scrolls-gold.webp`,
  'Ring of Jumping': `${EQUIPMENT}/finger/ring-ball-leaves-green.webp`,
  'Ring of Swimming': `${EQUIPMENT}/finger/ring-fish-silver.webp`,
  'Ring of Warmth': `${EQUIPMENT}/finger/ring-cabochon-gold-orange.webp`,

  // === AMULETS & NECKLACES ===
  'Amulet': `${EQUIPMENT}/neck/amulet-simple.webp`,
  'Necklace': `${EQUIPMENT}/neck/necklace-simple.webp`,
  'Amulet of Health': `${EQUIPMENT}/neck/amulet-heart.webp`,
  'Amulet of Proof Against Detection': `${EQUIPMENT}/neck/amulet-eye.webp`,
  'Amulet of the Planes': `${EQUIPMENT}/neck/amulet-star.webp`,
  'Necklace of Fireballs': `${EQUIPMENT}/neck/necklace-gems-red.webp`,
  'Periapt of Health': `${EQUIPMENT}/neck/amulet-cross.webp`,
  'Periapt of Wound Closure': `${EQUIPMENT}/neck/amulet-bandage.webp`,
  'Scarab of Protection': `${EQUIPMENT}/neck/amulet-scarab.webp`,

  // === BELTS ===
  'Belt': `${EQUIPMENT}/waist/belt-leather.webp`,
  'Belt of Giant Strength': `${EQUIPMENT}/waist/belt-chain.webp`,
  'Belt of Dwarvenkind': `${EQUIPMENT}/waist/belt-rune.webp`,

  // === ROBES ===
  'Robe': `${EQUIPMENT}/chest/robe-simple.webp`,
  'Robes of the Archmagi': `${EQUIPMENT}/chest/robe-ornate.webp`,
  'Robe of Eyes': `${EQUIPMENT}/chest/robe-eyes.webp`,
  'Robe of Stars': `${EQUIPMENT}/chest/robe-star.webp`,
};

/**
 * POTIONS - Using actual file names
 */
export const DND_POTION_ICONS = {
  // Healing Potions
  'Potion of Healing': `${CONSUMABLES}/potions/potion-flask-corked-shiny-red.webp`,
  'Potion of Greater Healing': `${CONSUMABLES}/potions/bottle-round-corked-red.webp`,
  'Potion of Superior Healing': `${CONSUMABLES}/potions/bottle-round-corked-orante-red.webp`,
  'Potion of Supreme Healing': `${CONSUMABLES}/potions/potion-tube-corked-glowing-red.webp`,

  // Resistance Potions
  'Potion of Fire Resistance': `${CONSUMABLES}/potions/potion-flask-corked-orange.webp`,
  'Potion of Cold Resistance': `${CONSUMABLES}/potions/potion-flask-corked-cyan.webp`,
  'Potion of Lightning Resistance': `${CONSUMABLES}/potions/potion-flask-corked-yellow.webp`,
  'Potion of Acid Resistance': `${CONSUMABLES}/potions/potion-flask-corked-green.webp`,
  'Potion of Poison Resistance': `${CONSUMABLES}/potions/bottle-conical-corked-labeled-skull-poison-green.webp`,
  'Potion of Necrotic Resistance': `${CONSUMABLES}/potions/potion-vial-corked-purple.webp`,

  // Ability Potions
  'Potion of Giant Strength': `${CONSUMABLES}/potions/bottle-round-corked-orange.webp`,
  'Potion of Heroism': `${CONSUMABLES}/potions/potion-bottle-corked-fancy-blue.webp`,
  'Potion of Speed': `${CONSUMABLES}/potions/flask-corked-blue-glow.webp`,
  'Potion of Invisibility': `${CONSUMABLES}/potions/potion-bottle-corked-white.webp`,
  'Potion of Flying': `${CONSUMABLES}/potions/potion-flask-corked-teal.webp`,
  'Potion of Diminution': `${CONSUMABLES}/potions/vial-cork-green.webp`,
  'Potion of Growth': `${CONSUMABLES}/potions/bottle-round-corked-pink.webp`,
  'Potion of Gaseous Form': `${CONSUMABLES}/potions/bottle-conical-fumes-green.webp`,
  'Potion of Water Breathing': `${CONSUMABLES}/potions/potion-flask-corked-blue.webp`,
  'Potion of Mind Reading': `${CONSUMABLES}/potions/flask-corked-purple-glow.webp`,
  'Potion of Clairvoyance': `${CONSUMABLES}/potions/potion-bottle-corked-fancy-orange.webp`,
  'Potion of Animal Friendship': `${CONSUMABLES}/potions/round-cork-leaf-green.webp`,
  'Potion of Climbing': `${CONSUMABLES}/potions/potion-tube-corked-orange.webp`,
  'Potion of Longevity': `${CONSUMABLES}/potions/bottle-ornate-bat-teal.webp`,
  'Potion of Vitality': `${CONSUMABLES}/potions/potion-round-corked-glowing-green.webp`,

  // Poison
  'Basic Poison': `${CONSUMABLES}/potions/potion-jar-corked-labeled-poison-skull-green.webp`,
  'Serpent Venom': `${CONSUMABLES}/potions/round-decorated-snake-green.webp`,
  'Wyvern Poison': `${CONSUMABLES}/potions/flask-ornate-skull-green.webp`,
  'Purple Worm Poison': `${CONSUMABLES}/potions/conical-mushroom-poison-red.webp`,

  // Other Potions
  'Oil of Etherealness': `${CONSUMABLES}/potions/bottle-corked-blue.webp`,
  'Oil of Slipperiness': `${CONSUMABLES}/potions/bottle-corked-green.webp`,
  'Oil of Sharpness': `${CONSUMABLES}/potions/vial-cork-red.webp`,
  'Philter of Love': `${CONSUMABLES}/potions/potion-flask-corked-labeled-pink.webp`,
  'Elixir of Health': `${CONSUMABLES}/potions/potion-tube-corked-green.webp`,
  'Dust of Disappearance': `${CONSUMABLES}/potions/vial-ornet-silver-black.webp`,
};

/**
 * SCROLLS
 */
export const DND_SCROLL_ICONS = {
  'Spell Scroll (Cantrip)': `${SUNDRIES}/scrolls/scroll-plain-tan.webp`,
  'Spell Scroll (1st Level)': `${SUNDRIES}/scrolls/scroll-bound-brown-tan.webp`,
  'Spell Scroll (2nd Level)': `${SUNDRIES}/scrolls/scroll-bound-blue-tan.webp`,
  'Spell Scroll (3rd Level)': `${SUNDRIES}/scrolls/scroll-bound-green.webp`,
  'Spell Scroll (4th Level)': `${SUNDRIES}/scrolls/scroll-bound-gold-tan.webp`,
  'Spell Scroll (5th Level)': `${SUNDRIES}/scrolls/scroll-runed-brown.webp`,
  'Spell Scroll (6th Level)': `${SUNDRIES}/scrolls/scroll-runed-brown-blue.webp`,
  'Spell Scroll (7th Level)': `${SUNDRIES}/scrolls/scroll-runed-brown-purple.webp`,
  'Spell Scroll (8th Level)': `${SUNDRIES}/scrolls/scroll-magical-yellow.webp`,
  'Spell Scroll (9th Level)': `${SUNDRIES}/scrolls/scroll-bound-sealed-gold-red.webp`,
  'Scroll of Protection': `${SUNDRIES}/scrolls/scroll-symbol-circle-white.webp`,
};

/**
 * CONTAINERS & BAGS
 */
export const DND_CONTAINER_ICONS = {
  'Backpack': `${CONTAINERS}/bags/pack-leather-brown.webp`,
  'Bag of Holding': `${CONTAINERS}/bags/sack-leather-purple.webp`,
  'Bag of Tricks': `${CONTAINERS}/bags/pouch-leather-gold-red.webp`,
  'Handy Haversack': `${CONTAINERS}/bags/pack-engraved-leather-tan.webp`,
  'Pouch': `${CONTAINERS}/bags/pouch-simple-brown.webp`,
  'Sack': `${CONTAINERS}/bags/sack-simple-brown.webp`,
  'Quiver': `${CONTAINERS}/ammunition/arrows-quiver-brown.webp`,
  'Efficient Quiver': `${CONTAINERS}/ammunition/arrows-quiver-purple-gold.webp`,
  'Chest': `${CONTAINERS}/chest/chest-simple-steel-brown.webp`,
  'Treasure Chest': `${CONTAINERS}/chest/chest-small-gold-cherry.webp`,
};

/**
 * GEMS & TREASURE
 */
export const DND_GEM_ICONS = {
  'Azurite': `${COMMODITIES}/gems/gem-rough-cushion-blue.webp`,
  'Banded Agate': `${COMMODITIES}/gems/gem-rough-cushion-orange.webp`,
  'Blue Quartz': `${COMMODITIES}/gems/gem-faceted-teardrop-blue.webp`,
  'Malachite': `${COMMODITIES}/gems/gem-rough-cushion-green.webp`,
  'Obsidian': `${COMMODITIES}/gems/gem-raw-rough-black.webp`,
  'Tiger Eye': `${COMMODITIES}/gems/gem-rough-cushion-yellow.webp`,
  'Turquoise': `${COMMODITIES}/gems/gem-rough-cushion-teal.webp`,
  'Bloodstone': '/assets/icons/generated/dmg/items/bloodstone.webp',
  'Carnelian': '/assets/icons/generated/dmg/items/carnelian.webp',
  'Citrine': '/assets/icons/generated/dmg/items/citrine.webp',
  'Moonstone': '/assets/icons/generated/dmg/items/moonstone.webp',
  'Onyx': `${COMMODITIES}/gems/gem-faceted-teardrop-black.webp`,
  'Quartz': `${COMMODITIES}/gems/gem-cluster-white.webp`,
  'Amethyst': `${COMMODITIES}/gems/gem-cluster-purple.webp`,
  'Coral': `${COMMODITIES}/gems/gem-cluster-red.webp`,
  'Pearl': `${COMMODITIES}/gems/pearl-natural.webp`,
  'Tourmaline': `${COMMODITIES}/gems/gem-cluster-teal.webp`,
  'Aquamarine': `${COMMODITIES}/gems/gem-faceted-diamond-blue.webp`,
  'Black Pearl': `${COMMODITIES}/gems/pearl-purple.webp`,
  'Topaz': `${COMMODITIES}/gems/gem-faceted-diamond-yellow.webp`,
  'Emerald': `${COMMODITIES}/gems/gem-faceted-diamond-green.webp`,
  'Fire Opal': `${COMMODITIES}/gems/pearl-fire.webp`,
  'Diamond': `${COMMODITIES}/gems/gem-faceted-diamond-white.webp`,
  'Ruby': `${COMMODITIES}/gems/gem-faceted-diamond-red.webp`,
  'Amber': '/assets/icons/generated/dmg/items/amber.webp',
  'Black Opal': '/assets/icons/generated/dmg/items/black_opal.webp',
  'Black Sapphire': '/assets/icons/generated/dmg/items/black_sapphire.webp',
  'Blue Sapphire': '/assets/icons/generated/dmg/items/blue_sapphire.webp',
  'Blue Spinel': '/assets/icons/generated/dmg/items/blue_spinel.webp',
  'Chalcedony': '/assets/icons/generated/dmg/items/chalcedony.webp',
  'Chrysoberyl': '/assets/icons/generated/dmg/items/chrysoberyl.webp',
  'Chrysoprase': '/assets/icons/generated/dmg/items/chrysoprase.webp',
  'Eye Agate': '/assets/icons/generated/dmg/items/eye_agate.webp',
  'Garnet': '/assets/icons/generated/dmg/items/garnet.webp',
  'Hematite': '/assets/icons/generated/dmg/items/hematite.webp',
  'Jacinth': '/assets/icons/generated/dmg/items/jacinth.webp',
  'Jasper': '/assets/icons/generated/dmg/items/jasper.webp',
  'Jet': '/assets/icons/generated/dmg/items/jet.webp',
  'Lapis Lazuli': '/assets/icons/generated/dmg/items/lapis_lazuli.webp',
  'Moss Agate': '/assets/icons/generated/dmg/items/moss_agate.webp',
};

/**
 * CURRENCY & MONEY
 */
export const DND_CURRENCY_ICONS = {
  'Copper Piece': `${COMMODITIES}/currency/coin-embossed-sword-copper.webp`,
  'Silver Piece': `${COMMODITIES}/currency/coin-embossed-skull-silver.webp`,
  'Electrum Piece': `${COMMODITIES}/currency/coin-embossed-star-gold.webp`,
  'Gold Piece': `${COMMODITIES}/currency/coin-plain-gold.webp`,
  'Platinum Piece': `${COMMODITIES}/currency/coin-embossed-crown-gold.webp`,
  'Gold Coins': `${COMMODITIES}/currency/coins-plain-stack-gold.webp`,
  'Silver Coins': `${COMMODITIES}/currency/coins-plain-stack-silver.webp`,
  'Mixed Coins': `${COMMODITIES}/currency/coins-assorted-mix-copper-silver-gold.webp`,
  'Coin Pouch': `${COMMODITIES}/currency/coins-plain-pouch-gold.webp`,
};

/**
 * TOOLS & KITS
 */
export const DND_TOOL_ICONS = {
  'Thieves\' Tools': `${TOOLS}/hand/lockpicks-steel-grey.webp`,
  'Smith\'s Tools': `${TOOLS}/hand/hammer-mallet-brown.webp`,
  'Carpenter\'s Tools': `${TOOLS}/hand/saw-steel-grey.webp`,
  'Alchemist\'s Supplies': `${TOOLS}/laboratory/alembic-glass-ball-blue.webp`,
  'Herbalism Kit': `${TOOLS}/laboratory/mortar-herbs-yellow.webp`,
  'Poisoner\'s Kit': `${TOOLS}/laboratory/vial-orange.webp`,
  'Navigator\'s Tools': `${TOOLS}/navigation/compass-brass-blue-red.webp`,
  'Cartographer\'s Tools': `${TOOLS}/navigation/map-marked-brown.webp`,

  // Musical Instruments
  'Lute': `${TOOLS}/instruments/lute-gold-brown.webp`,
  'Lyre': `${TOOLS}/instruments/harp-lap-brown.webp`,
  'Harp': `${TOOLS}/instruments/harp-white.webp`,
  'Flute': `${TOOLS}/instruments/flute-simple-wood.webp`,
  'Pan Flute': `${TOOLS}/instruments/pipe-flute-brown.webp`,
  'Horn': `${TOOLS}/instruments/horn-red-brown.webp`,
  'Drum': `${TOOLS}/instruments/drum-brown-red.webp`,

  // Gaming Sets
  'Dice Set': `${SUNDRIES}/gaming/dice-pair-white-green.webp`,
  'Playing Card Set': `${SUNDRIES}/gaming/playing-cards.webp`,
  'Chess Set': `${SUNDRIES}/gaming/chess-knight-white.webp`,
};

/**
 * ADVENTURING GEAR
 */
export const DND_GEAR_ICONS = {
  // Light Sources
  'Torch': `${SUNDRIES}/lights/candle-lit-yellow.webp`,
  'Candle': `${SUNDRIES}/lights/candle-unlit-white.webp`,
  'Lantern': `${SUNDRIES}/lights/candle-pillar-lit-yellow.webp`,

  // Books
  'Book': `${SUNDRIES}/books/book-simple-brown.webp`,
  'Spellbook': `${SUNDRIES}/books/book-embossed-gold-purple.webp`,
  'Tome of Understanding': `${SUNDRIES}/books/book-embossed-gold-green.webp`,
  'Tome of Clear Thought': `${SUNDRIES}/books/book-embossed-jewel-blue-red.webp`,
  'Tome of Leadership': `${SUNDRIES}/books/book-embossed-gold-red.webp`,

  // Containers
  'Vial': `${CONSUMABLES}/potions/vial-cork-empty.webp`,
  'Flask': `${CONSUMABLES}/potions/bottle-corked-empty.webp`,
  'Bottle': `${CONSUMABLES}/potions/bottle-corked-blue.webp`,

  // Food
  'Rations': `${CONSUMABLES}/food/dried-meat-jerky-fish-red.webp`,
  'Bread': `${CONSUMABLES}/grains/bread-loaf-boule-tan.webp`,
  'Cheese': `${CONSUMABLES}/food/cheese-wedge-swiss-yellow.webp`,
  'Meat': `${CONSUMABLES}/food/steak-cooked-grilled-brown.webp`,
  'Ale': `${CONSUMABLES}/drinks/alcohol-beer-mug-yellow.webp`,
  'Wine': `${CONSUMABLES}/drinks/wine-amphora-clay-red.webp`,

  // Generated Gear
  'Waterskin': '/assets/icons/generated/gear/waterskin.webp',
  'Two-Person Tent': '/assets/icons/generated/gear/tent_two_person.webp',
  'Tent': '/assets/icons/generated/gear/tent_two_person.webp',
  'Whetstone': '/assets/icons/generated/gear/whetstone.webp',
  'Abacus': '/assets/icons/generated/gear/abacus.webp',
  'Bedroll': '/assets/icons/generated/gear/bedroll.webp',
  'Vial': '/assets/icons/generated/gear/vial_of_acid.webp', // Fallback for simple vial
  'Vial of Acid': '/assets/icons/generated/gear/vial_of_acid.webp',
  'Acid (vial)': '/assets/icons/generated/gear/vial_of_acid.webp',
  'Alchemist\'s Fire': '/assets/icons/generated/gear/alchemists_fire.webp',
  'Alchemist\'s Fire (flask)': '/assets/icons/generated/gear/alchemists_fire.webp',
  'Antitoxin': '/assets/icons/generated/gear/antitoxin.webp',
  'Antitoxin (vial)': '/assets/icons/generated/gear/antitoxin.webp',

  // Mundane equipment batch 01 - painterly contact-sheet collection
  'Barrel': '/assets/icons/generated/mundane/gear/barrel.webp',
  'Basket': '/assets/icons/generated/mundane/gear/basket.webp',
  'Bell': '/assets/icons/generated/mundane/gear/bell.webp',
  'Blanket': '/assets/icons/generated/mundane/gear/blanket.webp',
  'Block and Tackle': '/assets/icons/generated/mundane/gear/block_and_tackle.webp',
  'Bucket': '/assets/icons/generated/mundane/gear/bucket.webp',
  'Caltrops': '/assets/icons/generated/mundane/gear/caltrops.webp',
  'Caltrops (bag of 20)': '/assets/icons/generated/mundane/gear/caltrops.webp',
  'Crowbar': '/assets/icons/generated/mundane/gear/crowbar.webp',
  'Grappling Hook': '/assets/icons/generated/mundane/gear/grappling_hook.webp',

  // Mundane ranged batch 02 - painterly contact-sheet collection
  'Arrows (20)': '/assets/icons/generated/mundane/ranged/arrows_20.webp',
  'Bolt': '/assets/icons/generated/mundane/ranged/crossbow_bolts_20.webp',
  'Bolts (20)': '/assets/icons/generated/mundane/ranged/crossbow_bolts_20.webp',
  'Crossbow Bolt': '/assets/icons/generated/mundane/ranged/crossbow_bolts_20.webp',
  'Crossbow Bolts (20)': '/assets/icons/generated/mundane/ranged/crossbow_bolts_20.webp',
  'Sling Bullet': '/assets/icons/generated/mundane/ranged/sling_bullets_20.webp',
  'Sling Bullets (20)': '/assets/icons/generated/mundane/ranged/sling_bullets_20.webp',
  'Shortbow': '/assets/icons/generated/mundane/ranged/shortbow.webp',
  'Light Crossbow': '/assets/icons/generated/mundane/ranged/light_crossbow.webp',
  'Quiver': '/assets/icons/generated/mundane/ranged/quiver.webp',
  'Boots of Striding': '/assets/icons/generated/mundane/ranged/boots_of_striding.webp',
  'Blowgun Needle': '/assets/icons/generated/mundane/ranged/blowgun_needles_50.webp',
  'Blowgun Needles (50)': '/assets/icons/generated/mundane/ranged/blowgun_needles_50.webp',
  'Needle': '/assets/icons/generated/mundane/ranged/blowgun_needles_50.webp',
  'Needles (50)': '/assets/icons/generated/mundane/ranged/blowgun_needles_50.webp',
  'Hunting Trap': '/assets/icons/generated/mundane/ranged/hunting_trap.webp',

  // Gauntlet merchant collection - painterly transparent item art
  'Elixir of Minor Strength': '/assets/icons/generated/gauntlet/merchant/elixir_minor_strength.webp',
  'Elixir of Minor Agility': '/assets/icons/generated/gauntlet/merchant/elixir_minor_agility.webp',
  'Elixir of Minor Charm': '/assets/icons/generated/gauntlet/merchant/elixir_minor_charm.webp',
  'Crowd-Pleaser Tonic': '/assets/icons/generated/gauntlet/merchant/crowd_pleaser_tonic.webp',
  'Amulet of Minor Charm': '/assets/icons/generated/gauntlet/merchant/amulet_minor_charm.webp',
  'Pendant of the Crowd': '/assets/icons/generated/gauntlet/merchant/pendant_of_the_crowd.webp',
  'Training Gloves': '/assets/icons/generated/gauntlet/merchant/training_gloves.webp',
  'Crowd-Pleaser\'s Mask': '/assets/icons/generated/gauntlet/merchant/crowd_pleasers_mask.webp',
  'Arena Fighter\'s Belt': '/assets/icons/generated/gauntlet/merchant/arena_fighters_belt.webp',
  'Elixir of Strength': '/assets/icons/generated/gauntlet/merchant/elixir_strength.webp',
  'Elixir of Agility': '/assets/icons/generated/gauntlet/merchant/elixir_agility.webp',
  'Elixir of Shadows': '/assets/icons/generated/gauntlet/merchant/elixir_shadows.webp',
  'Elixir of Insight': '/assets/icons/generated/gauntlet/merchant/elixir_insight.webp',
  'Gladiator\'s Draught': '/assets/icons/generated/gauntlet/merchant/gladiators_draught.webp',
  'Potion of Fire Breath': '/assets/icons/generated/gauntlet/merchant/potion_fire_breath.webp',
  'Potion of Resistance': '/assets/icons/generated/gauntlet/merchant/potion_resistance.webp',
  'Drow Poison': '/assets/icons/generated/gauntlet/merchant/drow_poison.webp',
  'Elixir of Cunning': '/assets/icons/generated/gauntlet/merchant/elixir_cunning.webp',
  'Scholar\'s Mind Elixir': '/assets/icons/generated/gauntlet/merchant/scholars_mind_elixir.webp',
  'Champion\'s Vigor': '/assets/icons/generated/gauntlet/merchant/champions_vigor.webp',
  'Potion of Invulnerability': '/assets/icons/generated/gauntlet/merchant/potion_invulnerability.webp',
  'Elixir of the Master Performer': '/assets/icons/generated/gauntlet/merchant/elixir_master_performer.webp',
  'Elixir of the Perfect Spy': '/assets/icons/generated/gauntlet/merchant/elixir_perfect_spy.webp',
  'Arena Legend\'s Brew': '/assets/icons/generated/gauntlet/merchant/arena_legends_brew.webp',
  'Elixir of the Ultimate Warrior': '/assets/icons/generated/gauntlet/merchant/elixir_ultimate_warrior.webp',
  'Elixir of Supreme Charm': '/assets/icons/generated/gauntlet/merchant/elixir_supreme_charm.webp',
  'Crowd Master\'s Essence': '/assets/icons/generated/gauntlet/merchant/crowd_masters_essence.webp',
  'Elixir of Godlike Prowess': '/assets/icons/generated/gauntlet/merchant/elixir_godlike_prowess.webp',
  'Arena King\'s Draught': '/assets/icons/generated/gauntlet/merchant/arena_kings_draught.webp',
  'Amulet of Insight': '/assets/icons/generated/gauntlet/merchant/amulet_insight.webp',
  'Scroll of Cure Wounds': '/assets/icons/generated/gauntlet/merchant/scroll_cure_wounds.webp',
  'Scroll of Magic Missile': '/assets/icons/generated/gauntlet/merchant/scroll_magic_missile.webp',
  'Scroll of Hold Person': '/assets/icons/generated/gauntlet/merchant/scroll_hold_person.webp',
  'Scroll of Invisibility': '/assets/icons/generated/gauntlet/merchant/scroll_invisibility.webp',
  'Scroll of Misty Step': '/assets/icons/generated/gauntlet/merchant/scroll_misty_step.webp',
  'Gladiator\'s Pendant': '/assets/icons/generated/gauntlet/merchant/gladiators_pendant.webp',
  'Amulet of Proof Against Detection': '/assets/icons/generated/gauntlet/merchant/amulet_proof_detection.webp',
  'Circlet of Intellect': '/assets/icons/generated/gauntlet/merchant/circlet_intellect.webp',
  'Scroll of Fireball': '/assets/icons/generated/gauntlet/merchant/scroll_fireball.webp',
  'Scroll of Counterspell': '/assets/icons/generated/gauntlet/merchant/scroll_counterspell.webp',
  'Scroll of Haste': '/assets/icons/generated/gauntlet/merchant/scroll_haste.webp',
  'Champion\'s Cloak': '/assets/icons/generated/gauntlet/merchant/champions_cloak.webp',
  'Cloak of the Bat': '/assets/icons/generated/gauntlet/merchant/cloak_of_the_bat.webp',
  'Arena Champion\'s Helm': '/assets/icons/generated/gauntlet/merchant/arena_champions_helm.webp',
  'Gauntlets of the Gladiator': '/assets/icons/generated/gauntlet/merchant/gauntlets_gladiator.webp',
  'Cloak of the Legendary Victor': '/assets/icons/generated/gauntlet/merchant/cloak_legendary_victor.webp',
  'Boots of the Wind': '/assets/icons/generated/gauntlet/merchant/boots_of_wind.webp',
  'Circlet of the Magi': '/assets/icons/generated/gauntlet/merchant/circlet_of_magi.webp',
  'Banner of the Victor': '/assets/icons/generated/gauntlet/merchant/banner_of_victor.webp',
  'Crown of the Arena King': '/assets/icons/generated/gauntlet/merchant/crown_arena_king.webp',
  'Mantle of the Perfect Spy': '/assets/icons/generated/gauntlet/merchant/mantle_perfect_spy.webp',
  'Climber\'s Kit': '/assets/icons/generated/gauntlet/merchant/climbers_kit.webp',
  'Thundering Mace': '/assets/icons/generated/gauntlet/merchant/thundering_mace.webp',
  'Goblin-Bane Sword': '/assets/icons/generated/gauntlet/merchant/goblin_bane_sword.webp',
  'Orc Slayer Axe': '/assets/icons/generated/gauntlet/merchant/orc_slayer_axe.webp',
  'Helm of Awareness': '/assets/icons/generated/gauntlet/merchant/helm_awareness.webp',
  'Belt of Hill Giant Strength': '/assets/icons/generated/gauntlet/merchant/belt_hill_giant_strength.webp',
  '+1 Shield': '/assets/icons/generated/gauntlet/merchant/shield_plus_1.webp',
  'Showman\'s Blade': '/assets/icons/generated/gauntlet/merchant/showmans_blade.webp',
  'Helm of the Lord\'s Alliance': '/assets/icons/generated/gauntlet/merchant/helm_lords_alliance.webp',
  'Belt of Fire Giant Strength': '/assets/icons/generated/gauntlet/merchant/belt_fire_giant_strength.webp',
  '+2 Shield': '/assets/icons/generated/gauntlet/merchant/shield_plus_2.webp',
  'Conqueror\'s Helm': '/assets/icons/generated/gauntlet/merchant/conquerors_helm.webp',
  'Arena Grandmaster Armor': '/assets/icons/generated/gauntlet/merchant/arena_grandmaster_armor.webp',
  'Armor of Etherealness': '/assets/icons/generated/gauntlet/merchant/armor_etherealness.webp',
  'Armor of the Arena God': '/assets/icons/generated/gauntlet/merchant/armor_arena_god.webp',
  'Black velvet mask stitched with silver thread': '/assets/icons/generated/dmg/items/black_velvet_mask_silver_thread.webp',
  'Brass mug with jade inlay': '/assets/icons/generated/dmg/items/brass_mug_jade_inlay.webp',
  'Bronze crown': '/assets/icons/generated/dmg/items/bronze_crown.webp',
  'Carved bone statuette': '/assets/icons/generated/dmg/items/carved_bone_statuette.webp',
  'Carved ivory statuette': '/assets/icons/generated/dmg/items/carved_ivory_statuette.webp',
  'Cloth-of-gold vestments': '/assets/icons/generated/dmg/items/cloth_of_gold_vestments.webp',
  'Copper chalice with silver filigree': '/assets/icons/generated/dmg/items/copper_chalice_silver_filigree.webp',
  'Embroidered glove set with jewel chips': '/assets/icons/generated/dmg/items/embroidered_gloves_jewel_chips.webp',
  'Embroidered silk and velvet mantle set with numerous moonstones': '/assets/icons/generated/dmg/items/embroidered_mantle_moonstones.webp',
  'Embroidered silk handkerchief': '/assets/icons/generated/dmg/items/embroidered_silk_handkerchief.webp',
  'Gold jewelry box with platinum filigree': '/assets/icons/generated/dmg/items/gold_jewelry_box_platinum_filigree.webp',
  'Gold locket with a painted portrait inside': '/assets/icons/generated/dmg/items/gold_locket_painted_portrait.webp',
  'Gold music box': '/assets/icons/generated/dmg/items/gold_music_box.webp',
  'Jeweled anklet': '/assets/icons/generated/dmg/items/jeweled_anklet.webp',
  'Jeweled gold crown': '/assets/icons/generated/dmg/items/jeweled_gold_crown.webp',
  'Obsidian statuette with gold fittings and inlay': '/assets/icons/generated/dmg/items/obsidian_statuette_gold_fittings.webp',
  // DMG compendium artwork batch - dedicated exact-name mappings
  '+1 Rod of the Pact Keeper': '/assets/icons/generated/dmg/items/plus_1_rod_of_the_pact_keeper.webp',
  '+1 Wand of the War Mage': '/assets/icons/generated/dmg/items/plus_1_wand_of_the_war_mage.webp',
  '+2 Rod of the Pact Keeper': '/assets/icons/generated/dmg/items/plus_2_rod_of_the_pact_keeper.webp',
  '+2 Wand of the War Mage': '/assets/icons/generated/dmg/items/plus_2_wand_of_the_war_mage.webp',
  '+3 Rod of the Pact Keeper': '/assets/icons/generated/dmg/items/plus_3_rod_of_the_pact_keeper.webp',
  '+3 Wand of the War Mage': '/assets/icons/generated/dmg/items/plus_3_wand_of_the_war_mage.webp',
  'Antimatter Rifle': '/assets/icons/generated/dmg/items/antimatter_rifle.webp',
  'Assassin\'s Blood': '/assets/icons/generated/dmg/items/assassins_blood.webp',
  'Automatic Rifle': '/assets/icons/generated/dmg/items/automatic_rifle.webp',
  'Bead of Force': '/assets/icons/generated/dmg/items/bead_of_force.webp',
  'Belt of Cloud Giant Strength': '/assets/icons/generated/dmg/items/belt_of_cloud_giant_strength.webp',
  'Belt of Frost Giant Strength': '/assets/icons/generated/dmg/items/belt_of_frost_giant_strength.webp',
  'Bomb': '/assets/icons/generated/dmg/items/bomb.webp',
  'Boots of Levitation': '/assets/icons/generated/dmg/items/boots_of_levitation.webp',
  'Burnt Othur Fumes': '/assets/icons/generated/dmg/items/burnt_othur_fumes.webp',
  'Cap of Water Breathing': '/assets/icons/generated/dmg/items/cap_of_water_breathing.webp',
  'Carpet of Flying, 3 ft. × 5 ft.': '/assets/icons/generated/dmg/items/carpet_of_flying_3_ft_x_5_ft.webp',
  'Carpet of Flying, 4 ft. × 6 ft.': '/assets/icons/generated/dmg/items/carpet_of_flying_4_ft_x_6_ft.webp',
  'Carpet of Flying, 5 ft. × 7 ft.': '/assets/icons/generated/dmg/items/carpet_of_flying_5_ft_x_7_ft.webp',
  'Carpet of Flying, 6 ft. × 9 ft.': '/assets/icons/generated/dmg/items/carpet_of_flying_6_ft_x_9_ft.webp',
  'Carrion Crawler Mucus': '/assets/icons/generated/dmg/items/carrion_crawler_mucus.webp',
  'Cloak of Arachnida': '/assets/icons/generated/dmg/items/cloak_of_arachnida.webp',
  'Crystal Ball': '/assets/icons/generated/dmg/items/crystal_ball.webp',
  'Crystal Ball of Mind Reading': '/assets/icons/generated/dmg/items/crystal_ball_of_mind_reading.webp',
  'Crystal Ball of Telepathy': '/assets/icons/generated/dmg/items/crystal_ball_of_telepathy.webp',
  'Crystal Ball of True Seeing': '/assets/icons/generated/dmg/items/crystal_ball_of_true_seeing.webp',
  'Deck of Illusions': '/assets/icons/generated/dmg/items/deck_of_illusions.webp',
  'Diamond': '/assets/icons/generated/dmg/items/diamond.webp',
  'Dust of Dryness': '/assets/icons/generated/dmg/items/dust_of_dryness.webp',
  'Elemental Gem, Red Corundum': '/assets/icons/generated/dmg/items/elemental_gem_red_corundum.webp',
  'Elemental Gem, Yellow Diamond': '/assets/icons/generated/dmg/items/elemental_gem_yellow_diamond.webp',
  'Energy Cell': '/assets/icons/generated/dmg/items/energy_cell.webp',
  'Essence of Ether': '/assets/icons/generated/dmg/items/essence_of_ether.webp',
  'Eye of Vecna': '/assets/icons/generated/dmg/items/eye_of_vecna.webp',
  'Eyes of Minute Seeing': '/assets/icons/generated/dmg/items/eyes_of_minute_seeing.webp',
  'Figurine of Wondrous Power, Bronze Griffon': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_bronze_griffon.webp',
  'Figurine of Wondrous Power, Ebony Fly': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_ebony_fly.webp',
  'Figurine of Wondrous Power, Golden Lions': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_golden_lions.webp',
  'Figurine of Wondrous Power, Ivory Goats': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_ivory_goats.webp',
  'Figurine of Wondrous Power, Marble Elephant': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_marble_elephant.webp',
  'Figurine of Wondrous Power, Obsidian Steed': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_obsidian_steed.webp',
  'Figurine of Wondrous Power, Onyx Dog': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_onyx_dog.webp',
  'Figurine of Wondrous Power, Serpentine Owl': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_serpentine_owl.webp',
  'Figurine of Wondrous Power, Silver Raven': '/assets/icons/generated/dmg/items/figurine_of_wondrous_power_silver_raven.webp',
  'Fragmentation Grenade': '/assets/icons/generated/dmg/items/fragmentation_grenade.webp',
  'Gloves of Swimming and Climbing': '/assets/icons/generated/dmg/items/gloves_of_swimming_and_climbing.webp',
  'Grenade Launcher': '/assets/icons/generated/dmg/items/grenade_launcher.webp',
  'Hand of Vecna': '/assets/icons/generated/dmg/items/hand_of_vecna.webp',
  'Horseshoes of a Zephyr': '/assets/icons/generated/dmg/items/horseshoes_of_a_zephyr.webp',
  'Horseshoes of Speed': '/assets/icons/generated/dmg/items/horseshoes_of_speed.webp',
  'Hunting Rifle': '/assets/icons/generated/dmg/items/hunting_rifle.webp',
  'Ioun Stone, Absorption': '/assets/icons/generated/dmg/items/ioun_stone_absorption.webp',
  'Ioun Stone, Agility': '/assets/icons/generated/dmg/items/ioun_stone_agility.webp',
  'Ioun Stone, Awareness': '/assets/icons/generated/dmg/items/ioun_stone_awareness.webp',
  'Ioun Stone, Fortitude': '/assets/icons/generated/dmg/items/ioun_stone_fortitude.webp',
  'Ioun Stone, Greater Absorption': '/assets/icons/generated/dmg/items/ioun_stone_greater_absorption.webp',
  'Ioun Stone, Insight': '/assets/icons/generated/dmg/items/ioun_stone_insight.webp',
  'Ioun Stone, Intellect': '/assets/icons/generated/dmg/items/ioun_stone_intellect.webp',
  'Ioun Stone, Leadership': '/assets/icons/generated/dmg/items/ioun_stone_leadership.webp',
  'Ioun Stone, Mastery': '/assets/icons/generated/dmg/items/ioun_stone_mastery.webp',
  'Ioun Stone, Protection': '/assets/icons/generated/dmg/items/ioun_stone_protection.webp',
  'Ioun Stone, Regeneration': '/assets/icons/generated/dmg/items/ioun_stone_regeneration.webp',
  'Ioun Stone, Reserve': '/assets/icons/generated/dmg/items/ioun_stone_reserve.webp',
  'Ioun Stone, Strength': '/assets/icons/generated/dmg/items/ioun_stone_strength.webp',
  'Ioun Stone, Sustenance': '/assets/icons/generated/dmg/items/ioun_stone_sustenance.webp',
  'Laser Pistol': '/assets/icons/generated/dmg/items/laser_pistol.webp',
  'Laser Rifle': '/assets/icons/generated/dmg/items/laser_rifle.webp',
  'Malice': '/assets/icons/generated/dmg/items/malice.webp',
  'Manual of Gainful Exercise': '/assets/icons/generated/dmg/items/manual_of_gainful_exercise.webp',
  'Midnight Tears': '/assets/icons/generated/dmg/items/midnight_tears.webp',
  'Obsidian': '/assets/icons/generated/dmg/items/obsidian.webp',
  'Oil of Taggit': '/assets/icons/generated/dmg/items/oil_of_taggit.webp',
  'Old masterpiece painting': '/assets/icons/generated/dmg/items/old_masterpiece_painting.webp',
  'Onyx': '/assets/icons/generated/dmg/items/onyx.webp',
  'Painted gold war mask': '/assets/icons/generated/dmg/items/painted_gold_war_mask.webp',
  'Pair of engraved bone dice': '/assets/icons/generated/dmg/items/pair_of_engraved_bone_dice.webp',
  'Periapt of Proof against Poison': '/assets/icons/generated/dmg/items/periapt_of_proof_against_poison.webp',
  'Peridot': '/assets/icons/generated/dmg/items/peridot.webp',
  'Portable Hole': '/assets/icons/generated/dmg/items/portable_hole.webp',
  'Potion of Cloud Giant Strength': '/assets/icons/generated/dmg/items/potion_of_cloud_giant_strength.webp',
  'Potion of Fire Giant Strength': '/assets/icons/generated/dmg/items/potion_of_fire_giant_strength.webp',
  'Potion of Force Resistance': '/assets/icons/generated/dmg/items/potion_of_force_resistance.webp',
  'Potion of Frost Giant Strength': '/assets/icons/generated/dmg/items/potion_of_frost_giant_strength.webp',
  'Potion of Hill Giant Strength': '/assets/icons/generated/dmg/items/potion_of_hill_giant_strength.webp',
  'Potion of Psychic Resistance': '/assets/icons/generated/dmg/items/potion_of_psychic_resistance.webp',
  'Potion of Radiant Resistance': '/assets/icons/generated/dmg/items/potion_of_radiant_resistance.webp',
  'Potion of Stone Giant Strength': '/assets/icons/generated/dmg/items/potion_of_stone_giant_strength.webp',
  'Potion of Storm Giant Strength': '/assets/icons/generated/dmg/items/potion_of_storm_giant_strength.webp',
  'Potion of Thunder Resistance': '/assets/icons/generated/dmg/items/potion_of_thunder_resistance.webp',
  'Quartz': '/assets/icons/generated/dmg/items/quartz.webp',
  'Quaal\'s Feather Token, Anchor': '/assets/icons/generated/dmg/items/quaals_feather_token_anchor.webp',
  'Quaal\'s Feather Token, Bird': '/assets/icons/generated/dmg/items/quaals_feather_token_bird.webp',
  'Quaal\'s Feather Token, Fan': '/assets/icons/generated/dmg/items/quaals_feather_token_fan.webp',
  'Quaal\'s Feather Token, Swan Boat': '/assets/icons/generated/dmg/items/quaals_feather_token_swan_boat.webp',
  'Quaal\'s Feather Token, Tree': '/assets/icons/generated/dmg/items/quaals_feather_token_tree.webp',
  'Revolver': '/assets/icons/generated/dmg/items/revolver.webp',
  'Rhodochrosite': '/assets/icons/generated/dmg/items/rhodochrosite.webp',
  'Robe of Scintillating Colors': '/assets/icons/generated/dmg/items/robe_of_scintillating_colors.webp',
  'Rod of Security': '/assets/icons/generated/dmg/items/rod_of_security.webp',
  'Rope of Climbing': '/assets/icons/generated/dmg/items/rope_of_climbing.webp',

  // Player's Handbook 2024 compendium artwork - dedicated exact-name mappings
  'Airship': '/assets/icons/generated/xphb/items/airship.webp',
  'Amulet': '/assets/icons/generated/xphb/items/amulet.webp',
  'Brewer\'s Supplies': '/assets/icons/generated/xphb/items/brewers_supplies.webp',
  'Burglar\'s Pack': '/assets/icons/generated/xphb/items/burglars_pack.webp',
  'Calligrapher\'s Supplies': '/assets/icons/generated/xphb/items/calligraphers_supplies.webp',
  'Camel': '/assets/icons/generated/xphb/items/camel.webp',
  'Carriage': '/assets/icons/generated/xphb/items/carriage.webp',
  'Chariot': '/assets/icons/generated/xphb/items/chariot.webp',
  'Cobbler\'s Tools': '/assets/icons/generated/xphb/items/cobblers_tools.webp',
  'Cook\'s Utensils': '/assets/icons/generated/xphb/items/cooks_utensils.webp',
  'Costume': '/assets/icons/generated/xphb/items/costume.webp',
  'Diplomat\'s Pack': '/assets/icons/generated/xphb/items/diplomats_pack.webp',
  'Disguise Kit': '/assets/icons/generated/xphb/items/disguise_kit.webp',
  'Draft Horse': '/assets/icons/generated/xphb/items/draft_horse.webp',
  'Dulcimer': '/assets/icons/generated/xphb/items/dulcimer.webp',
  'Dungeoneer\'s Pack': '/assets/icons/generated/xphb/items/dungeoneers_pack.webp',
  'Emblem': '/assets/icons/generated/xphb/items/emblem.webp',
  'Entertainer\'s Pack': '/assets/icons/generated/xphb/items/entertainers_pack.webp',
  'Exotic Saddle': '/assets/icons/generated/xphb/items/exotic_saddle.webp',
  'Explorer\'s Pack': '/assets/icons/generated/xphb/items/explorers_pack.webp',
  'Feed (per day)': '/assets/icons/generated/xphb/items/feed_per_day.webp',
  'Fine Clothes': '/assets/icons/generated/xphb/items/fine_clothes.webp',
  'Firearm Bullet': '/assets/icons/generated/xphb/items/firearm_bullet.webp',
  'Firearm Bullets (10)': '/assets/icons/generated/xphb/items/firearm_bullets_10.webp',
  'Forgery Kit': '/assets/icons/generated/xphb/items/forgery_kit.webp',
  'Galley': '/assets/icons/generated/xphb/items/galley.webp',
  'Glassblower\'s Tools': '/assets/icons/generated/xphb/items/glassblowers_tools.webp',
  'Holy Water': '/assets/icons/generated/xphb/items/holy_water.webp',
  'Ink': '/assets/icons/generated/xphb/items/ink.webp',
  'Ink Pen': '/assets/icons/generated/xphb/items/ink_pen.webp',
  'Iron Pot': '/assets/icons/generated/xphb/items/iron_pot.webp',
  'Jeweler\'s Tools': '/assets/icons/generated/xphb/items/jewelers_tools.webp',
  'Jug': '/assets/icons/generated/xphb/items/jug.webp',
  'Keelboat': '/assets/icons/generated/xphb/items/keelboat.webp',
  'Ladder': '/assets/icons/generated/xphb/items/ladder.webp',
  'Leatherworker\'s Tools': '/assets/icons/generated/xphb/items/leatherworkers_tools.webp',
  'Longship': '/assets/icons/generated/xphb/items/longship.webp',
  'Magnifying Glass': '/assets/icons/generated/xphb/items/magnifying_glass.webp',
  'Manacles': '/assets/icons/generated/xphb/items/manacles.webp',
  'Map': '/assets/icons/generated/xphb/items/map.webp',
  'Map or Scroll Case': '/assets/icons/generated/xphb/items/map_or_scroll_case.webp',
  'Mason\'s Tools': '/assets/icons/generated/xphb/items/masons_tools.webp',
  'Mastiff': '/assets/icons/generated/xphb/items/mastiff.webp',
  'Military Saddle': '/assets/icons/generated/xphb/items/military_saddle.webp',
  'Mirror': '/assets/icons/generated/xphb/items/mirror.webp',
  'Mule': '/assets/icons/generated/xphb/items/mule.webp',
  'Orb': '/assets/icons/generated/xphb/items/orb.webp',
  'Painter\'s Supplies': '/assets/icons/generated/xphb/items/painters_supplies.webp',
  'Paper': '/assets/icons/generated/xphb/items/paper.webp',
  'Parchment': '/assets/icons/generated/xphb/items/parchment.webp',
  'Perfume': '/assets/icons/generated/xphb/items/perfume.webp',
  'Playing Cards': '/assets/icons/generated/xphb/items/playing_cards.webp',
  'Pole': '/assets/icons/generated/xphb/items/pole.webp',
  'Pony': '/assets/icons/generated/xphb/items/pony.webp',
  'Portable Ram': '/assets/icons/generated/xphb/items/portable_ram.webp',
  'Potter\'s Tools': '/assets/icons/generated/xphb/items/potters_tools.webp',
  'Priest\'s Pack': '/assets/icons/generated/xphb/items/priests_pack.webp',
  'Psychic Blade': '/assets/icons/generated/xphb/items/psychic_blade.webp',
  'Reliquary': '/assets/icons/generated/xphb/items/reliquary.webp',
  'Riding Horse': '/assets/icons/generated/xphb/items/riding_horse.webp',
  'Riding Saddle': '/assets/icons/generated/xphb/items/riding_saddle.webp',
  'Robe': '/assets/icons/generated/xphb/items/robe.webp',
  'Rowboat': '/assets/icons/generated/xphb/items/rowboat.webp',
  'Sailing Ship': '/assets/icons/generated/xphb/items/sailing_ship.webp',
  'Scholar\'s Pack': '/assets/icons/generated/xphb/items/scholars_pack.webp',
  'Shawm': '/assets/icons/generated/xphb/items/shawm.webp',
  'Shovel': '/assets/icons/generated/xphb/items/shovel.webp',
  'Signal Whistle': '/assets/icons/generated/xphb/items/signal_whistle.webp',
  'Sled': '/assets/icons/generated/xphb/items/sled.webp',
  'Sprig of Mistletoe': '/assets/icons/generated/xphb/items/sprig_of_mistletoe.webp',
  'Spyglass': '/assets/icons/generated/xphb/items/spyglass.webp',
  'Stabling (per day)': '/assets/icons/generated/xphb/items/stabling_per_day.webp',
  'Three-Dragon Ante Set': '/assets/icons/generated/xphb/items/three_dragon_ante_set.webp',
  'Tinderbox': '/assets/icons/generated/xphb/items/tinderbox.webp',
  'Tinker\'s Tools': '/assets/icons/generated/xphb/items/tinkers_tools.webp',
  'Traveler\'s Clothes': '/assets/icons/generated/xphb/items/travelers_clothes.webp',
  'Trinket': '/assets/icons/generated/xphb/items/trinket.webp',
  'Viol': '/assets/icons/generated/xphb/items/viol.webp',
  'Wagon': '/assets/icons/generated/xphb/items/wagon.webp',
  'Wand': '/assets/icons/generated/xphb/items/wand.webp',
  'Warhorse': '/assets/icons/generated/xphb/items/warhorse.webp',
  'Warship': '/assets/icons/generated/xphb/items/warship.webp',
  'Weaver\'s Tools': '/assets/icons/generated/xphb/items/weavers_tools.webp',
  'Woodcarver\'s Tools': '/assets/icons/generated/xphb/items/woodcarvers_tools.webp',
  'Wooden Staff': '/assets/icons/generated/xphb/items/wooden_staff.webp',
  'Yew Wand': '/assets/icons/generated/xphb/items/yew_wand.webp',

  // Additional DMG compendium artwork - dedicated exact-name mappings
  'Ruby': '/assets/icons/generated/dmg/items/ruby.webp',
  'Saddle of the Cavalier': '/assets/icons/generated/dmg/items/saddle_of_the_cavalier.webp',
  'Sentinel Shield': '/assets/icons/generated/dmg/items/sentinel_shield.webp',
  'Shotgun': '/assets/icons/generated/dmg/items/shotgun.webp',
  'Silver and gold brooch': '/assets/icons/generated/dmg/items/silver_and_gold_brooch.webp',
  'Silver ewer': '/assets/icons/generated/dmg/items/silver_ewer.webp',
  'Silver necklace with a gemstone pendant': '/assets/icons/generated/dmg/items/silver_necklace_with_a_gemstone_pendant.webp',
  'Smoke Grenade': '/assets/icons/generated/dmg/items/smoke_grenade.webp',
  'Staff of Striking': '/assets/icons/generated/dmg/items/staff_of_striking.webp',
  'Star Ruby': '/assets/icons/generated/dmg/items/star_ruby.webp',
  'Star Sapphire': '/assets/icons/generated/dmg/items/star_sapphire.webp',
  'Talisman of Pure Good': '/assets/icons/generated/dmg/items/talisman_of_pure_good.webp',
  'Tome of the Stilled Tongue': '/assets/icons/generated/dmg/items/tome_of_the_stilled_tongue.webp',
  'Topaz': '/assets/icons/generated/dmg/items/topaz.webp',
  'Torpor': '/assets/icons/generated/dmg/items/torpor.webp',
  'Truth Serum': '/assets/icons/generated/dmg/items/truth_serum.webp',
  'Well of Many Worlds': '/assets/icons/generated/dmg/items/well_of_many_worlds.webp',
  'Yellow Sapphire': '/assets/icons/generated/dmg/items/yellow_sapphire.webp',
  'Zircon': '/assets/icons/generated/dmg/items/zircon.webp',
  'Armor of Vulnerability (Bludgeoning)': '/assets/icons/generated/dmg/items/armor_of_vulnerability_bludgeoning.webp',
  'Armor of Vulnerability (Piercing)': '/assets/icons/generated/dmg/items/armor_of_vulnerability_piercing.webp',
  'Armor of Vulnerability (Slashing)': '/assets/icons/generated/dmg/items/armor_of_vulnerability_slashing.webp',
  'Automatic Pistol': '/assets/icons/generated/dmg/items/automatic_pistol.webp',
  'Dynamite (stick)': '/assets/icons/generated/dmg/items/dynamite_stick_2014.webp',
  'Gold bird cage with electrum filigree': '/assets/icons/generated/dmg/items/gold_bird_cage_with_electrum_filigree.webp',
  'Gunpowder Keg': '/assets/icons/generated/dmg/items/gunpowder_keg_2014.webp',
  'Jade game board with solid gold playing pieces': '/assets/icons/generated/dmg/items/jade_game_board_with_solid_gold_playing_pieces.webp',
  'Large gold bracelet': '/assets/icons/generated/dmg/items/large_gold_bracelet.webp',
  'Large well-made tapestry': '/assets/icons/generated/dmg/items/large_well_made_tapestry.webp',
  'Modern Bullet': '/assets/icons/generated/dmg/items/modern_bullet.webp',
  'Modern Bullets (10)': '/assets/icons/generated/dmg/items/modern_bullets_10.webp',
  'Painted gold child\'s sarcophagus': '/assets/icons/generated/dmg/items/painted_gold_childs_sarcophagus.webp',
  'Platinum bracelet set with a sapphire': '/assets/icons/generated/dmg/items/platinum_bracelet_set_with_a_sapphire.webp',
  'Renaissance Bullet': '/assets/icons/generated/dmg/items/renaissance_bullet.webp',
  'Renaissance Bullets (10)': '/assets/icons/generated/dmg/items/renaissance_bullets_10.webp',
  'Silk robe with gold embroidery': '/assets/icons/generated/dmg/items/silk_robe_with_gold_embroidery.webp',
  'Small gold bracelet': '/assets/icons/generated/dmg/items/small_gold_bracelet.webp',
  'Small gold idol': '/assets/icons/generated/dmg/items/small_gold_idol.webp',
  'Small gold statuette set with rubies': '/assets/icons/generated/dmg/items/small_gold_statuette_set_with_rubies.webp',
  'Small mirror set in a painted wooden frame': '/assets/icons/generated/dmg/items/small_mirror_set_in_a_painted_wooden_frame.webp',
  '+1 Wraps of Unarmed Power': '/assets/icons/generated/dmg/items/plus_1_wraps_of_unarmed_power.webp',
  '+2 Wraps of Unarmed Power': '/assets/icons/generated/dmg/items/plus_2_wraps_of_unarmed_power.webp',
  '+3 Wraps of Unarmed Power': '/assets/icons/generated/dmg/items/plus_3_wraps_of_unarmed_power.webp',
  'Baba Yaga\'s Dancing Broom': '/assets/icons/generated/dmg/items/baba_yagas_dancing_broom.webp',
  'Bead of Nourishment': '/assets/icons/generated/dmg/items/bead_of_nourishment.webp',
  'Bead of Refreshment': '/assets/icons/generated/dmg/items/bead_of_refreshment.webp',
  'Bejeweled gold bracelet': '/assets/icons/generated/dmg/items/bejeweled_gold_bracelet.webp',
  'Boots of False Tracks': '/assets/icons/generated/dmg/items/boots_of_false_tracks.webp',
  'Bundle of sheet music representing the lost dirges of a famous composer': '/assets/icons/generated/dmg/items/bundle_of_sheet_music_representing_the_lost_dirges_of_a_famous_composer.webp',
  'Canvas (1 sq. yd.)': '/assets/icons/generated/dmg/items/canvas_1_sq_yd.webp',
  'Charlatan\'s Die': '/assets/icons/generated/dmg/items/charlatans_die.webp',
  'Chicken': '/assets/icons/generated/dmg/items/chicken.webp',
  'Cinnamon': '/assets/icons/generated/dmg/items/cinnamon.webp',
  'Clockwork Amulet': '/assets/icons/generated/dmg/items/clockwork_amulet.webp',
  'Clothes of Mending': '/assets/icons/generated/dmg/items/clothes_of_mending.webp',
  'Cloves': '/assets/icons/generated/dmg/items/cloves.webp',
  'Cotton Cloth (1 sq. yd.)': '/assets/icons/generated/dmg/items/cotton_cloth_1_sq_yd.webp',
  'Cow': '/assets/icons/generated/dmg/items/cow.webp',
  'Detailed, life-sized dragonborn skull cast in electrum': '/assets/icons/generated/dmg/items/detailed_life_sized_dragonborn_skull_cast_in_electrum.webp',
  'Dynamite Stick': '/assets/icons/generated/dmg/items/dynamite_stick_2024.webp',
  'Enspelled Staff (Cantrip)': '/assets/icons/generated/dmg/items/enspelled_staff_cantrip.webp',
  'Enspelled Staff (Level 1)': '/assets/icons/generated/dmg/items/enspelled_staff_level_1.webp',
  'Enspelled Staff (Level 2)': '/assets/icons/generated/dmg/items/enspelled_staff_level_2.webp',
  'Enspelled Staff (Level 3)': '/assets/icons/generated/dmg/items/enspelled_staff_level_3.webp',
  'Enspelled Staff (Level 4)': '/assets/icons/generated/dmg/items/enspelled_staff_level_4.webp',
  'Enspelled Staff (Level 5)': '/assets/icons/generated/dmg/items/enspelled_staff_level_5.webp',
  'Enspelled Staff (Level 6)': '/assets/icons/generated/dmg/items/enspelled_staff_level_6.webp',
  'Enspelled Staff (Level 7)': '/assets/icons/generated/dmg/items/enspelled_staff_level_7.webp',
  'Enspelled Staff (Level 8)': '/assets/icons/generated/dmg/items/enspelled_staff_level_8.webp',
  'Ersatz Eye': '/assets/icons/generated/dmg/items/ersatz_eye.webp',
  'Flour': '/assets/icons/generated/dmg/items/flour.webp',
  'Gilded royal coach or funeral barge': '/assets/icons/generated/dmg/items/gilded_royal_coach_or_funeral_barge.webp',
  'Ginger': '/assets/icons/generated/dmg/items/ginger.webp',
  'Gold Bar (5-pound)': '/assets/icons/generated/dmg/items/gold_bar_5_pound.webp',
  'Gold birdcage with electrum filigree': '/assets/icons/generated/dmg/items/gold_birdcage_with_electrum_filigree.webp',
  'Gold bracelet': '/assets/icons/generated/dmg/items/gold_bracelet.webp',
  'Gold idol': '/assets/icons/generated/dmg/items/gold_idol.webp',
  'Gold statuette set with rubies': '/assets/icons/generated/dmg/items/gold_statuette_set_with_rubies.webp',
  'Gunpowder (keg)': '/assets/icons/generated/dmg/items/gunpowder_keg_2024.webp',
  'Handheld mirror set in a painted wooden frame': '/assets/icons/generated/dmg/items/handheld_mirror_set_in_a_painted_wooden_frame.webp',
  'Hat of Many Spells': '/assets/icons/generated/dmg/items/hat_of_many_spells.webp',
  'Instrument of Scribing': '/assets/icons/generated/dmg/items/instrument_of_scribing.webp',
  'Iron': '/assets/icons/generated/dmg/items/iron.webp',
  'Jade game board with gold playing pieces': '/assets/icons/generated/dmg/items/jade_game_board_with_gold_playing_pieces.webp',
  'Linen (1 sq. yd.)': '/assets/icons/generated/dmg/items/linen_1_sq_yd.webp',
  'Lock of Trickery': '/assets/icons/generated/dmg/items/lock_of_trickery.webp',
  'Lolth\'s Sting': '/assets/icons/generated/dmg/items/lolths_sting.webp',
  'Mystery Key': '/assets/icons/generated/dmg/items/mystery_key.webp',
  'Orb of Time': '/assets/icons/generated/dmg/items/orb_of_time.webp',
  'Pepper': '/assets/icons/generated/dmg/items/pepper.webp',
  'Perfume of Bewitching': '/assets/icons/generated/dmg/items/perfume_of_bewitching.webp',
  'Pig': '/assets/icons/generated/dmg/items/pig.webp',
  'Pole of Angling': '/assets/icons/generated/dmg/items/pole_of_angling.webp',
  'Pot of Awakening': '/assets/icons/generated/dmg/items/pot_of_awakening.webp',
  'Potion of Comprehension': '/assets/icons/generated/dmg/items/potion_of_comprehension.webp',
  'Rope of Mending': '/assets/icons/generated/dmg/items/rope_of_mending.webp',
  'Ruby of the War Mage': '/assets/icons/generated/dmg/items/ruby_of_the_war_mage.webp',
  'Saffron': '/assets/icons/generated/dmg/items/saffron.webp',
  'Salt': '/assets/icons/generated/dmg/items/salt.webp',
  'Scroll of Titan Summoning (Animal Lord)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_animal_lord.webp',

  // Final DMG 2024 compendium artwork - dedicated exact-name mappings
  'Scroll of Titan Summoning (Blob of Annihilation)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_blob_of_annihilation.webp',
  'Scroll of Titan Summoning (Colossus)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_colossus.webp',
  'Scroll of Titan Summoning (Elemental Cataclysm)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_elemental_cataclysm.webp',
  'Scroll of Titan Summoning (Empyrean)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_empyrean.webp',
  'Scroll of Titan Summoning (Kraken)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_kraken.webp',
  'Scroll of Titan Summoning (Tarrasque)': '/assets/icons/generated/dmg/items/scroll_of_titan_summoning_tarrasque.webp',
  'Semiautomatic Pistol': '/assets/icons/generated/dmg/items/semiautomatic_pistol.webp',
  'Set of gold nesting dolls': '/assets/icons/generated/dmg/items/set_of_gold_nesting_dolls.webp',
  'Sheep': '/assets/icons/generated/dmg/items/sheep.webp',
  'Silk vestments with gold embroidery': '/assets/icons/generated/dmg/items/silk_vestments_with_gold_embroidery.webp',
  'Silver Bar (2-pound)': '/assets/icons/generated/dmg/items/silver_bar_2_pound.webp',
  'Silver Bar (5-pound)': '/assets/icons/generated/dmg/items/silver_bar_5_pound.webp',
  'Spell Scroll (Level 1)': '/assets/icons/generated/dmg/items/spell_scroll_level_1.webp',
  'Spell Scroll (Level 2)': '/assets/icons/generated/dmg/items/spell_scroll_level_2.webp',
  'Spell Scroll (Level 3)': '/assets/icons/generated/dmg/items/spell_scroll_level_3.webp',
  'Spell Scroll (Level 4)': '/assets/icons/generated/dmg/items/spell_scroll_level_4.webp',
  'Spell Scroll (Level 5)': '/assets/icons/generated/dmg/items/spell_scroll_level_5.webp',
  'Spell Scroll (Level 6)': '/assets/icons/generated/dmg/items/spell_scroll_level_6.webp',
  'Spell Scroll (Level 7)': '/assets/icons/generated/dmg/items/spell_scroll_level_7.webp',
  'Spell Scroll (Level 8)': '/assets/icons/generated/dmg/items/spell_scroll_level_8.webp',
  'Spell Scroll (Level 9)': '/assets/icons/generated/dmg/items/spell_scroll_level_9.webp',
  'Staff of Adornment': '/assets/icons/generated/dmg/items/staff_of_adornment.webp',
  'Staff of Birdcalls': '/assets/icons/generated/dmg/items/staff_of_birdcalls.webp',
  'Tankard of Sobriety': '/assets/icons/generated/dmg/items/tankard_of_sobriety.webp',
  'Veteran\'s Cane': '/assets/icons/generated/dmg/items/veterans_cane.webp',
  'Wand of Conducting': '/assets/icons/generated/dmg/items/wand_of_conducting.webp',
  'Wand of Pyrotechnics': '/assets/icons/generated/dmg/items/wand_of_pyrotechnics.webp',
  'Well-made tapestry that is 10 feet by 10 feet': '/assets/icons/generated/dmg/items/well_made_tapestry_that_is_10_feet_by_10_feet.webp',
  'Wheat': '/assets/icons/generated/dmg/items/wheat.webp',
};

// Add to Weapons
DND_WEAPON_ICONS['Blowgun'] = '/assets/icons/generated/weapons/blowgun.webp';
DND_WEAPON_ICONS['Flail'] = '/assets/icons/generated/weapons/flail.webp';
DND_WEAPON_ICONS['Glaive'] = '/assets/icons/generated/weapons/glaive.webp';
DND_WEAPON_ICONS['Greatclub'] = '/assets/icons/generated/weapons/greatclub.webp';
DND_WEAPON_ICONS['Halberd'] = '/assets/icons/generated/weapons/halberd.webp';
DND_WEAPON_ICONS['Lance'] = '/assets/icons/generated/weapons/lance.webp';
DND_WEAPON_ICONS['Light Hammer'] = '/assets/icons/generated/weapons/light_hammer.webp';
DND_WEAPON_ICONS['Maul'] = '/assets/icons/generated/weapons/maul.webp';
DND_WEAPON_ICONS['Morningstar'] = '/assets/icons/generated/weapons/morningstar.webp';
DND_WEAPON_ICONS['Pike'] = '/assets/icons/generated/weapons/pike.webp';
DND_WEAPON_ICONS['Trident'] = '/assets/icons/generated/weapons/trident.webp';
DND_WEAPON_ICONS['War Pick'] = '/assets/icons/generated/weapons/war_pick.webp';
DND_WEAPON_ICONS['Whip'] = '/assets/icons/generated/weapons/whip.webp';
DND_WEAPON_ICONS['Club'] = '/assets/icons/generated/weapons/club.webp';
DND_WEAPON_ICONS['Dagger'] = '/assets/icons/generated/weapons/dagger.webp';
DND_WEAPON_ICONS['Dart'] = '/assets/icons/generated/weapons/dart.webp';
DND_WEAPON_ICONS['Greataxe'] = '/assets/icons/generated/weapons/greataxe.webp';
DND_WEAPON_ICONS['Greatsword'] = '/assets/icons/generated/weapons/greatsword.webp';
DND_WEAPON_ICONS['Handaxe'] = '/assets/icons/generated/weapons/handaxe.webp';

// Add to Armor
DND_ARMOR_ICONS['Breastplate'] = '/assets/icons/generated/armor/breastplate.webp';
DND_ARMOR_ICONS['Half Plate'] = '/assets/icons/generated/armor/half_plate.webp';
DND_ARMOR_ICONS['Half Plate Armor'] = '/assets/icons/generated/armor/half_plate.webp';
DND_ARMOR_ICONS['Hide Armor'] = '/assets/icons/generated/armor/hide_armor.webp';
DND_ARMOR_ICONS['Ring Mail'] = '/assets/icons/generated/armor/ring_mail.webp';
DND_ARMOR_ICONS['Chain Mail'] = '/assets/icons/generated/armor/chain_mail.webp';
DND_ARMOR_ICONS['Chain Shirt'] = '/assets/icons/generated/armor/chain_shirt.webp';
DND_ARMOR_ICONS['Leather Armor'] = '/assets/icons/generated/armor/leather_armor.webp';
DND_ARMOR_ICONS['Plate Armor'] = '/assets/icons/generated/armor/plate_armor.webp';
DND_ARMOR_ICONS['Scale Mail'] = '/assets/icons/generated/armor/scale_mail.webp';
DND_ARMOR_ICONS['Studded Leather'] = '/assets/icons/generated/armor/studded_leather.webp';
DND_ARMOR_ICONS['Studded Leather Armor'] = '/assets/icons/generated/armor/studded_leather.webp';
DND_ARMOR_ICONS['Shield'] = '/assets/icons/generated/armor/shield.webp';
DND_ARMOR_ICONS['Padded Armor'] = '/assets/icons/generated/armor/padded_armor.webp';
DND_ARMOR_ICONS['Splint Armor'] = '/assets/icons/generated/armor/splint_armor.webp';

// Gauntlet merchant armor - shared painterly equipment collection
DND_ARMOR_ICONS['Stormguard Leather'] = '/assets/icons/generated/gauntlet/equipment/stormguard_leather.webp';
DND_ARMOR_ICONS["Gladiator's Armor"] = '/assets/icons/generated/gauntlet/equipment/gladiators_armor.webp';
DND_ARMOR_ICONS['Soulward Armor'] = '/assets/icons/generated/gauntlet/equipment/soulward_armor.webp';
DND_ARMOR_ICONS["Arena Veteran's Plate"] = '/assets/icons/generated/gauntlet/equipment/arena_veterans_plate.webp';

// Add to Tools
DND_TOOL_ICONS['Bagpipes'] = '/assets/icons/generated/instruments/bagpipes.webp';
DND_TOOL_ICONS['Alchemist\'s Supplies'] = '/assets/icons/generated/tools/alchemist_supplies.webp';
DND_TOOL_ICONS['Herbalism Kit'] = '/assets/icons/generated/tools/herbalism_kit.webp';
DND_TOOL_ICONS['Smith\'s Tools'] = '/assets/icons/generated/tools/smiths_tools.webp';
DND_TOOL_ICONS['Thieves\' Tools'] = '/assets/icons/generated/tools/thieves_tools.webp';
DND_TOOL_ICONS['Thieves Tools'] = '/assets/icons/generated/tools/thieves_tools.webp';


/**
 * Master function to get icon for any D&D item
 */
export function getDnDItemIcon(itemName) {
  const allMappings = {
    ...DND_WEAPON_ICONS,
    ...DND_ARMOR_ICONS,
    ...DND_POTION_ICONS,
    ...DND_SCROLL_ICONS,
    ...DND_CONTAINER_ICONS,
    ...DND_GEM_ICONS,
    ...DND_CURRENCY_ICONS,
    ...DND_TOOL_ICONS,
    ...DND_GEAR_ICONS,
  };

  // Exact match
  if (allMappings[itemName]) {
    return allMappings[itemName];
  }

  // Case-insensitive match
  const lowerName = itemName.toLowerCase();
  for (const [key, value] of Object.entries(allMappings)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }

  // Partial match
  for (const [key, value] of Object.entries(allMappings)) {
    if (key.toLowerCase().includes(lowerName) || lowerName.includes(key.toLowerCase())) {
      return value;
    }
  }

  return null;
}

export default {
  weapons: DND_WEAPON_ICONS,
  armor: DND_ARMOR_ICONS,
  potions: DND_POTION_ICONS,
  scrolls: DND_SCROLL_ICONS,
  containers: DND_CONTAINER_ICONS,
  gems: DND_GEM_ICONS,
  currency: DND_CURRENCY_ICONS,
  tools: DND_TOOL_ICONS,
  gear: DND_GEAR_ICONS,
  getIcon: getDnDItemIcon,
};
