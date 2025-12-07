import React, { useState } from 'react';
import ClassFeaturesList from './features/ClassFeaturesList';
import RacialTraitsList from './features/RacialTraitsList';
import FeatsList from './features/FeatsList';
import AddFeatureDialog from './features/AddFeatureDialog';
import '../PCSheet.css';

/**
 * FeaturesTab - Main Features tab container
 * Displays class features, racial traits, and feats
 * FeatsList now handles its own drag-and-drop functionality
 */
const FeaturesTab = ({ character }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  return (
    <div className={`pc-tab-content features-tab pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      <div className="features-tab-header">
        <h2 className="features-tab-title">Features & Traits</h2>
        <button
          className="add-feature-btn"
          onClick={() => setIsAddDialogOpen(true)}
        >
          + Add Feature
        </button>
      </div>

      <div className="features-sections-container">
        <ClassFeaturesList character={character} />
        <RacialTraitsList character={character} />
        <FeatsList character={character} />
      </div>

      <AddFeatureDialog
        characterId={character.id}
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
      />
    </div>
  );
};

export default FeaturesTab;