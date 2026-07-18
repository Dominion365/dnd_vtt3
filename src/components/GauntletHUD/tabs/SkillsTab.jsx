/**
 * SkillsTab.jsx
 * Skills and ability scores tab component for GauntletPlayerHUD
 * Displays ability scores, skills, and passive scores with roll buttons
 */

import React, { useRef } from 'react';
import { useDragScroll } from '../../../hooks/useDragScroll';
import { calculateSkillModifier } from '../../../models/PlayerCharacter';
import { ABILITY_SCORES, SKILLS_CONFIG } from '../hudConstants';

// Skills Tab Component
const SkillsTab = ({ character, onRoll, dispatch, hudSettings, corner }) => {
  const skillsRef = useRef(null);
  
  // Add drag scroll to skills tab
  useDragScroll({
    containerRef: skillsRef,
    enabled: true,
    friction: 0.95,
    threshold: 5
  });
  
  if (!character) {
    return <div className="chat-message system">Assign a character to view skills.</div>;
  }
  
  const getSkillBonus = (skillKey) => {
    // calculateSkillModifier returns a number directly, not an object
    return calculateSkillModifier(character, skillKey) || 0;
  };
  
  const getProfIndicator = (skillKey) => {
    const skill = character.skills?.[skillKey];
    if (!skill) return { symbol: '○', className: '' };
    if (skill.expertise) return { symbol: '◆', className: 'expertise' };
    if (skill.proficient) return { symbol: '●', className: 'proficient' };
    return { symbol: '○', className: '' };
  };
  
  // Get ability modifier
  const getAbilityMod = (abilityKey) => {
    const score = character.abilityScores?.[abilityKey]?.base || 
                  character.abilityScores?.[abilityKey] || 10;
    return Math.floor((score - 10) / 2);
  };
  
  // Get saving throw modifier
  const getSaveMod = (abilityKey) => {
    const baseMod = getAbilityMod(abilityKey);
    const profBonus = character.proficiencyBonus || Math.ceil(1 + (character.level || 1) / 4);
    const isProficient = character.savingThrows?.[abilityKey]?.proficient || false;
    return isProficient ? baseMod + profBonus : baseMod;
  };
  
  // Check if proficient in saving throw
  const isSaveProficient = (abilityKey) => {
    return character.savingThrows?.[abilityKey]?.proficient || false;
  };
  
  // Handle ability check roll
  const handleAbilityCheck = (abilityLabel, modifier) => {
    onRoll(`${abilityLabel} Check`, modifier);
  };
  
  // Handle saving throw roll
  const handleSavingThrow = (abilityLabel, modifier) => {
    onRoll(`${abilityLabel} Save`, modifier);
  };
  
  return (
    <div className="skills-tab-content">
      {/* Ability Scores Grid */}
      <div className="ability-scores-section">
        <div className="ability-scores-grid">
          {ABILITY_SCORES.map(({ key, abbrev, label }) => {
            const score = character.abilityScores?.[key]?.base || 
                          character.abilityScores?.[key] || 10;
            const mod = getAbilityMod(key);
            const saveMod = getSaveMod(key);
            const saveProf = isSaveProficient(key);
            const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
            const saveModStr = saveMod >= 0 ? `+${saveMod}` : `${saveMod}`;
            
            return (
              <div key={key} className="ability-score-card">
                <div className="ability-abbrev">{abbrev}</div>
                <div className="ability-score-value">{score}</div>
                <div className="ability-mod">{modStr}</div>
                <div className="ability-roll-buttons">
                  <button 
                    className="ability-roll-btn check"
                    onClick={() => handleAbilityCheck(label, mod)}
                    title={`${label} Check`}
                  >
                    🎲
                  </button>
                  <button 
                    className={`ability-roll-btn save ${saveProf ? 'proficient' : ''}`}
                    onClick={() => handleSavingThrow(label, saveMod)}
                    title={`${label} Save (${saveModStr})`}
                  >
                    🛡️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="skills-list" data-tutorial-id="skills-list">
        {SKILLS_CONFIG.map(({ key, label, ability }) => {
          const bonus = getSkillBonus(key);
          const prof = getProfIndicator(key);
          
          return (
            <div key={key} className="skill-row">
              <span className={`skill-prof ${prof.className}`}>{prof.symbol}</span>
              <span className="skill-name">{label}</span>
              <span className="skill-ability">{ability}</span>
              <span className="skill-bonus">{bonus >= 0 ? `+${bonus}` : bonus}</span>
              <button 
                className="skill-roll-btn"
                onClick={() => onRoll(label, bonus)}
              >
                🎲
              </button>
            </div>
          );
        })}
      </div>
      
      <div className="passive-scores">
        <div className="passive-score">
          <div className="passive-value">{10 + getSkillBonus('perception')}</div>
          <div className="passive-label">Perception</div>
        </div>
        <div className="passive-score">
          <div className="passive-value">{10 + getSkillBonus('insight')}</div>
          <div className="passive-label">Insight</div>
        </div>
        <div className="passive-score">
          <div className="passive-value">{10 + getSkillBonus('investigation')}</div>
          <div className="passive-label">Investigation</div>
        </div>
      </div>
    </div>
  );
};

export default SkillsTab;
