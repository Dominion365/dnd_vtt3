import React, { useEffect, useState } from 'react';
import './ToastNotification.css';

/**
 * ToastNotification - Individual toast notification component
 * 
 * Features:
 * - Success, warning, error, and info message types
 * - Auto-dismiss functionality with configurable duration
 * - Manual dismiss capability
 * - Smooth animations for appearance and dismissal
 * - Accessible with ARIA labels
 * 
 * @param {Object} props
 * @param {string} props.id - Unique identifier for the toast
 * @param {string} props.type - Notification type: 'success', 'warning', 'error', 'info'
 * @param {string} props.title - Optional title for the notification
 * @param {string} props.message - Main message content
 * @param {number} [props.duration=5000] - Auto-dismiss duration in milliseconds
 * @param {Function} props.onDismiss - Callback when notification is dismissed
 * @param {boolean} [props.persistent=false] - If true, notification won't auto-dismiss
 * @param {React.ReactNode} [props.action] - Optional action button
 */
const ToastNotification = ({
  id,
  type = 'info',
  title,
  message,
  duration = 5000,
  onDismiss,
  persistent = false,
  action
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  // Animation on mount
  useEffect(() => {
    // Trigger enter animation
    const enterTimer = setTimeout(() => {
      setIsVisible(true);
    }, 10);

    return () => clearTimeout(enterTimer);
  }, []);

  // Auto-dismiss functionality
  useEffect(() => {
    if (!persistent && duration > 0) {
      const dismissTimer = setTimeout(() => {
        handleDismiss();
      }, duration);

      return () => clearTimeout(dismissTimer);
    }
  }, [duration, persistent]);

  const handleDismiss = () => {
    if (isLeaving) return; // Prevent multiple dismissals
    
    setIsLeaving(true);
    
    // Wait for exit animation before calling onDismiss
    setTimeout(() => {
      if (onDismiss) {
        onDismiss(id);
      }
    }, 300); // Match CSS transition duration
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
      handleDismiss();
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return (
          <svg className="toast__icon toast__icon--success" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
      case 'warning':
        return (
          <svg className="toast__icon toast__icon--warning" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      case 'error':
        return (
          <svg className="toast__icon toast__icon--error" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        );
      case 'info':
      default:
        return (
          <svg className="toast__icon toast__icon--info" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  const toastClasses = [
    'toast',
    `toast--${type}`,
    isVisible ? 'toast--visible' : '',
    isLeaving ? 'toast--leaving' : '',
    persistent ? 'toast--persistent' : ''
  ].filter(Boolean).join(' ');

  return (
    <div
      className={toastClasses}
      role="alert"
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="toast__content">
        <div className="toast__icon-container">
          {getIcon()}
        </div>
        
        <div className="toast__text">
          {title && <div className="toast__title">{title}</div>}
          <div className="toast__message">{message}</div>
        </div>
        
        <button
          className="toast__close"
          onClick={handleDismiss}
          aria-label="Dismiss notification"
          type="button"
        >
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      
      {action && (
        <div className="toast__action">
          {action}
        </div>
      )}
      
      {!persistent && (
        <div 
          className="toast__progress"
          style={{ 
            animationDuration: `${duration}ms`,
            animationPlayState: isLeaving ? 'paused' : 'running'
          }}
        />
      )}
    </div>
  );
};

export default ToastNotification;