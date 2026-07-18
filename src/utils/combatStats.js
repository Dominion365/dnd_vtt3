import { calculateAC } from '../models/PlayerCharacter.js';

const asFiniteNumber = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const readArmorClassValue = (entity) => {
  if (!entity) return null;

  if (Array.isArray(entity.ac)) {
    const first = entity.ac[0];
    return typeof first === 'object'
      ? asFiniteNumber(first.ac ?? first.value)
      : asFiniteNumber(first);
  }

  if (typeof entity.ac === 'object' && entity.ac !== null) {
    return asFiniteNumber(entity.ac.ac ?? entity.ac.value ?? entity.ac.total);
  }

  return asFiniteNumber(entity.calculatedStats?.ac)
    ?? asFiniteNumber(entity.armorClass?.total)
    ?? asFiniteNumber(entity.armorClass?.value)
    ?? asFiniteNumber(entity.stats?.ac)
    ?? asFiniteNumber(entity.template?.ac)
    ?? asFiniteNumber(entity.ac)
    ?? asFiniteNumber(entity.armorClass);
};

export const getEffectiveArmorClass = (entity, gameState = null) => {
  const sheetEntity = gameState?.playerCharacters?.get?.(entity?.id);
  const mergedEntity = sheetEntity ? { ...entity, ...sheetEntity } : entity;
  const explicitAC = readArmorClassValue(mergedEntity);
  if (explicitAC !== null) return explicitAC;

  if (mergedEntity?.abilityScores) {
    return calculateAC(mergedEntity);
  }

  return 10;
};
