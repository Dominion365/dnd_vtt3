import React, { useState, useRef } from 'react';
import { 
  parseCharacterJSON, 
  validateCharacterData, 
  extractCharacterPreview,
  sanitizeCharacterData,
  readFileAsText,
  validateFileType
} from '../../../utils/characterImport';

/**
 * ImportOptions - Character import interface
 * Allows file upload and preview before import
 */
const ImportOptions = ({ character, onImport, onError }) => {
  const [importMode, setImportMode] = useState('replace'); // 'replace' or 'merge'
  const [selectedFile, setSelectedFile] = useState(null);
  const [importData, setImportData] = useState(null);
  const [preview, setPreview] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  // Handle file selection
  const handleFileSelect = async (file) => {
    setIsProcessing(true);
    setSelectedFile(file);
    setImportData(null);
    setPreview(null);
    setValidationResult(null);

    try {
      // Validate file type
      const fileValidation = validateFileType(file);
      if (!fileValidation.valid) {
        throw new Error(fileValidation.error);
      }

      // Read file contents
      const fileContents = await readFileAsText(file);

      // Parse JSON
      const parseResult = parseCharacterJSON(fileContents);
      if (!parseResult.success) {
        throw new Error(parseResult.errors.join(', '));
      }

      // Validate character data
      const validation = validateCharacterData(parseResult.data);
      setValidationResult(validation);

      if (!validation.valid) {
        throw new Error(`Invalid character data: ${validation.errors.join(', ')}`);
      }

      // Sanitize data
      const sanitized = sanitizeCharacterData(parseResult.data);
      setImportData(sanitized);

      // Generate preview
      const previewData = extractCharacterPreview(sanitized);
      setPreview(previewData);

    } catch (error) {
      console.error('[ImportOptions] File processing failed:', error);
      if (onError) {
        onError(`Failed to process file: ${error.message}`);
      }
      setSelectedFile(null);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle file input change
  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Handle drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Handle import confirmation
  const handleImportConfirm = () => {
    if (!importData || !onImport) return;

    try {
      // Call parent import handler with data and mode
      onImport(importData.character, importMode);
    } catch (error) {
      console.error('[ImportOptions] Import failed:', error);
      if (onError) {
        onError(`Import failed: ${error.message}`);
      }
    }
  };

  // Handle file picker click
  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="import-options">
      <h3 className="import-section-title">Import Character</h3>

      {/* File Upload Area */}
      <div
        className={`import-dropzone ${isDragging ? 'dragging' : ''} ${selectedFile ? 'has-file' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleBrowseClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileInputChange}
          style={{ display: 'none' }}
        />
        
        {isProcessing ? (
          <div className="import-dropzone-content">
            <div className="import-spinner">⏳</div>
            <p>Processing file...</p>
          </div>
        ) : selectedFile ? (
          <div className="import-dropzone-content">
            <div className="import-file-icon">✅</div>
            <p className="import-file-name">{selectedFile.name}</p>
            <p className="import-file-size">{(selectedFile.size / 1024).toFixed(2)} KB</p>
          </div>
        ) : (
          <div className="import-dropzone-content">
            <div className="import-file-icon">📄</div>
            <p>Drop file here or click to browse</p>
            <p className="import-dropzone-hint">Accepts .json files</p>
          </div>
        )}
      </div>

      {/* Validation Results */}
      {validationResult && (
        <div className="import-validation">
          {validationResult.valid ? (
            <div className="import-validation-success">
              ✅ File validated successfully
            </div>
          ) : (
            <div className="import-validation-error">
              ❌ Validation errors: {validationResult.errors.join(', ')}
            </div>
          )}
          
          {validationResult.warnings && validationResult.warnings.length > 0 && (
            <div className="import-validation-warnings">
              ⚠️ Warnings: {validationResult.warnings.join(', ')}
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      {preview && preview.valid && (
        <div className="import-preview">
          <h4 className="import-preview-title">Character Preview</h4>
          <div className="import-preview-content">
            <div className="import-preview-row">
              <span className="import-preview-label">Name:</span>
              <span className="import-preview-value">{preview.name}</span>
            </div>
            <div className="import-preview-row">
              <span className="import-preview-label">Class:</span>
              <span className="import-preview-value">{preview.class} {preview.level}</span>
            </div>
            <div className="import-preview-row">
              <span className="import-preview-label">Race:</span>
              <span className="import-preview-value">{preview.race}</span>
            </div>
            <div className="import-preview-row">
              <span className="import-preview-label">Background:</span>
              <span className="import-preview-value">{preview.background}</span>
            </div>
            <div className="import-preview-row">
              <span className="import-preview-label">Exported:</span>
              <span className="import-preview-value">
                {preview.exportDate !== 'Unknown' 
                  ? new Date(preview.exportDate).toLocaleString() 
                  : 'Unknown'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Import Mode */}
      {importData && (
        <div className="import-mode-section">
          <label className="import-label">Import Mode:</label>
          <div className="import-mode-options">
            <label className="import-mode-radio">
              <input
                type="radio"
                name="importMode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
              />
              <span>
                <strong>Replace</strong> - Completely replace current character
              </span>
            </label>
            <label className="import-mode-radio">
              <input
                type="radio"
                name="importMode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                disabled
              />
              <span>
                <strong>Merge</strong> - Merge with current character (Coming Soon)
              </span>
            </label>
          </div>
        </div>
      )}

      {/* Warning */}
      {importData && importMode === 'replace' && (
        <div className="import-warning">
          ⚠️ Warning: This will replace all current character data. This action cannot be undone.
        </div>
      )}

      {/* Action Buttons */}
      <div className="import-actions">
        <button
          className="import-btn import-btn-primary"
          onClick={handleImportConfirm}
          disabled={!importData || !validationResult?.valid}
          title="Import character data"
        >
          📥 Import Character
        </button>
      </div>
    </div>
  );
};

export default ImportOptions;