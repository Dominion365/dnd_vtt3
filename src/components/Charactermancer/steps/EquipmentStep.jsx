import React from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import ValidationWarning from '../shared/ValidationWarning';
import './StepStyles.css';

/**
 * EquipmentStep.jsx
 * 
 * Step 6: Equipment Selection
 * Placeholder - to be fully implemented with compendium integration
 */

function EquipmentStep({ validationWarning }) {
  const { state, actions } = useCharactermancer();
  
  return (
    <div className="step-container">
      <ValidationWarning
        message={validationWarning}
        isVisible={!!validationWarning}
        onDismiss={() => actions.clearValidationWarning()}
      />
      <p className="flavor-text">
        Every adventurer needs tools of the trade. Choose your starting equipment wisely.
      </p>
      
      <div className="placeholder-notice">
        <h3>Coming Soon</h3>
        <p>
          Equipment selection with full compendium integration will be available in the next update.
          This will include:
        </p>
        <ul>
          <li>Class equipment options</li>
          <li>Background starting gear</li>
          <li>Starting gold option</li>
          <li>Item browser</li>
          <li>Weight and AC calculations</li>
          <li>Auto-equip suggestions</li>
        </ul>
        <p className="help-text">
          For now, click "Next" to continue with the demo flow.
        </p>
      </div>
    </div>
  );
}

export default EquipmentStep;