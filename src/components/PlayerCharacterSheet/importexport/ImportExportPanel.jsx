import React, { useState } from 'react';
import ExportOptions from './ExportOptions';
import ImportOptions from './ImportOptions';
import './ImportExportPanel.css';

/**
 * ImportExportPanel - Main modal for character import/export
 * Tabbed interface with Export and Import tabs
 */
const ImportExportPanel = ({ character, isOpen, onClose, onImport }) => {
  const [activeTab, setActiveTab] = useState('export');
  const [notification, setNotification] = useState(null);
  const [notificationType, setNotificationType] = useState('success'); // 'success' or 'error'

  // Show notification
  const showNotification = (message, type = 'success') => {
    setNotification(message);
    setNotificationType(type);
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  // Handle export success
  const handleExportSuccess = (message) => {
    showNotification(message, 'success');
  };

  // Handle export error
  const handleExportError = (message) => {
    showNotification(message, 'error');
  };

  // Handle import
  const handleImport = (characterData, importMode) => {
    if (onImport) {
      onImport(characterData, importMode);
      showNotification('Character imported successfully!', 'success');
      
      // Close panel after short delay
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  // Handle import error
  const handleImportError = (message) => {
    showNotification(message, 'error');
  };

  // Close modal on overlay click
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Prevent event propagation
  const handleModalClick = (e) => {
    e.stopPropagation();
  };

  if (!isOpen) return null;

  return (
    <div className="import-export-overlay" onClick={handleOverlayClick}>
      <div className="import-export-panel" onClick={handleModalClick}>
        {/* Header */}
        <div className="import-export-header">
          <h2 className="import-export-title">📦 Import/Export Character</h2>
          <button
            className="import-export-close-btn"
            onClick={onClose}
            title="Close"
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div className="import-export-tabs">
          <button
            className={`import-export-tab ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            📥 Export
          </button>
          <button
            className={`import-export-tab ${activeTab === 'import' ? 'active' : ''}`}
            onClick={() => setActiveTab('import')}
          >
            📤 Import
          </button>
        </div>

        {/* Notification */}
        {notification && (
          <div className={`import-export-notification ${notificationType}`}>
            {notificationType === 'success' ? '✅' : '❌'} {notification}
          </div>
        )}

        {/* Tab Content */}
        <div className="import-export-content">
          {activeTab === 'export' ? (
            <ExportOptions
              character={character}
              onSuccess={handleExportSuccess}
              onError={handleExportError}
            />
          ) : (
            <ImportOptions
              character={character}
              onImport={handleImport}
              onError={handleImportError}
            />
          )}
        </div>

        {/* Footer */}
        <div className="import-export-footer">
          <button className="import-export-footer-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportExportPanel;