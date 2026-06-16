import React from 'react';
import './HorizontalStatsTable.css';
import { parseCR } from '../../utils/monsterDataParser';

/**
 * HorizontalStatsTable - Display AC, Initiative, HP, Speed, CR in horizontal format
 * Following traditional D&D 5e stat block layout
 */
const HorizontalStatsTable = ({ template, instance }) => {
  // Format AC display with value and source separated
  const formatAC = () => {
    if (!template.ac) return { value: '10', source: null };

    let acData = template.ac;
    if (Array.isArray(template.ac)) {
      acData = template.ac[0];
    }

    // Handle simple number/string case
    if (typeof acData !== 'object') {
      return { value: acData.toString(), source: null };
    }

    // Handle object case { ac: 15, from: ['natural armor'] }
    const acValue = acData.ac || 10;
    const acSource = acData.from ? acData.from.join(', ') : (acData.source || null);

    return { value: acValue.toString(), source: acSource };
  };

  // Calculate initiative modifier from DEX
  const formatInitiative = () => {
    const dexMod = template.abilityScores?.dex?.modifier || 0;
    return dexMod >= 0 ? `+${dexMod}` : `${dexMod}`;
  };

  // Format HP with value and formula separated
  const formatHP = () => {
    const current = instance?.currentHP;
    const max = instance?.maxHP || template.hp?.average || 1;
    const formula = template.hp?.formula;

    let value;
    if (current !== undefined && current !== max) {
      // Show current/max if damaged
      value = `${current}/${max}`;
    } else {
      // Show max when at full HP
      value = max.toString();
    }

    return { value, formula };
  };

  // Format speed values
  const formatSpeed = () => {
    if (!template.speed) return '30 ft.';

    const speeds = [];

    if (template.speed.walk) speeds.push(`${template.speed.walk} ft.`);
    if (template.speed.fly) {
      const flySpeed = `fly ${template.speed.fly} ft.`;
      if (template.speed.canHover) {
        speeds.push(`${flySpeed} (hover)`);
      } else {
        speeds.push(flySpeed);
      }
    }
    if (template.speed.swim) speeds.push(`swim ${template.speed.swim} ft.`);
    if (template.speed.climb) speeds.push(`climb ${template.speed.climb} ft.`);
    if (template.speed.burrow) speeds.push(`burrow ${template.speed.burrow} ft.`);

    return speeds.length > 0 ? speeds.join(', ') : '30 ft.';
  };

  // Format CR with value and XP separated
  const formatCR = () => {
    const crNum = parseCR(template.cr);

    // Format CR display
    let crDisplay;
    if (crNum === 0) crDisplay = '0';
    else if (crNum === 0.125) crDisplay = '1/8';
    else if (crNum === 0.25) crDisplay = '1/4';
    else if (crNum === 0.5) crDisplay = '1/2';
    else crDisplay = crNum.toString();

    // Get XP value
    const xpTable = {
      0: '0 or 10',
      0.125: '25',
      0.25: '50',
      0.5: '100',
      1: '200',
      2: '450',
      3: '700',
      4: '1,100',
      5: '1,800',
      6: '2,300',
      7: '2,900',
      8: '3,900',
      9: '5,000',
      10: '5,900',
      11: '7,200',
      12: '8,400',
      13: '10,000',
      14: '11,500',
      15: '13,000',
      16: '15,000',
      17: '18,000',
      18: '20,000',
      19: '22,000',
      20: '25,000',
      21: '33,000',
      22: '41,000',
      23: '50,000',
      24: '62,000',
      25: '75,000',
      26: '90,000',
      27: '105,000',
      28: '120,000',
      29: '135,000',
      30: '155,000'
    };

    const xp = xpTable[crNum] || `${Math.floor(crNum * 1000)}`;
    return { value: crDisplay, xp: `${xp} XP` };
  };

  const ac = formatAC();
  const hp = formatHP();
  const cr = formatCR();

  return (
    <div className="horizontal-stats-table">
      <div className="stat-cell">
        <div className="stat-label">AC</div>
        <div className="stat-value">{ac.value}</div>
        {ac.source && <div className="stat-source">({ac.source})</div>}
      </div>

      <div className="stat-cell">
        <div className="stat-label">INIT</div>
        <div className="stat-value">{formatInitiative()}</div>
      </div>

      <div className="stat-cell">
        <div className="stat-label">HP</div>
        <div className="stat-value">{hp.value}</div>
        {hp.formula && <div className="stat-source">({hp.formula})</div>}
      </div>

      <div className="stat-cell">
        <div className="stat-label">Speed</div>
        <div className="stat-value">{formatSpeed()}</div>
      </div>

      <div className="stat-cell">
        <div className="stat-label">CR</div>
        <div className="stat-value">{cr.value}</div>
        <div className="stat-source">{cr.xp}</div>
      </div>
    </div>
  );
};

export default HorizontalStatsTable;