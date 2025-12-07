import React, { useState, useMemo, useEffect } from 'react';
import FloatingFilterWindow from '../../shared/FloatingFilterWindow';
import { FilterSection, FilterCheckboxGroup, FilterRadioGroup, FilterRangeInput } from '../../shared/filters';
import { 
  getDefaultItemFilters, 
  applyItemFilters, 
  getItemFilterOptions,
  RARITY_NAMES 
} from '../../../utils/itemFilterLogic';
import { getActiveFilterCount } from '../../../utils/compendiumFilterUtils';
import '../BestiaryFilterPanel.css';

const ItemFilterPanel = ({ filters, setFilters, items, onClose, isOpen }) => {
  // Local state for temporary filters (Apply/Cancel pattern)
  const [tempFilters, setTempFilters] = useState(filters);
  const [sourceNames, setSourceNames] = useState({});

  // Load source names from sources.json on mount
  useEffect(() => {
    fetch('/assets/compendium/sources.json')
      .then(res => {
        if (!res.ok) throw new Error('Sources file not found');
        return res.json();
      })
      .then(data => {
        // Create comprehensive source name mapping since sources.json only has codes
        const names = {
          // Core Books
          'PHB': 'Player\'s Handbook',
          'DMG': 'Dungeon Master\'s Guide',
          'XPHB': 'Eberron: Rising from the Last War',
          'MM': 'Monster Manual',
          
          // Major Supplements
          'TCE': 'Tasha\'s Cauldron of Everything',
          'XGE': 'Xanathar\'s Guide to Everything',
          'SCAG': 'Sword Coast Adventurer\'s Guide',
          
          // Critical Role & Acquisitions Incorporated
          'AI': 'Acquisitions Incorporated',
          'CRCotN': 'Critical Role: Call of the Netherdeep',
          'PaBTSO': 'Phandelver\'s Below: The Missing Appendix',
          'EGW': 'Explorer\'s Guide to Wildemount',
          
          // Adventure Modules
          'CoS': 'Curse of Strahd',
          'SKT': 'Storm King\'s Thunder',
          'LMoP': 'Lost Mine of Phandelver',
          'OotA': 'Out of the Abyss',
          'CoA': 'Princes of the Apocalypse',
          'HotDQ': 'Hoard of the Dragon Queen',
          'RoT': 'Rise of Tiamat',
          'PotA': 'Princes of the Apocalypse',
          'TTP': 'Tales from the Yawning Portal',
          'ToA': 'Tomb of Annihilation',
          'WDH': 'Waterdeep: Dragon Heist',
          'WDMM': 'Waterdeep: Dungeon of the Mad Mage',
          'WBtW': 'Waterdeep: Dragon Heist',
          'DitLCoT': 'Dungeon of the Mad Mage',
          'VEoR': 'Vecna: Eve of Ruin',
          'IDRotF': 'Icewind Dale: Rime of the Frostmaiden',
          
          // Setting Books
          'GGR': 'Guildmasters\' Guide to Ravnica',
          'ERLW': 'Explorer\'s Guide to Wildemount',
          'VRGR': 'Van Richten\'s Guide to Ravenloft',
          'MTF': 'Mythic Odysseys of Theros',
          'SDW': 'Strixhaven: A Curriculum of Chaos',
          'SatO': 'Saltmarsh',
          'FTD': 'Fizban\'s Treasury of Dragons',
          'BGG': 'Bigby Presents: Glory of the Giants',
          'EET': 'Eberron: Exploring Eberron',
          
          // Recent Releases
          'BMT': 'Book of Many Things',
          'CM': 'Candlekeep Mysteries',
          'DSotDQ': 'Descent into the Lost Caverns of the Underdark',
          'HftT': 'The Hand of Vecna',
          'HotB': 'Hunt for the Thessalhydra',
          'JttRC': 'Journeys through the Radiant Citadel',
          'LLK': 'Locathah Rising',
          'QftIS': 'Quests from the Infinite Stairway',
          'TDCSR': 'The Dragon Citadel: Shadow over Rathmore',
          'UtHftLH': 'Under the Dark Moon',
          'VGM': 'Volo\'s Guide to Monsters',
          'WttHC': 'Waterdeep: The Heist',
          'RoTOS': 'Rise of Tiamat: One Shot',
          'RMBRE': 'Radiant Citadel Revisited',
          'OGA': 'One Grump Above',
          'AAG': 'Acquisitions Incorporated: Book of',
          'AitFR-AVT': 'Aurora\'s Whole Realms: Vanrakard',
          'AitFR-THP': 'Aurora\'s Whole Realms: The Pirate\'s',
          
          // Special & UA
          'EEPC': 'Elemental Evil Player\'s Companion',
          'VGTM': 'Volo\'s Guide to Monsters',
          'XDMG': 'Xanathar\'s Guide to Everything (DMG)',
          'XMM': 'Xanathar\'s Guide to Everything (Monsters)',
          'XMtS': 'Xanathar\'s Guide to Everything (Spells)',
          'SCC': 'Strixhaven: Curriculum of Chaos',
          'MOT': 'Mordenkainen\'s Tome of Foes',
          'MPMM': 'Mordenkainen Presents: Monsters of the Multiverse',
          
          // Legacy & Campaign Settings
          'IMR': 'Infernal Machine Rebuild',
          'BGDIA': 'Baldur\'s Gate: Descent into Avernus',
          'DC': 'Divine Contention',
          'GoS': 'Ghosts of Saltmarsh',
          
          // Unearthed Arcana & Playtest
          'UATheMysticClass': 'Unearthed Arcana: The Mystic Class',
          
          // Campaign Chains
          'ALCurseOfStrahd': 'Adventurers League: Curse of Strahd',
          'ALElementalEvil': 'Adventurers League: Elemental Evil',
          'ALRageOfDemons': 'Adventurers League: Rage of Demons',
          
          // Misc & One-Shots
          'NRH-AT': 'Netheril: Apprentice\'s Tale',
          'NRH-TLT': 'Netheril: The Lost Tales',
          'TftYP': 'Tales from the Yawning Portal',
          'PSA': 'Plane Shift: Amonkhet',
          'PSK': 'Plane Shift: Kaladesh',
          'PSX': 'Plane Shift: Innistrad',
          'PSD': 'Plane Shift: Zendikar',
          'PSZ': 'Plane Shift: Ixalan',
          'PSI': 'Plane Shift: Ixalan',
          'LR': 'Plane Shift: Zendikar',
          'AWM': 'Adventure with Muk',
          'LoX': 'Lost Odyssey',
          'MCV2DC': 'Monster Card Variant: Deck',
          'BAM': 'Bigby\'s Hand',
          'AZfyT': 'A-Z Fantasy Tales',
          'HAT-LMI': 'Hearth & Home: Little Magic Items',
          'KftGV': 'Kingdoms from the Gray Vale',
          'XMM': 'Extraordinary Magic Monsters'
        };
        
        // Use the mapped names, fallback to code if not found
        setSourceNames(names);
      })
      .catch(err => {
        console.warn('Sources file not available, using source codes as display names');
        // Still provide fallback names even if fetch fails
        setSourceNames({
          'AI': 'Acquisitions Incorporated',
          'PHB': 'Player\'s Handbook',
          'DMG': 'Dungeon Master\'s Guide',
          'XPHB': 'Eberron: Rising from the Last War'
        });
      });
  }, []);

  // Extract filter options from item data
  const filterOptions = useMemo(() => getItemFilterOptions(items), [items]);

  // Calculate filtered count in real-time
  const filteredCount = useMemo(() => {
    return applyItemFilters(items, tempFilters).length;
  }, [items, tempFilters]);

  const handleApply = () => {
    setFilters(tempFilters);
    onClose();
  };

  const handleCancel = () => {
    setTempFilters(filters);
    onClose();
  };

  const handleReset = () => {
    // Reset to default filters
    const defaultFilters = getDefaultItemFilters();
    setTempFilters(defaultFilters);
    
    // Clear any persisted filter state in localStorage
    try {
      localStorage.removeItem('itemFilters');
    } catch (error) {
      console.error('Failed to clear saved filters:', error);
    }
  };

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    sources: true,
    rarities: true,
    attunement: false,
    categories: false,
    weaponTypes: false,
    armorTypes: false,
    weight: false,
    value: false,
    properties: false
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Source handlers
  const handleSourceToggle = (sourceCode) => {
    setTempFilters(prev => ({
      ...prev,
      sources: prev.sources.includes(sourceCode)
        ? prev.sources.filter(s => s !== sourceCode)
        : [...prev.sources, sourceCode]
    }));
  };

  const handleSourceCheckAll = () => {
    setTempFilters(prev => ({
      ...prev,
      sources: filterOptions.sources.map(s => s.value)
    }));
  };

  const handleSourceUncheckAll = () => {
    setTempFilters(prev => ({ ...prev, sources: [] }));
  };

  // Rarity handlers
  const handleRarityToggle = (rarity) => {
    setTempFilters(prev => ({
      ...prev,
      rarities: prev.rarities.includes(rarity)
        ? prev.rarities.filter(r => r !== rarity)
        : [...prev.rarities, rarity]
    }));
  };

  // Category handlers
  const handleCategoryToggle = (category) => {
    setTempFilters(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }));
  };

  // Weapon type handlers
  const handleWeaponTypeToggle = (type) => {
    setTempFilters(prev => ({
      ...prev,
      weaponTypes: prev.weaponTypes.includes(type)
        ? prev.weaponTypes.filter(t => t !== type)
        : [...prev.weaponTypes, type]
    }));
  };

  // Armor type handlers
  const handleArmorTypeToggle = (type) => {
    setTempFilters(prev => ({
      ...prev,
      armorTypes: prev.armorTypes.includes(type)
        ? prev.armorTypes.filter(t => t !== type)
        : [...prev.armorTypes, type]
    }));
  };

  // Property handlers
  const handlePropertyToggle = (property) => {
    setTempFilters(prev => ({
      ...prev,
      properties: {
        ...prev.properties,
        [property]: !prev.properties[property]
      }
    }));
  };

  return (
    <FloatingFilterWindow
      title="Filter Items"
      category="items"
      isOpen={isOpen}
      onClose={onClose}
      onApply={handleApply}
      onReset={handleReset}
      liveCount={filteredCount}
      totalCount={items.length}
      storageKey="itemFilter"
    >
      {/* Sourcebooks Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('sources')}
        >
          <span className="filter-section-title">
            {expandedSections.sources ? '▼' : '▶'} Sourcebooks
          </span>
          {tempFilters.sources.length > 0 && (
            <span className="filter-active-badge">{tempFilters.sources.length}</span>
          )}
        </div>
        {expandedSections.sources && (
          <div className="filter-section-content">
            <div className="filter-action-buttons">
              <button className="filter-action-btn" onClick={handleSourceCheckAll}>
                Check All
              </button>
              <button className="filter-action-btn" onClick={handleSourceUncheckAll}>
                Uncheck All
              </button>
            </div>
            <div className="filter-checkbox-group">
              {filterOptions.sources.map(source => (
                <label key={source.value} className="filter-checkbox-item" htmlFor={`source-${source.value}`}>
                  <input
                    id={`source-${source.value}`}
                    type="checkbox"
                    checked={tempFilters.sources.includes(source.value)}
                    onChange={() => handleSourceToggle(source.value)}
                  />
                  <span className="filter-checkbox-label">
                    {sourceNames[source.value] || source.label} ({source.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rarity Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('rarities')}
        >
          <span className="filter-section-title">
            {expandedSections.rarities ? '▼' : '▶'} Rarity
          </span>
          {tempFilters.rarities.length > 0 && (
            <span className="filter-active-badge">{tempFilters.rarities.length}</span>
          )}
        </div>
        {expandedSections.rarities && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.rarities.map(rarity => (
                <label key={rarity.value} className="filter-checkbox-item" htmlFor={`rarity-${rarity.value}`}>
                  <input
                    id={`rarity-${rarity.value}`}
                    type="checkbox"
                    checked={tempFilters.rarities.includes(rarity.value)}
                    onChange={() => handleRarityToggle(rarity.value)}
                  />
                  <span className="filter-checkbox-label">
                    {rarity.label} ({rarity.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Attunement Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('attunement')}
        >
          <span className="filter-section-title">
            {expandedSections.attunement ? '▼' : '▶'} Attunement
          </span>
          {tempFilters.attunement !== 'any' && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.attunement && (
          <div className="filter-section-content">
            <div className="filter-radio-group">
              {[
                { value: 'any', label: 'Any' },
                { value: 'required', label: 'Requires Attunement' },
                { value: 'none', label: 'No Attunement Required' }
              ].map(option => (
                <label key={option.value} className="filter-radio-item" htmlFor={`attunement-${option.value}`}>
                  <input
                    id={`attunement-${option.value}`}
                    type="radio"
                    name="attunement"
                    checked={tempFilters.attunement === option.value}
                    onChange={() => setTempFilters(prev => ({ ...prev, attunement: option.value }))}
                  />
                  <span className="filter-radio-label">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Category/Type Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('categories')}
        >
          <span className="filter-section-title">
            {expandedSections.categories ? '▼' : '▶'} Category/Type
          </span>
          {tempFilters.categories.length > 0 && (
            <span className="filter-active-badge">{tempFilters.categories.length}</span>
          )}
        </div>
        {expandedSections.categories && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              {filterOptions.categories.map(category => (
                <label key={category.value} className="filter-checkbox-item" htmlFor={`category-${category.value}`}>
                  <input
                    id={`category-${category.value}`}
                    type="checkbox"
                    checked={tempFilters.categories.includes(category.value)}
                    onChange={() => handleCategoryToggle(category.value)}
                  />
                  <span className="filter-checkbox-label">
                    {category.label} ({category.count})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Weapon Type Filter */}
      {filterOptions.weaponTypes.length > 0 && (
        <div className="filter-section">
          <div 
            className="filter-section-header"
            onClick={() => toggleSection('weaponTypes')}
          >
            <span className="filter-section-title">
              {expandedSections.weaponTypes ? '▼' : '▶'} Weapon Type
            </span>
            {tempFilters.weaponTypes.length > 0 && (
              <span className="filter-active-badge">{tempFilters.weaponTypes.length}</span>
            )}
          </div>
          {expandedSections.weaponTypes && (
            <div className="filter-section-content">
              <div className="filter-checkbox-group">
                {filterOptions.weaponTypes.map(type => (
                  <label key={type.value} className="filter-checkbox-item" htmlFor={`weapon-${type.value}`}>
                    <input
                      id={`weapon-${type.value}`}
                      type="checkbox"
                      checked={tempFilters.weaponTypes.includes(type.value)}
                      onChange={() => handleWeaponTypeToggle(type.value)}
                    />
                    <span className="filter-checkbox-label">
                      {type.label} ({type.count})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Armor Type Filter */}
      {filterOptions.armorTypes.length > 0 && (
        <div className="filter-section">
          <div 
            className="filter-section-header"
            onClick={() => toggleSection('armorTypes')}
          >
            <span className="filter-section-title">
              {expandedSections.armorTypes ? '▼' : '▶'} Armor Type
            </span>
            {tempFilters.armorTypes.length > 0 && (
              <span className="filter-active-badge">{tempFilters.armorTypes.length}</span>
            )}
          </div>
          {expandedSections.armorTypes && (
            <div className="filter-section-content">
              <div className="filter-checkbox-group">
                {filterOptions.armorTypes.map(type => (
                  <label key={type.value} className="filter-checkbox-item" htmlFor={`armor-${type.value}`}>
                    <input
                      id={`armor-${type.value}`}
                      type="checkbox"
                      checked={tempFilters.armorTypes.includes(type.value)}
                      onChange={() => handleArmorTypeToggle(type.value)}
                    />
                    <span className="filter-checkbox-label">
                      {type.label} ({type.count})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Weight Range Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('weight')}
        >
          <span className="filter-section-title">
            {expandedSections.weight ? '▼' : '▶'} Weight (lbs)
          </span>
          {(tempFilters.weightRange.min !== null || tempFilters.weightRange.max !== null) && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.weight && (
          <div className="filter-section-content">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="number"
                placeholder="Min"
                value={tempFilters.weightRange.min ?? ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  weightRange: { ...prev.weightRange, min: e.target.value ? parseFloat(e.target.value) : null }
                }))}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(218, 165, 32, 0.3)',
                  borderRadius: '4px',
                  color: 'rgba(218, 165, 32, 0.9)',
                  fontSize: '12px'
                }}
              />
              <span style={{ color: 'rgba(218, 165, 32, 0.7)' }}>to</span>
              <input
                type="number"
                placeholder="Max"
                value={tempFilters.weightRange.max ?? ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  weightRange: { ...prev.weightRange, max: e.target.value ? parseFloat(e.target.value) : null }
                }))}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(218, 165, 32, 0.3)',
                  borderRadius: '4px',
                  color: 'rgba(218, 165, 32, 0.9)',
                  fontSize: '12px'
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Value Range Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('value')}
        >
          <span className="filter-section-title">
            {expandedSections.value ? '▼' : '▶'} Value (cp)
          </span>
          {(tempFilters.valueRange.min !== null || tempFilters.valueRange.max !== null) && (
            <span className="filter-active-badge">✓</span>
          )}
        </div>
        {expandedSections.value && (
          <div className="filter-section-content">
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="number"
                placeholder="Min"
                value={tempFilters.valueRange.min ?? ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  valueRange: { ...prev.valueRange, min: e.target.value ? parseFloat(e.target.value) : null }
                }))}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(218, 165, 32, 0.3)',
                  borderRadius: '4px',
                  color: 'rgba(218, 165, 32, 0.9)',
                  fontSize: '12px'
                }}
              />
              <span style={{ color: 'rgba(218, 165, 32, 0.7)' }}>to</span>
              <input
                type="number"
                placeholder="Max"
                value={tempFilters.valueRange.max ?? ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  valueRange: { ...prev.valueRange, max: e.target.value ? parseFloat(e.target.value) : null }
                }))}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid rgba(218, 165, 32, 0.3)',
                  borderRadius: '4px',
                  color: 'rgba(218, 165, 32, 0.9)',
                  fontSize: '12px'
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Properties Filter */}
      <div className="filter-section">
        <div 
          className="filter-section-header"
          onClick={() => toggleSection('properties')}
        >
          <span className="filter-section-title">
            {expandedSections.properties ? '▼' : '▶'} Properties
          </span>
          {Object.values(tempFilters.properties).some(v => v === true) && (
            <span className="filter-active-badge">
              {Object.values(tempFilters.properties).filter(v => v === true).length}
            </span>
          )}
        </div>
        {expandedSections.properties && (
          <div className="filter-section-content">
            <div className="filter-checkbox-group">
              <label className="filter-checkbox-item" htmlFor="property-magical">
                <input
                  id="property-magical"
                  type="checkbox"
                  checked={tempFilters.properties.magical}
                  onChange={() => handlePropertyToggle('magical')}
                />
                <span className="filter-checkbox-label">Magical</span>
              </label>
              <label className="filter-checkbox-item" htmlFor="property-cursed">
                <input
                  id="property-cursed"
                  type="checkbox"
                  checked={tempFilters.properties.cursed}
                  onChange={() => handlePropertyToggle('cursed')}
                />
                <span className="filter-checkbox-label">Cursed</span>
              </label>
              <label className="filter-checkbox-item" htmlFor="property-sentient">
                <input
                  id="property-sentient"
                  type="checkbox"
                  checked={tempFilters.properties.sentient}
                  onChange={() => handlePropertyToggle('sentient')}
                />
                <span className="filter-checkbox-label">Sentient</span>
              </label>
              <label className="filter-checkbox-item" htmlFor="property-consumable">
                <input
                  id="property-consumable"
                  type="checkbox"
                  checked={tempFilters.properties.consumable}
                  onChange={() => handlePropertyToggle('consumable')}
                />
                <span className="filter-checkbox-label">Consumable</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </FloatingFilterWindow>
  );
};

export default ItemFilterPanel;
