import React from 'react';
import {
  parseChoiceLabel,
  formatChoiceSelections,
  parseEquipmentChoice,
  parseEquipmentItem
} from '../../../../utils/characterSummaryCalculations';

const EquipmentSection = ({ state, onEdit }) => {
  const classChoices = state.step5_class?.equipment || {};
  const equipmentMethod = state.step6_equipment?.method || 'standard';
  const startingGold = state.step6_equipment?.startingGold || 0;
  const backgroundEquipment = state.step4_background?.background?.startingEquipment || [];

  const parseClassEquipmentChoice = (choiceKey) => {
    const choice = classChoices[choiceKey];
    if (!choice) return 'Not selected';
    
    // Handle different choice structures
    if (typeof choice === 'string') {
      // If it's just a string like "A", try to get more info from class data
      const classData = state.step5_class?.characterClass;
      if (classData?.startingEquipment) {
        // Try to map choice to actual equipment from class data
        return `Option ${choice} selected`;
      }
      return choice;
    }
    
    // Use our improved parsing for complex objects
    return parseEquipmentChoice(choice);
  };

  return (
    <div className="review-section equipment-section">
      <div className="section-header">
        <h3 className="section-title">
          Equipment ({equipmentMethod === 'gold' ? `${startingGold} gp` : 'Standard'})
        </h3>
        <button 
          className="review-section-edit" 
          onClick={onEdit}
          aria-label="Edit equipment selection"
          title="Edit Equipment (Step 6)"
        >
          ✏️ Edit
        </button>
      </div>
      
      <div className="equipment-list">
        {/* Class Equipment */}
        <div className="equipment-group">
          <div className="equipment-group-header">Class Equipment</div>
          <ul>
            {Object.keys(classChoices).map(key => {
              const choice = classChoices[key];
              const choiceLabel = `Equipment Choice ${parseInt(key) + 1}`;
              return (
                <li key={key}>
                  <strong>{choiceLabel}:</strong> {parseClassEquipmentChoice(key)}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Background Equipment */}
        {backgroundEquipment.length > 0 && (
          <div className="equipment-group">
            <div className="equipment-group-header">Background Equipment</div>
            <ul>
              {backgroundEquipment.map((item, index) => (
                <li key={index}>
                  {parseEquipmentItem(item)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Starting Gold */}
        {equipmentMethod === 'gold' && startingGold > 0 && (
          <div className="equipment-group">
            <div className="equipment-group-header">Starting Funds</div>
            <ul>
              <li><strong>Gold:</strong> {startingGold} gp</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

EquipmentSection.displayName = 'EquipmentSection';

export default EquipmentSection;
