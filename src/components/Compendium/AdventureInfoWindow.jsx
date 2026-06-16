import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useGame } from '../../context/GameContext';
import DraggableItem from '../shared/DraggableItem';
import { Tooltip } from 'react-tooltip';
import TableRollModal from './TableRollModal';
import TokenCropModal from './TokenCropModal';
import { getTokenCrop, renderCroppedDataUrl } from '../../utils/tokenCropStorage';
import { FACTIONS, FACTION_IDS } from '../FactionWars/FactionWarsData';
import { FR_MONTHS, toDayOfYear, DEFAULT_START_DAY, DEFAULT_START_YEAR } from '../FactionWars/CalimportCalendar';
import { useFactionWars } from '../../context/FactionWarsContext';
import './CompendiumItemWindow.css'; // Add base window styling
import './AdventureInfoWindow.css';

const AdventureInfoWindow = ({ adventure, onClose, onPinWindow, initiallyPinned = false }) => {
    const { state, dispatch, startFactionWars } = useGame();
    const factionWars = useFactionWars();

    const [position, setPosition] = useState({
        x: Math.max(20, window.innerWidth / 2 - 300),
        y: Math.max(20, window.innerHeight / 2 - 250)
    });

    const [isPinned, setIsPinned] = useState(initiallyPinned);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [zIndex, setZIndex] = useState(state.maxWindowZIndex + 1);
    const [activeTab, setActiveTab] = useState('overview');
    const [activeTableModal, setActiveTableModal] = useState(null);
    const [isMinimized, setIsMinimized] = useState(false);
    const [cropTarget, setCropTarget] = useState(null); // { sourceImage, characterName }
    const [croppedTokens, setCroppedTokens] = useState({}); // { [sourceImage]: dataUrl }

    // Generate cropped data URLs for any PC/NPC images that have a stored crop.
    useEffect(() => {
        const sources = [
            ...(adventure?.party?.map(p => p.image) || []),
            ...(adventure?.npcs?.map(n => n.image) || [])
        ].filter(Boolean);
        let cancelled = false;
        (async () => {
            const next = {};
            for (const src of sources) {
                const crop = getTokenCrop(src);
                if (!crop) continue;
                try {
                    const dataUrl = await renderCroppedDataUrl(src, crop);
                    if (dataUrl) next[src] = dataUrl;
                } catch {
                    // skip
                }
            }
            if (!cancelled) setCroppedTokens(next);
        })();
        return () => { cancelled = true; };
    }, [adventure]);

    const refreshCroppedToken = async (sourceImage) => {
        const crop = getTokenCrop(sourceImage);
        if (!crop) {
            setCroppedTokens(prev => {
                const next = { ...prev };
                delete next[sourceImage];
                return next;
            });
            return;
        }
        try {
            const dataUrl = await renderCroppedDataUrl(sourceImage, crop);
            if (dataUrl) setCroppedTokens(prev => ({ ...prev, [sourceImage]: dataUrl }));
        } catch {
            // ignore
        }
    };

    const getTokenImage = (sourceImage) => croppedTokens[sourceImage] || sourceImage;
    // Faction Wars GM start date config
    const [gmStartMonth, setGmStartMonth] = useState(2);    // Ches (index 2)
    const [gmStartDay, setGmStartDay] = useState(22);
    const [gmStartYear, setGmStartYear] = useState(1492);

    if (!adventure) return null;

    const handleMouseDown = (e) => {
        const newZIndex = state.maxWindowZIndex + 1;
        setZIndex(newZIndex);
        dispatch({ type: 'UPDATE_MAX_WINDOW_ZINDEX', payload: newZIndex });

        if (!e.target.classList.contains('compendium-window-header') &&
            !e.target.closest('.compendium-window-title-area')) {
            return;
        }

        setIsDragging(true);
        setDragOffset({
            x: e.clientX - position.x,
            y: e.clientY - position.y
        });
        e.preventDefault();
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        let newX = e.clientX - dragOffset.x;
        const newY = e.clientY - dragOffset.y;
        newX = Math.max(0, newX);
        setPosition({ x: newX, y: newY });
        e.preventDefault();
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            return () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, dragOffset, position]);

    const handlePin = () => {
        const newPinState = !isPinned;
        setIsPinned(newPinState);
        if (onPinWindow) {
            onPinWindow(newPinState);
        }
    };

    const handleShareImage = (imageUrl) => {
        dispatch({ type: 'SHOW_SHARED_IMAGE', payload: imageUrl });
    };

    // Drag preview for map images - creates a scaled thumbnail that follows the cursor
    const dragPreviewRef = useRef(null);

    const handleMapDragStart = (e, mapSrc) => {
        // Set the drag data so the GameBoard can process it as a map
        e.dataTransfer.setData('application/json', JSON.stringify({
            type: 'map',
            data: { mapPath: mapSrc }
        }));
        e.dataTransfer.effectAllowed = 'copy';

        // Create a scaled-down preview image to follow the cursor
        const img = e.target;
        const preview = img.cloneNode(true);
        const maxSize = 120;
        const scale = Math.min(maxSize / img.naturalWidth, maxSize / img.naturalHeight, 1);
        preview.style.width = `${img.naturalWidth * scale}px`;
        preview.style.height = `${img.naturalHeight * scale}px`;
        preview.style.borderRadius = '6px';
        preview.style.border = '2px solid rgba(74, 144, 226, 0.8)';
        preview.style.boxShadow = '0 4px 12px rgba(0,0,0,0.5)';
        preview.style.opacity = '0.85';
        preview.style.position = 'absolute';
        preview.style.top = '-9999px';
        document.body.appendChild(preview);
        dragPreviewRef.current = preview;

        e.dataTransfer.setDragImage(preview, (img.naturalWidth * scale) / 2, (img.naturalHeight * scale) / 2);

        // Clean up the off-screen preview element after drag starts
        requestAnimationFrame(() => {
            setTimeout(() => {
                if (dragPreviewRef.current) {
                    document.body.removeChild(dragPreviewRef.current);
                    dragPreviewRef.current = null;
                }
            }, 0);
        });
    };

    // Helper function to find entity data by name across all lists
    const findEntityByName = (name) => {
        if (!adventure) return null;

        // Check Party
        const pc = adventure.party?.find(p => p.name.toLowerCase() === name.toLowerCase());
        if (pc) return { type: 'character', data: pc, tab: 'characters' };

        // Check NPCs
        const npc = adventure.npcs?.find(n => n.name.toLowerCase() === name.toLowerCase());
        if (npc) return { type: 'npc', data: npc, tab: 'characters' };

        // Check Items
        const item = adventure.items?.find(i => i.name.toLowerCase() === name.toLowerCase());
        if (item) return { type: 'item', data: item, tab: 'items' };

        // Check Locations
        const loc = adventure.locations?.find(l => l.name.toLowerCase() === name.toLowerCase());
        if (loc) return { type: 'location', data: loc, tab: 'locations' };

        // Check Lore
        const lore = adventure.lore?.find(l => l.title.toLowerCase() === name.toLowerCase());
        if (lore) return { type: 'lore', data: lore, tab: 'lore' };

        return null;
    };

    // Component to render text with clickable entity links
    const LinkableText = ({ text }) => {
        if (!text) return null;
        if (typeof text !== 'string') return text;

        // Split by words that might be entities. We'll check every word/phrase against our entity lists.
        // This is a simple approach: if a string appears exactly as an entity name, make it a link.

        // First gather all possible entity names and sort by length descending to match longest phrases first
        const allEntities = [];
        if (adventure) {
            adventure.party?.forEach(p => allEntities.push(p.name));
            adventure.npcs?.forEach(n => allEntities.push(n.name));
            adventure.items?.forEach(i => allEntities.push(i.name));
            adventure.locations?.forEach(l => allEntities.push(l.name));
            adventure.lore?.forEach(l => allEntities.push(l.title));
        }

        allEntities.sort((a, b) => b.length - a.length);

        // Escape regex special characters in entity names
        const escapeRegExp = (string) => {
            return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }

        // Create a regex that matches any of the entity names
        if (allEntities.length === 0) return <span>{text}</span>;

        const regexStr = '(' + allEntities.map(escapeRegExp).join('|') + ')';
        const regex = new RegExp(regexStr, 'g');

        const parts = text.split(regex);

        return (
            <span>
                {parts.map((part, i) => {
                    const entity = findEntityByName(part);
                    if (entity) {
                        const tooltipId = `tooltip-${part.replace(/\s+/g, '-').toLowerCase()}-${i}`;
                        let tooltipContent = '';
                        if (entity.type === 'character' || entity.type === 'npc') {
                            tooltipContent = entity.data.role || `${entity.data.race} ${entity.data.class}`;
                        } else if (entity.type === 'item') {
                            tooltipContent = `${entity.data.rarity} ${entity.data.type}`;
                        } else {
                            tooltipContent = entity.type;
                        }

                        return (
                            <span key={i}>
                                <span
                                    className="entity-link"
                                    onClick={() => setActiveTab(entity.tab)}
                                    data-tooltip-id={tooltipId}
                                >
                                    {part}
                                </span>
                                <Tooltip id={tooltipId} place="top" effect="solid" className="adventure-tooltip">
                                    <div style={{ textAlign: 'center' }}>
                                        <strong>{part}</strong>
                                        <div style={{ fontSize: '0.85em', color: '#a67b45', fontStyle: 'italic' }}>
                                            {tooltipContent}
                                        </div>
                                    </div>
                                </Tooltip>
                            </span>
                        );
                    }
                    return <span key={i}>{part}</span>;
                })}
            </span>
        );
    };

    const renderOverview = () => (
        <div className="adventure-tab-content">
            <div className="compendium-window-info">
                <div className="compendium-window-subtitle">
                    {adventure.overview?.setting} | Levels {adventure.overview?.level} | {adventure.overview?.players} Players
                </div>
            </div>
            <div className="compendium-window-section">
                <h3>Adventure Hook</h3>
                <p className="compendium-window-text" style={{ fontStyle: 'italic' }}>
                    <LinkableText text={adventure.overview?.hook} />
                </p>
            </div>
            <div className="compendium-window-section">
                <h3>Description</h3>
                <p className="compendium-window-text">
                    <LinkableText text={adventure.description} />
                </p>
            </div>
        </div>
    );

    const renderCharacters = () => (
        <div className="adventure-tab-content">
            <div className="compendium-window-section">
                <h3>Player Characters</h3>
                <div className="character-grid">
                    {adventure.party?.map((pc, idx) => {
                        const tokenImg = getTokenImage(pc.image);
                        const dragData = {
                            type: 'character',
                            data: {
                                name: pc.name,
                                race: pc.race,
                                class: pc.class,
                                portraitPath: pc.image,
                                tokenImage: tokenImg,
                                framePath: '/assets/frame/token-frame-blue.png',
                                hp: 10,
                                maxHp: 10,
                                ac: 12,
                                level: 1
                            }
                        };
                        return (
                            <div key={idx} className="character-card">
                                <div className="character-header-info">
                                    <h4>{pc.name}</h4>
                                    <div className="character-meta">{pc.race} {pc.class}</div>
                                </div>
                                <DraggableItem item={dragData.data} itemType={dragData.type} tooltip={`Drag ${pc.name} to board`} showDragIndicator={false}>
                                    <div className="image-hover-container">
                                        <img src={tokenImg} alt={pc.name} className="token-image" />
                                        <button className="crop-image-btn" onClick={(e) => { e.stopPropagation(); setCropTarget({ sourceImage: pc.image, characterName: pc.name }); }} title="Select token crop area">✂️</button>
                                        <button className="share-image-btn" onClick={() => handleShareImage(pc.fullImage || pc.image)} title="Show image to players">👁️</button>
                                    </div>
                                </DraggableItem>
                                <div className="character-info">
                                    <p className="character-desc"><LinkableText text={pc.description} /></p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="compendium-window-section">
                <h3>Important NPCs</h3>
                <div className="character-grid">
                    {adventure.npcs?.map((npc, idx) => {
                        const npcTokenImg = getTokenImage(npc.image);
                        const dragData = {
                            type: 'monster', // Drop as monster/enemy so they can be attacked/interacted with natively
                            data: {
                                name: npc.name,
                                role: npc.role,
                                portrait: npcTokenImg,
                                hp: npc.stats?.hp || 10,
                                maxHp: npc.stats?.hp || 10,
                                ac: npc.stats?.ac || 10,
                                speed: npc.stats?.speed || 30,
                                stats: {
                                    strength: { value: npc.stats?.str || 10, modifier: 0 },
                                    dexterity: { value: npc.stats?.dex || 10, modifier: 0 },
                                    constitution: { value: npc.stats?.con || 10, modifier: 0 },
                                    intelligence: { value: npc.stats?.int || 10, modifier: 0 },
                                    wisdom: { value: npc.stats?.wis || 10, modifier: 0 },
                                    charisma: { value: npc.stats?.cha || 10, modifier: 0 }
                                },
                                actions: npc.stats?.actions || []
                            }
                        };
                        return (
                            <div key={idx} className="character-card">
                                <div className="character-header-info">
                                    <h4>{npc.name}</h4>
                                    <div className="character-meta">{npc.role}</div>
                                </div>
                                <DraggableItem item={dragData.data} itemType={dragData.type} tooltip={`Drag ${npc.name} to board`} showDragIndicator={false}>
                                    <div className="image-hover-container">
                                        <img src={npcTokenImg} alt={npc.name} className="token-image" />
                                        <button className="crop-image-btn" onClick={(e) => { e.stopPropagation(); setCropTarget({ sourceImage: npc.image, characterName: npc.name }); }} title="Select token crop area">✂️</button>
                                        <button className="share-image-btn" onClick={() => handleShareImage(npc.fullImage || npc.image)} title="Show image to players">👁️</button>
                                    </div>
                                </DraggableItem>
                                <div className="character-info">
                                    <p className="character-desc" style={{ whiteSpace: 'pre-wrap' }}><LinkableText text={npc.description} /></p>
                                    {npc.stats && (
                                        <div className="npc-stats">
                                            <span className="stat-badge">AC {npc.stats.ac}</span>
                                            <span className="stat-badge">HP {npc.stats.hp}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    const renderLocations = () => (
        <div className="adventure-tab-content">
            {adventure.locations?.map((loc, idx) => (
                <div key={idx} className="compendium-window-section location-section">
                    <h3>{loc.name}</h3>
                    <div className="image-hover-container">
                        <img
                            src={loc.image}
                            alt={loc.name}
                            className="environment-image"
                            draggable
                            onDragStart={(e) => handleMapDragStart(e, loc.image)}
                            style={{ cursor: 'grab' }}
                        />
                        <button className="share-image-btn" onClick={() => handleShareImage(loc.image)} title="Show image to players">👁️ Share Image</button>
                    </div>
                    <p className="image-caption">{loc.imageDescription}</p>
                    <p className="compendium-window-text" style={{ whiteSpace: 'pre-wrap' }}><LinkableText text={loc.description} /></p>
                </div>
            ))}
        </div>
    );

    const renderTomb = () => (
        <div className="adventure-tab-content">
            <div className="compendium-window-section location-section">
                <h3>{adventure.the_tomb?.name}</h3>
                {adventure.the_tomb?.world_image && (
                    <div className="image-hover-container">
                        <img
                            src={adventure.the_tomb.world_image}
                            alt={adventure.the_tomb.name}
                            className="environment-image"
                            draggable
                            onDragStart={(e) => handleMapDragStart(e, adventure.the_tomb.world_image)}
                            style={{ cursor: 'grab' }}
                        />
                        <button className="share-image-btn" onClick={() => handleShareImage(adventure.the_tomb.world_image)} title="Show image to players">👁️ Share Image</button>
                    </div>
                )}
                <p className="compendium-window-text"><LinkableText text={adventure.the_tomb?.description} /></p>
            </div>

            <div className="compendium-window-section">
                <h3>Key Areas</h3>
                <div className="rooms-list">
                    {adventure.the_tomb?.rooms?.map((room, idx) => (
                        <div key={idx} className="room-item">
                            <h4>{room.name}</h4>
                            <p><LinkableText text={room.details} /></p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="compendium-window-section">
                <h3>Battlemaps</h3>
                <div className="battlemap-grid">
                    {adventure.the_tomb?.maps?.map((map, idx) => {
                        // Extract a readable name from the file path
                        const fileName = map.split('/').pop().replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
                        return (
                            <div key={idx} className="map-thumb">
                                <img
                                    src={map}
                                    alt={fileName}
                                    style={{ width: '100%', borderRadius: '4px', cursor: 'grab' }}
                                    draggable
                                    onDragStart={(e) => handleMapDragStart(e, map)}
                                />
                                <span style={{ fontSize: '0.8rem', color: '#aaa', textTransform: 'capitalize' }}>{fileName}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    const renderTables = () => (
        <div className="adventure-tab-content">
            <div className="compendium-window-section">
                <h3>DM Tables</h3>

                {adventure.tables?.random_events && (
                    <div
                        className="table-roll-card"
                        onClick={() => setActiveTableModal({
                            tableName: 'Random Desert Events',
                            events: adventure.tables.random_events
                        })}
                        style={{ cursor: 'pointer', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '15px', border: '1px solid rgba(255,255,255,0.1)' }}
                    >
                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🎲</span> Roll: Random Desert Events
                        </h4>
                        <p style={{ margin: '5px 0 0 32px', fontSize: '0.9em', color: '#aaa' }}>
                            Click to open the rollable table ({adventure.tables.random_events.length} events)
                        </p>
                    </div>
                )}

                {adventure.tables?.environmental_events && (
                    <div
                        className="table-roll-card"
                        onClick={() => setActiveTableModal({
                            tableName: 'Environmental Events',
                            events: adventure.tables.environmental_events
                        })}
                        style={{ cursor: 'pointer', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '15px', border: '1px solid rgba(255,255,255,0.1)' }}
                    >
                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🎲</span> Roll: Environmental Events
                        </h4>
                        <p style={{ margin: '5px 0 0 32px', fontSize: '0.9em', color: '#aaa' }}>
                            Click to open the rollable table ({adventure.tables.environmental_events.length} events)
                        </p>
                    </div>
                )}

                {adventure.tables?.sandstorm_events && (
                    <div
                        className="table-roll-card"
                        onClick={() => setActiveTableModal({
                            tableName: 'Sandstorm Events',
                            events: adventure.tables.sandstorm_events
                        })}
                        style={{ cursor: 'pointer', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '15px', border: '1px solid rgba(255,255,255,0.1)' }}
                    >
                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🌪️</span> Roll: Sandstorm Events
                        </h4>
                        <p style={{ margin: '5px 0 0 32px', fontSize: '0.9em', color: '#aaa' }}>
                            Click to open the rollable table ({adventure.tables.sandstorm_events.length} events)
                        </p>
                    </div>
                )}

                {adventure.tables?.oasis_events && (
                    <div
                        className="table-roll-card"
                        onClick={() => setActiveTableModal({
                            tableName: 'Oasis Events',
                            events: adventure.tables.oasis_events
                        })}
                        style={{ cursor: 'pointer', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '15px', border: '1px solid rgba(255,255,255,0.1)' }}
                    >
                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🌴</span> Roll: Oasis Events
                        </h4>
                        <p style={{ margin: '5px 0 0 32px', fontSize: '0.9em', color: '#aaa' }}>
                            Click to open the rollable table ({adventure.tables.oasis_events.length} events)
                        </p>
                    </div>
                )}

                {adventure.tables?.duel_interventions && (
                    <div
                        className="table-roll-card"
                        onClick={() => setActiveTableModal({
                            tableName: 'Duel Interventions',
                            events: adventure.tables.duel_interventions
                        })}
                        style={{ cursor: 'pointer', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '15px', border: '1px solid rgba(255,255,255,0.1)' }}
                    >
                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>⚔️</span> Roll: Duel Interventions
                        </h4>
                        <p style={{ margin: '5px 0 0 32px', fontSize: '0.9em', color: '#aaa' }}>
                            Click to open the rollable table ({adventure.tables.duel_interventions.length} options)
                        </p>
                    </div>
                )}

                {adventure.tables?.anvil_encounters && (
                    <div
                        className="table-roll-card"
                        onClick={() => setActiveTableModal({
                            tableName: 'Anvil Encounters',
                            events: adventure.tables.anvil_encounters
                        })}
                        style={{ cursor: 'pointer', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '15px', border: '1px solid rgba(255,255,255,0.1)' }}
                    >
                        <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🔥</span> Roll: Anvil Encounters
                        </h4>
                        <p style={{ margin: '5px 0 0 32px', fontSize: '0.9em', color: '#aaa' }}>
                            Click to open the rollable table ({adventure.tables.anvil_encounters.length} encounters)
                        </p>
                    </div>
                )}
            </div>
        </div>
    );

    const renderItems = () => (
        <div className="adventure-tab-content">
            <div className="compendium-window-section">
                <h3>Adventure Items</h3>
                <div className="rooms-list">
                    {adventure.items?.map((item, idx) => {
                        const dragData = {
                            type: item.type.toLowerCase().includes('weapon') ? 'weapon' : 'item',
                            data: item
                        };
                        return (
                            <div key={idx} className="room-item">
                                <DraggableItem item={dragData.data} itemType={dragData.type} tooltip={`Drag ${item.name} to inventory/board`} showDragIndicator={true}>
                                    <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '1.2rem' }}>{dragData.type === 'weapon' ? '⚔️' : '🎒'}</span>
                                        {item.name}
                                    </h4>
                                </DraggableItem>
                                <div className="character-meta" style={{ marginTop: '0.2rem' }}>{item.rarity} {item.type} | {item.value}</div>
                                <p style={{ fontStyle: 'italic', marginBottom: '0.5rem' }}><LinkableText text={item.description} /></p>
                                <p><strong>Effect: </strong><LinkableText text={item.effect} /></p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    const renderLore = () => (
        <div className="adventure-tab-content">
            <div className="compendium-window-section">
                <h3>Campaign Lore & Background</h3>
                <div className="rooms-list">
                    {adventure.lore?.map((item, idx) => (
                        <div key={idx} className="room-item">
                            <h4>{item.title}</h4>
                            <p style={{ marginTop: '0.5rem', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}><LinkableText text={item.description} /></p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    const renderFactionWars = () => {
        const isActive = state.factionWarsModeActive;

        const handleLaunch = () => {
            // Reset faction wars state with configured start date
            factionWars.resetFactionWars({
                startDay: toDayOfYear(gmStartMonth, gmStartDay),
                startYear: gmStartYear,
            });
            startFactionWars();
        };

        const handleStop = () => {
            dispatch({ type: 'STOP_FACTION_WARS' });
        };

        return (
            <div className="adventure-tab-content">
                <div className="faction-wars-launcher">
                    <h3>⚔️ Calimport Faction Wars</h3>
                    <p className="subtitle">
                        Navigate the deadly politics of Calimport's six rival factions.
                        Move character tokens to districts, complete activities, and shape the city's fate.
                    </p>

                    {!isActive ? (
                        <>
                            {/* GM Start Date Configuration */}
                            <div className="faction-wars-gm-config">
                                <div className="gm-config-row">
                                    <label>Start Month:</label>
                                    <select value={gmStartMonth} onChange={(e) => setGmStartMonth(Number(e.target.value))}>
                                        {FR_MONTHS.map(m => (
                                            <option key={m.index} value={m.index}>{m.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="gm-config-row">
                                    <label>Start Day:</label>
                                    <input
                                        type="number" min={1} max={30}
                                        value={gmStartDay}
                                        onChange={(e) => setGmStartDay(Math.max(1, Math.min(30, Number(e.target.value))))}
                                    />
                                </div>
                                <div className="gm-config-row">
                                    <label>Year DR:</label>
                                    <input
                                        type="number" min={1000} max={2000}
                                        value={gmStartYear}
                                        onChange={(e) => setGmStartYear(Number(e.target.value))}
                                    />
                                </div>
                            </div>

                            <button className="launch-faction-wars-btn" onClick={handleLaunch}>
                                ⚔️ Launch Faction Wars
                            </button>

                            {/* Faction Preview Grid */}
                            <div className="faction-preview-grid">
                                {FACTION_IDS.map(id => {
                                    const f = FACTIONS[id];
                                    return (
                                        <div key={id} className="faction-preview-card">
                                            <img src={f.icon} alt={f.shortName} />
                                            <span style={{ color: f.color, fontWeight: 600 }}>{f.shortName}</span>
                                            <span>{f.leader}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ color: '#4CAF50', fontWeight: 600, fontSize: '14px', marginBottom: '12px' }}>
                                ✅ Faction Wars is active
                            </p>
                            <p style={{ color: '#aaa', fontSize: '12px', marginBottom: '16px' }}>
                                {factionWars.computed.dateString} · Stability: {factionWars.state.cityStability}/20
                            </p>
                            <button
                                className="launch-faction-wars-btn"
                                onClick={handleStop}
                                style={{ borderColor: 'rgba(244, 67, 54, 0.5)', color: '#f44336' }}
                            >
                                ✕ End Faction Wars
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const tabs = [
        { id: 'overview', label: 'Overview' },
        { id: 'characters', label: 'Characters & NPCs' },
        { id: 'locations', label: 'Locations' },
        { id: 'tomb', label: 'The Tomb' },
        { id: 'items', label: 'Items' },
        { id: 'lore', label: 'Lore' },
        { id: 'tables', label: 'DM Tables' },
        { id: 'faction_wars', label: '⚔️ Faction Wars' },
    ];

    return ReactDOM.createPortal(
        <div
            className="compendium-item-window-wrapper"
            style={{
                zIndex,
                left: position.x,
                top: position.y,
                position: 'fixed'
            }}
            onMouseDown={handleMouseDown}
        >
            <div className={`compendium-item-window adventure-window ${isMinimized ? 'minimized' : ''}`}>
                {/* Header */}
                <div className="compendium-window-header">
                    <div className="compendium-window-title-area">
                        <span className="compendium-window-icon">🗺️</span>
                        <div className="compendium-window-title">{adventure.name}</div>
                    </div>
                    <div className="compendium-window-controls">
                        <button
                            className="compendium-window-btn"
                            onClick={() => setIsMinimized(!isMinimized)}
                            title={isMinimized ? "Maximize window" : "Minimize window"}
                        >
                            {isMinimized ? '🗖' : '🗕'}
                        </button>
                        {onPinWindow && (
                            <button
                                className={`compendium-window-btn pin-btn ${isPinned ? 'active' : ''}`}
                                onClick={handlePin}
                                title={isPinned ? "Unpin window" : "Pin window"}
                            >
                                📌
                            </button>
                        )}
                        <button
                            className="compendium-window-btn close-btn"
                            onClick={onClose}
                            title="Close window"
                        >
                            ❌
                        </button>
                    </div>
                </div>

                {/* Body - hidden if minimized */}
                {!isMinimized && (
                    <>
                        {/* Tab Navigation */}
                        <div className="adventure-tabs">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    className={`adventure-tab ${activeTab === tab.id ? 'active' : ''}`}
                                    onClick={() => setActiveTab(tab.id)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Content Body */}
                        <div className="compendium-window-content">
                            {activeTab === 'overview' && renderOverview()}
                            {activeTab === 'characters' && renderCharacters()}
                            {activeTab === 'locations' && renderLocations()}
                            {activeTab === 'tomb' && renderTomb()}
                            {activeTab === 'items' && renderItems()}
                            {activeTab === 'lore' && renderLore()}
                            {activeTab === 'tables' && renderTables()}
                            {activeTab === 'faction_wars' && renderFactionWars()}
                        </div>
                    </>
                )}
            </div>

            {activeTableModal && (
                <TableRollModal
                    tableName={activeTableModal.tableName}
                    events={activeTableModal.events}
                    onClose={() => setActiveTableModal(null)}
                />
            )}

            {cropTarget && (
                <TokenCropModal
                    sourceImage={cropTarget.sourceImage}
                    characterName={cropTarget.characterName}
                    onClose={() => setCropTarget(null)}
                    onSaved={() => refreshCroppedToken(cropTarget.sourceImage)}
                />
            )}
        </div>,
        document.body
    );
};

export default AdventureInfoWindow;
