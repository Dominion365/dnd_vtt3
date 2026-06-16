/**
 * DruidResourceDisplay Component
 * Displays Druid's Wild Shape uses, Starry Form status, and subclass abilities
 * Full Druid features (Wild Shape, Circle abilities) appear in the Actions tab
 */

import React, { useState } from 'react';
import { 
  getDruidLevel, 
  getSubclass, 
  getWildShapeUses, 
  getMaxCRDisplay,
  getWildShapeTempHP,
  hasWildShapeActive,
  canUseWildShape,
  canUseWildResurgence,
  hasWildResurgence,
  // Stars
  hasStarryForm,
  getActiveStarryForm,
  canActivateStarryForm,
  hasCosmicOmen,
  getCosmicOmenType,
  hasTwinklingConstellations,
  hasFullOfStars,
  STARRY_CONSTELLATIONS,
  // Moon
  canHealInWildShape,
  hasMoonlightStep,
  getMoonHealAmount,
  // Land
  canUseNaturalRecovery,
  getNaturalRecoverySlots,
  getLandType,
  LAND_TYPES,
  // Sea
  hasOceanicGift,
  hasStormborn,
  canUseLeviathanForm
} from '../../../utils/druidUtils.js';
import './DruidResourceDisplay.css';

const DruidResourceDisplay = ({ 
  character, 
  onWildShape,
  onRevertWildShape,
  onStarryForm,
  onChangeConstellation,
  onEndStarryForm,
  onArcherAttack,
  onCosmicOmen,
  onFullOfStarsNova,
  onMoonHeal,
  onMoonlightStep,
  onNaturalRecovery,
  onWildResurgence,
  onWrathOfSea,
  compact = false,
  isTurn = false,
  turnState = {}
}) => {
  // Only show for Druids
  if (!character || character.class !== 'Druid') return null;
  
  const level = getDruidLevel(character);
  const subclass = getSubclass(character);
  
  // Get Wild Shape feature
  const wildShapeFeature = character.features?.find(f => 
    f.id === 'wild-shape' || f.name?.toLowerCase() === 'wild shape'
  );
  
  // Get current Wild Shape state
  const isTransformed = hasWildShapeActive(character);
  const beastFormName = character.beastForm || null;
  const maxWildShapeUses = wildShapeFeature?.uses?.max || getWildShapeUses(level);
  const currentWildShapeUses = wildShapeFeature?.uses?.current ?? maxWildShapeUses;
  const maxCR = getMaxCRDisplay(level);
  
  // Wild Resurgence (L5+)
  const hasResurgence = hasWildResurgence(character);
  const resurgenceCheck = canUseWildResurgence(character);
  const canResurgence = resurgenceCheck.canUse;
  
  // Check Wild Shape availability
  const wildShapeCheck = canUseWildShape(character, turnState);
  const canTransform = wildShapeCheck.canUse && isTurn;
  
  // Starry Form state (Stars subclass)
  const hasStarry = hasStarryForm(character);
  const activeConstellation = getActiveStarryForm(character);
  const starryFormCheck = canActivateStarryForm(character, turnState);
  const canActivateStarry = starryFormCheck.canUse && isTurn;
  
  // Cosmic Omen (Stars L6+)
  const hasCosmic = hasCosmicOmen(character);
  const cosmicOmenType = getCosmicOmenType(character);
  const cosmicAvailable = character.cosmicOmen?.available !== false;
  
  // Twinkling & Nova (Stars L10+, L14+)
  const hasTwinkling = hasTwinklingConstellations(character);
  const hasNova = hasFullOfStars(character);
  const novaUsed = character.starryForm?.novaUsed;
  
  // Moon abilities
  const canMoonHeal = canHealInWildShape(character) && isTransformed;
  const hasMoonStep = hasMoonlightStep(character);
  const moonStepUsed = character.moon?.moonlightStep?.used;
  
  // Land abilities
  const naturalRecoveryCheck = canUseNaturalRecovery(character);
  const canNaturalRecovery = naturalRecoveryCheck.canUse;
  const landType = getLandType(character);
  
  // Sea abilities
  const hasOceanic = hasOceanicGift(character);
  const hasStorm = hasStormborn(character);
  const canLeviathan = canUseLeviathanForm(character);
  
  // Compact display (for header) - show Wild Shape uses with clickable buttons
  if (compact) {
    return (
      <div className={`druid-resources-compact subclass-${subclass || 'default'}`}>
        {/* Wild Shape / Transformed State */}
        {isTransformed ? (
          <button 
            className="resource-compact-btn wild-shape active"
            onClick={onRevertWildShape}
            disabled={!isTurn}
            title={`Revert from ${beastFormName || 'Beast Form'} (Bonus Action)`}
          >
            <span className="resource-icon">🐺</span>
            <span className="resource-count">{currentWildShapeUses}/{maxWildShapeUses}</span>
            <span className="beast-form-badge">{beastFormName?.substring(0, 6) || 'Beast'}</span>
          </button>
        ) : (
          <button 
            className={`resource-compact-btn wild-shape ${canTransform ? 'available' : 'unavailable'}`}
            onClick={onWildShape}
            disabled={!canTransform}
            title={canTransform 
              ? `Wild Shape: Transform into beast (CR ${maxCR}, +${getWildShapeTempHP(level)} temp HP) (Bonus Action)`
              : wildShapeCheck.reason || `Wild Shape: ${currentWildShapeUses}/${maxWildShapeUses}`
            }
          >
            <span className="resource-icon">🦌</span>
            <span className="resource-count">{currentWildShapeUses}/{maxWildShapeUses}</span>
          </button>
        )}
        
        {/* Wild Resurgence (L5+) */}
        {hasResurgence && currentWildShapeUses === 0 && (
          <button 
            className={`resource-compact-btn resurgence ${canResurgence ? 'available' : 'unavailable'}`}
            onClick={onWildResurgence}
            disabled={!canResurgence}
            title={canResurgence 
              ? 'Wild Resurgence: Expend a spell slot to regain 1 Wild Shape use'
              : resurgenceCheck.reason || 'Wild Resurgence unavailable'
            }
          >
            <span className="resource-icon">🔄</span>
          </button>
        )}
        
        {/* Stars Subclass: Starry Form */}
        {subclass === 'stars' && (
          <>
            {activeConstellation ? (
              <button 
                className={`resource-compact-btn starry-form active constellation-${activeConstellation}`}
                onClick={() => onChangeConstellation?.()}
                title={`Starry Form: ${STARRY_CONSTELLATIONS[activeConstellation]?.name} - Click to change constellation`}
              >
                <span className="resource-icon">{STARRY_CONSTELLATIONS[activeConstellation]?.icon}</span>
                <span className="constellation-name">{activeConstellation.substring(0, 4)}</span>
              </button>
            ) : (
              <button 
                className={`resource-compact-btn starry-form ${canActivateStarry ? 'available' : 'unavailable'}`}
                onClick={onStarryForm}
                disabled={!canActivateStarry}
                title={canActivateStarry 
                  ? 'Starry Form: Assume celestial constellation form (Bonus Action)'
                  : starryFormCheck.reason || 'Starry Form unavailable'
                }
              >
                <span className="resource-icon">⭐</span>
              </button>
            )}
            
            {/* Archer Attack (when in Archer form) */}
            {activeConstellation === 'archer' && (
              <button 
                className={`resource-compact-btn archer-attack ${isTurn && !turnState.bonusActionUsed ? 'available' : 'unavailable'}`}
                onClick={onArcherAttack}
                disabled={!isTurn || turnState.bonusActionUsed}
                title="Archer Attack: 60ft, 1d8+WIS radiant (Bonus Action)"
              >
                <span className="resource-icon">🎯</span>
              </button>
            )}
            
            {/* Cosmic Omen (L6+) */}
            {hasCosmic && (
              <button 
                className={`resource-compact-btn cosmic-omen ${cosmicOmenType} ${cosmicAvailable ? 'available' : 'unavailable'}`}
                onClick={onCosmicOmen}
                disabled={!cosmicAvailable}
                title={cosmicAvailable 
                  ? `Cosmic Omen (${cosmicOmenType === 'weal' ? 'Weal +1d6' : 'Woe -1d6'}): Modify a d20 roll within 30ft (Reaction)`
                  : 'Cosmic Omen: Already used'
                }
              >
                <span className="resource-icon">{cosmicOmenType === 'weal' ? '☀️' : '🌙'}</span>
              </button>
            )}
            
            {/* Full of Stars Nova (L14+) */}
            {hasNova && activeConstellation && (
              <button 
                className={`resource-compact-btn nova ${!novaUsed ? 'available' : 'unavailable'}`}
                onClick={onFullOfStarsNova}
                disabled={novaUsed}
                title={!novaUsed 
                  ? 'Full of Stars Nova: 30ft blast, CON save or blinded (Action)'
                  : 'Nova: Already used this rest'
                }
              >
                <span className="resource-icon">💫</span>
              </button>
            )}
          </>
        )}
        
        {/* Moon Subclass */}
        {subclass === 'moon' && (
          <>
            {/* Heal in Wild Shape */}
            {canMoonHeal && (
              <button 
                className={`resource-compact-btn moon-heal ${isTurn && !turnState.bonusActionUsed ? 'available' : 'unavailable'}`}
                onClick={onMoonHeal}
                disabled={!isTurn || turnState.bonusActionUsed}
                title="Combat Wild Shape Heal: Expend spell slot to heal (Bonus Action)"
              >
                <span className="resource-icon">🌙</span>
                <span className="label">Heal</span>
              </button>
            )}
            
            {/* Moonlight Step (L10+) */}
            {hasMoonStep && (
              <button 
                className={`resource-compact-btn moonlight-step ${!moonStepUsed && isTurn ? 'available' : 'unavailable'}`}
                onClick={onMoonlightStep}
                disabled={moonStepUsed || !isTurn}
                title={!moonStepUsed 
                  ? 'Moonlight Step: Teleport 30ft in dim/dark (Bonus Action)'
                  : 'Moonlight Step: Already used'
                }
              >
                <span className="resource-icon">🌕</span>
              </button>
            )}
          </>
        )}
        
        {/* Land Subclass */}
        {subclass === 'land' && (
          <button 
            className={`resource-compact-btn natural-recovery ${canNaturalRecovery ? 'available' : 'unavailable'}`}
            onClick={onNaturalRecovery}
            disabled={!canNaturalRecovery}
            title={canNaturalRecovery 
              ? `Natural Recovery: Regain up to ${getNaturalRecoverySlots(level)} levels of spell slots (Short Rest)`
              : naturalRecoveryCheck.reason || 'Natural Recovery: Already used'
            }
          >
            <span className="resource-icon">🌿</span>
          </button>
        )}
        
        {/* Sea Subclass */}
        {subclass === 'sea' && (
          <>
            {/* Wrath of the Sea */}
            <button 
              className={`resource-compact-btn wrath-sea ${isTurn && !turnState.bonusActionUsed ? 'available' : 'unavailable'}`}
              onClick={onWrathOfSea}
              disabled={!isTurn || turnState.bonusActionUsed}
              title="Wrath of the Sea: 1d6+WIS cold/lightning, push 15ft (Bonus Action)"
            >
              <span className="resource-icon">🌊</span>
            </button>
            
            {/* Oceanic Gift indicator */}
            {hasOceanic && (
              <span className="passive-indicator oceanic" title="Oceanic Gift: Swim speed, water breathing">
                🐠
              </span>
            )}
          </>
        )}
      </div>
    );
  }
  
  // Full display mode (expanded)
  return (
    <div className={`druid-resource-display subclass-${subclass || 'default'}`}>
      {/* Wild Shape Section */}
      <div className="wild-shape-section">
        <div className="section-header">
          <span className="section-icon">{isTransformed ? '🐺' : '🦌'}</span>
          <span className="section-label">Wild Shape</span>
          {isTransformed && <span className="transformed-indicator">IN FORM</span>}
        </div>
        
        {/* Wild Shape Uses */}
        <div className="wild-shape-uses">
          <div className="uses-pips">
            {Array.from({ length: maxWildShapeUses }).map((_, i) => (
              <div 
                key={i}
                className={`use-pip ${i < currentWildShapeUses ? 'available' : 'used'}`}
                title={i < currentWildShapeUses ? 'Available' : 'Used'}
              />
            ))}
          </div>
          <div className="uses-text">
            {currentWildShapeUses}/{maxWildShapeUses} uses (CR {maxCR})
          </div>
        </div>
        
        {/* Beast Form Info (when transformed) */}
        {isTransformed && (
          <div className="beast-form-info">
            <div className="beast-name">{beastFormName || 'Beast Form'}</div>
            <div className="beast-hp">
              HP: {character.hitPoints?.current}/{character.hitPoints?.max}
              {character.hitPoints?.temp > 0 && (
                <span className="temp-hp"> (+{character.hitPoints.temp} temp)</span>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Subclass Section */}
      {subclass && (
        <div className={`subclass-section ${subclass}`}>
          {/* Stars Subclass */}
          {subclass === 'stars' && (
            <>
              <div className="section-header">
                <span className="section-icon">⭐</span>
                <span className="section-label">Circle of Stars</span>
              </div>
              
              {/* Starry Form Status */}
              <div className="starry-form-status">
                {activeConstellation ? (
                  <div className={`active-constellation ${activeConstellation}`}>
                    <span className="constellation-icon">{STARRY_CONSTELLATIONS[activeConstellation]?.icon}</span>
                    <span className="constellation-name">{STARRY_CONSTELLATIONS[activeConstellation]?.name}</span>
                    {hasTwinkling && <span className="upgraded-badge">★</span>}
                  </div>
                ) : (
                  <div className="starry-inactive">Starry Form inactive</div>
                )}
              </div>
              
              {/* Cosmic Omen */}
              {hasCosmic && (
                <div className={`cosmic-omen-display ${cosmicOmenType}`}>
                  <span className="omen-icon">{cosmicOmenType === 'weal' ? '☀️' : '🌙'}</span>
                  <span className="omen-text">
                    {cosmicOmenType === 'weal' ? 'Weal (+1d6)' : 'Woe (-1d6)'}
                  </span>
                  <span className={`omen-status ${cosmicAvailable ? 'ready' : 'used'}`}>
                    {cosmicAvailable ? 'Ready' : 'Used'}
                  </span>
                </div>
              )}
            </>
          )}
          
          {/* Moon Subclass */}
          {subclass === 'moon' && (
            <>
              <div className="section-header">
                <span className="section-icon">🌙</span>
                <span className="section-label">Circle of the Moon</span>
              </div>
              
              {hasMoonStep && (
                <div className="moonlight-step-display">
                  <span className="ability-icon">🌕</span>
                  <span className="ability-text">Moonlight Step</span>
                  <span className={`ability-status ${!moonStepUsed ? 'ready' : 'used'}`}>
                    {!moonStepUsed ? 'Ready' : 'Used'}
                  </span>
                </div>
              )}
            </>
          )}
          
          {/* Land Subclass */}
          {subclass === 'land' && landType && (
            <>
              <div className="section-header">
                <span className="section-icon">🌿</span>
                <span className="section-label">Circle of the Land</span>
              </div>
              
              <div className="land-type-display">
                <span className="land-icon">
                  {landType === 'arid' && '🏜️'}
                  {landType === 'polar' && '❄️'}
                  {landType === 'temperate' && '🌲'}
                  {landType === 'tropical' && '🌴'}
                </span>
                <span className="land-name">{LAND_TYPES[landType]?.name}</span>
              </div>
              
              <div className="natural-recovery-display">
                <span className="ability-icon">♻️</span>
                <span className="ability-text">Natural Recovery</span>
                <span className={`ability-status ${canNaturalRecovery ? 'ready' : 'used'}`}>
                  {canNaturalRecovery ? `${getNaturalRecoverySlots(level)} levels` : 'Used'}
                </span>
              </div>
            </>
          )}
          
          {/* Sea Subclass */}
          {subclass === 'sea' && (
            <>
              <div className="section-header">
                <span className="section-icon">🌊</span>
                <span className="section-label">Circle of the Sea</span>
              </div>
              
              <div className="sea-abilities">
                {hasOceanic && (
                  <div className="ability-badge oceanic">
                    <span>🐠</span> Swim & Breathe
                  </div>
                )}
                {hasStorm && (
                  <div className="ability-badge stormborn">
                    <span>⚡</span> Stormborn
                  </div>
                )}
                {canLeviathan && (
                  <div className="ability-badge leviathan">
                    <span>🐋</span> Leviathan Form
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default DruidResourceDisplay;
