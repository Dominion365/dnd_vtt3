/**
 * Armor and Equipment Icon Mappings
 * Maps D&D armor and equipment types to their corresponding icon paths
 */

const BASE_PATH = '/assets/icons/equipment';

// Back/Cape icons
export const CAPE_ICONS = {
  // Basic capes
  cape: `${BASE_PATH}/back/cape-layered-red.webp`,
  capeBlue: `${BASE_PATH}/back/cape-layered-blue.webp`,
  capeGreen: `${BASE_PATH}/back/cape-layered-green.webp`,
  capePurple: `${BASE_PATH}/back/cape-layered-purple.webp`,
  capeOrange: `${BASE_PATH}/back/cape-layered-orange.webp`,
  capePink: `${BASE_PATH}/back/cape-layered-pink.webp`,
  capeBrown: `${BASE_PATH}/back/cape-layered-simple-brown.webp`,
  
  // Tattered capes
  tatteredCape: `${BASE_PATH}/back/cape-layered-tattered-brown.webp`,
  tatteredCapeGrey: `${BASE_PATH}/back/cape-layered-tattered-grey.webp`,
  tatteredCapeTeal: `${BASE_PATH}/back/cape-layered-tattered-teal.webp`,
  
  // Royal capes
  royalCapeRed: `${BASE_PATH}/back/cape-layered-red-white.webp`,
  royalCapeViolet: `${BASE_PATH}/back/cape-layered-violet-white-accent.webp`,
};

// Cloak icons
export const CLOAK_ICONS = {
  // Basic cloaks
  cloak: `${BASE_PATH}/back/cloak-brown.webp`,
  cloakBlue: `${BASE_PATH}/back/cloak-plain-blue.webp`,
  cloakGreen: `${BASE_PATH}/back/cloak-plain-green.webp`,
  cloakWhite: `${BASE_PATH}/back/cloak-plain-white.webp`,
  cloakTan: `${BASE_PATH}/back/cloak-simple-tan.webp`,
  
  // Collared cloaks
  collaredCloak: `${BASE_PATH}/back/cloak-collared-grey.webp`,
  collaredCloakBlue: `${BASE_PATH}/back/cloak-collared-blue.webp`,
  collaredCloakRed: `${BASE_PATH}/back/cloak-collared-red.webp`,
  collaredCloakGreen: `${BASE_PATH}/back/cloak-collared-leaves-green.webp`,
  collaredCloakPurple: `${BASE_PATH}/back/cloak-collared-purple-gold.webp`,
  collaredCloakPink: `${BASE_PATH}/back/cloak-collared-pink.webp`,
  collaredCloakOrange: `${BASE_PATH}/back/cloak-collared-orange.webp`,
  
  // Fur cloaks
  furCloak: `${BASE_PATH}/back/cloak-fur-brown.webp`,
  furCloakBrown: `${BASE_PATH}/back/cloak-brown-fur-brown.webp`,
  furCloakWhite: `${BASE_PATH}/back/cloak-brown-fur-white.webp`,
  heavyFurCloak: `${BASE_PATH}/back/cloak-heavy-fur-blue.webp`,
  
  // Hooded cloaks
  hoodedCloak: `${BASE_PATH}/back/cloak-hooded-blue.webp`,
  hoodedCloakGreen: `${BASE_PATH}/back/cloak-hooded-green-gold.webp`,
  hoodedCloakRed: `${BASE_PATH}/back/cloak-hooded-red.webp`,
  hoodedCloakPink: `${BASE_PATH}/back/cloak-hooded-pink.webp`,
  
  // Layered cloaks
  layeredCloak: `${BASE_PATH}/back/cloak-layered-green.webp`,
  layeredCloakGrey: `${BASE_PATH}/back/cloak-layered-grey.webp`,
  layeredCloakPink: `${BASE_PATH}/back/cloak-layered-pink.webp`,
  layeredCloakWhite: `${BASE_PATH}/back/cloak-layered-white.webp`,
  
  // Mantles
  mantle: `${BASE_PATH}/back/mantle-collared-brown.webp`,
  mantleBlue: `${BASE_PATH}/back/mantle-collared-blue.webp`,
  mantleBlack: `${BASE_PATH}/back/mantle-collared-black.webp`,
  mantleGreen: `${BASE_PATH}/back/mantle-collared-green.webp`,
  mantleWhite: `${BASE_PATH}/back/mantle-collared-white.webp`,
  mantleLeather: `${BASE_PATH}/back/mantle-collared-leather.webp`,
};

// Chest armor icons
export const CHEST_ARMOR_ICONS = {
  // Breastplates
  breastplate: `${BASE_PATH}/chest/breastplate-layered-steel.webp`,
  breastplateBlue: `${BASE_PATH}/chest/breastplate-banded-blue.webp`,
  breastplateGold: `${BASE_PATH}/chest/breastplate-layered-gold.webp`,
  breastplateGreen: `${BASE_PATH}/chest/breastplate-collared-steel-green.webp`,
  breastplatePurple: `${BASE_PATH}/chest/breastplate-gorget-steel-purple.webp`,
  breastplateSculpted: `${BASE_PATH}/chest/breastplate-sculpted-grey.webp`,
  breastplateScale: `${BASE_PATH}/chest/breastplate-scale-grey.webp`,
  
  // Leather armor
  leatherArmor: `${BASE_PATH}/chest/breastplate-layered-leather-brown.webp`,
  leatherArmorBlack: `${BASE_PATH}/chest/breastplate-layered-leather-black.webp`,
  leatherArmorBlue: `${BASE_PATH}/chest/breastplate-layered-leather-blue.webp`,
  leatherArmorGreen: `${BASE_PATH}/chest/breastplate-layered-leather-green.webp`,
  studdedLeather: `${BASE_PATH}/chest/breastplate-layered-leather-studded.webp`,
  studdedLeatherBrown: `${BASE_PATH}/chest/breastplate-layered-leather-studded-brown.webp`,
  
  // Banded armor
  bandedArmor: `${BASE_PATH}/chest/breastplate-banded-steel.webp`,
  bandedArmorGold: `${BASE_PATH}/chest/breastplate-banded-steel-gold.webp`,
  bandedArmorStudded: `${BASE_PATH}/chest/breastplate-banded-steel-studded.webp`,
  
  // Quilted/Padded
  paddedArmor: `${BASE_PATH}/chest/breastplate-quilted-brown.webp`,
  
  // Coats
  coat: `${BASE_PATH}/chest/coat-collared-red.webp`,
  coatStudded: `${BASE_PATH}/chest/coat-collared-studded-red.webp`,
  coatLeather: `${BASE_PATH}/chest/coat-leather-blue.webp`,
  
  // Robes
  robe: `${BASE_PATH}/chest/robe-layered-blue.webp`,
  robePurple: `${BASE_PATH}/chest/robe-layered-purple.webp`,
  robeRed: `${BASE_PATH}/chest/robe-layered-red.webp`,
  robeTeal: `${BASE_PATH}/chest/robe-layered-teal.webp`,
  robeWhite: `${BASE_PATH}/chest/robe-layered-white.webp`,
  collaredRobe: `${BASE_PATH}/chest/robe-collared-blue.webp`,
  collaredRobePink: `${BASE_PATH}/chest/robe-collared-pink.webp`,
  
  // Shirts
  shirt: `${BASE_PATH}/chest/shirt-simple-white.webp`,
  shirtGrey: `${BASE_PATH}/chest/shirt-simple-grey.webp`,
  shirtTattered: `${BASE_PATH}/chest/shirt-simple-tattered-grey.webp`,
  collaredShirt: `${BASE_PATH}/chest/shirt-collared-brown.webp`,
  collaredShirtGreen: `${BASE_PATH}/chest/shirt-collared-green.webp`,
  collaredShirtPink: `${BASE_PATH}/chest/shirt-collared-pink.webp`,
  
  // Vests
  vest: `${BASE_PATH}/chest/vest-leather-brown.webp`,
  vestPink: `${BASE_PATH}/chest/vest-leather-pink.webp`,
  vestTattered: `${BASE_PATH}/chest/vest-leather-tattered-white.webp`,
  clothVest: `${BASE_PATH}/chest/vest-cloth-tattered-tan.webp`,
};

// Boot icons
export const BOOT_ICONS = {
  // Leather boots
  boots: `${BASE_PATH}/feet/boots-leather-brown.webp`,
  bootsBlack: `${BASE_PATH}/feet/boots-leather-black.webp`,
  bootsBlue: `${BASE_PATH}/feet/boots-leather-blue.webp`,
  bootsGreen: `${BASE_PATH}/feet/boots-leather-green.webp`,
  bootsGrey: `${BASE_PATH}/feet/boots-leather-grey.webp`,
  bootsPink: `${BASE_PATH}/feet/boots-leather-pink.webp`,
  bootsPurple: `${BASE_PATH}/feet/boots-leather-purple.webp`,
  
  // Armored boots
  armoredBoots: `${BASE_PATH}/feet/boots-armored-steel.webp`,
  armoredBootsBlue: `${BASE_PATH}/feet/boots-armored-steel-blue.webp`,
  armoredBootsGold: `${BASE_PATH}/feet/boots-armored-gold.webp`,
  armoredBootsGreen: `${BASE_PATH}/feet/boots-armored-green.webp`,
  armoredBootsRed: `${BASE_PATH}/feet/boots-armored-red.webp`,
  armoredBootsPurple: `${BASE_PATH}/feet/boots-armored-steel-purple.webp`,
  armoredBootsLayered: `${BASE_PATH}/feet/boots-armored-layered-steel.webp`,
  
  // Collared boots
  collaredBoots: `${BASE_PATH}/feet/boots-collared-leather.webp`,
  collaredBootsBlue: `${BASE_PATH}/feet/boots-collared-blue.webp`,
  collaredBootsGreen: `${BASE_PATH}/feet/boots-collared-green.webp`,
  collaredBootsRed: `${BASE_PATH}/feet/boots-collared-red.webp`,
  collaredBootsPink: `${BASE_PATH}/feet/boots-collared-pink.webp`,
  
  // Fur boots
  furredBoots: `${BASE_PATH}/feet/boots-leather-furred.webp`,
  bandedFurBoots: `${BASE_PATH}/feet/boots-leather-banded-furred.webp`,
  
  // Folded boots
  foldedBoots: `${BASE_PATH}/feet/boots-folded-leather-brown.webp`,
  
  // Layered boots
  layeredBoots: `${BASE_PATH}/feet/boots-layered-blue.webp`,
};

// Ring icons
export const RING_ICONS = {
  // Band rings
  ring: `${BASE_PATH}/finger/ring-band-gold.webp`,
  ringSilver: `${BASE_PATH}/finger/ring-band-engraved-silver.webp`,
  ringCopper: `${BASE_PATH}/finger/ring-band-copper.webp`,
  ringEngraved: `${BASE_PATH}/finger/ring-band-engraved-lines-gold.webp`,
  ringEngravedSilver: `${BASE_PATH}/finger/ring-band-engraved-scrolls-silver.webp`,
  ringStudded: `${BASE_PATH}/finger/ring-band-studded-gold.webp`,
  ringSkull: `${BASE_PATH}/finger/ring-band-skull-purple.webp`,
  
  // Gemmed rings
  gemRing: `${BASE_PATH}/finger/ring-cabochon-gold-red.webp`,
  gemRingBlue: `${BASE_PATH}/finger/ring-cabochon-gold-blue.webp`,
  gemRingGreen: `${BASE_PATH}/finger/ring-cabochon-gold-green.webp`,
  gemRingPurple: `${BASE_PATH}/finger/ring-cabochon-gold-purple.webp`,
  gemRingPink: `${BASE_PATH}/finger/ring-cabochon-gold-pink.webp`,
  gemRingOrange: `${BASE_PATH}/finger/ring-cabochon-gold-orange.webp`,
  gemRingSilverRed: `${BASE_PATH}/finger/ring-cabochon-silver-red.webp`,
  gemRingSilverGreen: `${BASE_PATH}/finger/ring-cabochon-silver-green.webp`,
  gemRingSilverBlue: `${BASE_PATH}/finger/ring-faceted-silver-green.webp`,
  
  // Crown rings
  crownRing: `${BASE_PATH}/finger/ring-crown-gold-red.webp`,
  crownRingBlue: `${BASE_PATH}/finger/ring-crown-silver-blue.webp`,
  crownRingPink: `${BASE_PATH}/finger/ring-crown-gold-pink.webp`,
  crownRingCrystal: `${BASE_PATH}/finger/ring-crown-crystal.webp`,
  crownRingDragon: `${BASE_PATH}/finger/ring-crown-dragon-green.webp`,
  
  // Eye rings
  eyeRing: `${BASE_PATH}/finger/ring-eye-gold-red.webp`,
  eyeRingGreen: `${BASE_PATH}/finger/ring-eye-gold-green.webp`,
  eyeRingPurple: `${BASE_PATH}/finger/ring-eye-purple-red.webp`,
  
  // Bone rings
  boneRing: `${BASE_PATH}/finger/ring-bone-carved.webp`,
  boneRingSpiked: `${BASE_PATH}/finger/ring-bone-spiked.webp`,
  boneRingSkull: `${BASE_PATH}/finger/ring-bone-spiked-skull.webp`,
  boneRingHorned: `${BASE_PATH}/finger/ring-bone-horned.webp`,
  
  // Signet rings
  signetRing: `${BASE_PATH}/finger/ring-signet-silver.webp`,
  signetRingCopper: `${BASE_PATH}/finger/ring-signet-copper.webp`,
  
  // Special rings
  ouroboros: `${BASE_PATH}/finger/ring-ouroboros-copper.webp`,
  shellRing: `${BASE_PATH}/finger/ring-shell-white-blue.webp`,
  shieldRing: `${BASE_PATH}/finger/ring-shield-silver.webp`,
  wingedRing: `${BASE_PATH}/finger/ring-winged-gold-blue.webp`,
  hornedRing: `${BASE_PATH}/finger/ring-horned-gold-red.webp`,
  fishRing: `${BASE_PATH}/finger/ring-fish-silver.webp`,
};

// Shield icons
export const SHIELD_ICONS = {
  shield: `${BASE_PATH}/shield/shield-grey.webp`,
  shieldRound: `${BASE_PATH}/shield/shield-round-grey.webp`,
  shieldKite: `${BASE_PATH}/shield/shield-kite-grey.webp`,
  shieldTower: `${BASE_PATH}/shield/shield-tower-grey.webp`,
  shieldWood: `${BASE_PATH}/shield/shield-wood.webp`,
  shieldBuckler: `${BASE_PATH}/shield/shield-buckler.webp`,
};

// Helmet/Head icons
export const HELMET_ICONS = {
  helmet: `${BASE_PATH}/head/helmet-grey.webp`,
  helmetBlue: `${BASE_PATH}/head/helmet-blue.webp`,
  helmetGold: `${BASE_PATH}/head/helmet-gold.webp`,
  hood: `${BASE_PATH}/head/hood-brown.webp`,
  hoodBlue: `${BASE_PATH}/head/hood-blue.webp`,
  crown: `${BASE_PATH}/head/crown-gold.webp`,
  circlet: `${BASE_PATH}/head/circlet-gold.webp`,
  hat: `${BASE_PATH}/head/hat-brown.webp`,
};

// Glove/Hand icons
export const GLOVE_ICONS = {
  gloves: `${BASE_PATH}/hand/gloves-leather-brown.webp`,
  glovesBlack: `${BASE_PATH}/hand/gloves-leather-black.webp`,
  gauntlets: `${BASE_PATH}/hand/gauntlets-steel.webp`,
  gauntletsGold: `${BASE_PATH}/hand/gauntlets-gold.webp`,
  bracers: `${BASE_PATH}/hand/bracers-leather.webp`,
};

// Necklace/Neck icons
export const NECKLACE_ICONS = {
  necklace: `${BASE_PATH}/neck/necklace-gold.webp`,
  necklaceSilver: `${BASE_PATH}/neck/necklace-silver.webp`,
  amulet: `${BASE_PATH}/neck/amulet-gold.webp`,
  amuletBlue: `${BASE_PATH}/neck/amulet-blue.webp`,
  pendant: `${BASE_PATH}/neck/pendant-gold.webp`,
  chain: `${BASE_PATH}/neck/chain-gold.webp`,
  scarf: `${BASE_PATH}/neck/scarf-red.webp`,
};

// Belt/Waist icons
export const BELT_ICONS = {
  belt: `${BASE_PATH}/waist/belt-leather-brown.webp`,
  beltBlack: `${BASE_PATH}/waist/belt-leather-black.webp`,
  sash: `${BASE_PATH}/waist/sash-red.webp`,
  sashBlue: `${BASE_PATH}/waist/sash-blue.webp`,
  girdle: `${BASE_PATH}/waist/girdle-gold.webp`,
};

// Leg armor icons
export const LEG_ARMOR_ICONS = {
  leggings: `${BASE_PATH}/leg/leggings-leather.webp`,
  greaves: `${BASE_PATH}/leg/greaves-steel.webp`,
  tassets: `${BASE_PATH}/leg/tassets-steel.webp`,
  pants: `${BASE_PATH}/leg/pants-cloth.webp`,
};

// Shoulder armor icons
export const SHOULDER_ICONS = {
  pauldrons: `${BASE_PATH}/shoulder/pauldrons-steel.webp`,
  pauldronsGold: `${BASE_PATH}/shoulder/pauldrons-gold.webp`,
  spaulders: `${BASE_PATH}/shoulder/spaulders-leather.webp`,
  shoulderPads: `${BASE_PATH}/shoulder/shoulder-pads.webp`,
};

// Wrist armor icons
export const WRIST_ICONS = {
  bracers: `${BASE_PATH}/wrist/bracers-leather.webp`,
  bracersSteel: `${BASE_PATH}/wrist/bracers-steel.webp`,
  vambraces: `${BASE_PATH}/wrist/vambraces-leather.webp`,
  cuffs: `${BASE_PATH}/wrist/cuffs-leather.webp`,
};

// Default armor icons by category
export const DEFAULT_ARMOR_ICONS = {
  cape: CAPE_ICONS.cape,
  cloak: CLOAK_ICONS.cloak,
  chest: CHEST_ARMOR_ICONS.breastplate,
  boots: BOOT_ICONS.boots,
  ring: RING_ICONS.ring,
  shield: SHIELD_ICONS.shield,
  helmet: HELMET_ICONS.helmet,
  gloves: GLOVE_ICONS.gloves,
  necklace: NECKLACE_ICONS.necklace,
  belt: BELT_ICONS.belt,
  leggings: LEG_ARMOR_ICONS.leggings,
  shoulders: SHOULDER_ICONS.pauldrons,
  wrist: WRIST_ICONS.bracers,
};

// Export all armor icons
export const ARMOR_ICONS = {
  capes: CAPE_ICONS,
  cloaks: CLOAK_ICONS,
  chest: CHEST_ARMOR_ICONS,
  boots: BOOT_ICONS,
  rings: RING_ICONS,
  shields: SHIELD_ICONS,
  helmets: HELMET_ICONS,
  gloves: GLOVE_ICONS,
  necklaces: NECKLACE_ICONS,
  belts: BELT_ICONS,
  legs: LEG_ARMOR_ICONS,
  shoulders: SHOULDER_ICONS,
  wrists: WRIST_ICONS,
  defaults: DEFAULT_ARMOR_ICONS,
};

export default ARMOR_ICONS;
