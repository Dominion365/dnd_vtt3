import React from 'react';
import './CharacterListItem.css';

/**
 * CharacterListItem - Compact line item that expands to show details (Bestiary-style)
 *
 * Features:
 * - Compact line layout (60px height when collapsed)
 * - Shows name, level, class, race, and background in one line
 * - Hyphen placeholders for missing attributes
 * - Color coding for different attributes
 * - Expandable to show HP, AC, ability scores, and actions
 * - Inter font for consistent typography
 */
const CharacterListItem = ({
  character,
  isExpanded,
  onToggleExpand,
  onViewSheet,
  onExport,
  onDelete
}) => {
  const {
    id,
    name,
    level,
    race,
    class: characterClass,
    background,
    hitPoints,
    armorClass,
    token,
    portrait,
    abilityScores
  } = character;
  
  // Calculate ability modifiers for preview
  const getModifier = (score) => {
    const total = (score?.base || 10) + (score?.bonus || 0);
    return Math.floor((total - 10) / 2);
  };
  
  const formatModifier = (mod) => {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  };
  
  // Helper function to display hyphen for missing values
  const displayValue = (value) => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') return '-'; // Don't render objects as strings
    return value || '-';
  };

  // Helper function to get background name from object or string
  const getBackgroundName = (background) => {
    if (!background) return '';
    if (typeof background === 'string') return background;
    if (typeof background === 'object') {
      return background.name || background.trait || ''; // Try to get a displayable name
    }
    return '';
  };
  
  // Get color coding for different attributes
  const getLevelColor = (level) => {
    if (!level) return 'rgba(255, 255, 255, 0.6)';
    if (level <= 5) return '#4CAF50'; // Green for low levels
    if (level <= 10) return '#2196F3'; // Blue for mid levels
    if (level <= 15) return '#FF9800'; // Orange for high levels
    return '#F44336'; // Red for max levels
  };
  
  const getClassColor = (className) => {
    if (!className) return 'rgba(255, 255, 255, 0.6)';
    const classColors = {
      'Fighter': '#E53935',
      'Wizard': '#1E88E5',
      'Cleric': '#43A047',
      'Rogue': '#8E24AA',
      'Ranger': '#FB8C00',
      'Paladin': '#FFD600',
      'Barbarian': '#D32F2F',
      'Druid': '#00796B',
      'Monk': '#5D4037',
      'Bard': '#F57C00',
      'Sorcerer': '#7B1FA2',
      'Warlock': '#4A148C'
    };
    return classColors[className] || 'rgba(255, 255, 255, 0.6)';
  };
  
  const getRaceColor = (raceName) => {
    if (!raceName) return 'rgba(255, 255, 255, 0.6)';
    const raceColors = {
      'Human': '#78909C',
      'Elf': '#4CAF50',
      'Dwarf': '#795548',
      'Halfling': '#8BC34A',
      'Dragonborn': '#FF5722',
      'Gnome': '#9C27B0',
      'Half-Elf': '#4DB6AC',
      'Half-Orc': '#5D4037',
      'Tiefling': '#E91E63'
    };
    return raceColors[raceName] || 'rgba(255, 255, 255, 0.6)';
  };
  
  const getBackgroundColor = (backgroundName) => {
    if (!backgroundName) return 'rgba(255, 255, 255, 0.6)';
    const backgroundColors = {
      'Acolyte': '#7986CB',
      'Criminal': '#5C6BC0',
      'Folk Hero': '#26A69A',
      'Noble': '#42A5F5',
      'Sage': '#66BB6A',
      'Soldier': '#EF5350',
      'Entertainer': '#AB47BC',
      'Artisan': '#FFA726',
      'Hermit': '#8D6E63',
      'Outlander': '#78909C',
      'Charlatan': '#FF7043',
      'Urchin': '#9E9E9E'
    };
    return backgroundColors[backgroundName] || 'rgba(255, 255, 255, 0.6)';
  };
  
  const handleViewSheet = (e) => {
    e.stopPropagation();
    onViewSheet(id);
  };
  
  const handleExport = (e) => {
    e.stopPropagation();
    onExport(id);
  };
  
  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete(id, name);
  };

  // Helper function to get co-op hero image paths
  const getCoopHeroImage = (characterClassName, characterName) => {
    if (!characterClassName) return null;
    
    // Special character name mappings
    const charName = characterName?.toLowerCase().trim();
    
    // Specific character overrides
    if (charName === 'fizwick sparklefingers') {
      return {
        portrait: '/assets/characterportraits/character_portraits_hero/illusionist_male_gnome.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/illusionist_male_gnome_token.webp'
      };
    }
    
    if (charName === 'kaelen shadowwalker') {
      return {
        portrait: '/assets/characterportraits/character_portraits_hero/gloomstalker_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/gloomstalker_male_human_token.webp'
      };
    }
    
    // Map character class names to their co-op hero image paths
    const coopHeroMap = {
      'barbarian': {
        portrait: '/assets/characterportraits/character_portraits_hero/barbarian_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/barbarian_male_human_token.webp'
      },
      'cleric': {
        portrait: '/assets/characterportraits/character_portraits_hero/cleric_male_dwarf.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/cleric_male_dwarf_token.webp'
      },
      'druid': {
        portrait: '/assets/characterportraits/character_portraits_hero/druid_male_woodelf.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/druid_male_woodelf_token.webp'
      },
      'fighter': {
        portrait: '/assets/characterportraits/character_portraits_hero/fighter_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'
      },
      'gloomstalker': {
        portrait: '/assets/characterportraits/character_portraits_hero/gloomstalker_male_human.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/gloomstalker_male_human_token.webp'
      },
      'illusionist': {
        portrait: '/assets/characterportraits/character_portraits_hero/illusionist_male_gnome.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/illusionist_male_gnome_token.webp'
      },
      'monk': {
        portrait: '/assets/characterportraits/character_portraits_hero/monk_female_drow.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/monk_female_drow_token.webp'
      },
      'paladin': {
        portrait: '/assets/characterportraits/character_portraits_hero/paladin_female_aasimar.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/paladin_female_aasimar_token.webp'
      },
      'rogue': {
        portrait: '/assets/characterportraits/character_portraits_hero/rogue_female_halfling.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/rogue_female_halfling_token.webp'
      },
      'sorcerer': {
        portrait: '/assets/characterportraits/character_portraits_hero/sorcerer_male_bluedragonborn.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/sorcerer_male_bluedragonborn_token.webp'
      },
      'wizard': {
        portrait: '/assets/characterportraits/character_portraits_hero/wizard_female_highelf.webp',
        token: '/assets/characterportraits/character_portraits_hero_tokens/wizard_female_highelf_token.webp'
      }
    };

    // Also handle multi-class combinations like "Ranger/Gloom Stalker"
    const className = characterClassName.toLowerCase().trim();
    
    // Direct match
    if (coopHeroMap[className]) {
      return coopHeroMap[className];
    }
    
    // Handle multi-class with slash or dash
    const classParts = className.split(/[\/\-]/).map(part => part.trim());
    for (const part of classParts) {
      if (coopHeroMap[part]) {
        return coopHeroMap[part];
      }
    }
    
    // Handle partial matches for subclasses
    for (const [key, value] of Object.entries(coopHeroMap)) {
      if (className.includes(key)) {
        return value;
      }
    }
    
    return null;
  };

  const handleDragStart = (e) => {
    // Check if this is a co-op hero that should use the special image paths
    const coopHero = getCoopHeroImage(characterClass);
    
    // Create drag data for the map
    // We need to match what useGameBoardInput.js expects for character drops:
    // data.character with tokenImage and portraitPath
    const dragData = {
      type: 'character',
      character: {
        id: id,
        name: name,
        hp: hitPoints?.current,
        maxHp: hitPoints?.max,
        tokenImage: coopHero?.token || token || portrait, // Use co-op hero token if available, else token, else portrait
        portraitPath: coopHero?.portrait || portrait || token, // Use co-op hero portrait if available, else portrait, else token
        framePath: '/assets/frame/token-frame-blue.png', // Default frame for PCs
        themeColor: getClassColor(characterClass) // Use class color for token theme
      }
    };

    e.dataTransfer.setData('application/json', JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = 'copy';

    // Set drag image
    const dragImage = e.currentTarget.querySelector('img') || e.currentTarget;
    if (dragImage) {
      // Offset slightly so it's under the cursor comfortably
      e.dataTransfer.setDragImage(dragImage, 25, 25);
    }
  };

  const handleDragEnd = (e) => {
    // Reset any styles if needed
  };
  
  return (
    <div className={`character-list-item ${isExpanded ? 'expanded' : ''}`}>
      {/* Compact Header Line (Always Visible) */}
      <div className="character-item-header" onClick={onToggleExpand}>
        {/* Token/Portrait Thumbnail */}
        <div
          className="character-portrait"
          draggable="true"
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          style={{ cursor: 'grab' }}
        >
          {/* Check if this is a co-op hero with specific image paths */}
          {(() => {
            const coopHero = getCoopHeroImage(characterClass, name);
            const imageSrc = coopHero?.token || token || portrait;
            
            return imageSrc ? (
              <img src={imageSrc} alt={name} />
            ) : (
              <div className="portrait-placeholder">
                {name.charAt(0).toUpperCase()}
              </div>
            );
          })()}
        </div>
        
        {/* Character Info in single line */}
        <div className="character-info">
          <div className="character-name">{name}</div>
          <div className="character-details">
            <span style={{ color: getLevelColor(level) }}>Lvl {displayValue(level)}</span>
            <span style={{ color: getClassColor(characterClass) }}>{displayValue(characterClass)}</span>
            <span style={{ color: getRaceColor(race) }}>{displayValue(race)}</span>
            <span style={{ color: getBackgroundColor(getBackgroundName(background)) }}>
              {displayValue(getBackgroundName(background))}
            </span>
            {character.type && (
              <span className="character-source-attribution" title={`Character Type: ${character.type}`}>
                {' • '}{character.type}
              </span>
            )}
          </div>
        </div>
        
        {/* View Sheet Button */}
        <button
          className="view-sheet-button"
          onClick={handleViewSheet}
          title="Open character sheet"
        >
          📋
        </button>
      </div>
      
      {/* Expanded Content */}
      {isExpanded && (
        <div className="character-item-expanded">
          {/* Combat Stats */}
          <div className="combat-stats">
            <div className="stat-box">
              <div className="stat-label">HP</div>
              <div className="stat-value">
                {hitPoints?.current || 0}/{hitPoints?.max || 0}
              </div>
            </div>
            
            <div className="stat-box">
              <div className="stat-label">AC</div>
              <div className="stat-value">
                {(armorClass?.total) ||
                 ((armorClass?.base || 10) + (armorClass?.bonus || 0) + (armorClass?.shield || 0))}
              </div>
            </div>
          </div>
          
          {/* Ability Scores Preview */}
          {abilityScores && (
            <div className="ability-preview">
              <div className="ability-score">
                <span className="ability-name">STR</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.strength))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">DEX</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.dexterity))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">CON</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.constitution))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">INT</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.intelligence))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">WIS</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.wisdom))}
                </span>
              </div>
              <div className="ability-score">
                <span className="ability-name">CHA</span>
                <span className="ability-mod">
                  {formatModifier(getModifier(abilityScores.charisma))}
                </span>
              </div>
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="character-actions">
            <button
              className="action-button primary"
              onClick={handleViewSheet}
              title="Open character sheet"
            >
              📄 View Sheet
            </button>
            
            <button
              className="action-button"
              onClick={handleExport}
              title="Export character to JSON"
            >
              📥 Export
            </button>
            
            <button
              className="action-button danger"
              onClick={handleDelete}
              title="Delete character"
            >
              🗑️ Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharacterListItem;