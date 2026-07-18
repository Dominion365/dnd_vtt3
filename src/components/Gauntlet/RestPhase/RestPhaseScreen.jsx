/**
 * RestPhaseScreen.jsx - Central Rest Phase Interface (Arena Preparation Hall)
 * 
 * This is the main central hub displayed during the rest phase between fights.
 * It shows wave info, party status, modifiers, and the "Begin Combat" button.
 * Supports rotation for shared table play.
 */

import React, { useState, useMemo, useRef } from 'react';
import { useGame } from '../../../context/GameContext';
import { useGauntletOptional } from '../../../context/GauntletContext';
import { GAUNTLET_MODIFIERS } from '../GauntletModifiers';
import { getNextEncounter } from '../GauntletEncounters';
import { 
  FACTION_DATA, 
  getStandingLabel, 
  getStandingColor,
  STANDING_CONSTANTS
} from './sponsors/SponsorDialogueData';
import StrongholdHubPanel from '../Stronghold/StrongholdHubPanel';
import './RestPhaseScreen.css';

const CENTRAL_HUD_ICON_ROOT = '/assets/campaign/gauntlet/ui/central-hud';
const CENTRAL_HUD_ICONS = {
  fight: `${CENTRAL_HUD_ICON_ROOT}/fight.webp`,
  overview: `${CENTRAL_HUD_ICON_ROOT}/hall.webp`,
  party: `${CENTRAL_HUD_ICON_ROOT}/party.webp`,
  modifiers: `${CENTRAL_HUD_ICON_ROOT}/trials.webp`,
  stronghold: `${CENTRAL_HUD_ICON_ROOT}/hold.webp`,
  gear: `${CENTRAL_HUD_ICON_ROOT}/gear.webp`,
  rest: `${CENTRAL_HUD_ICON_ROOT}/rest.webp`,
  patrons: `${CENTRAL_HUD_ICON_ROOT}/patrons.webp`
};

/**
 * Get hostile factions based on 0-100 standing scale
 * Hostile = standing < 5 (very low)
 */
const getHostileFactions = (factionStandings) => {
  return Object.entries(factionStandings)
    .filter(([_, standing]) => standing < 5)
    .map(([factionId]) => factionId);
};

const formatEnemyCount = (enemy) => {
  const count = enemy.count || 1;
  return `${count} ${enemy.name}${count > 1 && !enemy.name.endsWith('s') ? 's' : ''}`;
};

const getFightPrepHints = (encounter) => {
  if (!encounter) {
    return [
      'Check healing, spell slots, and consumables before entering the arena.',
      'Pick challenge modifiers only if the party is ready for a harder round.'
    ];
  }

  const searchText = [
    encounter.theme,
    encounter.description,
    ...(encounter.enemies || []).map(enemy => `${enemy.name} ${enemy.role || ''}`),
    ...(encounter.specialRules || []).map(rule => `${rule.type} ${rule.description}`)
  ].join(' ').toLowerCase();

  const hints = [];
  if (searchText.includes('spider') || searchText.includes('web')) {
    hints.push('Expect webs, restraint, and climbing enemies. Fire, mobility, and ranged attacks will matter.');
  }
  if (searchText.includes('drow') || searchText.includes('darkness') || searchText.includes('poison')) {
    hints.push('Prepare for darkness and poison. Bring light, condition removal, and strong Constitution saves.');
  }
  if (searchText.includes('undead') || searchText.includes('skeleton') || searchText.includes('zombie') || searchText.includes('wight')) {
    hints.push('Undead pressure the party over time. Radiant damage, blunt weapons, and focus fire are strong picks.');
  }
  if (searchText.includes('demon') || searchText.includes('abyss') || searchText.includes('dretch')) {
    hints.push('Demons punish clustering and spell reliance. Spread out and keep answers for poison or fear effects.');
  }
  if (searchText.includes('brute') || searchText.includes('boss') || encounter.difficulty === 'deadly' || encounter.difficulty === 'brutal') {
    hints.push('This looks dangerous. Top off HP, assign control spells, and save a rescue option for a downed ally.');
  }

  hints.push('Review gear and sponsor boons before starting. The fight button will commit the table.');
  return hints.slice(0, 4);
};

const getDifficultyLabel = (difficulty) => {
  if (!difficulty) return 'Unknown';
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
};

const BASE_DEPLOYMENT_CHOICES = [
  { value: 'corners', label: 'Four Corners', detail: 'One champion in each corner' },
  { value: 'cluster-random', label: 'Random Cluster', detail: 'The party gathers at the top or bottom' },
  { value: 'center', label: 'Center Line', detail: 'A compact formation near the middle' }
];

const SCOUTED_DEPLOYMENT_CHOICES = [
  { value: 'cluster-top', label: 'North Line', detail: 'Cluster along the upper approach' },
  { value: 'cluster-bottom', label: 'South Line', detail: 'Cluster along the lower approach' },
  { value: 'west', label: 'West Flank', detail: 'Stack along the left side' },
  { value: 'east', label: 'East Flank', detail: 'Stack along the right side' },
  { value: 'split', label: 'Split Flanks', detail: 'Two champions on each side' }
];

const EnemyDeploymentPreview = ({ encounter }) => {
  const zoneCounts = (encounter?.enemies || []).reduce((counts, enemy) => {
    const zone = enemy.spawnZone || 'unknown';
    counts[zone] = (counts[zone] || 0) + (enemy.count || 1);
    return counts;
  }, {});

  return (
    <div className="war-table-scouting">
      <div className="war-table-arena" aria-label="Scouted enemy deployment zones">
        {Object.entries(zoneCounts).map(([zone, count]) => (
          <span key={zone} className={`war-table-zone ${zone}`} title={`${count} enemies expected in the ${zone}`}>
            <strong>{count}</strong>
            <small>{zone}</small>
          </span>
        ))}
      </div>
      <div className="war-table-zone-list">
        {Object.entries(zoneCounts).map(([zone, count]) => (
          <span key={zone}><strong>{zone}</strong> {count}</span>
        ))}
      </div>
    </div>
  );
};

/**
 * Overview Tab - Shows wave info and next encounter preview
 */
const OverviewTab = ({ wave, nextWaveTheme, partyMembers, upcomingEncounter }) => {
  const totalGold = partyMembers.reduce((sum, pc) => {
    return sum + (pc.inventory?.gold || pc.inventory?.gp || pc.gold || 0);
  }, 0);
  
  return (
    <div className="rest-overview-tab">
      <div className="rest-overview-wave">
        <div className="wave-number">Wave {wave}</div>
        <div className="wave-subtitle">Arena Preparation Hall</div>
      </div>
      
      {(upcomingEncounter || nextWaveTheme) && (
        <div className="rest-next-encounter">
          <div className="next-encounter-label">Next Bout</div>
          <div className="next-encounter-theme">
            {upcomingEncounter?.name || nextWaveTheme?.name || (typeof nextWaveTheme === 'string' ? nextWaveTheme : 'Unannounced Bout')}
          </div>
          {(upcomingEncounter?.description || nextWaveTheme?.description) && (
            <div className="next-encounter-desc">{upcomingEncounter?.description || nextWaveTheme?.description}</div>
          )}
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

const FightPreviewTab = ({
  wave,
  upcomingEncounter,
  selectedModifiers,
  rewardBonus,
  onStartFight,
  isStartingCombat,
  warTableTier,
  placementStyle,
  onPlacementChange
}) => {
  const enemies = upcomingEncounter?.enemies || [];
  const specialRules = upcomingEncounter?.specialRules || [];
  const prepHints = getFightPrepHints(upcomingEncounter);
  const modifierCount = selectedModifiers.length;
  const deploymentChoices = [
    ...BASE_DEPLOYMENT_CHOICES,
    ...(warTableTier >= 2 ? SCOUTED_DEPLOYMENT_CHOICES : [])
  ];
  const selectedDeployment = deploymentChoices.find(choice => choice.value === placementStyle) || deploymentChoices[0];

  return (
    <div className="rest-fight-tab">
      <section className="fight-briefing-card primary">
        <div className="fight-briefing-meta">Wave {wave} Next Bout</div>
        <h3 className="fight-briefing-title">{upcomingEncounter?.name || 'Unannounced Arena Bout'}</h3>
        <p className="fight-briefing-description">
          {upcomingEncounter?.description || 'The arena masters have not revealed the exact opposition yet. Prepare for a balanced fight and keep resources flexible.'}
        </p>
      </section>

      <section className="fight-briefing-card">
        <div className="fight-card-heading">Threat Readout</div>
        <div className="fight-stat-grid">
          <div>
            <span>Difficulty</span>
            <strong className={`fight-difficulty ${upcomingEncounter?.difficulty || 'unknown'}`}>
              {getDifficultyLabel(upcomingEncounter?.difficulty)}
            </strong>
          </div>
          <div>
            <span>Opposition</span>
            <strong>{enemies.reduce((sum, enemy) => sum + (enemy.count || 1), 0) || '?'}</strong>
          </div>
          <div>
            <span>Reward</span>
            <strong>{upcomingEncounter?.rewards?.gold ? `${upcomingEncounter.rewards.gold} GP` : 'Variable'}</strong>
          </div>
          <div>
            <span>Trials</span>
            <strong>{modifierCount ? `${modifierCount} active` : 'None'}</strong>
          </div>
        </div>
      </section>

      {warTableTier > 0 && (
        <section className="fight-briefing-card wide war-table-briefing">
          <div className="fight-card-heading">Tactician's War Table</div>
          <div className="war-table-tier">Tier {warTableTier} deployment doctrine</div>
          <label className="war-table-select">
            <span>Player placement</span>
            <select value={selectedDeployment?.value || 'corners'} onChange={event => onPlacementChange(event.target.value)}>
              {deploymentChoices.map(choice => (
                <option key={choice.value} value={choice.value}>{choice.label}</option>
              ))}
            </select>
            <small>{selectedDeployment?.detail}</small>
          </label>
          {warTableTier >= 2 && <EnemyDeploymentPreview encounter={upcomingEncounter} />}
          {warTableTier >= 3 && (
            <p className="war-table-mastery">After deployment, every champion may make one 30-foot move before initiative.</p>
          )}
        </section>
      )}

      <section className="fight-briefing-card">
        <div className="fight-card-heading">Expected Enemies</div>
        {enemies.length > 0 ? (
          <div className="fight-enemy-list">
            {enemies.map((enemy, index) => (
              <div key={`${enemy.name}-${index}`} className="fight-enemy-pill">
                <strong>{formatEnemyCount(enemy)}</strong>
                {enemy.role && <span>{enemy.role}</span>}
              </div>
            ))}
          </div>
        ) : (
          <p className="fight-muted">No reliable enemy count yet.</p>
        )}
      </section>

      <section className="fight-briefing-card">
        <div className="fight-card-heading">Preparation Hints</div>
        <ul className="fight-hint-list">
          {prepHints.map((hint, index) => (
            <li key={index}>{hint}</li>
          ))}
        </ul>
      </section>

      {specialRules.length > 0 && (
        <section className="fight-briefing-card wide">
          <div className="fight-card-heading">Arena Complications</div>
          <div className="fight-rule-list">
            {specialRules.slice(0, 3).map((rule, index) => (
              <div key={`${rule.type}-${index}`} className="fight-rule-item">
                <strong>{rule.type.replace(/_/g, ' ')}</strong>
                <span>{rule.description}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <button
        type="button"
        className="fight-start-btn"
        onClick={onStartFight}
        disabled={isStartingCombat}
      >
        {isStartingCombat ? 'Starting Fight...' : `Begin ${upcomingEncounter?.name || 'Fight'}`}
        <span>Reward bonus +{(rewardBonus * 100).toFixed(0)}%</span>
      </button>
    </div>
  );
};

/**
 * Party Status Tab - Shows all party members' health, conditions, and gold
 */
const PartyStatusTab = ({ members }) => {
  // Calculate total party gold
  const totalGold = members.reduce((sum, member) => {
    return sum + (member.inventory?.gold || member.inventory?.gp || member.gold || 0);
  }, 0);
  
  return (
    <div className="rest-party-tab">
      {members.length === 0 ? (
        <div className="rest-empty-state">
          <div className="rest-empty-state-icon">👥</div>
          <div>No party members</div>
        </div>
      ) : (
        <>
          {/* Party Gold Summary */}
          <div className="party-gold-summary">
            <div className="party-gold-header">
              <span className="party-gold-icon">💰</span>
              <span className="party-gold-label">Party Treasury</span>
            </div>
            <div className="party-gold-total">{totalGold} GP</div>
          </div>
          
          <div className="party-members-list">
            {members.map(member => {
              const hp = member.hitPoints?.current || 0;
              const maxHp = member.hitPoints?.max || 1;
              const hpPercent = Math.round((hp / maxHp) * 100);
              const conditions = member.conditions || [];
              const memberGold = member.inventory?.gold || member.inventory?.gp || member.gold || 0;
              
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
                    <div className={`member-name-row ${(() => {
                      const name = member.name || 'Champion';
                      const nameParts = name.split(' ');
                      const firstName = nameParts.length >= 2 ? nameParts.slice(0, -1).join(' ') : name;
                      const lastName = nameParts.length >= 2 ? nameParts[nameParts.length - 1] : '';
                      const isLongName = firstName.length > 10 || lastName.length > 10;
                      return isLongName ? 'long-name' : '';
                    })()}`}>
                      {(() => {
                        const name = member.name || 'Champion';
                        const nameParts = name.split(' ');
                        if (nameParts.length >= 2) {
                          return (
                            <div className="member-name-split">
                              <span className="member-name-first">{nameParts.slice(0, -1).join(' ')}</span>
                              <span className="member-name-last">{nameParts[nameParts.length - 1]}</span>
                            </div>
                          );
                        }
                        return <span className="member-name">{name}</span>;
                      })()}
                      <span className="member-gold">💰 {memberGold} GP</span>
                    </div>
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
        </>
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
 * Uses the 0-100 standing scale from SponsorDialogueData
 */
const FactionsTab = ({ factionStandings }) => {
  const factions = Object.values(FACTION_DATA);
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
          // Use default starting standing of 10 (Cold) - same as SponsorHubPanel
          const standing = factionStandings[faction.id] ?? STANDING_CONSTANTS.STARTING;
          const standingLabel = getStandingLabel(standing);
          const standingColor = getStandingColor(standing);
          const isHostile = standing < 5; // Very low standing = hostile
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
                    "{faction.description || 'Welcome, champion.'}"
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
  onSponsors,
  onCenterSelectionChange,
  isRotated = false,
  onRotate
}) => {
  const { state } = useGame();
  
  // Try to use GauntletContext if available, but don't require it
  // useGauntletOptional returns null if GauntletProvider is not available
  const gauntlet = useGauntletOptional();
  
  const [activeTab, setActiveTab] = useState('fight');
  const [isStartingCombat, setIsStartingCombat] = useState(false);
  const sharedActionTimesRef = useRef(new Map());
  const startingCombatRef = useRef(false);

  const runSharedAction = (actionId, action) => {
    const now = Date.now();
    const lastRun = sharedActionTimesRef.current.get(actionId) || 0;
    if (now - lastRun < 750) return;
    sharedActionTimesRef.current.set(actionId, now);
    action?.();
  };

  const handleCenterTabChange = (tabId) => {
    onCenterSelectionChange?.(tabId);
    setActiveTab(tabId);
  };

  const handleCenterActivity = (activityId, action) => {
    if (activityId !== 'shop') {
      onCenterSelectionChange?.(activityId);
    }
    runSharedAction(activityId, action);
  };

  const handleStartFight = () => {
    if (startingCombatRef.current) return;
    startingCombatRef.current = true;
    setIsStartingCombat(true);
    try {
      onStartCombat?.();
    } catch (error) {
      startingCombatRef.current = false;
      setIsStartingCombat(false);
      throw error;
    }
  };

  // Get gauntlet state
  const wave = gauntlet?.state?.wave || state.gauntletState?.wave || 1;
  const nextWaveTheme = gauntlet?.state?.nextWaveTheme || state.gauntletState?.nextWaveTheme || null;
  const selectedModifiers = gauntlet?.state?.selectedModifiers || state.gauntletState?.selectedModifiers || [];
  const factionStandings = gauntlet?.state?.groupFactionStandings || state.gauntletState?.groupFactionStandings || {};
  // Sponsor tokens can be an object {green, blue, red} or a single number for backwards compatibility
  const sponsorTokensRaw = gauntlet?.state?.sponsorTokens || state.gauntletState?.sponsorTokens || {};
  const sponsorTokens = typeof sponsorTokensRaw === 'object' 
    ? { green: sponsorTokensRaw.green || 0, blue: sponsorTokensRaw.blue || 0, red: sponsorTokensRaw.red || 0 }
    : { green: 0, blue: sponsorTokensRaw, red: 0 };
  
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

  const upcomingEncounter = useMemo(() => {
    return getNextEncounter(Number(wave)) || null;
  }, [wave]);

  const warTableTestTier = import.meta.env.DEV && typeof window !== 'undefined'
    ? Number(new URLSearchParams(window.location.search).get('strongholdTierTest') || 0)
    : 0;
  const warTableTier = Math.min(3, warTableTestTier || gauntlet?.state?.builtBuildings?.arena_war_table?.tier || 0);
  const placementStyle = gauntlet?.state?.strongholdActivities?.placementStyle || 'corners';
  const handlePlacementChange = (value) => {
    gauntlet?.dispatch?.({
      type: 'SET_STRONGHOLD_ACTIVITY',
      payload: { key: 'placementStyle', value }
    });
  };

  const nextBoutName = upcomingEncounter?.name || nextWaveTheme?.name || (typeof nextWaveTheme === 'string' ? nextWaveTheme : null);
  
  // Handle modifier toggle
  const handleToggleModifier = (modId) => {
    if (gauntlet?.toggleModifier) {
      gauntlet.toggleModifier(modId);
    }
  };
  
  // Check for hostile factions
  const hostileFactions = getHostileFactions(factionStandings);
  const crowdFavor = gauntlet?.state?.crowdFavor ?? 50;
  const crowdFavorLabel = crowdFavor >= 80
    ? 'Frenzied'
    : crowdFavor >= 60
      ? 'Roaring'
      : crowdFavor >= 40
        ? 'Applauding'
        : crowdFavor >= 20
          ? 'Watching'
          : 'Quiet';

  const tableTabs = [
    { id: 'fight', icon: CENTRAL_HUD_ICONS.fight, label: 'Fight' },
    { id: 'overview', icon: CENTRAL_HUD_ICONS.overview, label: 'Hall' },
    { id: 'party', icon: CENTRAL_HUD_ICONS.party, label: 'Party' },
    { id: 'modifiers', icon: CENTRAL_HUD_ICONS.modifiers, label: 'Trials' },
    { id: 'stronghold', icon: CENTRAL_HUD_ICONS.stronghold, label: 'Hold' }
  ];

  const renderSeatRail = (side) => (
    <div className={`rest-seat-rail ${side}`}>
      <div className="rest-seat-controls" role="toolbar" aria-label={`${side} preparation controls`}>
        {tableTabs.map(tab => (
          <button
            key={`${side}-${tab.id}`}
            type="button"
            className={`rest-seat-btn tab ${tab.id === 'fight' ? 'fight-tab' : ''} ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => handleCenterTabChange(tab.id)}
            aria-pressed={activeTab === tab.id}
            title={tab.label}
          >
            <img className="rest-seat-icon" src={tab.icon} alt="" aria-hidden="true" draggable="false" />
            <span>{tab.label}</span>
          </button>
        ))}
        <button type="button" className="rest-seat-btn activity" onClick={() => handleCenterActivity('shop', onShop)} title="Shop and manage gear">
          <img className="rest-seat-icon" src={CENTRAL_HUD_ICONS.gear} alt="" aria-hidden="true" draggable="false" />
          <span>Gear</span>
        </button>
        <button type="button" className="rest-seat-btn activity" onClick={() => handleCenterActivity('rest', onRest)} title="Rest and recover">
          <img className="rest-seat-icon" src={CENTRAL_HUD_ICONS.rest} alt="" aria-hidden="true" draggable="false" />
          <span>Rest</span>
        </button>
        <button type="button" className="rest-seat-btn activity" onClick={() => handleCenterActivity('sponsors', onSponsors)} title="Meet arena sponsors">
          <img className="rest-seat-icon" src={CENTRAL_HUD_ICONS.patrons} alt="" aria-hidden="true" draggable="false" />
          <span>Patrons</span>
        </button>
      </div>
    </div>
  );
  
  return (
    <div
      className={`rest-phase-screen ${isRotated ? 'rotated' : ''}`}
    >
      {renderSeatRail('north')}

      <header className="rest-table-header">
        <div className="rest-table-identity">
          <span className="rest-table-kicker">Shared War Table</span>
          <h2 className="rest-screen-title">Arena Preparation Hall</h2>
          {nextBoutName && <span className="rest-table-subtitle">Next: {nextBoutName}</span>}
        </div>
        <div className="rest-wave-seal" aria-label={`Wave ${wave}`}>
          <span>Wave</span>
          <strong>{wave}</strong>
        </div>
        {onRotate && (
          <button className="rest-rotate-btn" onClick={onRotate} title="Rotate shared display" aria-label="Rotate shared display">
            🔄
          </button>
        )}
      </header>

      <div className="rest-resource-ledger" aria-label="Party resources">
        <span className="rest-ledger-item gold" title="Party gold">💰 <strong>{totalGold}</strong><small>GP</small></span>
        <span className="rest-ledger-item token-green" title="Green sponsor tokens">🌿 <strong>{sponsorTokens.green}</strong></span>
        <span className="rest-ledger-item token-blue" title="Blue sponsor tokens">💎 <strong>{sponsorTokens.blue}</strong></span>
        <span className="rest-ledger-item token-red" title="Red sponsor tokens">🔴 <strong>{sponsorTokens.red}</strong></span>
        <span className="rest-ledger-item bonus" title="Reward bonus">↗ <strong>+{(rewardBonus * 100).toFixed(0)}%</strong></span>
        <span className="rest-ledger-item favor" title={`Crowd favor: ${crowdFavorLabel}`}>
          <span>👏</span><strong>{crowdFavor}</strong>
          <span className="rest-favor-track"><span style={{ width: `${crowdFavor}%` }} /></span>
        </span>
      </div>

      {(nextBoutName || hostileFactions.length > 0) && (
        <div className="rest-table-notices">
          {nextBoutName && <span>Next: <strong>{nextBoutName}</strong></span>}
          {hostileFactions.length > 0 && <span className="danger">⚔ {hostileFactions.length} hostile factions</span>}
        </div>
      )}
      
      <div className="rest-screen-content">
        {activeTab === 'fight' && (
          <FightPreviewTab
            wave={wave}
            upcomingEncounter={upcomingEncounter}
            selectedModifiers={selectedModifiers}
            rewardBonus={rewardBonus}
            onStartFight={handleStartFight}
            isStartingCombat={isStartingCombat}
            warTableTier={warTableTier}
            placementStyle={placementStyle}
            onPlacementChange={handlePlacementChange}
          />
        )}
        {activeTab === 'overview' && (
          <OverviewTab 
            wave={wave} 
            nextWaveTheme={nextWaveTheme}
            partyMembers={partyMembers}
            upcomingEncounter={upcomingEncounter}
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
        {activeTab === 'stronghold' && (
          <div className="rest-tab-content stronghold">
            <StrongholdHubPanel />
          </div>
        )}
      </div>

      {renderSeatRail('south')}
    </div>
  );
};

export default RestPhaseScreen;
