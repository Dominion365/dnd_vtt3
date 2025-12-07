import React from 'react';
import './KeyboardShortcutHelp.css';

export default function KeyboardShortcutHelp({ onClose }) {
  return (
    <div className="keyboard-shortcut-help-overlay" onClick={onClose}>
      <div className="keyboard-shortcut-help-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="keyboard-shortcut-help-header">
          <h2>⌨️ Keyboard Shortcuts</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="keyboard-shortcut-help-content">
          <div className="shortcut-section">
            <h3>Quick Actions</h3>
            <div className="shortcut-list">
              <div className="shortcut-item">
                <kbd>1</kbd> - <kbd>9</kbd>, <kbd>0</kbd>
                <span>Trigger favorite action (10 slots)</span>
              </div>
            </div>
          </div>

          <div className="shortcut-section">
            <h3>Edit Mode</h3>
            <div className="shortcut-list">
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>E</kbd>
                <span>Toggle Edit Mode</span>
              </div>
            </div>
          </div>

          <div className="shortcut-section">
            <h3>Navigation</h3>
            <div className="shortcut-list">
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>1</kbd>
                <span>Details tab</span>
              </div>
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>2</kbd>
                <span>Features tab</span>
              </div>
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>3</kbd>
                <span>Inventory tab</span>
              </div>
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>4</kbd>
                <span>Spells tab</span>
              </div>
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>5</kbd>
                <span>Biography tab</span>
              </div>
            </div>
          </div>

          <div className="shortcut-section">
            <h3>Dice Rolling</h3>
            <div className="shortcut-list">
              <div className="shortcut-item">
                <kbd>Ctrl</kbd> + <kbd>R</kbd>
                <span>Roll initiative</span>
              </div>
            </div>
          </div>

          <div className="shortcut-section">
            <h3>Help</h3>
            <div className="shortcut-list">
              <div className="shortcut-item">
                <kbd>Shift</kbd> + <kbd>?</kbd>
                <span>Show/hide this dialog</span>
              </div>
            </div>
          </div>
        </div>

        <div className="keyboard-shortcut-help-footer">
          <p>Press <kbd>Esc</kbd> to close this dialog</p>
        </div>
      </div>
    </div>
  );
}