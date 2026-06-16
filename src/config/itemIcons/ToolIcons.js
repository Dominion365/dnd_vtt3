/**
 * Tool Icon Mappings
 * Maps D&D tools and instruments to their corresponding icon paths
 */

const BASE_PATH = '/assets/icons/tools';

// Hand tool icons
export const HAND_TOOL_ICONS = {
  // Hammers
  hammer: `${BASE_PATH}/hand/hammer-and-nail.webp`,
  hammerMallet: `${BASE_PATH}/hand/hammer-mallet-brown.webp`,
  hammerMason: `${BASE_PATH}/hand/hammer-mason-white-grey.webp`,
  hammerStone: `${BASE_PATH}/hand/hammer-simple-stone.webp`,
  hammerCobbler: `${BASE_PATH}/hand/hammer-cobbler-steel.webp`,
  
  // Saws
  saw: `${BASE_PATH}/hand/saw-steel-grey.webp`,
  sawWhite: `${BASE_PATH}/hand/saw-steel-white.webp`,
  hacksaw: `${BASE_PATH}/hand/saw-hacksaw-brass-grey.webp`,
  surgicalSaw: `${BASE_PATH}/hand/saw-surgical-steel-grey.webp`,
  
  // Digging tools
  shovel: `${BASE_PATH}/hand/shovel-spade-steel-grey.webp`,
  shovelBlue: `${BASE_PATH}/hand/shovel-spade-steel-blue.webp`,
  trowel: `${BASE_PATH}/hand/shovel-trowel-steel-black.webp`,
  pickaxe: `${BASE_PATH}/hand/pickaxe-steel-grey.webp`,
  pickaxeStone: `${BASE_PATH}/hand/pickaxe-simple-stone-brown.webp`,
  
  // Cutting tools
  chisel: `${BASE_PATH}/hand/chisel-steel-brown.webp`,
  sickle: `${BASE_PATH}/hand/sickle-steel-grey.webp`,
  sickleWorn: `${BASE_PATH}/hand/sickle-worn-steel-grey.webp`,
  hatchet: `${BASE_PATH}/hand/hatchet-steel-grey.webp`,
  
  // Precision tools
  awl: `${BASE_PATH}/hand/awl-steel-brown.webp`,
  needle: `${BASE_PATH}/hand/needle-grey.webp`,
  engravingTool: `${BASE_PATH}/hand/engraving-tool-black.webp`,
  lockpicks: `${BASE_PATH}/hand/lockpicks-steel-grey.webp`,
  
  // Painting/Cleaning
  paintBrush: `${BASE_PATH}/hand/brush-paint-brown-tan.webp`,
  paintBrushPink: `${BASE_PATH}/hand/brush-paint-pink.webp`,
  broom: `${BASE_PATH}/hand/broom-straw-brown.webp`,
  
  // Gardening
  rake: `${BASE_PATH}/hand/rake-stell-grey.webp`,
  rakeWood: `${BASE_PATH}/hand/rake-wood-yellow.webp`,
  
  // Workshop tools
  screwdriver: `${BASE_PATH}/hand/screwdriver-flat-steel-black.webp`,
  wrench: `${BASE_PATH}/hand/wrench-steel-grey.webp`,
  wrenchIron: `${BASE_PATH}/hand/wrench-iron-grey.webp`,
  drill: `${BASE_PATH}/hand/drill-steel-brown-grey.webp`,
  ruler: `${BASE_PATH}/hand/ruler-steel-grey.webp`,
  
  // Textile
  spinningWheel: `${BASE_PATH}/hand/spinning-wheel-brown.webp`,
  
  // Merchant
  scales: `${BASE_PATH}/hand/scale-balances-merchant-brown.webp`,
};

// Cooking tool icons
export const COOKING_ICONS = {
  // Utensils
  fork: `${BASE_PATH}/cooking/fork-steel-grey.webp`,
  forkBrown: `${BASE_PATH}/cooking/fork-steel-brown.webp`,
  spatula: `${BASE_PATH}/cooking/spatula.webp`,
  ladle: `${BASE_PATH}/cooking/soup-ladle.webp`,
  
  // Knives
  chefKnife: `${BASE_PATH}/cooking/knife-chef-steel-black.webp`,
  chefKnifeBrown: `${BASE_PATH}/cooking/knife-chef-steel-brown.webp`,
  cleaver: `${BASE_PATH}/cooking/knife-cleaver-steel-grey.webp`,
  
  // Containers
  cauldron: `${BASE_PATH}/cooking/cauldron-empty.webp`,
  pot: `${BASE_PATH}/cooking/pot-camping-iron-black.webp`,
  bowl: `${BASE_PATH}/cooking/bowl-steaming-brown.webp`,
  can: `${BASE_PATH}/cooking/can.webp`,
  
  // Processing
  mortar: `${BASE_PATH}/cooking/mortar-black.webp`,
  mortarHerbs: `${BASE_PATH}/cooking/mortar-herbs-yellow.webp`,
  mortarStone: `${BASE_PATH}/cooking/mortar-stone-yellow.webp`,
  mill: `${BASE_PATH}/cooking/mill-stone-grey.webp`,
  oven: `${BASE_PATH}/cooking/oven-stone-grey.webp`,
};

// Fishing tool icons
export const FISHING_ICONS = {
  // Rods
  fishingRod: `${BASE_PATH}/fishing/rod-simple-stick-brown.webp`,
  fishingRodBamboo: `${BASE_PATH}/fishing/rod-simple-bamboo.webp`,
  fishingRodFancy: `${BASE_PATH}/fishing/rod-brown-gold.webp`,
  fishingRodSkull: `${BASE_PATH}/fishing/rod-skull-brown.webp`,
  
  // Hooks
  fishHook: `${BASE_PATH}/fishing/hook-barbed-steel-grey.webp`,
  fishHookSimple: `${BASE_PATH}/fishing/hook-simple-steel-grey.webp`,
  fishHookMulti: `${BASE_PATH}/fishing/hook-multi-steel-grey.webp`,
  fishHookBone: `${BASE_PATH}/fishing/hook-simple-bone.webp`,
  
  // Nets
  fishingNet: `${BASE_PATH}/fishing/net-simple-brown.webp`,
  fishingNetTan: `${BASE_PATH}/fishing/net-simple-tan.webp`,
  fishingNetGold: `${BASE_PATH}/fishing/net-gold.webp`,
  handNet: `${BASE_PATH}/fishing/net-hand-white.webp`,
  
  // Floats/Bobbers
  bobber: `${BASE_PATH}/fishing/bobber-red-spiral.webp`,
  bobberBlue: `${BASE_PATH}/fishing/bobber-blue-spiral.webp`,
  bobberCork: `${BASE_PATH}/fishing/bobber-cork-yellow.webp`,
  bobberGreen: `${BASE_PATH}/fishing/bobber-round-green.webp`,
  
  // Reels
  reel: `${BASE_PATH}/fishing/reel-simple-brown.webp`,
  reelRed: `${BASE_PATH}/fishing/reel-red-white.webp`,
  
  // Traps
  fishTrap: `${BASE_PATH}/fishing/fishing-trap-pot-brown.webp`,
  fishBasket: `${BASE_PATH}/fishing/basket-blue-tan.webp`,
};

// Musical instrument icons
export const INSTRUMENT_ICONS = {
  // Stringed
  lute: `${BASE_PATH}/instruments/lute-gold-brown.webp`,
  harp: `${BASE_PATH}/instruments/harp-white.webp`,
  harpRed: `${BASE_PATH}/instruments/harp-red.webp`,
  harpGlowing: `${BASE_PATH}/instruments/harp-gold-glowing.webp`,
  lapHarp: `${BASE_PATH}/instruments/harp-lap-brown.webp`,
  
  // Wind
  flute: `${BASE_PATH}/instruments/flute-simple-wood.webp`,
  pipe: `${BASE_PATH}/instruments/pipe-flute-brown.webp`,
  pipeYellow: `${BASE_PATH}/instruments/pipe-flute-yellow.webp`,
  fluePipe: `${BASE_PATH}/instruments/pipe-flue-tan.webp`,
  
  // Horns
  horn: `${BASE_PATH}/instruments/horn-red-brown.webp`,
  hornFlared: `${BASE_PATH}/instruments/horn-flared-wood.webp`,
  hornWhite: `${BASE_PATH}/instruments/horn-white-gray.webp`,
  megaphone: `${BASE_PATH}/instruments/megaphone.webp`,
  
  // Percussion
  drum: `${BASE_PATH}/instruments/drum-brown-red.webp`,
  drumHand: `${BASE_PATH}/instruments/drum-hand-tan.webp`,
  drumSnare: `${BASE_PATH}/instruments/drum-snare-red.webp`,
  drumGlowing: `${BASE_PATH}/instruments/drum-standing-glowing-green.webp`,
  
  // Bells
  bell: `${BASE_PATH}/instruments/bell-brass.webp`,
  bellGold: `${BASE_PATH}/instruments/bell-gold.webp`,
  bellSilver: `${BASE_PATH}/instruments/bell-silver.webp`,
  chimes: `${BASE_PATH}/instruments/chimes-wood-brown.webp`,
  
  // Rattle
  rattle: `${BASE_PATH}/instruments/rattle-gourd-glowing-teal.webp`,
};

// Laboratory/alchemy tool icons
export const LABORATORY_ICONS = {
  // Containers
  alembic: `${BASE_PATH}/laboratory/alembic-glass-ball-blue.webp`,
  cauldronEmpty: `${BASE_PATH}/laboratory/cauldron-empty-black.webp`,
  cauldronFilled: `${BASE_PATH}/laboratory/cauldron-filled-gold.webp`,
  
  // Bowls
  mixingBowl: `${BASE_PATH}/laboratory/bowl-mixing.webp`,
  herbBowl: `${BASE_PATH}/laboratory/bowl-herbs-green.webp`,
  liquidBowl: `${BASE_PATH}/laboratory/bowl-liquid-black.webp`,
  liquidBowlGold: `${BASE_PATH}/laboratory/bowl-liquid-gold.webp`,
  liquidBowlOrange: `${BASE_PATH}/laboratory/bowl-liquid-orange.webp`,
  powderBowlPurple: `${BASE_PATH}/laboratory/bowl-powder-purple.webp`,
  powderBowlRed: `${BASE_PATH}/laboratory/bowl-powder-red.webp`,
  
  // Processing
  mortar: `${BASE_PATH}/laboratory/mortar-empty-grey.webp`,
  mortarLiquid: `${BASE_PATH}/laboratory/mortar-liquid-pink.webp`,
  mortarPowder: `${BASE_PATH}/laboratory/mortar-powder-green.webp`,
  funnel: `${BASE_PATH}/laboratory/funnel-steel-grey.webp`,
  burner: `${BASE_PATH}/laboratory/burner-steel-grey.webp`,
  
  // Substances
  powder: `${BASE_PATH}/laboratory/powder-red.webp`,
  vialOrange: `${BASE_PATH}/laboratory/vial-orange.webp`,
  vials: `${BASE_PATH}/laboratory/vials-blue-pink.webp`,
};

// Navigation tool icons
export const NAVIGATION_ICONS = {
  // Compasses
  compass: `${BASE_PATH}/navigation/compass-brass-blue-red.webp`,
  compassChain: `${BASE_PATH}/navigation/compass-chain-blue.webp`,
  compassPlain: `${BASE_PATH}/navigation/compass-plain-blue.webp`,
  compassWorn: `${BASE_PATH}/navigation/compass-worn-copper.webp`,
  
  // Maps
  map: `${BASE_PATH}/navigation/map-marked-brown.webp`,
  mapBlue: `${BASE_PATH}/navigation/map-marked-blue.webp`,
  mapBlack: `${BASE_PATH}/navigation/map-marked-black.webp`,
  chart: `${BASE_PATH}/navigation/map-chart-tan.webp`,
  
  // Time
  hourglass: `${BASE_PATH}/navigation/hourglass-grey.webp`,
  hourglassYellow: `${BASE_PATH}/navigation/hourglass-yellow.webp`,
};

// Nautical tool icons
export const NAUTICAL_ICONS = {
  anchor: `${BASE_PATH}/nautical/anchor.webp`,
  anchorBlue: `${BASE_PATH}/nautical/anchor-blue.webp`,
  anchorChain: `${BASE_PATH}/nautical/anchor-chain-white.webp`,
  steeringWheel: `${BASE_PATH}/nautical/steering-wheel.webp`,
  steeringWheelBlue: `${BASE_PATH}/nautical/steering-wheel-blue.webp`,
  divingHelmet: `${BASE_PATH}/nautical/diving-helmet.webp`,
  rope: `${BASE_PATH}/nautical/rope-line-blue.webp`,
};

// Fastener icons
export const FASTENER_ICONS = {
  // Chains
  chain: `${BASE_PATH}/fasteners/chain-steel-grey.webp`,
  chainBrass: `${BASE_PATH}/fasteners/chain-brass-yellow.webp`,
  chainHook: `${BASE_PATH}/fasteners/chain-hook-grey.webp`,
  
  // Nails
  nail: `${BASE_PATH}/fasteners/nail-steel.webp`,
  nails: `${BASE_PATH}/fasteners/nails-steel-brown.webp`,
  nailsWorn: `${BASE_PATH}/fasteners/nails-worn-steel.webp`,
  
  // Screws/Bolts
  bolt: `${BASE_PATH}/fasteners/bolt-brass-yellow.webp`,
  boltSteel: `${BASE_PATH}/fasteners/bolt-steel-blue.webp`,
  screw: `${BASE_PATH}/fasteners/screw-flat-steel-grey.webp`,
  
  // Hardware
  bracket: `${BASE_PATH}/fasteners/bracket.webp`,
  button: `${BASE_PATH}/fasteners/button.webp`,
  pin: `${BASE_PATH}/fasteners/pin-round.webp`,
  pinSpiked: `${BASE_PATH}/fasteners/pin-spiked.webp`,
  washer: `${BASE_PATH}/fasteners/washer-square-steel-grey.webp`,
};

// Default tool icons by category
export const DEFAULT_TOOL_ICONS = {
  hand: HAND_TOOL_ICONS.hammer,
  cooking: COOKING_ICONS.pot,
  fishing: FISHING_ICONS.fishingRod,
  instrument: INSTRUMENT_ICONS.lute,
  laboratory: LABORATORY_ICONS.alembic,
  navigation: NAVIGATION_ICONS.compass,
  nautical: NAUTICAL_ICONS.anchor,
  fastener: FASTENER_ICONS.chain,
};

// Export all tool icons
export const TOOL_ICONS = {
  hand: HAND_TOOL_ICONS,
  cooking: COOKING_ICONS,
  fishing: FISHING_ICONS,
  instruments: INSTRUMENT_ICONS,
  laboratory: LABORATORY_ICONS,
  navigation: NAVIGATION_ICONS,
  nautical: NAUTICAL_ICONS,
  fasteners: FASTENER_ICONS,
  defaults: DEFAULT_TOOL_ICONS,
};

export default TOOL_ICONS;
