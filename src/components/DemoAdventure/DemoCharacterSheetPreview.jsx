import React from 'react';
import './demoSheetPreview.css';

const DemoCharacterSheetPreview = ({ hero }) => {
  const abilities = hero.abilityScores;
  const skills = Object.entries(hero.skills)
    .filter(([_, skill]) => skill.proficient)
    .map(([name, _]) => name.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()));

  const weapons = [
    hero.equipment.mainHand,
    hero.equipment.offHand,
    hero.equipment.bow,
    hero.equipment.range
  ].filter(w => w && w.type === 'weapon');

  return (
    <div className="demo-sheet-preview">
      <div className="preview-section">
        <h4>Ability Scores</h4>
        <div className="stats-grid">
          {Object.entries(abilities).map(([key, stat]) => (
            <div key={key} className="stat-box">
              <span className="stat-label">{key.substring(0, 3).toUpperCase()}</span>
              <span className="stat-value">{stat.base + (stat.bonus || 0)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="preview-section">
        <h4>Proficient Skills</h4>
        <div className="skills-list">
          {skills.length > 0 ? skills.map(skill => (
            <span key={skill} className="skill-badge">{skill}</span>
          )) : <span style={{fontSize:'0.9rem', color:'#888'}}>None</span>}
        </div>
      </div>

      <div className="preview-section">
        <h4>Weapons</h4>
        <ul className="items-list">
          {weapons.map((w, i) => (
            <li key={i}>
              <strong>{w.name}</strong>
              <span className="item-detail">
                {w.damage} {w.damageType}
                {w.properties && w.properties.length > 0 && ` (${w.properties.join(', ')})`}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {hero.spellcasting && hero.spellcasting.knownSpells && hero.spellcasting.knownSpells.length > 0 && (
        <div className="preview-section">
          <h4>Spells</h4>
          <ul className="spells-list">
            {hero.spellcasting.knownSpells.map((s, i) => (
              <li key={i}>
                <strong>{s.name}</strong>
                <span className="spell-detail">Level {s.level}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="preview-section">
        <h4>Features</h4>
        <ul className="features-list">
          {hero.features.map((f, i) => (
            <li key={i}>
              <strong>{f.name}</strong>: {f.description}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default DemoCharacterSheetPreview;
