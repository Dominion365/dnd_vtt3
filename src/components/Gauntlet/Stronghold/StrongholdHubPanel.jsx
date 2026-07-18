/**
 * StrongholdHubPanel.jsx - Main interface for Player Stronghold/Base system
 */

import React, { useState } from 'react';
import { useGauntletOptional } from '../../../context/GauntletContext';
import { useGame } from '../../../context/GameContext/GameProvider';
import {
  getAllBuildings,
  getLockedBuildings,
  isBuildingUnlocked,
  getBuildingEffects,
  getBuilding,
  getBuildingCost
} from './StrongholdBuildings';
import BuildingCard from './BuildingCard';
import BuildProposalModal from './BuildProposalModal';
import SkillPointPopup from './SkillPointPopup';
import SigningCeremonyPopup from './SigningCeremonyPopup';
import StrongholdCavernMap from './StrongholdCavernMap';
import StrongholdActivitiesPanel from './StrongholdActivitiesPanel';
import './StrongholdHubPanel.css';

const EMPTY_TOKENS = { green: 0, blue: 0, red: 0 };
const TEST_TOKENS = { green: 999, blue: 999, red: 999 };
const TEST_GOLD_PER_CHARACTER = 9999;
const HUD_CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

const normalizeTokens = (tokens) => {
  if (!tokens || typeof tokens !== 'object') {
    return EMPTY_TOKENS;
  }

  return {
    green: tokens.green || 0,
    blue: tokens.blue || 0,
    red: tokens.red || 0
  };
};

const getCharacterGold = (character) => {
  if (!character) return 0;
  return character.inventory?.gold || character.inventory?.gp || character.gold || 0;
};

const sumContributionResources = (contributions) => {
  const totals = { gold: 0, green: 0, blue: 0, red: 0 };

  Object.values(contributions || {}).forEach((contribution) => {
    totals.gold += contribution.gold || 0;
    totals.green += contribution.green || 0;
    totals.blue += contribution.blue || 0;
    totals.red += contribution.red || 0;
  });

  return totals;
};

const contributionMeetsCost = (totals, cost) => {
  return (
    totals.gold >= (cost?.gold || 0) &&
    totals.green >= (cost?.green || 0) &&
    totals.blue >= (cost?.blue || 0) &&
    totals.red >= (cost?.red || 0)
  );
};

const toGoldValue = (resources) => {
  return (
    (resources.gold || 0) +
    ((resources.green || 0) * 4) +
    ((resources.blue || 0) * 4) +
    ((resources.red || 0) * 4)
  );
};

const getCharacterHudCorner = (gameState, character) => {
  if (!character) return null;
  if (HUD_CORNERS.includes(character.hudCorner)) return character.hudCorner;
  if (HUD_CORNERS.includes(character.hudPosition)) return character.hudPosition;

  return HUD_CORNERS.find(
    (corner) => gameState.gauntletHudSettings?.[corner]?.assignedCharacterId === character.id
  ) || null;
};

const StrongholdHubPanel = () => {
  const gauntlet = useGauntletOptional();
  const { state: gameState, dispatch } = useGame();

  const gauntletState = gauntlet?.state || {
    builtBuildings: {},
    maxBuildings: 10,
    sponsorTokens: EMPTY_TOKENS,
    partyCharacterIds: [],
    factionStandings: {},
    battlesWonWithoutFleeing: 0,
    completedSecretGoals: [],
    completedRestEncounters: {},
    wave: 1,
    buildingRecords: {},
    pendingSkillPoints: {},
    activeSigningCeremony: null
  };

  const [filter, setFilter] = useState('all');
  const [proposal, setProposal] = useState(null);
  const isStrongholdTestMode = import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('strongholdTest') === '1';
  const strongholdTierTest = isStrongholdTestMode
    ? Number(new URLSearchParams(window.location.search).get('strongholdTierTest') || 0)
    : 0;

  const allPlayerCharacters = Array.from(gameState.playerCharacters?.values() || []).filter(
    (character) => character?.id && !character.loading
  );
  const candidatePartyCharacterIds = gauntletState.partyCharacterIds?.length
    ? gauntletState.partyCharacterIds
    : allPlayerCharacters.map((character) => character.id);
  const partyCharacters = allPlayerCharacters.filter((character) => candidatePartyCharacterIds.includes(character.id));
  const partyCharacterIds = partyCharacters.map((character) => character.id);

  const allBuildings = getAllBuildings();
  const builtBuildings = strongholdTierTest > 0
    ? Object.fromEntries(allBuildings.map(building => [building.id, { tier: Math.min(3, strongholdTierTest) }]))
    : (gauntletState.builtBuildings || {});
  const builtBuildingIds = Object.keys(builtBuildings);
  const sponsorTokens = normalizeTokens(gauntletState.sponsorTokens);
  const partyGold = partyCharacters.reduce((sum, character) => sum + getCharacterGold(character), 0);
  const effectiveSponsorTokens = isStrongholdTestMode ? TEST_TOKENS : sponsorTokens;
  const effectivePartyGold = isStrongholdTestMode
    ? partyCharacters.length * TEST_GOLD_PER_CHARACTER
    : partyGold;
  const effectiveMaxBuildings = isStrongholdTestMode ? allBuildings.length : gauntletState.maxBuildings;
  const canUseBuilding = (buildingId) => (
    isStrongholdTestMode || isBuildingUnlocked(buildingId, gauntletState)
  );
  const lockedBuildings = isStrongholdTestMode ? [] : getLockedBuildings(gauntletState);
  const proposalCharacters = isStrongholdTestMode
    ? partyCharacters.map(character => ({
        ...character,
        gold: TEST_GOLD_PER_CHARACTER,
        sponsorTokens: TEST_TOKENS,
        inventory: {
          ...character.inventory,
          gold: TEST_GOLD_PER_CHARACTER,
          gp: TEST_GOLD_PER_CHARACTER,
          sponsorTokens: TEST_TOKENS
        }
      }))
    : partyCharacters;

  const getFilteredBuildings = () => {
    if (filter === 'built') {
      return allBuildings.filter((building) => builtBuildingIds.includes(building.id));
    }

    if (filter === 'available') {
      return allBuildings.filter(
        (building) => !builtBuildingIds.includes(building.id) && canUseBuilding(building.id)
      );
    }

    if (filter === 'locked') {
      return lockedBuildings.filter((building) => !builtBuildingIds.includes(building.id));
    }

    return allBuildings;
  };

  const getActiveEffects = () => {
    const effects = [];

    Object.entries(builtBuildings).forEach(([buildingId, buildingData]) => {
      const buildingEffects = getBuildingEffects(buildingId, buildingData.tier);
      buildingEffects.forEach((effect) => {
        effects.push({
          buildingId,
          buildingName: getBuilding(buildingId)?.name,
          ...effect
        });
      });
    });

    return effects;
  };

  const openBuildProposal = (buildingId) => {
    setProposal({
      buildingId,
      mode: 'build',
      currentTier: 0,
      targetTier: 1
    });
  };

  const openUpgradeProposal = (buildingId) => {
    const currentTier = builtBuildings[buildingId]?.tier || 1;
    const building = getBuilding(buildingId);

    if (!building || currentTier >= building.maxTier) {
      return;
    }

    setProposal({
      buildingId,
      mode: 'upgrade',
      currentTier,
      targetTier: currentTier + 1
    });
  };

  const closeProposal = () => {
    setProposal(null);
  };

  const spendCharacterGold = (contributions) => {
    Object.entries(contributions || {}).forEach(([characterId, contribution]) => {
      const amount = contribution.gold || 0;
      if (amount <= 0) return;

      const character = gameState.playerCharacters?.get?.(characterId);
      if (!character) return;

      const currentGold = getCharacterGold(character);
      const nextGold = Math.max(0, currentGold - amount);

      dispatch({
        type: 'UPDATE_PC_FIELD',
        payload: {
          characterId,
          path: 'inventory',
          value: {
            ...character.inventory,
            gold: nextGold,
            gp: nextGold
          }
        }
      });

      dispatch({
        type: 'UPDATE_PC_FIELD',
        payload: {
          characterId,
          path: 'gold',
          value: nextGold
        }
      });
    });
  };

  const handleProposalApproved = ({ buildingId, contributions, votes, mode, targetTier }) => {
    if (!gauntlet?.dispatch) {
      alert('Stronghold state is unavailable right now.');
      return;
    }

    const cost = getBuildingCost(buildingId, targetTier);
    const totals = sumContributionResources(contributions);

    if (!cost || !contributionMeetsCost(totals, cost)) {
      alert('The proposal does not meet the resource cost.');
      return;
    }

    const overspentGold = !isStrongholdTestMode && Object.entries(contributions || {}).some(([characterId, contribution]) => {
      const character = gameState.playerCharacters?.get?.(characterId);
      return (contribution.gold || 0) > getCharacterGold(character);
    });

    if (overspentGold) {
      alert('One or more characters no longer have enough gold for their pledged amount.');
      return;
    }

    if (
      !isStrongholdTestMode && (
        totals.green > sponsorTokens.green ||
        totals.blue > sponsorTokens.blue ||
        totals.red > sponsorTokens.red
      )
    ) {
      alert('The party does not have enough sponsor tokens for this proposal.');
      return;
    }

    if (mode === 'build' && builtBuildingIds.length >= effectiveMaxBuildings) {
      alert(`The stronghold has already reached its ${effectiveMaxBuildings} building limit.`);
      return;
    }

    if (!isStrongholdTestMode) spendCharacterGold(contributions);

    if (!isStrongholdTestMode && (totals.green || totals.blue || totals.red)) {
      gauntlet.dispatch({
        type: 'SPEND_SPONSOR_TOKENS',
        payload: {
          green: totals.green,
          blue: totals.blue,
          red: totals.red
        }
      });
    }

    if (mode === 'build') {
      const proposalId = `proposal_${Date.now()}`;

      gauntlet.dispatch({
        type: 'PROPOSE_BUILD',
        payload: { proposalId, buildingId, bypassLimit: isStrongholdTestMode }
      });

      Object.entries(contributions || {}).forEach(([characterId, contribution]) => {
        gauntlet.dispatch({
          type: 'CONTRIBUTE_TO_BUILD',
          payload: {
            proposalId,
            characterId,
            contribution
          }
        });
      });

      Object.entries(votes || {}).forEach(([characterId, vote]) => {
        gauntlet.dispatch({
          type: 'VOTE_ON_BUILD',
          payload: {
            proposalId,
            characterId,
            vote
          }
        });
      });

      gauntlet.dispatch({
        type: 'COMPLETE_BUILD',
        payload: { proposalId, tier: targetTier }
      });

      gauntlet.recordBuildingContribution?.(buildingId, contributions, toGoldValue(cost));
    } else {
      gauntlet.dispatch({
        type: 'UPGRADE_BUILDING',
        payload: {
          buildingId,
          newTier: targetTier
        }
      });
    }

    closeProposal();
  };

  const activeEffects = getActiveEffects();
  const filteredBuildings = getFilteredBuildings();
  const buildingsUsed = builtBuildingIds.length;
  const pendingSkillPointEntries = Object.entries(gauntletState.pendingSkillPoints || {});
  const activeSkillPointEntry = pendingSkillPointEntries[0] || null;
  const activeSkillCharacter = activeSkillPointEntry
    ? gameState.playerCharacters?.get?.(activeSkillPointEntry[0])
    : null;
  const activeSkillAward = activeSkillPointEntry ? activeSkillPointEntry[1] : null;
  const activeBuildingRecord = activeSkillAward?.buildingId
    ? gauntletState.buildingRecords?.[activeSkillAward.buildingId]
    : null;
  const activeSkillRank = activeBuildingRecord?.contributors?.find(
    (entry) => entry.charId === activeSkillCharacter?.id
  )?.rank || 'gold';
  const activeSkillHudCorner = getCharacterHudCorner(gameState, activeSkillCharacter);
  const isActiveSkillWinnerAtTop = activeSkillHudCorner === 'topLeft' || activeSkillHudCorner === 'topRight';

  const handleConfirmSkillPoints = (allocations) => {
    if (!activeSkillCharacter) return;

    const updatedBonuses = { ...(activeSkillCharacter.strongholdSkillBonuses || {}) };
    const updatedSkills = { ...(activeSkillCharacter.skills || {}) };

    Object.entries(allocations || {}).forEach(([skillId, points]) => {
      if (!points) return;

      updatedBonuses[skillId] = (updatedBonuses[skillId] || 0) + points;

      const currentSkill = updatedSkills[skillId] || { bonus: 0 };
      if (typeof currentSkill === 'number') {
        updatedSkills[skillId] = currentSkill + points;
      } else {
        updatedSkills[skillId] = {
          ...currentSkill,
          bonus: (currentSkill.bonus || 0) + points
        };
      }
    });

    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: activeSkillCharacter.id,
        path: 'strongholdSkillBonuses',
        value: updatedBonuses
      }
    });

    dispatch({
      type: 'UPDATE_PC_FIELD',
      payload: {
        characterId: activeSkillCharacter.id,
        path: 'skills',
        value: updatedSkills
      }
    });
  };

  const signingCeremony = gauntletState.activeSigningCeremony;
  const signingRecord = signingCeremony?.buildingId
    ? gauntletState.buildingRecords?.[signingCeremony.buildingId]
    : null;
  const signingCharacter = signingCeremony?.winnerId
    ? gameState.playerCharacters?.get?.(signingCeremony.winnerId)
    : null;
  const signingBuilding = signingCeremony?.buildingId
    ? getBuilding(signingCeremony.buildingId)
    : null;

  return (
    <div className="stronghold-hub-panel">
      {isStrongholdTestMode && (
        <div className="stronghold-test-banner">
          Test mode: all chambers unlocked, resources are not spent
        </div>
      )}
      <div className="stronghold-header">
        <div className="stronghold-title">
          <span className="title-icon">🏰</span>
          <h1>Player Stronghold</h1>
        </div>
        <div className="stronghold-stats">
          <div className="stat-item">
            <span className="stat-label">Buildings</span>
            <span className="stat-value">{buildingsUsed} / {effectiveMaxBuildings}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active Effects</span>
            <span className="stat-value">{activeEffects.length}</span>
          </div>
        </div>
      </div>

      <div className="resources-bar">
        <div className="resource-item gold">
          <span className="resource-icon">💰</span>
          <span className="resource-amount">{effectivePartyGold}</span>
          <span className="resource-label">Gold</span>
        </div>
        <div className="resource-item green">
          <span className="resource-icon">🌿</span>
          <span className="resource-amount">{effectiveSponsorTokens.green}</span>
          <span className="resource-label">Green</span>
        </div>
        <div className="resource-item blue">
          <span className="resource-icon">💎</span>
          <span className="resource-amount">{effectiveSponsorTokens.blue}</span>
          <span className="resource-label">Blue</span>
        </div>
        <div className="resource-item red">
          <span className="resource-icon">🔴</span>
          <span className="resource-amount">{effectiveSponsorTokens.red}</span>
          <span className="resource-label">Red</span>
        </div>
      </div>

      <StrongholdCavernMap
        buildings={allBuildings}
        builtBuildings={builtBuildings}
        isBuildingUnlocked={canUseBuilding}
        onBuild={openBuildProposal}
        onUpgrade={openUpgradeProposal}
      />

      <StrongholdActivitiesPanel
        builtBuildings={builtBuildings}
        characters={partyCharacters}
        sponsorTokens={sponsorTokens}
        activities={gauntletState.strongholdActivities || {}}
        gauntletDispatch={gauntlet.dispatch}
        gameDispatch={dispatch}
        addCrowdFavor={gauntlet.addCrowdFavor}
        wave={gauntletState.wave}
      />

      <div className="active-effects-section">
        <h2 className="section-title">Active Building Effects</h2>
        <div className="effects-grid">
          {activeEffects.map((effect, index) => (
            <div key={`${effect.buildingId}-${effect.type}-${index}`} className="active-effect-card">
              <span className="effect-building">{effect.buildingName}</span>
              <span className="effect-type">{effect.type}</span>
              <span className="effect-desc">{effect.description}</span>
            </div>
          ))}
          {activeEffects.length === 0 && (
            <div className="no-effects">
              No structures are active yet. Open a chamber on the map to start shaping the cavern.
            </div>
          )}
        </div>
      </div>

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
          Available ({allBuildings.filter((building) => !builtBuildingIds.includes(building.id) && canUseBuilding(building.id)).length})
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
          Locked ({lockedBuildings.length})
        </button>
      </div>

      <div className="buildings-grid">
        {filteredBuildings.map((building) => {
          const isBuilt = builtBuildingIds.includes(building.id);
          const builtTier = builtBuildings[building.id]?.tier || 1;

          return (
            <BuildingCard
              key={building.id}
              buildingId={building.id}
              builtTier={builtTier}
              isBuilt={isBuilt}
              isAvailable={isBuilt || canUseBuilding(building.id)}
              onClick={() => openBuildProposal(building.id)}
              onUpgradeClick={() => openUpgradeProposal(building.id)}
            />
          );
        })}
      </div>

      {buildingsUsed >= effectiveMaxBuildings && (
        <div className="build-limit-warning">
          Maximum building limit ({effectiveMaxBuildings}) reached.
        </div>
      )}

      {proposal && (
        <BuildProposalModal
          buildingId={proposal.buildingId}
          mode={proposal.mode}
          currentTier={proposal.currentTier}
          targetTier={proposal.targetTier}
          onClose={closeProposal}
          onPropose={handleProposalApproved}
          partyGold={effectivePartyGold}
          sponsorTokens={effectiveSponsorTokens}
          partyCharacterIds={partyCharacterIds}
          characters={proposalCharacters}
        />
      )}

      {activeSkillCharacter && activeSkillAward && (
        <SkillPointPopup
          key={`${activeSkillCharacter.id}-${activeSkillAward.buildingId}`}
          character={activeSkillCharacter}
          pointsToAssign={activeSkillAward.points || 2}
          source={activeSkillAward.source}
          rank={activeSkillRank}
          buildingName={getBuilding(activeSkillAward.buildingId)?.name || ''}
          isRotated={isActiveSkillWinnerAtTop}
          onConfirm={handleConfirmSkillPoints}
          onClose={() => {}}
        />
      )}

      {signingCeremony && signingCharacter && signingRecord && signingBuilding && (
        <SigningCeremonyPopup
          key={`${signingCeremony.buildingId}-${signingCeremony.winnerId}`}
          character={signingCharacter}
          buildingId={signingCeremony.buildingId}
          buildingName={signingBuilding.name}
          contribution={signingRecord.contributors?.find((entry) => entry.charId === signingCharacter.id)?.contribution || 0}
          overbid={signingRecord.overbid || 0}
          onSign={() => {}}
          onSkip={() => {}}
        />
      )}
    </div>
  );
};

export default StrongholdHubPanel;
