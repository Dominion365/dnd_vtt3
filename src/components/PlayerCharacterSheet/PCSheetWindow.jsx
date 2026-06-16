import React, { useRef, useState, useEffect, useCallback } from 'react';
import Draggable from 'react-draggable';
import { useGame } from '../../context/GameContext';
import useKeyboardShortcuts from '../../hooks/useKeyboardShortcuts';
import KeyboardShortcutHelp from './KeyboardShortcutHelp';
import PCSheetHeader from './PCSheetHeader';
import PCSheetSidebar from './PCSheetSidebar';
import AbilityScores from './AbilityScores';
import PCSheetTabs from './PCSheetTabs';
import DetailsTab from './tabs/DetailsTab';
import InventoryTab from './tabs/InventoryTab';
import SpellsTab from './tabs/SpellsTab';
import FeaturesTab from './tabs/FeaturesTab';
import BiographyTab from './tabs/BiographyTab';
import ChoiceDialog from '../shared/ChoiceDialog';
import { convertChoicesToBonuses } from '../../utils/choiceDialogUtils';
import './PCSheet.css';

/**
 * PCSheetWindow - Draggable character sheet window
 * Phase 5-6: Added tab navigation and Details tab
 */
const PCSheetWindow = ({ characterId, sheetState, characterData, onClose }) => {
  const { state, dispatch } = useGame();
  
  // Always get the latest character data from GameContext state or use provided data
  const character = characterData || state.playerCharacters.get(characterId);
  
  // All hooks must be declared at the top before any early returns
  const nodeRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [size, setSize] = useState({ width: 900, height: 950 });
  const [activeTab, setActiveTab] = useState(sheetState.activeTab || 'details');
  const [pendingApplication, setPendingApplication] = useState(null);
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  
  // Track character data changes
  React.useEffect(() => {
    // Character data update effect
  }, [character, characterId]);

  // Early return after all hooks are declared
  if (!character) return null;
  
  // Monitor pending applications (race, background, feat)
  useEffect(() => {
    if (state.pendingRaceApplication?.characterId === character.id) {
      setPendingApplication({
        type: 'race',
        data: state.pendingRaceApplication
      });
    } else if (state.pendingBackgroundApplication?.characterId === character.id) {
      setPendingApplication({
        type: 'background',
        data: state.pendingBackgroundApplication
      });
    } else if (state.pendingFeatApplication?.characterId === character.id) {
      setPendingApplication({
        type: 'feat',
        data: state.pendingFeatApplication
      });
    } else {
      setPendingApplication(null);
    }
  }, [
    state.pendingRaceApplication,
    state.pendingBackgroundApplication,
    state.pendingFeatApplication,
    character.id
  ]);
  
  // Global keyboard shortcuts
  const globalShortcuts = React.useMemo(() => ({
    'ctrl+e': () => {
      dispatch({ type: 'TOGGLE_EDIT_MODE' });
    },
    'ctrl+r': () => {
      // TODO: Integrate with dice rolling in Phase 5.3
      // Roll initiative for character
    },
    'ctrl+1': () => setActiveTab('details'),
    'ctrl+2': () => setActiveTab('features'),
    'ctrl+3': () => setActiveTab('inventory'),
    'ctrl+4': () => setActiveTab('spells'),
    'ctrl+5': () => setActiveTab('biography'),
    'shift+?': () => setShowShortcutHelp(!showShortcutHelp),
    'escape': () => {
      if (showShortcutHelp) {
        setShowShortcutHelp(false);
      }
    }
  }), [state.editMode, showShortcutHelp, character.name, dispatch]);

  useKeyboardShortcuts(globalShortcuts, true);
  
  // Handle drag stop - update position in state
  const handleDragStop = (e, data) => {
    setIsDragging(false);
    if (!isResizing) { // Only update position if it wasn't a resize operation
      dispatch({
        type: 'UPDATE_PC_SHEET_POSITION',
        payload: {
          characterId,
          position: { x: data.x, y: data.y }
        }
      });
    }
  };

  // Handle resize
  const handleResize = (e, { element, size }) => {
    setIsResizing(true);
    setSize({
      width: size.width,
      height: size.height
    });
  };

  const handleResizeStop = (e, { element, size }) => {
    setIsResizing(false);
    setSize({
      width: size.width,
      height: size.height
    });
    // Optionally save the new size to state if needed
  };

  
  // Handle window click - bring to front
  const handleMouseDown = (e) => {
    dispatch({
      type: 'BRING_PC_SHEET_TO_FRONT',
      payload: characterId
    });
  };
  
  // Handle close button
  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      dispatch({
        type: 'CLOSE_PC_SHEET',
        payload: characterId
      });
    }
  };
  
  // Handle character update (e.g., portrait changes)
  const handleCharacterUpdate = useCallback((updatedCharacter) => {
    dispatch({
      type: 'UPDATE_CHARACTER',
      payload: updatedCharacter
    });
  }, [dispatch]);
  
  // Handle minimize
  const handleMinimize = () => {
    dispatch({
      type: 'MINIMIZE_PC_SHEET',
      payload: character.id
    });
  };
  
  // Handle restore from minimized
  const handleRestore = () => {
    dispatch({
      type: 'RESTORE_PC_SHEET',
      payload: character.id
    });
  };
  
  // Handle choice dialog confirmation
  const handleChoicesConfirm = (choices) => {
    if (!pendingApplication) return;
    
    const actionMap = {
      race: 'APPLY_RACE_CHOICES',
      background: 'APPLY_BACKGROUND_CHOICES',
      feat: 'APPLY_FEAT_CHOICES'
    };
    
    const dataKeyMap = {
      race: 'raceData',
      background: 'backgroundData',
      feat: 'featData'
    };
    
    dispatch({
      type: actionMap[pendingApplication.type],
      payload: {
        characterId: character.id,
        choices,
        [dataKeyMap[pendingApplication.type]]: pendingApplication.data[dataKeyMap[pendingApplication.type]],
        bonusesWithoutChoices: pendingApplication.data.bonusesWithoutChoices
      }
    });
    setPendingApplication(null);
  };
  
  // Handle choice dialog cancel
  const handleChoicesCancel = () => {
    if (!pendingApplication) return;
    
    const actionMap = {
      race: 'CLEAR_PENDING_RACE',
      background: 'CLEAR_PENDING_BACKGROUND',
      feat: 'CLEAR_PENDING_FEAT'
    };
    
    dispatch({
      type: actionMap[pendingApplication.type],
      payload: { characterId: character.id }
    });
    setPendingApplication(null);
  };
  
  // Render active tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'details':
        return <DetailsTab character={character} isEditMode={state.editMode} />;
      case 'inventory':
        return <InventoryTab character={character} />;
      case 'spells':
        return <SpellsTab character={character} />;
      case 'features':
        return <FeaturesTab character={character} />;
      case 'biography':
        return <BiographyTab character={character} onCharacterUpdate={handleCharacterUpdate} />;
      default:
        return <DetailsTab character={character} isEditMode={state.editMode} />;
    }
  };
  
  // Ensure default values for position and z-index
  const { position, zIndex, minimized } = sheetState;
  
  // Default position if not provided
  const defaultPosition = { x: 100, y: 100 };
  const safePosition = position || defaultPosition;
  
  // Default z-index if not provided - use maxWindowZIndex to ensure proper stacking
  const safeZIndex = zIndex !== undefined ? zIndex : 10001;
  
  if (minimized) {
    return (
      <Draggable
        nodeRef={nodeRef}
        handle=".pc-sheet-minimized-bar"
        position={safePosition}
        onStart={() => setIsDragging(true)}
        onStop={handleDragStop}
        bounds={false}
      >
        <div
          ref={nodeRef}
          className={`pc-sheet-window minimized ${isDragging ? 'dragging' : ''}`}
          style={{
            width: '350px',
            maxWidth: '350px',
            minWidth: '350px',
            height: '60px',
            zIndex: safeZIndex
          }}
          onMouseDownCapture={handleMouseDown}
        >
          <div className="pc-sheet-minimized-bar">
            <div className="pc-sheet-minimized-token">
              {character.tokenImage ? (
                <img
                  src={character.tokenImage}
                  alt={character.name}
                  className="pc-sheet-minimized-token-image"
                />
              ) : (
                <div className="pc-sheet-minimized-token-placeholder">
                  {character.name ? character.name.charAt(0).toUpperCase() : '?'}
                </div>
              )}
            </div>
            
            <div className="pc-sheet-minimized-info">
              <div className="pc-sheet-minimized-name">{character.name || 'Unnamed Hero'}</div>
              <div className="pc-sheet-minimized-details">
                <span className="minimized-detail">{character.race?.name || 'Unknown Race'}</span>
                <span className="minimized-separator">•</span>
                <span className="minimized-detail">
                  {character.class ? `${character.class} ${character.level || 1}` : 'Level 1'}
                </span>
              </div>
            </div>
            
            <div className="pc-sheet-minimized-stats">
              <div className="minimized-stat">
                <span className="stat-label">HP</span>
                <span className="stat-value">{character.currentHp || 0}/{character.maxHp || 0}</span>
              </div>
              <div className="minimized-stat">
                <span className="stat-label">AC</span>
                <span className="stat-value">{character.armorClass?.total || (typeof character.armorClass === 'number' ? character.armorClass : 10)}</span>
              </div>
            </div>
            
            <div className="pc-sheet-window-controls">
              <button
                className="pc-sheet-control-btn restore"
                onClick={handleRestore}
                title="Restore"
                aria-label="Restore character sheet"
              >
                □
              </button>
              <button
                className="pc-sheet-control-btn close"
                onClick={handleClose}
                title="Close"
                aria-label="Close character sheet"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </Draggable>
    );
  }
  
  
  return (
    <Draggable
      nodeRef={nodeRef}
      handle=".pc-sheet-header-drag-handle"
      position={safePosition}
      onStart={() => setIsDragging(true)}
      onStop={handleDragStop}
      bounds={false}
    >
      <div
        ref={nodeRef}
        className={`pc-sheet-window ${isDragging ? 'dragging' : ''} pc-sheet-font-${character.settings?.display?.fontSize || 'medium'} ${character.settings?.display?.compactMode ? 'pc-sheet-compact' : ''}`}
        style={{
          width: `${size.width}px`,
          height: `${size.height}px`,
          zIndex: safeZIndex
        }}
        onMouseDownCapture={handleMouseDown}
      >
        <PCSheetHeader
          character={character}
          onClose={handleClose}
          onMinimize={handleMinimize}
        />
        
        <div className="pc-sheet-content">
          <PCSheetSidebar character={character} onCharacterUpdate={handleCharacterUpdate} isEditMode={state.editMode} />
          <div className="pc-sheet-main">
            <AbilityScores character={character} />
            <PCSheetTabs activeTab={activeTab} onTabChange={setActiveTab} character={character}>
              {renderTabContent()}
            </PCSheetTabs>
          </div>
        </div>
        
        {/* Resize handles */}
        <div
          className="resize-handle resize-handle-s"
          onMouseDown={(e) => {
            e.preventDefault();
            const startY = e.clientY;
            const startHeight = size.height;
            
            const handleMouseMove = (moveEvent) => {
              const heightDiff = moveEvent.clientY - startY;
              const newHeight = Math.max(600, Math.min(1200, startHeight + heightDiff));
              setSize(prev => ({ ...prev, height: newHeight }));
            };
            
            const handleMouseUp = () => {
              setIsResizing(false);
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            
            setIsResizing(true);
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        />
        
        <div
          className="resize-handle resize-handle-e"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = size.width;
            
            const handleMouseMove = (moveEvent) => {
              const widthDiff = moveEvent.clientX - startX;
              const newWidth = Math.max(600, Math.min(1400, startWidth + widthDiff));
              setSize(prev => ({ ...prev, width: newWidth }));
            };
            
            const handleMouseUp = () => {
              setIsResizing(false);
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            
            setIsResizing(true);
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        />
        
        <div
          className="resize-handle resize-handle-se"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startY = e.clientY;
            const startWidth = size.width;
            const startHeight = size.height;
            
            const handleMouseMove = (moveEvent) => {
              const widthDiff = moveEvent.clientX - startX;
              const heightDiff = moveEvent.clientY - startY;
              const newWidth = Math.max(600, Math.min(1400, startWidth + widthDiff));
              const newHeight = Math.max(600, Math.min(1200, startHeight + heightDiff));
              setSize({ width: newWidth, height: newHeight });
            };
            
            const handleMouseUp = () => {
              setIsResizing(false);
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            
            setIsResizing(true);
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
        />
        
        {/* Choice Dialog for race/background/feat selections */}
        {pendingApplication && (
          <ChoiceDialog
            isOpen={true}
            onClose={handleChoicesCancel}
            onConfirm={handleChoicesConfirm}
            choices={pendingApplication.data.choiceDefinitions}
            source={`${pendingApplication.data[pendingApplication.type + 'Data'].name} (${pendingApplication.type.charAt(0).toUpperCase() + pendingApplication.type.slice(1)})`}
            description={`Choose your ${pendingApplication.type} bonuses`}
          />
        )}
        
        {/* Keyboard Shortcut Help Dialog */}
        {showShortcutHelp && (
          <KeyboardShortcutHelp onClose={() => setShowShortcutHelp(false)} />
        )}
      </div>
    </Draggable>
  );
};

export default PCSheetWindow;