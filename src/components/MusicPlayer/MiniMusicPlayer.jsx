import React, { useState, useRef, useEffect } from 'react';
import { useSharedMusicPlayer } from '../../hooks/useSharedMusicPlayer';
import './MiniMusicPlayer.css';

const MiniMusicPlayer = () => {
  const {
    currentTrackIndex,
    shuffledTracks,
    isPlaying,
    currentFolder,
    loading,
    error,
    folders,
    togglePlayPause,
    skipTrack,
    previousTrack,
    setCurrentFolder
  } = useSharedMusicPlayer();
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const playerRef = useRef(null);

  // Dragging functionality
  const handleMouseDown = (e) => {
    if (e.target.classList.contains('mini-music-player-header')) {
      setIsDragging(true);
      const rect = playerRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  if (loading) {
    return (
      <div 
        className="mini-music-player"
        ref={playerRef}
        style={{ left: position.x, top: position.y }}
      >
        <div className="mini-music-player-header" onMouseDown={handleMouseDown}>
          <span>🎵 Music</span>
          <button onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? '−' : '+'}
          </button>
        </div>
        {isExpanded && (
          <div className="mini-music-player-content">
            <div>Loading music...</div>
          </div>
        )}
      </div>
    );
  }

  if (error) {
    return (
      <div 
        className="mini-music-player"
        ref={playerRef}
        style={{ left: position.x, top: position.y }}
      >
        <div className="mini-music-player-header" onMouseDown={handleMouseDown}>
          <span>🎵 Music</span>
          <button onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? '−' : '+'}
          </button>
        </div>
        {isExpanded && (
          <div className="mini-music-player-content">
            <div>Error: {error.message}</div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div 
      className={`mini-music-player ${isExpanded ? 'expanded' : ''}`}
      ref={playerRef}
      style={{ left: position.x, top: position.y }}
    >
      <div className="mini-music-player-header" onMouseDown={handleMouseDown}>
        <span>🎵 Music</span>
        <button onClick={() => setIsExpanded(!isExpanded)}>
          {isExpanded ? '−' : '+'}
        </button>
      </div>
      {isExpanded && (
        <div className="mini-music-player-content">
          <div className="folder-selector">
            <select
              value={currentFolder}
              onChange={(e) => setCurrentFolder(e.target.value)}
              className="folder-dropdown"
            >
              {folders.map(folder => (
                <option key={folder} value={folder}>{folder}</option>
              ))}
            </select>
          </div>
          <div className="music-controls">
            <button onClick={previousTrack} title="Previous Track">⏮</button>
            <button onClick={togglePlayPause} title={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? '⏸' : '▶'}
            </button>
            <button onClick={skipTrack} title="Next Track">⏭</button>
          </div>
          <div className="track-info">
            {shuffledTracks.length > 0 ? (
              <>
                <div>Track {currentTrackIndex + 1} of {shuffledTracks.length}</div>
                <div>({currentFolder} folder)</div>
              </>
            ) : (
              <div>No tracks found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MiniMusicPlayer;