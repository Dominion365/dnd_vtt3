import React, { useState } from 'react';
import '../Gauntlet/Gauntlet.css'; // Reuse Gauntlet styles for base layout

const slides = [
    {
        text: "Welcome to the Grand Adventure! Your journey begins in the bustling trade city of Oakhaven, a beacon of hope in a world of mystery.",
        bg: "linear-gradient(135deg, #3d2b1f 0%, #6d4c41 100%)"
    },
    {
        text: "Ancient ruins have been discovered in the Whispering Woods, promising riches and glory to those brave enough to explore them.",
        bg: "linear-gradient(135deg, #2e3b23 0%, #4caf50 100%)"
    },
    {
        text: "Gather your companions, sharpen your blades, and prepare your spells. The legends of tomorrow are written today.",
        bg: "linear-gradient(135deg, #1a237e 0%, #3949ab 100%)"
    },
    {
        text: "Survive the unknown. Master your destiny. Become the heroes this world needs.",
        bg: "linear-gradient(135deg, #424242 0%, #212121 100%)"
    }
];

const AdventureIntro = ({ onContinue }) => {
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
        <div className="gauntlet-intro adventure-intro" style={{ background: currentSlide.bg }}>
            <div className="gauntlet-slide-content">
                <h1 className="gauntlet-title" style={{ color: '#ffd54f', textShadow: '0 0 15px rgba(255, 213, 79, 0.6)' }}>Adventure Mode</h1>
                <div className="gauntlet-slide-text" style={{ color: '#fff' }}>
                    {currentSlide.text}
                </div>
                <div className="slide-controls">
                    <button
                        className="gauntlet-btn"
                        onClick={handleNext}
                        style={{
                            background: 'linear-gradient(to bottom, #ffa000, #ff8f00)',
                            borderColor: '#ffd54f',
                            boxShadow: '0 0 10px rgba(255, 213, 79, 0.4)'
                        }}
                    >
                        {slideIndex < slides.length - 1 ? "Next" : "Assemble Party"}
                    </button>
                </div>
                <div className="gauntlet-slide-indicators">
                    {slides.map((_, idx) => (
                        <span
                            key={idx}
                            className={`gauntlet-indicator ${idx === slideIndex ? 'active' : ''}`}
                            style={{ backgroundColor: idx === slideIndex ? '#ffd54f' : 'rgba(255,255,255,0.3)' }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AdventureIntro;
