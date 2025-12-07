import React from 'react';

const DemoEntry = ({ onContinue }) => {
  return (
    <div className="demo-header-screen demo-entry-screen">
      <h1 className="demo-title">Sanctum of the Withered Hand</h1>
      <h2 className="demo-subtitle">A short cooperative RPG dungeon crawl for 1–4 players.</h2>

      <p className="demo-description">
        Choose up to four champions and experience a unique adventure where each hero’s background,
        personality, and bonds shape the journey.
      </p>

      <button className="demo-btn" onClick={onContinue}>
        Continue
      </button>
    </div>
  );
};

export default DemoEntry;
