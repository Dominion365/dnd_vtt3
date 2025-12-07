import React, { useState } from 'react';
import FeatureCard from './FeatureCard';
import '../../PCSheet.css';

/**
 * RacialTraitsList - Display racial traits from character's race/subrace
 * Shows passive and active racial abilities
 */
const RacialTraitsList = ({ character }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Filter features that are racial traits
  const racialTraits = character.features.filter(feature => {
    if (!feature.source) return false;
    const sourceLower = feature.source.toLowerCase();
    return (
      sourceLower.includes('dwarf') || 
      sourceLower.includes('elf') || 
      sourceLower.includes('halfling') || 
      sourceLower.includes('human') ||
      sourceLower.includes('dragonborn') || 
      sourceLower.includes('gnome') ||
      sourceLower.includes('half-orc') || 
      sourceLower.includes('half-elf') ||
      sourceLower.includes('tiefling')
    );
  });

  if (racialTraits.length === 0) {
    return (
      <div className="features-section">
        <div className="features-section-header">
          <h3 className="features-section-title">
            Racial Traits ({character.race})
          </h3>
        </div>
        <div className="features-empty">
          <p>No racial traits yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="features-section">
      <div 
        className="features-section-header clickable"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <h3 className="features-section-title">
          <span className={`section-collapse-icon ${isCollapsed ? 'collapsed' : ''}`}>▼</span>
          Racial Traits ({character.race})
        </h3>
        <span className="features-count">{racialTraits.length}</span>
      </div>

      {!isCollapsed && (
        <div className="features-section-content">
          <div className="features-list">
            {racialTraits.map(trait => (
              <FeatureCard
                key={trait.id}
                feature={trait}
                characterId={character.id}
                character={character}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default RacialTraitsList;