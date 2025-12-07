import React, { useState } from 'react';
import { 
  exportCharacterToJSON, 
  generateExportFilename, 
  downloadCharacterJSON,
  copyCharacterToClipboard,
  validateExportData
} from '../../../utils/characterExport';

/**
 * ExportOptions - Character export interface
 * Allows customization of export format and options
 */
const ExportOptions = ({ character, onSuccess, onError }) => {
  const [exportFormat, setExportFormat] = useState('json');
  const [filename, setFilename] = useState(generateExportFilename(character));
  const [includeSettings, setIncludeSettings] = useState(true);
  const [includeFavorites, setIncludeFavorites] = useState(true);
  const [includeCustomNotes, setIncludeCustomNotes] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Update filename when format changes
  const handleFormatChange = (format) => {
    setExportFormat(format);
    setFilename(generateExportFilename(character, format));
  };

  // Handle export to file
  const handleExport = () => {
    setIsExporting(true);

    try {
      // Generate export data
      const exportData = exportCharacterToJSON(character, {
        includeSettings,
        includeFavorites,
        includeCustomNotes
      });

      // Validate export data
      const validation = validateExportData(exportData);
      if (!validation.valid) {
        throw new Error(`Export validation failed: ${validation.errors.join(', ')}`);
      }

      // Download file
      downloadCharacterJSON(exportData, filename);

      // Success callback
      if (onSuccess) {
        onSuccess(`Character exported successfully to ${filename}`);
      }
    } catch (error) {
      console.error('[ExportOptions] Export failed:', error);
      if (onError) {
        onError(`Export failed: ${error.message}`);
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Handle copy to clipboard
  const handleCopyToClipboard = async () => {
    try {
      const exportData = exportCharacterToJSON(character, {
        includeSettings,
        includeFavorites,
        includeCustomNotes
      });

      const success = await copyCharacterToClipboard(exportData);
      
      if (success) {
        if (onSuccess) {
          onSuccess('Character data copied to clipboard');
        }
      } else {
        throw new Error('Failed to copy to clipboard');
      }
    } catch (error) {
      console.error('[ExportOptions] Copy to clipboard failed:', error);
      if (onError) {
        onError('Failed to copy to clipboard');
      }
    }
  };

  return (
    <div className="export-options">
      <h3 className="export-section-title">Export Character</h3>

      {/* Format Selection */}
      <div className="export-format-section">
        <label className="export-label">Format:</label>
        <div className="export-format-options">
          <label className="export-format-radio">
            <input
              type="radio"
              name="exportFormat"
              value="json"
              checked={exportFormat === 'json'}
              onChange={() => handleFormatChange('json')}
            />
            <span>JSON</span>
          </label>
          {/* Future: D&D Beyond format */}
          {/* <label className="export-format-radio">
            <input
              type="radio"
              name="exportFormat"
              value="dndbeyond"
              checked={exportFormat === 'dndbeyond'}
              onChange={() => handleFormatChange('dndbeyond')}
              disabled
            />
            <span>D&D Beyond (Coming Soon)</span>
          </label> */}
        </div>
      </div>

      {/* Filename */}
      <div className="export-filename-section">
        <label className="export-label" htmlFor="export-filename">
          Filename:
        </label>
        <input
          id="export-filename"
          type="text"
          className="export-filename-input"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder="character.json"
        />
      </div>

      {/* Include Options */}
      <div className="export-include-section">
        <label className="export-label">Include:</label>
        <div className="export-include-options">
          <label className="export-checkbox">
            <input
              type="checkbox"
              checked={includeSettings}
              onChange={(e) => setIncludeSettings(e.target.checked)}
            />
            <span>Settings</span>
          </label>
          <label className="export-checkbox">
            <input
              type="checkbox"
              checked={includeFavorites}
              onChange={(e) => setIncludeFavorites(e.target.checked)}
            />
            <span>Favorites</span>
          </label>
          <label className="export-checkbox">
            <input
              type="checkbox"
              checked={includeCustomNotes}
              onChange={(e) => setIncludeCustomNotes(e.target.checked)}
            />
            <span>Custom Notes</span>
          </label>
        </div>
      </div>

      {/* Export Info */}
      <div className="export-info">
        <p className="export-info-text">
          📦 Exporting: <strong>{character.name}</strong> (Level {character.level || 1} {character.class || 'Character'})
        </p>
      </div>

      {/* Action Buttons */}
      <div className="export-actions">
        <button
          className="export-btn export-btn-primary"
          onClick={handleExport}
          disabled={isExporting || !filename}
          title="Download character as JSON file"
        >
          {isExporting ? '📥 Exporting...' : '📥 Download Character'}
        </button>
        <button
          className="export-btn export-btn-secondary"
          onClick={handleCopyToClipboard}
          title="Copy character JSON to clipboard"
        >
          📋 Copy to Clipboard
        </button>
      </div>
    </div>
  );
};

export default ExportOptions;