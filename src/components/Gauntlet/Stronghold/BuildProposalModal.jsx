/**
 * BuildProposalModal.jsx - Modal for proposing, contributing to, and voting on buildings
 */

import React, { useState, useEffect } from 'react';
import { getBuilding, getBuildingCost } from './StrongholdBuildings';
import './BuildProposalModal.css';

const BuildProposalModal = ({ 
  buildingId,
  onClose,
  onPropose,
  onContribute,
  onVote,
  partyGold,
  sponsorTokens,
  partyCharacterIds,
  characters // Full character objects from GameContext
}) => {
  const building = getBuilding(buildingId);
  const [phase, setPhase] = useState('contribute'); // 'contribute' | 'vote'
  const [contributions, setContributions] = useState({});
  const [votes, setVotes] = useState({});
  const [totalContributed, setTotalContributed] = useState({ gold: 0, green: 0, blue: 0, red: 0 });

  const cost = getBuildingCost(buildingId);

  // Calculate total contributions
  useEffect(() => {
    const totals = { gold: 0, green: 0, blue: 0, red: 0 };
    Object.values(contributions).forEach(c => {
      totals.gold += c.gold || 0;
      totals.green += c.green || 0;
      totals.blue += c.blue || 0;
      totals.red += c.red || 0;
    });
    setTotalContributed(totals);
  }, [contributions]);

  const canAfford = (resourceType, amount) => {
    switch (resourceType) {
      case 'gold': return partyGold >= amount;
      case 'green': return (sponsorTokens.green || 0) >= amount;
      case 'blue': return (sponsorTokens.blue || 0) >= amount;
      case 'red': return (sponsorTokens.red || 0) >= amount;
      default: return false;
    }
  };

  // Helper to get character's gold from inventory
  // This checks multiple sources to handle the gold discrepancy issue
  const getCharacterGold = (character) => {
    if (!character) return 0;
    
    // Check token data first
    const tokenGold = character?.inventory?.gold || character?.inventory?.gp || character?.gold || 0;
    
    // If we have access to state through props or context, check playerCharacters Map
    // For now, we'll use the character object passed in, which should be from the correct source
    return tokenGold;
  };

  // Helper to get character's sponsor tokens
  const getCharacterTokens = (character) => {
    // First check character-level tokens, then fall back to gauntlet-level tokens divided by party size
    if (character?.sponsorTokens) {
      return character.sponsorTokens;
    }
    // If no individual tokens, characters share the party pool equally for display
    // But validation should allow contributing up to the party's total
    return {
      green: sponsorTokens?.green || 0,
      blue: sponsorTokens?.blue || 0,
      red: sponsorTokens?.red || 0
    };
  };

  const handleContributionChange = (characterId, resourceType, amount) => {
    const currentContribution = contributions[characterId] || { gold: 0, green: 0, blue: 0, red: 0 };
    const character = characters.find(c => c.id === characterId);
    
    if (!character) return;

    // Check if character can afford this contribution
    const charGold = getCharacterGold(character);
    const charTokens = getCharacterTokens(character);

    let newAmount = amount;
    
    // Validate against character's resources
    if (resourceType === 'gold' && newAmount > charGold) {
      newAmount = charGold;
    }
    if (resourceType === 'green' && newAmount > (charTokens.green || 0)) {
      newAmount = charTokens.green || 0;
    }
    if (resourceType === 'blue' && newAmount > (charTokens.blue || 0)) {
      newAmount = charTokens.blue || 0;
    }
    if (resourceType === 'red' && newAmount > (charTokens.red || 0)) {
      newAmount = charTokens.red || 0;
    }

    setContributions({
      ...contributions,
      [characterId]: {
        ...currentContribution,
        [resourceType]: newAmount
      }
    });
  };

  const isCostMet = () => {
    return (
      totalContributed.gold >= cost.gold &&
      totalContributed.green >= cost.green &&
      totalContributed.blue >= cost.blue &&
      totalContributed.red >= cost.red
    );
  };

  // Token value conversion: tokens = 4 gold, gold = 1
  const TOKEN_VALUE = 4;
  const GOLD_VALUE = 1;

  const calculateContributionValue = (contrib) => {
    const gold = (contrib.gold || 0) * GOLD_VALUE;
    const green = (contrib.green || 0) * TOKEN_VALUE;
    const blue = (contrib.blue || 0) * TOKEN_VALUE;
    const red = (contrib.red || 0) * TOKEN_VALUE;
    return gold + green + blue + red;
  };

  const getDecidingVoter = () => {
    const primaryResource = building.primaryResource;
    
    // Calculate total contribution value for each character
    const charValues = Object.entries(contributions).map(([charId, contrib]) => ({
      charId,
      totalValue: calculateContributionValue(contrib),
      primaryContribution: contrib[primaryResource] || 0,
      contrib
    }));

    // Sort by total value (descending)
    charValues.sort((a, b) => b.totalValue - a.totalValue);

    if (charValues.length === 0) return null;

    const maxValue = charValues[0].totalValue;
    const tiedOnValue = charValues.filter(c => c.totalValue === maxValue);

    // If only one has max value, they're the deciding voter
    if (tiedOnValue.length === 1) {
      return tiedOnValue[0].charId;
    }

    // Tie on total value - use primary resource as tiebreaker
    tiedOnValue.sort((a, b) => b.primaryContribution - a.primaryContribution);
    const maxPrimary = tiedOnValue[0].primaryContribution;
    const tiedOnPrimary = tiedOnValue.filter(c => c.primaryContribution === maxPrimary);

    // If only one has max primary resource contribution, they're the deciding voter
    if (tiedOnPrimary.length === 1) {
      return tiedOnPrimary[0].charId;
    }

    // Still tied - random selection among those tied
    const randomIndex = Math.floor(Math.random() * tiedOnPrimary.length);
    return tiedOnPrimary[randomIndex].charId;
  };

  const handleVoteComplete = () => {
    const allVoted = partyCharacterIds.every(id => votes[id] !== undefined);
    if (!allVoted) return;

    const yesVotes = Object.values(votes).filter(v => v === 'yes').length;
    const noVotes = Object.values(votes).filter(v => v === 'no').length;

    // Unanimous yes
    if (yesVotes === partyCharacterIds.length && noVotes === 0) {
      onPropose({ buildingId, contributions, votes });
      onClose();
      return;
    }

    // Split vote - use deciding voter
    if (yesVotes > 0 && noVotes > 0) {
      const decidingVoter = getDecidingVoter();
      const decidingVote = votes[decidingVoter];

      if (decidingVote === 'yes') {
        onPropose({ buildingId, contributions, votes });
        onClose();
      } else {
        // Tie/No - could implement revote here
        alert('The vote is split. Discuss and try again.');
        setVotes({});
      }
    } else {
      onPropose({ buildingId, contributions, votes });
      onClose();
    }
  };

  if (!building || !cost) return null;

  return (
    <div className="proposal-modal-overlay">
      <div className="proposal-modal">
        {/* Header */}
        <div className="proposal-header">
          <div className="building-summary">
            <span className="building-icon">{building.icon}</span>
            <h2 className="building-name">{building.name}</h2>
          </div>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        {/* Phase Navigation */}
        <div className="phase-tabs">
          <button 
            className={`phase-tab ${phase === 'contribute' ? 'active' : ''}`}
            onClick={() => setPhase('contribute')}
          >
            1. Contribute Resources
          </button>
          <button 
            className={`phase-tab ${phase === 'vote' ? 'active' : ''}`}
            onClick={() => isCostMet() && setPhase('vote')}
            disabled={!isCostMet()}
          >
            2. Vote on Build
          </button>
        </div>

        {/* Contribution Phase */}
        {phase === 'contribute' && (
          <div className="contribution-phase">
            <div className="cost-display">
              <h3>Required Cost:</h3>
              <div className="cost-breakdown">
                <div className="cost-item">
                  <span className="cost-icon">💰</span>
                  <span className="cost-value">{cost.gold} Gold</span>
                  <span className="cost-progress">{totalContributed.gold}/{cost.gold}</span>
                </div>
                <div className="cost-item">
                  <span className="cost-icon">🌿</span>
                  <span className="cost-value">{cost.green} Green</span>
                  <span className="cost-progress">{totalContributed.green}/{cost.green}</span>
                </div>
                <div className="cost-item">
                  <span className="cost-icon">💎</span>
                  <span className="cost-value">{cost.blue} Blue</span>
                  <span className="cost-progress">{totalContributed.blue}/{cost.blue}</span>
                </div>
                <div className="cost-item">
                  <span className="cost-icon">🔴</span>
                  <span className="cost-value">{cost.red} Red</span>
                  <span className="cost-progress">{totalContributed.red}/{cost.red}</span>
                </div>
              </div>
              <div className={`cost-status ${isCostMet() ? 'met' : 'pending'}`}>
                {isCostMet() ? '✓ All requirements met!' : 'Contribute more resources to proceed'}
              </div>
            </div>

            <div className="character-contributions">
              <h3>Contributions by Character:</h3>
              <div className="contributions-list">
                {partyCharacterIds.map(charId => {
                  const character = characters.find(c => c.id === charId);
                  if (!character) return null;

                  const contrib = contributions[charId] || { gold: 0, green: 0, blue: 0, red: 0 };
                  const charGold = getCharacterGold(character);
                  const charTokens = getCharacterTokens(character);

                  return (
                    <div key={charId} className="character-contribution">
                      <div className="char-info">
                        <span className="char-name">{character.name}</span>
                        <span className="char-resources">
                          💰{charGold} 🌿{charTokens.green || 0} 💎{charTokens.blue || 0} 🔴{charTokens.red || 0}
                        </span>
                      </div>
                      <div className="contribution-inputs">
                        <div className="input-group">
                          <span className="resource-label">💰</span>
                          <button 
                            className="contrib-btn minus"
                            onClick={() => handleContributionChange(charId, 'gold', Math.max(0, (contrib.gold || 0) - 1))}
                            disabled={(contrib.gold || 0) <= 0}
                          >−</button>
                          <span className="contrib-value">{contrib.gold || 0}</span>
                          <button 
                            className="contrib-btn plus"
                            onClick={() => handleContributionChange(charId, 'gold', (contrib.gold || 0) + 1)}
                            disabled={(contrib.gold || 0) >= charGold || totalContributed.gold >= cost.gold}
                          >+</button>
                        </div>
                        <div className="input-group">
                          <span className="resource-label">🌿</span>
                          <button 
                            className="contrib-btn minus"
                            onClick={() => handleContributionChange(charId, 'green', Math.max(0, (contrib.green || 0) - 1))}
                            disabled={(contrib.green || 0) <= 0}
                          >−</button>
                          <span className="contrib-value">{contrib.green || 0}</span>
                          <button 
                            className="contrib-btn plus"
                            onClick={() => handleContributionChange(charId, 'green', (contrib.green || 0) + 1)}
                            disabled={(contrib.green || 0) >= (charTokens.green || 0) || totalContributed.green >= cost.green}
                          >+</button>
                        </div>
                        <div className="input-group">
                          <span className="resource-label">💎</span>
                          <button 
                            className="contrib-btn minus"
                            onClick={() => handleContributionChange(charId, 'blue', Math.max(0, (contrib.blue || 0) - 1))}
                            disabled={(contrib.blue || 0) <= 0}
                          >−</button>
                          <span className="contrib-value">{contrib.blue || 0}</span>
                          <button 
                            className="contrib-btn plus"
                            onClick={() => handleContributionChange(charId, 'blue', (contrib.blue || 0) + 1)}
                            disabled={(contrib.blue || 0) >= (charTokens.blue || 0) || totalContributed.blue >= cost.blue}
                          >+</button>
                        </div>
                        <div className="input-group">
                          <span className="resource-label">🔴</span>
                          <button 
                            className="contrib-btn minus"
                            onClick={() => handleContributionChange(charId, 'red', Math.max(0, (contrib.red || 0) - 1))}
                            disabled={(contrib.red || 0) <= 0}
                          >−</button>
                          <span className="contrib-value">{contrib.red || 0}</span>
                          <button 
                            className="contrib-btn plus"
                            onClick={() => handleContributionChange(charId, 'red', (contrib.red || 0) + 1)}
                            disabled={(contrib.red || 0) >= (charTokens.red || 0) || totalContributed.red >= cost.red}
                          >+</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="modal-actions">
              <button className="secondary-button" onClick={onClose}>Cancel</button>
              <button 
                className="primary-button"
                disabled={!isCostMet()}
                onClick={() => setPhase('vote')}
              >
                Proceed to Vote
              </button>
            </div>
          </div>
        )}

        {/* Voting Phase */}
        {phase === 'vote' && (
          <div className="vote-phase">
            <div className="vote-instructions">
              <p>All party members must vote. If there's a tie, the player who contributed the most {building.primaryResource} tokens will decide.</p>
            </div>

            <div className="character-votes">
              {partyCharacterIds.map(charId => {
                const character = characters.find(c => c.id === charId);
                if (!character) return null;

                const decidingVoter = getDecidingVoter();
                const isDeciding = charId === decidingVoter;

                return (
                  <div key={charId} className={`character-vote ${isDeciding ? 'deciding' : ''}`}>
                    <div className="vote-char-info">
                      <span className="char-name">{character.name}</span>
                      {isDeciding && <span className="deciding-badge">⭐ Deciding Voter</span>}
                    </div>
                    <div className="vote-buttons">
                      <button 
                        className={`vote-button ${votes[charId] === 'yes' ? 'yes' : ''}`}
                        onClick={() => setVotes({ ...votes, [charId]: 'yes' })}
                      >
                        ✓ Yes
                      </button>
                      <button 
                        className={`vote-button ${votes[charId] === 'no' ? 'no' : ''}`}
                        onClick={() => setVotes({ ...votes, [charId]: 'no' })}
                      >
                        ✗ No
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="vote-summary">
              <span className="yes-count">✓ Yes: {Object.values(votes).filter(v => v === 'yes').length}</span>
              <span className="no-count">✗ No: {Object.values(votes).filter(v => v === 'no').length}</span>
            </div>

            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setPhase('contribute')}>Back</button>
              <button 
                className="primary-button"
                disabled={Object.keys(votes).length !== partyCharacterIds.length}
                onClick={handleVoteComplete}
              >
                Submit Vote
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuildProposalModal;
