/**
 * ImageUploader.jsx
 * Reusable component for uploading and previewing images
 */

import React, { useRef, useState, useCallback } from 'react';

const ImageUploader = ({
  onImageSelect,
  maxSize = 3 * 1024 * 1024, // 3MB default
  acceptedTypes = ['image/webp', 'image/png', 'image/jpeg', 'image/jpg'],
  label = 'Upload Image',
  placeholder = 'Drop image here or click to upload',
  currentImage = null,
  className = ''
}) => {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(currentImage);

  const handleFileSelect = useCallback((file) => {
    setError(null);
    
    // Validate file type
    if (!acceptedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload WebP, PNG, or JPG images.');
      return;
    }
    
    // Validate file size
    if (file.size > maxSize) {
      setError(`File size exceeds ${maxSize / (1024 * 1024)}MB limit.`);
      return;
    }
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target.result);
      if (onImageSelect) {
        onImageSelect(file, e.target.result);
      }
    };
    reader.onerror = () => {
      setError('Failed to read file. Please try again.');
    };
    reader.readAsDataURL(file);
  }, [acceptedTypes, maxSize, onImageSelect]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleInputChange = useCallback((e) => {
    const files = e.target.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className={`image-uploader ${className}`}>
      {label && <label className="image-uploader-label">{label}</label>}
      
      <div
        className={`image-uploader-dropzone ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={acceptedTypes.join(',')}
          onChange={handleInputChange}
          style={{ display: 'none' }}
        />
        
        {previewUrl ? (
          <div className="image-preview">
            <img src={previewUrl} alt="Preview" />
            <button
              className="image-preview-remove"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewUrl(null);
                if (onImageSelect) onImageSelect(null, null);
              }}
            >
              ✕
            </button>
          </div>
        ) : (
          <div className="image-uploader-placeholder">
            <div className="upload-icon">📁</div>
            <div className="upload-text">{placeholder}</div>
            <div className="upload-hint">
              Max size: {formatFileSize(maxSize)} • WebP, PNG, JPG
            </div>
          </div>
        )}
      </div>
      
      {error && <div className="image-uploader-error">{error}</div>}
    </div>
  );
};

export default ImageUploader;