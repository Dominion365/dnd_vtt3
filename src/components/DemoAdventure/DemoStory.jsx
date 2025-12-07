import React from 'react';

const DemoStory = ({ onContinue }) => {
  return (
    <div className="demo-story-screen demo-story-screen" onClick={onContinue}>
      <div className="story-card">
        <h2 className="story-title" style={{ color: 'gold', marginBottom: '1rem', fontFamily: 'Cinzel' }}>The Lantern-Bearers</h2>
        <p className="story-text">
          "Long ago, the Monastery of the Withered Hand was a place of peace and healing.
          Now, the villagers whisper of lights in its broken halls, chanting in forgotten tongues,
          and shadows that move against the moonlight."
        </p>
        <p className="story-text">
          "The adventuring band known as The Lantern-Bearers has been hired to uncover the source
          of the corruption and restore the monastery’s sanctity."
        </p>

        <button className="demo-btn" style={{ marginTop: '2rem' }}>
          Continue to Character Selection
        </button>
      </div>
    </div>
  );
};

export default DemoStory;
