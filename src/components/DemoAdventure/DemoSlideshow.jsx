import React, { useState } from 'react';

const slides = [
  {
    text: "The Kingdom of Eldoria has enjoyed a century of peace...",
    // In a real app, we'd import images. For now, we use placeholders.
    placeholderText: "Map of the Region"
  },
  {
    text: "But deep in the Misty Forests, the Monastery of the Withered Hand has gone silent.",
    placeholderText: "Ruined Monastery in Fog"
  },
  {
    text: "Monks who once healed the sick now shamble through the halls as restless dead.",
    placeholderText: "Undead Monks"
  },
  {
    text: "Strange symbols have appeared on the walls, pulsating with necrotic energy.",
    placeholderText: "Glowing Runes on Stone"
  },
  {
    text: "The Abbot, once a holy man, has been twisted by a dark power.",
    placeholderText: "Silhouette of Corrupted Abbot"
  },
  {
    text: "It is time to enter the Sanctum and cleanse the corruption.",
    placeholderText: "The Monastery Gates"
  }
];

const DemoSlideshow = ({ onFinish }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(curr => curr + 1);
    } else {
      onFinish();
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(curr => curr - 1);
    }
  };

  const slide = slides[currentSlide];

  return (
    <div className="demo-slideshow-screen" onClick={nextSlide}>
      <div className="slide-content">
        <div className="slide-image-placeholder">
           {slide.placeholderText}
        </div>

        <p className="slide-text">
          {slide.text}
        </p>

        <div className="slide-nav">
          <button className="demo-btn" style={{padding: '0.5rem 1rem', fontSize:'1rem'}} onClick={(e) => { e.stopPropagation(); prevSlide(); }} disabled={currentSlide===0}>
            Back
          </button>

          <div style={{display:'flex', gap:'5px', alignItems:'center'}}>
             {slides.map((_, idx) => (
                <div key={idx} style={{
                   width: '10px', height: '10px', borderRadius:'50%',
                   background: idx === currentSlide ? '#8a2be2' : '#444'
                }} />
             ))}
          </div>

          <button className="demo-btn" style={{padding: '0.5rem 1rem', fontSize:'1rem'}} onClick={(e) => { e.stopPropagation(); nextSlide(); }}>
            {currentSlide === slides.length - 1 ? 'ENTER' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DemoSlideshow;
