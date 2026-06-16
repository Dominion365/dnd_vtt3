/**
 * Container Icon Mappings
 * Maps D&D containers (bags, chests, boxes, barrels) to their corresponding icon paths
 */

const BASE_PATH = '/assets/icons/containers';

// Bag icons
export const BAG_ICONS = {
  // Backpacks/Packs
  pack: `${BASE_PATH}/bags/pack-leather-brown.webp`,
  packBlack: `${BASE_PATH}/bags/pack-leather-black-brown.webp`,
  packRed: `${BASE_PATH}/bags/pack-leather-red.webp`,
  packTan: `${BASE_PATH}/bags/pack-leather-tan.webp`,
  packSimple: `${BASE_PATH}/bags/pack-simple-leather-brown.webp`,
  packSimpleTan: `${BASE_PATH}/bags/pack-simple-leather-tan.webp`,
  packEngraved: `${BASE_PATH}/bags/pack-engraved-leather-tan.webp`,
  packEngravedLeaf: `${BASE_PATH}/bags/pack-engraved-leather-leaf-tan.webp`,
  packCanvas: `${BASE_PATH}/bags/pack-canvas-white-brown.webp`,
  
  // Pouches
  pouch: `${BASE_PATH}/bags/pouch-simple-brown.webp`,
  pouchTan: `${BASE_PATH}/bags/pouch-simple-leather-tan.webp`,
  pouchPink: `${BASE_PATH}/bags/pouch-simple-leather-pink.webp`,
  pouchLeatherGreen: `${BASE_PATH}/bags/pouch-leather-green.webp`,
  pouchLeatherPink: `${BASE_PATH}/bags/pouch-leather-pink.webp`,
  pouchLeatherYellow: `${BASE_PATH}/bags/pouch-leather-yellow.webp`,
  pouchGoldGreen: `${BASE_PATH}/bags/pouch-gold-green.webp`,
  pouchGoldRed: `${BASE_PATH}/bags/pouch-leather-gold-red.webp`,
  pouchSilverGreen: `${BASE_PATH}/bags/pouch-leather-silver-green.webp`,
  pouchSilverGrey: `${BASE_PATH}/bags/pouch-leather-silver-grey.webp`,
  pouchSilverPurple: `${BASE_PATH}/bags/pouch-silver-purple.webp`,
  pouchCloth: `${BASE_PATH}/bags/pouch-cloth-tan.webp`,
  pouchClothPink: `${BASE_PATH}/bags/pouch-cloth-pink.webp`,
  
  // Coin pouches
  coinPouch: `${BASE_PATH}/bags/coinpouch-simple-leather-tan.webp`,
  coinPouchBrown: `${BASE_PATH}/bags/coinpouch-simple-leather-brown.webp`,
  coinPouchGrey: `${BASE_PATH}/bags/coinpouch-leather-grey.webp`,
  coinPouchOrange: `${BASE_PATH}/bags/coinpouch-leather-orange.webp`,
  coinPouchRed: `${BASE_PATH}/bags/coinpouch-leather-red.webp`,
  coinPouchPurple: `${BASE_PATH}/bags/coinpouch-cloth-purple.webp`,
  coinPouchGold: `${BASE_PATH}/bags/coinpouch-gold-red.webp`,
  coinPouchSilver: `${BASE_PATH}/bags/coinpouch-silver-red.webp`,
  
  // Sacks
  sack: `${BASE_PATH}/bags/sack-simple-brown.webp`,
  sackGreen: `${BASE_PATH}/bags/sack-simple-green.webp`,
  sackTan: `${BASE_PATH}/bags/sack-cloth-tan.webp`,
  sackBrown: `${BASE_PATH}/bags/sack-cloth-brown.webp`,
  sackPink: `${BASE_PATH}/bags/sack-cloth-pink.webp`,
  sackPurple: `${BASE_PATH}/bags/sack-cloth-purple.webp`,
  sackOrange: `${BASE_PATH}/bags/sack-cloth-orange.webp`,
  sackLeatherBrown: `${BASE_PATH}/bags/sack-leather-brown.webp`,
  sackLeatherGreen: `${BASE_PATH}/bags/sack-leather-green.webp`,
  sackLeatherBlue: `${BASE_PATH}/bags/sack-leather-blue.webp`,
  sackLeatherRed: `${BASE_PATH}/bags/sack-leather-red.webp`,
  sackLeatherPurple: `${BASE_PATH}/bags/sack-leather-purple.webp`,
  sackOpen: `${BASE_PATH}/bags/sack-open-grain-tan.webp`,
  sackWorn: `${BASE_PATH}/bags/sack-worn-brown.webp`,
  sackSkull: `${BASE_PATH}/bags/sack-twisted-skull-purple.webp`,
  
  // Satchels
  satchel: `${BASE_PATH}/bags/satchel-leather-brown.webp`,
  satchelGrey: `${BASE_PATH}/bags/satchel-leather-grey.webp`,
  satchelEmbossed: `${BASE_PATH}/bags/satchel-leather-embossed-tan.webp`,
  satchelGold: `${BASE_PATH}/bags/satchel-leather-gold-brown.webp`,
  satchelSilver: `${BASE_PATH}/bags/satchel-leather-silver-tan.webp`,
  satchelWornBlue: `${BASE_PATH}/bags/satchel-worn-leather-blue.webp`,
  satchelWornBrown: `${BASE_PATH}/bags/satchel-worn-leather-brown.webp`,
  satchelWornRed: `${BASE_PATH}/bags/satchel-worn-leather-red.webp`,
  satchelWornTeal: `${BASE_PATH}/bags/satchel-worn-leather-teal.webp`,
  
  // Cases
  scrollCase: `${BASE_PATH}/bags/case-scroll-leather-tan.webp`,
  caseBrown: `${BASE_PATH}/bags/case-simple-brown.webp`,
  caseLeather: `${BASE_PATH}/bags/case-simple-leather-brown.webp`,
  caseEmbossed: `${BASE_PATH}/bags/case-embossed-leather-tan.webp`,
  
  // Duffel
  duffel: `${BASE_PATH}/bags/duffel-simple-leather.webp`,
};

// Chest icons
export const CHEST_ICONS = {
  // Simple chests
  chest: `${BASE_PATH}/chest/chest-simple-steel-brown.webp`,
  chestBox: `${BASE_PATH}/chest/chest-simple-box-brown.webp`,
  chestBoxBlue: `${BASE_PATH}/chest/chest-simple-box-blue.webp`,
  chestBoxRed: `${BASE_PATH}/chest/chest-simple-box-red.webp`,
  chestBoxGold: `${BASE_PATH}/chest/chest-simple-box-gold-brown.webp`,
  chestPurple: `${BASE_PATH}/chest/chest-simple-purple.webp`,
  chestOrange: `${BASE_PATH}/chest/chest-simple-steel-orange.webp`,
  
  // Reinforced chests
  reinforcedChest: `${BASE_PATH}/chest/chest-reinforced-steel-brown.webp`,
  reinforcedChestTan: `${BASE_PATH}/chest/chest-reinforced-steel-tan.webp`,
  reinforcedChestGreen: `${BASE_PATH}/chest/chest-reinforced-steel-green.webp`,
  reinforcedChestPink: `${BASE_PATH}/chest/chest-reinforced-steel-pink.webp`,
  reinforcedChestRed: `${BASE_PATH}/chest/chest-reinforced-steel-red.webp`,
  reinforcedChestCherry: `${BASE_PATH}/chest/chest-reinforced-steel-cherry.webp`,
  reinforcedChestStone: `${BASE_PATH}/chest/chest-reinforced-stone.webp`,
  
  // Wooden chests
  elmChest: `${BASE_PATH}/chest/chest-elm-steel-brown.webp`,
  elmChestTan: `${BASE_PATH}/chest/chest-elm-steel-tan.webp`,
  oakChest: `${BASE_PATH}/chest/chest-oak-steel-brown.webp`,
  walnutChest: `${BASE_PATH}/chest/chest-simple-walnut.webp`,
  
  // Small chests
  smallChest: `${BASE_PATH}/chest/chest-small-gold-cherry.webp`,
  
  // Purple steel
  steelPurpleChest: `${BASE_PATH}/chest/chest-steel-purple.webp`,
};

// Box/Crate icons
export const BOX_ICONS = {
  // Wooden crates
  crate: `${BASE_PATH}/boxes/crate-wooden-brown.webp`,
  crateBeige: `${BASE_PATH}/boxes/crate-wooden-beige.webp`,
  crateGrey: `${BASE_PATH}/boxes/crate-wooden-grey.webp`,
  crateYellow: `${BASE_PATH}/boxes/crate-wooden-yellow.webp`,
  crateWorn: `${BASE_PATH}/boxes/crate-worn-brown.webp`,
  cratesStacked: `${BASE_PATH}/boxes/crates-wooden-stacked.webp`,
  
  // Reinforced crates
  reinforcedCrate: `${BASE_PATH}/boxes/crate-reinforced-brown.webp`,
  reinforcedCrateBeige: `${BASE_PATH}/boxes/crate-reinforced-beige.webp`,
  reinforcedCrateGreen: `${BASE_PATH}/boxes/crate-reinforced-green.webp`,
  reinforcedCrateYellow: `${BASE_PATH}/boxes/crate-reinforced-yellow.webp`,
  
  // Heavy crates
  heavyCrate: `${BASE_PATH}/boxes/crate-heavy-brown.webp`,
  heavyCrateYellow: `${BASE_PATH}/boxes/crate-heavy-yellow.webp`,
  
  // Gift boxes
  giftBox: `${BASE_PATH}/boxes/box-gift-blue.webp`,
  giftBoxGreen: `${BASE_PATH}/boxes/box-gift-green.webp`,
  giftBoxWhite: `${BASE_PATH}/boxes/box-gift-white.webp`,
};

// Barrel icons
export const BARREL_ICONS = {
  // Oak barrels
  barrel: `${BASE_PATH}/barrels/barrel-oak-tan.webp`,
  barrelBrown: `${BASE_PATH}/barrels/barrel-oak-steel-brown.webp`,
  barrelGold: `${BASE_PATH}/barrels/barrel-oak-gold.webp`,
  barrelBanded: `${BASE_PATH}/barrels/barrel-oak-banded-tan.webp`,
  
  // Chestnut barrels
  chestnutBarrel: `${BASE_PATH}/barrels/barrel-chestnut-brown.webp`,
  chestnutBarrelTan: `${BASE_PATH}/barrels/barrel-chestnut-tan.webp`,
  
  // Reinforced barrels
  reinforcedBarrel: `${BASE_PATH}/barrels/barrel-reinforced-chestnut-brown.webp`,
  reinforcedBarrelCherry: `${BASE_PATH}/barrels/barrel-reinforced-cherry-brown.webp`,
  reinforcedBarrelRed: `${BASE_PATH}/barrels/barrel-reinforced-cherry-red.webp`,
  
  // Cask/Hogshead
  cask: `${BASE_PATH}/barrels/barrel-hogshead-cask-oak-brown.webp`,
  
  // Simple barrels
  simpleBarrel: `${BASE_PATH}/barrels/barrel-simple-apple-tan.webp`,
  damagedBarrel: `${BASE_PATH}/barrels/barrel-simple-damaged-green.webp`,
  
  // Special
  appleBarrel: `${BASE_PATH}/barrels/barrel-apple-steel-orange.webp`,
  oilDrum: `${BASE_PATH}/barrels/barrel-drum-steel-oil.webp`,
  openBarrel: `${BASE_PATH}/barrels/barrel-open-brown-red.webp`,
  
  // Stacked
  barrelsStacked: `${BASE_PATH}/barrels/barrels-simple-stacked-white.webp`,
};

// Ammunition container icons
export const AMMO_CONTAINER_ICONS = {
  // Quivers
  quiver: `${BASE_PATH}/ammunition/arrows-quiver-brown.webp`,
  quiverBlack: `${BASE_PATH}/ammunition/arrows-quiver-black.webp`,
  quiverBlue: `${BASE_PATH}/ammunition/arrows-quiver-blue.webp`,
  quiverGreen: `${BASE_PATH}/ammunition/arrows-quiver-green.webp`,
  quiverRed: `${BASE_PATH}/ammunition/arrows-quiver-red-purple.webp`,
  quiverPurpleGold: `${BASE_PATH}/ammunition/arrows-quiver-purple-gold.webp`,
  quiverPurpleSilver: `${BASE_PATH}/ammunition/arrows-quiver-purple-silver.webp`,
  quiverOrangePurple: `${BASE_PATH}/ammunition/arrows-quiver-orange-purple.webp`,
  quiverYellowPurple: `${BASE_PATH}/ammunition/arrows-quiver-yellow-purple.webp`,
  quiverGoldRed: `${BASE_PATH}/ammunition/quiver-gold-red.webp`,
  quiverSimple: `${BASE_PATH}/ammunition/arrows-quiver-simple-brown.webp`,
  
  // Powder containers
  powderHorn: `${BASE_PATH}/ammunition/powder-horn-leather.webp`,
  powderHornSimple: `${BASE_PATH}/ammunition/powder-horn-simple.webp`,
  powderHornWorn: `${BASE_PATH}/ammunition/powder-horn-worn.webp`,
  
  // Bullet containers
  bulletBelt: `${BASE_PATH}/ammunition/bullets-belt.webp`,
  shotBarrel: `${BASE_PATH}/ammunition/shot-barrel.webp`,
};

// Default container icons by category
export const DEFAULT_CONTAINER_ICONS = {
  bag: BAG_ICONS.pack,
  chest: CHEST_ICONS.chest,
  box: BOX_ICONS.crate,
  barrel: BARREL_ICONS.barrel,
  ammo: AMMO_CONTAINER_ICONS.quiver,
};

// Export all container icons
export const CONTAINER_ICONS = {
  bags: BAG_ICONS,
  chests: CHEST_ICONS,
  boxes: BOX_ICONS,
  barrels: BARREL_ICONS,
  ammunition: AMMO_CONTAINER_ICONS,
  defaults: DEFAULT_CONTAINER_ICONS,
};

export default CONTAINER_ICONS;
