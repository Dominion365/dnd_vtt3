/**
 * 5etools Entry Renderer
 * Parses 5etools entry format and {@tag} syntax into React elements
 */

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { CONDITIONS } from './conditions';
import './5etoolsRenderer.css';

/**
 * Parse a single entry (can be string, object, or nested array)
 * @param {string|object|array} entry - Entry data from 5etools
 * @param {object} context - Rendering context (for resolving references)
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered entry
 */
export function renderEntry(entry, context = {}, depth = 0) {
  if (!entry) return null;

  // String entry - parse inline tags
  if (typeof entry === 'string') {
    return parseInlineTags(entry, context);
  }

  // Array entry - render each item
  if (Array.isArray(entry)) {
    return entry.map((item, idx) => (
      <React.Fragment key={idx}>
        {renderEntry(item, context, depth)}
      </React.Fragment>
    ));
  }

  // Object entry - handle based on type
  if (typeof entry === 'object') {
    return renderEntryObject(entry, context, depth);
  }

  return null;
}

/**
 * Render an entry object based on its type
 * @param {object} entry - Entry object with type field
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered entry
 */
function renderEntryObject(entry, context, depth) {
  const { type } = entry;

  switch (type) {
    case 'entries':
      return renderEntriesBlock(entry, context, depth);

    case 'list':
      return renderList(entry, context, depth);

    case 'table':
      return renderTable(entry, context, depth);

    case 'inset':
    case 'insetReadaloud':
      return renderInset(entry, context, depth);

    case 'quote':
      return renderQuote(entry, context, depth);

    case 'item':
      return renderItemEntry(entry, context, depth);

    case 'attack':
      return renderAttack(entry, context, depth);

    default:
      // Unknown type or no type - check if it has name+entries (trait/action format)
      if (entry.name && entry.entries) {
        return renderEntriesBlock(entry, context, depth);
      }
      // Otherwise just try to render entries if present
      if (entry.entries) {
        return renderEntry(entry.entries, context, depth);
      }
      return null;
  }
}

/**
 * Render an entries block with optional name header
 * @param {object} entry - Entries block
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered entries
 */
function renderEntriesBlock(entry, context, depth) {
  const { name, entries } = entry;

  return (
    <div className="entry-block" style={{ marginLeft: `${depth * 10}px` }}>
      {name && <strong>{parseInlineTags(name, context)}: </strong>}
      {entries && renderEntry(entries, context, depth + 1)}
    </div>
  );
}

/**
 * Render a list (ordered or unordered)
 * @param {object} entry - List entry
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered list
 */
function renderList(entry, context, depth) {
  const { items, style } = entry;
  const ListTag = style === 'list-hang-notitle' ? 'ul' : 'ul';

  return (
    <ListTag className="entry-list">
      {items && items.map((item, idx) => (
        <li key={idx}>
          {renderEntry(item, context, depth + 1)}
        </li>
      ))}
    </ListTag>
  );
}

/**
 * Render a table
 * @param {object} entry - Table entry
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered table
 */
function renderTable(entry, context, depth) {
  const { caption, colLabels, rows } = entry;

  return (
    <table className="entry-table">
      {caption && <caption>{parseInlineTags(caption, context)}</caption>}
      {colLabels && (
        <thead>
          <tr>
            {colLabels.map((label, idx) => (
              <th key={idx}>{parseInlineTags(label, context)}</th>
            ))}
          </tr>
        </thead>
      )}
      {rows && (
        <tbody>
          {rows.map((row, rowIdx) => (
            <tr key={rowIdx}>
              {row.map((cell, cellIdx) => (
                <td key={cellIdx}>
                  {renderEntry(cell, context, depth + 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      )}
    </table>
  );
}

/**
 * Render an inset/sidebar
 * @param {object} entry - Inset entry
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered inset
 */
function renderInset(entry, context, depth) {
  const { name, entries } = entry;

  return (
    <div className="entry-inset">
      {name && <h4>{parseInlineTags(name, context)}</h4>}
      {entries && renderEntry(entries, context, depth + 1)}
    </div>
  );
}

/**
 * Render a quote block
 * @param {object} entry - Quote entry
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered quote
 */
function renderQuote(entry, context, depth) {
  const { entries, by } = entry;

  return (
    <blockquote className="entry-quote">
      {entries && renderEntry(entries, context, depth + 1)}
      {by && <footer>— {parseInlineTags(by, context)}</footer>}
    </blockquote>
  );
}

/**
 * Render an item entry (for list items)
 * @param {object} entry - Item entry
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered item
 */
function renderItemEntry(entry, context, depth) {
  const { name, entry: itemEntry, entries } = entry;

  return (
    <div className="entry-item">
      {name && <strong>{parseInlineTags(name, context)}: </strong>}
      {itemEntry && renderEntry(itemEntry, context, depth)}
      {entries && renderEntry(entries, context, depth)}
    </div>
  );
}

/**
 * Render an attack entry
 * @param {object} entry - Attack entry
 * @param {object} context - Rendering context
 * @param {number} depth - Current nesting depth
 * @returns {React.ReactNode} Rendered attack
 */
function renderAttack(entry, context, depth) {
  const { attackType, attackEntries } = entry;

  return (
    <div className="entry-attack">
      {attackType && <em>{attackType} Attack:</em>}
      {attackEntries && renderEntry(attackEntries, context, depth)}
    </div>
  );
}

/**
 * Parse inline {@tag} syntax in a string
 * @param {string} text - Text with {@tag} syntax
 * @param {object} context - Rendering context
 * @returns {React.ReactNode} Parsed text with tags converted to React elements
 */
export function parseInlineTags(text, context = {}) {
  if (typeof text !== 'string') return text;

  // Pattern to match {@tag ...} or {@tag} (with optional content)
  const tagPattern = /{@(\w+)(?:\s+([^}]+))?}/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tagPattern.exec(text)) !== null) {
    // Add text before the tag
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }

    // Add the rendered tag
    const [fullMatch, tagType, tagContent] = match;
    parts.push(renderTag(tagType, tagContent || '', context));

    lastIndex = match.index + fullMatch.length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  // Return as React fragment if multiple parts
  if (parts.length === 0) return text;
  if (parts.length === 1) return parts[0];

  return parts.map((part, idx) => (
    <React.Fragment key={idx}>{part}</React.Fragment>
  ));
}

/**
 * Render a specific tag type
 * @param {string} tagType - Type of tag (e.g., 'atk', 'damage', 'spell')
 * @param {string} content - Tag content
 * @param {object} context - Rendering context
 * @returns {React.ReactNode} Rendered tag
 */
function renderTag(tagType, content, context) {
  switch (tagType) {
    case 'atkr':
      return renderAttackRollTag(content, context);

    case 'atk':
      return renderAttackTag(content, context);

    case 'h':
      return renderHitPrefixTag(content, context);

    case 'damage':
    case 'dice':
    case 'd20':
    case 'chance':
      return renderDiceTag(content, context);

    case 'dc':
      return renderDCTag(content, context);

    case 'hit':
      return renderHitTag(content, context);

    case 'condition':
      return renderConditionTag(content, context);

    case 'spell':
      return renderSpellTag(content, context);

    case 'item':
      return renderItemTag(content, context);

    case 'creature':
      return renderCreatureTag(content, context);

    case 'action':
      return renderActionTag(content, context);

    case 'skill':
      return renderSkillTag(content, context);

    case 'sense':
      return renderSenseTag(content, context);

    case 'recharge':
      return renderRechargeTag(content, context);

    case 'variantrule':
      return renderVariantRuleTag(content, context);

    case 'note':
      return renderNoteTag(content, context);

    default:
      // Unknown tag - just return content
      return content;
  }
}

/**
 * Render attack type tag {@atk mw} → "Melee Weapon Attack:"
 * {@atk mw,rw} → "Melee or Ranged Weapon Attack:"
 */
function renderAttackTag(content, context) {
  // Split on | for source specification, but for attack tags, just use the content before |
  const parts = content.split('|');
  const attackContent = parts[0]?.trim() || '';

  const attackTypes = {
    'mw': 'Melee Weapon',
    'rw': 'Ranged Weapon',
    'ms': 'Melee Spell',
    'rs': 'Ranged Spell'
  };

  // Handle comma-separated attack types (e.g., "mw,rw")
  const types = attackContent.toLowerCase().split(',').map(t => t.trim());

  let attackText;
  if (types.length > 1) {
    // Multiple attack types: "Melee or Ranged Weapon Attack"
    const attackNames = types.map(t => attackTypes[t] || t);
    attackText = attackNames.join(' or ') + ' Attack';
  } else {
    // Single attack type: "Melee Weapon Attack"
    attackText = (attackTypes[types[0]] || types[0]) + ' Attack';
  }

  return (
    <em className="tag-attack">
      {attackText}:
    </em>
  );
}

/**
 * Render attack roll tag {@atkr m} → "Melee Attack:"
 */
function renderAttackRollTag(content, context) {
  // Split on | for source specification
  const parts = content.split('|');
  const attackContent = parts[0]?.trim() || '';

  const attackTypes = {
    'm': 'Melee',
    'r': 'Ranged',
    'ms': 'Melee Spell',
    'rs': 'Ranged Spell',
    'mw': 'Melee Weapon',
    'rw': 'Ranged Weapon'
  };

  // Handle comma-separated
  const types = attackContent.toLowerCase().split(',').map(t => t.trim());

  let attackText;
  if (types.length > 1) {
    const attackNames = types.map(t => attackTypes[t] || t);
    attackText = attackNames.join(' or ') + ' Attack';
  } else {
    attackText = (attackTypes[types[0]] || types[0]) + ' Attack';
  }

  return (
    <em className="tag-attack">
      {attackText}:
    </em>
  );
}

/**
 * Render note tag {@note ...} → italicized note
 */
function renderNoteTag(content, context) {
  const parts = content.split('|');
  const noteContent = parts[0]?.trim() || '';

  return (
    <i className="tag-note">
      {noteContent}
    </i>
  );
}

/**
 * Render dice tag {@damage 2d8+3} → clickable dice button
 */
function renderDiceTag(content, context) {
  // Split on | for source specification, but for dice tags, just use the content before |
  const parts = content.split('|');
  const diceContent = parts[0]?.trim() || '';

  const handleDiceClick = () => {
    if (context.onDiceRoll) {
      context.onDiceRoll(diceContent);
    }
  };

  return (
    <button
      className="tag-dice"
      onClick={handleDiceClick}
      title={`Click to roll ${diceContent}`}
    >
      {diceContent}
    </button>
  );
}

/**
 * Render DC tag {@dc 15} → "DC 15"
 */
function renderDCTag(content, context) {
  // Split on | for source specification, but for DC tags, just use the content before |
  const parts = content.split('|');
  const dcContent = parts[0]?.trim() || '';

  return (
    <strong className="tag-dc">
      DC {dcContent}
    </strong>
  );
}

/**
 * Render hit bonus tag {@hit +5} → "+5 to hit"
 */
function renderHitTag(content, context) {
  // Split on | for source specification, but for hit tags, just use the content before |
  const parts = content.split('|');
  const hitContent = parts[0]?.trim() || '';

  const bonus = hitContent.startsWith('+') || hitContent.startsWith('-') ? hitContent : `+${hitContent}`;
  return (
    <strong className="tag-hit">
      {bonus} to hit
    </strong>
  );
}

/**
 * Render hit prefix tag {@h} → "Hit:"
 * This tag is used to indicate damage dealt on a hit
 */
function renderHitPrefixTag(content, context) {
  // Split on | for source specification, but for hit prefix tags, just use the content before |
  const parts = content.split('|');
  const prefixContent = parts[0]?.trim() || '';

  // If there's content (like {@h}4), just return the content with "Hit: " prefix
  // If no content, just return "Hit: "
  return (
    <strong className="tag-hit-prefix">
      Hit: {prefixContent}
    </strong>
  );
}

/**
 * Render recharge tag {@recharge 5} → "(Recharge 5-6)"
 */
function renderRechargeTag(content, context) {
  if (!content) return null;

  // Split on | for source specification, but for recharge tags, just use the content before |
  const parts = content.split('|');
  const rechargeContent = parts[0]?.trim() || '';

  const value = rechargeContent.trim();
  return (
    <span className="tag-recharge">
      (Recharge {value}–6)
    </span>
  );
}

/**
 * Render condition tag {@condition stunned} → "stunned" (with link) or {@condition Frightened|XPHB} → "Frightened"
 * Includes hover tooltip with full condition rules
 */
function ConditionTag({ conditionName, conditionDescription, onConditionClick }) {
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [isRotated, setIsRotated] = useState(false);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const tooltip = tooltipRef.current;
    if (!trigger || !tooltip) return;

    const triggerRect = trigger.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const margin = 8;
    const left = Math.max(
      margin,
      Math.min(
        window.innerWidth - tooltipRect.width - margin,
        triggerRect.left + (triggerRect.width - tooltipRect.width) / 2
      )
    );
    const hasRoomAbove = triggerRect.top >= tooltipRect.height + margin;
    const top = hasRoomAbove
      ? triggerRect.top - tooltipRect.height - margin
      : Math.min(window.innerHeight - tooltipRect.height - margin, triggerRect.bottom + margin);

    setPosition({ left, top: Math.max(margin, top) });
    setIsRotated(Boolean(trigger.closest('.rotated')));
  }, []);

  useLayoutEffect(() => {
    if (!isVisible) return undefined;

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isVisible, updatePosition]);

  const tooltip = isVisible && typeof document !== 'undefined'
    ? ReactDOM.createPortal(
      <span
        ref={tooltipRef}
        className={`tag-condition-tooltip tag-condition-tooltip-portal ${isRotated ? 'rotated' : ''}`}
        style={{ left: `${position.left}px`, top: `${position.top}px` }}
        role="tooltip"
      >
        <span className="tag-condition-tooltip-title">{conditionName}</span>
        <span className="tag-condition-tooltip-text">{conditionDescription}</span>
      </span>,
      document.body
    )
    : null;

  return (
    <span
      className="tag-condition-wrapper"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      <button
        ref={triggerRef}
        className="tag-condition"
        onClick={onConditionClick}
      >
        {conditionName}
      </button>
      {tooltip}
    </span>
  );
}

function renderConditionTag(content, context) {
  // Split on | for source specification
  // Format: {@condition conditionname|source} or just {@condition conditionname}
  const parts = content.split('|');
  const conditionName = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';

  // Find the condition description from the CONDITIONS data
  const conditionData = CONDITIONS.find(
    c => c.name.toLowerCase() === conditionName.toLowerCase()
  );
  const conditionDescription = conditionData?.description || 'No description available.';

  const handleConditionClick = () => {
    if (context.onConditionClick) {
      context.onConditionClick(conditionName);
    }
  };

  return (
    <ConditionTag
      conditionName={conditionName}
      conditionDescription={conditionDescription}
      onConditionClick={handleConditionClick}
    />
  );
}

/**
 * Render spell tag {@spell fireball} → "fireball" (with link)
 */
function renderSpellTag(content, context) {
  // Split on | for source specification
  // Format: {@spell spellname|source} or {@spell spellname|source|displayText}
  const parts = content.split('|');
  const spell = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';
  const displayText = parts[2]?.trim() || '';

  // Use displayText if provided, otherwise use the spell name
  const display = displayText || spell;

  const handleSpellClick = () => {
    if (context.onSpellClick) {
      context.onSpellClick(spell);
    }
  };

  const title = source ? `Spell: ${spell} (${source.toUpperCase()})` : `Spell: ${spell}`;

  return (
    <button
      className="tag-spell"
      onClick={handleSpellClick}
      title={title}
    >
      {display}
    </button>
  );
}

/**
 * Render item tag {@item longsword} → "longsword" (with link)
 * Format: {@item item name|source|display text}
 * Examples:
 *   {@item chain shirt|phb} → "chain shirt"
 *   {@item longsword|phb|Long Sword} → "Long Sword"
 */
function renderItemTag(content, context) {
  // Split on | to extract: item name, source, display text
  const parts = content.split('|');
  const itemName = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';
  const displayText = parts[2]?.trim() || '';

  const display = displayText || itemName;

  const handleItemClick = () => {
    if (context.onItemClick) {
      context.onItemClick(itemName, source);
    }
  };

  return (
    <button
      className="item-link tag-item"
      data-item-name={itemName}
      data-source={source}
      title={source ? `${display} (${source.toUpperCase()})` : display}
      onClick={handleItemClick}
    >
      {display}
    </button>
  );
}

/**
 * Render creature tag {@creature goblin} → "goblin" (with link) or {@creature Goblin|XPHB} → "Goblin"
 */
function renderCreatureTag(content, context) {
  // Split on | for source specification
  // Format: {@creature creaturename|source} or just {@creature creaturename}
  const parts = content.split('|');
  const creatureName = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';

  const handleCreatureClick = () => {
    if (context.onCreatureClick) {
      context.onCreatureClick(creatureName);
    }
  };

  const title = source ? `Creature: ${creatureName} (${source.toUpperCase()})` : `Creature: ${creatureName}`;

  return (
    <button
      className="tag-creature"
      title={title}
      onClick={handleCreatureClick}
    >
      {creatureName}
    </button>
  );
}

/**
 * Render action tag {@action dash} → "Dash" or {@action Hide|XPHB} → "Hide"
 */
function renderActionTag(content, context) {
  // Split on | for source specification
  // Format: {@action actionname|source} or just {@action actionname}
  const parts = content.split('|');
  const actionName = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';

  const handleActionClick = () => {
    if (context.onActionClick) {
      context.onActionClick(actionName);
    }
  };

  const title = source ? `Action: ${actionName} (${source.toUpperCase()})` : `Action: ${actionName}`;

  return (
    <button
      className="tag-action"
      onClick={handleActionClick}
      title={title}
    >
      {actionName}
    </button>
  );
}

/**
 * Render skill tag {@skill perception} → "Perception" or {@skill Hide|XPHB} → "Hide"
 */
function renderSkillTag(content, context) {
  // Split on | for source specification
  // Format: {@skill skillname|source} or just {@skill skillname}
  const parts = content.split('|');
  const skillName = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';

  const handleSkillClick = () => {
    if (context.onSkillClick) {
      context.onSkillClick(skillName);
    }
  };

  const title = source ? `Skill: ${skillName} (${source.toUpperCase()})` : `Skill: ${skillName}`;

  return (
    <button
      className="tag-skill"
      onClick={handleSkillClick}
      title={title}
    >
      {skillName}
    </button>
  );
}

/**
 * Render sense tag {@sense darkvision} → "darkvision" or {@sense Tremorsense|XPHB} → "Tremorsense"
 */
function renderSenseTag(content, context) {
  // Split on | for source specification
  // Format: {@sense sensename|source} or just {@sense sensename}
  const parts = content.split('|');
  const senseName = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';

  const title = source ? `Sense: ${senseName} (${source.toUpperCase()})` : `Sense: ${senseName}`;

  return (
    <span className="tag-sense" title={title}>
      {senseName}
    </span>
  );
}

/**
 * Render variant rule tag {@variantrule Advantage|XPHB} → "Advantage"
 */
function renderVariantRuleTag(content, context) {
  // Split on | for source specification
  // Format: {@variantrule rule|source} or {@variantrule rule|source|displayText}
  const parts = content.split('|');
  const rule = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';
  const displayText = parts[2]?.trim() || '';

  // Use displayText if provided, otherwise use the rule name
  const display = displayText || rule;

  const handleVariantRuleClick = () => {
    if (context.onVariantRuleClick) {
      context.onVariantRuleClick(rule);
    }
  };

  const title = source ? `Variant Rule: ${rule} (${source.toUpperCase()})` : `Variant Rule: ${rule}`;

  return (
    <button
      className="tag-variantrule"
      onClick={handleVariantRuleClick}
      title={title}
    >
      {display}
    </button>
  );
}

/**
 * Render d20 test tag {@d20 D20 Test|XPHB} → "D20 Test"
 */
function renderD20Tag(content, context) {
  // Split on | for source specification
  // Format: {@d20 test|source} or {@d20 test|source|displayText}
  const parts = content.split('|');
  const test = parts[0]?.trim() || '';
  const source = parts[1]?.trim() || '';
  const displayText = parts[2]?.trim() || '';

  // Use displayText if provided, otherwise use the test name
  const display = displayText || test;

  const handleD20Click = () => {
    if (context.onD20Click) {
      context.onD20Click(test);
    }
  };

  const title = source ? `D20 Test: ${test} (${source.toUpperCase()})` : `D20 Test: ${test}`;

  return (
    <button
      className="tag-d20"
      onClick={handleD20Click}
      title={title}
    >
      {display}
    </button>
  );
}

/**
 * Render a list of entries (utility for components)
 * @param {array} entries - Array of entries
 * @param {object} context - Rendering context
 * @returns {React.ReactNode} Rendered entries
 */
export function renderEntries(entries, context = {}) {
  if (!Array.isArray(entries)) return null;

  return entries.map((entry, idx) => (
    <div key={idx} className="rendered-entry">
      {renderEntry(entry, context)}
    </div>
  ));
}

/**
 * Create a rendering context with callbacks
 * @param {object} callbacks - Callback functions
 * @returns {object} Rendering context
 */
export function createRenderContext(callbacks = {}) {
  return {
    onDiceRoll: callbacks.onDiceRoll,
    onSpellClick: callbacks.onSpellClick,
    onItemClick: callbacks.onItemClick,
    onCreatureClick: callbacks.onCreatureClick,
    onConditionClick: callbacks.onConditionClick,
    onActionClick: callbacks.onActionClick,
    onSkillClick: callbacks.onSkillClick,
    ...callbacks
  };
}
