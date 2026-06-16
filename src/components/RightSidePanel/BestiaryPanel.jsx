import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom';
import { getMonsterImageVariations } from '../../utils/monsterImageLoader';
import { loadAllMonsters } from '../../utils/monsterDataLoader';
import { parse5eToolsMonster, createEntityInstance } from '../../utils/monsterDataParser';
import { useGame } from '../../context/GameContext';
import { useDragScroll } from '../../hooks/useDragScroll';
import BestiaryFilterPanel from './BestiaryFilterPanel';
import './BestiaryPanel.css';

// Memoized monster image component to prevent blinking
const MonsterImage = React.memo(({ monster, className = "" }) => {
  const [imgSrc, setImgSrc] = useState(() => {
    // Initialize with the most likely image source
    if (!monster || !monster.source) {
      return '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp';
    }
    
    try {
      const variations = getMonsterImageVariations(monster.name, monster.source);
      return variations[0] || '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp';
    } catch (error) {
      return '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp';
    }
  });
  
  const [retryCount, setRetryCount] = useState(0);

  const handleImageError = (e) => {
    const img = e.target;
    
    // Prevent infinite loops - limit retries
    if (retryCount >= 3) {
      // Use fallback image based on monster type
      const typeStr = typeof monster.type === 'string' ? monster.type : monster.type?.type || 'construct';
      img.src = `/assets/ruleset/dnd5e/tokens/undead/${typeStr === 'construct' ? 'Skeleton' : 'Shadow'}.webp`;
      return;
    }
    
    setRetryCount(prev => prev + 1);
    
    try {
      // Try the next variation if available
      const variations = getMonsterImageVariations(monster.name, monster.source);
      if (retryCount < variations.length) {
        img.src = variations[retryCount];
      } else {
        // All variations failed, use fallback
        const typeStr = typeof monster.type === 'string' ? monster.type : monster.type?.type || 'construct';
        img.src = `/assets/ruleset/dnd5e/tokens/undead/${typeStr === 'construct' ? 'Skeleton' : 'Shadow'}.webp`;
      }
    } catch (error) {
      // Fallback for any error
      const typeStr = typeof monster.type === 'string' ? monster.type : monster.type?.type || 'construct';
      img.src = `/assets/ruleset/dnd5e/tokens/undead/${typeStr === 'construct' ? 'Skeleton' : 'Shadow'}.webp`;
    }
  };

  return (
    <img
      src={imgSrc}
      alt={monster.name}
      className={className}
      loading="lazy"
      onError={handleImageError}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        opacity: 1,
        transition: 'opacity 0.2s ease'
      }}
    />
  );
}, (prevProps, nextProps) => {
  // Only re-render if monster data actually changed
  return (
    prevProps.monster.name === nextProps.monster.name &&
    prevProps.monster.source === nextProps.monster.source &&
    prevProps.className === nextProps.className
  );
});

// Custom hook to detect clicks outside of a component
const useClickOutside = (callback) => {
  const ref = useRef();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        callback();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [callback]);

  return ref;
};

const BestiaryPanel = ({ onAddToMap }) => {
  const { dispatch, state } = useGame();
  const [monsters, setMonsters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceNames, setSourceNames] = useState({});
  
  // Touch drag state
  const [touchDragMonster, setTouchDragMonster] = useState(null);
  const [touchDragPosition, setTouchDragPosition] = useState(null);
  const touchDragRef = useRef(null);
  
  // Load filters from localStorage or use default (MM only)
  const [filters, setFilters] = useState(() => {
    try {
      const savedFilters = localStorage.getItem('bestiaryFilters');
      if (savedFilters) {
        return JSON.parse(savedFilters);
      }
    } catch (error) {
      console.error('Failed to load saved filters:', error);
    }
    // Default: Monster Manual only
    return {
      search: '',
      sourcebooks: ['MM'],
      types: [],
      cr: { min: null, max: null },
      sizes: [],
      environments: [],
      alignments: [],
      includeUnaligned: true,
      tags: {
        flying: false,
        legendary: false,
        spellcaster: false,
        lairActions: false,
        regionalEffects: false,
        multiattack: false,
        shapeChanger: false
      },
      homebrew: 'include'
    };
  });
  
  const [expandedMonster, setExpandedMonster] = useState(null);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  // Virtual scrolling state
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400); // Initialize with reasonable default
  const containerRef = useRef(null);
  const itemHeight = 60;

  // Initialize drag-to-scroll for monster list
  const monsterListScroll = useDragScroll({
    containerRef: containerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => {},
    onDragEnd: () => {},
    onScroll: ({ scrollTop }) => setScrollTop(scrollTop)
  });

  // Ref for the bestiary panel to detect clicks outside
  const bestiaryPanelRef = useClickOutside(() => {
    setExpandedMonster(null);
  });
  
  // Save filters to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('bestiaryFilters', JSON.stringify(filters));
    } catch (error) {
      console.error('Failed to save filters:', error);
    }
  }, [filters]);

  // Load source names for sourcebook attribution
  useEffect(() => {
    fetch('/assets/monsters/data/sources.json')
      .then(res => {
        if (!res.ok) throw new Error('Sources file not found');
        return res.json();
      })
      .then(data => {
        const names = {};
        Object.entries(data.sources || {}).forEach(([code, info]) => {
          names[code] = info.name;
        });
        setSourceNames(names);
      })
      .catch(err => {
        console.warn('Sources file not available, using source codes as display names');
      });
  }, []);

  // Initialize container height with multiple strategies
  useEffect(() => {
    // Strategy 1: Set immediate fallback to prevent 0 state
    const immediateHeight = Math.max(window.innerHeight * 0.6, 400);
    setContainerHeight(immediateHeight);
    
    // Strategy 2: Use requestAnimationFrame for DOM-ready calculation
    const calculateWhenDOMReady = () => {
      requestAnimationFrame(() => {
        if (containerRef.current) {
          let measuredHeight = 0;
          
          try {
            const rect = containerRef.current.getBoundingClientRect();
            measuredHeight = rect.height || containerRef.current.clientHeight || containerRef.current.offsetHeight;
          } catch (e) {
            // Ignore measurement errors
          }
          
          if (measuredHeight > 0 && measuredHeight !== containerHeight) {
            setContainerHeight(measuredHeight);
          }
        }
      });
    };
    
    // Strategy 3: Delayed calculation for layout completion
    const calculateAfterLayout = () => {
      setTimeout(() => {
        if (containerRef.current) {
          let measuredHeight = 0;
          
          try {
            // Try multiple measurement methods
            const rect = containerRef.current.getBoundingClientRect();
            measuredHeight = rect.height;
            
            if (measuredHeight === 0) {
              measuredHeight = containerRef.current.clientHeight;
            }
            if (measuredHeight === 0) {
              measuredHeight = containerRef.current.offsetHeight;
            }
            
            // If still 0, estimate from parent
            if (measuredHeight === 0 && containerRef.current.parentElement) {
              const parentRect = containerRef.current.parentElement.getBoundingClientRect();
              measuredHeight = Math.max(parentRect.height - 100, 300);
            }
          } catch (e) {
            // Fallback to immediate height
            measuredHeight = immediateHeight;
          }
          
          if (measuredHeight > 0 && measuredHeight !== containerHeight) {
            setContainerHeight(measuredHeight);
          }
        }
      }, 100);
    };
    
    // Execute all strategies
    calculateWhenDOMReady();
    calculateAfterLayout();
    
    // Additional attempts with increasing delays
    setTimeout(calculateAfterLayout, 300);
    setTimeout(calculateAfterLayout, 600);

    // Set up ResizeObserver for dynamic updates
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const height = Math.max(entry.contentRect.height, 200);
          if (height !== containerHeight && height > 0) {
            setContainerHeight(height);
          }
        }
      });
      
      resizeObserver.observe(containerRef.current);
    }

    // Window resize handler
    const handleResize = () => {
      const newHeight = Math.max(window.innerHeight * 0.6, 400);
      if (newHeight !== containerHeight) {
        setContainerHeight(newHeight);
      }
    };
    
    window.addEventListener('resize', handleResize);

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Virtual scrolling calculations
  const calculateVisibleRange = useCallback((filteredMonstersLength) => {
    const buffer = 10;
    const effectiveHeight = containerHeight || 400; // Always use fallback
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
    const visibleCount = Math.ceil(effectiveHeight / itemHeight) + (buffer * 2);
    const endIndex = Math.min(filteredMonstersLength, startIndex + visibleCount);
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight]);

  const getItemHeight = useCallback((monster) => {
    return itemHeight;
  }, [itemHeight]);

  const getItemOffset = useCallback((index) => {
    return index * itemHeight;
  }, [itemHeight]);

  useEffect(() => {
    loadMonsters();
  }, []);

  const loadMonsters = async () => {
    try {
      setLoading(true);
      const allMonsters = await loadAllMonsters();
      setMonsters(allMonsters);
    } catch (error) {
      console.error('Failed to load monsters:', error);
      setMonsters([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredMonsters = useMemo(() => {
    const searchQuery = searchTerm || filters.search;
    const searchLower = searchQuery?.toLowerCase() || '';
    const officialSources = ['MM', 'VGM', 'MTF', 'MPMM', 'BGDIA', 'MOT', 'FTD', 'TCE', 'XGE',
      'PHB', 'DMG', 'SCAG', 'XPHB', 'COS', 'SKT', 'ToA', 'WDMM', 'WDH', 'GGR', 'AI', 'ERLW',
      'EGW', 'IDRotF', 'CM', 'WBtW', 'CRCOTN', 'DSotDQ', 'SCC', 'VRGR', 'GOS', 'POTA', 'OOTA',
      'LMoP', 'HOTDQ', 'ROT', 'TftYP', 'BAM', 'JTTRC', 'KFTGV', 'PAbtSO', 'BMT', 'BGG'];
    const isHomebrewFilterOnly = filters.homebrew === 'only';
    const isHomebrewFilterHide = filters.homebrew === 'hide';
    const isHomebrewFilterInclude = filters.homebrew === 'include';

    return monsters.filter(monster => {
      // Search filter
      if (searchQuery && !monster.name.toLowerCase().includes(searchLower)) {
        return false;
      }

      // Sourcebooks filter
      if (filters.sourcebooks.length > 0 && !filters.sourcebooks.includes(monster.source)) {
        return false;
      }

      // Types filter
      if (filters.types.length > 0) {
        const monsterType = typeof monster.type === 'string' ? monster.type : monster.type?.type || '';
        if (!filters.types.includes(monsterType.toLowerCase())) {
          return false;
        }
      }

      // CR filter
      if (filters.cr.min !== null || filters.cr.max !== null) {
        const parseCR = (cr) => {
          if (cr === '1/8') return 0.125;
          if (cr === '1/4') return 0.25;
          if (cr === '1/2') return 0.5;
          return parseFloat(cr) || 0;
        };
        const cr = parseCR(monster.cr);
        if (filters.cr.min !== null && cr < filters.cr.min) {
          return false;
        }
        if (filters.cr.max !== null && cr > filters.cr.max) {
          return false;
        }
      }

      // Size filter
      if (filters.sizes.length > 0) {
        const monsterSizes = Array.isArray(monster.size) ? monster.size : [monster.size];
        const hasMatchingSize = monsterSizes.some(size =>
          typeof size === 'string' && filters.sizes.includes(size)
        );
        if (!hasMatchingSize) {
          return false;
        }
      }

      // Environment filter
      if (filters.environments?.length > 0) {
        if (!monster.environment || monster.environment.length === 0) {
          return false;
        }
        const hasMatchingEnv = monster.environment.some(env =>
          filters.environments.includes(env.toLowerCase())
        );
        if (!hasMatchingEnv) {
          return false;
        }
      }

      // Alignment filter
      if (filters.alignments?.length > 0) {
        const monsterAlignments = Array.isArray(monster.alignment) ? monster.alignment : [monster.alignment];
        if (!monster.alignment || monster.alignment.length === 0) {
          if (!filters.includeUnaligned) return false;
        } else {
          const hasMatchingAlignment = monsterAlignments.some(align =>
            filters.alignments.includes(typeof align === 'object' ? JSON.stringify(align) : align)
          );
          if (!hasMatchingAlignment) {
            return false;
          }
        }
      }

      // Tags filter
      if (filters.tags?.flying && (!monster.speed?.fly || monster.speed.fly === 0)) {
        return false;
      }
      if (filters.tags?.legendary && !monster.legendary) {
        return false;
      }
      if (filters.tags?.spellcaster && !monster.spellcasting) {
        return false;
      }
      if (filters.tags?.lairActions && !monster.lairActions) {
        return false;
      }
      if (filters.tags?.regionalEffects && !monster.regionalEffects) {
        return false;
      }
      if (filters.tags?.multiattack && !monster.action?.some(action =>
        action.name.toLowerCase().includes('multiattack')
      )) {
        return false;
      }
      if (filters.tags?.shapeChanger && !monster.trait?.some(trait =>
        trait.name.toLowerCase().includes('shapechang')
      )) {
        return false;
      }

      // Homebrew filter
      const isHomebrew = !officialSources.includes(monster.source);
      
      if (isHomebrewFilterOnly && !isHomebrew) {
        return false;
      }
      if (isHomebrewFilterHide && isHomebrew) {
        return false;
      }

      return true;
    });
  }, [monsters, searchTerm, filters]);

  const uniqueTypes = useMemo(() => {
    const types = new Set();
    monsters.forEach(m => {
      if (typeof m.type === 'string') {
        types.add(m.type);
      }
      else if (m.type && typeof m.type === 'object' && !Array.isArray(m.type) && m.type.type) {
        types.add(m.type.type);
      }
      else if (Array.isArray(m.type)) {
        const firstType = m.type[0];
        if (typeof firstType === 'string') {
          types.add(firstType);
        } else if (firstType && typeof firstType === 'object' && firstType.type) {
          types.add(firstType.type);
        }
      }
    });
    return Array.from(types).filter(t => typeof t === 'string').sort();
  }, [monsters]);

  const uniqueSizes = useMemo(() => {
    const sizes = new Set();
    monsters.forEach(m => {
      if (Array.isArray(m.size)) {
        m.size.forEach(s => {
          if (typeof s === 'string') {
            sizes.add(s);
          }
        });
      } else if (typeof m.size === 'string') {
        sizes.add(m.size);
      }
    });
    return Array.from(sizes).sort();
  }, [monsters]);

  const getCRDisplay = (cr) => {
    if (!cr) return '0';
    const crMap = {
      '0.125': '1/8',
      '0.25': '1/4',
      '0.5': '1/2'
    };
    return crMap[cr] || cr.toString();
  };

  const getSizeDisplay = (size) => {
    const sizeMap = {
      'T': 'Tiny',
      'S': 'Small',
      'M': 'Medium',
      'L': 'Large',
      'H': 'Huge',
      'G': 'Gargantuan'
    };
    if (Array.isArray(size)) {
      return size
        .filter(s => typeof s === 'string')
        .map(s => sizeMap[s] || s)
        .join(', ');
    }
    if (typeof size === 'string') {
      return sizeMap[size] || size;
    }
    return 'Unknown';
  };

  const getTypeDisplay = (type) => {
    if (!type) return 'Unknown';
    
    if (typeof type === 'string') return type;
    
    if (Array.isArray(type)) {
      const firstType = type[0];
      if (typeof firstType === 'string') return firstType;
      if (firstType?.type) {
        const tags = firstType.tags?.join(', ') || '';
        return tags ? `${firstType.type} (${tags})` : firstType.type;
      }
      return 'Unknown';
    }
    
    if (type?.type) {
      const tags = type.tags?.join(', ') || '';
      return tags ? `${type.type} (${tags})` : type.type;
    }
    
    return 'Unknown';
  };

  const handleMonsterClick = (monster) => {
    if (monsterListScroll.hasMoved) {
      return;
    }
    
    const newExpanded = expandedMonster?.name === monster.name ? null : monster;
    setExpandedMonster(newExpanded);
  };

  const handleAddToMap = (monster) => {
    if (onAddToMap) {
      onAddToMap(monster);
    }
  };

  const handleViewCharacterSheet = (monster) => {
    const template = parse5eToolsMonster(monster);
    const instance = createEntityInstance(template.id, template);
    
    dispatch({ type: 'ADD_ENTITY_TEMPLATE', payload: { id: template.id, template } });
    dispatch({ type: 'ADD_ENTITY_INSTANCE', payload: { id: instance.id, instance } });
    
    dispatch({
      type: 'OPEN_CHARACTER_SHEET',
      payload: {
        instanceId: instance.id,
        templateId: template.id,
        position: { x: 200, y: 100 }
      }
    });
  };

  const handleDragStart = (e, monster) => {
    const extractAC = (ac) => {
      if (Array.isArray(ac)) {
        const acEntry = ac[0];
        if (typeof acEntry === 'object' && acEntry !== null && 'ac' in acEntry) {
          return acEntry.ac;
        }
        return acEntry || 10;
      }
      return ac || 10;
    };

    // DEBUG: Log what actions the monster has from the source data
    console.log(`[BestiaryPanel] Dragging monster: ${monster.name}`);
    console.log(`[BestiaryPanel] Monster has actions:`, monster.action);
    console.log(`[BestiaryPanel] Monster has trait:`, monster.trait);
    console.log(`[BestiaryPanel] Full monster data:`, monster);

    const monsterData = {
      type: 'monster',
      monster: {
        name: monster.name,
        cr: monster.cr,
        hp: monster.hp?.average || 0,
        ac: extractAC(monster.ac),
        size: Array.isArray(monster.size)
          ? (typeof monster.size[0] === 'string' ? monster.size[0] : 'M')
          : (typeof monster.size === 'string' ? monster.size : 'M'),
        type: typeof monster.type === 'string' ? monster.type : monster.type?.type,
        portrait: getMonsterImageVariations(monster.name, monster.source)[0] || '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
        stats: {
          str: monster.str || 10,
          dex: monster.dex || 10,
          con: monster.con || 10,
          int: monster.int || 10,
          wis: monster.wis || 10,
          cha: monster.cha || 10
        },
        speed: monster.speed?.walk || 30,
        source: monster.source,
        // CRITICAL: Include combat action data for AI (without these, AI uses generic "Strike")
        actions: monster.action || [], // 5etools uses 'action' not 'actions'
        action: monster.action || [],
        traits: monster.trait || [],
        trait: monster.trait || [],
        bonusActions: monster.bonus || [],
        bonus: monster.bonus || [],
        reactions: monster.reaction || [],
        reaction: monster.reaction || [],
        legendaryActions: monster.legendary || [],
        legendary: monster.legendary || [],
        spellcasting: monster.spellcasting || [],
        // Full ability scores for AI calculations
        abilityScores: {
          str: { score: monster.str || 10 },
          dex: { score: monster.dex || 10 },
          con: { score: monster.con || 10 },
          int: { score: monster.int || 10 },
          wis: { score: monster.wis || 10 },
          cha: { score: monster.cha || 10 }
        },
        abilities: {
          str: monster.str || 10,
          dex: monster.dex || 10,
          con: monster.con || 10,
          int: monster.int || 10,
          wis: monster.wis || 10,
          cha: monster.cha || 10
        },
        // Senses for perception/vision
        senses: monster.senses || []
      }
    };

    // DEBUG: Log what we're sending
    console.log(`[BestiaryPanel] Monster data being sent:`, monsterData.monster);
    console.log(`[BestiaryPanel] Actions count: ${monsterData.monster.actions?.length || 0}`);

    e.dataTransfer.setData('application/json', JSON.stringify(monsterData));
    e.dataTransfer.effectAllowed = 'copy';
    
    const dragImage = e.currentTarget.querySelector('.bestiary-monster-portrait img');
    if (dragImage) {
      e.dataTransfer.setDragImage(dragImage, 25, 25);
    }
  };

  const handleDragEnd = (e) => {
    e.currentTarget.style.opacity = '1';
  };

  // Touch-based drag handlers for mobile support - INSTANTANEOUS version
  const handleTouchDragStart = (e, monster) => {
    // Only handle single touch for drag
    if (e.touches.length !== 1) return;
    
    // INSTANT: Start dragging immediately
    e.preventDefault();
    e.stopPropagation();
    
    const touch = e.touches[0];
    
    // Store the monster and starting position - start dragging immediately
    touchDragRef.current = {
      monster,
      startX: touch.clientX,
      startY: touch.clientY,
      hasMoved: true  // Start as "moved" to enable dragging immediately
    };
    
    // Haptic feedback immediately
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    
    // Show preview immediately
    setTouchDragMonster(monster);
    setTouchDragPosition({ x: touch.clientX, y: touch.clientY });
  };

  const handleTouchDragMove = (e) => {
    if (!touchDragRef.current || !touchDragRef.current.hasMoved) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const touch = e.touches[0];
    setTouchDragPosition({ x: touch.clientX, y: touch.clientY });
  };

  const handleTouchDragEnd = (e) => {
    if (!touchDragRef.current || !touchDragRef.current.hasMoved) {
      touchDragRef.current = null;
      setTouchDragMonster(null);
      setTouchDragPosition(null);
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const touch = e.changedTouches[0];
    const monster = touchDragRef.current.monster;
    
    // Check if drop is over the game canvas
    const gameCanvas = document.querySelector('.game-canvas');
    if (gameCanvas) {
      const rect = gameCanvas.getBoundingClientRect();
      if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
          touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        // Create synthetic drop event data
        const extractAC = (ac) => {
          if (Array.isArray(ac)) {
            const acEntry = ac[0];
            if (typeof acEntry === 'object' && acEntry !== null && 'ac' in acEntry) {
              return acEntry.ac;
            }
            return acEntry || 10;
          }
          return ac || 10;
        };

        const monsterData = {
          type: 'monster',
          monster: {
            name: monster.name,
            cr: monster.cr,
            hp: monster.hp?.average || 0,
            ac: extractAC(monster.ac),
            size: Array.isArray(monster.size)
              ? (typeof monster.size[0] === 'string' ? monster.size[0] : 'M')
              : (typeof monster.size === 'string' ? monster.size : 'M'),
            type: typeof monster.type === 'string' ? monster.type : monster.type?.type,
            portrait: getMonsterImageVariations(monster.name, monster.source)[0] || '/assets/ruleset/dnd5e/tokens/undead/Shadow.webp',
            stats: {
              str: monster.str || 10,
              dex: monster.dex || 10,
              con: monster.con || 10,
              int: monster.int || 10,
              wis: monster.wis || 10,
              cha: monster.cha || 10
            },
            speed: monster.speed?.walk || 30,
            source: monster.source,
            actions: monster.action || [],
            action: monster.action || [],
            traits: monster.trait || [],
            trait: monster.trait || [],
            bonusActions: monster.bonus || [],
            bonus: monster.bonus || [],
            reactions: monster.reaction || [],
            reaction: monster.reaction || [],
            legendaryActions: monster.legendary || [],
            legendary: monster.legendary || [],
            spellcasting: monster.spellcasting || [],
            abilityScores: {
              str: { score: monster.str || 10 },
              dex: { score: monster.dex || 10 },
              con: { score: monster.con || 10 },
              int: { score: monster.int || 10 },
              wis: { score: monster.wis || 10 },
              cha: { score: monster.cha || 10 }
            },
            abilities: {
              str: monster.str || 10,
              dex: monster.dex || 10,
              con: monster.con || 10,
              int: monster.int || 10,
              wis: monster.wis || 10,
              cha: monster.cha || 10
            },
            senses: monster.senses || []
          }
        };

        // Dispatch a custom event that GameBoard can listen for
        const dropEvent = new CustomEvent('touchDropOnCanvas', {
          detail: {
            data: monsterData,
            clientX: touch.clientX,
            clientY: touch.clientY
          }
        });
        gameCanvas.dispatchEvent(dropEvent);
        console.log('[BestiaryPanel] Touch drop dispatching touchDropOnCanvas event', { clientX: touch.clientX, clientY: touch.clientY, name: monster.name });
      }
    }

    // Clean up
    touchDragRef.current = null;
    setTouchDragMonster(null);
    setTouchDragPosition(null);
  };

  // Add global touch move/end listeners when dragging
  useEffect(() => {
    if (touchDragMonster) {
      const handleMove = (e) => handleTouchDragMove(e);
      const handleEnd = (e) => handleTouchDragEnd(e);
      
      document.addEventListener('touchmove', handleMove, { passive: false });
      document.addEventListener('touchend', handleEnd, { passive: false });
      
      return () => {
        document.removeEventListener('touchmove', handleMove);
        document.removeEventListener('touchend', handleEnd);
      };
    }
  }, [touchDragMonster]);

  const renderSkeletonLoader = () => {
    return (
      <div className="bestiary-panel">
        <div className="bestiary-search-section">
          <div className="bestiary-search-input skeleton-input"></div>
        </div>
        <div className="bestiary-filters-section">
          <div className="bestiary-filter-button skeleton-button">⚙ Filters</div>
        </div>
        <div className="bestiary-monster-list fablecraft-scrollbar">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="bestiary-monster-item skeleton">
              <div className="bestiary-monster-header">
                <div className="bestiary-monster-portrait skeleton-portrait"></div>
                <div className="bestiary-monster-info skeleton-info">
                  <div className="bestiary-monster-name skeleton-text"></div>
                  <div className="bestiary-monster-stats skeleton-text"></div>
                </div>
                <div className="bestiary-view-sheet-icon-button skeleton-button"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bestiary-panel">
        <div className="bestiary-search-section">
          <div className="bestiary-search-input skeleton-input"></div>
        </div>
        <div className="bestiary-filters-section">
          <div className="bestiary-filter-button skeleton-button">⚙ Filters</div>
        </div>
        <div className="bestiary-loading">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
            <div>Loading Bestiary...</div>
            <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.5)', marginTop: '4px' }}>
              This may take a moment
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bestiary-panel" ref={bestiaryPanelRef}>
      <div className="bestiary-search-section">
        <input
          type="text"
          className="bestiary-search-input"
          placeholder="Search monsters..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bestiary-filters-section">
        <button
          className="bestiary-filter-button"
          onClick={() => setIsFilterPanelOpen(true)}
        >
          ⚙ Filters
          {(filters.sourcebooks.length > 0 ||
            filters.types.length > 0 ||
            filters.sizes.length > 0 ||
            filters.cr.min !== null ||
            filters.cr.max !== null ||
            filters.environments?.length > 0 ||
            filters.alignments?.length > 0 ||
            Object.values(filters.tags || {}).some(v => v === true) ||
            filters.homebrew !== 'include') && (
            <span className="filter-active-indicator"> ({
              filters.sourcebooks.length +
              filters.types.length +
              filters.sizes.length +
              (filters.cr.min !== null ? 1 : 0) +
              (filters.cr.max !== null ? 1 : 0) +
              (filters.environments?.length || 0) +
              (filters.alignments?.length || 0) +
              Object.values(filters.tags || {}).filter(v => v === true).length +
              (filters.homebrew !== 'include' ? 1 : 0)
            })</span>
          )}
        </button>
      </div>

      <div
        className="bestiary-monster-list fablecraft-scrollbar"
        ref={containerRef}
        onScroll={(e) => {
          setScrollTop(e.target.scrollTop);
        }}
        tabIndex={0}
        aria-label="Monster list"
        style={{
          // Force a minimum height to ensure scrollability
          minHeight: '200px',
          // Add some padding to ensure the container has content height
          paddingBottom: '10px'
        }}
      >
        {filteredMonsters.length === 0 ? (
          <div className="bestiary-empty-state">No monsters found</div>
        ) : (
          <>
            <div
              style={{
                height: filteredMonsters.length * itemHeight,
                position: 'relative'
              }}
            >
              {(() => {
                // Calculate visible range with robust fallback for containerHeight
                const effectiveContainerHeight = containerHeight || 400; // Always use fallback
                const buffer = 10;
                const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
                // Ensure we always show at least 5 items even with tiny container height
                const minVisibleCount = Math.max(5, Math.ceil(effectiveContainerHeight / itemHeight));
                const visibleCount = minVisibleCount + (buffer * 2);
                const endIndex = Math.min(filteredMonsters.length, startIndex + visibleCount);
                const visibleItems = filteredMonsters.slice(startIndex, endIndex);
                
                // Always render at least some items to ensure scrollability
                // Always render at least some items to ensure scrollability
                const itemsToRender = visibleItems.length === 0 && filteredMonsters.length > 0
                  ? filteredMonsters.slice(0, Math.min(10, filteredMonsters.length))
                  : visibleItems;

                return itemsToRender.map((monster, idx) => {
                  const actualIndex = visibleItems.length === 0 && filteredMonsters.length > 0 ? idx : startIndex + idx;
                  const isExpanded = expandedMonster?.name === monster.name;
                  const topOffset = actualIndex * itemHeight;

                  return (
                    <div
                      key={`${monster.name}-${monster.source}-${actualIndex}`}
                      className={`bestiary-monster-item ${isExpanded ? 'expanded' : ''}`}
                      style={{
                        position: 'absolute',
                        top: topOffset,
                        left: 0,
                        right: 0,
                        height: isExpanded ? 'auto' : itemHeight,
                        minHeight: itemHeight,
                        width: '100%',
                        zIndex: isExpanded ? 10 : 1
                      }}
                    >
                      <div
                        className="bestiary-monster-header"
                        onClick={() => handleMonsterClick(monster)}
                      >
                      <div
                        className="bestiary-monster-portrait"
                        draggable="true"
                        onDragStart={(e) => handleDragStart(e, monster)}
                        onDragEnd={handleDragEnd}
                        onTouchStart={(e) => handleTouchDragStart(e, monster)}
                        style={{ cursor: 'grab', touchAction: 'none' }}
                      >
                          <MonsterImage
                            monster={monster}
                            className=""
                          />
                        </div>
                        <div className="bestiary-monster-info">
                          <div className="bestiary-monster-name">{monster.name}</div>
                          <div className="bestiary-monster-stats">
                            CR {getCRDisplay(monster.cr)} • {getSizeDisplay(monster.size)} {(() => {
                              const typeDisplay = getTypeDisplay(monster.type);
                              return typeof typeDisplay === 'string' ? typeDisplay.split(' ')[0] : 'Unknown';
                            })()}
                            {monster.source && (
                              <span className="bestiary-source-attribution" title={sourceNames[monster.source] || monster.source}>
                                {' • '}{monster.source}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          className="bestiary-view-sheet-icon-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewCharacterSheet(monster);
                          }}
                          title="Open character sheet"
                        >
                          📋
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="bestiary-monster-details">
                          <div className="bestiary-stats-container">
                            <div className="bestiary-stat-row-vertical">
                              <span className="stat-label">AC</span>
                              <span className="stat-value">
                                {(() => {
                                  if (Array.isArray(monster.ac)) {
                                    const acEntry = monster.ac[0];
                                    if (typeof acEntry === 'object' && acEntry !== null && 'ac' in acEntry) {
                                      return acEntry.ac;
                                    }
                                    return acEntry || 10;
                                  }
                                  return monster.ac || 10;
                                })()}
                              </span>
                            </div>
                            <div className="bestiary-stat-row-vertical">
                              <span className="stat-label">HP</span>
                              <span className="stat-value">{monster.hp?.average || 0}</span>
                            </div>
                            <div className="bestiary-stat-row-vertical">
                              <span className="stat-label">Speed</span>
                              <span className="stat-value speed-values">
                                {(() => {
                                  const speed = monster.speed || {};
                                  const speeds = [];
                                  
                                  if (speed.walk !== undefined && speed.walk !== null) {
                                    speeds.push(`${speed.walk} ft.`);
                                  } else {
                                    speeds.push('30 ft.');
                                  }
                                  
                                  if (speed.fly && speed.fly > 0) speeds.push(`fly ${speed.fly} ft.`);
                                  if (speed.swim && speed.swim > 0) speeds.push(`swim ${speed.swim} ft.`);
                                  if (speed.climb && speed.climb > 0) speeds.push(`climb ${speed.climb} ft.`);
                                  if (speed.burrow && speed.burrow > 0) speeds.push(`burrow ${speed.burrow} ft.`);
                                  
                                  return speeds.join(', ');
                                })()}
                              </span>
                            </div>
                          </div>

                          <div className="bestiary-abilities-grid">
                            <div className="ability-item">
                              <div className="ability-label">STR</div>
                              <div className="ability-value">{monster.str || 10}</div>
                            </div>
                            <div className="ability-item">
                              <div className="ability-label">DEX</div>
                              <div className="ability-value">{monster.dex || 10}</div>
                            </div>
                            <div className="ability-item">
                              <div className="ability-label">CON</div>
                              <div className="ability-value">{monster.con || 10}</div>
                            </div>
                            <div className="ability-item">
                              <div className="ability-label">INT</div>
                              <div className="ability-value">{monster.int || 10}</div>
                            </div>
                            <div className="ability-item">
                              <div className="ability-label">WIS</div>
                              <div className="ability-value">{monster.wis || 10}</div>
                            </div>
                            <div className="ability-item">
                              <div className="ability-label">CHA</div>
                              <div className="ability-value">{monster.cha || 10}</div>
                            </div>
                          </div>

                          <div className="bestiary-monster-actions">
                            <button
                              className="bestiary-view-sheet-button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewCharacterSheet(monster);
                              }}
                            >
                              📋 View Sheet
                            </button>
                            <button
                              className="bestiary-add-button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToMap(monster);
                              }}
                            >
                              Add to Map
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </>
        )}
      </div>

      <BestiaryFilterPanel
        filters={filters}
        setFilters={setFilters}
        monsters={monsters}
        onClose={() => setIsFilterPanelOpen(false)}
        isOpen={isFilterPanelOpen}
      />
      
      {/* Touch drag preview overlay - rendered via portal to document.body */}
      {touchDragMonster && touchDragPosition && ReactDOM.createPortal(
        <div
          className="touch-drag-preview"
          style={{
            position: 'fixed',
            left: touchDragPosition.x,
            top: touchDragPosition.y,
            transform: 'translate(-50%, -50%)',
            width: 70,
            height: 70,
            borderRadius: '50%',
            overflow: 'hidden',
            border: '3px solid rgba(218, 165, 32, 0.8)',
            boxShadow: '0 0 25px rgba(218, 165, 32, 0.6), 0 4px 15px rgba(0,0,0,0.5)',
            zIndex: 99999,
            pointerEvents: 'none',
            background: 'rgba(0, 0, 0, 0.6)',
            opacity: 0.7
          }}
        >
          <MonsterImage
            monster={touchDragMonster}
            className=""
          />
        </div>,
        document.body
      )}
    </div>
  );
};

export default BestiaryPanel;
