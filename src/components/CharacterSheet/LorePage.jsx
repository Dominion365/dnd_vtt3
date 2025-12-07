import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { renderEntries, createRenderContext } from '../../utils/5etoolsRenderer';
import CollapsibleSection from './CollapsibleSection';
import {
  getHeroImagePath,
  getHeroImageVariations,
  loadMonsterFluff,
  formatFluffEntries,
  imageExists
} from '../../utils/monsterImageUtils';

/**
 * LorePage - Hero image and creature lore/description
 * Page 2 of the two-page bestiary sheet design
 */
const LorePage = ({ template, instance, instanceId }) => {
  const { dispatch } = useGame();
  const [heroImage, setHeroImage] = useState(null);
  const [fluffData, setFluffData] = useState(null);
  const [isLoadingFluff, setIsLoadingFluff] = useState(true);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!template) return;
    
    // Use fluff data from template (already loaded in monsterDataLoader)
    setFluffData(template.fluff || null);
    setIsLoadingFluff(false);
    
    // Load hero image from fluff data or fallback to path-based
    const loadHeroImage = async () => {
      // Try fluff.images first
      if (template.fluff?.images?.[0]?.href?.path) {
        const fluffPath = template.fluff.images[0].href.path;
        const imagePath = `/assets/monsters/images/${fluffPath.replace('bestiary/', '')}`;
        const exists = await imageExists(imagePath);
        if (exists) {
          setHeroImage(imagePath);
          return;
        }
      }
      
      // Fallback to path-based variations
      const imagePaths = getHeroImageVariations(template.name, template.source);
      for (const imagePath of imagePaths) {
        const exists = await imageExists(imagePath);
        if (exists) {
          setHeroImage(imagePath);
          return;
        }
      }
      
      setHeroImage(null);
    };
    
    loadHeroImage();
  }, [template]);
  
  /**
   * Parse dice notation from 5etools format
   * Examples: "2d6+3", "1d8", "3d10+5"
   */
  const parseDiceFormula = (formula) => {
    const match = formula.match(/(\d+)d(\d+)(?:([+-])(\d+))?/);
    if (!match) return null;
    
    const [, count, sides, sign, mod] = match;
    return {
      count: parseInt(count),
      sides: parseInt(sides),
      modifier: mod ? (sign === '+' ? parseInt(mod) : -parseInt(mod)) : 0
    };
  };
  
  /**
   * Roll dice and add to dice log
   */
  const handleDiceRoll = (formula) => {
    const parsed = parseDiceFormula(formula);
    if (!parsed) {
      console.warn('Could not parse dice formula:', formula);
      return;
    }
    
    // Roll the dice
    const rolls = [];
    for (let i = 0; i < parsed.count; i++) {
      rolls.push(Math.floor(Math.random() * parsed.sides) + 1);
    }
    
    const rollTotal = rolls.reduce((sum, r) => sum + r, 0);
    const total = rollTotal + parsed.modifier;
    
    // Determine die type for display
    let dieType = `${parsed.count}d${parsed.sides}`;
    
    dispatch({
      type: 'ADD_DICE_ROLL',
      payload: {
        user: instance.name,
        purpose: 'Damage',
        dieType: dieType,
        result: rollTotal,
        modifier: parsed.modifier,
        total: total,
        timestamp: Date.now()
      }
    });
  };
  
  /**
   * Handle attack roll
   */
  const handleAttackRoll = (bonus) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + bonus;
    
    dispatch({
      type: 'ADD_DICE_ROLL',
      payload: {
        user: instance.name,
        purpose: 'Attack',
        dieType: 'd20',
        result: d20,
        modifier: bonus,
        total: total,
        timestamp: Date.now()
      }
    });
  };
  
  // Create render context with callbacks
  const renderContext = createRenderContext({
    onDiceRoll: handleDiceRoll,
    onSpellClick: (spellName) => {
      // Phase 3 will implement spell lookup
    }
  });

  const handleImageError = () => {
    setImageError(true);
    setHeroImage(null);
  };

  // Render fluff content
  const renderFluffContent = () => {
    if (isLoadingFluff) {
      return <p className="loading-text">Loading lore...</p>;
    }

    if (!fluffData) {
      return (
        <div className="no-fluff-data">
          <p className="placeholder-text">
            No detailed lore available for {template.name}.
          </p>
          {template.type && (
            <p className="basic-info">
              {template.size && <span><strong>Size:</strong> {template.size}</span>}
              {template.type && (
                <span className="info-separator"> • <strong>Type:</strong> {template.type}</span>
              )}
              {template.alignment && (
                <span className="info-separator"> • <strong>Alignment:</strong> {Array.isArray(template.alignment) ? template.alignment.join(', ') : template.alignment}</span>
              )}
            </p>
          )}
        </div>
      );
    }

    // Format entries from fluff data
    let content = '';
    
    if (fluffData.entries && Array.isArray(fluffData.entries)) {
      content = formatFluffEntries(fluffData.entries);
    }

    return (
      <div
        className="fluff-content"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  };

  return (
    <div className="lore-page">
      {/* Hero Image Section - Only show if image exists and loaded successfully */}
      {heroImage && !imageError && (
        <div className="hero-image-container">
          <img
            src={heroImage}
            alt={template.name}
            className="hero-image"
            onError={handleImageError}
          />
        </div>
      )}

      {/* Lore Content Section */}
      <div className="lore-content" style={{ paddingTop: (!heroImage || imageError) ? '20px' : '30px' }}>
        <h2 className="lore-title">{template.name}</h2>
        {renderFluffContent()}
      </div>
      
      {/* Source Attribution */}
      <div className="source-attribution">
        <p><strong>Source:</strong> {template.source}{template.page ? `, p. ${template.page}` : ''}</p>
      </div>
    </div>
  );
};

export default LorePage;