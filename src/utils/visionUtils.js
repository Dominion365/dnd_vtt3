const DEFAULT_VISION_RANGE_GRID = 8;
const MAX_VISION_RANGE_GRID = 12;

const getVisionFeet = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const match = value.match(/\d+/);
    return match ? Number(match[0]) : null;
  }
  return null;
};

export const getVisionRangeGrid = (entity) => {
  const senses = entity?.senses || {};
  const candidates = [
    entity?.visionRange,
    entity?.darkvision,
    senses?.darkvision,
    senses?.blindsight,
    senses?.tremorsense,
    senses?.truesight,
    typeof senses === 'string' ? senses : null
  ];

  const visionFeet = candidates.map(getVisionFeet).find(Number.isFinite);
  if (!visionFeet) return DEFAULT_VISION_RANGE_GRID;

  return Math.max(1, Math.min(MAX_VISION_RANGE_GRID, Math.floor(visionFeet / 5)));
};
