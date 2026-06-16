/**
 * SigningCeremonyPopup.jsx - Popup for signing a building after major contribution
 * 
 * When a player overbids by 100+ gold value, they earn a signing ceremony
 * where they can draw their signature on a canvas which gets saved with the building.
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useGauntletOptional } from '../../../context/GauntletContext';
import MedallionPortrait, { getCharacterPortraitUrl } from './MedallionPortrait';
import './SigningCeremonyPopup.css';

/**
 * SigningCeremonyPopup Component
 * 
 * @param {Object} props
 * @param {Object} props.character - The winning character
 * @param {string} props.buildingId - ID of the building being signed
 * @param {string} props.buildingName - Display name of the building
 * @param {number} props.contribution - Amount contributed by this character
 * @param {number} props.overbid - Amount over the building cost (must be >= 100)
 * @param {Function} props.onSign - Called with signature dataUrl when complete
 * @param {Function} props.onSkip - Called if player skips signing
 */
const SigningCeremonyPopup = ({
    character,
    buildingId,
    buildingName,
    contribution,
    overbid,
    onSign,
    onSkip
}) => {
    const gauntlet = useGauntletOptional();
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasDrawn, setHasDrawn] = useState(false);
    const [lastPosition, setLastPosition] = useState({ x: 0, y: 0 });
    
    // Canvas dimensions
    const canvasWidth = 400;
    const canvasHeight = 150;
    
    // Initialize canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        // Set canvas size with device pixel ratio for crisp lines
        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;
        canvas.style.width = `${canvasWidth}px`;
        canvas.style.height = `${canvasHeight}px`;
        ctx.scale(dpr, dpr);
        
        // Clear with parchment-like background
        ctx.fillStyle = 'rgba(255, 248, 220, 0.1)';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // Draw signature line
        ctx.strokeStyle = 'rgba(128, 100, 80, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(20, canvasHeight - 30);
        ctx.lineTo(canvasWidth - 20, canvasHeight - 30);
        ctx.stroke();
        
        // Label
        ctx.fillStyle = 'rgba(128, 100, 80, 0.5)';
        ctx.font = '12px serif';
        ctx.fillText('Sign here', 20, canvasHeight - 10);
    }, []);
    
    // Get position from mouse/touch event
    const getEventPosition = useCallback((e) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        
        const rect = canvas.getBoundingClientRect();
        let clientX, clientY;
        
        if (e.touches && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }
        
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    }, []);
    
    // Start drawing
    const handleStart = useCallback((e) => {
        e.preventDefault();
        setIsDrawing(true);
        setHasDrawn(true);
        setLastPosition(getEventPosition(e));
    }, [getEventPosition]);
    
    // Draw line
    const handleMove = useCallback((e) => {
        if (!isDrawing) return;
        e.preventDefault();
        
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const currentPos = getEventPosition(e);
        
        // Draw line with ink-like styling
        ctx.strokeStyle = '#2a1a0a';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.beginPath();
        ctx.moveTo(lastPosition.x, lastPosition.y);
        ctx.lineTo(currentPos.x, currentPos.y);
        ctx.stroke();
        
        setLastPosition(currentPos);
    }, [isDrawing, lastPosition, getEventPosition]);
    
    // Stop drawing
    const handleEnd = useCallback(() => {
        setIsDrawing(false);
    }, []);
    
    // Clear canvas
    const handleClear = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        
        // Clear and redraw background
        ctx.fillStyle = 'rgba(255, 248, 220, 0.1)';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // Redraw signature line
        ctx.strokeStyle = 'rgba(128, 100, 80, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(20, canvasHeight - 30);
        ctx.lineTo(canvasWidth - 20, canvasHeight - 30);
        ctx.stroke();
        
        // Label
        ctx.fillStyle = 'rgba(128, 100, 80, 0.5)';
        ctx.font = '12px serif';
        ctx.fillText('Sign here', 20, canvasHeight - 10);
        
        setHasDrawn(false);
    }, []);
    
    // Confirm signature
    const handleConfirm = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        // Get the signature as data URL
        const signatureDataUrl = canvas.toDataURL('image/png');
        
        // Call onSign callback
        onSign?.(signatureDataUrl);
        
        // Complete signing ceremony in context
        if (gauntlet?.completeSigningCeremony) {
            gauntlet.completeSigningCeremony(buildingId, signatureDataUrl);
        }
    }, [buildingId, onSign, gauntlet]);
    
    // Skip signing
    const handleSkip = useCallback(() => {
        onSkip?.();
        
        if (gauntlet?.cancelSigningCeremony) {
            gauntlet.cancelSigningCeremony();
        }
    }, [onSkip, gauntlet]);
    
    const portraitUrl = getCharacterPortraitUrl(character);
    
    return (
        <div className="signing-ceremony-overlay">
            <div className="signing-ceremony-popup">
                {/* Decorative corners */}
                <div className="corner top-left"></div>
                <div className="corner top-right"></div>
                <div className="corner bottom-left"></div>
                <div className="corner bottom-right"></div>
                
                {/* Header */}
                <div className="ceremony-header">
                    <div className="fanfare-icon">🏆</div>
                    <h2>Signing Ceremony</h2>
                    <p className="subtitle">A Generous Patron Emerges</p>
                </div>
                
                {/* Winner display */}
                <div className="winner-display">
                    <MedallionPortrait
                        characterId={character?.id}
                        characterName={character?.name}
                        portraitUrl={portraitUrl}
                        rank="gold"
                        size={80}
                        showRank={false}
                        showName={false}
                        className="shimmer"
                    />
                    <div className="winner-info">
                        <span className="winner-name">{character?.name}</span>
                        <span className="contribution-text">
                            Contributed <strong>{contribution}g</strong> value
                        </span>
                        <span className="overbid-text">
                            (+{overbid}g over cost!)
                        </span>
                    </div>
                </div>
                
                {/* Building being signed */}
                <div className="building-plaque">
                    <span className="plaque-label">Building Dedicated:</span>
                    <span className="building-name">{buildingName}</span>
                </div>
                
                {/* Signature canvas */}
                <div className="signature-area" ref={containerRef}>
                    <p className="instruction">
                        Draw your signature below to immortalize your contribution
                    </p>
                    <canvas
                        ref={canvasRef}
                        className="signature-canvas"
                        onMouseDown={handleStart}
                        onMouseMove={handleMove}
                        onMouseUp={handleEnd}
                        onMouseLeave={handleEnd}
                        onTouchStart={handleStart}
                        onTouchMove={handleMove}
                        onTouchEnd={handleEnd}
                    />
                    <button className="clear-btn" onClick={handleClear}>
                        Clear
                    </button>
                </div>
                
                {/* Action buttons */}
                <div className="ceremony-actions">
                    <button className="skip-btn" onClick={handleSkip}>
                        Skip Signing
                    </button>
                    <button 
                        className="confirm-btn"
                        onClick={handleConfirm}
                        disabled={!hasDrawn}
                    >
                        ✓ Confirm Signature
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SigningCeremonyPopup;
