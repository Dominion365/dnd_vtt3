/**
 * Consumable Icon Mappings
 * Maps D&D consumable items (potions, food, drinks) to their corresponding icon paths
 */

const BASE_PATH = '/assets/icons/consumables';

// Potion icons
export const POTION_ICONS = {
  // Basic potions by color
  potionRed: `${BASE_PATH}/potions/potion-flask-corked-shiny-red.webp`,
  potionBlue: `${BASE_PATH}/potions/potion-flask-corked-blue.webp`,
  potionGreen: `${BASE_PATH}/potions/potion-flask-corked-green.webp`,
  potionPurple: `${BASE_PATH}/potions/potion-vial-corked-purple.webp`,
  potionOrange: `${BASE_PATH}/potions/potion-flask-corked-orange.webp`,
  potionYellow: `${BASE_PATH}/potions/potion-flask-corked-yellow.webp`,
  potionCyan: `${BASE_PATH}/potions/potion-flask-corked-cyan.webp`,
  potionTeal: `${BASE_PATH}/potions/potion-flask-corked-teal.webp`,
  potionPink: `${BASE_PATH}/potions/potion-flask-corked-labeled-pink.webp`,
  potionWhite: `${BASE_PATH}/potions/potion-bottle-corked-white.webp`,
  
  // Healing potions
  healingPotion: `${BASE_PATH}/potions/potion-flask-corked-shiny-red.webp`,
  greaterHealingPotion: `${BASE_PATH}/potions/bottle-round-corked-red.webp`,
  superiorHealingPotion: `${BASE_PATH}/potions/bottle-round-corked-orante-red.webp`,
  supremeHealingPotion: `${BASE_PATH}/potions/potion-tube-corked-glowing-red.webp`,
  
  // Mana/Magic potions
  manaPotion: `${BASE_PATH}/potions/potion-flask-corked-blue.webp`,
  greaterManaPotion: `${BASE_PATH}/potions/bottle-round-corked-blue.webp`,
  magicPotion: `${BASE_PATH}/potions/flask-corked-blue-glow.webp`,
  
  // Poison potions
  poisonPotion: `${BASE_PATH}/potions/bottle-conical-corked-labeled-skull-poison-green.webp`,
  poisonVial: `${BASE_PATH}/potions/potion-jar-corked-labeled-poison-skull-green.webp`,
  poisonFlask: `${BASE_PATH}/potions/flask-ornate-skull-green.webp`,
  toxinPotion: `${BASE_PATH}/potions/conical-mushroom-poison-red.webp`,
  
  // Labeled potions
  labeledPotionRed: `${BASE_PATH}/potions/potion-bottle-corked-labeled-red.webp`,
  labeledPotionGreen: `${BASE_PATH}/potions/potion-bottle-corked-labeled-green.webp`,
  labeledPotionPurple: `${BASE_PATH}/potions/potion-bottle-labeled-stopped-purple.webp`,
  labeledPotionYellow: `${BASE_PATH}/potions/potion-flask-stopped-labeled-yellow.webp`,
  
  // Fancy/ornate potions
  ornatePotion: `${BASE_PATH}/potions/potion-bottle-corked-fancy-blue.webp`,
  ornatePotionOrange: `${BASE_PATH}/potions/potion-bottle-corked-fancy-orange.webp`,
  ornateFlask: `${BASE_PATH}/potions/conical-ornate-purple.webp`,
  
  // Glowing potions
  glowingPotionBlue: `${BASE_PATH}/potions/flask-corked-blue-glow.webp`,
  glowingPotionRed: `${BASE_PATH}/potions/flask-corked-red-glow.webp`,
  glowingPotionPurple: `${BASE_PATH}/potions/flask-corked-purple-glow.webp`,
  glowingPotionYellow: `${BASE_PATH}/potions/flask-corked-yellow-glow.webp`,
  glowingPotionGreen: `${BASE_PATH}/potions/potion-round-corked-glowing-green.webp`,
  
  // Bubbling potions
  bubblingPotion: `${BASE_PATH}/potions/bottle-conical-bubbling-blue.webp`,
  bubblingPotionGreen: `${BASE_PATH}/potions/potion-tube-corked-bubbling-green.webp`,
  fumingPotion: `${BASE_PATH}/potions/bottle-conical-fumes-green.webp`,
  fumingPotionPurple: `${BASE_PATH}/potions/bottle-round-flask-fumes-purple.webp`,
  fumingPotionBlue: `${BASE_PATH}/potions/potion-bottle-fumes-blue.webp`,
  
  // Vials
  vialBlue: `${BASE_PATH}/potions/vial-cork-blue.webp`,
  vialGreen: `${BASE_PATH}/potions/vial-cork-green.webp`,
  vialRed: `${BASE_PATH}/potions/vial-cork-red.webp`,
  vialEmpty: `${BASE_PATH}/potions/vial-cork-empty.webp`,
  vialOrnate: `${BASE_PATH}/potions/vial-ornet-silver-black.webp`,
  
  // Bottles
  bottleEmpty: `${BASE_PATH}/potions/bottle-corked-empty.webp`,
  bottleBlue: `${BASE_PATH}/potions/bottle-corked-blue.webp`,
  bottleGreen: `${BASE_PATH}/potions/bottle-corked-green.webp`,
  bottleRed: `${BASE_PATH}/potions/bottle-corked-red.webp`,
  
  // Round bottles
  roundBottleBlue: `${BASE_PATH}/potions/bottle-round-corked-blue.webp`,
  roundBottleGreen: `${BASE_PATH}/potions/bottle-round-corked-green.webp`,
  roundBottleOrange: `${BASE_PATH}/potions/bottle-round-corked-orange.webp`,
  roundBottlePink: `${BASE_PATH}/potions/bottle-round-corked-pink.webp`,
  roundBottleYellow: `${BASE_PATH}/potions/bottle-round-corked-yellow.webp`,
  
  // Tube potions
  tubePotionBlue: `${BASE_PATH}/potions/potion-tube-corked-blue.webp`,
  tubePotionGreen: `${BASE_PATH}/potions/potion-tube-corked-green.webp`,
  tubePotionRed: `${BASE_PATH}/potions/potion-tube-corked-red.webp`,
  tubePotionOrange: `${BASE_PATH}/potions/potion-tube-corked-orange.webp`,
  
  // Special potions
  batPotion: `${BASE_PATH}/potions/bottle-ornate-bat-teal.webp`,
  snakePotion: `${BASE_PATH}/potions/round-decorated-snake-green.webp`,
  leafPotion: `${BASE_PATH}/potions/round-cork-leaf-green.webp`,
};

// Food icons
export const FOOD_ICONS = {
  // Cooked meats
  cookedMeat: `${BASE_PATH}/food/cooked-drumstick-turkey-brown.webp`,
  drumstick: `${BASE_PATH}/food/cooked-drumstick-chicken-turkey-brown.webp`,
  turkeyLeg: `${BASE_PATH}/food/cooked-drumstick-glazed-turkey-leg.webp`,
  friedDrumstick: `${BASE_PATH}/food/drumstick-fried-brown.webp`,
  ribs: `${BASE_PATH}/food/cooked-ribs-rack-glazed-bones-brown-white.webp`,
  shortRibs: `${BASE_PATH}/food/short-ribs-cooked-meat-brown.webp`,
  hamHock: `${BASE_PATH}/food/cooked-grilled-ham-hock-glazed-brown.webp`,
  steak: `${BASE_PATH}/food/steak-cooked-grilled-brown.webp`,
  agedSteak: `${BASE_PATH}/food/steak-aged-brown.webp`,
  kebab: `${BASE_PATH}/food/cooked-kebab-meat-skewer-orange.webp`,
  sausage: `${BASE_PATH}/food/sausage-bratwurst-mustard-red-yellow.webp`,
  fishFillet: `${BASE_PATH}/food/fish-fillet-steak-brown.webp`,
  chicken: `${BASE_PATH}/food/chicken-bird-cooked.webp`,
  
  // Plates
  plateSteak: `${BASE_PATH}/food/plate-steak-grilled-brown-green.webp`,
  plateFish: `${BASE_PATH}/food/plate-fish-grilled-brown.webp`,
  plateLobster: `${BASE_PATH}/food/plate-lobster-red.webp`,
  platePasta: `${BASE_PATH}/food/plate-pasta-noodles-white-red.webp`,
  plateChicken: `${BASE_PATH}/food/plate-chicken-grilled-mushroom-brown.webp`,
  
  // Bowls
  bowlStew: `${BASE_PATH}/food/bowl-stew-brown.webp`,
  bowlSalad: `${BASE_PATH}/food/bowl-salad-green.webp`,
  bowlRibs: `${BASE_PATH}/food/bowl-ribs-meat-rice-mash-brown-white.webp`,
  bowlBroth: `${BASE_PATH}/food/soup-broth-bowl-wooden-yellow.webp`,
  bowlTentacle: `${BASE_PATH}/food/soup-broth-bowl-tentacle.webp`,
  
  // Bread
  bread: `${BASE_PATH}/food/bread-toast-tan.webp`,
  
  // Cheese
  cheeseWedge: `${BASE_PATH}/food/cheese-wedge-swiss-yellow.webp`,
  cheeseWheel: `${BASE_PATH}/food/cheese-wheel-round-yellow.webp`,
  cheeseCube: `${BASE_PATH}/food/cheese-cube-gold.webp`,
  glowingCheese: `${BASE_PATH}/food/cheese-round-glowing-yellow.webp`,
  
  // Candy
  candy: `${BASE_PATH}/food/candy-pattie-pink-white.webp`,
  taffy: `${BASE_PATH}/food/candy-taffy-blue-white.webp`,
  taffyYellow: `${BASE_PATH}/food/candy-taffy-yellow.webp`,
  
  // Preserves
  jam: `${BASE_PATH}/food/preserves-jam-jelly-jar-brown-red.webp`,
  honey: `${BASE_PATH}/food/honey-beehive-brown.webp`,
  
  // Dried food
  driedMeat: `${BASE_PATH}/food/dried-meat-jerky-fish-red.webp`,
  driedFruit: `${BASE_PATH}/food/dried-fruit-candy-brown.webp`,
  
  // Spices
  spice: `${BASE_PATH}/food/spice-anise-pod.webp`,
  salt: `${BASE_PATH}/food/salt-seasoning-spice-pink.webp`,
  
  // Berries
  berries: `${BASE_PATH}/food/berries-ration-round-red.webp`,
  berriesCream: `${BASE_PATH}/food/berries-cream-bowl-mint-red.webp`,
  
  // Bug food (for adventurous eaters)
  bugSkewer: `${BASE_PATH}/food/skewer-bug-insect-worm-purple.webp`,
};

// Drink icons
export const DRINK_ICONS = {
  // Beer
  beerMug: `${BASE_PATH}/drinks/alcohol-beer-mug-yellow.webp`,
  beerStein: `${BASE_PATH}/drinks/alcohol-beer-stein-wooden-brown.webp`,
  beerSteinMetal: `${BASE_PATH}/drinks/alcohol-beer-stein-wooden-metal-brown.webp`,
  
  // Wine
  wineAmphora: `${BASE_PATH}/drinks/wine-amphora-clay-red.webp`,
  wineAmphoraBlue: `${BASE_PATH}/drinks/wine-amphora-clay-blue.webp`,
  wineAmphoraGray: `${BASE_PATH}/drinks/wine-amphora-clay-gray.webp`,
  wineAmphoraPink: `${BASE_PATH}/drinks/wine-amphora-clay-pink.webp`,
  wineBottle: `${BASE_PATH}/drinks/wine-bottle-glass-white.webp`,
  wineCup: `${BASE_PATH}/drinks/wine-amphora-cup-gray.webp`,
  
  // Spirits
  spiritsBottleBlue: `${BASE_PATH}/drinks/alcohol-spirits-bottle-blue.webp`,
  spiritsBottleGreen: `${BASE_PATH}/drinks/alcohol-spirits-bottle-green.webp`,
  spiritsJar: `${BASE_PATH}/drinks/alcohol-jar-spirits-gray.webp`,
  spiritsJug: `${BASE_PATH}/drinks/alcohol-jug-spirits-brown.webp`,
  
  // Tea/Juice
  teaJug: `${BASE_PATH}/drinks/tea-jug-gourd-brown.webp`,
  teaJugGlowing: `${BASE_PATH}/drinks/tea-jug-glowing-brown-pink.webp`,
  
  // Water
  waterJug: `${BASE_PATH}/drinks/water-jug-clay-brown.webp`,
  pitcher: `${BASE_PATH}/drinks/pitcher-dripping-white.webp`,
  
  // Special
  coconutMilk: `${BASE_PATH}/drinks/coconut-fruit-milk.webp`,
  glowingJar: `${BASE_PATH}/drinks/clay-jar-glowing-orange-blue.webp`,
};

// Fruit icons
export const FRUIT_ICONS = {
  // Common fruits
  apple: `${BASE_PATH}/fruit/apple-ripe-red.webp`,
  appleGreen: `${BASE_PATH}/fruit/apple-green.webp`,
  appleGlowing: `${BASE_PATH}/fruit/apple-glowing-green.webp`,
  banana: `${BASE_PATH}/fruit/banana-ripe-yellow.webp`,
  orange: `${BASE_PATH}/fruit/orange-citrus-ripe.webp`,
  lemon: `${BASE_PATH}/fruit/lemon-citrus-yellow.webp`,
  lime: `${BASE_PATH}/fruit/lime-cut-green.webp`,
  pear: `${BASE_PATH}/fruit/pear-ripe-yellow.webp`,
  
  // Berries
  strawberry: `${BASE_PATH}/fruit/strawberry-ripe-red.webp`,
  blueberry: `${BASE_PATH}/fruit/blueberry-cluster-blue.webp`,
  cherry: `${BASE_PATH}/fruit/cherry-stemmed-red.webp`,
  raspberry: `${BASE_PATH}/fruit/raspberry-glowing-red-pink.webp`,
  grapes: `${BASE_PATH}/fruit/grapes-bunch-purple.webp`,
  grapesGreen: `${BASE_PATH}/fruit/grapes-bunch-green.webp`,
  grapesWhite: `${BASE_PATH}/fruit/grapes-bunch-white.webp`,
  
  // Exotic fruits
  mango: `${BASE_PATH}/fruit/mango-ripe-orange.webp`,
  pineapple: `${BASE_PATH}/fruit/pineapple-ripe-yellow.webp`,
  coconut: `${BASE_PATH}/fruit/coconut-cut-bowl-brown.webp`,
  dragonfruit: `${BASE_PATH}/fruit/dragonfruit-red-green.webp`,
  pomegranate: `${BASE_PATH}/fruit/pomegranate-ripe-red.webp`,
  kiwi: `${BASE_PATH}/fruit/kiwano-cut-green.webp`,
  papaya: `${BASE_PATH}/fruit/papaya-seed-cut-orange.webp`,
  starfruit: `${BASE_PATH}/fruit/starfruit-sliced-seed-green.webp`,
  
  // Vegetables that are fruits
  tomato: `${BASE_PATH}/fruit/tomato-ripe-red.webp`,
  eggplant: `${BASE_PATH}/fruit/eggplant-ripe-purple.webp`,
  avocado: `${BASE_PATH}/fruit/avocado-cut-green.webp`,
  
  // Peppers
  pepperRed: `${BASE_PATH}/fruit/pepper-bell-red.webp`,
  pepperGreen: `${BASE_PATH}/fruit/pepper-bell-green.webp`,
  pepperYellow: `${BASE_PATH}/fruit/pepper-bell-yellow.webp`,
  chili: `${BASE_PATH}/fruit/chili-fresno-pepper-red.webp`,
  jalapeno: `${BASE_PATH}/fruit/jalapeno-pepper-chili-orange.webp`,
  
  // Olives
  olivesGreen: `${BASE_PATH}/fruit/olives-stem-green.webp`,
  olivesBlack: `${BASE_PATH}/fruit/olives-stem-black.webp`,
  
  // Stone fruits
  peach: `${BASE_PATH}/fruit/nectarine-ripe-orange.webp`,
  plum: `${BASE_PATH}/fruit/plum-ripe-purple.webp`,
  apricot: `${BASE_PATH}/fruit/apricot-ripe-orange.webp`,
  fig: `${BASE_PATH}/fruit/fig-ripe-purple.webp`,
};

// Grain icons
export const GRAIN_ICONS = {
  breadLoaf: `${BASE_PATH}/grains/bread-loaf-boule-tan.webp`,
  breadSliced: `${BASE_PATH}/grains/bread-loaf-sliced-wheat-brown.webp`,
  breadRustic: `${BASE_PATH}/grains/bread-loaf-boule-rustic-brown.webp`,
  breadGlowing: `${BASE_PATH}/grains/bread-loaf-glowing-tan.webp`,
};

// Egg icons
export const EGG_ICONS = {
  egg: `${BASE_PATH}/eggs/eggs-white.webp`,
  eggCracked: `${BASE_PATH}/eggs/egg-cracked-white.webp`,
  eggBroken: `${BASE_PATH}/eggs/egg-broken-yolk-yellow.webp`,
  eggNest: `${BASE_PATH}/eggs/egg-nest-pink.webp`,
  eggSpeckled: `${BASE_PATH}/eggs/egg-speckled-green.webp`,
  eggSpiked: `${BASE_PATH}/eggs/egg-spiked-brown.webp`,
  eggPainted: `${BASE_PATH}/eggs/egg-painted-blue.webp`,
  dragonEgg: `${BASE_PATH}/eggs/egg-cracked-purple.webp`,
};

// Default consumable icons by category
export const DEFAULT_CONSUMABLE_ICONS = {
  potion: POTION_ICONS.healingPotion,
  food: FOOD_ICONS.cookedMeat,
  drink: DRINK_ICONS.beerMug,
  fruit: FRUIT_ICONS.apple,
  grain: GRAIN_ICONS.breadLoaf,
  egg: EGG_ICONS.egg,
};

// Export all consumable icons
export const CONSUMABLE_ICONS = {
  potions: POTION_ICONS,
  food: FOOD_ICONS,
  drinks: DRINK_ICONS,
  fruits: FRUIT_ICONS,
  grains: GRAIN_ICONS,
  eggs: EGG_ICONS,
  defaults: DEFAULT_CONSUMABLE_ICONS,
};

export default CONSUMABLE_ICONS;
