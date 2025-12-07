import React, { useState } from 'react';
import { useGame } from '../../../../context/GameContext';
import '../../PCSheet.css';

/**
 * ToolProficiencies - Display and manage tool proficiencies
 * Phase 5-6: Details Tab
 */
const ToolProficiencies = ({ character }) => {
  const { dispatch } = useGame();
  const [isAdding, setIsAdding] = useState(false);
  const [newTool, setNewTool] = useState('');

  const tools = character.proficiencies?.tools || [];

  const addTool = () => {
    if (newTool.trim()) {
      dispatch({
        type: 'ADD_TOOL_PROFICIENCY',
        payload: { characterId: character.id, tool: newTool.trim() }
      });
      setNewTool('');
      setIsAdding(false);
    }
  };

  const removeTool = (tool) => {
    dispatch({
      type: 'REMOVE_TOOL_PROFICIENCY',
      payload: { characterId: character.id, tool }
    });
  };

  return (
    <div className="pc-tools-list">
      <div className="pc-tools-header">
        <h3>Tool Proficiencies</h3>
        <button
          className="pc-tools-add-btn"
          onClick={() => setIsAdding(true)}
          title="Add Tool"
        >
          +
        </button>
      </div>
      <div className="pc-tools-items">
        {tools.length === 0 && !isAdding && (
          <div className="pc-tools-empty">No tool proficiencies</div>
        )}
        {tools.map((tool, index) => {
          // Handle both string and object formats for tools
          const toolName = typeof tool === 'string'
            ? tool
            : (typeof tool === 'object' && tool !== null)
              ? Object.keys(tool)[0] || 'Unknown Tool'
              : String(tool);
          
          return (
            <div key={index} className="pc-tool-row">
              <span className="pc-tool-name">{toolName}</span>
              <button
                className="pc-tool-remove-btn"
                onClick={() => removeTool(tool)}
                title="Remove"
              >
                ×
              </button>
            </div>
          );
        })}
        {isAdding && (
          <div className="pc-tool-add-row">
            <input
              type="text"
              className="pc-tool-input"
              placeholder="Tool name..."
              value={newTool}
              onChange={(e) => setNewTool(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addTool()}
              autoFocus
            />
            <button
              className="pc-tool-add-confirm-btn"
              onClick={addTool}
              title="Add"
            >
              ✓
            </button>
            <button
              className="pc-tool-add-cancel-btn"
              onClick={() => {
                setIsAdding(false);
                setNewTool('');
              }}
              title="Cancel"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ToolProficiencies;