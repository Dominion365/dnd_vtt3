import React, { useState } from 'react';
import { renderEntry, createRenderContext, parseInlineTags } from '../../../utils/5etoolsRenderer';
import CompendiumItemWindow from '../../Compendium/CompendiumItemWindow';
import './LineageInfoDisplay.css';

/**
 * LineageInfoDisplay Component
 * 
 * Displays detailed information about available lineages for a race
 * Shows features, spells, and abilities for each lineage option
 */

const LineageInfoDisplay = ({
  race,
  onLineageSelect,
  selectedLineage = null,
  showChoices = false
}) => {
  const [expandedLineage, setExpandedLineage] = useState(null);
  const [compendiumItem, setCompendiumItem] = useState(null);
  const [compendiumCategory, setCompendiumCategory] = useState(null);
  
  if (!race || !race.additionalSpells) {
    return null;
  }

  // Extract lineages from additionalSpells
  const lineages = race.additionalSpells.filter(spell => 
    spell.name && (spell.ability || spell.known)
  );

  // Find the lineage table in race entries
  const lineageTable = race.entries?.find(entry => 
    entry.type === "entries" && 
    entry.name === "Elven Lineage" &&
    Array.isArray(entry.entries) &&
    entry.entries.some(subEntry => subEntry.type === "table")
  );

  const getTableData = () => {
    if (!lineageTable) return null;
    
    const tableEntry = lineageTable.entries.find(entry => entry.type === "table");
    return tableEntry || null;
  };

  const getLineageInfo = (lineageName) => {
    const table = getTableData();
    if (!table) return null;
    
    const row = table.rows?.find(row => row[0] === lineageName);
    if (!row) return null;
    
    return {
      name: row[0],
      level1: row[1],
      level3: row[2],
      level5: row[3]
    };
  };

  const getLineageData = (lineageName) => {
    return lineages.find(lineage => lineage.name === lineageName);
  };

  const getAbilityChoices = (lineage) => {
    if (!lineage.ability) return null;
    
    if (Array.isArray(lineage.ability.choose)) {
      return lineage.ability.choose.map(ability => ability.toUpperCase());
    } else if (lineage.ability.choose?.from) {
      return lineage.ability.choose.from.map(ability => ability.toUpperCase());
    }
    return null;
  };

  const getSpells = (lineage) => {
    const spells = {};
    
    if (lineage.known) {
      Object.keys(lineage.known).forEach(level => {
        spells[level] = [];
        const levelSpells = lineage.known[level];
        
        if (Array.isArray(levelSpells)) {
          levelSpells.forEach(spell => {
            if (typeof spell === 'string') {
              spells[level].push(spell);
            } else if (spell.choose) {
              // Handle spell choices
              spells[level].push({
                type: 'choice',
                description: spell.choose
              });
            }
          });
        }
      });
    }
    
    if (lineage.innate) {
      Object.keys(lineage.innate).forEach(level => {
        if (!spells[level]) spells[level] = [];
        const levelSpells = lineage.innate[level];
        
        if (levelSpells.daily) {
          Object.keys(levelSpells.daily).forEach(freq => {
            levelSpells.daily[freq].forEach(spell => {
              spells[level].push({
                type: 'innate',
                spell: spell,
                frequency: freq
              });
            });
          });
        }
      });
    }
    
    return spells;
  };

  const handleLineageClick = (lineageName) => {
    if (expandedLineage === lineageName) {
      setExpandedLineage(null);
    } else {
      setExpandedLineage(lineageName);
    }
  };

  const handleSelectLineage = (lineageName) => {
    if (onLineageSelect) {
      onLineageSelect(lineageName);
    }
  };

  // Create render context for spell rendering
 const renderContext = createRenderContext({});

 // Helper function to format spell references into proper spell tag format
  const formatSpellReference = (spellRef) => {
    if (!spellRef || typeof spellRef !== 'string') {
      return spellRef;
    }

    // Check if it's already in the format like "dancing lights|xphb#c"
    const parts = spellRef.split('|');
    if (parts.length >= 2) {
      const spellName = parts[0];
      const source = parts[1].replace('#c', ''); // Remove cantrip indicator if present
      return `{@spell ${spellName}|${source}}`;
    }

    // If it's just a spell name without source, format it as a spell tag
    return `{@spell ${spellRef}}`;
  };

  // The first return statement was removed to fix the duplicate return issue
  // Only the second return statement with the proper implementation remains
  return (
    <>
      <div className="lineage-info-display">
        <div className="lineage-intro">
          <h3>Choose Your Lineage</h3>
          <p>
            You are part of a lineage that grants you supernatural abilities.
            Each lineage provides unique features, spells, and ability choices.
          </p>
        </div>

        <div className="lineage-options">
          {lineages.map(lineage => {
            const lineageName = lineage.name;
            const lineageInfo = getLineageInfo(lineageName);
            const isExpanded = expandedLineage === lineageName;
            const isSelected = selectedLineage === lineageName;
            
            return (
              <div
                key={lineageName}
                className={`lineage-option ${isExpanded ? 'expanded' : ''} ${isSelected ? 'selected' : ''}`}
              >
                <div
                  className="lineage-header"
                  onClick={() => handleLineageClick(lineageName)}
                >
                  <h4>{lineageName}</h4>
                  <div className="lineage-toggle">
                    {isExpanded ? '▼' : '▶'}
                  </div>
                </div>

                {isExpanded && (
                  <div className="lineage-details">
                    {/* Level 1 Benefits */}
                    {lineageInfo && (
                      <div className="lineage-level-benefits">
                        <h5>Benefits by Level</h5>
                        <div className="benefit-levels">
                          <div className="benefit-level">
                            <strong>Level 1:</strong>
                            <div className="benefit-description">
                              {typeof lineageInfo.level1 === 'string'
                                ? parseInlineTags(lineageInfo.level1, renderContext)
                                : renderEntry([lineageInfo.level1], renderContext)}
                            </div>
                          </div>
                          <div className="benefit-level">
                            <strong>Level 3:</strong>
                            <div className="benefit-description">
                              {typeof lineageInfo.level3 === 'string'
                                ? parseInlineTags(lineageInfo.level3, renderContext)
                                : renderEntry([lineageInfo.level3], renderContext)}
                            </div>
                          </div>
                          <div className="benefit-level">
                            <strong>Level 5:</strong>
                            <div className="benefit-description">
                              {typeof lineageInfo.level5 === 'string'
                                ? parseInlineTags(lineageInfo.level5, renderContext)
                                : renderEntry([lineageInfo.level5], renderContext)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Ability Score Choice */}
                    {getAbilityChoices(lineage) && (
                      <div className="lineage-ability-choice">
                        <h5>Ability Score Choice</h5>
                        <p>
                          Choose one ability score to increase:
                          {getAbilityChoices(lineage).join(', ')}
                        </p>
                      </div>
                    )}

                    {/* Spells */}
                    {Object.keys(getSpells(lineage)).length > 0 && (
                      <div className="lineage-spells">
                        <h5>Spells & Abilities</h5>
                        {Object.entries(getSpells(lineage)).map(([level, spellList]) => (
                          <div key={level} className="spell-level">
                            <strong>Level {level}:</strong>
                            <div className="spell-list">
                              {spellList.map((spell, idx) => {
                                if (spell.type === 'choice') {
                                  return (
                                    <div key={idx} className="spell-choice">
                                      Choice: {typeof spell.description === 'string'
                                        ? spell.description
                                        : renderEntry([spell.description], renderContext)}
                                    </div>
                                  );
                                } else if (spell.type === 'innate') {
                                  return (
                                    <div key={idx} className="innate-spell">
                                      {renderEntry([formatSpellReference(spell.spell)], renderContext)} (innate, {spell.frequency}/day)
                                    </div>
                                  );
                                } else {
                                  return (
                                    <div key={idx} className="spell">
                                      {renderEntry([formatSpellReference(spell)], renderContext)}
                                    </div>
                                  );
                                }
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Select Button */}
                    {showChoices && (
                      <div className="lineage-select-action">
                        <button
                          className="lineage-select-button"
                          onClick={() => handleSelectLineage(lineageName)}
                        >
                          Select {lineageName}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Compendium Item Window */}
      {compendiumItem && (
        <CompendiumItemWindow
          item={compendiumItem}
          category={compendiumCategory}
          onClose={() => {
            setCompendiumItem(null);
            setCompendiumCategory(null);
          }}
        />
      )}
    </>
  );
};

export default LineageInfoDisplay;