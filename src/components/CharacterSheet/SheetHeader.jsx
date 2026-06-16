import React, { useState, useEffect } from 'react';
import { parseCR } from '../../utils/monsterDataParser';
import { getTokenImagePath, imageExists } from '../../utils/monsterImageUtils';
import { useGame } from '../../context/GameContext';

/**
 * SheetHeader - Portrait, name, CR, type display for character sheet
 * Updated to show source book and token image following stat block design
 */
const SheetHeader = ({ template, instance, displayName, onClose, onMinimize, onMaximize, onPin, isMaximized, isPinned, onTokenDragStart, onTokenDragEnd }) => {
  const { state } = useGame();
  
  // Expand alignment abbreviations to full names
  const expandAlignment = (alignmentCode) => {
    const lawChaosMap = {
      'L': 'Lawful',
      'N': 'Neutral',
      'C': 'Chaotic'
    };
    
    const goodEvilMap = {
      'G': 'Good',
      'E': 'Evil',
      'N': 'Neutral'
    };
    
    const specialMap = {
      'U': 'Unaligned',
      'A': 'Any alignment',
      'NX': 'Neutral',
      'NY': 'Neutral'
    };
    
    // Handle array format from 5etools
    if (Array.isArray(alignmentCode)) {
      // Handle special cases first
      if (alignmentCode.length === 1) {
        const code = alignmentCode[0];
        if (specialMap[code]) return specialMap[code];
        // Single letter that's not special (shouldn't happen but handle it)
        return lawChaosMap[code] || goodEvilMap[code] || code;
      }
      
      // Handle dual-code alignments like ['L', 'E'] -> 'Lawful Evil'
      if (alignmentCode.length === 2) {
        const [first, second] = alignmentCode;
        
        // Check if both are 'N' (True Neutral)
        if (first === 'N' && second === 'N') {
          return 'Neutral';
        }
        
        const lawChaos = lawChaosMap[first] || '';
        const goodEvil = goodEvilMap[second] || '';
        return `${lawChaos} ${goodEvil}`.trim();
      }
      
      // Fallback for unexpected formats
      return alignmentCode.join(' ');
    }
    
    // Handle single code (string)
    return specialMap[alignmentCode] || lawChaosMap[alignmentCode] || goodEvilMap[alignmentCode] || alignmentCode;
  };
  
  // Format creature type string (size, type, alignment)
  const getTypeString = () => {
    const parts = [];
    
    // Size
    if (template.size) {
      const sizeMap = {
        'T': 'Tiny',
        'S': 'Small',
        'M': 'Medium',
        'L': 'Large',
        'H': 'Huge',
        'G': 'Gargantuan'
      };
      parts.push(sizeMap[template.size] || template.size);
    }
    
    // Type
    if (template.type) {
      parts.push(template.type);
    }
    
    // Subtype
    if (template.subtype) {
      parts.push(`(${template.subtype})`);
    }
    
    // Alignment
    if (template.alignment) {
      const alignmentStr = expandAlignment(template.alignment);
      parts.push(`, ${alignmentStr}`);
    }
    
    return parts.join(' ');
  };
  
  // Format source book display
  const getSourceString = () => {
    if (!template.source) return null;
    
    const source = template.source;
    const page = template.page;
    
    if (page) {
      return `Source: ${source}, p. ${page}`;
    }
    return `Source: ${source}`;
  };
  
  // Format CR string with XP value
  const getCRString = () => {
    const cr = parseCR(template.cr);
    
    if (cr === 0) return 'CR 0';
    if (cr < 1) {
      // Format fractions nicely
      if (cr === 0.125) return 'CR 1/8';
      if (cr === 0.25) return 'CR 1/4';
      if (cr === 0.5) return 'CR 1/2';
      return `CR ${cr}`;
    }
    
    return `CR ${cr}`;
  };
  
  // Get XP value for CR
  const getXPForCR = (cr) => {
    const crValue = parseCR(cr);
    const xpTable = {
      0: '0 or 10 XP',
      0.125: '25 XP',
      0.25: '50 XP',
      0.5: '100 XP',
      1: '200 XP',
      2: '450 XP',
      3: '700 XP',
      4: '1,100 XP',
      5: '1,800 XP',
      6: '2,300 XP',
      7: '2,900 XP',
      8: '3,900 XP',
      9: '5,000 XP',
      10: '5,900 XP',
      11: '7,200 XP',
      12: '8,400 XP',
      13: '10,000 XP',
      14: '11,500 XP',
      15: '13,000 XP',
      16: '15,000 XP',
      17: '18,000 XP',
      18: '20,000 XP',
      19: '22,000 XP',
      20: '25,000 XP',
      21: '33,000 XP',
      22: '41,000 XP',
      23: '50,000 XP',
      24: '62,000 XP',
      25: '75,000 XP',
      26: '90,000 XP',
      27: '105,000 XP',
      28: '120,000 XP',
      29: '135,000 XP',
      30: '155,000 XP'
    };
    return xpTable[crValue] || `${crValue * 1000} XP (approx)`;
  };
  
  const [tokenImage, setTokenImage] = useState(null);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!template) return;

    const loadTokenImage = async () => {
      const imagePath = getTokenImagePath(template.name, template.source);
      if (imagePath) {
        const exists = await imageExists(imagePath);
        if (exists) {
          setTokenImage(imagePath);
        } else {
          setImageError(true);
        }
      }
    };

    loadTokenImage();
  }, [template]);

  const handleImageError = () => {
    setImageError(true);
    setTokenImage(null);
  };
  
  /**
   * Handle drag start for spawning token on map
   * Following the pattern from BestiaryPanel
   */
  const handleDragStart = (e) => {
    if (!template) return;
    
    // Notify parent that token drag is starting
    if (onTokenDragStart) {
      onTokenDragStart();
    }
    
    // Stop propagation to prevent sheet drag when dragging token
    e.stopPropagation();
    
    // Helper function to extract AC value
    const extractAC = (ac) => {
      if (typeof ac === 'number') return ac;
      if (typeof ac === 'object' && ac !== null) {
        if ('value' in ac) return ac.value;
        if ('ac' in ac) return ac.ac;
      }
      if (Array.isArray(ac)) {
        const acEntry = ac[0];
        if (typeof acEntry === 'object' && acEntry !== null && 'ac' in acEntry) {
          return acEntry.ac;
        }
        return acEntry || 10;
      }
      return ac || 10;
    };
    
    // Prepare monster data for drop on map
    const monsterData = {
      type: 'monster',
      monster: {
        name: template.name,
        cr: template.cr,
        hp: template.hp?.average || template.hp || 10,
        ac: extractAC(template.ac),
        size: Array.isArray(template.size) ? template.size[0] : template.size,
        type: typeof template.type === 'string' ? template.type : template.type?.type,
        portrait: tokenImage || '/assets/enemytokens/soldier1.png',
        stats: {
          str: template.abilityScores?.str?.score || 10,
          dex: template.abilityScores?.dex?.score || 10,
          con: template.abilityScores?.con?.score || 10,
          int: template.abilityScores?.int?.score || 10,
          wis: template.abilityScores?.wis?.score || 10,
          cha: template.abilityScores?.cha?.score || 10
        },
        speed: template.speed?.walk || template.speed || 30,
        source: template.source,
        // Combat data for AI (CRITICAL - without these, AI falls back to generic "Strike")
        actions: template.actions || template.action || [],
        action: template.action || template.actions || [], // 5etools format
        traits: template.traits || template.trait || [],
        trait: template.trait || template.traits || [],
        bonusActions: template.bonusActions || template.bonus || [],
        bonus: template.bonus || template.bonusActions || [],
        reactions: template.reactions || template.reaction || [],
        reaction: template.reaction || template.reactions || [],
        legendaryActions: template.legendaryActions || template.legendary || [],
        legendary: template.legendary || template.legendaryActions || [],
        spellcasting: template.spellcasting || [],
        // Full ability scores object for AI calculations
        abilityScores: template.abilityScores || {
          str: { score: template.str || 10 },
          dex: { score: template.dex || 10 },
          con: { score: template.con || 10 },
          int: { score: template.int || 10 },
          wis: { score: template.wis || 10 },
          cha: { score: template.cha || 10 }
        },
        abilities: template.abilities || template.abilityScores,
        // Senses for perception/vision calculations
        senses: template.senses || {}
      }
    };
    
    e.dataTransfer.setData('application/json', JSON.stringify(monsterData));
    e.dataTransfer.effectAllowed = 'copy';
    
    // Set the token image as drag preview
    const dragImage = e.currentTarget;
    if (dragImage) {
      e.dataTransfer.setDragImage(dragImage, 20, 20);
    }
  };
  
  const handleDragEnd = (e) => {
    e.currentTarget.style.opacity = '1';
    
    // Notify parent that token drag has ended
    if (onTokenDragEnd) {
      onTokenDragEnd();
    }
  };
  
  const sourceString = getSourceString();
  const crString = getCRString();
  
  return (
    <>
      <div className="sheet-header-container">
        <div className="sheet-header-left">
          {/* Token Image (small 40x40px) - Draggable to spawn on map */}
          <div
            className="sheet-token-wrapper"
            draggable="true"
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onTouchStart={(e) => {
              // For touch devices, we'll use a different approach
              // This could trigger a modal or special touch interaction
              // For now, prevent default to avoid conflicts
              e.preventDefault();
            }}
            style={{ cursor: 'grab' }}
            title="Drag to map to spawn token"
          >
            {tokenImage && !imageError ? (
              <img
                src={tokenImage}
                alt={displayName}
                className="sheet-token"
                onError={handleImageError}
                draggable="false"
              />
            ) : (
              <div className="sheet-token sheet-token-placeholder">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          
          {/* Title block */}
          <div className="sheet-title-block">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 className="sheet-name">{displayName}</h2>
              {template.cr && (
                <span className="sheet-cr">{crString}</span>
              )}
            </div>
            {sourceString && (
              <div className="sheet-source">{sourceString}</div>
            )}
            <div className="sheet-subtitle">
              {getTypeString()}
            </div>
          </div>
        </div>
      </div>
      
      {/* Window controls - positioned absolutely within character-sheet-header */}
      <div className="window-controls">
        <button
          className="window-btn minimize-btn"
          onClick={onMinimize}
          onTouchEnd={(e) => {
            e.preventDefault();
            onMinimize();
          }}
          title="Minimize"
        >
          ─
        </button>
        <button
          className={`window-btn maximize-btn ${isMaximized ? 'maximized' : ''}`}
          onClick={onMaximize}
          onTouchEnd={(e) => {
            e.preventDefault();
            onMaximize();
          }}
          title={isMaximized ? "Restore" : "Maximize"}
        >
          {isMaximized ? '❐' : '□'}
        </button>
        <button
          className={`window-btn pin-btn ${isPinned ? 'pinned' : ''}`}
          onClick={onPin}
          onTouchEnd={(e) => {
            e.preventDefault();
            onPin();
          }}
          title={isPinned ? "Unpin" : "Pin on top"}
        >
          📌
        </button>
        <button
          className="window-btn close-btn"
          onClick={onClose}
          onTouchEnd={(e) => {
            e.preventDefault();
            onClose();
          }}
          title="Close sheet"
        >
          ✕
        </button>
      </div>
    </>
  );
};

export default SheetHeader;
