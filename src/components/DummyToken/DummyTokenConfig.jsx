import React, { useState, useMemo } from 'react';
import { useGame } from '../../context/GameContext';
import './DummyTokenConfig.css';

const DummyTokenConfig = () => {
  const { state, setDummyTokenMode, updateDummyTokenConfig, clearAllDummyTokens, bindDummyTokenEntity, updateDummyTokens } = useGame();

  const defaultConfig = {
    maxTokens: 6,
    colors: ['#00FFFF', '#FF00FF', '#FFA500', '#00FF00', '#FDF500', '#D1C5C0'],
    priorities: [1, 2, 3, 4, 5, 6],
    enabledColors: [true, true, true, true, false, false],
    visionRadii: [15, 15, 15, 15, 15, 15],
    boundEntities: [null, null, null, null, null, null],
    persistOnRelease: true,
    activationDelay: 0,
    deactivationDelay: 1500,
    activationDuration: 500,
    deactivationDuration: 500,
    maxVisionRadius: 15
  };

  const [config, setConfig] = useState({ ...defaultConfig, ...state.dummyTokenConfig });
  const [showTimingControls, setShowTimingControls] = useState(false);

  // Collect all available entities for binding
  const availableEntities = useMemo(() => {
    const entities = [];

    // Player characters from the scene (characters array)
    if (state.characters) {
      state.characters.forEach(char => {
        if (char.isPlayer) {
          entities.push({
            id: char.id,
            name: char.name || 'Unknown',
            type: 'player',
            portraitPath: char.portraitPath || char.portrait,
            themeColor: char.themeColor
          });
        }
      });
    }

    // Enemies from the scene
    if (state.enemies) {
      state.enemies.forEach(enemy => {
        entities.push({
          id: enemy.id,
          name: enemy.name || 'Unknown',
          type: 'enemy',
          portraitPath: enemy.portraitPath || enemy.portrait,
          themeColor: enemy.themeColor
        });
      });
    }

    // Non-player characters from the scene
    if (state.characters) {
      state.characters.forEach(char => {
        if (!char.isPlayer) {
          entities.push({
            id: char.id,
            name: char.name || 'Unknown',
            type: 'npc',
            portraitPath: char.portraitPath || char.portrait,
            themeColor: char.themeColor
          });
        }
      });
    }

    return entities;
  }, [state.characters, state.enemies]);

  const handleToggleMode = () => {
    setDummyTokenMode(!state.dummyTokenMode);
  };

  const updateAndSync = (newConfig) => {
    setConfig(newConfig);
    updateDummyTokenConfig(newConfig);
  };

  const handleColorChange = (index, color) => {
    const newConfig = { ...config, colors: [...config.colors] };
    newConfig.colors[index] = color;
    updateAndSync(newConfig);
  };

  const handlePriorityChange = (index, priority) => {
    const newConfig = { ...config, priorities: [...config.priorities] };
    newConfig.priorities[index] = parseInt(priority);
    updateAndSync(newConfig);
  };

  const handleToggleEnabled = (index) => {
    const newConfig = { ...config, enabledColors: [...config.enabledColors] };
    newConfig.enabledColors[index] = !newConfig.enabledColors[index];
    updateAndSync(newConfig);
  };

  const handleVisionRadiusChange = (index, radius) => {
    const newConfig = { ...config, visionRadii: [...(config.visionRadii || [15, 15, 15, 15, 15, 15])] };
    newConfig.visionRadii[index] = parseInt(radius);
    updateAndSync(newConfig);
  };

  const handleEntityBinding = (index, entityId) => {
    bindDummyTokenEntity(index, entityId || null);
    const newConfig = { ...config, boundEntities: [...(config.boundEntities || [null, null, null, null, null, null])] };
    newConfig.boundEntities[index] = entityId || null;
    setConfig(newConfig);
  };

  const handlePersistToggle = () => {
    const newConfig = { ...config, persistOnRelease: !config.persistOnRelease };
    updateAndSync(newConfig);
  };

  const handleTimingChange = (field, value) => {
    const newConfig = { ...config, [field]: parseInt(value) };
    updateAndSync(newConfig);
  };

  const handleClearAll = () => {
    clearAllDummyTokens();
  };

  const handleAddPlayerCharacters = () => {
    const playerChars = availableEntities.filter(e => e.type === 'player');
    const newBoundEntities = [...(config.boundEntities || [null, null, null, null, null, null])];
    const newEnabledColors = [...(config.enabledColors || [true, true, true, true, false, false])];

    let slotIdx = 0;
    playerChars.forEach(char => {
      // Find next available slot
      while (slotIdx < config.maxTokens && newBoundEntities[slotIdx] !== null) {
        slotIdx++;
      }
      if (slotIdx < config.maxTokens) {
        newBoundEntities[slotIdx] = char.id;
        newEnabledColors[slotIdx] = true;
        slotIdx++;
      }
    });

    const newConfig = { ...config, boundEntities: newBoundEntities, enabledColors: newEnabledColors };
    updateAndSync(newConfig);
  };

  const handleAddAllCreatures = () => {
    const newBoundEntities = [...(config.boundEntities || [null, null, null, null, null, null])];
    const newEnabledColors = [...(config.enabledColors || [true, true, true, true, false, false])];

    let slotIdx = 0;
    availableEntities.forEach(entity => {
      while (slotIdx < config.maxTokens && newBoundEntities[slotIdx] !== null) {
        slotIdx++;
      }
      if (slotIdx < config.maxTokens) {
        newBoundEntities[slotIdx] = entity.id;
        newEnabledColors[slotIdx] = true;
        slotIdx++;
      }
    });

    const newConfig = { ...config, boundEntities: newBoundEntities, enabledColors: newEnabledColors };
    updateAndSync(newConfig);
  };

  const handleClearBindings = () => {
    const newConfig = { ...config, boundEntities: [null, null, null, null, null, null] };
    updateAndSync(newConfig);
  };

  const getBoundEntityName = (entityId) => {
    if (!entityId) return null;
    const entity = availableEntities.find(e => e.id === entityId);
    return entity ? entity.name : 'Unknown';
  };

  const getBoundEntityPortrait = (entityId) => {
    if (!entityId) return null;
    const entity = availableEntities.find(e => e.id === entityId);
    return entity?.portraitPath || null;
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
        <p>Tokens {config.persistOnRelease ? 'persist until manually removed' : 'deactivate when released'}.</p>
      </div>

      {/* Quick Actions */}
      <div className="config-actions">
        <button className="action-btn populate-btn" onClick={handleAddPlayerCharacters} title="Auto-bind player characters to token slots">
          👥 Add Player Characters
        </button>
        <button className="action-btn populate-btn" onClick={handleAddAllCreatures} title="Auto-bind all creatures on the map to token slots">
          🎭 Add All Creatures
        </button>
        <button className="action-btn clear-btn" onClick={handleClearAll} title="Remove all active dummy tokens from the map">
          🗑️ Clear All Tokens
        </button>
        <button className="action-btn clear-bindings-btn" onClick={handleClearBindings} title="Remove all character bindings">
          🔗 Clear Bindings
        </button>
      </div>

      {/* Settings */}
      <div className="config-settings">
        <div className="setting-row">
          <label>
            <input
              type="checkbox"
              checked={config.persistOnRelease}
              onChange={handlePersistToggle}
            />
            Persist on Release
          </label>
          <span className="setting-hint">Tokens stay after touch/click release</span>
        </div>

        <div className="setting-row">
          <button
            className="timing-toggle"
            onClick={() => setShowTimingControls(!showTimingControls)}
          >
            ⚙️ Timing Controls {showTimingControls ? '▲' : '▼'}
          </button>
        </div>

        {showTimingControls && (
          <div className="timing-controls">
            <div className="timing-row">
              <label>Activation Delay</label>
              <input
                type="range" min="0" max="3000" step="100"
                value={config.activationDelay || 0}
                onChange={(e) => handleTimingChange('activationDelay', e.target.value)}
              />
              <span className="timing-value">{config.activationDelay || 0}ms</span>
            </div>
            <div className="timing-row">
              <label>Activation Duration</label>
              <input
                type="range" min="100" max="3000" step="100"
                value={config.activationDuration || 500}
                onChange={(e) => handleTimingChange('activationDuration', e.target.value)}
              />
              <span className="timing-value">{config.activationDuration || 500}ms</span>
            </div>
            <div className="timing-row">
              <label>Deactivation Delay</label>
              <input
                type="range" min="0" max="5000" step="100"
                value={config.deactivationDelay || 1500}
                onChange={(e) => handleTimingChange('deactivationDelay', e.target.value)}
              />
              <span className="timing-value">{config.deactivationDelay || 1500}ms</span>
            </div>
            <div className="timing-row">
              <label>Deactivation Duration</label>
              <input
                type="range" min="100" max="3000" step="100"
                value={config.deactivationDuration || 500}
                onChange={(e) => handleTimingChange('deactivationDuration', e.target.value)}
              />
              <span className="timing-value">{config.deactivationDuration || 500}ms</span>
            </div>
          </div>
        )}
      </div>

      {/* Token Slot Configuration */}
      <div className="token-list">
        <h4>Token Slots</h4>
        {config.colors && config.colors.map((color, index) => {
          const boundEntityId = config.boundEntities?.[index] || null;
          const boundName = getBoundEntityName(boundEntityId);
          const boundPortrait = getBoundEntityPortrait(boundEntityId);

          return (
            <div key={index} className={`token-config-row ${!config.enabledColors[index] ? 'disabled' : ''}`}>
              <input
                type="checkbox"
                checked={config.enabledColors[index]}
                onChange={() => handleToggleEnabled(index)}
                title="Enable/disable this token slot"
              />

              {/* Color swatch and portrait */}
              <div className="token-visual">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => handleColorChange(index, e.target.value)}
                  disabled={!config.enabledColors[index]}
                  title="Token color"
                />
                {boundPortrait && (
                  <img
                    src={boundPortrait}
                    alt={boundName}
                    className="bound-entity-portrait"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>

              {/* Entity binding dropdown */}
              <select
                className="entity-select"
                value={boundEntityId || ''}
                onChange={(e) => handleEntityBinding(index, e.target.value)}
                disabled={!config.enabledColors[index]}
                title="Bind a character/creature to this token slot"
              >
                <option value="">— No Binding —</option>
                {availableEntities.length > 0 && (
                  <>
                    <optgroup label="Player Characters">
                      {availableEntities.filter(e => e.type === 'player').map(entity => (
                        <option key={entity.id} value={entity.id}>{entity.name}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Enemies">
                      {availableEntities.filter(e => e.type === 'enemy').map(entity => (
                        <option key={entity.id} value={entity.id}>{entity.name}</option>
                      ))}
                    </optgroup>
                    {availableEntities.filter(e => e.type === 'npc').length > 0 && (
                      <optgroup label="NPCs">
                        {availableEntities.filter(e => e.type === 'npc').map(entity => (
                          <option key={entity.id} value={entity.id}>{entity.name}</option>
                        ))}
                      </optgroup>
                    )}
                  </>
                )}
              </select>

              {/* Vision radius slider */}
              <div className="vision-control">
                <label>👁 {config.visionRadii?.[index] || 15}</label>
                <input
                  type="range"
                  min="1" max="30"
                  value={config.visionRadii?.[index] || 15}
                  onChange={(e) => handleVisionRadiusChange(index, e.target.value)}
                  disabled={!config.enabledColors[index]}
                  className="vision-slider"
                  title="Vision radius (grid units)"
                />
              </div>

              <span className="token-label">
                {boundName ? boundName : `Token ${index + 1}`}
              </span>
            </div>
          );
        })}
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