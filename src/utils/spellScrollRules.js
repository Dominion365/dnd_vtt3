export const SPELL_SCROLL_SCRIBING = Object.freeze({
  0: { cost: 15, time: '1 day' },
  1: { cost: 25, time: '1 day' },
  2: { cost: 100, time: '3 days' },
  3: { cost: 150, time: '5 days' },
  4: { cost: 1000, time: '10 days' },
  5: { cost: 1500, time: '25 days' },
  6: { cost: 10000, time: '40 days' },
  7: { cost: 12500, time: '50 days' },
  8: { cost: 15000, time: '60 days' },
  9: { cost: 50000, time: '120 days' }
});

export const normalizeSpellScrollLevel = value => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(9, Math.floor(numeric)));
};

export const getSpellScrollLevel = item => normalizeSpellScrollLevel(
  item?.spellData?.level ??
  item?.spell?.level ??
  item?._compendiumSource?.original?.spellData?.level ??
  item?._compendiumSource?.original?.spell?.level ??
  item?._compendiumSource?.original?.level ??
  item?.spellLevel ??
  item?.level ??
  0
);

export const getSpellScribingRule = spellOrLevel => {
  const level = typeof spellOrLevel === 'object'
    ? getSpellScrollLevel(spellOrLevel)
    : normalizeSpellScrollLevel(spellOrLevel);
  return { level, ...SPELL_SCROLL_SCRIBING[level] };
};

export const getSpellScribingCost = spellOrLevel => getSpellScribingRule(spellOrLevel).cost;
