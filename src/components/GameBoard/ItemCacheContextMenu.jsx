import React, { useEffect, useRef, useState } from 'react';
import './TokenContextMenu.css'; // Reuse existing styles

/**
 * ItemCacheContextMenu — context menu for item caches on the game board.
 * Shows GM options: rename, hide, skill check, item list with visibility toggles & remove.
 * Shows player options: pickup single item, loot all.
 */
const ItemCacheContextMenu = ({ position, item: cache, onClose, onAction, isFlipped = false, isGM = true }) => {
    const menuRef = useRef(null);
    const [isRenaming, setIsRenaming] = useState(false);
    const [renameName, setRenameName] = useState(cache.name || 'Item Cache');
    const [showSkillCheck, setShowSkillCheck] = useState(false);
    const [skillCheckSkill, setSkillCheckSkill] = useState(cache.skillCheck?.skill || 'perception');
    const [skillCheckDC, setSkillCheckDC] = useState(cache.skillCheck?.dc || 15);

    const items = cache.items || [];
    const itemCount = items.length;

    // Handle clicks outside the menu
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                onClose();
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                if (isRenaming) {
                    setIsRenaming(false);
                } else if (showSkillCheck) {
                    setShowSkillCheck(false);
                } else {
                    onClose();
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside, { passive: true });
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose, isRenaming, showSkillCheck]);

    const handleRenameSubmit = () => {
        if (renameName.trim()) {
            onAction('rename', cache, { name: renameName.trim() });
        }
        setIsRenaming(false);
    };

    const handleSkillCheckSubmit = () => {
        onAction('setSkillCheck', cache, {
            skillCheck: { skill: skillCheckSkill, dc: parseInt(skillCheckDC) || 15 }
        });
        setShowSkillCheck(false);
    };

    const handleClearSkillCheck = () => {
        onAction('setSkillCheck', cache, { skillCheck: null });
        setShowSkillCheck(false);
    };

    const SKILLS = [
        'acrobatics', 'animal handling', 'arcana', 'athletics', 'deception',
        'history', 'insight', 'intimidation', 'investigation', 'medicine',
        'nature', 'perception', 'performance', 'persuasion', 'religion',
        'sleight of hand', 'stealth', 'survival'
    ];

    return (
        <div
            ref={menuRef}
            className="token-context-menu"
            style={{
                position: 'absolute',
                left: `${position.x}px`,
                top: `${position.y}px`,
                zIndex: 10000,
                transform: `translate(-50%, -50%) ${isFlipped ? 'rotate(180deg)' : ''}`,
                minWidth: '220px',
                maxHeight: '400px',
                overflowY: 'auto'
            }}
        >
            {/* Header */}
            <div className="context-menu-header">
                {isRenaming ? (
                    <div style={{ display: 'flex', gap: '4px', width: '100%' }}>
                        <input
                            type="text"
                            value={renameName}
                            onChange={(e) => setRenameName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleRenameSubmit();
                                e.stopPropagation();
                            }}
                            autoFocus
                            style={{
                                flex: 1,
                                background: 'rgba(255,255,255,0.1)',
                                border: '1px solid #FFD700',
                                borderRadius: '3px',
                                color: '#fff',
                                padding: '2px 6px',
                                fontSize: '12px'
                            }}
                        />
                        <button
                            onClick={handleRenameSubmit}
                            style={{ background: 'none', border: 'none', color: '#4CAF50', cursor: 'pointer', fontSize: '14px' }}
                        >✓</button>
                        <button
                            onClick={() => setIsRenaming(false)}
                            style={{ background: 'none', border: 'none', color: '#f44336', cursor: 'pointer', fontSize: '14px' }}
                        >✗</button>
                    </div>
                ) : (
                    <>
                        <span className="entity-name">{cache.name || 'Item Cache'}</span>
                        <span className="entity-size">
                            {itemCount} item{itemCount !== 1 ? 's' : ''}
                            {cache.hidden ? ' (Hidden)' : ''}
                        </span>
                    </>
                )}
            </div>

            <div className="context-menu-items">
                {/* Skill Check Config (GM only) */}
                {showSkillCheck && isGM && (
                    <div style={{ padding: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
                            <select
                                value={skillCheckSkill}
                                onChange={(e) => setSkillCheckSkill(e.target.value)}
                                style={{
                                    flex: 1,
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    borderRadius: '3px',
                                    color: '#fff',
                                    padding: '3px',
                                    fontSize: '11px'
                                }}
                            >
                                {SKILLS.map(s => (
                                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                ))}
                            </select>
                            <span style={{ color: '#aaa', fontSize: '11px' }}>DC</span>
                            <input
                                type="number"
                                value={skillCheckDC}
                                onChange={(e) => setSkillCheckDC(e.target.value)}
                                min="1"
                                max="30"
                                style={{
                                    width: '40px',
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    borderRadius: '3px',
                                    color: '#fff',
                                    padding: '3px',
                                    fontSize: '11px',
                                    textAlign: 'center'
                                }}
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                                className="context-menu-item"
                                onClick={handleSkillCheckSubmit}
                                style={{ flex: 1, fontSize: '11px', color: '#4CAF50' }}
                            >Set</button>
                            {cache.skillCheck && (
                                <button
                                    className="context-menu-item"
                                    onClick={handleClearSkillCheck}
                                    style={{ flex: 1, fontSize: '11px', color: '#f44336' }}
                                >Clear</button>
                            )}
                        </div>
                    </div>
                )}

                {/* Item List */}
                {items.length > 0 && (
                    <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', maxHeight: '180px', overflowY: 'auto' }}>
                        {items.map((item, index) => (
                            <div
                                key={item.id}
                                className="context-menu-item"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    opacity: item.hidden ? 0.4 : 1,
                                    padding: '4px 8px',
                                    cursor: 'default'
                                }}
                            >
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1, overflow: 'hidden' }}>
                                    <span>{item.icon || '📦'}</span>
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                        {item.name}
                                    </span>
                                    {item.weight > 0 && (
                                        <span style={{ color: '#888', fontSize: '10px', flexShrink: 0 }}>{item.weight}lb</span>
                                    )}
                                </span>

                                {/* Item action buttons */}
                                <span style={{ display: 'flex', gap: '2px', flexShrink: 0 }}>
                                    {isGM && (
                                        <>
                                            {/* Reorder buttons */}
                                            {index > 0 && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAction('reorder', cache, { fromIndex: index, toIndex: index - 1 });
                                                    }}
                                                    style={{ background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '10px', padding: '0 2px' }}
                                                    title="Move up"
                                                >▲</button>
                                            )}
                                            {index < items.length - 1 && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAction('reorder', cache, { fromIndex: index, toIndex: index + 1 });
                                                    }}
                                                    style={{ background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '10px', padding: '0 2px' }}
                                                    title="Move down"
                                                >▼</button>
                                            )}
                                            {/* Toggle visibility */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onAction('toggleItemVisibility', cache, { itemId: item.id });
                                                }}
                                                style={{ background: 'none', border: 'none', color: item.hidden ? '#f44336' : '#4CAF50', cursor: 'pointer', fontSize: '12px', padding: '0 2px' }}
                                                title={item.hidden ? 'Show item' : 'Hide item'}
                                            >{item.hidden ? '🚫' : '👁️'}</button>
                                            {/* Remove item */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onAction('removeItem', cache, { itemId: item.id });
                                                }}
                                                style={{ background: 'none', border: 'none', color: '#f44336', cursor: 'pointer', fontSize: '12px', padding: '0 2px' }}
                                                title="Remove item"
                                            >🗑️</button>
                                        </>
                                    )}
                                    {/* Pickup button (all users) */}
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onAction('pickup', cache, { itemId: item.id });
                                        }}
                                        style={{ background: 'none', border: 'none', color: '#FFD700', cursor: 'pointer', fontSize: '12px', padding: '0 2px' }}
                                        title="Pick up item"
                                    >✋</button>
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {/* Loot All */}
                <button
                    className="context-menu-item"
                    onClick={(e) => {
                        e.stopPropagation();
                        onAction('lootAll', cache);
                        onClose();
                    }}
                >
                    <span style={{ marginRight: '8px' }}>🎒</span> Loot All ({itemCount})
                </button>

                {/* GM-only options */}
                {isGM && (
                    <>
                        <button
                            className="context-menu-item"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsRenaming(true);
                            }}
                        >
                            <span style={{ marginRight: '8px' }}>✏️</span> Rename Cache
                        </button>

                        <button
                            className="context-menu-item"
                            onClick={(e) => {
                                e.stopPropagation();
                                onAction('toggleVisibility', cache);
                            }}
                        >
                            <span style={{ marginRight: '8px' }}>{cache.hidden ? '👁️' : '🚫'}</span>
                            {cache.hidden ? 'Show Cache' : 'Hide Cache'}
                        </button>

                        <button
                            className="context-menu-item"
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowSkillCheck(!showSkillCheck);
                            }}
                        >
                            <span style={{ marginRight: '8px' }}>🔒</span>
                            {cache.skillCheck
                                ? `Skill Check: ${cache.skillCheck.skill} DC ${cache.skillCheck.dc}`
                                : 'Set Skill Check'}
                        </button>

                        <button
                            className="context-menu-item"
                            onClick={(e) => {
                                e.stopPropagation();
                                onAction('removeCache', cache);
                                onClose();
                            }}
                            style={{ color: '#f44336' }}
                        >
                            <span style={{ marginRight: '8px' }}>🗑️</span> Remove Cache
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default ItemCacheContextMenu;
