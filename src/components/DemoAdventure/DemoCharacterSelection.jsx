import React, { useState, useEffect } from 'react';
import { getCoopHeroes } from '../../config/coopHeroes';
import PCSheetWindow from '../PlayerCharacterSheet/PCSheetWindow';
import DemoCharacterSheetPreview from './DemoCharacterSheetPreview';
import TouchKeyboard from '../GauntletHUD/components/TouchKeyboard';
import { useMultiTouch } from './MultiTouchManager';
import '../GauntletHUD/GauntletPlayerHUD.css'; // Import keyboard styles
import './MultiTouchStyles.css'; // Import multitouch styles

const DemoCharacterSelection = ({ onContinue, onBack }) => {
  const [heroes, setHeroes] = useState([]);
  const [selectedSlots, setSelectedSlots] = useState({
    topLeft: null,
    topRight: null,
    bottomLeft: null,
    bottomRight: null
  });
  const [draggedHero, setDraggedHero] = useState(null);
  const [infoHero, setInfoHero] = useState(null);
  const [showSheet, setShowSheet] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Touch keyboard state - supports dual keyboards
  const [activeKeyboards, setActiveKeyboards] = useState({
    topLeft: null,
    topRight: null,
    bottomLeft: null,
    bottomRight: null
  });

  // MultiTouch handling
  const {
    isMultiTouchEnabled,
    selectedCharacters,
    draggedCharacter: multiTouchDraggedCharacter,
    cleanupTouches
  } = useMultiTouch({
    onCharacterSelect: (character, source) => {
      console.log('[MultiTouch] Character selected:', character);
      // Could add visual selection state here
    },
    onCharacterAssign: (character, corner, source) => {
      console.log('[MultiTouch] Character assigned:', character, 'to', corner);
      // Handle character assignment to corner
      handleMultiTouchAssign(character, corner);
    },
    enabled: true // Enable multitouch by default
  });

  // Handle character assignment from multi-touch
  const handleMultiTouchAssign = (character, corner) => {
    setSelectedSlots(prev => {
      const newState = { ...prev };
      // Remove character from any existing slot
      Object.keys(newState).forEach(key => {
        if (newState[key]?.id === character.id) {
          newState[key] = null;
        }
      });
      
      // Assign to new slot
      newState[corner] = {
        id: character.id,
        name: character.name,
        originalName: character.name,
        race: character.race,
        class: character.class,
        portrait: character.portrait
      };
      return newState;
    });
  };

  useEffect(() => {
    // Load heroes asynchronously (compendium data needs to be loaded first)
    const loadHeroes = async () => {
      const heroesData = await getCoopHeroes();
      setHeroes(heroesData);
    };
    loadHeroes();

    const handleKeyDown = (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cleanupTouches(); // Clean up multitouch state
    };
  }, [cleanupTouches]);

  const handleDragStart = (e, hero) => {
    setDraggedHero(hero);
    e.dataTransfer.setData('heroId', hero.id);
    // Add visual feedback
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e) => {
    setDraggedHero(null);
    e.currentTarget.classList.remove('dragging');
  };

  const handleDrop = (e, corner) => {
    e.preventDefault();
    const heroId = e.dataTransfer.getData('heroId');
    const hero = heroes.find(h => h.id === heroId);

    if (hero) {
      // Check if hero is already assigned elsewhere, if so remove from there
      const currentSlot = Object.keys(selectedSlots).find(key => selectedSlots[key]?.id === hero.id);

      setSelectedSlots(prev => {
        const newState = { ...prev };
        if (currentSlot) newState[currentSlot] = null;

        // If target slot is occupied, swap? Or just overwrite?
        // Let's overwrite (return occupied hero to pool)
        newState[corner] = {
          id: hero.id,
          name: hero.name, // Allow editing later
          originalName: hero.name,
          race: hero.race,
          class: hero.class,
          portrait: hero.images.portrait
        };
        return newState;
      });
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault(); // Necessary to allow dropping
  };

  const handleNameChange = (corner, newName) => {
    setSelectedSlots(prev => ({
      ...prev,
      [corner]: { ...prev[corner], name: newName }
    }));
  };

  // Open touch keyboard for a corner
  const openKeyboard = (corner) => {
    // Determine keyboard position based on corner
    const position = corner.startsWith('top') ? 'top' : 'bottom';
    setActiveKeyboards(prev => ({
      ...prev,
      [corner]: {
        position,
        value: selectedSlots[corner]?.name || ''
      }
    }));
  };

  // Close touch keyboard for a corner
  const closeKeyboard = (corner) => {
    setActiveKeyboards(prev => ({
      ...prev,
      [corner]: null
    }));
  };

  // Handle keyboard value change
  const handleKeyboardChange = (corner, value) => {
    setActiveKeyboards(prev => ({
      ...prev,
      [corner]: {
        ...prev[corner],
        value
      }
    }));
    // Also update the actual name
    handleNameChange(corner, value);
  };

  // Handle keyboard submit
  const handleKeyboardSubmit = (corner, value) => {
    handleNameChange(corner, value);
    closeKeyboard(corner);
  };

  const removeHero = (corner) => {
    setSelectedSlots(prev => ({
      ...prev,
      [corner]: null
    }));
  };

  const isHeroSelected = (heroId) => {
    return Object.values(selectedSlots).some(slot => slot?.id === heroId);
  };

  const filledCount = Object.values(selectedSlots).filter(s => s).length;
  const canContinue = filledCount === 4;

  return (
    <div className="demo-selection-screen">
      <div className={`flippable-container ${isFlipped ? 'flipped' : ''}`}>
        <div className="selection-header">
          <h2>Assemble Your Party</h2>
          <p>Drag heroes to the corner slots • Tap characters for details • Use multitouch for fast selection</p>
          {isMultiTouchEnabled && (
            <div className="multitouch-indicator">
              <span className="multitouch-status">👆 Multi-touch enabled</span>
            </div>
          )}
        </div>

        {heroes.length === 0 ? (
          <div className="selection-loading">
            <div className="loading-spinner"></div>
            <div className="loading-text">Summoning Heroes...</div>
          </div>
        ) : (
          <div className="selection-grid">
            {heroes.map(hero => (
              <div
                key={hero.id}
                data-hero-id={hero.id}
                className={`hero-card ${isHeroSelected(hero.id) ? 'selected' : ''}`}
                draggable={!isHeroSelected(hero.id)}
                onDragStart={(e) => handleDragStart(e, hero)}
                onDragEnd={handleDragEnd}
                onClick={() => { setInfoHero(hero); setShowSheet(false); }}
              >
                <img src={hero.images.portrait} alt={hero.name} className="hero-portrait" />
                <div className="hero-class-badge">{hero.characterClass || hero.class}</div>
                <div className="hero-name-tooltip">{hero.name}</div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Controls */}
        <div className="selection-footer">
          <button className="demo-btn" onClick={() => setSelectedSlots({topLeft:null,topRight:null,bottomLeft:null,bottomRight:null})}>
            Reset
          </button>
          <button
            className="demo-btn"
            disabled={!canContinue}
            onClick={() => onContinue(selectedSlots)}
          >
            {canContinue ? '⚔ Begin Adventure' : `Select ${4 - filledCount} More`}
          </button>
        </div>
      </div>

      {/* Drop Zones - Outside flippable container */}
      {['topLeft', 'topRight', 'bottomLeft', 'bottomRight'].map(corner => (
        <div
          key={corner}
          className={`hud-zone ${corner.replace(/([A-Z])/g, '-$1').toLowerCase()} ${draggedHero ? 'active-drag' : ''}`}
          onDrop={(e) => handleDrop(e, corner)}
          onDragOver={handleDragOver}
        >
          {selectedSlots[corner] ? (
            <div className="zone-filled">
              <button className="remove-hero-btn" onClick={() => removeHero(corner)}>×</button>
              <img src={selectedSlots[corner].portrait} alt="Portrait" />
              <input
                type="text"
                className="zone-input"
                value={selectedSlots[corner].name}
                onChange={(e) => handleNameChange(corner, e.target.value)}
                onClick={(e) => {
                  e.stopPropagation();
                  openKeyboard(corner);
                }}
                onFocus={(e) => {
                  e.target.blur(); // Prevent native keyboard on touch devices
                  openKeyboard(corner);
                }}
                readOnly
                placeholder="Tap to edit name"
              />
              <div className="zone-class-info">
                {selectedSlots[corner].race} {selectedSlots[corner].class}
              </div>
            </div>
          ) : (
            <div className="zone-placeholder">
              {draggedHero ? 'Drop Here' : 'Empty Slot'}
            </div>
          )}
        </div>
      ))}

      {/* Selection Counter */}
      <div className="selection-counter">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className={`counter-pip ${i < filledCount ? 'filled' : ''}`} />
        ))}
      </div>

      {/* Touch Keyboards - Render active keyboards */}
      {Object.entries(activeKeyboards).map(([corner, keyboardState]) => {
        if (!keyboardState) return null;
        // Determine if this is a top corner (needs rotation)
        const isTopCorner = corner === 'topLeft' || corner === 'topRight';
        return (
          <TouchKeyboard
            key={corner}
            value={selectedSlots[corner]?.name || ''}
            onChange={(val) => handleNameChange(corner, val)}
            onSubmit={(val) => {
              handleNameChange(corner, val);
              closeKeyboard(corner);
            }}
            onClose={() => closeKeyboard(corner)}
            position={isTopCorner ? 'top' : 'bottom'}
            placeholder={`Enter ${selectedSlots[corner]?.originalName || 'character'}'s name...`}
            maxLength={30}
            keyboardId={corner}
          />
        );
      })}

      {/* Info Modal */}
      {infoHero && (
        <>
          {showSheet ? (
             <div className={`pc-sheet-overlay ${isFlipped ? 'flipped' : ''}`} style={{position: 'fixed', inset: 0, zIndex: 4000, display:'flex', alignItems:'center', justifyContent:'center'}}>
                <PCSheetWindow
                  characterId={infoHero.id}
                  characterData={infoHero}
                  sheetState={{ position: { x: 0, y: 0 }, zIndex: 4001 }}
                  onClose={() => {
                    setShowSheet(false);
                  }}
                />
             </div>
          ) : (
            <div className={`hero-info-modal ${isFlipped ? 'flipped' : ''}`}>
              <button className="close-modal-btn" onClick={() => setInfoHero(null)}>×</button>

              <div className="hero-info-header">
                <img src={infoHero.images.portrait} alt={infoHero.name} />
                <div className="hero-details">
                  <h3>{infoHero.name}</h3>
                  <span>{infoHero.race} {infoHero.characterClass || infoHero.class} • {infoHero.background?.name || 'Adventurer'}</span>
                </div>
              </div>

              <div className="hero-description">
                "{infoHero.background?.trait || 'A brave adventurer ready for battle.'}"
              </div>

              <div className="hero-tags">
                {infoHero.spellcasting?.knownSpells?.length > 0 && <span className="hero-tag">✨ Spellcaster</span>}
                <span className="hero-tag">⚔ Level {infoHero.level}</span>
                {infoHero.features?.slice(0, 3).map(f => (
                   <span key={f.name} className="hero-tag">{f.name}</span>
                ))}
              </div>

              {/* Stats Grid */}
              <div className="hero-stats-grid">
                <div className="stat-item">
                  <div className="stat-label">STR</div>
                  <div className="stat-value">{(infoHero.abilityScores?.strength?.base || 10) + (infoHero.abilityScores?.strength?.bonus || 0)}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">DEX</div>
                  <div className="stat-value">{(infoHero.abilityScores?.dexterity?.base || 10) + (infoHero.abilityScores?.dexterity?.bonus || 0)}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">CON</div>
                  <div className="stat-value">{(infoHero.abilityScores?.constitution?.base || 10) + (infoHero.abilityScores?.constitution?.bonus || 0)}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">INT</div>
                  <div className="stat-value">{(infoHero.abilityScores?.intelligence?.base || 10) + (infoHero.abilityScores?.intelligence?.bonus || 0)}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">WIS</div>
                  <div className="stat-value">{(infoHero.abilityScores?.wisdom?.base || 10) + (infoHero.abilityScores?.wisdom?.bonus || 0)}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">CHA</div>
                  <div className="stat-value">{(infoHero.abilityScores?.charisma?.base || 10) + (infoHero.abilityScores?.charisma?.bonus || 0)}</div>
                </div>
              </div>

              <div className="info-actions">
                <button
                  className="demo-btn"
                  style={{flex:1, fontSize:'0.95rem', padding:'0.6rem 1rem'}}
                  onClick={() => setShowSheet(!showSheet)}
                >
                  📜 Full Character Sheet
                </button>
                <button
                  className="demo-btn"
                  style={{flex:1, fontSize:'0.95rem', padding:'0.6rem 1rem', background:'linear-gradient(to bottom, #333, #222)', borderColor:'#555'}}
                  onClick={() => setInfoHero(null)}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DemoCharacterSelection;
