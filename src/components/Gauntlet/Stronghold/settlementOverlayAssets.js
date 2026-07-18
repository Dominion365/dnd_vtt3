const SOURCE_WIDTH = 1672;
const SOURCE_HEIGHT = 941;
const ASSET_ROOT = '/assets/campaign/gauntlet/settlement/overlays';

const toPercentRect = ([left, top, right, bottom]) => ({
  left: `${(left / SOURCE_WIDTH) * 100}%`,
  top: `${(top / SOURCE_HEIGHT) * 100}%`,
  width: `${((right - left) / SOURCE_WIDTH) * 100}%`,
  height: `${((bottom - top) / SOURCE_HEIGHT) * 100}%`
});

const makeOverlay = (id, tierBoxes) => ({
  id,
  bbox: tierBoxes[1],
  rect: toPercentRect(tierBoxes[1]),
  tierBoxes,
  tiers: {
    1: `${ASSET_ROOT}/${id}/tier-1-scene-cut-v2.png`,
    2: `${ASSET_ROOT}/${id}/tier-2-scene-cut-v2.png`,
    3: `${ASSET_ROOT}/${id}/tier-3-scene-cut-v2.png`
  }
});

export const SETTLEMENT_OVERLAYS = {
  shrine_unbroken_oath: makeOverlay('shrine_unbroken_oath', {
    1: [125, 250, 365, 485],
    2: [120, 230, 370, 452],
    3: [112, 214, 384, 464]
  }),
  arcanum_library: makeOverlay('arcanum_library', {
    1: [545, 85, 725, 275],
    2: [515, 55, 760, 270],
    3: [510, 35, 775, 258]
  }),
  apothecary_black_vial: makeOverlay('apothecary_black_vial', {
    1: [1000, 140, 1275, 320],
    2: [965, 95, 1308, 285],
    3: [960, 80, 1325, 276]
  }),
  shady_broker: makeOverlay('shady_broker', {
    1: [80, 465, 315, 660],
    2: [55, 480, 340, 694],
    3: [45, 468, 356, 704]
  }),
  pactstone: makeOverlay('pactstone', {
    1: [545, 290, 710, 475],
    2: [500, 285, 680, 530],
    3: [498, 275, 682, 532]
  }),
  hall_of_triumph: makeOverlay('hall_of_triumph', {
    1: [685, 315, 855, 490],
    2: [700, 300, 884, 520],
    3: [690, 286, 875, 526]
  }),
  gong_of_cyrelei: makeOverlay('gong_of_cyrelei', {
    1: [900, 300, 1115, 495],
    2: [890, 300, 1155, 520],
    3: [890, 300, 1160, 532]
  }),
  sanctum_shared_fate: makeOverlay('sanctum_shared_fate', {
    1: [1230, 335, 1505, 540],
    2: [1216, 300, 1520, 530],
    3: [1206, 292, 1530, 536]
  }),
  quartermasters_vault: makeOverlay('quartermasters_vault', {
    1: [665, 700, 875, 860],
    2: [640, 720, 914, 900],
    3: [628, 728, 932, 920]
  }),
  travelling_bard: makeOverlay('travelling_bard', {
    1: [655, 535, 900, 700],
    2: [610, 532, 940, 716],
    3: [590, 538, 960, 724]
  }),
  training_ring: makeOverlay('training_ring', {
    1: [1130, 535, 1585, 775],
    2: [1112, 545, 1606, 810],
    3: [1098, 546, 1620, 826]
  })
};

export const getSettlementOverlay = (buildingId, tier = 1) => {
  const overlay = SETTLEMENT_OVERLAYS[buildingId];
  if (!overlay) return null;
  const tierKey = overlay.tiers[tier] ? tier : 1;
  const bbox = overlay.tierBoxes[tierKey];

  return {
    ...overlay,
    bbox,
    rect: toPercentRect(bbox),
    image: overlay.tiers[tierKey]
  };
};
