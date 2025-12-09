/**
 * RestPhaseScreen.jsx - Central Rest Phase Interface (Arena Preparation Hall)
 * 
 * This is the main central hub displayed during the rest phase between fights.
 * It shows wave info, party status, modifiers, and the "Begin Combat" button.
 * Supports rotation for shared table play.
 */

import React, { useState, useMemo } from 'react';
import { useGame } from '../../../context/GameContext';
import { useGauntletOptional } from '../../../context/GauntletContext';
import { GAUNTLET_MODIFIERS } from '../GauntletModifiers';
import { getAllFactions } from '../FactionData';
import { getStandingLabel, getStandingColor, getHostileFactions } from '../FactionMissions';
import './RestPhaseScreen.css';

/**
 * Overview Tab - Shows wave info and next encounter preview
 */
const OverviewTab = ({ wave, nextWaveTheme, partyMembers }) => {
  const totalGold = partyMembers.reduce((sum, pc) => {
    return sum + (pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0);
  }, 0);
  
  return (
    <div className="rest-overview-tab">
      <div className="rest-overview-wave">
        <div className="wave-number">Wave {wave}</div>
        <div className="wave-subtitle">Arena Preparation Hall</div>
      </div>
      
      {nextWaveTheme && (
        <div className="rest-next-encounter">
          <div className="next-encounter-label">Next Challenge:</div>
          <div className="next-encounter-theme">{nextWaveTheme}</div>
        </div>
      )}
      
      <div className="rest-party-summary">
        <div className="party-summary-item">
          <span className="summary-icon">👥</span>
          <span className="summary-value">{partyMembers.length}</span>
          <span className="summary-label">Champions</span>
        </div>
        <div className="party-summary-item">
          <span className="summary-icon">💰</span>
          <span className="summary-value">{totalGold}</span>
          <span className="summary-label">Gold</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Party Status Tab - Shows all party members' health and conditions
 */
const PartyStatusTab = ({ members }) => {
  return (
    <div className="rest-party-tab">
      {members.length === 0 ? (
        <div className="rest-empty-state">
          <div className="rest-empty-state-icon">👥</div>
          <div>No party members</div>
        </div>
      ) : (
        <div className="party-members-list">
          {members.map(member => {
            const hp = member.hitPoints?.current || 0;
            const maxHp = member.hitPoints?.max || 1;
            const hpPercent = Math.round((hp / maxHp) * 100);
            const conditions = member.conditions || [];
            
            return (
              <div key={member.id} className="party-member-card">
                <div className="member-portrait">
                  <img 
                    src={member.images?.token || member.tokenPath || '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp'}
                    alt={member.name}
                    onError={(e) => {
                      e.target.src = '/assets/characterportraits/character_portraits_hero_tokens/fighter_male_human_token.webp';
                    }}
                  />
                </div>
                <div className="member-info">
                  <div className="member-name">{member.name}</div>
                  <div className="member-class">{member.race} {member.class}</div>
                  <div className="member-hp">
                    <div className="hp-bar">
                      <div 
                        className={`hp-fill ${hpPercent <= 25 ? 'critical' : hpPercent <= 50 ? 'injured' : ''}`}
                        style={{ width: `${hpPercent}%` }}
                      />
                    </div>
                    <span className="hp-text">{hp}/{maxHp}</span>
                  </div>
                  {conditions.length > 0 && (
                    <div className="member-conditions">
                      {conditions.map((cond, i) => (
                        <span key={i} className="condition-badge">{cond}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/**
 * Modifiers Tab - Select challenge modifiers for extra rewards
 */
const ModifiersTab = ({ selectedModifiers, onToggleModifier, rewardBonus }) => {
  return (
    <div className="rest-modifiers-tab">
      <div className="modifiers-header">
        <span className="modifiers-title">Challenge Modifiers</span>
        <span className="modifiers-bonus">Reward Bonus: +{(rewardBonus * 100).toFixed(0)}%</span>
      </div>
      <p className="modifiers-desc">Select modifiers to increase difficulty and rewards.</p>
      
      <div className="modifiers-grid">
        {GAUNTLET_MODIFIERS.map(mod => {
          const isSelected = selectedModifiers.includes(mod.id);
          return (
            <div
              key={mod.id}
              className={`modifier-card ${isSelected ? 'selected' : ''}`}
              onClick={() => onToggleModifier(mod.id)}
            >
              <div className="mod-header">
                <span className="mod-name">{mod.name}</span>
                <span className="mod-bonus">+{mod.rewardMult * 100}%</span>
              </div>
              <div className="mod-desc">{mod.description}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Factions Tab - View faction standings
 */
const FactionsTab = ({ factionStandings }) => {
  const factions = getAllFactions();
  const hostileFactions = getHostileFactions(factionStandings);
  const [expandedFaction, setExpandedFaction] = useState(null);
  
  return (
    <div className="rest-factions-tab">
      {hostileFactions.length > 0 && (
        <div className="factions-warning">
          <span className="warning-icon">⚔️</span>
          <span className="warning-text">
            {hostileFactions.length} faction(s) are hostile! Champions may appear.
          </span>
        </div>
      )}
      
      <div className="factions-grid">
        {factions.map(faction => {
          const standing = factionStandings[faction.id] || 10;
          const standingLabel = getStandingLabel(standing);
          const standingColor = getStandingColor(standing);
          const isHostile = standing <= -50;
          const isExpanded = expandedFaction === faction.id;
          
          return (
            <div
              key={faction.id}
              className={`faction-card ${isHostile ? 'hostile' : ''} ${isExpanded ? 'expanded' : ''}`}
              onClick={() => setExpandedFaction(isExpanded ? null : faction.id)}
              style={{ '--faction-glow': faction.colors?.glow }}
            >
              <img 
                src={faction.image} 
                alt={faction.name}
                className="faction-card-image"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <div className="faction-card-content">
                <div className="faction-card-name">{faction.shortName}</div>
                <div className="faction-card-theme">{faction.theme}</div>
                <div className="faction-card-standing">
                  <span 
                    className="standing-label"
                    style={{ 
                      backgroundColor: `${standingColor}20`,
                      color: standingColor,
                      border: `1px solid ${standingColor}40`
                    }}
                  >
                    {standingLabel}
                  </span>
                  <span className="standing-value">{standing}</span>
                </div>
              </div>
              
              {isExpanded && (
                <div className="faction-details-expanded">
                  <div className="faction-leader">
                    {faction.leader?.title} {faction.leader?.name}
                  </div>
                  <div className="faction-greeting">
                    "{faction.dialogue?.greeting || 'Welcome, champion.'}"
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * RestPhaseScreen - Main central rest phase interface
 */
const RestPhaseScreen = ({ 
  onStartCombat, 
  onShop, 
  onRest,
  isRotated = false,
  onRotate
}) => {
  const { state } = useGame();
  
  // Try to use GauntletContext if available, but don't require it
  // useGauntletOptional returns null if GauntletProvider is not available
  const gauntlet = useGauntletOptional();
  
  const [activeTab, setActiveTab] = useState('overview');
  
  // Get gauntlet state
  const wave = gauntlet?.state?.wave || state.gauntletState?.wave || 1;
  const nextWaveTheme = gauntlet?.state?.nextWaveTheme || state.gauntletState?.nextWaveTheme || null;
  const selectedModifiers = gauntlet?.state?.selectedModifiers || state.gauntletState?.selectedModifiers || [];
  const factionStandings = gauntlet?.state?.factionStandings || state.gauntletState?.factionStandings || {};
  const sponsorTokens = gauntlet?.state?.sponsorTokens || state.gauntletState?.sponsorTokens || 0;
  
  // Get party members
  const partyMembers = useMemo(() => {
    return Array.from(state.playerCharacters?.values() || []);
  }, [state.playerCharacters]);
  
  // Calculate total gold
  const totalGold = useMemo(() => {
    return partyMembers.reduce((sum, pc) => {
      return sum + (pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0);
    }, 0);
  }, [partyMembers]);
  
  // Calculate reward multiplier
  const rewardBonus = useMemo(() => {
    return selectedModifiers.reduce((sum, modId) => {
      const mod = GAUNTLET_MODIFIERS.find(m => m.id === modId);
      return sum + (mod ? mod.rewardMult : 0);
    }, 0);
  }, [selectedModifiers]);
  
  // Handle modifier toggle
  const handleToggleModifier = (modId) => {
    if (gauntlet?.toggleModifier) {
      gauntlet.toggleModifier(modId);
    }
  };
  
  // Check for hostile factions
  const hostileFactions = getHostileFactions(factionStandings);
  
  return (
    <div className={`rest-phase-screen ${isRotated ? 'rotated' : ''}`}>
      {/* Header */}
      <div className="rest-screen-header">
        <h2 className="rest-screen-title">⚔️ Arena Preparation Hall</h2>
        <div className="rest-screen-stats">
          <span className="rest-stat-badge">Wave: {wave}</span>
          <span className="rest-stat-badge gold">💰 {totalGold} GP</span>
          <span className="rest-stat-badge token">🎫 {sponsorTokens} Tokens</span>
          <span className="rest-stat-badge bonus">📈 +{(rewardBonus * 100).toFixed(0)}%</span>
        </div>
        {onRotate && (
          <button className="rest-rotate-btn" onClick={onRotate} title="Rotate screen">
            🔄
          </button>
        )}
      </div>
      
      {/* Alerts */}
      {nextWaveTheme && (
        <div className="rest-alert">
          <span className="alert-icon">⚠️</span>
          <span className="alert-text">Next Encounter: <strong>{nextWaveTheme}</strong></span>
        </div>
      )}
      
      {hostileFactions.length > 0 && (
        <div className="rest-alert danger">
          <span className="alert-icon">⚔️</span>
          <span className="alert-text">
            <strong>Warning:</strong> {hostileFactions.length} faction(s) are hostile!
          </span>
        </div>
      )}
      
      {/* Tab Navigation */}
      <div className="rest-screen-tabs">
        <button 
          className={`rest-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📋 Overview
        </button>
        <button 
          className={`rest-tab ${activeTab === 'party' ? 'active' : ''}`}
          onClick={() => setActiveTab('party')}
        >
          👥 Party
        </button>
        <button 
          className={`rest-tab ${activeTab === 'modifiers' ? 'active' : ''}`}
          onClick={() => setActiveTab('modifiers')}
        >
          ⚡ Modifiers
        </button>
        <button 
          className={`rest-tab ${activeTab === 'factions' ? 'active' : ''}`}
          onClick={() => setActiveTab('factions')}
        >
          🏛️ Factions
        </button>
      </div>
      
      {/* Tab Content */}
      <div className="rest-screen-content">
        {activeTab === 'overview' && (
          <OverviewTab 
            wave={wave} 
            nextWaveTheme={nextWaveTheme}
            partyMembers={partyMembers}
          />
        )}
        {activeTab === 'party' && (
          <PartyStatusTab members={partyMembers} />
        )}
        {activeTab === 'modifiers' && (
          <ModifiersTab 
            selectedModifiers={selectedModifiers}
            onToggleModifier={handleToggleModifier}
            rewardBonus={rewardBonus}
          />
        )}
        {activeTab === 'factions' && (
          <FactionsTab factionStandings={factionStandings} />
        )}
      </div>
      
      {/* Action Buttons */}
      <div className="rest-screen-actions">
        <button className="rest-action-btn primary big" onClick={onStartCombat}>
          ⚔️ Begin Fight
        </button>
        <div className="rest-action-row">
          <button className="rest-action-btn secondary" onClick={onShop}>
            💰 Shop / Gear
          </button>
          <button className="rest-action-btn secondary" onClick={onRest}>
            💤 Rest / Heal
          </button>
          <button className="rest-action-btn secondary">
            👏 Crowd Favor
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestPhaseScreen;
