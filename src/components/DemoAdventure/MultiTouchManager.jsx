import { useRef, useEffect, useCallback } from 'react';

/**
 * MultiTouchManager - Handles multitouch gestures for character selection
 * 
 * Features:
 * - Simultaneous character selection with multiple touches
 * - Touch-based drag and drop for character assignment
 * - Visual feedback for active touches
 * - Gesture detection (tap, long press, swipe)
 * - Maintains compatibility with mouse/keyboard input
 */
export const useMultiTouch = ({
  onCharacterSelect,
  onCharacterMove,
  onCharacterAssign,
  enabled = true
}) => {
  const activeTouches = useRef(new Map()); // Store active touch information
  const touchStartTimes = useRef(new Map()); // Track touch start times for gesture detection
  const selectedCharacters = useRef(new Map()); // Track characters selected via touch
  const draggedCharacter = useRef(null); // Currently dragged character via touch
  const touchPreview = useRef(new Map()); // Touch preview elements

  // Gesture thresholds
  const LONG_PRESS_DURATION = 500; // ms
  const DRAG_THRESHOLD = 10; // pixels
  const TAP_DURATION = 200; // ms
  const TAP_DISTANCE = 20; // pixels

  // Get touch element at position
  const getElementAtPosition = useCallback((clientX, clientY, excludeSelector) => {
    const elements = document.elementsFromPoint(clientX, clientY);
    return elements.find(el => {
      if (excludeSelector && el.matches && el.matches(excludeSelector)) {
        return false;
      }
      return el.classList.contains('hero-card') || 
             el.closest('.hero-card') ||
             el.classList.contains('hud-zone') ||
             el.closest('.hud-zone');
    });
  }, []);

  // Get character data from hero card
  const getCharacterFromElement = useCallback((element) => {
    const heroCard = element.classList.contains('hero-card') ? element : element.closest('.hero-card');
    if (!heroCard) return null;
    
    const heroData = heroCard.dataset.heroData;
    if (heroData) {
      try {
        return JSON.parse(heroData);
      } catch (e) {
        console.warn('Failed to parse hero data:', e);
        return null;
      }
    }
    
    // Fallback: extract from hero card
    const heroId = heroCard.dataset.heroId;
    const heroName = heroCard.querySelector('.hero-name-tooltip')?.textContent;
    const heroClass = heroCard.querySelector('.hero-class-badge')?.textContent;
    const portrait = heroCard.querySelector('.hero-portrait')?.src;
    
    if (heroId && heroName) {
      return {
        id: heroId,
        name: heroName,
        class: heroClass,
        portrait: portrait
      };
    }
    
    return null;
  }, []);

  // Get target zone from element
  const getZoneFromElement = useCallback((element) => {
    const zone = element.classList.contains('hud-zone') ? element : element.closest('.hud-zone');
    if (!zone) return null;
    
    return {
      corner: zone.classList.contains('top-left') ? 'topLeft' :
              zone.classList.contains('top-right') ? 'topRight' :
              zone.classList.contains('bottom-left') ? 'bottomLeft' :
              zone.classList.contains('bottom-right') ? 'bottomRight' : null,
      element: zone
    };
  }, []);

  // Create touch preview element
  const createTouchPreview = useCallback((touchId, clientX, clientY, character) => {
    if (!character) return;
    
    const preview = document.createElement('div');
    preview.className = 'touch-character-preview';
    preview.style.cssText = `
      position: fixed;
      top: ${clientY - 40}px;
      left: ${clientX - 40}px;
      width: 80px;
      height: 80px;
      z-index: 10000;
      pointer-events: none;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 8px 32px rgba(138, 43, 226, 0.4);
      border: 3px solid #8a2be2;
      background: linear-gradient(135deg, rgba(138, 43, 226, 0.2), rgba(255, 215, 0, 0.2));
      transform: scale(1);
      transition: transform 0.2s ease;
    `;
    
    preview.innerHTML = `
      <img src="${character.portrait}" alt="${character.name}" style="
        width: 100%; 
        height: 100%; 
        object-fit: cover;
        border-radius: 8px;
      " />
      <div style="
        position: absolute; 
        bottom: 2px; 
        left: 2px; 
        right: 2px; 
        background: rgba(0, 0, 0, 0.8); 
        color: white; 
        font-size: 10px; 
        font-weight: 600; 
        text-align: center; 
        border-radius: 4px;
        padding: 2px 4px;
      ">${character.name}</div>
    `;
    
    document.body.appendChild(preview);
    touchPreview.current.set(touchId, preview);
  }, []);

  // Update touch preview position
  const updateTouchPreview = useCallback((touchId, clientX, clientY) => {
    const preview = touchPreview.current.get(touchId);
    if (preview) {
      preview.style.top = `${clientY - 40}px`;
      preview.style.left = `${clientX - 40}px`;
    }
  }, []);

  // Remove touch preview
  const removeTouchPreview = useCallback((touchId) => {
    const preview = touchPreview.current.get(touchId);
    if (preview) {
      document.body.removeChild(preview);
      touchPreview.current.delete(touchId);
    }
  }, []);

  // Handle touch start
  const handleTouchStart = useCallback((e) => {
    if (!enabled) return;
    
    e.preventDefault();
    
    Array.from(e.changedTouches).forEach(touch => {
      const { identifier, clientX, clientY } = touch;
      const startTime = Date.now();
      
      // Store touch information
      activeTouches.current.set(identifier, {
        startX: clientX,
        startY: clientY,
        currentX: clientX,
        currentY: clientY,
        hasMoved: false,
        element: null,
        character: null
      });
      
      touchStartTimes.current.set(identifier, startTime);
      
      // Check if touching a character
      const element = getElementAtPosition(clientX, clientY, '.touch-character-preview');
      if (element) {
        const character = getCharacterFromElement(element);
        if (character) {
          const touchInfo = activeTouches.current.get(identifier);
          touchInfo.element = element;
          touchInfo.character = character;
          
          // Select character immediately (tap to select)
          selectedCharacters.current.set(identifier, character);
          onCharacterSelect?.(character, 'touch');
          
          // Create preview for immediate feedback
          createTouchPreview(identifier, clientX, clientY, character);
          
          // Add visual feedback to source element
          element.style.filter = 'brightness(1.2) saturate(1.3)';
          element.style.transform = 'scale(0.95)';
        }
      }
    });
  }, [enabled, getElementAtPosition, getCharacterFromElement, onCharacterSelect, createTouchPreview]);

  // Handle touch move
  const handleTouchMove = useCallback((e) => {
    if (!enabled) return;
    
    e.preventDefault();
    
    Array.from(e.changedTouches).forEach(touch => {
      const { identifier, clientX, clientY } = touch;
      const touchInfo = activeTouches.current.get(identifier);
      
      if (!touchInfo) return;
      
      // Update touch position
      const deltaX = Math.abs(clientX - touchInfo.startX);
      const deltaY = Math.abs(clientY - touchInfo.startY);
      const totalDelta = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      
      touchInfo.currentX = clientX;
      touchInfo.currentY = clientY;
      
      // Check if we've moved enough to start dragging
      if (!touchInfo.hasMoved && totalDelta > DRAG_THRESHOLD) {
        touchInfo.hasMoved = true;
        
        if (touchInfo.character && touchInfo.element) {
          draggedCharacter.current = {
            character: touchInfo.character,
            touchId: identifier,
            originalElement: touchInfo.element
          };
          
          // Remove selection styling from source element
          touchInfo.element.style.filter = '';
          touchInfo.element.style.transform = '';
        }
      }
      
      // Update preview position if dragging
      if (touchInfo.hasMoved && draggedCharacter.current) {
        updateTouchPreview(identifier, clientX, clientY);
      }
    });
  }, [enabled, updateTouchPreview]);

  // Handle touch end
  const handleTouchEnd = useCallback((e) => {
    if (!enabled) return;
    
    e.preventDefault();
    
    Array.from(e.changedTouches).forEach(touch => {
      const { identifier } = touch;
      const touchInfo = activeTouches.current.get(identifier);
      const startTime = touchStartTimes.current.get(identifier);
      
      if (!touchInfo) return;
      
      const touchDuration = Date.now() - startTime;
      const wasDragged = touchInfo.hasMoved;
      const character = touchInfo.character;
      
      // Clean up touch data
      activeTouches.current.delete(identifier);
      touchStartTimes.current.delete(identifier);
      
      // Handle different gesture outcomes
      if (wasDragged && character) {
        // This was a drag gesture - check for drop target
        const element = getElementAtPosition(touchInfo.currentX, touchInfo.currentY, '.touch-character-preview');
        if (element) {
          const zone = getZoneFromElement(element);
          if (zone && zone.corner) {
            onCharacterAssign?.(character, zone.corner, 'touch');
          }
        }
      } else if (character && touchDuration < TAP_DURATION) {
        // This was a quick tap - toggle selection
        if (selectedCharacters.current.has(identifier)) {
          selectedCharacters.current.delete(identifier);
        } else {
          selectedCharacters.current.set(identifier, character);
          onCharacterSelect?.(character, 'touch');
        }
      }
      
      // Clean up visual feedback
      if (touchInfo.element) {
        touchInfo.element.style.filter = '';
        touchInfo.element.style.transform = '';
      }
      
      // Remove preview
      removeTouchPreview(identifier);
      
      // Clear dragged character if this was the active drag
      if (draggedCharacter.current?.touchId === identifier) {
        draggedCharacter.current = null;
      }
    });
  }, [enabled, getElementAtPosition, getZoneFromElement, onCharacterAssign, removeTouchPreview]);

  // Clean up all touches
  const cleanupTouches = useCallback(() => {
    activeTouches.current.clear();
    touchStartTimes.current.clear();
    selectedCharacters.current.clear();
    draggedCharacter.current = null;
    
    // Remove all previews
    touchPreview.current.forEach((preview, touchId) => {
      if (preview.parentNode) {
        preview.parentNode.removeChild(preview);
      }
    });
    touchPreview.current.clear();
  }, []);

  // Add data attributes to hero cards for character info
  const enhanceHeroCards = useCallback(() => {
    const heroCards = document.querySelectorAll('.hero-card');
    heroCards.forEach(card => {
      const heroId = card.dataset.heroId;
      const heroName = card.querySelector('.hero-name-tooltip')?.textContent;
      const heroClass = card.querySelector('.hero-class-badge')?.textContent;
      const portrait = card.querySelector('.hero-portrait')?.src;
      
      if (heroId && heroName) {
        card.dataset.heroData = JSON.stringify({
          id: heroId,
          name: heroName,
          class: heroClass,
          portrait: portrait
        });
      }
    });
  }, []);

  // Set up event listeners
  useEffect(() => {
    if (!enabled) return;
    
    const touchOptions = { passive: false };
    
    document.addEventListener('touchstart', handleTouchStart, touchOptions);
    document.addEventListener('touchmove', handleTouchMove, touchOptions);
    document.addEventListener('touchend', handleTouchEnd, touchOptions);
    document.addEventListener('touchcancel', handleTouchEnd, touchOptions);
    
    // Enhance hero cards when they're added to DOM
    const observer = new MutationObserver((mutations) => {
      let shouldEnhance = false;
      mutations.forEach(mutation => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          shouldEnhance = true;
        }
      });
      if (shouldEnhance) {
        setTimeout(enhanceHeroCards, 100);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    // Initial enhancement
    enhanceHeroCards();
    
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('touchcancel', handleTouchEnd);
      observer.disconnect();
      cleanupTouches();
    };
  }, [enabled, handleTouchStart, handleTouchMove, handleTouchEnd, enhanceHeroCards, cleanupTouches]);

  return {
    isMultiTouchEnabled: enabled,
    activeTouches: activeTouches.current,
    selectedCharacters: selectedCharacters.current,
    draggedCharacter: draggedCharacter.current,
    cleanupTouches,
    enhanceHeroCards
  };
};

export default useMultiTouch;