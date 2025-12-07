import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import './DummyTokenConfig.css';

const DummyTokenConfig = () => {
  const { state, setDummyTokenMode, updateDummyTokenConfig } = useGame();
  
  const defaultConfig = {
    maxTokens: 6,
    colors: ['#00FFFF', '#FF00FF', '#FFA500', '#00FF00', '#FDF500', '#D1C5C0'],
    priorities: [1, 2, 3, 4, 5, 6],
    enabledColors: [true, true, true, true, false, false]
  };
  
  const [config, setConfig] = useState(state.dummyTokenConfig || defaultConfig);

  const handleToggleMode = () => {
    setDummyTokenMode(!state.dummyTokenMode);
  };

  const handleColorChange = (index, color) => {
    const newConfig = { ...config };
    newConfig.colors[index] = color;
    setConfig(newConfig);
    updateDummyTokenConfig(newConfig);
  };

  const handlePriorityChange = (index, priority) => {
    const newConfig = { ...config };
    newConfig.priorities[index] = parseInt(priority);
    setConfig(newConfig);
    updateDummyTokenConfig(newConfig);
  };

  const handleToggleEnabled = (index) => {
    const newConfig = { ...config };
    newConfig.enabledColors[index] = !newConfig.enabledColors[index];
    setConfig(newConfig);
    updateDummyTokenConfig(newConfig);
  };

  return (
    <div className="dummy-token-config">
      <div className="config-header">
        <h3>Dummy Token Mode</h3>
        <button 
          className={`mode-toggle ${state.dummyTokenMode ? 'active' : ''}`}
          onClick={handleToggleMode}
        >
          {state.dummyTokenMode ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      <div className="config-description">
        <p>Place physical miniatures on the IR touchscreen to create tokens with vision.</p>
        <p>Tokens activate after 1.5s and reach full vision after 3s total.</p>
      </div>

      <div className="token-list">
        <h4>Token Configuration</h4>
        {config.colors && config.colors.map((color, index) => (
          <div key={index} className="token-config-row">
            <input 
              type="checkbox"
              checked={config.enabledColors[index]}
              onChange={() => handleToggleEnabled(index)}
              title="Enable/disable this token slot"
            />
            
            <input 
              type="color" 
              value={color}
              onChange={(e) => handleColorChange(index, e.target.value)}
              disabled={!config.enabledColors[index]}
              title="Token color"
            />
            
            <label>Priority:</label>
            <input 
              type="number" 
              value={config.priorities[index]}
              min="1" 
              max="6"
              onChange={(e) => handlePriorityChange(index, e.target.value)}
              disabled={!config.enabledColors[index]}
              className="priority-input"
              title="Token priority (1-6)"
            />
            
            <span className="token-label">Token {index + 1}</span>
          </div>
        ))}
      </div>

      {state.dummyTokenMode && (
        <div className="active-tokens-info">
          <p>Active Tokens: {state.dummyTokens ? state.dummyTokens.length : 0} / {config.maxTokens}</p>
        </div>
      )}
    </div>
  );
};

export default DummyTokenConfig;