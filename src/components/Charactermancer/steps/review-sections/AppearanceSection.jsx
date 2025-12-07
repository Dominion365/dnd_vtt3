import React from 'react';

const AppearanceSection = ({ appearance, onEdit }) => {
  if (!appearance) {
    return null;
  }

  const { age = '', height = '', weight = '', eyes = '', skin = '', hair = '' } = appearance;

  return (
    <div className="review-section appearance-section">
      <div className="section-header">
        <h3 className="section-title">Appearance</h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit appearance details"
          title="Edit Personalization (Step 7)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="appearance-grid">
        <div className="appearance-item">
          <span className="appearance-label">Age:</span>
          <span>{age || 'Not specified'}</span>
        </div>
        <div className="appearance-item">
          <span className="appearance-label">Height:</span>
          <span>{height || 'Not specified'}</span>
        </div>
        <div className="appearance-item">
          <span className="appearance-label">Weight:</span>
          <span>{weight || 'Not specified'}</span>
        </div>
        <div className="appearance-item">
          <span className="appearance-label">Eyes:</span>
          <span>{eyes || 'Not specified'}</span>
        </div>
        <div className="appearance-item">
          <span className="appearance-label">Skin:</span>
          <span>{skin || 'Not specified'}</span>
        </div>
        <div className="appearance-item">
          <span className="appearance-label">Hair:</span>
          <span>{hair || 'Not specified'}</span>
        </div>
      </div>
    </div>
  );
};

AppearanceSection.displayName = 'AppearanceSection';

export default AppearanceSection;
