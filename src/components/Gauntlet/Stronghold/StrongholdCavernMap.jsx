/**
 * StrongholdCavernMap.jsx - Visual cavern map for stronghold progression
 */

import React, { useState } from 'react';
import './StrongholdCavernMap.css';
import { CAVERN_SLOT_LAYOUT } from './cavernLayout';
import { getSettlementOverlay } from './settlementOverlayAssets';

const getStatusLabel = (isBuilt, isUnlocked, canUpgrade) => {
  if (isBuilt && canUpgrade) return 'Upgrade ready';
  if (isBuilt) return 'Established';
  if (isUnlocked) return 'Ready to build';
  return 'Locked';
};

const StrongholdCavernMap = ({
  buildings,
  builtBuildings,
  isBuildingUnlocked,
  onBuild,
  onUpgrade
}) => {
  const [revealedBuildingId, setRevealedBuildingId] = useState(null);

  const getBuildingState = (building) => {
    const builtData = builtBuildings[building.id];
    const builtTier = builtData?.tier || 0;
    const isBuilt = Boolean(builtData);
    const isUnlocked = isBuildingUnlocked(building.id);
    const canUpgrade = isBuilt && builtTier < (building.maxTier || 1);

    return { builtData, builtTier, isBuilt, isUnlocked, canUpgrade };
  };

  const handlePlaceClick = (building, buildingState) => {
    if (!buildingState.isBuilt && buildingState.isUnlocked) {
      onBuild?.(building.id);
      return;
    }

    if (buildingState.isBuilt && revealedBuildingId !== building.id) {
      setRevealedBuildingId(building.id);
      return;
    }

    if (buildingState.canUpgrade) {
      onUpgrade?.(building.id);
    }
  };

  return (
    <section className="stronghold-cavern-section">
      <div className="cavern-section-header">
        <div>
          <h2 className="section-title">Settlement Cavern</h2>
          <p className="cavern-section-copy">
            The cavern starts as a bare refuge. Each chamber wakes up as the party invests in it.
          </p>
        </div>
      </div>

      <div className="cavern-map-frame">
        <div className="cavern-map">
          <div className="cavern-campfire" />
          <div className="cavern-pool" />

          {buildings.map((building) => {
            const layout = CAVERN_SLOT_LAYOUT[building.slot];
            if (!layout) return null;

            const buildingState = getBuildingState(building);
            if (!buildingState.isBuilt) return null;

            const overlay = getSettlementOverlay(building.id, buildingState.builtTier);
            if (!overlay) {
              return (
                <button
                  key={`${building.id}-built-tier-${buildingState.builtTier}`}
                  className={`cavern-slot built fallback-building tier-${buildingState.builtTier}`}
                  data-slot={building.slot}
                  style={{ left: layout.left, top: layout.top, zIndex: layout.zIndex + 10 }}
                  onClick={() => handlePlaceClick(building, buildingState)}
                  type="button"
                  title={`${building.name} - ${getStatusLabel(true, true, buildingState.canUpgrade)}`}
                >
                  <span className="slot-backdrop" />
                  <span className="slot-icon">{building.icon}</span>
                  <span className="slot-name">{building.name}</span>
                  <span className="slot-location">Tier {buildingState.builtTier}</span>
                </button>
              );
            }

            return (
              <button
                key={`${building.id}-overlay-tier-${buildingState.builtTier}`}
                className={`settlement-overlay ${buildingState.canUpgrade ? 'can-upgrade' : ''} ${revealedBuildingId === building.id ? 'info-visible' : ''}`}
                style={{ ...overlay.rect, zIndex: layout.zIndex + 10 }}
                onClick={() => handlePlaceClick(building, buildingState)}
                type="button"
                title={`${building.name} - ${getStatusLabel(true, true, buildingState.canUpgrade)}`}
                aria-expanded={revealedBuildingId === building.id}
                onMouseLeave={() => setRevealedBuildingId(current => current === building.id ? null : current)}
                onBlur={() => setRevealedBuildingId(current => current === building.id ? null : current)}
              >
                <img src={overlay.image} alt="" draggable="false" />
                <span className="settlement-overlay-label">
                  <strong>{building.name}</strong>
                  <span>Tier {buildingState.builtTier}</span>
                </span>
              </button>
            );
          })}

          {buildings.map((building) => {
            const layout = CAVERN_SLOT_LAYOUT[building.slot];
            if (!layout) return null;

            const buildingState = getBuildingState(building);
            if (buildingState.isBuilt) return null;
            const statusLabel = getStatusLabel(
              buildingState.isBuilt,
              buildingState.isUnlocked,
              buildingState.canUpgrade
            );

            return (
              <button
                key={building.id}
                className={`cavern-slot ${buildingState.isBuilt ? 'built' : buildingState.isUnlocked ? 'ready' : 'locked'} tier-${Math.max(1, buildingState.builtTier)}`}
                data-slot={building.slot}
                style={{ left: layout.left, top: layout.top, zIndex: layout.zIndex }}
                onClick={() => handlePlaceClick(building, buildingState)}
                type="button"
                title={`${building.name} - ${statusLabel}`}
              >
                <span className="slot-backdrop" />
                <span className="slot-icon">{building.icon}</span>
                <span className="slot-name">{building.name}</span>
                <span className="slot-location">{layout.label}</span>
                <span className="slot-status">{statusLabel}</span>
                <span className="slot-tier">
                  {Array.from({ length: building.maxTier || 1 }).map((_, index) => (
                    <span
                      key={`${building.id}-tier-${index + 1}`}
                      className={`tier-pip ${buildingState.builtTier >= index + 1 ? 'filled' : ''}`}
                    />
                  ))}
                </span>
              </button>
            );
          })}

        </div>
      </div>
    </section>
  );
};

export default StrongholdCavernMap;
