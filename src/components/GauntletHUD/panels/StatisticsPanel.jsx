/**
 * StatisticsPanel.jsx
 * Player statistics and bragging rights panel for Gauntlet mode
 * Tracks combat records, survival stats, favorites, and achievements
 */

import React from 'react';

const StatisticsPanel = ({ 
  character,
  gauntletStats = {},
  onClose 
}) => {
  // Default stats structure
  const stats = {
    // Combat Records
    totalDamageDealt: gauntletStats.totalDamageDealt || 0,
    mostDamageSingleHit: gauntletStats.mostDamageSingleHit || { damage: 0, source: 'None' },
    mostDamageSingleRound: gauntletStats.mostDamageSingleRound || 0,
    killingBlows: gauntletStats.killingBlows || 0,
    hardestEnemySlain: gauntletStats.hardestEnemySlain || null,
    criticalHits: gauntletStats.criticalHits || 0,
    criticalMisses: gauntletStats.criticalMisses || 0,
    
    // Survival
    timesDowned: gauntletStats.timesDowned || 0,
    timesRevivedAllies: gauntletStats.timesRevivedAllies || 0,
    totalDamageTaken: gauntletStats.totalDamageTaken || 0,
    healingReceived: gauntletStats.healingReceived || 0,
    healingGiven: gauntletStats.healingGiven || 0,
    deathSaves: gauntletStats.deathSaves || { successes: 0, failures: 0 },
    
    // Favorites
    mostUsedSpell: gauntletStats.mostUsedSpell || null,
    mostUsedWeapon: gauntletStats.mostUsedWeapon || null,
    mostRolledSkill: gauntletStats.mostRolledSkill || null,
    spellsCast: gauntletStats.spellsCast || 0,
    attacksMade: gauntletStats.attacksMade || 0,
    
    // Showmanship (Gauntlet-specific)
    crowdFavorEarned: gauntletStats.crowdFavorEarned || 0,
    successfulShowboats: gauntletStats.successfulShowboats || 0,
    secretGoalsCompleted: gauntletStats.secretGoalsCompleted || { current: 0, total: 0 },
    
    // Movement
    totalDistanceMoved: gauntletStats.totalDistanceMoved || 0,
    timesDashed: gauntletStats.timesDashed || 0,
    
    // Economy
    goldEarned: gauntletStats.goldEarned || 0,
    goldSpent: gauntletStats.goldSpent || 0,
    itemsPurchased: gauntletStats.itemsPurchased || 0,
    successfulHaggles: gauntletStats.successfulHaggles || 0,
    
    // Waves
    wavesCompleted: gauntletStats.wavesCompleted || 0,
    roundsSurvived: gauntletStats.roundsSurvived || 0,
    
    ...gauntletStats
  };

  const StatSection = ({ title, icon, children }) => (
    <div className="stats-section">
      <div className="stats-section-header">
        <span className="stats-section-icon">{icon}</span>
        <span className="stats-section-title">{title}</span>
      </div>
      <div className="stats-section-content">
        {children}
      </div>
    </div>
  );

  const StatRow = ({ label, value, highlight = false }) => (
    <div className={`stat-row ${highlight ? 'highlight' : ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );

  return (
    <div className="statistics-panel">
      <div className="statistics-header">
        <div className="statistics-title">
          {character?.name || 'Player'}'s Gauntlet Statistics
        </div>
        <div className="statistics-subtitle">
          Wave {stats.wavesCompleted} • {stats.roundsSurvived} rounds survived
        </div>
      </div>

      <div className="statistics-content">
        {/* Combat Records */}
        <StatSection title="Combat Records" icon="🏆">
          <StatRow 
            label="Total Damage Dealt" 
            value={stats.totalDamageDealt.toLocaleString()} 
            highlight={stats.totalDamageDealt > 500}
          />
          <StatRow 
            label="Most Damage (Single Hit)" 
            value={`${stats.mostDamageSingleHit.damage} (${stats.mostDamageSingleHit.source})`}
          />
          <StatRow 
            label="Most Damage (Single Round)" 
            value={stats.mostDamageSingleRound}
          />
          <StatRow 
            label="Killing Blows" 
            value={stats.killingBlows}
            highlight={stats.killingBlows > 10}
          />
          <StatRow 
            label="Hardest Enemy Slain" 
            value={stats.hardestEnemySlain ? `CR ${stats.hardestEnemySlain.cr} ${stats.hardestEnemySlain.name}` : 'None yet'}
          />
          <StatRow 
            label="Critical Hits / Misses" 
            value={`${stats.criticalHits} / ${stats.criticalMisses}`}
          />
        </StatSection>

        {/* Survival */}
        <StatSection title="Survival" icon="💀">
          <StatRow 
            label="Times Downed" 
            value={stats.timesDowned}
          />
          <StatRow 
            label="Times Revived Allies" 
            value={stats.timesRevivedAllies}
            highlight={stats.timesRevivedAllies > 3}
          />
          <StatRow 
            label="Total Damage Taken" 
            value={stats.totalDamageTaken.toLocaleString()}
          />
          <StatRow 
            label="Healing Received" 
            value={stats.healingReceived}
          />
          <StatRow 
            label="Healing Given" 
            value={stats.healingGiven}
          />
          <StatRow 
            label="Death Saves" 
            value={`✓${stats.deathSaves.successes} / ✗${stats.deathSaves.failures}`}
          />
        </StatSection>

        {/* Favorites */}
        <StatSection title="Favorites" icon="📊">
          <StatRow 
            label="Most Used Spell" 
            value={stats.mostUsedSpell ? `${stats.mostUsedSpell.name} (${stats.mostUsedSpell.count}x)` : 'None'}
          />
          <StatRow 
            label="Favorite Weapon" 
            value={stats.mostUsedWeapon || 'None'}
          />
          <StatRow 
            label="Most Rolled Skill" 
            value={stats.mostRolledSkill ? `${stats.mostRolledSkill.name} (${stats.mostRolledSkill.count}x)` : 'None'}
          />
          <StatRow 
            label="Spells Cast" 
            value={stats.spellsCast}
          />
          <StatRow 
            label="Attacks Made" 
            value={stats.attacksMade}
          />
        </StatSection>

        {/* Showmanship */}
        <StatSection title="Showmanship" icon="🎭">
          <StatRow 
            label="Crowd Favor Earned" 
            value={stats.crowdFavorEarned}
            highlight={stats.crowdFavorEarned > 200}
          />
          <StatRow 
            label="Successful Showboats" 
            value={stats.successfulShowboats}
          />
          <StatRow 
            label="Secret Goals Completed" 
            value={`${stats.secretGoalsCompleted.current}/${stats.secretGoalsCompleted.total}`}
            highlight={stats.secretGoalsCompleted.current === stats.secretGoalsCompleted.total && stats.secretGoalsCompleted.total > 0}
          />
        </StatSection>

        {/* Movement */}
        <StatSection title="Movement" icon="🗺️">
          <StatRow 
            label="Total Distance" 
            value={`${stats.totalDistanceMoved.toLocaleString()} ft`}
          />
          <StatRow 
            label="Times Dashed" 
            value={stats.timesDashed}
          />
        </StatSection>

        {/* Economy */}
        <StatSection title="Economy" icon="💰">
          <StatRow 
            label="Gold Earned" 
            value={`${stats.goldEarned} gp`}
          />
          <StatRow 
            label="Gold Spent" 
            value={`${stats.goldSpent} gp`}
          />
          <StatRow 
            label="Items Purchased" 
            value={stats.itemsPurchased}
          />
          <StatRow 
            label="Successful Haggles" 
            value={stats.successfulHaggles}
          />
        </StatSection>
      </div>

      {/* Achievements/Badges could go here */}
      <div className="statistics-footer">
        <div className="achievement-hint">
          Keep fighting to unlock achievements!
        </div>
      </div>
    </div>
  );
};

export default StatisticsPanel;
