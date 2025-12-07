import React, { useState } from 'react';
import './Gauntlet.css';

const slides = [
  {
    text: "Deep beneath the surface world lies Zaul-V’lyn, City of Webs — heart of Drow power.",
    bg: "#1a0b2e"
  },
  {
    text: "Captured, shackled, and mocked, your group of adventurers is thrown into the Pits of Azure Silk, where slaves and surface-dwellers bleed for entertainment.",
    bg: "#2d1b4e"
  },
  {
    text: "But every kill, every spectacular feat, every roar from the crowd can earn you favor……and perhaps, eventually, a chance at freedom.",
    bg: "#3b1e5e"
  },
  {
    text: "Survive. Entertain. Grow stronger. Die well — or escape the arena.",
    bg: "#4a0e4e"
  }
];

const GauntletIntro = ({ onContinue }) => {
  const [slideIndex, setSlideIndex] = useState(0);

  const handleNext = () => {
    if (slideIndex < slides.length - 1) {
      setSlideIndex(prev => prev + 1);
    } else {
      onContinue();
    }
  };

  const currentSlide = slides[slideIndex];

  return (
    <div className="gauntlet-intro" style={{ backgroundColor: currentSlide.bg }}>
      <div className="gauntlet-slide-content">
        <h1 className="gauntlet-title">Drow Gauntlet</h1>
        <div className="gauntlet-slide-text">
            {currentSlide.text}
        </div>
        <div className="slide-controls">
            <button className="gauntlet-btn" onClick={handleNext}>
                {slideIndex < slides.length - 1 ? "Next" : "Character Selection"}
            </button>
        </div>
        <div className="gauntlet-slide-indicators">
            {slides.map((_, idx) => (
                <span key={idx} className={`gauntlet-indicator ${idx === slideIndex ? 'active' : ''}`} />
            ))}
        </div>
      </div>
    </div>
  );
};

export default GauntletIntro;
