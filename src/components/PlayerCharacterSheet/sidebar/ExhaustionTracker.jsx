import React from 'react';
import { useGame } from '../../../context/GameContext';

/**
 * ExhaustionTracker - Track exhaustion levels (0-6)
 * 2024 PHB rules: Cumulative condition.
 *   - D20 Tests reduced by 2 × Exhaustion level
 *   - Speed reduced by 5 × Exhaustion level ft
 *   - Death at level 6
 *   - Long Rest removes 1 level
 */
const ExhaustionTracker = ({ character }) => {
  const { dispatch } = useGame();

  const exhaustionLevel = character.exhaustion || 0;

  // 2024 exhaustion: cumulative effect description per level
  const getExhaustionEffect = (level) => {
    if (level === 0) return 'No exhaustion';
    if (level === 6) return 'Death';
    const penalty = level * 2;
    const speedReduction = level * 5;
    return `−${penalty} to d20 Tests, −${speedReduction} ft Speed`;
  };

  // Handle clicking a pip to set exhaustion level
  const handlePipClick = (level) => {
    // Toggle: if clicking current level, reduce to previous level
    const newLevel = exhaustionLevel === level ? level - 1 : level;

    dispatch({
      type: 'UPDATE_PC_EXHAUSTION',
      payload: {
        characterId: character.id,
        exhaustion: Math.max(0, newLevel)
      }
    });
  };

  // Get pip color based on level
  const getPipColor = (level) => {
    if (level === 0) return 'rgba(100, 100, 120, 0.3)';
    if (level <= 2) return 'rgba(234, 179, 8, 0.8)'; // Yellow
    if (level <= 4) return 'rgba(249, 115, 22, 0.8)'; // Orange
    return 'rgba(220, 38, 38, 0.8)'; // Red
  };

  // Render pips
  const renderPips = () => {
    const pips = [];
    for (let i = 1; i <= 6; i++) {
      const isActive = i <= exhaustionLevel;
      pips.push(
        <button
          key={i}
          className={`pc-sidebar-exhaustion-pip ${isActive ? 'active' : ''}`}
          onClick={() => handlePipClick(i)}
          title={getExhaustionEffect(i)}
          style={{
            backgroundColor: isActive ? getPipColor(i) : undefined
          }}
        >
          {i}
        </button>
      );
    }
    return pips;
  };

  return (
    <div className="pc-sidebar-exhaustion">
      <div className="pc-sidebar-exhaustion-header">
        <span className="pc-sidebar-exhaustion-label">Exhaustion</span>
        <span className="pc-sidebar-exhaustion-level">{exhaustionLevel}/6</span>
      </div>
      <div className="pc-sidebar-exhaustion-pips">
        {renderPips()}
      </div>
      {exhaustionLevel > 0 && (
        <div className="pc-sidebar-exhaustion-effect">
          {getExhaustionEffect(exhaustionLevel)}
        </div>
      )}
    </div>
  );
};

export default ExhaustionTracker;