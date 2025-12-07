import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import CharacterSheetWindow from './CharacterSheetWindow';
import { parse5eToolsMonster, createEntityInstance } from '../../utils/monsterDataParser';
import './CharacterSheetViewer.css';

/**
 * CharacterSheetViewer - Container for all open character sheets
 * Now supports both legacy simple entities AND new 5etools format
 */
const CharacterSheetViewer = () => {
  const { state, dispatch } = useGame();
  
  // Render all open character sheet windows
  const renderSheets = () => {
    const sheets = [];
    
    state.characterSheets.forEach((sheetState, instanceId) => {
      const instance = state.entityInstances.get(instanceId);
      
      if (!instance) {
        console.warn(`[CharacterSheetViewer] No instance found for ${instanceId}, skipping`);
        return;
      }
      
      sheets.push(
        <CharacterSheetWindow
          key={instanceId}
          instanceId={instanceId}
          templateId={instance.templateId}
        />
      );
    });
    
    return sheets;
  };
  
  return (
    <>
      {renderSheets()}
    </>
  );
};

/**
 * Legacy CharacterSheetViewerModal - For backward compatibility
 * This is the old modal-style viewer that works with simple entity objects
 */
export const CharacterSheetViewerModal = ({ entity, onClose }) => {
  const [activeTab, setActiveTab] = useState('stats');

  if (!entity) return null;

  const renderStatsTab = () => (
    <div className="character-stats-grid">
      <div className="stat-block">
        <div className="stat-label">Armor Class</div>
        <div className="stat-value">{entity.ac || 10}</div>
      </div>
      <div className="stat-block">
        <div className="stat-label">Hit Points</div>
        <div className="stat-value">{entity.hp || 0} / {entity.maxHp || 0}</div>
      </div>
      <div className="stat-block">
        <div className="stat-label">Speed</div>
        <div className="stat-value">{entity.speed || 30} ft.</div>
      </div>
      
      <div className="ability-scores">
        <div className="ability">
          <div className="ability-name">STR</div>
          <div className="ability-score">{entity.str || 10}</div>
          <div className="ability-modifier">{Math.floor(((entity.str || 10) - 10) / 2)}</div>
        </div>
        <div className="ability">
          <div className="ability-name">DEX</div>
          <div className="ability-score">{entity.dex || 10}</div>
          <div className="ability-modifier">{Math.floor(((entity.dex || 10) - 10) / 2)}</div>
        </div>
        <div className="ability">
          <div className="ability-name">CON</div>
          <div className="ability-score">{entity.con || 10}</div>
          <div className="ability-modifier">{Math.floor(((entity.con || 10) - 10) / 2)}</div>
        </div>
        <div className="ability">
          <div className="ability-name">INT</div>
          <div className="ability-score">{entity.int || 10}</div>
          <div className="ability-modifier">{Math.floor(((entity.int || 10) - 10) / 2)}</div>
        </div>
        <div className="ability">
          <div className="ability-name">WIS</div>
          <div className="ability-score">{entity.wis || 10}</div>
          <div className="ability-modifier">{Math.floor(((entity.wis || 10) - 10) / 2)}</div>
        </div>
        <div className="ability">
          <div className="ability-name">CHA</div>
          <div className="ability-score">{entity.cha || 10}</div>
          <div className="ability-modifier">{Math.floor(((entity.cha || 10) - 10) / 2)}</div>
        </div>
      </div>

      <div className="dnd-divider"></div>

      {entity.savingThrows && (
        <div className="stat-section">
          <div className="section-title">Saving Throws</div>
          <div className="section-content">{entity.savingThrows}</div>
        </div>
      )}

      {entity.skills && (
        <div className="stat-section">
          <div className="section-title">Skills</div>
          <div className="section-content">{entity.skills}</div>
        </div>
      )}

      {entity.senses && (
        <div className="stat-section">
          <div className="section-title">Senses</div>
          <div className="section-content">{entity.senses}</div>
        </div>
      )}

      {entity.languages && (
        <div className="stat-section">
          <div className="section-title">Languages</div>
          <div className="section-content">{entity.languages}</div>
        </div>
      )}

      {entity.challengeRating && (
        <div className="stat-section">
          <div className="section-title">Challenge Rating</div>
          <div className="section-content">{entity.challengeRating}</div>
        </div>
      )}
    </div>
  );

  const renderAbilitiesTab = () => (
    <div className="abilities-list">
      {entity.traits && entity.traits.length > 0 && (
        <div className="ability-section">
          <h4 className="dnd-fantasy-header">Traits</h4>
          {entity.traits.map((trait, idx) => (
            <div key={idx} className="ability-item">
              <div className="ability-name">{trait.name}</div>
              <div className="ability-description">{trait.description}</div>
            </div>
          ))}
        </div>
      )}

      {entity.actions && entity.actions.length > 0 && (
        <div className="ability-section">
          <h4 className="dnd-fantasy-header">Actions</h4>
          {entity.actions.map((action, idx) => (
            <div key={idx} className="ability-item">
              <div className="ability-name">{action.name}</div>
              <div className="ability-description">{action.description}</div>
            </div>
          ))}
        </div>
      )}

      {entity.reactions && entity.reactions.length > 0 && (
        <div className="ability-section">
          <h4 className="dnd-fantasy-header">Reactions</h4>
          {entity.reactions.map((reaction, idx) => (
            <div key={idx} className="ability-item">
              <div className="ability-name">{reaction.name}</div>
              <div className="ability-description">{reaction.description}</div>
            </div>
          ))}
        </div>
      )}

      {entity.legendaryActions && entity.legendaryActions.length > 0 && (
        <div className="ability-section">
          <h4 className="dnd-fantasy-header">Legendary Actions</h4>
          {entity.legendaryActions.map((action, idx) => (
            <div key={idx} className="ability-item">
              <div className="ability-name">{action.name}</div>
              <div className="ability-description">{action.description}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderBiographyTab = () => (
    <div className="biography-content">
      {entity.description && (
        <div className="bio-section">
          <p>{entity.description}</p>
        </div>
      )}
      {entity.lore && (
        <div className="bio-section">
          <h4 className="dnd-fantasy-header">Lore</h4>
          <p>{entity.lore}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="character-sheet-overlay" onClick={onClose}>
      <div className="character-sheet-modal fablecraft-glass-elevated" onClick={(e) => e.stopPropagation()}>
        <div className="character-sheet-header">
          <div className="character-portrait">
            {entity.portraitPath && <img src={entity.portraitPath} alt={entity.name} />}
          </div>
          <div className="character-info">
            <h2 className="dnd-fantasy-header character-name">{entity.name || entity.role}</h2>
            <div className="character-subtitle fablecraft-text-secondary">
              {entity.type && <span>{entity.type}</span>}
              {entity.size && <span> • {entity.size}</span>}
              {entity.alignment && <span> • {entity.alignment}</span>}
            </div>
          </div>
          <button className="close-button fablecraft-button" onClick={onClose}>✕</button>
        </div>

        <div className="character-sheet-tabs">
          <button 
            className={`sheet-tab ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            Statistics
          </button>
          <button 
            className={`sheet-tab ${activeTab === 'abilities' ? 'active' : ''}`}
            onClick={() => setActiveTab('abilities')}
          >
            Abilities
          </button>
          <button 
            className={`sheet-tab ${activeTab === 'biography' ? 'active' : ''}`}
            onClick={() => setActiveTab('biography')}
          >
            Biography
          </button>
        </div>

        <div className="character-sheet-content fablecraft-scrollbar">
          {activeTab === 'stats' && renderStatsTab()}
          {activeTab === 'abilities' && renderAbilitiesTab()}
          {activeTab === 'biography' && renderBiographyTab()}
        </div>
      </div>
    </div>
  );
};

export default CharacterSheetViewer;