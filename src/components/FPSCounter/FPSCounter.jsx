import React from 'react';
import './FPSCounter.css';

const FPSCounter = ({ fps }) => {
  return (
    <div className="fps-counter">
      FPS: {fps}
    </div>
  );
};

export default FPSCounter;