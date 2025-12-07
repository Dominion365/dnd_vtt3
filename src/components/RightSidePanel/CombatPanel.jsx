import React, { useState, useRef } from 'react';
import { useDragScroll } from '../../hooks/useDragScroll';
import './CombatPanel.css';

const CombatPanel = ({
  combatants = [],
  currentTurn = 0,
  round = 0,
  isActive = false,
  onStartCombat,
  onEndCombat,
  onNextTurn,
  onAddCombatant,
  onRemoveCombatant,
  onUpdateHP,
  onAddCondition,
  onRemoveCondition,
  onReorder
}) => {
  const [selectedCombatant, setSelectedCombatant] = useState(null);
  const [editingHP, setEditingHP] = useState(null);
  const [hpValue, setHPValue] = useState('');
  const [contextMenu, setContextMenu] = useState(null);
  const initiativeTrackerRef = useRef(null);

  const sortedCombatants = [...combatants].sort((a, b) => b.initiative - a.initiative);

  // Initialize drag-to-scroll for initiative tracker
  const initiativeScroll = useDragScroll({
    containerRef: initiativeTrackerRef,
    enabled: true,
    friction: 0.95,
    threshold: 5,
    allowClickThrough: true,
    onDragStart: () => console.log('Initiative tracker drag started'),
    onDragEnd: () => console.log('Initiative tracker drag ended')
  });

  const handleHPEdit = (combatant) => {
    setEditingHP(combatant.id);
    setHPValue(combatant.hp.toString());
  };

  const handleHPSave = (combatant) => {
    const newHP = Math.max(0, Math.min(parseInt(hpValue) || 0, combatant.maxHp));
    onUpdateHP?.(combatant.id, newHP);
    setEditingHP(null);
  };

  const handleQuickHP = (combatant, amount) => {
    const newHP = Math.max(0, Math.min(combatant.hp + amount, combatant.maxHp));
    onUpdateHP?.(combatant.id, newHP);
  };

  const handleContextMenu = (e, combatant) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      combatant
    });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const getHPPercentage = (hp, maxHp) => {
    return (hp / maxHp) * 100;
  };

  const getHPBarColor = (percentage) => {
    if (percentage > 50) return 'var(--hp-healthy)';
    if (percentage > 25) return 'var(--hp-wounded)';
    return 'var(--hp-critical)';
  };

  const getCombatantTypeClass = (type) => {
    switch (type) {
      case 'player': return 'combatant-player';
      case 'enemy': return 'combatant-enemy';
      case 'npc': return 'combatant-npc';
      default: return '';
    }
  };

  React.useEffect(() => {
    const handleClick = () => closeContextMenu();
    if (contextMenu) {
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [contextMenu]);

  return (
    <div className="combat-panel">
      {/* Combat Controls */}
      <div className="combat-controls">
        <div className="combat-status">
          <div className="combat-state">
            <span className={`state-indicator ${isActive ? 'active' : 'inactive'}`}>
              {isActive ? '⚔️ Active' : '⏸️ Inactive'}
            </span>
            {isActive && <span className="round-number">Round {round}</span>}
          </div>
        </div>

        <div className="combat-actions">
          {!isActive ? (
            <button className="btn-start-combat" onClick={onStartCombat}>
              Start Combat
            </button>
          ) : (
            <>
              <button className="btn-next-turn" onClick={onNextTurn}>
                Next Turn
              </button>
              <button className="btn-end-combat" onClick={onEndCombat}>
                End Combat
              </button>
            </>
          )}
          <button className="btn-add-combatant" onClick={onAddCombatant}>
            ➕ Add
          </button>
        </div>

        {/* Action Economy Display */}
        {isActive && (
          <div className="action-economy">
            <div className="economy-item" title="Action">
              <span className="economy-icon">🗡️</span>
              <span className="economy-label">Action</span>
            </div>
            <div className="economy-item" title="Bonus Action">
              <span className="economy-icon">⚡</span>
              <span className="economy-label">Bonus</span>
            </div>
            <div className="economy-item" title="Reaction">
              <span className="economy-icon">🛡️</span>
              <span className="economy-label">Reaction</span>
            </div>
            <div className="economy-item" title="Movement">
              <span className="economy-icon">👣</span>
              <span className="economy-label">Move</span>
            </div>
          </div>
        )}
      </div>

      {/* Initiative Tracker */}
      <div
        className="initiative-tracker fablecraft-scrollbar"
        ref={initiativeTrackerRef}
        tabIndex={0} // Enable keyboard navigation
        aria-label="Combat initiative tracker"
      >
        {sortedCombatants.length === 0 ? (
          <div className="no-combatants">
            <p>No combatants in initiative</p>
            <p className="hint">Add combatants to start tracking combat</p>
          </div>
        ) : (
          sortedCombatants.map((combatant, index) => {
            const isCurrentTurn = isActive && index === currentTurn;
            const hpPercentage = getHPPercentage(combatant.hp, combatant.maxHp);
            const isDead = combatant.hp <= 0;

            return (
              <div
                key={combatant.id}
                className={`combatant-card ${getCombatantTypeClass(combatant.type)} ${
                  isCurrentTurn ? 'current-turn' : ''
                } ${isDead ? 'dead' : ''} ${
                  selectedCombatant === combatant.id ? 'selected' : ''
                }`}
                onClick={() => setSelectedCombatant(combatant.id)}
                onContextMenu={(e) => handleContextMenu(e, combatant)}
              >
                {/* Portrait */}
                <div className="combatant-portrait">
                  {combatant.portrait ? (
                    <img src={combatant.portrait} alt={combatant.name} />
                  ) : (
                    <div className="portrait-placeholder">
                      {combatant.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="combatant-info">
                  <div className="combatant-header">
                    <span className="combatant-name">{combatant.name}</span>
                    <span className="combatant-initiative">{combatant.initiative}</span>
                  </div>

                  {/* HP Bar */}
                  <div className="combatant-hp">
                    <div className="hp-bar-container">
                      <div
                        className="hp-bar-fill"
                        style={{
                          width: `${hpPercentage}%`,
                          backgroundColor: getHPBarColor(hpPercentage)
                        }}
                      />
                    </div>
                    {editingHP === combatant.id ? (
                      <div className="hp-edit">
                        <input
                          type="number"
                          value={hpValue}
                          onChange={(e) => setHPValue(e.target.value)}
                          onBlur={() => handleHPSave(combatant)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleHPSave(combatant);
                            if (e.key === 'Escape') setEditingHP(null);
                          }}
                          autoFocus
                          min="0"
                          max={combatant.maxHp}
                        />
                        <span>/{combatant.maxHp}</span>
                      </div>
                    ) : (
                      <div className="hp-display" onClick={() => handleHPEdit(combatant)}>
                        <span className="hp-current">{combatant.hp}</span>
                        <span className="hp-separator">/</span>
                        <span className="hp-max">{combatant.maxHp}</span>
                      </div>
                    )}
                  </div>

                  {/* Stats & Conditions */}
                  <div className="combatant-stats">
                    <div className="stat-item" title="Armor Class">
                      <span className="stat-label">AC</span>
                      <span className="stat-value">{combatant.ac || 10}</span>
                    </div>
                    {combatant.conditions && combatant.conditions.length > 0 && (
                      <div className="conditions">
                        {combatant.conditions.map((condition, i) => (
                          <span
                            key={i}
                            className="condition-icon"
                            title={condition}
                          >
                            {getConditionIcon(condition)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick HP Controls */}
                  {!isDead && (
                    <div className="quick-hp-controls">
                      <button
                        className="hp-btn damage"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickHP(combatant, -5);
                        }}
                        title="Damage 5"
                      >
                        -5
                      </button>
                      <button
                        className="hp-btn damage"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickHP(combatant, -10);
                        }}
                        title="Damage 10"
                      >
                        -10
                      </button>
                      <button
                        className="hp-btn heal"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickHP(combatant, 5);
                        }}
                        title="Heal 5"
                      >
                        +5
                      </button>
                      <button
                        className="hp-btn heal"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickHP(combatant, 10);
                        }}
                        title="Heal 10"
                      >
                        +10
                      </button>
                    </div>
                  )}
                </div>

                {/* Remove Button */}
                <button
                  className="btn-remove-combatant"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveCombatant?.(combatant.id);
                  }}
                  title="Remove from initiative"
                >
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="combatant-context-menu"
          style={{
            position: 'fixed',
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`
          }}
        >
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, -5);
            closeContextMenu();
          }}>
            Damage 5
          </button>
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, -10);
            closeContextMenu();
          }}>
            Damage 10
          </button>
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, 5);
            closeContextMenu();
          }}>
            Heal 5
          </button>
          <button onClick={() => {
            handleQuickHP(contextMenu.combatant, 10);
            closeContextMenu();
          }}>
            Heal 10
          </button>
          <div className="menu-separator" />
          <button onClick={() => {
            onAddCondition?.(contextMenu.combatant.id);
            closeContextMenu();
          }}>
            Add Condition
          </button>
          <button onClick={() => {
            onRemoveCondition?.(contextMenu.combatant.id);
            closeContextMenu();
          }}>
            Remove Condition
          </button>
          <div className="menu-separator" />
          <button
            className="menu-danger"
            onClick={() => {
              onRemoveCombatant?.(contextMenu.combatant.id);
              closeContextMenu();
            }}
          >
            Remove from Combat
          </button>
        </div>
      )}
    </div>
  );
};

function getConditionIcon(condition) {
  const icons = {
    blinded: '🙈',
    charmed: '💖',
    deafened: '🙉',
    frightened: '😱',
    grappled: '🤝',
    incapacitated: '😵',
    invisible: '👻',
    paralyzed: '⚡',
    petrified: '🗿',
    poisoned: '☠️',
    prone: '⬇️',
    restrained: '⛓️',
    stunned: '💫',
    unconscious: '😴',
    exhaustion: '😓',
    concentrating: '🧠'
  };
  return icons[condition.toLowerCase()] || '❓';
}

export default CombatPanel;