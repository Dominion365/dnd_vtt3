import React, { useState, useEffect } from 'react';
import SpellsView from './compendium/SpellsView';
import ClassesView from './compendium/ClassesView';
import RacesView from './compendium/RacesView';
import ItemsView from './compendium/ItemsView';
import BackgroundsView from './compendium/BackgroundsView';
import FeatsView from './compendium/FeatsView';
import AdventureView from './compendium/AdventureView';
import HandoutsView from './compendium/HandoutsView';
import CompendiumItemWindow from '../Compendium/CompendiumItemWindow';
import './CompendiumPanel.css';

const CompendiumPanel = () => {
  // Load the saved active tab from localStorage, or default to 'spells'
  const getInitialActiveTab = () => {
    try {
      const savedTab = localStorage.getItem('compendiumActiveTab');
      return savedTab || 'spells';
    } catch (error) {
      console.error('Failed to load saved compendium tab:', error);
      return 'spells';
    }
  };

  const [activeTab, setActiveTab] = useState(getInitialActiveTab());
  const [pinnedWindows, setPinnedWindows] = useState([]);

  // State for managing dynamic keys to force remounting
  const [spellsKey, setSpellsKey] = useState(0);
  const [classesKey, setClassesKey] = useState(0);
  const [racesKey, setRacesKey] = useState(0);
  const [itemsKey, setItemsKey] = useState(0);
  const [backgroundsKey, setBackgroundsKey] = useState(0);
  const [featsKey, setFeatsKey] = useState(0);
  const [adventureKey, setAdventureKey] = useState(0);
  const [handoutsKey, setHandoutsKey] = useState(0);

  // Save active tab to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('compendiumActiveTab', activeTab);
    } catch (error) {
      console.error('Failed to save compendium tab:', error);
    }
  }, [activeTab]);

  // Force remount when compendium tab becomes active
  useEffect(() => {
    const keyMap = {
      spells: setSpellsKey,
      classes: setClassesKey,
      races: setRacesKey,
      items: setItemsKey,
      backgrounds: setBackgroundsKey,
      feats: setFeatsKey,
      adventure: setAdventureKey,
      handouts: setHandoutsKey
    };

    const setKey = keyMap[activeTab];
    if (setKey) {
      setKey(prev => prev + 1);
    }
  }, [activeTab]);

  const handlePinWindow = (item, category, isPinned) => {
    if (isPinned) {
      // Add to pinned windows
      setPinnedWindows(prev => [...prev, { item, category, id: `${category}-${item.name}` }]);
    } else {
      // Remove from pinned windows
      setPinnedWindows(prev => prev.filter(w => w.id !== `${category}-${item.name}`));
    }
  };

  const handleClosePinnedWindow = (windowId) => {
    setPinnedWindows(prev => prev.filter(w => w.id !== windowId));
  };

  const tabs = [
    { id: 'spells', label: 'Spells', icon: '✨' },
    { id: 'classes', label: 'Classes', icon: '⚔️' },
    { id: 'races', label: 'Races', icon: '👤' },
    { id: 'items', label: 'Items', icon: '🎒' },
    { id: 'backgrounds', label: 'Backgrounds', icon: '📜' },
    { id: 'feats', label: 'Feats', icon: '🌟' },
    { id: 'adventure', label: 'Adventure', icon: '🗺️' },
    { id: 'handouts', label: 'Handouts', icon: '📷' }
  ];

  return (
    <div className="compendium-panel">
      {/* Tab Navigation */}
      <div className="compendium-tab-bar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`compendium-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            title={tab.label}
          >
            <span className="compendium-tab-icon">{tab.icon}</span>
            <span className="compendium-tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="compendium-tab-content">
        {activeTab === 'spells' && (
          <SpellsView key={`spells-${spellsKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        )}
        {activeTab === 'classes' && (
          <ClassesView key={`classes-${classesKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        )}
        {activeTab === 'races' && (
          <RacesView key={`races-${racesKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        )}
        {activeTab === 'items' && (
          <ItemsView key={`items-${itemsKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        )}
        {activeTab === 'backgrounds' && (
          <BackgroundsView key={`backgrounds-${backgroundsKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        )}
        {activeTab === 'feats' && (
          <FeatsView key={`feats-${featsKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        )}
        <div style={{ display: activeTab === 'adventure' ? 'block' : 'none', height: '100%' }}>
          <AdventureView key={`adventure-${adventureKey}`} onPinWindow={handlePinWindow} pinnedWindows={pinnedWindows} />
        </div>
        {activeTab === 'handouts' && (
          <HandoutsView key={`handouts-${handoutsKey}`} />
        )}
      </div>

      {/* Render pinned windows that persist across tabs */}
      {pinnedWindows.map(({ item, category, id }) => (
        <CompendiumItemWindow
          key={id}
          item={item}
          category={category}
          onClose={() => handleClosePinnedWindow(id)}
          initiallyPinned={true}
          onPinWindow={(isPinned) => handlePinWindow(item, category, isPinned)}
        />
      ))}
    </div>
  );
};

export default CompendiumPanel;