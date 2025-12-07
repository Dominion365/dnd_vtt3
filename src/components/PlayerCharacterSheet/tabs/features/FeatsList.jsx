import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import FeatureCard from './FeatureCard';
import DropZone from '../../../shared/DropZone';
import '../../PCSheet.css';

/**
 * FeatsList - Display acquired feats with drag-and-drop support
 * Shows feats with their mechanical benefits
 * Acts as a drop zone for adding feats from compendium
 */
const FeatsList = ({ character }) => {
  const { dispatch } = useGame();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Filter features that are feats
  const feats = character.features.filter(feature => {
    if (!feature.source) return false;
    const sourceLower = feature.source.toLowerCase();
    return sourceLower === 'feat';
  });

  /**
   * Handle dropping a feat from compendium
   */
  const handleFeatDrop = (featData) => {
    console.log('[FeatsList] Feat dropped:', featData);
    
    dispatch({
      type: 'APPLY_FEAT',
      payload: {
        characterId: character.id,
        featData
      }
    });
  };

  return (
    <div className="features-section">
      <div
        className="features-section-header clickable"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <h3 className="features-section-title">
          <span className={`section-collapse-icon ${isCollapsed ? 'collapsed' : ''}`}>▼</span>
          Feats
        </h3>
        <span className="features-count">{feats.length}</span>
      </div>

      {!isCollapsed && (
        <div className="features-section-content">
          <DropZone
            onDrop={handleFeatDrop}
            acceptedTypes={['COMPENDIUM_FEAT', 'feat']}
            className="feats-drop-zone"
          >
            {feats.length === 0 ? (
              <div className="features-empty">
                <p>📜 Drop feats from compendium here</p>
              </div>
            ) : (
              <div className="features-list">
                {feats.map(feat => (
                  <FeatureCard
                    key={feat.id}
                    feature={feat}
                    characterId={character.id}
                    character={character}
                  />
                ))}
              </div>
            )}
          </DropZone>
        </div>
      )}
    </div>
  );
};

export default FeatsList;