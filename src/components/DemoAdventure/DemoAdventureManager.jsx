import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import DemoEntry from './DemoEntry';
import DemoStory from './DemoStory';
import DemoCharacterSelection from './DemoCharacterSelection';
import DemoSlideshow from './DemoSlideshow';
import { getCoopHeroes } from '../../config/coopHeroes';
import './demoAdventure.css';

const DemoAdventureManager = () => {
  const { state, dispatch, updateSettings } = useGame();
  const [step, setStep] = useState('entry'); // entry, story, selection, slideshow, active
  const [selectionData, setSelectionData] = useState(null);

  const handleStartSelection = () => {
    setStep('selection');
  };

  const handleSelectionComplete = (selectedSlots) => {
    // selectedSlots: { topLeft: heroObj, topRight: ... }
    // We store this temporarily or just pass it to the slideshow finish handler via state
    // But since this component manages the flow, we can just store it in a ref or state
    // For simplicity, let's pass it down or store it here.
    // I'll update the state with the selected heroes.
    setSelectionData(selectedSlots);
    setStep('slideshow');
  };

  // If demo mode isn't active in global state, render nothing
  if (!state.demoModeActive) return null;

  const handleStartGame = () => {
    // Handle async operation internally to maintain sync interface
    (async () => {
      // 1. Reset Game State
      dispatch({ type: 'RESET_GAME_FOR_DEMO' });

      // 2. Add Characters
      const corners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
      const coopHeroes = await getCoopHeroes(); // Get full data to ensure we have fresh copies

      corners.forEach(corner => {
        const slotData = selectionData[corner];
        if (slotData) {
          const baseHero = coopHeroes.find(h => h.id === slotData.id);
          if (baseHero) {
            // Clone and update name
            const newHero = {
              ...baseHero,
              name: slotData.name,
              hudCorner: corner.replace(/([A-Z])/g, '-$1').toLowerCase() // top-left, etc.
            };

            dispatch({ type: 'ADD_PLAYER_CHARACTER', payload: newHero });

            // Spawn Token
            // Determine spawn position based on corner? Or just a cluster.
            // Let's spawn them in a grid pattern.
            let spawnX = 5, spawnY = 5;
            if (corner === 'topLeft') { spawnX = 4; spawnY = 4; }
            if (corner === 'topRight') { spawnX = 6; spawnY = 4; }
            if (corner === 'bottomLeft') { spawnX = 4; spawnY = 6; }
            if (corner === 'bottomRight') { spawnX = 6; spawnY = 6; }

            const token = {
              ...newHero,
              gridX: spawnX,
              gridY: spawnY,
              isPlayer: true,
              hp: newHero.hitPoints.current,
              maxHp: newHero.hitPoints.max
            };
            dispatch({ type: 'ADD_CHARACTER_TOKEN', payload: token });
          }
        }
      });

      // 3. Set Map
      // We'll use a specific map for the demo. 'map1_vid' is default but maybe we want 'stronghold-gates-jungle' or something if available.
      // Let's stick to default or the first valid one.
      // dispatch({ type: 'SET_MAP', payload: 'map1_vid' });

      // 4. Update Settings
      updateSettings({
        showPlayerHUDs: true,
        fogOfWarEnabled: true,
        showMusicWidget: true
      });

      // 5. End "Demo Setup Mode" (hide this overlay) but keep "Demo Active" context if needed for special rules
      // For now, we just hide the overlay.
      // Actually, "demoModeActive" controls this overlay visibility.
      // We should toggle it off to reveal the game.
      // But maybe we want a "Quit Demo" button later?
      dispatch({ type: 'END_DEMO_MODE' });
    })();
  };

  return (
    <div className="demo-adventure-overlay">
      {step === 'entry' && <DemoEntry onContinue={() => setStep('story')} />}
      {step === 'story' && <DemoStory onContinue={() => setStep('selection')} />}
      {step === 'selection' && (
        <DemoCharacterSelection
          onContinue={handleSelectionComplete}
          onBack={() => setStep('story')}
        />
      )}
      {step === 'slideshow' && <DemoSlideshow onFinish={handleStartGame} />}
    </div>
  );
};

export default DemoAdventureManager;
