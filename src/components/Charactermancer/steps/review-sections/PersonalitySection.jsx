import React from 'react';

const PersonalitySection = ({ personality, onEdit }) => {
  if (!personality) {
    return null;
  }

  const { traits = [], ideals = '', bonds = '', flaws = '', backstory = '' } = personality;

  return (
    <div className="review-section personality-section">
      <div className="section-header">
        <h3 className="section-title">Personality</h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit personality details"
          title="Edit Personalization (Step 7)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="personality-grid">
        {traits.length > 0 && (
          <div className="personality-item">
            <strong>Traits:</strong>
            <p>{traits.join('; ')}</p>
          </div>
        )}
        
        {ideals && (
          <div className="personality-item">
            <strong>Ideal:</strong>
            <p>{ideals}</p>
          </div>
        )}
        
        {bonds && (
          <div className="personality-item">
            <strong>Bond:</strong>
            <p>{bonds}</p>
          </div>
        )}
        
        {flaws && (
          <div className="personality-item">
            <strong>Flaw:</strong>
            <p>{flaws}</p>
          </div>
        )}
        
        {backstory && (
          <div className="personality-item backstory">
            <strong>Backstory:</strong>
            <p>{backstory}</p>
          </div>
        )}
      </div>
    </div>
  );
};

PersonalitySection.displayName = 'PersonalitySection';

export default PersonalitySection;
