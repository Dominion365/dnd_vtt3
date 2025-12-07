import React, { useState } from 'react';
import FeatureCard from './FeatureCard';
import '../../PCSheet.css';

/**
 * ClassFeaturesList - Display class features organized by level
 * Shows features grouped by the level they were acquired
 */
const ClassFeaturesList = ({ character }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Filter features that are class features
  const classFeatures = character.features.filter(feature => {
    if (!feature.source) return false;
    const sourceLower = feature.source.toLowerCase();
    return (
      sourceLower.includes('fighter') || 
      sourceLower.includes('wizard') || 
      sourceLower.includes('cleric') || 
      sourceLower.includes('rogue') ||
      sourceLower.includes('ranger') || 
      sourceLower.includes('paladin') ||
      sourceLower.includes('monk') || 
      sourceLower.includes('druid') ||
      sourceLower.includes('bard') || 
      sourceLower.includes('barbarian') ||
      sourceLower.includes('warlock') || 
      sourceLower.includes('sorcerer')
    );
  });

  // Group features by level (if level property exists, otherwise put in level 1)
  const featuresByLevel = classFeatures.reduce((acc, feature) => {
    const level = feature.level || 1;
    if (!acc[level]) {
      acc[level] = [];
    }
    acc[level].push(feature);
    return acc;
  }, {});

  // Sort levels numerically
  const sortedLevels = Object.keys(featuresByLevel).sort((a, b) => Number(a) - Number(b));

  if (classFeatures.length === 0) {
    return (
      <div className="features-section">
        <div className="features-section-header">
          <h3 className="features-section-title">
            Class Features ({character.class} - Level {character.level})
          </h3>
        </div>
        <div className="features-empty">
          <p>No class features yet.</p>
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
          Class Features ({character.class} - Level {character.level})
        </h3>
        <span className="features-count">{classFeatures.length}</span>
      </div>

      {!isCollapsed && (
        <div className="features-section-content">
          {sortedLevels.map(level => (
            <div key={level} className="features-level-group">
              <h4 className="features-level-header">Level {level}</h4>
              <div className="features-list">
                {featuresByLevel[level].map(feature => (
                  <FeatureCard
                    key={feature.id}
                    feature={feature}
                    characterId={character.id}
                    character={character}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClassFeaturesList;