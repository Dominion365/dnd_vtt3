import React, { useState } from 'react';
import './PCSheet.css';

/**
 * PCSheetTabs - Tab navigation for character sheet
 * Phase 5: Details tab (Skills, Saves, Tools, Languages)
 * Phase 7: Inventory tab
 * Phase 9: Spells tab
 * Phase 11: Features tab
 * Phase 13: Biography tab
 */
const PCSheetTabs = ({ activeTab, onTabChange, children, character }) => {
  let tabs = [
    { id: 'details', label: 'Details', icon: '📋' },
    { id: 'inventory', label: 'Inventory', icon: '🎒' },
    { id: 'spells', label: 'Spells', icon: '✨' },
    { id: 'features', label: 'Features', icon: '⚔️' },
    { id: 'biography', label: 'Bio', icon: '📖' }
  ];

  // Filter out spells tab if spellcasting is disabled
  if (character?.settings?.display?.showSpellcasting === false) {
    tabs = tabs.filter(tab => tab.id !== 'spells');
  }

  return (
    <div className={`pc-tabs-container pc-sheet-font-${character.settings?.display?.fontSize || 'medium'}`}>
      <div className="pc-tabs-navigation">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`pc-tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            <span className="pc-tab-icon">{tab.icon}</span>
            <span className="pc-tab-label">{tab.label}</span>
          </button>
        ))}
      </div>
      <div className="pc-tabs-content">
        {children}
      </div>
    </div>
  );
};

export default PCSheetTabs;