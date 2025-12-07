/**
 * GauntletStoryIntro.jsx
 * Story introduction sequence for "The Gauntlet in The Dark"
 * Features dual-orientation text bubbles for shared table play
 * and personal backstories displayed in each player's HUD corner
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { STORY_INTRO_SLIDES, TITLE_SCREEN, getCharacterBackstory } from './GauntletBackstories';
import './GauntletStoryIntro.css';

const GauntletStoryIntro = ({ 
  selectedCharacters, // { topLeft: {id, name, ...}, topRight: {...}, bottomLeft: {...}, bottomRight: {...} }
  onComplete 
}) => {
  const { state } = useGame();
  const hudScale = state.settings?.hudScale || 1;
  const uiScale = state.settings?.uiScale || 1;
  
  const [currentSlide, setCurrentSlide] = useState(0);
  const [fadeState, setFadeState] = useState('visible'); // 'visible', 'fading', 'hidden'
  const [showTitle, setShowTitle] = useState(false);
  const [titleFadeIn, setTitleFadeIn] = useState(false);

  const totalSlides = STORY_INTRO_SLIDES?.length || 0;

  const goToNextSlide = useCallback(() => {
    if (currentSlide < totalSlides - 1) {
      // Fade out
      setFadeState('fading');
      setTimeout(() => {
        setCurrentSlide(prev => prev + 1);
        setFadeState('visible');
      }, 500);
    } else {
      // Show title screen
      setFadeState('fading');
      setTimeout(() => {
        setShowTitle(true);
        setTimeout(() => setTitleFadeIn(true), 100);
      }, 500);
    }
  }, [currentSlide, totalSlides]);

  const handleContinue = () => {
    if (showTitle) {
      onComplete();
    } else {
      goToNextSlide();
    }
  };

  // Auto-advance disabled - let players control pacing
  // useEffect(() => {
  //   const timer = setTimeout(goToNextSlide, 8000);
  //   return () => clearTimeout(timer);
  // }, [currentSlide, goToNextSlide]);

  const currentStorySlide = STORY_INTRO_SLIDES?.[currentSlide];

  // Add safety check for currentStorySlide
  if (!currentStorySlide && !showTitle) {
    console.error(`[GauntletStoryIntro] Invalid slide index: ${currentSlide}, total slides: ${totalSlides}`);
    return <div className="gauntlet-story-intro error">Loading story...</div>;
  }

  // Get backstories for each corner
  const getCornerBackstory = (corner) => {
    const char = selectedCharacters?.[corner];
    if (!char) return null;
    return getCharacterBackstory(char.id, char.name);
  };

  // Safety check for TITLE_SCREEN
  if (!TITLE_SCREEN) {
    console.error('[GauntletStoryIntro] TITLE_SCREEN is undefined');
    return <div className="gauntlet-story-intro error">Loading title screen...</div>;
  }

  if (showTitle) {
    return (
      <div className="gauntlet-story-intro title-screen">
        <div className={`title-background ${titleFadeIn ? 'visible' : ''}`}>
          <img src={TITLE_SCREEN?.image || '/assets/campaign/gauntlet/story/webp/gauntlet_title_1.webp'} alt="The Gauntlet" />
        </div>
        
        <div 
          className={`title-content ${titleFadeIn ? 'visible' : ''}`}
          style={{ transform: `translateY(0) scale(${uiScale})` }}
        >
          <h1 className="title-main">{TITLE_SCREEN?.title || 'THE GAUNTLET'}</h1>
          <h2 className="title-sub">{TITLE_SCREEN?.subtitle || 'IN THE DARK'}</h2>
          <p className="title-tagline">{TITLE_SCREEN?.tagline || 'Fight. Survive. Escape.'}</p>
        </div>

        {/* Dual Continue Buttons */}
        <button 
          className={`continue-btn bottom ${titleFadeIn ? 'visible' : ''}`}
          onClick={handleContinue}
          style={{ transform: `translateX(-50%) scale(${uiScale})` }}
        >
          Begin the Gauntlet
        </button>
        <button 
          className={`continue-btn top rotated ${titleFadeIn ? 'visible' : ''}`}
          onClick={handleContinue}
          style={{ transform: `translateX(-50%) rotate(180deg) scale(${uiScale})` }}
        >
          Begin the Gauntlet
        </button>
      </div>
    );
  }

  return (
    <div 
      className="gauntlet-story-intro"
      style={{ 
        '--ui-scale': uiScale,
        '--hud-scale': hudScale
      }}
    >
      {/* Background Image */}
      <div className={`story-background ${fadeState}`}>
        <img 
          src={currentStorySlide?.image || '/assets/campaign/gauntlet/story/webp/gauntlet_intro_1.webp'} 
          alt={`Story ${currentSlide + 1}`} 
        />
        <div className="story-vignette" />
      </div>

      {/* Bottom Text Bubble (Normal orientation) */}
      <div 
        className={`story-bubble bottom ${fadeState}`}
      >
        <div className="bubble-content">
          <p className="story-text">{currentStorySlide?.text || 'Loading story...'}</p>
          <div className="slide-progress">
            {STORY_INTRO_SLIDES?.map((_, idx) => (
              <span 
                key={idx} 
                className={`progress-dot ${idx === currentSlide ? 'active' : ''} ${idx < currentSlide ? 'completed' : ''}`}
              />
            )) || <span className="progress-dot active" />}
          </div>
          <button className="continue-btn" onClick={handleContinue}>
            {currentSlide < totalSlides - 1 ? 'Continue' : 'Enter The Gauntlet'}
          </button>
        </div>
      </div>

      {/* Top Text Bubble (Rotated 180° for players across the table) */}
      <div 
        className={`story-bubble top rotated ${fadeState}`}
      >
        <div className="bubble-content">
          <p className="story-text">{currentStorySlide?.text || 'Loading story...'}</p>
          <div className="slide-progress">
            {STORY_INTRO_SLIDES?.map((_, idx) => (
              <span 
                key={idx} 
                className={`progress-dot ${idx === currentSlide ? 'active' : ''} ${idx < currentSlide ? 'completed' : ''}`}
              />
            )) || <span className="progress-dot active" />}
          </div>
          <button className="continue-btn" onClick={handleContinue}>
            {currentSlide < totalSlides - 1 ? 'Continue' : 'Enter The Gauntlet'}
          </button>
        </div>
      </div>

      {/* Personal Backstory HUD Panels - One in each corner */}
      {selectedCharacters && ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'].map(corner => {
        const backstoryData = getCornerBackstory(corner);
        if (!backstoryData) return null;
        
        const char = selectedCharacters[corner];
        if (!char) return null;
        
        const isTopCorner = corner.includes('top');
        
        return (
          <div 
            key={corner} 
            className={`backstory-hud ${corner} ${isTopCorner ? 'rotated' : ''}`}
          >
            <div className="backstory-portrait">
              <img 
                src={backstoryData?.heroImage || '/assets/characterportraits/character_portraits_hero/fighter_male_human.webp'} 
                alt={char?.name || 'Character'} 
              />
            </div>
            <div className="backstory-content">
              <h3 className="backstory-name">
                <span className="name-highlight">{char?.name || 'Unknown Hero'}</span>
              </h3>
              <p className="backstory-race-class">{char?.race || 'Unknown'} {char?.class || 'Hero'}</p>
              <div className="backstory-text">
                {backstoryData?.backstory ? 
                  backstoryData.backstory.split(char.name).map((part, idx, arr) => (
                    <React.Fragment key={idx}>
                      {part}
                      {idx < arr.length - 1 && <span className="name-highlight">{char.name}</span>}
                    </React.Fragment>
                  )) : 
                  `${char?.name || 'A hero'} was captured by Drow raiders and dragged into the depths of the Underdark. Now they must fight in The Gauntlet to earn their freedom—or die trying.`
                }
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default GauntletStoryIntro;
