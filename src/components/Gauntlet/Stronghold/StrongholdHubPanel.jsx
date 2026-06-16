/**
 * StrongholdHubPanel.jsx - Main interface for Player Stronghold/Base system
 */

import React, { useState, useEffect } from 'react';
import { useGauntletOptional } from '../../../context/GauntletContext';
import { useGame } from '../../../context/GameContext/GameProvider';
import {
  getAllBuildings,
  getAvailableBuildings,
  getLockedBuildings,
  isBuildingUnlocked,
  canUpgradeBuilding,
  getBuildingEffects,
  getBuilding,
  getBuildingCost
} from './StrongholdBuildings';
import BuildingCard from './BuildingCard';
import BuildProposalModal from './BuildProposalModal';
import './StrongholdHubPanel.css';

const StrongholdHubPanel = () => {
  const gauntlet = useGauntletOptional();
  const { state: gameState, dispatch } = useGame();
  
  // Get gauntlet state safely, with defaults if not available
  const gauntletState = gauntlet?.state || {
    builtBuildings: {},
    maxBuildings: 10,
    partyGold: 0,
    sponsorTokens: { green: 0, blue: 0, red: 0 },
    partyCharacterIds: [],
    factionStandings: {},
    battlesWonWithoutFleeing: 0,
    completedSecretGoals: [],
    completedRestEncounters: {},
    wave: 1
  };
  const gauntletDispatch = gauntlet?.dispatch || (() => {});
  
  const [filter, setFilter] = useState('all'); // 'all' | 'available' | 'built' | 'locked'
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [showProposalModal, setShowProposalModal] = useState(false);

  const {
    builtBuildings,
    maxBuildings,
    partyGold,
    sponsorTokens
  } = gauntletState;

  const { characters } = gameState;

  const allBuildings = getAllBuildings();
  const builtBuildingIds = Object.keys(builtBuildings);
  
  // Get characters for contribution system
  const partyCharacters = characters.filter(c => 
    gauntletState.partyCharacterIds.includes(c.id)
  );

  // Filter buildings based on current filter
  const getFilteredBuildings = () => {
    switch (filter) {
      case 'available':
        return getAvailableBuildings(gauntletState, builtBuildingIds);
      case 'built':
        return allBuildings.filter(b => builtBuildingIds.includes(b.id));
      case 'locked':
        return getLockedBuildings(gauntletState).filter(b => !builtBuildingIds.includes(b.id));
      default:
        return allBuildings;
    }
  };

  const handleBuildClick = (buildingId) => {
    const building = getBuilding(buildingId);
    if (!building) return;

    setSelectedBuilding(buildingId);
    
    // Start the active proposal to trigger contribution popups at each player's HUD (blind bid mode)
    // Use GameContext dispatch since HUDs may not have access to GauntletContext
    dispatch({
      type: 'SET_ACTIVE_PROPOSAL',
      payload: {
        buildingId,
        contributions: {},
        confirmedPlayers: [],
        votes: {},
        phase: 'contributing',
        startedAt: Date.now()
      }
    });
    
    // Also update GauntletContext if available
    if (gauntlet?.startActiveProposal) {
      gauntlet.startActiveProposal(buildingId);
    }
    
    setShowProposalModal(true);
  };

  const handlePropose = ({ buildingId, contributions, votes }) => {
    const proposalId = `proposal_${Date.now()}`;
    
    gauntletDispatch({
      type: 'PROPOSE_BUILD',
      payload: { proposalId, buildingId }
    });

    // Add contributions for each character
    Object.entries(contributions).forEach(([charId, contrib]) => {
      const gold = contrib.gold || 0;
      const green = contrib.green || 0;
      const blue = contrib.blue || 0;
      const red = contrib.red || 0;

      // Deduct resources from character
      // Note: This would need proper GameContext integration
      // For now, we'll just track it in the proposal
      
      gauntletDispatch({
        type: 'CONTRIBUTE_TO_BUILD',
        payload: {
          proposalId,
          characterId: charId,
          contribution: { gold, green, blue, red }
        }
      });
    });

    // Record votes
    Object.entries(votes).forEach(([charId, vote]) => {
      gauntletDispatch({
        type: 'VOTE_ON_BUILD',
        payload: {
          proposalId,
          characterId: charId,
          vote
        }
      });
    });

    // Complete the build
    gauntletDispatch({
      type: 'COMPLETE_BUILD',
      payload: { proposalId, tier: 1 }
    });

    setShowProposalModal(false);
    setSelectedBuilding(null);
  };

  const handleUpgradeClick = (buildingId) => {
    const currentTier = builtBuildings[buildingId]?.tier || 1;
    const building = getBuilding(buildingId);
    
    if (!building || currentTier >= building.maxTier) return;

    const upgradeCost = getBuildingCost(buildingId, currentTier + 1);
    
    // Check if can afford
    const canAfford = (
      gauntletState.partyGold >= (upgradeCost?.gold || 0) &&
      (sponsorTokens.green || 0) >= (upgradeCost?.green || 0) &&
      (sponsorTokens.blue || 0) >= (upgradeCost?.blue || 0) &&
      (sponsorTokens.red || 0) >= (upgradeCost?.red || 0)
    );

    if (!canAfford) {
      alert('Not enough resources to upgrade!');
      return;
    }

    // Deduct resources (simplified - would need proper character resource management)
    gauntletDispatch({
      type: 'SPEND_GOLD',
      payload: upgradeCost.gold
    });

    gauntletDispatch({
      type: 'UPGRADE_BUILDING',
      payload: {
        buildingId,
        newTier: currentTier + 1
      }
    });
  };

  const getActiveEffects = () => {
    const effects = [];
    Object.entries(builtBuildings).forEach(([buildingId, buildingData]) => {
      const buildingEffects = getBuildingEffects(buildingId, buildingData.tier);
      buildingEffects.forEach(effect => {
        effects.push({
          buildingId,
          buildingName: getBuilding(buildingId)?.name,
          ...effect
        });
      });
    });
    return effects;
  };

  const filteredBuildings = getFilteredBuildings();
  const activeEffects = getActiveEffects();
  const buildingsUsed = builtBuildingIds.length;
  const buildingsRemaining = maxBuildings - buildingsUsed;

  return (
    <div className="stronghold-hub-panel">
      {/* Header */}
      <div className="stronghold-header">
        <div className="stronghold-title">
          <span className="title-icon">🏰</span>
          <h1>Player Stronghold</h1>
        </div>
        <div className="stronghold-stats">
          <div className="stat-item">
            <span className="stat-label">Buildings:</span>
            <span className="stat-value">
              {buildingsUsed} / {maxBuildings}
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active Effects:</span>
            <span className="stat-value">{activeEffects.length}</span>
          </div>
        </div>
      </div>

      {/* Resources Display */}
      <div className="resources-bar">
        <div className="resource-item gold">
          <span className="resource-icon">💰</span>
          <span className="resource-amount">{partyGold}</span>
          <span className="resource-label">Gold</span>
        </div>
        <div className="resource-item green">
          <span className="resource-icon">🌿</span>
          <span className="resource-amount">{sponsorTokens.green || 0}</span>
          <span className="resource-label">Green</span>
        </div>
        <div className="resource-item blue">
          <span className="resource-icon">💎</span>
          <span className="resource-amount">{sponsorTokens.blue || 0}</span>
          <span className="resource-label">Blue</span>
        </div>
        <div className="resource-item red">
          <span className="resource-icon">🔴</span>
          <span className="resource-amount">{sponsorTokens.red || 0}</span>
          <span className="resource-label">Red</span>
        </div>
      </div>

      {/* Active Effects Summary */}
      <div className="active-effects-section">
        <h2 className="section-title">Active Building Effects</h2>
        <div className="effects-grid">
          {activeEffects.map((effect, index) => (
            <div key={index} className="active-effect-card">
              <span className="effect-building">{effect.buildingName}</span>
              <span className="effect-type">{effect.type}</span>
              <span className="effect-desc">{effect.description}</span>
            </div>
          ))}
          {activeEffects.length === 0 && (
            <div className="no-effects">
              No buildings constructed yet. Build buildings to gain powerful bonuses!
            </div>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs">
        <button 
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Buildings ({allBuildings.length})
        </button>
        <button 
          className={`filter-tab ${filter === 'available' ? 'active' : ''}`}
          onClick={() => setFilter('available')}
        >
          Available ({getAvailableBuildings(gauntletState, builtBuildingIds).length})
        </button>
        <button 
          className={`filter-tab ${filter === 'built' ? 'active' : ''}`}
          onClick={() => setFilter('built')}
        >
          Built ({builtBuildingIds.length})
        </button>
        <button 
          className={`filter-tab ${filter === 'locked' ? 'active' : ''}`}
          onClick={() => setFilter('locked')}
        >
          Locked ({getLockedBuildings(gauntletState).length})
        </button>
      </div>

      {/* Buildings Grid */}
      <div className="buildings-grid">
        {filteredBuildings.map(building => {
          const isBuilt = builtBuildingIds.includes(building.id);
          const isAvailable = isBuildingUnlocked(building.id, gauntletState);
          const builtTier = builtBuildings[building.id]?.tier || 1;

          return (
            <BuildingCard
              key={building.id}
              buildingId={building.id}
              builtTier={builtTier}
              isBuilt={isBuilt}
              isAvailable={isAvailable}
              onClick={() => !isBuilt && handleBuildClick(building.id)}
              onUpgradeClick={() => handleUpgradeClick(building.id)}
            />
          );
        })}
      </div>

      {/* Build Limit Warning */}
      {buildingsUsed >= maxBuildings && (
        <div className="build-limit-warning">
          ⚠️ Maximum building limit ({maxBuildings}) reached!
        </div>
      )}

      {/* Proposal Modal */}
      {showProposalModal && selectedBuilding && (
        <BuildProposalModal
          buildingId={selectedBuilding}
          onClose={() => {
            setShowProposalModal(false);
            setSelectedBuilding(null);
            // Clear the active proposal to close contribution popups at each player's HUD
            // Use GameContext dispatch since HUDs read from there
            dispatch({ type: 'CLEAR_ACTIVE_PROPOSAL' });
            if (gauntlet?.clearActiveProposal) {
              gauntlet.clearActiveProposal();
            }
          }}
          onPropose={handlePropose}
          onContribute={() => {}}
          onVote={() => {}}
          partyGold={partyGold}
          sponsorTokens={sponsorTokens}
          partyCharacterIds={gauntletState.partyCharacterIds}
          characters={partyCharacters}
        />
      )}
    </div>
  );
};

export default StrongholdHubPanel;
