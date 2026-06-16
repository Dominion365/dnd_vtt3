import React from 'react';
import './MenuTabs.css';

const MenuTabs = ({ activeTab, setActiveTab, availableTabs }) => {
  const getTabIcon = (tabId) => {
    const icons = {
      game: '🎮',
      display: '⚙️',
      audio: '🎵',
      gameplay: '🎯',
      input: '✋',
      characters: '👥'
    };
    return icons[tabId] || '📋';
  };

  return (
    <div className="menu-tabs-container">
      <div className="menu-tabs">
        {availableTabs.map(tab => (
          <button
            key={tab.id}
            className={`menu-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            title={tab.tooltip}
            data-tab-id={tab.id}
          >
            <span className="tab-icon">{getTabIcon(tab.id)}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default MenuTabs;
