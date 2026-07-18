/**
 * Shared stronghold proposal with one contribution popup per player HUD.
 */

import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import HudPopup from '../RestPhase/HudPopup';
import { getBuilding, getBuildingCost } from './StrongholdBuildings';
import { getStrongholdTierRule } from './StrongholdUpgradeRules';
import './BuildProposalModal.css';

const EMPTY_CONTRIBUTION = { gold: 0, green: 0, blue: 0, red: 0 };
const RESOURCE_TYPES = ['gold', 'green', 'blue', 'red'];
const RESOURCE_ICONS = { gold: '💰', green: '🌿', blue: '💎', red: '🔴' };
const HUD_CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

const getCharacterGold = (character) => (
  character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0
);

const sumContributions = (contributions, excludedCharacterId = null) => {
  const totals = { ...EMPTY_CONTRIBUTION };
  Object.entries(contributions || {}).forEach(([characterId, contribution]) => {
    if (characterId === excludedCharacterId) return;
    RESOURCE_TYPES.forEach(resource => {
      totals[resource] += contribution?.[resource] || 0;
    });
  });
  return totals;
};

const getHudCorner = (element, fallbackIndex) => (
  HUD_CORNERS.find(corner => element?.classList.contains(corner)) || HUD_CORNERS[fallbackIndex] || 'bottomLeft'
);

const PlayerContributionPanel = ({
  character,
  contribution,
  available,
  costMet,
  vote,
  onChange,
  onMax,
  onReset,
  onVote
}) => {
  const portrait = character.images?.token || character.tokenPath || character.image;
  const hasContribution = RESOURCE_TYPES.some(resource => (contribution[resource] || 0) > 0);

  return (
    <div className="player-contribution-panel">
      <div className="player-contribution-identity">
        {portrait && <img src={portrait} alt="" />}
        <div>
          <strong>{character.name}</strong>
          <span>Your pledge</span>
        </div>
        <button
          type="button"
          className="player-reset-contribution"
          onClick={onReset}
          disabled={!hasContribution}
        >Reset</button>
      </div>

      <div className="player-resource-steppers">
        {RESOURCE_TYPES.map(resource => (
          <div key={resource} className={`player-resource-stepper ${resource}`}>
            <div className="player-resource-label">
              <span>{RESOURCE_ICONS[resource]}</span>
              <small>{available[resource]} available</small>
            </div>
            <div className="player-stepper-controls">
              <button
                type="button"
                onClick={() => onChange(resource, (contribution[resource] || 0) - 1)}
                disabled={(contribution[resource] || 0) <= 0}
                aria-label={`Remove one ${resource}`}
              >−</button>
              <strong>{contribution[resource] || 0}</strong>
              <button
                type="button"
                onClick={() => onChange(resource, (contribution[resource] || 0) + 1)}
                disabled={(contribution[resource] || 0) >= available[resource]}
                aria-label={`Add one ${resource}`}
              >+</button>
              <button
                type="button"
                className="player-max-btn"
                onClick={() => onMax(resource)}
                disabled={(contribution[resource] || 0) >= available[resource]}
              >Max</button>
            </div>
          </div>
        ))}
      </div>

      <div className={`player-proposal-vote ${costMet ? 'ready' : ''}`}>
        <span>{costMet ? 'Cast your vote' : 'Waiting for the required resources'}</span>
        <div>
          <button
            type="button"
            className={`yes ${vote === 'yes' ? 'active' : ''}`}
            onClick={() => onVote('yes')}
            disabled={!costMet}
            aria-pressed={vote === 'yes'}
          >Yes</button>
          <button
            type="button"
            className={`no ${vote === 'no' ? 'active' : ''}`}
            onClick={() => onVote('no')}
            disabled={!costMet}
            aria-pressed={vote === 'no'}
          >No</button>
        </div>
      </div>
    </div>
  );
};

const BuildProposalModal = ({
  buildingId,
  mode = 'build',
  currentTier = 0,
  targetTier = 1,
  onClose,
  onPropose,
  sponsorTokens,
  partyCharacterIds,
  characters
}) => {
  const building = getBuilding(buildingId);
  const cost = getBuildingCost(buildingId, targetTier);
  const [contributions, setContributions] = useState({});
  const [votes, setVotes] = useState({});
  const [hudAnchors, setHudAnchors] = useState({});
  const characterIdsKey = partyCharacterIds.join('|');

  const totalContributed = useMemo(() => sumContributions(contributions), [contributions]);
  const costMet = cost && RESOURCE_TYPES.every(resource => totalContributed[resource] >= cost[resource]);
  const allVoted = partyCharacterIds.every(characterId => votes[characterId] !== undefined);
  const isUpgrade = mode === 'upgrade';
  const targetTierRule = getStrongholdTierRule(buildingId, targetTier);

  const getCharacterTokens = (character) => (
    character?.inventory?.sponsorTokens || character?.sponsorTokens || sponsorTokens || EMPTY_CONTRIBUTION
  );

  useLayoutEffect(() => {
    const refreshAnchors = () => {
      const hudElements = [...document.querySelectorAll('.gauntlet-player-hud[data-character-id]')];
      const nextAnchors = {};
      partyCharacterIds.forEach(characterId => {
        const element = hudElements.find(hud => hud.dataset.characterId === String(characterId));
        if (element) nextAnchors[characterId] = { current: element };
      });

      setHudAnchors(previous => {
        const unchanged = partyCharacterIds.every(characterId =>
          previous[characterId]?.current === nextAnchors[characterId]?.current
        );
        return unchanged ? previous : nextAnchors;
      });
    };

    refreshAnchors();
    const observer = new MutationObserver(refreshAnchors);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [characterIdsKey]);

  useEffect(() => {
    if (!costMet && Object.keys(votes).length > 0) setVotes({});
  }, [costMet, votes]);

  const getAvailableResources = (characterId) => {
    const character = characters.find(entry => entry.id === characterId);
    const characterTokens = getCharacterTokens(character);
    const contributedByOthers = sumContributions(contributions, characterId);

    return {
      gold: Math.max(0, Math.min(
        getCharacterGold(character),
        (cost?.gold || 0) - contributedByOthers.gold
      )),
      green: Math.max(0, Math.min(
        characterTokens.green || 0,
        (sponsorTokens?.green || 0) - contributedByOthers.green,
        (cost?.green || 0) - contributedByOthers.green
      )),
      blue: Math.max(0, Math.min(
        characterTokens.blue || 0,
        (sponsorTokens?.blue || 0) - contributedByOthers.blue,
        (cost?.blue || 0) - contributedByOthers.blue
      )),
      red: Math.max(0, Math.min(
        characterTokens.red || 0,
        (sponsorTokens?.red || 0) - contributedByOthers.red,
        (cost?.red || 0) - contributedByOthers.red
      ))
    };
  };

  const handleContributionChange = (characterId, resource, requestedAmount) => {
    setContributions(previous => {
      const character = characters.find(entry => entry.id === characterId);
      if (!character) return previous;

      const current = previous[characterId] || EMPTY_CONTRIBUTION;
      const others = sumContributions(previous, characterId);
      const characterTokens = getCharacterTokens(character);
      const personalLimit = resource === 'gold'
        ? getCharacterGold(character)
        : (characterTokens[resource] || 0);
      const sharedLimit = resource === 'gold'
        ? personalLimit
        : Math.max(0, (sponsorTokens?.[resource] || 0) - others[resource]);
      const remainingCost = Math.max(0, (cost?.[resource] || 0) - others[resource]);
      const nextAmount = Math.max(0, Math.min(requestedAmount, personalLimit, sharedLimit, remainingCost));

      if (nextAmount === (current[resource] || 0)) return previous;
      return {
        ...previous,
        [characterId]: { ...current, [resource]: nextAmount }
      };
    });
  };

  const handleContributionReset = (characterId) => {
    setContributions(previous => {
      const current = previous[characterId];
      if (!current || !RESOURCE_TYPES.some(resource => (current[resource] || 0) > 0)) return previous;

      return {
        ...previous,
        [characterId]: { ...EMPTY_CONTRIBUTION }
      };
    });
  };

  const handleVote = (characterId, nextVote) => {
    setVotes(previous => {
      if (previous[characterId] !== nextVote) {
        return { ...previous, [characterId]: nextVote };
      }

      const updated = { ...previous };
      delete updated[characterId];
      return updated;
    });
  };

  const handleFinalize = () => {
    if (!costMet || !allVoted) return;
    const yesVotes = Object.values(votes).filter(vote => vote === 'yes').length;
    const noVotes = Object.values(votes).filter(vote => vote === 'no').length;

    const yesVotersContributed = partyCharacterIds
      .filter(characterId => votes[characterId] === 'yes')
      .every(characterId => RESOURCE_TYPES.some(
        resource => (contributions[characterId]?.[resource] || 0) > 0
      ));
    const proposalApproved = yesVotes > noVotes || (
      yesVotes > 0 && yesVotes === noVotes && yesVotersContributed
    );

    if (!proposalApproved) {
      alert('The party rejected the proposal. A tied vote passes only when every Yes voter contributed.');
      onClose();
      return;
    }

    onPropose({ buildingId, contributions, votes, mode, targetTier });
    onClose();
  };

  if (!building || !cost) return null;

  return (
    <>
      <div className="proposal-modal-overlay shared-proposal-overlay">
        <div className="proposal-modal shared-proposal-summary">
          <div className="proposal-header">
            <div className="building-summary">
              <span className="building-icon">{building.icon}</span>
              <div className="proposal-title-group">
                <h2 className="building-name">{building.name}</h2>
                <div className="proposal-subtitle">
                  {isUpgrade ? `Tier ${currentTier} → ${targetTier}` : 'New stronghold construction'}
                </div>
              </div>
            </div>
            <button className="close-button" onClick={onClose} aria-label="Cancel proposal">×</button>
          </div>

          <div className="shared-cost-ledger">
            {RESOURCE_TYPES.map(resource => (
              <div key={resource} className={totalContributed[resource] >= cost[resource] ? 'met' : ''}>
                <span>{RESOURCE_ICONS[resource]}</span>
                <strong>{totalContributed[resource]}</strong>
                <small>/ {cost[resource]}</small>
              </div>
            ))}
          </div>

          {targetTierRule && (
            <div className="shared-upgrade-preview">
              <strong>{targetTierRule.name}</strong>
              <span>{targetTierRule.summary}</span>
            </div>
          )}

          <div className="shared-character-ledger">
            {partyCharacterIds.map(characterId => {
              const character = characters.find(entry => entry.id === characterId);
              if (!character) return null;
              const pledge = contributions[characterId] || EMPTY_CONTRIBUTION;
              return (
                <div key={characterId} className="shared-character-row">
                  <strong>{character.name}</strong>
                  <span className="shared-character-resources">
                    {RESOURCE_TYPES.map(resource => (
                      <span key={resource}>{RESOURCE_ICONS[resource]} {pledge[resource] || 0}</span>
                    ))}
                  </span>
                  <span className={`shared-vote-status ${votes[characterId] || 'waiting'}`}>
                    {votes[characterId] === 'yes' ? 'Yes' : votes[characterId] === 'no' ? 'No' : costMet ? 'Vote pending' : 'Contributing'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="shared-proposal-footer">
            <span className={costMet ? 'ready' : ''}>
              {costMet ? `${Object.keys(votes).length}/${partyCharacterIds.length} votes cast` : 'Waiting for contributions'}
            </span>
            <div>
              <button className="secondary-button" onClick={onClose}>Cancel</button>
              <button className="primary-button" disabled={!costMet || !allVoted} onClick={handleFinalize}>
                {isUpgrade ? 'Approve Upgrade' : 'Begin Construction'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {partyCharacterIds.map((characterId, index) => {
        const character = characters.find(entry => entry.id === characterId);
        const anchorRef = hudAnchors[characterId];
        if (!character || !anchorRef) return null;
        const contribution = contributions[characterId] || EMPTY_CONTRIBUTION;
        const available = getAvailableResources(characterId);

        return (
          <HudPopup
            key={characterId}
            title={`${building.icon} ${isUpgrade ? 'Upgrade' : 'Build'} ${building.name}`}
            corner={getHudCorner(anchorRef.current, index)}
            onClose={() => {}}
            anchorRef={anchorRef}
            width={310}
            className="stronghold-contribution-popup"
            enableSounds={false}
            followHudScale={false}
            matchAnchorSize
            showCloseButton={false}
          >
            <PlayerContributionPanel
              character={character}
              contribution={contribution}
              available={available}
              costMet={costMet}
              vote={votes[characterId]}
              onChange={(resource, amount) => handleContributionChange(characterId, resource, amount)}
              onMax={resource => handleContributionChange(characterId, resource, Number.MAX_SAFE_INTEGER)}
              onReset={() => handleContributionReset(characterId)}
              onVote={vote => handleVote(characterId, vote)}
            />
          </HudPopup>
        );
      })}
    </>
  );
};

export default BuildProposalModal;
