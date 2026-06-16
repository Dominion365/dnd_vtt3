/**
 * Weapon Icon Mappings
 * Maps D&D weapon types to their corresponding icon paths
 */

const BASE_PATH = '/assets/icons/weapons';

// Sword icons
export const SWORD_ICONS = {
  // Longswords
  longsword: `${BASE_PATH}/swords/sword-guard.webp`,
  longswordBlue: `${BASE_PATH}/swords/sword-guard-blue.webp`,
  longswordGold: `${BASE_PATH}/swords/sword-guard-gold-red.webp`,
  longswordSteel: `${BASE_PATH}/swords/sword-hilt-steel-green.webp`,
  
  // Greatswords
  greatsword: `${BASE_PATH}/swords/greatsword-guard.webp`,
  greatswordBlue: `${BASE_PATH}/swords/greatsword-blue.webp`,
  greatswordGold: `${BASE_PATH}/swords/greatsword-guard-gold.webp`,
  greatswordFlamberge: `${BASE_PATH}/swords/greatsword-flamberge.webp`,
  
  // Shortswords
  shortsword: `${BASE_PATH}/swords/shortsword-guard.webp`,
  shortswordBlue: `${BASE_PATH}/swords/shortsword-broad-blue.webp`,
  shortswordGold: `${BASE_PATH}/swords/shortsword-guard-gold.webp`,
  shortswordSilver: `${BASE_PATH}/swords/shortsword-guard-silver.webp`,
  
  // Scimitars
  scimitar: `${BASE_PATH}/swords/scimitar-guard.webp`,
  scimitarBlue: `${BASE_PATH}/swords/scimitar-blue.webp`,
  scimitarGold: `${BASE_PATH}/swords/scimitar-guard-gold.webp`,
  scimitarBone: `${BASE_PATH}/swords/scimitar-bone.webp`,
  
  // Rapiers
  rapier: `${BASE_PATH}/swords/sword-guard-flanged.webp`,
  rapierPurple: `${BASE_PATH}/swords/sword-guard-flanged-purple.webp`,
  
  // Katanas
  katana: `${BASE_PATH}/swords/sword-katana.webp`,
  katanaPurple: `${BASE_PATH}/swords/sword-katana-purple.webp`,
  
  // Special
  flameblade: `${BASE_PATH}/swords/sword-flamberge.webp`,
  holyBlade: `${BASE_PATH}/swords/sword-gold-holy.webp`,
  runedSword: `${BASE_PATH}/swords/sword-runed-glowing.webp`,
  lightningBlade: `${BASE_PATH}/swords/sword-flanged-lightning.webp`,
};

// Dagger icons
export const DAGGER_ICONS = {
  dagger: `${BASE_PATH}/daggers/dagger-simple-black.webp`,
  daggerBlue: `${BASE_PATH}/daggers/dagger-blue.webp`,
  daggerGreen: `${BASE_PATH}/daggers/dagger-simple-green.webp`,
  daggerPurple: `${BASE_PATH}/daggers/dagger-simple-purple.webp`,
  daggerRed: `${BASE_PATH}/daggers/dagger-simple-red.webp`,
  
  // Curved daggers
  curvedDagger: `${BASE_PATH}/daggers/dagger-curved-guard.webp`,
  curvedDaggerBlue: `${BASE_PATH}/daggers/dagger-curved-blue.webp`,
  curvedDaggerGold: `${BASE_PATH}/daggers/dagger-curved-gold.webp`,
  
  // Ritual daggers
  ritualDagger: `${BASE_PATH}/daggers/dagger-ritual-black.webp`,
  ritualDaggerGreen: `${BASE_PATH}/daggers/dagger-ritual-green.webp`,
  ritualDaggerRed: `${BASE_PATH}/daggers/dagger-ritual-red.webp`,
  
  // Poisoned
  poisonedDagger: `${BASE_PATH}/daggers/dagger-poisoned.webp`,
  poisonedCurvedDagger: `${BASE_PATH}/daggers/dagger-poisoned-curved-green.webp`,
  
  // Bone daggers
  boneDagger: `${BASE_PATH}/daggers/dagger-bone-grey.webp`,
  boneDaggerBlack: `${BASE_PATH}/daggers/dagger-bone-black.webp`,
  boneDaggerPurple: `${BASE_PATH}/daggers/dagger-bone-purple.webp`,
  
  // Jeweled
  jeweledDagger: `${BASE_PATH}/daggers/dagger-jeweled-black.webp`,
  jeweledDaggerBlue: `${BASE_PATH}/daggers/dagger-jeweled-blue.webp`,
  jeweledDaggerPurple: `${BASE_PATH}/daggers/dagger-jeweled-purple.webp`,
  
  // Twin daggers
  twinDaggers: `${BASE_PATH}/daggers/dagger-twin-green.webp`,
  twinCurvedDaggers: `${BASE_PATH}/daggers/dagger-twin-curved-black.webp`,
  
  // Magic
  magicDagger: `${BASE_PATH}/daggers/dagger-magical-glowing-blue.webp`,
  glowingDagger: `${BASE_PATH}/daggers/dagger-glowing-white.webp`,
  
  // Knives
  knife: `${BASE_PATH}/daggers/knife-green.webp`,
  kitchenKnife: `${BASE_PATH}/daggers/knife-kitchen-red.webp`,
};

// Axe icons
export const AXE_ICONS = {
  // Handaxes
  handaxe: `${BASE_PATH}/axes/shortaxe-black.webp`,
  handaxeTribal: `${BASE_PATH}/axes/shortaxe-tribal.webp`,
  handaxeYellow: `${BASE_PATH}/axes/shortaxe-yellow.webp`,
  
  // Battleaxes
  battleaxe: `${BASE_PATH}/axes/axe-battle.webp`,
  battleaxeBlack: `${BASE_PATH}/axes/axe-battle-black.webp`,
  battleaxeGreen: `${BASE_PATH}/axes/axe-battle-green.webp`,
  battleaxeOrange: `${BASE_PATH}/axes/axe-battle-orange.webp`,
  battleaxePurple: `${BASE_PATH}/axes/axe-battle-engraved-purple.webp`,
  
  // Greataxes
  greataxe: `${BASE_PATH}/axes/axe-double.webp`,
  greataxeBlack: `${BASE_PATH}/axes/axe-double-black.webp`,
  greataxeBlue: `${BASE_PATH}/axes/axe-double-blue.webp`,
  greataxeGold: `${BASE_PATH}/axes/axe-double-gold.webp`,
  greataxeEvil: `${BASE_PATH}/axes/axe-double-evil.webp`,
  
  // Broadaxes
  broadaxe: `${BASE_PATH}/axes/axe-broad-simple.webp`,
  broadaxeBlack: `${BASE_PATH}/axes/axe-broad-black.webp`,
  broadaxeGrey: `${BASE_PATH}/axes/axe-broad-grey.webp`,
  broadaxePurple: `${BASE_PATH}/axes/axe-broad-purple.webp`,
  
  // Tomahawks
  tomahawk: `${BASE_PATH}/axes/axe-tomahawk-simple-black.webp`,
  tomahawkEngraved: `${BASE_PATH}/axes/axe-tomahawk-engraved.webp`,
  tomahawkJagged: `${BASE_PATH}/axes/axe-tomahawk-jagged.webp`,
  
  // Pickaxes
  pickaxe: `${BASE_PATH}/axes/pickaxe-gray.webp`,
  pickaxeStone: `${BASE_PATH}/axes/pickaxe-stone-simple.webp`,
  pickaxeDouble: `${BASE_PATH}/axes/pickaxe-double-brown.webp`,
  pickaxeBone: `${BASE_PATH}/axes/pickaxe-bone.webp`,
  
  // Cleavers
  cleaver: `${BASE_PATH}/axes/cleaver-black.webp`,
  cleaverRed: `${BASE_PATH}/axes/cleaver-red.webp`,
  
  // Special
  lavaAxe: `${BASE_PATH}/axes/axe-battle-elemental-lava.webp`,
  iceAxe: `${BASE_PATH}/axes/axe-double-ice-blue.webp`,
};

// Bow icons
export const BOW_ICONS = {
  // Shortbows
  shortbow: `${BASE_PATH}/bows/shortbow-recurve.webp`,
  shortbowBlue: `${BASE_PATH}/bows/shortbow-recurve-blue.webp`,
  shortbowRed: `${BASE_PATH}/bows/shortbow-recurve-red.webp`,
  shortbowYellow: `${BASE_PATH}/bows/shortbow-recurve-yellow.webp`,
  shortbowLeather: `${BASE_PATH}/bows/shortbow-leather.webp`,
  shortbowBone: `${BASE_PATH}/bows/shortbow-recurve-bone.webp`,
  
  // Longbows
  longbow: `${BASE_PATH}/bows/longbow-recurve.webp`,
  longbowBrown: `${BASE_PATH}/bows/longbow-recurve-brown.webp`,
  longbowLeather: `${BASE_PATH}/bows/longbow-leather-green.webp`,
  longbowGold: `${BASE_PATH}/bows/longbow-gold-pink.webp`,
  longbowSkull: `${BASE_PATH}/bows/longbow-recurve-skull-brown.webp`,
  
  // Ornamental
  ornamentalBow: `${BASE_PATH}/bows/bow-ornamental-carved-brown.webp`,
  ornamentalBowGold: `${BASE_PATH}/bows/bow-ornamental-gold-blue.webp`,
  ornamentalBowSilver: `${BASE_PATH}/bows/bow-ornamental-silver-black.webp`,
  
  // Elven bow (green themed)
  elvenBow: `${BASE_PATH}/bows/shortbow-leaves-green.webp`,
};

// Ammunition icons
export const AMMUNITION_ICONS = {
  // Arrows
  arrow: `${BASE_PATH}/ammunition/arrow-simple.webp`,
  arrowBrown: `${BASE_PATH}/ammunition/arrow-simple-brown.webp`,
  arrowGrey: `${BASE_PATH}/ammunition/arrow-simple-grey.webp`,
  arrowBroadhead: `${BASE_PATH}/ammunition/arrow-broadhead.webp`,
  arrowBroadheadGreen: `${BASE_PATH}/ammunition/arrow-broadhead-green.webp`,
  arrowBroadheadWhite: `${BASE_PATH}/ammunition/arrow-broadhead-white.webp`,
  arrowFletching: `${BASE_PATH}/ammunition/arrow-fletching.webp`,
  
  // Magic arrows
  arrowGlowingOrange: `${BASE_PATH}/ammunition/arrow-broadhead-glowing-orange.webp`,
  arrowGlowingBlue: `${BASE_PATH}/ammunition/arrowhead-glowing-blue.webp`,
  
  // Arrow bundles
  arrows: `${BASE_PATH}/ammunition/arrows-broadhead-white.webp`,
  arrowsWar: `${BASE_PATH}/ammunition/arrows-war-white.webp`,
  arrowsWarRed: `${BASE_PATH}/ammunition/arrows-war-red.webp`,
  arrowsBodkin: `${BASE_PATH}/ammunition/arrows-bodkin-yellow-red.webp`,
  arrowsBarbed: `${BASE_PATH}/ammunition/arrows-barbed-white.webp`,
  
  // Bullets
  bullet: `${BASE_PATH}/ammunition/shot-round-lead.webp`,
  bulletBlue: `${BASE_PATH}/ammunition/shot-round-blue.webp`,
  bulletSilver: `${BASE_PATH}/ammunition/shot-round-silver.webp`,
  bulletIce: `${BASE_PATH}/ammunition/bullet-ice-blue.webp`,
  bulletCartridge: `${BASE_PATH}/ammunition/bullets-cartridge-shell-gray.webp`,
};

// Club icons
export const CLUB_ICONS = {
  club: `${BASE_PATH}/clubs/club-simple-black.webp`,
  clubBarbed: `${BASE_PATH}/clubs/club-barbed.webp`,
  clubBarbedBrown: `${BASE_PATH}/clubs/club-barbed-brown.webp`,
  clubBarbedSteel: `${BASE_PATH}/clubs/club-barbed-steel.webp`,
  clubBarbedSkull: `${BASE_PATH}/clubs/club-barbed-skull.webp`,
  clubBanded: `${BASE_PATH}/clubs/club-banded-brown.webp`,
  clubBandedSteel: `${BASE_PATH}/clubs/club-banded-steel.webp`,
  clubStone: `${BASE_PATH}/clubs/club-simple-stone.webp`,
  clubStoneBrown: `${BASE_PATH}/clubs/club-simple-stone-brown.webp`,
  clubBone: `${BASE_PATH}/clubs/club-bone-blue.webp`,
  
  // Batons
  baton: `${BASE_PATH}/clubs/club-baton-brown.webp`,
  batonBlue: `${BASE_PATH}/clubs/club-baton-blue.webp`,
  batonStudded: `${BASE_PATH}/clubs/club-baton-studded.webp`,
  batonBarbed: `${BASE_PATH}/clubs/club-baton-barbed.webp`,
};

// Hammer icons
export const HAMMER_ICONS = {
  // Light hammers
  lightHammer: `${BASE_PATH}/hammers/hammer-simple-grey.webp`,
  lightHammerBrown: `${BASE_PATH}/hammers/hammer-simple-brown.webp`,
  
  // Warhammers
  warhammer: `${BASE_PATH}/hammers/warhammer-grey.webp`,
  warhammerBlue: `${BASE_PATH}/hammers/warhammer-blue.webp`,
  warhammerGold: `${BASE_PATH}/hammers/warhammer-gold.webp`,
  
  // Mauls
  maul: `${BASE_PATH}/hammers/maul-grey.webp`,
  maulStone: `${BASE_PATH}/hammers/maul-stone.webp`,
};

// Mace icons
export const MACE_ICONS = {
  mace: `${BASE_PATH}/maces/mace-grey.webp`,
  maceBlue: `${BASE_PATH}/maces/mace-blue.webp`,
  maceGold: `${BASE_PATH}/maces/mace-gold.webp`,
  maceFlanged: `${BASE_PATH}/maces/mace-flanged-grey.webp`,
  maceMorning: `${BASE_PATH}/maces/morningstar-grey.webp`,
};

// Polearm icons
export const POLEARM_ICONS = {
  spear: `${BASE_PATH}/polearms/spear-simple.webp`,
  spearBlue: `${BASE_PATH}/polearms/spear-blue.webp`,
  javelin: `${BASE_PATH}/polearms/javelin-simple.webp`,
  halberd: `${BASE_PATH}/polearms/halberd-grey.webp`,
  glaive: `${BASE_PATH}/polearms/glaive-grey.webp`,
  pike: `${BASE_PATH}/polearms/pike-grey.webp`,
  trident: `${BASE_PATH}/polearms/trident-grey.webp`,
  tridentBlue: `${BASE_PATH}/polearms/trident-blue.webp`,
};

// Staff icons
export const STAFF_ICONS = {
  staff: `${BASE_PATH}/staves/staff-brown.webp`,
  staffWood: `${BASE_PATH}/staves/staff-wood.webp`,
  staffCrystal: `${BASE_PATH}/staves/staff-crystal.webp`,
  staffMagic: `${BASE_PATH}/staves/staff-magic.webp`,
  quarterstaff: `${BASE_PATH}/staves/quarterstaff-brown.webp`,
};

// Wand icons
export const WAND_ICONS = {
  wand: `${BASE_PATH}/wands/wand-simple.webp`,
  wandCrystal: `${BASE_PATH}/wands/wand-crystal.webp`,
  wandBlue: `${BASE_PATH}/wands/wand-blue.webp`,
  wandGreen: `${BASE_PATH}/wands/wand-green.webp`,
  wandPurple: `${BASE_PATH}/wands/wand-purple.webp`,
};

// Crossbow icons
export const CROSSBOW_ICONS = {
  lightCrossbow: `${BASE_PATH}/crossbows/crossbow-light.webp`,
  heavyCrossbow: `${BASE_PATH}/crossbows/crossbow-heavy.webp`,
  handCrossbow: `${BASE_PATH}/crossbows/crossbow-hand.webp`,
};

// Sling icons
export const SLING_ICONS = {
  sling: `${BASE_PATH}/slings/sling-simple.webp`,
  slingLeather: `${BASE_PATH}/slings/sling-leather.webp`,
};

// Thrown weapons
export const THROWN_ICONS = {
  dart: `${BASE_PATH}/thrown/dart-simple.webp`,
  throwingKnife: `${BASE_PATH}/thrown/throwing-knife.webp`,
  throwingStar: `${BASE_PATH}/thrown/throwing-star.webp`,
};

// Fist/unarmed weapons
export const FIST_ICONS = {
  fist: `${BASE_PATH}/fist/fist-simple.webp`,
  knuckles: `${BASE_PATH}/fist/knuckles.webp`,
  claws: `${BASE_PATH}/fist/claws.webp`,
};

// Artillery (siege weapons)
export const ARTILLERY_ICONS = {
  ballista: `${BASE_PATH}/artillery/ballista-wood-green.webp`,
  cannon: `${BASE_PATH}/artillery/cannon-simple.webp`,
  cannonEngraved: `${BASE_PATH}/artillery/cannon-engraved.webp`,
  cannonGold: `${BASE_PATH}/artillery/cannon-engraved-gold.webp`,
  catapult: `${BASE_PATH}/artillery/catapult-simple.webp`,
  trebuchet: `${BASE_PATH}/artillery/trebuchet-simple.webp`,
};

// Default weapon icons by category
export const DEFAULT_WEAPON_ICONS = {
  sword: SWORD_ICONS.longsword,
  dagger: DAGGER_ICONS.dagger,
  axe: AXE_ICONS.battleaxe,
  bow: BOW_ICONS.shortbow,
  arrow: AMMUNITION_ICONS.arrow,
  club: CLUB_ICONS.club,
  hammer: HAMMER_ICONS.warhammer,
  mace: MACE_ICONS.mace,
  polearm: POLEARM_ICONS.spear,
  staff: STAFF_ICONS.staff,
  wand: WAND_ICONS.wand,
  crossbow: CROSSBOW_ICONS.lightCrossbow,
  sling: SLING_ICONS.sling,
  thrown: THROWN_ICONS.dart,
  fist: FIST_ICONS.fist,
  artillery: ARTILLERY_ICONS.ballista,
};

// Export all weapon icons
export const WEAPON_ICONS = {
  swords: SWORD_ICONS,
  daggers: DAGGER_ICONS,
  axes: AXE_ICONS,
  bows: BOW_ICONS,
  ammunition: AMMUNITION_ICONS,
  clubs: CLUB_ICONS,
  hammers: HAMMER_ICONS,
  maces: MACE_ICONS,
  polearms: POLEARM_ICONS,
  staves: STAFF_ICONS,
  wands: WAND_ICONS,
  crossbows: CROSSBOW_ICONS,
  slings: SLING_ICONS,
  thrown: THROWN_ICONS,
  fist: FIST_ICONS,
  artillery: ARTILLERY_ICONS,
  defaults: DEFAULT_WEAPON_ICONS,
};

export default WEAPON_ICONS;
