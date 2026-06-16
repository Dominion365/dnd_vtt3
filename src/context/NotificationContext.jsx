import React, { createContext, useContext, useReducer, useEffect } from 'react';

/**
 * NotificationContext.jsx
 * 
 * Global notification state management for toast notifications
 * Provides app-wide access to notification system
 * Integrates with existing GameContext
 */

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

// Action types
const ACTIONS = {
  ADD_NOTIFICATION: 'ADD_NOTIFICATION',
  REMOVE_NOTIFICATION: 'REMOVE_NOTIFICATION',
  CLEAR_NOTIFICATIONS: 'CLEAR_NOTIFICATIONS',
  REMOVE_NOTIFICATIONS_BY_TYPE: 'REMOVE_NOTIFICATIONS_BY_TYPE'
};

// Initial state
const initialState = {
  notifications: [],
  maxNotifications: 5, // Maximum number of notifications to show at once
  defaultDuration: 5000 // Default auto-dismiss duration
};

// Reducer
function notificationReducer(state, action) {
  switch (action.type) {
    case ACTIONS.ADD_NOTIFICATION: {
      const notification = {
        id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : (Math.random().toString(36).slice(2) + Date.now().toString(36)),
        timestamp: Date.now(),
        duration: state.defaultDuration,
        persistent: false,
        ...action.payload
      };

      // Check if we already have a similar notification to avoid duplicates
      const existingSimilarIndex = state.notifications.findIndex(n =>
        n.type === notification.type &&
        n.message === notification.message &&
        Math.abs(n.timestamp - notification.timestamp) < 1000 // Within 1 second
      );

      if (existingSimilarIndex >= 0) {
        // Update existing notification instead of adding duplicate
        const updatedNotifications = [...state.notifications];
        updatedNotifications[existingSimilarIndex] = notification;

        return {
          ...state,
          notifications: updatedNotifications
        };
      }

      // Add new notification, respecting max limit
      const newNotifications = [notification, ...state.notifications];

      return {
        ...state,
        notifications: newNotifications.slice(0, state.maxNotifications)
      };
    }

    case ACTIONS.REMOVE_NOTIFICATION:
      return {
        ...state,
        notifications: state.notifications.filter(n => n.id !== action.payload)
      };

    case ACTIONS.CLEAR_NOTIFICATIONS:
      return {
        ...state,
        notifications: []
      };

    case ACTIONS.REMOVE_NOTIFICATIONS_BY_TYPE:
      return {
        ...state,
        notifications: state.notifications.filter(n => n.type !== action.payload)
      };

    default:
      return state;
  }
}

// Provider component
export function NotificationProvider({ children }) {
  const [state, dispatch] = useReducer(notificationReducer, initialState);

  // Auto-cleanup of expired notifications
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      const expiredNotifications = state.notifications.filter(n =>
        !n.persistent &&
        n.duration > 0 &&
        (now - n.timestamp) > n.duration + 1000 // Add 1s grace period
      );

      expiredNotifications.forEach(n => {
        dispatch({ type: ACTIONS.REMOVE_NOTIFICATION, payload: n.id });
      });
    }, 1000); // Check every second

    return () => clearInterval(cleanupInterval);
  }, [state.notifications]);

  // Action creators
  const actions = {
    // Success notification
    success: (message, options = {}) => {
      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'success',
          message,
          ...options
        }
      });
    },

    // Error notification
    error: (message, options = {}) => {
      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'error',
          message,
          duration: options.duration || 8000, // Errors stay longer by default
          persistent: options.persistent || false,
          ...options
        }
      });
    },

    // Warning notification
    warning: (message, options = {}) => {
      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'warning',
          message,
          duration: options.duration || 6000, // Warnings stay medium duration
          ...options
        }
      });
    },

    // Info notification
    info: (message, options = {}) => {
      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'info',
          message,
          ...options
        }
      });
    },

    // Custom notification
    notify: (type, message, options = {}) => {
      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type,
          message,
          ...options
        }
      });
    },

    // Remove specific notification
    remove: (id) => {
      dispatch({ type: ACTIONS.REMOVE_NOTIFICATION, payload: id });
    },

    // Clear all notifications
    clear: () => {
      dispatch({ type: ACTIONS.CLEAR_NOTIFICATIONS });
    },

    // Remove notifications by type
    clearType: (type) => {
      dispatch({ type: ACTIONS.REMOVE_NOTIFICATIONS_BY_TYPE, payload: type });
    },

    // Drag and drop specific helpers
    dragSuccess: (itemName, details = '') => {
      const message = details
        ? `${itemName} ${details}`
        : `${itemName} added successfully`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'success',
          title: 'Item Added',
          message,
          duration: 3000
        }
      });
    },

    dragError: (itemName, error, details = '') => {
      const message = details
        ? `Failed to add ${itemName}: ${details}`
        : `Failed to add ${itemName}: ${error}`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'error',
          title: 'Add Failed',
          message,
          duration: 6000
        }
      });
    },

    dragValidationError: (itemType, acceptedTypes) => {
      const message = `Invalid item type: ${itemType}. Expected: ${acceptedTypes.join(', ')}`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'warning',
          title: 'Invalid Drop',
          message,
          duration: 4000
        }
      });
    },

    choiceRequired: (choiceType, description) => {
      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'info',
          title: 'Choice Required',
          message: description || `Please make a selection for ${choiceType}`,
          persistent: true,
          action: (
            <button
              className="toast__action-button"
              onClick={() => {
                // This would typically open a choice dialog
                // For now, just remove the notification
                dispatch({ type: ACTIONS.REMOVE_NOTIFICATION, payload: 'choice-required' });
              }}
            >
              Make Choice
            </button>
          )
        }
      });
    },

    bonusApplied: (bonusName, details = '') => {
      const message = details
        ? `${bonusName}: ${details}`
        : `${bonusName} applied`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'success',
          title: 'Bonus Applied',
          message,
          duration: 3000
        }
      });
    },

    bonusError: (bonusName, error, details = '') => {
      const message = details
        ? `Failed to apply ${bonusName}: ${details}`
        : `Failed to apply ${bonusName}: ${error}`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'error',
          title: 'Bonus Failed',
          message,
          duration: 6000
        }
      });
    },

    characterUpdated: (fieldName, details = '') => {
      const message = details
        ? `Character ${fieldName} updated: ${details}`
        : `Character ${fieldName} updated`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'success',
          title: 'Character Updated',
          message,
          duration: 2500
        }
      });
    },

    characterUpdateError: (fieldName, error, details = '') => {
      const message = details
        ? `Failed to update ${fieldName}: ${details}`
        : `Failed to update ${fieldName}: ${error}`;

      dispatch({
        type: ACTIONS.ADD_NOTIFICATION,
        payload: {
          type: 'error',
          title: 'Update Failed',
          message,
          duration: 6000
        }
      });
    }
  };

  const value = {
    ...state,
    ...actions,
    dispatch
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export default NotificationProvider;