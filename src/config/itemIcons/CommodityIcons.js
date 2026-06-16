/**
 * Commodity Icon Mappings
 * Maps D&D commodities (gems, currency, treasure, materials) to their corresponding icon paths
 */

const BASE_PATH = '/assets/icons/commodities';

// Gem icons
export const GEM_ICONS = {
  // Faceted gems
  diamondBlue: `${BASE_PATH}/gems/gem-faceted-diamond-blue.webp`,
  diamondPink: `${BASE_PATH}/gems/gem-faceted-diamond-pink.webp`,
  diamondGreen: `${BASE_PATH}/gems/gem-faceted-diamond-green.webp`,
  
  // Round gems
  rubyRed: `${BASE_PATH}/gems/gem-rough-cushion-red.webp`,
  emeraldGreen: `${BASE_PATH}/gems/gem-rough-cushion-green.webp`,
  sapphireBlue: `${BASE_PATH}/gems/gem-rough-cushion-blue.webp`,
  amethystPurple: `${BASE_PATH}/gems/gem-rough-cushion-purple.webp`,
  topazYellow: `${BASE_PATH}/gems/gem-rough-cushion-yellow.webp`,
  topazOrange: `${BASE_PATH}/gems/gem-rough-cushion-orange.webp`,
  opalWhite: `${BASE_PATH}/gems/gem-rough-cushion-white.webp`,
  
  // Teardrop gems
  teardropBlue: `${BASE_PATH}/gems/gem-faceted-teardrop-blue.webp`,
  teardropPink: `${BASE_PATH}/gems/gem-faceted-teardrop-pink.webp`,
  teardropTeal: `${BASE_PATH}/gems/gem-faceted-teardrop-teal.webp`,
  
  // Rough gems
  roughGreen: `${BASE_PATH}/gems/gem-raw-rough-green.webp`,
  roughPurple: `${BASE_PATH}/gems/gem-raw-rough-purple.webp`,
  roughTeal: `${BASE_PATH}/gems/gem-raw-rough-teal.webp`,
  
  // Gem fragments
  fragmentsBlue: `${BASE_PATH}/gems/gem-fragments-blue.webp`,
  fragmentsGreen: `${BASE_PATH}/gems/gem-fragments-green.webp`,
  fragmentsPink: `${BASE_PATH}/gems/gem-fragments-pink.webp`,
  fragmentsPurple: `${BASE_PATH}/gems/gem-fragments-purple.webp`,
  fragmentsRed: `${BASE_PATH}/gems/gem-fragments-red.webp`,
  fragmentsTeal: `${BASE_PATH}/gems/gem-fragments-teal.webp`,
  
  // Gem clusters
  clusterBlue: `${BASE_PATH}/gems/gem-cluster-blue-white.webp`,
  clusterPink: `${BASE_PATH}/gems/gem-cluster-pink.webp`,
  clusterPurple: `${BASE_PATH}/gems/gem-cluster-purple.webp`,
  clusterRed: `${BASE_PATH}/gems/gem-cluster-red.webp`,
  clusterTeal: `${BASE_PATH}/gems/gem-cluster-teal.webp`,
  
  // Pearls
  pearl: `${BASE_PATH}/gems/pearl-natural.webp`,
  pearlWhite: `${BASE_PATH}/gems/pearl-beige-smooth.webp`,
  pearlBlue: `${BASE_PATH}/gems/pearl-blue-gold.webp`,
  pearlPink: `${BASE_PATH}/gems/pearl-pink.webp`,
  pearlPurple: `${BASE_PATH}/gems/pearl-purple.webp`,
  pearlFire: `${BASE_PATH}/gems/pearl-fire.webp`,
  pearlStorm: `${BASE_PATH}/gems/pearl-storm.webp`,
  pearlWater: `${BASE_PATH}/gems/pearl-water.webp`,
  pearls: `${BASE_PATH}/gems/pearls-white.webp`,
  
  // Special
  amberInsect: `${BASE_PATH}/gems/gem-amber-insect-orange.webp`,
  gemShattered: `${BASE_PATH}/gems/gem-shattered-blue.webp`,
};

// Currency/Coin icons
export const CURRENCY_ICONS = {
  // Gold coins
  goldCoin: `${BASE_PATH}/currency/coin-plain-gold.webp`,
  goldCoinCrown: `${BASE_PATH}/currency/coin-embossed-crown-gold.webp`,
  goldCoinSkull: `${BASE_PATH}/currency/coin-embossed-skull-gold.webp`,
  goldCoinStar: `${BASE_PATH}/currency/coin-embossed-star-gold.webp`,
  goldCoinStag: `${BASE_PATH}/currency/coin-embossed-gold-stag.webp`,
  goldCoinInsect: `${BASE_PATH}/currency/coin-embossed-insect-gold.webp`,
  goldCoinOctopus: `${BASE_PATH}/currency/coin-embossed-octopus-gold.webp`,
  goldCoinRuby: `${BASE_PATH}/currency/coin-embossed-ruby-gold.webp`,
  goldCoinCobra: `${BASE_PATH}/currency/coin-embossed-cobra-gold.webp`,
  
  // Silver coins
  silverCoinSkull: `${BASE_PATH}/currency/coin-embossed-skull-silver.webp`,
  silverCoinUnicorn: `${BASE_PATH}/currency/coin-embossed-unicorn-silver.webp`,
  silverCoinMoon: `${BASE_PATH}/currency/coin-engraved-moon-silver.webp`,
  silverCoinCompass: `${BASE_PATH}/currency/coin-inset-compass-silver.webp`,
  silverCoinLightning: `${BASE_PATH}/currency/coin-inset-lightning-silver.webp`,
  silverCoinSnail: `${BASE_PATH}/currency/coin-inset-snail-silver.webp`,
  
  // Copper coins
  copperCoinSword: `${BASE_PATH}/currency/coin-embossed-sword-copper.webp`,
  copperCoinSun: `${BASE_PATH}/currency/coin-engraved-sun-smile-copper.webp`,
  copperCoinWaves: `${BASE_PATH}/currency/coin-engraved-waves-copper.webp`,
  copperCoinAxe: `${BASE_PATH}/currency/coin-inset-copper-axe.webp`,
  copperCoinSkull: `${BASE_PATH}/currency/coin-inset-skull-copper.webp`,
  copperCoinRune: `${BASE_PATH}/currency/coin-oval-rune-copper.webp`,
  
  // Coin stacks
  goldStack: `${BASE_PATH}/currency/coins-plain-stack-gold.webp`,
  silverStack: `${BASE_PATH}/currency/coins-plain-stack-silver.webp`,
  mixedStack: `${BASE_PATH}/currency/coins-assorted-mix-copper-silver-gold.webp`,
  copperStack: `${BASE_PATH}/currency/coins-assorted-mix-copper.webp`,
  platinumStack: `${BASE_PATH}/currency/coins-assorted-mix-platinum.webp`,
  
  // Coin pouches
  coinPouch: `${BASE_PATH}/currency/coins-plain-pouch-gold.webp`,
  coinPouchStone: `${BASE_PATH}/currency/coins-leather-pouch-stone.webp`,
  coinPouchStitched: `${BASE_PATH}/currency/coins-stitched-pouch-brown.webp`,
  coinPouchPatched: `${BASE_PATH}/currency/coins-patched-pouch-white.webp`,
  
  // Special
  yinYangCoin: `${BASE_PATH}/currency/coin-yingyang.webp`,
  pirateGold: `${BASE_PATH}/currency/coin-engraved-jolly-roger-gold.webp`,
};

// Treasure icons
export const TREASURE_ICONS = {
  // These can be found in the treasure subdirectory
  goldBar: `${BASE_PATH}/treasure/gold-bar.webp`,
  silverBar: `${BASE_PATH}/treasure/silver-bar.webp`,
  treasureChest: `${BASE_PATH}/treasure/treasure-chest.webp`,
  crown: `${BASE_PATH}/treasure/crown-gold.webp`,
  scepter: `${BASE_PATH}/treasure/scepter-gold.webp`,
  goblet: `${BASE_PATH}/treasure/goblet-gold.webp`,
};

// Bone/biological icons
export const BONE_ICONS = {
  // Bones
  bone: `${BASE_PATH}/bones/bone-simple-white.webp`,
  boneGrey: `${BASE_PATH}/bones/bone-simple-grey.webp`,
  boneBroken: `${BASE_PATH}/bones/bone-broken-grey.webp`,
  boneStack: `${BASE_PATH}/bones/bones-stack-brown.webp`,
  boneRib: `${BASE_PATH}/bones/bones-rib-white.webp`,
  boneSpine: `${BASE_PATH}/bones/bone-spine-white.webp`,
  fishBones: `${BASE_PATH}/bones/bones-fish-white.webp`,
  boneFragments: `${BASE_PATH}/bones/bone-fragments-white.webp`,
  
  // Skulls
  skullBird: `${BASE_PATH}/bones/skull-bird-white.webp`,
  skullBat: `${BASE_PATH}/bones/skull-bat-grey.webp`,
  skullCanine: `${BASE_PATH}/bones/skull-canine-beige.webp`,
  skullCattle: `${BASE_PATH}/bones/skull-cattle-brown.webp`,
  skullDeformed: `${BASE_PATH}/bones/skull-deformed-white.webp`,
  
  // Horns
  horn: `${BASE_PATH}/bones/horn-simple-white.webp`,
  hornCurved: `${BASE_PATH}/bones/horn-curved-brown.webp`,
  hornTwisted: `${BASE_PATH}/bones/horn-twisted-beige.webp`,
  hornJagged: `${BASE_PATH}/bones/horn-jagged-grey.webp`,
  hornDrinking: `${BASE_PATH}/bones/horn-drinking-white.webp`,
  antler: `${BASE_PATH}/bones/horn-antler-brown.webp`,
  
  // Jaws
  jawBone: `${BASE_PATH}/bones/bone-jaw-teeth-white.webp`,
  jawBoneGrey: `${BASE_PATH}/bones/bone-jaw-teeth-grey.webp`,
  jawBoneGreen: `${BASE_PATH}/bones/bone-jaw-teeth-green.webp`,
  
  // Hooves
  hooves: `${BASE_PATH}/bones/hooves-cloven-brown.webp`,
  hoovesGrey: `${BASE_PATH}/bones/hooves-cloven-grey.webp`,
  
  // Beaks
  beak: `${BASE_PATH}/bones/beak-grey-brown.webp`,
  beakHooked: `${BASE_PATH}/bones/beak-hooked-red.webp`,
};

// Biological materials
export const BIOLOGICAL_ICONS = {
  // Eyes
  eye: `${BASE_PATH}/biological/eye-blue.webp`,
  eyeBrown: `${BASE_PATH}/biological/eye-brown.webp`,
  eyeGreen: `${BASE_PATH}/biological/eye-green-pink.webp`,
  eyePurple: `${BASE_PATH}/biological/eye-purple.webp`,
  eyeLizard: `${BASE_PATH}/biological/eye-lizard-green.webp`,
  eyeTentacle: `${BASE_PATH}/biological/eye-tentacle-green-orange.webp`,
  
  // Organs
  heart: `${BASE_PATH}/biological/organ-heart-red.webp`,
  heartBlack: `${BASE_PATH}/biological/organ-heart-black.webp`,
  brain: `${BASE_PATH}/biological/organ-brain-pink.webp`,
  liver: `${BASE_PATH}/biological/organ-liver-red.webp`,
  intestines: `${BASE_PATH}/biological/organ-intestines-red.webp`,
  
  // Hands/Claws
  clawedHand: `${BASE_PATH}/biological/hand-clawed-green.webp`,
  clawedHandBlue: `${BASE_PATH}/biological/hand-clawed-blue.webp`,
  clawedHandGrey: `${BASE_PATH}/biological/hand-clawed-grey.webp`,
  gnarlledHand: `${BASE_PATH}/biological/hand-gnarled-green.webp`,
  
  // Wings
  wingBat: `${BASE_PATH}/biological/wing-bat-pink.webp`,
  wingBird: `${BASE_PATH}/biological/wing-bird-white.webp`,
  wingInsect: `${BASE_PATH}/biological/wing-insect-blue.webp`,
  wingLizard: `${BASE_PATH}/biological/wing-lizard-green.webp`,
  
  // Tentacles
  tentacle: `${BASE_PATH}/biological/tentacle-pink.webp`,
  tentaclePurple: `${BASE_PATH}/biological/tentacle-purple-white.webp`,
  tentacleThorned: `${BASE_PATH}/biological/tentacle-thorned-green.webp`,
  
  // Shells
  shell: `${BASE_PATH}/biological/shell-plain-white.webp`,
  shellConch: `${BASE_PATH}/biological/shell-conch-gray.webp`,
  shellGold: `${BASE_PATH}/biological/shell-gold.webp`,
  shellTurtle: `${BASE_PATH}/biological/shell-turtle-grey.webp`,
  
  // Stingers
  stinger: `${BASE_PATH}/biological/stinger-insect-brown.webp`,
  stingerYellow: `${BASE_PATH}/biological/stinger-insect-yellow.webp`,
  
  // Tongues
  tongue: `${BASE_PATH}/biological/tongue-pink.webp`,
  tongueRed: `${BASE_PATH}/biological/tongue-red.webp`,
  
  // Tails
  tailScaled: `${BASE_PATH}/biological/tail-scaled-green.webp`,
  tailSpiked: `${BASE_PATH}/biological/tail-spiked-green.webp`,
  tailRodent: `${BASE_PATH}/biological/tail-rodent-orange.webp`,
};

// Default commodity icons by category
export const DEFAULT_COMMODITY_ICONS = {
  gem: GEM_ICONS.rubyRed,
  currency: CURRENCY_ICONS.goldCoin,
  treasure: TREASURE_ICONS.goldBar,
  bone: BONE_ICONS.bone,
  biological: BIOLOGICAL_ICONS.eye,
};

// Export all commodity icons
export const COMMODITY_ICONS = {
  gems: GEM_ICONS,
  currency: CURRENCY_ICONS,
  treasure: TREASURE_ICONS,
  bones: BONE_ICONS,
  biological: BIOLOGICAL_ICONS,
  defaults: DEFAULT_COMMODITY_ICONS,
};

export default COMMODITY_ICONS;
