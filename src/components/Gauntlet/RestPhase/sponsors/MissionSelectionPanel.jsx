/**
 * MissionSelectionPanel.jsx
 * Personal mission selection UI for the Gauntlet rest phase
 * Allows players to browse and select missions from different categories
 */

import React, { useState, useMemo, memo, useCallback } from 'react';
import { useGame } from '../../../../context/GameContext';
import HudPopup from '../HudPopup';
import {
  PERSONAL_MISSIONS,
  GROUP_MISSIONS,
  getAvailablePersonalMissions,
  getAvailableGroupMissions,
  getMissionsForFaction,
  getDifficultyColor,
  getDifficultyLabel,
  getMissionById,
  formatMissionProgress
} from './MissionData';
import './MissionSelectionPanel.css';

/**
 * Mission categories for organization
 */
const MISSION_CATEGORIES = [
  { id: 'kill', name: 'Kill Missions', icon: '💀', types: ['kill_count', 'first_kill'] },
  { id: 'damage', name: 'Damage Missions', icon: '💥', types: ['damage_dealt', 'single_attack_damage'] },
  { id: 'survival', name: 'Survival Missions', icon: '❤️', types: ['no_damage_taken', 'conscious_at_end', 'hp_percentage_end'] },
  { id: 'style', name: 'Style Missions', icon: '⭐', types: ['critical_hits', 'showboat_success', 'no_misses'] },
  { id: 'tactical', name: 'Tactical Missions', icon: '🎯', types: ['conditions_applied', 'no_ally_downed', 'healing_dealt'] },
  { id: 'magic', name: 'Magic Missions', icon: '✨', types: ['spells_cast', 'spell_kills'] },
  { id: 'stealth', name: 'Stealth Missions', icon: '🗡️', types: ['hidden_kill', 'times_hidden'] },
  { id: 'loot', name: 'Loot Missions', icon: '💰', types: ['items_looted', 'kills_without_damage'] }
];

/**
 * MissionRow - Single mission display row
 */
const MissionRow = memo(({ 
  mission, 
  isSelected, 
  isLocked, 
  onSelect,
  showRewards = true 
}) => {
  const handleClick = useCallback(() => {
    if (!isLocked) {
      onSelect(mission);
    }
  }, [isLocked, onSelect, mission]);

  return (
    <div 
      className={`mission-row ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''}`}
      onClick={handleClick}
      role="button"
      tabIndex={isLocked ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <span className="mission-row-icon">{mission.icon}</span>
      <div className="mission-row-info">
        <div className="mission-row-name">{mission.name}</div>
        <div className="mission-row-desc">{mission.shortDescription}</div>
      </div>
      <span 
        className="mission-row-difficulty" 
        style={{ color: getDifficultyColor(mission.difficulty) }}
        title={`Difficulty: ${mission.difficulty}`}
      >
        {getDifficultyLabel(mission.difficulty)}
      </span>
      {showRewards && (
        <div className="mission-row-rewards">
          {mission.rewards?.crowdFavor && (
            <span className="reward-badge favor" title="Crowd Favor Reward">
              🏟️+{mission.rewards.crowdFavor}
            </span>
          )}
          {mission.rewards?.gold && (
            <span className="reward-badge gold" title="Gold Reward">
              💰+{mission.rewards.gold}
            </span>
          )}
        </div>
      )}
      <div className="mission-row-action">
        {isLocked ? (
          <span className="locked-badge">🔒</span>
        ) : isSelected ? (
          <span className="selected-badge">✓</span>
        ) : (
          <button className="select-btn touch-target">+</button>
        )}
      </div>
    </div>
  );
});

MissionRow.displayName = 'MissionRow';

/**
 * MissionCategory - Collapsible category section
 */
const MissionCategory = memo(({ 
  category, 
  missions, 
  selectedMissionId,
  lockedMissionIds,
  onSelectMission,
  defaultExpanded = false
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (missions.length === 0) return null;

  return (
    <div className={`mission-category ${expanded ? 'expanded' : 'collapsed'}`}>
      <div 
        className="category-header"
        onClick={() => setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded(!expanded);
          }
        }}
      >
        <span className="category-icon">{category.icon}</span>
        <span className="category-name">{category.name}</span>
        <span className="category-count">({missions.length})</span>
        <span className="category-arrow">{expanded ? '▼' : '▶'}</span>
      </div>
      {expanded && (
        <div className="category-missions">
          {missions.map(mission => (
            <MissionRow
              key={mission.id}
              mission={mission}
              isSelected={selectedMissionId === mission.id}
              isLocked={lockedMissionIds.includes(mission.id)}
              onSelect={onSelectMission}
            />
          ))}
        </div>
      )}
    </div>
  );
});

MissionCategory.displayName = 'MissionCategory';

/**
 * CurrentMissionDisplay - Shows currently selected mission
 */
const CurrentMissionDisplay = memo(({ missionData, onCancel, inCombat }) => {
  if (!missionData) {
    return (
      <div className="current-mission none">
        <span className="no-mission-icon">🎯</span>
        <span className="no-mission-text">No mission selected</span>
      </div>
    );
  }

  const mission = getMissionById(missionData.selectedMissionId);
  if (!mission) return null;

  return (
    <div className="current-mission active">
      <div className="current-mission-header">
        <span className="current-mission-icon">{mission.icon}</span>
        <div className="current-mission-info">
          <div className="current-mission-name">{mission.name}</div>
          <div className="current-mission-progress">
            {formatMissionProgress(mission, missionData.progress)}
          </div>
        </div>
        {missionData.lockedIn && (
          <span className="locked-in-badge" title="Mission locked for combat">🔒</span>
        )}
      </div>
      {!inCombat && !missionData.lockedIn && (
        <button 
          className="cancel-mission-btn touch-target"
          onClick={onCancel}
          title="Cancel mission"
        >
          ✕ Cancel
        </button>
      )}
    </div>
  );
});

CurrentMissionDisplay.displayName = 'CurrentMissionDisplay';

/**
 * MissionDetailPopup - Shows full mission details on long press or hover
 */
const MissionDetailPopup = memo(({ mission, onClose }) => {
  if (!mission) return null;

  return (
    <div className="mission-detail-popup" onClick={onClose}>
      <div className="mission-detail-content" onClick={e => e.stopPropagation()}>
        <div className="mission-detail-header">
          <span className="mission-detail-icon">{mission.icon}</span>
          <h3 className="mission-detail-name">{mission.name}</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="mission-detail-description">
          {mission.description}
        </div>

        <div className="mission-detail-difficulty">
          <span className="label">Difficulty:</span>
          <span 
            className="value"
            style={{ color: getDifficultyColor(mission.difficulty) }}
          >
            {getDifficultyLabel(mission.difficulty)} ({mission.difficulty})
          </span>
        </div>

        <div className="mission-detail-rewards">
          <h4>🏆 Rewards:</h4>
          <ul>
            {mission.rewards?.crowdFavor && (
              <li>🏟️ +{mission.rewards.crowdFavor} Crowd Favor</li>
            )}
            {mission.rewards?.gold && (
              <li>💰 +{mission.rewards.gold} Gold</li>
            )}
            {mission.rewards?.crowdFavorAll && (
              <li>🏟️ +{mission.rewards.crowdFavorAll} Crowd Favor (All)</li>
            )}
            {mission.rewards?.partyGold && (
              <li>💰 +{mission.rewards.partyGold} Party Gold</li>
            )}
          </ul>
        </div>

        <div className="mission-detail-penalties">
          <h4>⚠️ Failure Penalties:</h4>
          <ul>
            {mission.penalties?.crowdFavor && (
              <li>🏟️ {mission.penalties.crowdFavor} Crowd Favor</li>
            )}
            {mission.penalties?.factionStanding && (
              <li>📉 {mission.penalties.factionStanding} Faction Standing</li>
            )}
            {mission.penalties?.crowdFavorAll && (
              <li>🏟️ {mission.penalties.crowdFavorAll} Crowd Favor (All)</li>
            )}
            {mission.penalties?.factionStandingAll && (
              <li>📉 {mission.penalties.factionStandingAll} Faction Standing (All)</li>
            )}
          </ul>
        </div>

        {mission.factionAffinity?.length > 0 && (
          <div className="mission-detail-factions">
            <span className="label">Faction Affinity:</span>
            <span className="value">{mission.factionAffinity.join(', ')}</span>
          </div>
        )}
      </div>
    </div>
  );
});

MissionDetailPopup.displayName = 'MissionDetailPopup';

/**
 * MissionSelectionPanel - Main component
 */
const MissionSelectionPanel = memo(({ 
  corner, 
  character,
  onClose,
  isGroup = false,
  onProposeGroupMission,
  hudRef
}) => {
  const { state, dispatch } = useGame();
  const [filter, setFilter] = useState('all'); // 'all', 'easy', 'medium', 'hard'
  const [detailMission, setDetailMission] = useState(null);
  const [longPressTimer, setLongPressTimer] = useState(null);

  const factionStandings = state.gauntletState?.factionStandings || {};
  const inCombat = state.combatState === 'active';
  
  // Get current mission data
  const currentMissionData = useMemo(() => {
    if (isGroup) {
      return state.gauntletState?.missionState?.groupMission;
    }
    return state.gauntletState?.missionState?.personalMissions?.[character?.id];
  }, [state.gauntletState?.missionState, character?.id, isGroup]);

  // Get available missions based on faction standings
  const availableMissions = useMemo(() => {
    if (isGroup) {
      return getAvailableGroupMissions(factionStandings);
    }
    return getAvailablePersonalMissions(factionStandings);
  }, [factionStandings, isGroup]);

  // Filter missions by difficulty
  const filteredMissions = useMemo(() => {
    if (filter === 'all') return availableMissions;
    return availableMissions.filter(m => m.difficulty === filter);
  }, [availableMissions, filter]);

  // Organize missions by category
  const missionsByCategory = useMemo(() => {
    const result = {};
    MISSION_CATEGORIES.forEach(cat => {
      result[cat.id] = filteredMissions.filter(mission => 
        cat.types.includes(mission.trigger?.type)
      );
    });
    // Add uncategorized missions
    const categorizedTypes = MISSION_CATEGORIES.flatMap(c => c.types);
    result.other = filteredMissions.filter(mission => 
      !categorizedTypes.includes(mission.trigger?.type)
    );
    return result;
  }, [filteredMissions]);

  // Locked mission IDs (missions already completed or unavailable)
  const lockedMissionIds = useMemo(() => {
    // For now, no missions are locked - this could be expanded later
    return [];
  }, []);

  // Handle mission selection
  const handleSelectMission = useCallback((mission) => {
    if (inCombat) return;
    
    if (isGroup) {
      // For group missions, propose the mission for voting
      if (onProposeGroupMission) {
        onProposeGroupMission(mission);
      }
    } else {
      // For personal missions, select directly
      dispatch({
        type: 'SELECT_PERSONAL_MISSION',
        payload: {
          characterId: character?.id,
          missionId: mission.id,
          factionId: mission.factionAffinity?.[0] || null
        }
      });
    }
  }, [dispatch, character?.id, inCombat, isGroup, onProposeGroupMission]);

  // Handle mission cancellation
  const handleCancelMission = useCallback(() => {
    if (inCombat) return;
    
    if (isGroup) {
      dispatch({
        type: 'CANCEL_GROUP_MISSION',
        payload: { applyPenalty: false }
      });
    } else {
      dispatch({
        type: 'CANCEL_PERSONAL_MISSION',
        payload: {
          characterId: character?.id,
          applyPenalty: false
        }
      });
    }
  }, [dispatch, character?.id, inCombat, isGroup]);

  // Long press handling for mission details
  const handleMissionLongPressStart = useCallback((mission) => {
    const timer = setTimeout(() => {
      setDetailMission(mission);
    }, 500);
    setLongPressTimer(timer);
  }, []);

  const handleMissionLongPressEnd = useCallback(() => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
    }
  }, [longPressTimer]);

  return (
    <HudPopup
      title={isGroup ? "👥 Group Mission" : "🎯 Personal Mission"}
      corner={corner}
      onClose={onClose}
      enableSounds={false}
      uiScale={1}
      followHudScale={false}
      anchorRef={hudRef}
      matchAnchorSize
      className="rest-activity-hud-popup"
      popupId={`mission-selection-${character?.id || corner}`}
    >
      <div className="mission-selection-panel">
        {/* Current Mission */}
        <div className="current-mission-section">
          <h4 className="section-title">Current Mission</h4>
          <CurrentMissionDisplay 
            missionData={currentMissionData}
            onCancel={handleCancelMission}
            inCombat={inCombat}
          />
        </div>

        {/* Filters */}
        <div className="mission-filters">
          <button 
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button 
            className={`filter-btn easy ${filter === 'easy' ? 'active' : ''}`}
            onClick={() => setFilter('easy')}
          >
            ⭐ Easy
          </button>
          <button 
            className={`filter-btn medium ${filter === 'medium' ? 'active' : ''}`}
            onClick={() => setFilter('medium')}
          >
            ⭐⭐ Medium
          </button>
          <button 
            className={`filter-btn hard ${filter === 'hard' ? 'active' : ''}`}
            onClick={() => setFilter('hard')}
          >
            ⭐⭐⭐ Hard
          </button>
        </div>

        {/* Mission Categories */}
        <div className="missions-list">
          {MISSION_CATEGORIES.map((category, index) => (
            <MissionCategory
              key={category.id}
              category={category}
              missions={missionsByCategory[category.id] || []}
              selectedMissionId={currentMissionData?.selectedMissionId}
              lockedMissionIds={lockedMissionIds}
              onSelectMission={handleSelectMission}
              defaultExpanded={index === 0}
            />
          ))}
          
          {/* Other uncategorized missions */}
          {missionsByCategory.other?.length > 0 && (
            <MissionCategory
              category={{ id: 'other', name: 'Other Missions', icon: '📋' }}
              missions={missionsByCategory.other}
              selectedMissionId={currentMissionData?.selectedMissionId}
              lockedMissionIds={lockedMissionIds}
              onSelectMission={handleSelectMission}
              defaultExpanded={false}
            />
          )}
        </div>

        {/* Combat warning */}
        {inCombat && (
          <div className="combat-warning">
            ⚔️ Cannot change missions during combat
          </div>
        )}

        {/* Mission Detail Popup */}
        {detailMission && (
          <MissionDetailPopup 
            mission={detailMission}
            onClose={() => setDetailMission(null)}
          />
        )}
      </div>
    </HudPopup>
  );
});

MissionSelectionPanel.displayName = 'MissionSelectionPanel';

export default MissionSelectionPanel;
