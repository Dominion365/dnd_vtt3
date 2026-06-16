/**
 * PortraitChangeDialog.jsx
 * Main dialog for changing character portraits and tokens
 */

import React, { useState, useEffect, useCallback } from 'react';
import ImageUploader from './ImageUploader';
import TokenCropTool from './TokenCropTool';

const PortraitChangeDialog = ({ character, onConfirm, onClose }) => {
  const [activeTab, setActiveTab] = useState('upload-hero');
  const [heroImage, setHeroImage] = useState(null);
  const [tokenImage, setTokenImage] = useState(null);
  const [heroFile, setHeroFile] = useState(null);
  const [tokenFile, setTokenFile] = useState(null);
  const [generatedToken, setGeneratedToken] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [existingPortraits, setExistingPortraits] = useState({
    hero: [],
    tokens: []
  });

  // Load existing portraits
  useEffect(() => {
    loadExistingPortraits();
  }, []);

  const loadExistingPortraits = async () => {
    try {
      // Load hero portraits
      const heroResponse = await fetch('/assets/characterportraits/character_portraits_hero/');
      // This won't work directly - we need a backend API or we can try to list files
      // For now, we'll use a placeholder list
      setExistingPortraits({
        hero: [
          { name: 'Default Hero', path: '/assets/characterportraits/default_character.webp' },
          // More would be loaded from directory
        ],
        tokens: [
          { name: 'Default Token', path: '/assets/characterportraits/default_character_token.webp' },
          // More would be loaded from directory
        ]
      });
    } catch (error) {
      console.error('Failed to load existing portraits:', error);
    }
  };

  const handleHeroImageSelect = (file, dataUrl) => {
    setHeroFile(file);
    setHeroImage(dataUrl);
    setGeneratedToken(null); // Reset generated token when hero changes
  };

  const handleTokenImageSelect = (file, dataUrl) => {
    setTokenFile(file);
    setTokenImage(dataUrl);
  };

  const handleTokenCropComplete = useCallback((tokenDataUrl) => {
    setGeneratedToken(tokenDataUrl);
    // Show confirmation dialog
    if (confirm('Are you happy with this token? Click OK to confirm or Cancel to try again.')) {
      setActiveTab('confirm');
    }
  }, []);

  const handleSave = async () => {
    // In a real implementation, this would upload files to the server
    // For now, we'll update the character with the data URLs
    const updates = {};
    
    if (heroImage) {
      updates.heroImage = heroImage;
    }
    
    if (tokenImage) {
      updates.tokenImage = tokenImage;
    }
    
    if (generatedToken) {
      updates.tokenImage = generatedToken;
    }

    onConfirm(updates);
  };

  const handleSelectExistingPortrait = useCallback((type, path) => {
    if (type === 'hero') {
      setHeroImage(path);
    } else {
      setTokenImage(path);
    }
  }, []);

  const tabs = [
    { id: 'upload-hero', label: 'Upload Hero Image' },
    { id: 'upload-token', label: 'Upload Token' },
    { id: 'generate-token', label: 'Generate Token from Hero' },
    { id: 'select-existing', label: 'Select Existing' }
  ];

  const currentHeroImage = heroImage || character?.images?.portrait;
  const currentTokenImage = tokenImage || generatedToken || character?.images?.token;

  return (
    <div className="portrait-change-dialog-overlay" onClick={onClose}>
      <div className="portrait-change-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>Change Character Portrait</h2>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        {/* Tab Navigation */}
        <div className="tab-navigation">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Preview Panel */}
        <div className="portrait-preview-panel">
          <div className="preview-column">
            <h3>Hero Image</h3>
            <div className="preview-container">
              {currentHeroImage ? (
                <img src={currentHeroImage} alt="Hero Preview" className="hero-preview" />
              ) : (
                <div className="preview-placeholder">No hero image</div>
              )}
            </div>
          </div>
          
          <div className="preview-column">
            <h3>Token Image</h3>
            <div className="preview-container">
              {currentTokenImage ? (
                <img src={currentTokenImage} alt="Token Preview" className="token-preview" />
              ) : (
                <div className="preview-placeholder">No token image</div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="dialog-body">
          {activeTab === 'upload-hero' && (
            <div className="tab-content">
              <ImageUploader
                label="Upload Hero Image"
                placeholder="Upload a full-size hero portrait"
                onImageSelect={handleHeroImageSelect}
                currentImage={heroImage}
              />
              <p className="help-text">
                Upload a full-size hero portrait. Max file size: 3MB. Formats: WebP, PNG, JPG.
              </p>
            </div>
          )}

          {activeTab === 'upload-token' && (
            <div className="tab-content">
              <ImageUploader
                label="Upload Token Image"
                placeholder="Upload a circular token image"
                onImageSelect={handleTokenImageSelect}
                currentImage={tokenImage}
              />
              <p className="help-text">
                Upload a circular token image (512x512 recommended). Max file size: 3MB.
              </p>
            </div>
          )}

          {activeTab === 'generate-token' && (
            <div className="tab-content">
              {heroImage ? (
                <TokenCropTool
                  sourceImage={heroImage}
                  onCropComplete={handleTokenCropComplete}
                  tokenSize={512}
                />
              ) : (
                <div className="token-crop-placeholder">
                  <p>Please upload a hero image first to generate a token from it.</p>
                  <button
                    className="upload-hero-btn"
                    onClick={() => setActiveTab('upload-hero')}
                  >
                    Upload Hero Image
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'select-existing' && (
            <div className="tab-content">
              <div className="existing-portraits-section">
                <h3>Hero Portraits</h3>
                <div className="portrait-grid">
                  {existingPortraits.hero.map((portrait, index) => (
                    <div
                      key={index}
                      className="portrait-item"
                      onClick={() => handleSelectExistingPortrait('hero', portrait.path)}
                    >
                      <img src={portrait.path} alt={portrait.name} />
                      <span className="portrait-name">{portrait.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="existing-portraits-section">
                <h3>Token Images</h3>
                <div className="portrait-grid">
                  {existingPortraits.tokens.map((token, index) => (
                    <div
                      key={index}
                      className="portrait-item"
                      onClick={() => handleSelectExistingPortrait('token', token.path)}
                    >
                      <img src={token.path} alt={token.name} />
                      <span className="portrait-name">{token.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'confirm' && (
            <div className="tab-content confirm-tab">
              <div className="confirmation-message">
                <h3>Confirm Your Changes</h3>
                <p>Please review your selected images before saving:</p>
              </div>
              
              <div className="final-preview">
                <div className="preview-item">
                  <h4>Hero Image</h4>
                  {currentHeroImage && (
                    <img src={currentHeroImage} alt="Hero" className="final-hero-preview" />
                  )}
                </div>
                
                <div className="preview-item">
                  <h4>Token Image</h4>
                  {currentTokenImage && (
                    <img src={currentTokenImage} alt="Token" className="final-token-preview" />
                  )}
                </div>
              </div>
              
              <p className="confirm-hint">
                Click "Save Changes" to apply these images to your character.
              </p>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="dialog-footer">
          <button className="cancel-button" onClick={onClose}>
            Cancel
          </button>
          
          {activeTab !== 'generate-token' && (
            <button
              className="next-button"
              onClick={() => {
                if (activeTab === 'confirm') {
                  handleSave();
                } else {
                  setActiveTab('confirm');
                }
              }}
              disabled={!currentHeroImage && !currentTokenImage}
            >
              {activeTab === 'confirm' ? 'Save Changes' : 'Next →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PortraitChangeDialog;