export const REST_TIME_CONFIG = {
  base: 4,
  maxCarryover: 2,
  absoluteMax: 8,
  badlyWoundedThreshold: 0.25
};

const getHp = character => ({
  current: Number(character?.hitPoints?.current ?? character?.currentHp ?? character?.hp ?? 0),
  max: Math.max(1, Number(character?.hitPoints?.max ?? character?.maxHp ?? character?.hp ?? 1))
});

export const createRestTimeEntry = (character, carryover = 0, recoveryFlags = {}) => {
  const { current, max } = getHp(character);
  const exhaustion = Math.max(0, Number(character?.exhaustion ?? character?.exhaustionLevel) || 0);
  const madeDeathSaves = Boolean(recoveryFlags?.madeDeathSaves || (character?.deathSaves?.successes || 0) + (character?.deathSaves?.failures || 0) > 0);
  const carried = Math.min(REST_TIME_CONFIG.maxCarryover, Math.max(0, Number(carryover) || 0));
  const modifiers = [];

  if (current / max <= REST_TIME_CONFIG.badlyWoundedThreshold) modifiers.push({ label: 'Badly wounded — time spent recovering', amount: -1 });
  if (exhaustion > 0) modifiers.push({ label: `Exhaustion (${exhaustion}) — mandatory rest`, amount: -Math.min(2, exhaustion) });
  if (madeDeathSaves) modifiers.push({ label: 'Death saves — observation and recovery', amount: -1 });
  if (carried > 0) modifiers.push({ label: 'Saved from the previous rest', amount: carried });

  const modifierTotal = modifiers.reduce((sum, modifier) => sum + modifier.amount, 0);
  const calculatedAvailable = Math.max(0, Math.min(REST_TIME_CONFIG.absoluteMax, REST_TIME_CONFIG.base + modifierTotal));
  const devTimeOverride = import.meta.env?.DEV && typeof window !== 'undefined'
    ? Number(new URLSearchParams(window.location.search).get('restTimeTest'))
    : 0;
  const available = devTimeOverride > 0
    ? Math.max(0, Math.min(REST_TIME_CONFIG.absoluteMax, devTimeOverride))
    : calculatedAvailable;
  return {
    base: REST_TIME_CONFIG.base,
    carryIn: carried,
    available,
    maximum: available,
    spent: 0,
    modifiers,
    history: [],
    initializedAt: Date.now()
  };
};

export const initializePartyRestTime = (characters = [], carryover = {}, recoveryFlags = {}) => Object.fromEntries(
  characters.filter(Boolean).map(character => [
    character.id,
    createRestTimeEntry(character, carryover[character.id], recoveryFlags[character.id])
  ])
);

export const canSpendRestTime = (entry, cost = 1) => (entry?.available ?? REST_TIME_CONFIG.base) >= cost;
