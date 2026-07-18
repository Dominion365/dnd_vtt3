import React from 'react';
import './SponsorIcon.css';

const ICON_ROOT = '/assets/campaign/gauntlet/sponsors/icons';

export const SPONSOR_ICON_PATHS = {
  xilraen: `${ICON_ROOT}/xilraen.webp`,
  house_xilraen: `${ICON_ROOT}/xilraen.webp`,
  zauvirr: `${ICON_ROOT}/zauvirr.webp`,
  house_zauvirr: `${ICON_ROOT}/zauvirr.webp`,
  gloomforged: `${ICON_ROOT}/gloomforged.webp`,
  gloomforged_syndicate: `${ICON_ROOT}/gloomforged.webp`,
  emberbrand: `${ICON_ROOT}/emberbrand.webp`,
  emberbrand_legion: `${ICON_ROOT}/emberbrand.webp`,
  deepbloom: `${ICON_ROOT}/deepbloom.webp`,
  deep_bloom: `${ICON_ROOT}/deepbloom.webp`,
  obsidian: `${ICON_ROOT}/obsidian.webp`,
  obsidian_choir: `${ICON_ROOT}/obsidian.webp`,
  crystal: `${ICON_ROOT}/crystal.webp`,
  crystal_court: `${ICON_ROOT}/crystal.webp`,
  veins: `${ICON_ROOT}/veins.webp`,
  veins_of_stone: `${ICON_ROOT}/veins.webp`
};

const SponsorIcon = ({ faction, factionId, className = '', title }) => {
  const resolvedId = factionId || faction?.id;
  const src = faction?.iconPath || SPONSOR_ICON_PATHS[resolvedId];
  const label = title || faction?.name || faction?.shortName || 'Arena sponsor';

  if (!src) {
    return (
      <span className={`sponsor-symbol ${className}`.trim()} aria-hidden="true">
        {faction?.icon || ''}
      </span>
    );
  }

  return (
    <span className={`sponsor-symbol ${className}`.trim()} title={label}>
      <img className="sponsor-symbol-image" src={src} alt="" aria-hidden="true" draggable="false" />
    </span>
  );
};

export default SponsorIcon;
