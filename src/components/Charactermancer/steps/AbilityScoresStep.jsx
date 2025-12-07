import React, { useState } from 'react';
import { useCharactermancer } from '../CharactermancerContext';
import {
  generateStandardArray,
  getPointBuyCost,
  calculatePointBuyTotal,
  validatePointBuy,
  rollAbilityScores,
  getMethodDescription,
  calculateScoreStatistics
} from '../../../utils/abilityScoreGeneration';
import DraggableItem from '../../shared/DraggableItem';
import DropZone from '../../shared/DropZone';
import './StepStyles.css';

/**
 * AbilityScoresStep.jsx
 * 
 * Step 2: Ability Score Generation
 * Allows user to generate ability scores using various methods
 */

const ABILITIES = [
  { key: 'strength', label: 'Strength', abbr: 'STR' },
  { key: 'dexterity', label: 'Dexterity', abbr: 'DEX' },
  { key: 'constitution', label: 'Constitution', abbr: 'CON' },
  { key: 'intelligence', label: 'Intelligence', abbr: 'INT' },
  { key: 'wisdom', label: 'Wisdom', abbr: 'WIS' },
  { key: 'charisma', label: 'Charisma', abbr: 'CHA' }
];

function AbilityScoresStep() {
  const { state, actions } = useCharactermancer();
  const stepData = state.step2_abilityScores;
  
  const [selectedMethod, setSelectedMethod] = useState(stepData.generationMethod || 'standard');
  const [rollMethod, setRollMethod] = useState('4d6drop1');
  const [availableScores, setAvailableScores] = useState(() => {
    // If standard is selected or no method is set yet (defaults to standard)
    if (!stepData.generationMethod || stepData.generationMethod === 'standard') {
      return generateStandardArray();
    }
    return [];
  });
  const [validationError, setValidationError] = useState(null);
  
  // Track which score indexes are assigned (not just values)
  // Always sync with stepData to ensure consistency
  const assignedScoreIndexes = stepData.assignedScoreIndexes || {};
  
  // Initialize generation method if not set
  React.useEffect(() => {
    if (!stepData.generationMethod) {
      actions.updateStepData('step2_abilityScores', {
        generationMethod: 'standard',
        assignedScoreIndexes: {}
      });
    }
  }, []);
  
  const handleMethodChange = (method) => {
    setSelectedMethod(method);
    
    if (method === 'standard') {
      const scores = generateStandardArray();
      setAvailableScores(scores);
      actions.updateStepData('step2_abilityScores', {
        generationMethod: method,
        rollMethod: null,
        rolledSets: [],
        assignedScoreIndexes: {}
      });
    } else if (method === 'pointBuy') {
      actions.updateStepData('step2_abilityScores', {
        generationMethod: method,
        rollMethod: null,
        rolledSets: [],
        assignedScoreIndexes: {},
        abilityScores: {
          strength: { base: 8, bonus: 0 },
          dexterity: { base: 8, bonus: 0 },
          constitution: { base: 8, bonus: 0 },
          intelligence: { base: 8, bonus: 0 },
          wisdom: { base: 8, bonus: 0 },
          charisma: { base: 8, bonus: 0 }
        }
      });
    } else if (method === 'roll') {
      actions.updateStepData('step2_abilityScores', {
        generationMethod: method,
        rollMethod: rollMethod,
        rolledSets: [],
        assignedScoreIndexes: {}
      });
    } else if (method === 'manual') {
      actions.updateStepData('step2_abilityScores', {
        generationMethod: method,
        rollMethod: null,
        rolledSets: [],
        assignedScoreIndexes: {},
        abilityScores: {
          strength: { base: 8, bonus: 0 },
          dexterity: { base: 8, bonus: 0 },
          constitution: { base: 8, bonus: 0 },
          intelligence: { base: 8, bonus: 0 },
          wisdom: { base: 8, bonus: 0 },
          charisma: { base: 8, bonus: 0 }
        }
      });
    }
  };
  
  const handleRollScores = () => {
    const results = rollAbilityScores(rollMethod);
    const scores = results.map(r => r.total);
    
    setAvailableScores(scores);
    // Reset all ability scores when rolling again
    actions.updateStepData('step2_abilityScores', {
      generationMethod: 'roll',
      rollMethod: rollMethod,
      rolledSets: results,
      abilityScores: {
        strength: { base: 0, bonus: 0 },
        dexterity: { base: 0, bonus: 0 },
        constitution: { base: 0, bonus: 0 },
        intelligence: { base: 0, bonus: 0 },
        wisdom: { base: 0, bonus: 0 },
        charisma: { base: 0, bonus: 0 }
      },
      assignedScoreIndexes: {}
    });
  };
  
  const handleAssignScore = (ability, score, scoreIndex = null) => {
    const newScores = { ...stepData.abilityScores };
    const newIndexes = { ...assignedScoreIndexes };
    
    // If scoreIndex is provided, use it; otherwise find first available index with this score
    let indexToUse = scoreIndex;
    if (indexToUse === null || indexToUse === undefined) {
      // Find first unused index with this score value (adding 1 for 1-based indexing)
      const foundIndex = availableScores.findIndex((s, idx) =>
        s === score && !Object.values(assignedScoreIndexes).includes(idx + 1)
      );
      indexToUse = foundIndex !== -1 ? foundIndex + 1 : -1;
    }
    
    // Find if this ability already has a score assigned
    const currentIndex = assignedScoreIndexes[ability];
    if (currentIndex !== undefined) {
      // Remove old assignment
      delete newIndexes[ability];
    }
    
    // If we're assigning a valid score (not 0)
    if (score > 0 && indexToUse !== -1) {
      // Check if this index is already assigned to another ability
      const abilityWithThisIndex = Object.entries(newIndexes).find(
        ([key, idx]) => idx === indexToUse && key !== ability
      );
      
      // If index is assigned elsewhere, remove it from there (move operation)
      if (abilityWithThisIndex) {
        newScores[abilityWithThisIndex[0]] = { base: 0, bonus: 0 };
        delete newIndexes[abilityWithThisIndex[0]];
      }
      
      newScores[ability] = { base: score, bonus: 0 };
      newIndexes[ability] = indexToUse;
    } else {
      newScores[ability] = { base: 0, bonus: 0 };
      // If we're clearing the score, also remove the index assignment
      if (newIndexes[ability]) {
        delete newIndexes[ability];
      }
    }
    
    actions.updateStepData('step2_abilityScores', {
      abilityScores: newScores,
      assignedScoreIndexes: newIndexes
    });
    
    // Validate after assignment
    validateAbilityScoreAssignments(newScores);
    
    // Also update the validation error state
    setValidationError(null);
  };
  
  // Handle drag and drop for ability scores
  const handleScoreDrop = (ability, droppedData) => {
    const score = droppedData.score;
    const scoreIndex = droppedData.scoreIndex;
    if (score && typeof score === 'number') {
      handleAssignScore(ability, score, scoreIndex);
    }
  };
  
  const handlePointBuyChange = (ability, newScore) => {
    const newScores = { ...stepData.abilityScores };
    newScores[ability] = { base: newScore, bonus: 0 };
    
    // Validate total points
    const validation = validatePointBuy(
      Object.fromEntries(Object.entries(newScores).map(([k, v]) => [k, v.base]))
    );
    
    if (validation.valid || validation.pointsUsed <= 27) {
      actions.updateStepData('step2_abilityScores', {
        abilityScores: newScores,
        assignedScoreIndexes: assignedScoreIndexes
      });
    }
  };
  
  const handleManualChange = (ability, value) => {
    const score = parseInt(value) || 0;
    const newScores = { ...stepData.abilityScores };
    newScores[ability] = { base: score, bonus: 0 };
    
    actions.updateStepData('step2_abilityScores', {
      abilityScores: newScores,
      assignedScoreIndexes: assignedScoreIndexes
    });
  };
  
  // Validation function for Standard Array and Rolling methods
  const validateAbilityScoreAssignments = (scores) => {
    // Only validate for standard array and rolling methods
    if (selectedMethod !== 'standard' && selectedMethod !== 'roll') {
      setValidationError(null);
      return { valid: true };
    }
    
    const assignedScores = Object.values(scores).map(s => s.base);
    
    // Check if all abilities have been assigned
    const allAssigned = assignedScores.every(score => score > 0);
    if (!allAssigned) {
      setValidationError('You must assign all ability scores before proceeding. Each score can only be assigned once.');
      return { valid: false, error: 'Not all abilities assigned' };
    }
    
    // Check for duplicate index assignments (using assignedScoreIndexes state)
    const assignedIndexes = Object.values(assignedScoreIndexes);
    const uniqueIndexes = new Set(assignedIndexes);
    
    if (assignedIndexes.length !== uniqueIndexes.size) {
      setValidationError('You must assign all ability scores before proceeding. Each score can only be assigned once. Not assigning ability scores properly can break the Charactermancer.');
      return { valid: false, error: 'Duplicate index assignments detected' };
    }
    
    // Check that we have exactly 6 unique indexes assigned
    if (uniqueIndexes.size !== 6) {
      setValidationError('You must assign all ability scores before proceeding. Each score can only be assigned once.');
      return { valid: false, error: 'Not all scores assigned' };
    }
    
    // All validations passed
    setValidationError(null);
    return { valid: true };
  };
  
  const calculateModifier = (score) => {
    return Math.floor((score - 10) / 2);
  };
  
  const formatModifier = (mod) => {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  };
  
  const methodInfo = getMethodDescription(selectedMethod === 'roll' ? rollMethod : selectedMethod);
  
  // Calculate point buy status
  let pointBuyStatus = null;
  if (selectedMethod === 'pointBuy') {
    const scores = Object.fromEntries(
      Object.entries(stepData.abilityScores).map(([k, v]) => [k, v.base])
    );
    const validation = validatePointBuy(scores);
    pointBuyStatus = validation;
  }
  
  // Calculate statistics for rolled scores
  let scoreStats = null;
  if (selectedMethod === 'roll' && availableScores.length > 0) {
    scoreStats = calculateScoreStatistics(availableScores);
  }
  
  // Helper function to check if a specific score index is assigned (1-based)
  const isScoreIndexAssigned = (scoreIndex) => {
    return Object.values(assignedScoreIndexes).includes(scoreIndex + 1);
  };
  
  // Helper function to get which ability a score index is assigned to (1-based)
  const getScoreIndexAssignment = (scoreIndex) => {
    const entry = Object.entries(assignedScoreIndexes).find(
      ([_, idx]) => idx === scoreIndex + 1
    );
    return entry ? entry[0] : null;
  };
  
  return (
    <div className="step-container">
      {/* Method Selection Tabs */}
      <div className="method-tabs">
        <button
          className={`method-tab ${selectedMethod === 'standard' ? 'active' : ''}`}
          onClick={() => handleMethodChange('standard')}
        >
          Standard Array
        </button>
        <button
          className={`method-tab ${selectedMethod === 'pointBuy' ? 'active' : ''}`}
          onClick={() => handleMethodChange('pointBuy')}
        >
          Point Buy
        </button>
        <button
          className={`method-tab ${selectedMethod === 'roll' ? 'active' : ''}`}
          onClick={() => handleMethodChange('roll')}
        >
          Rolling
        </button>
        <button
          className={`method-tab ${selectedMethod === 'manual' ? 'active' : ''}`}
          onClick={() => handleMethodChange('manual')}
        >
          Manual
        </button>
      </div>
      
      {/* Method Info */}
      <div className="method-info">
        <h3>{methodInfo.name}</h3>
        <p>{methodInfo.description}</p>
        <p className="flavor-text">{methodInfo.flavorText}</p>
        <p className="difficulty-label">{methodInfo.difficulty}</p>
      </div>
      
      {/* Standard Array Interface */}
      {selectedMethod === 'standard' && (
        <div className="generation-interface">
          <h3 className="subsection-title">Available Scores</h3>
          <div className="available-scores">
            {availableScores.map((score, index) => {
              const assignedTo = getScoreIndexAssignment(index);
              return (
                <DraggableItem
                  key={index}
                  item={{ name: `Score ${score}`, score: score, scoreIndex: index + 1 }}
                  itemType="ABILITY_SCORE"
                  showDragIndicator={!assignedTo}
                  disabled={false}
                  tooltip={assignedTo ? `Assigned to ${assignedTo}` : `Drag to assign score ${score}`}
                >
                  <div className={`score-chip ${assignedTo ? 'assigned' : ''}`}>
                    {score}
                  </div>
                </DraggableItem>
              );
            })}
          </div>
          <p className="help-text">
            Drag scores to ability cards below, or select from the dropdown. Each score can only be used once.
          </p>
          
          {/* Validation Warning */}
          {validationError && (
            <div className="validation-warning">
              <span className="warning-icon">⚠️</span>
              <span className="warning-text">{validationError}</span>
            </div>
          )}
        </div>
      )}
      
      {/* Point Buy Interface */}
      {selectedMethod === 'pointBuy' && (
        <div className="generation-interface">
          <div className="point-buy-header">
            <h3 className="subsection-title">Spend Your Points</h3>
            <div className="points-display">
              <span className="points-used">{pointBuyStatus?.pointsUsed || 0}</span>
              <span className="points-separator">/</span>
              <span className="points-max">27</span>
              <span className="points-label">Points</span>
            </div>
          </div>
          
          {pointBuyStatus && !pointBuyStatus.valid && (
            <div className="validation-error">{pointBuyStatus.error}</div>
          )}
          
          <div className="point-buy-costs">
            <div className="cost-table">
              <div className="cost-row cost-header">
                <span>Score</span>
                <span>Cost</span>
              </div>
              {[8, 9, 10, 11, 12, 13, 14, 15].map(score => (
                <div key={score} className="cost-row">
                  <span>{score}</span>
                  <span>{getPointBuyCost(score)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {/* Rolling Interface */}
      {selectedMethod === 'roll' && (
        <div className="generation-interface">
          <div className="rolling-controls">
            <h3 className="subsection-title">Roll Your Scores</h3>
            
            <div className="roll-method-select">
              <label>Rolling Method:</label>
              <select
                value={rollMethod}
                onChange={(e) => setRollMethod(e.target.value)}
                className="form-select"
              >
                <option value="4d6drop1">4d6 Drop Lowest (Standard)</option>
                <option value="3d6">3d6 Straight (Classic)</option>
                <option value="2d6plus6">2d6 + 6 (Heroic)</option>
              </select>
            </div>
            
            <button
              className="roll-button"
              onClick={handleRollScores}
              style={{
                background: 'linear-gradient(135deg, #d4af37 0%, #c5a028 100%)',
                borderColor: '#8b6914'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'linear-gradient(135deg, #c5a028 0%, #d4af37 100%)';
                e.target.style.boxShadow = '0 0 20px rgba(212, 175, 55, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'linear-gradient(135deg, #d4af37 0%, #c5a028 100%)';
                e.target.style.boxShadow = 'none';
              }}
            >
              🎲 Roll Ability Scores
            </button>
            
            {stepData.rolledSets && stepData.rolledSets.length > 0 && (
              <div className="rolled-results">
                <h4>Your Rolls:</h4>
                <div className="roll-details">
                  {stepData.rolledSets.map((result, index) => (
                    <div key={index} className="roll-result">
                      <div className="roll-total">{result.total}</div>
                      <div className="roll-dice">
                        {result.rolls ? `[${result.rolls.join(', ')}]` : ''}
                        {result.dropped !== undefined && (
                          <span className="dropped"> (dropped: {result.dropped})</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                
                {scoreStats && (
                  <div className="score-statistics">
                    <div className="stat-item">
                      <span className="stat-label">Total:</span>
                      <span className="stat-value">{scoreStats.total}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Average:</span>
                      <span className="stat-value">{scoreStats.average}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Highest:</span>
                      <span className="stat-value">{scoreStats.highest}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Lowest:</span>
                      <span className="stat-value">{scoreStats.lowest}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Manual Entry Interface */}
      {selectedMethod === 'manual' && (
        <div className="generation-interface">
          <h3 className="subsection-title">Enter Ability Scores</h3>
          <p className="help-text">
            Enter ability scores directly. Standard range is 3-18 for level 1 characters.
          </p>
        </div>
      )}
      
      {/* Rolling Method Validation Warning */}
      {selectedMethod === 'roll' && validationError && (
        <div className="validation-warning">
          <span className="warning-icon">⚠️</span>
          <span className="warning-text">{validationError}</span>
        </div>
      )}
      
      {/* Ability Score Assignment */}
      <div className="ability-assignment">
        <h3 className="subsection-title">Assign Ability Scores</h3>
        
        {/* Draggable scores for rolling method - positioned near assignment area */}
        {selectedMethod === 'roll' && stepData.rolledSets && stepData.rolledSets.length > 0 && (
          <div className="available-scores-assignment">
            <p className="help-text" style={{ marginBottom: '15px' }}>
              Drag scores to ability cards below, or select from the dropdown:
            </p>
            <div className="available-scores">
              {availableScores.map((score, index) => {
                const assignedTo = getScoreIndexAssignment(index);
                return (
                  <DraggableItem
                    key={index}
                    item={{ name: `Score ${score}`, score: score, scoreIndex: index + 1 }}
                    itemType="ABILITY_SCORE"
                    showDragIndicator={!assignedTo}
                    disabled={false}
                    tooltip={assignedTo ? `Assigned to ${assignedTo}` : `Drag to assign score ${score}`}
                  >
                    <div className={`score-chip ${assignedTo ? 'assigned' : ''}`}>
                      {score}
                    </div>
                  </DraggableItem>
                );
              })}
            </div>
          </div>
        )}
        
        <div className="ability-grid">
          {ABILITIES.map(ability => {
            const score = stepData.abilityScores[ability.key]?.base || 0;
            const modifier = calculateModifier(score);
            
            return (
              <div key={ability.key} className="ability-card">
                <div className="ability-header">
                  <span className="ability-abbr">{ability.abbr}</span>
                  <span className="ability-label">{ability.label}</span>
                </div>
                
                <div className="ability-score-display">
                  {selectedMethod === 'pointBuy' ? (
                    <div className="point-buy-controls">
                      <button
                        onClick={() => handlePointBuyChange(ability.key, Math.max(8, score - 1))}
                        disabled={score <= 8}
                        className="score-adjust-btn"
                      >
                        −
                      </button>
                      <span className="score-value">{score}</span>
                      <button
                        onClick={() => handlePointBuyChange(ability.key, Math.min(15, score + 1))}
                        disabled={score >= 15}
                        className="score-adjust-btn"
                      >
                        +
                      </button>
                    </div>
                  ) : selectedMethod === 'manual' ? (
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={score}
                      onChange={(e) => handleManualChange(ability.key, e.target.value)}
                      className="score-input"
                    />
                  ) : (
                    <DropZone
                      onDrop={(data) => handleScoreDrop(ability.key, data)}
                      acceptedTypes={['ABILITY_SCORE']}
                      className="ability-score-dropzone"
                      showDragPreview={false}
                    >
                      <div className="score-select">
                        <select
                          value={assignedScoreIndexes[ability.key] !== undefined ? assignedScoreIndexes[ability.key].toString() : "0"}
                          onChange={(e) => {
                            const selectedValue = e.target.value;
                            if (selectedValue === "0") {
                              handleAssignScore(ability.key, 0, null);
                            } else {
                              const scoreIndex = parseInt(selectedValue);
                              const selectedScore = availableScores[scoreIndex - 1];
                              handleAssignScore(ability.key, selectedScore, scoreIndex);
                            }
                          }}
                          className="score-dropdown"
                        >
                          <option value="0">—</option>
                          {availableScores.map((s, idx) => {
                            const assigned = isScoreIndexAssigned(idx);
                            const assignedTo = getScoreIndexAssignment(idx);
                            // Count how many of this score value we have and which instance this is
                            const sameScoreIndices = availableScores
                              .map((score, i) => score === s ? i : -1)
                              .filter(i => i !== -1);
                            const instanceNum = sameScoreIndices.indexOf(idx) + 1;
                            const totalInstances = sameScoreIndices.length;
                            
                            return (
                              <option
                                key={idx}
                                value={`${idx + 1}`}
                                className={assigned && assignedTo !== ability.key ? 'assigned-score' : ''}
                              >
                                {totalInstances > 1
                                  ? `${s} (roll ${instanceNum}${assigned && assignedTo !== ability.key ? ` - assigned to ${assignedTo}` : ''})`
                                  : assigned && assignedTo !== ability.key
                                    ? `${s} (assigned to ${assignedTo})`
                                    : s
                                }
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </DropZone>
                  )}
                </div>
                
                <div className="ability-modifier">
                  Modifier: <span className="modifier-value">{formatModifier(modifier)}</span>
                </div>
                
                {selectedMethod === 'pointBuy' && (
                  <div className="point-cost">
                    Cost: {getPointBuyCost(score)} pts
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default AbilityScoresStep;