export const DEMO_VILLAGE_MAP = '/assets/campaign/demo_village/village/oakhaven-3d-roofed-gameplay.webp';
export const DEMO_VILLAGE_ROOFLESS_MAP = '/assets/campaign/demo_village/village/oakhaven-3d-roofless-gameplay.webp';

export const DEMO_VILLAGE_MAP_DATA = {
  walls: [],
  doors: [],
  dimensions: {
    width: 3840,
    height: 2160,
    sceneWidth: 3840,
    sceneHeight: 2160,
    gridSize: 80,
    gridDistance: 5,
    padding: 0,
    background: {
      offsetX: 0,
      offsetY: 0
    }
  }
};

export const DEMO_VILLAGE_START_POSITIONS = {
  topLeft: { gridX: 1, gridY: 10 },
  topRight: { gridX: 2, gridY: 10 },
  bottomLeft: { gridX: 1, gridY: 11 },
  bottomRight: { gridX: 2, gridY: 11 }
};

const rect = (startX, startY, endX, endY) => ({
  shape: 'rectangle',
  startX,
  startY,
  endX,
  endY,
  points: []
});

export const DEMO_VILLAGE_PLACES = [
  {
    id: 'west-bridge',
    name: 'West Bridge',
    act: 'Arrival',
    phase: 'village',
    marker: { x: 360, y: 860 },
    clickRegion: rect(0, 640, 760, 1040),
    summary: 'The party enters Oakhaven across the river bridge.',
    readAloud: 'The river runs clear beneath the old stone bridge, but Oakhaven beyond it is wrong: no market cries, no forge-song, no children in the road.',
    gmNotes: 'Use this as the opening vantage point. The party can see smoke stains, abandoned stalls, and the fortress wall to the east.',
    clue: 'Fresh wagon tracks turn away from the bridge instead of toward the market.',
    reward: 'Sets the first objective: search the village for what happened.',
    encounter: 'No combat. Let the players choose the first building to investigate.'
  },
  {
    id: 'riverside-storehouse',
    name: 'Riverside Storehouse',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 720, y: 300 },
    clickRegion: rect(430, 70, 1135, 560),
    rooflessRegion: rect(430, 70, 1135, 560),
    triggerRegions: [rect(895, 430, 1070, 560), rect(520, 100, 1080, 530)],
    summary: 'A river warehouse with missing goods and wet boot prints.',
    readAloud: 'Inside, damp air clings to split crates. Salt, grain, and lamp oil were taken in a hurry, but the thieves left the expensive locks behind.',
    gmNotes: 'The missing supplies point toward someone feeding a hidden group, not ordinary looting.',
    clueId: 'supply-theft',
    clue: 'A ledger page lists emergency supplies moved to "the lower cold room."',
    reward: 'The party learns the fortress cellar may be important.',
    encounter: 'Optional: 2 scavengers hiding under sacks if the party makes noise.'
  },
  {
    id: 'burned-cottage',
    name: 'Burned Cottage',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 790, y: 770 },
    clickRegion: rect(500, 585, 1050, 1000),
    rooflessRegion: rect(500, 585, 1050, 1000),
    triggerRegions: [rect(915, 675, 1060, 860), rect(520, 620, 1030, 980)],
    summary: 'A home ruined by fire, with signs of a rushed escape.',
    readAloud: 'The roof gives way to charred beams and a blackened table set for a meal that was never eaten.',
    gmNotes: 'This should feel personal, not just ruined scenery.',
    clueId: 'black-smoke',
    clue: 'The scorch marks are cold and oily, like alchemical fire rather than a hearth blaze.',
    reward: 'Advantage on checks to identify the enemy method later.',
    encounter: 'A trapped floorboard can collapse into embers and nails.'
  },
  {
    id: 'old-smithy',
    name: 'Old Smithy',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 1345, y: 470 },
    clickRegion: rect(1080, 250, 1690, 720),
    rooflessRegion: rect(1080, 250, 1690, 720),
    triggerRegions: [rect(1390, 640, 1540, 750), rect(1115, 285, 1660, 700)],
    summary: 'The village forge is cold, but the ash has been disturbed.',
    readAloud: 'A dead forge squats in the corner. Someone scraped through the ash and pried loose a stone beneath the anvil.',
    gmNotes: 'This location gives the players their first useful tool or weapon cache.',
    clueId: 'hidden-cache',
    clue: 'A smith mark on a broken spearhead matches repairs visible on the fortress gate.',
    reward: 'One mundane weapon, shield, or tool kit can be found here.',
    encounter: 'A frightened apprentice may be hiding if you want a social scene.'
  },
  {
    id: 'market-square',
    name: 'Market Square',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 1410, y: 985 },
    clickRegion: rect(970, 720, 1780, 1310),
    summary: 'Broken stalls and overturned carts form the village clue hub.',
    readAloud: 'Bright awnings sag over overturned carts. Muddy tracks cross and recross the square, but one deep groove leads east toward the fortress.',
    gmNotes: 'Use this as a navigation node. It should point players to the gatehouse, smithy, and shrine.',
    clueId: 'eastward-drag',
    clue: 'A heavy object was dragged from the square toward the fortress gate.',
    reward: 'Finding this clue helps unlock the fortress objective.',
    encounter: 'A skittish dog or familiar can guide the party to another location.'
  },
  {
    id: 'eastern-longhouse',
    name: 'Eastern Longhouse',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 1995, y: 720 },
    clickRegion: rect(1660, 390, 2260, 1055),
    rooflessRegion: rect(1660, 390, 2260, 1055),
    triggerRegions: [rect(1660, 840, 1775, 1045), rect(1700, 430, 2220, 1015)],
    summary: 'A large home used as a meeting hall for village elders.',
    readAloud: 'Benches have been shoved aside to make room for bedrolls. Someone sheltered here, then left in the same sudden rush as everyone else.',
    gmNotes: 'Good place for survivor notes and a soft roleplay beat.',
    clueId: 'elder-warning',
    clue: 'A chalk message reads: "Do not open the old well under the keep."',
    reward: 'The party learns the danger is below the fortress, not merely inside it.',
    encounter: 'A wounded scout can be placed here if the party needs guidance.'
  },
  {
    id: 'shrine-house',
    name: 'Shrine House',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 1930, y: 1510 },
    clickRegion: rect(1700, 1210, 2250, 1690),
    rooflessRegion: rect(1700, 1210, 2250, 1690),
    triggerRegions: [rect(2010, 1190, 2150, 1330), rect(1735, 1240, 2210, 1660)],
    summary: 'A small shrine room with candles burned down to nothing.',
    readAloud: 'A cracked altar faces a wall painted with river reeds and golden wheat. Every candle has burned down to a dark bead of wax.',
    gmNotes: 'This can grant a small blessing or confirm supernatural stakes.',
    clueId: 'silent-shrine',
    clue: 'The shrine bell is wrapped in cloth to keep it silent.',
    reward: 'One character may gain inspiration after a short prayer.',
    encounter: 'A faint whisper repeats the name of the missing captain.'
  },
  {
    id: 'south-cottages',
    name: 'South Cottages',
    act: 'Village Search',
    phase: 'village',
    marker: { x: 1240, y: 1580 },
    clickRegion: rect(620, 1210, 1600, 1760),
    rooflessRegion: rect(620, 1210, 1600, 1760),
    triggerRegions: [rect(840, 1220, 1010, 1380), rect(1060, 1260, 1580, 1710)],
    summary: 'A cluster of homes with signs of panic and one useful hiding place.',
    readAloud: 'The cottages smell of rain, smoke, and abandoned bread. A child-sized hiding space has been cut beneath a floorboard.',
    gmNotes: 'A good place for empathy and stakes.',
    clue: 'A carved toy soldier carries the same blue paint as the fortress shields.',
    reward: 'A small keepsake can later help calm a survivor.',
    encounter: 'No combat unless the group has ignored too many warnings.'
  },
  {
    id: 'fortress-gatehouse',
    name: 'Fortress Gatehouse',
    act: 'Fortress Approach',
    phase: 'fortress',
    marker: { x: 2680, y: 790 },
    clickRegion: rect(2360, 505, 2910, 1030),
    rooflessRegion: rect(2360, 505, 2910, 1030),
    triggerRegions: [rect(2320, 810, 2470, 1040), rect(2400, 540, 2880, 1005)],
    requiresClues: 3,
    summary: 'The main entrance into the fortress yard.',
    readAloud: 'The gatehouse is barred from within. Scratches cover the stone near the latch, as if someone locked themselves inside and regretted it.',
    gmNotes: 'Keep this locked until the party has enough clues, unless they force it.',
    clueId: 'gatehouse-barred',
    clue: 'The gate was sealed from the inside after villagers were taken in.',
    reward: 'Opens Act II: searching the fortress.',
    encounter: 'A short gate skirmish can start here once the party forces entry.'
  },
  {
    id: 'north-barracks',
    name: 'North Barracks',
    act: 'Fortress Search',
    phase: 'fortress',
    marker: { x: 3030, y: 325 },
    clickRegion: rect(2440, 125, 3650, 760),
    rooflessRegion: rect(2440, 125, 3650, 760),
    triggerRegions: [rect(2860, 620, 3040, 790), rect(2490, 165, 3615, 735)],
    requiresClues: 3,
    summary: 'Guard rooms and tower spaces above the fortress yard.',
    readAloud: 'The barracks are stripped of uniforms, but not weapons. Whoever came here wanted people alive and soldiers unready.',
    gmNotes: 'This is a strong place for the first fortress combat or a tactical clue.',
    clueId: 'missing-guards',
    clue: 'The guard roster ends with the captain ordering everyone below the keep.',
    reward: 'A locked chest contains healing supplies or ammunition.',
    encounter: '2 to 4 raiders, cultists, or animated armor depending on tone.'
  },
  {
    id: 'fortress-yard',
    name: 'Fortress Yard',
    act: 'Fortress Search',
    phase: 'fortress',
    marker: { x: 3030, y: 1110 },
    clickRegion: rect(2380, 760, 3660, 1610),
    requiresClues: 3,
    summary: 'The open yard inside the fortress walls.',
    readAloud: 'The yard is a mess of broken carts, split timber, and abandoned repair work. The silence feels staged.',
    gmNotes: 'Use the yard for movement, patrols, and the first bigger fight.',
    clue: 'Drag marks converge on the large eastern hall.',
    reward: 'The yard reveals the path to the final interior.',
    encounter: 'Good place for a mobile fight after the gatehouse opens.'
  },
  {
    id: 'east-hall',
    name: 'East Hall',
    act: 'Fortress Search',
    phase: 'fortress',
    marker: { x: 3420, y: 1070 },
    clickRegion: rect(3060, 770, 3820, 1450),
    rooflessRegion: rect(3060, 770, 3820, 1450),
    triggerRegions: [rect(3020, 1010, 3180, 1200), rect(3100, 810, 3785, 1415)],
    requiresClues: 3,
    summary: 'The largest interior chamber in the fortress.',
    readAloud: 'The hall is littered with sawdust, broken beams, and fresh boot prints. A cold draft slips through gaps in the floorboards.',
    gmNotes: 'This points directly to the hidden lower level.',
    clueId: 'floor-draft',
    clue: 'Loose boards conceal a stair or hatch leading below.',
    reward: 'Completing this scene unlocks the next adventure map.',
    encounter: 'Final village confrontation or discovery scene.'
  },
  {
    id: 'south-tower-ward',
    name: 'South Tower Ward',
    act: 'Fortress Search',
    phase: 'fortress',
    marker: { x: 2910, y: 1760 },
    clickRegion: rect(2380, 1430, 3670, 2100),
    rooflessRegion: rect(2380, 1430, 3670, 2100),
    triggerRegions: [rect(2600, 1420, 2800, 1605), rect(2425, 1470, 3625, 2060)],
    requiresClues: 3,
    summary: 'Lower wall rooms, storage, and tower interiors.',
    readAloud: 'The southern ward smells of wet stone and old hay. Crates are stacked like barricades, but the dust shows they were moved recently.',
    gmNotes: 'Use this as the safer fortress branch with supplies and a secondary clue.',
    clue: 'A crate stamped with the storehouse mark has been carried inside.',
    reward: 'Food, rope, lantern oil, and a useful route around the yard.',
    encounter: 'Optional patrol or hidden prisoner.'
  }
];

export const DEMO_VILLAGE_BUILDING_ZONES = DEMO_VILLAGE_PLACES
  .filter(place => place.rooflessRegion)
  .map(place => ({
    _id: `demo-village-${place.id}`,
    type: 'buildingEntry',
    name: place.name,
    triggerZones: (place.triggerRegions || [place.rooflessRegion]).map(region => ({ ...region })),
    morphRegion: { ...place.rooflessRegion },
    targetMap: DEMO_VILLAGE_ROOFLESS_MAP,
    targetMapData: '',
    metadata: {
      adventureId: 'demo-village',
      placeId: place.id,
      phase: place.phase
    }
  }));

const getCharacterClassKey = (character = {}) => {
  const rawClass = character.characterClass || character.class || '';
  return String(rawClass).toLowerCase();
};

const getCharacterBackgroundText = (character = {}) => {
  const background = character.background;
  if (!background) return '';

  if (typeof background === 'string') return background;
  return background.name || background.trait || background.ideal || '';
};

const getClassInsightText = (character, place) => {
  const classKey = getCharacterClassKey(character);
  const placeName = place?.name || 'this place';

  if (classKey.includes('cleric') || classKey.includes('paladin')) {
    return `The silence around ${placeName} feels deliberate, as if fear has settled where prayer or duty should be.`;
  }
  if (classKey.includes('rogue')) {
    return `Your eye catches the practical story: hurried hands, chosen exits, and one path someone hoped nobody would follow.`;
  }
  if (classKey.includes('ranger') || classKey.includes('druid')) {
    return `The ground speaks more plainly than the village does. Tracks, broken moss, and disturbed ash all point toward the fortress.`;
  }
  if (classKey.includes('wizard') || classKey.includes('sorcerer') || classKey.includes('warlock')) {
    return `There is a wrongness in the air here, faint but patterned, like magic used for control rather than spectacle.`;
  }
  if (classKey.includes('fighter') || classKey.includes('barbarian') || classKey.includes('monk')) {
    return `This place was not abandoned calmly. The angles of damage and flight read like a fight that ended too quickly.`;
  }
  if (classKey.includes('bard')) {
    return `The missing voices are the loudest clue. Oakhaven should have gossip, trade, argument, music. Instead it holds its breath.`;
  }

  return `Something here does not match ordinary panic. The signs point to a plan, not a disaster.`;
};

export const buildDemoVillageCharacterPrompt = (character, place, trigger = 'location') => {
  const backgroundText = getCharacterBackgroundText(character);
  const name = character?.name || 'Your character';
  const placeName = place?.name || 'Oakhaven';
  const classInsight = getClassInsightText(character, place);
  const backgroundBeat = backgroundText
    ? `Your ${backgroundText} history colors what you notice: this feels personal, not random.`
    : 'Something about this scene feels personal, not random.';

  return {
    id: `${character?.id || 'character'}-${place?.id || 'place'}-${trigger}-${Date.now()}`,
    characterId: character?.id,
    placeId: place?.id,
    speakerName: name,
    speakerRole: `${character?.race || ''} ${character?.characterClass || character?.class || ''}`.trim(),
    portraitPath: character?.images?.portrait || character?.portraitPath || character?.tokenPath || character?.images?.token,
    title: placeName,
    privacy: 'private',
    trigger,
    text: `${classInsight} ${backgroundBeat}`,
    createdAt: Date.now()
  };
};

export const createDemoVillageExplorationState = (partyCharacters = []) => {
  const partyOrder = partyCharacters
    .filter(Boolean)
    .map(character => character.id)
    .filter(Boolean);

  return {
    mode: 'free-order',
    partyOrder,
    currentCharacterId: partyOrder[0] || null,
    turnCount: 1,
    round: 1,
    allowClaimTurn: true,
    orderSource: 'table-choice'
  };
};

export const createDemoVillageAdventureState = (partyCharacters = []) => ({
  id: 'demo-village',
  title: 'The Silent Village of Oakhaven',
  step: 'active',
  currentAct: 'Arrival',
  objective: 'Search Oakhaven for three clues, then enter the fortress.',
  mapPath: DEMO_VILLAGE_MAP,
  rooflessMapPath: DEMO_VILLAGE_ROOFLESS_MAP,
  selectedPlaceId: 'west-bridge',
  placePanelOpen: true,
  places: DEMO_VILLAGE_PLACES.map(place => ({ ...place })),
  cluesFound: [],
  visitLog: {},
  fortressUnlocked: false,
  exploration: createDemoVillageExplorationState(partyCharacters),
  characterDiscoveries: {},
  privatePrompts: {}
});

export const findDemoVillagePlaceAtMapPoint = (mapX, mapY, places = DEMO_VILLAGE_PLACES) => {
  return places.find(place => {
    const region = place.clickRegion;
    if (!region) return false;
    const minX = Math.min(region.startX, region.endX);
    const maxX = Math.max(region.startX, region.endX);
    const minY = Math.min(region.startY, region.endY);
    const maxY = Math.max(region.startY, region.endY);
    return mapX >= minX && mapX <= maxX && mapY >= minY && mapY <= maxY;
  }) || null;
};
