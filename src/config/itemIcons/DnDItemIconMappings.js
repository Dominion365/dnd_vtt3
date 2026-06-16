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
  'Bloodstone': `${COMMODITIES}/gems/gem-faceted-teardrop-red.webp`,
  'Carnelian': `${COMMODITIES}/gems/gem-faceted-teardrop-orange.webp`,
  'Citrine': `${COMMODITIES}/gems/gem-faceted-teardrop-yellow.webp`,
  'Moonstone': `${COMMODITIES}/gems/gem-faceted-teardrop-white.webp`,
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
